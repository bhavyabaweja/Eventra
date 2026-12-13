// Copies this project's Claude Code session histories into prompts/, in their original JSONL
// format. Only the values listed in prompts/REDACTIONS.md are replaced, directly in the raw
// text: nothing is re-serialised, reordered, removed or added.
//
//   node scripts/export-prompts.mjs [personal name ...]
//
// The names given as arguments are redacted too. Run it again after the last session ends.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir, userInfo } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, '');
const projects = join(homedir(), '.claude', 'projects');
// Claude Code names a project's folder after its path, with punctuation turned into dashes
const project = root.replace(/[^A-Za-z0-9]/g, '-');
const source = join(projects, project);
const target = join(root, 'prompts');

const historyFiles = readdirSync(source, { recursive: true })
  .map(String)
  .filter((name) => /\.jsonl(\.record)?$/.test(name));
if (!historyFiles.length) throw new Error(`No session history in ${source}`);

const contents = new Map(historyFiles.map((name) => [name, readFileSync(join(source, name), 'utf8')]));
const everything = [...contents.values()].join('\n');

const escaped = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const anyOf = (values) => new RegExp(values.map(escaped).join('|'), 'g');

/** Personal addresses: everything except placeholders and published no-reply addresses. */
function personalEmails() {
  const found = new Set();
  for (const match of everything.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) {
    // In raw JSON a preceding "\n" or "\t" leaves its letter stuck to the address
    const address = everything[match.index - 1] === '\\' ? match[0].slice(1) : match[0];
    const domain = address.split('@')[1].toLowerCase();
    if (!/^(example\.(com|in|org)|anthropic\.com|users\.noreply\.github\.com)$/.test(domain)) {
      found.add(address);
    }
  }
  return [...found].sort((a, b) => b.length - a.length);
}

/** Account and organisation identifiers that Claude Code records about the signed-in user. */
function accountIds() {
  const pattern = /"(?:account|accountUuid|organizationUuid)":"([0-9a-f-]{32,})"/g;
  return [...new Set([...everything.matchAll(pattern)].map((match) => match[1]))];
}

/** Secrets from the local .env. None should be present; this makes sure of it. */
function localSecrets() {
  const env = readFileSync(join(root, '.env'), 'utf8');
  return [...env.matchAll(/^(?:POSTGRES_PASSWORD|JWT_SECRET|ADMIN_PASSWORD|DATABASE\w*_URL)=(.+?)\r?$/gm)]
    .map((match) => match[1])
    .filter((value) => value.length >= 8);
}

const otherProjects = readdirSync(projects)
  .filter((name) => name !== project && name.length > 3)
  .sort((a, b) => b.length - a.length);
const user = userInfo().username;
const names = process.argv.slice(2);

const rules = [
  ['local secrets', localSecrets(), '<redacted-secret>'],
  ['personal email addresses', personalEmails(), '<redacted-email>'],
  ['account and organisation identifiers', accountIds(), '<redacted-id>'],
  ['names of unrelated local projects', otherProjects, '<other-project>'],
]
  .filter(([, values]) => values.length)
  .map(([label, values, replacement]) => [label, anyOf(values), replacement]);

rules.push(
  ['access tokens in private Stitch image links', /ALJJ[A-Za-z0-9_-]{20,}/g, '<redacted-access-token>'],
  // The lookahead leaves longer words, such as a public GitHub handle, alone
  ['local user name in file paths', new RegExp(`${escaped(user)}(?![A-Za-z])`, 'gi'), '<user>'],
);
if (names.length) {
  rules.push(['personal names', new RegExp(`(?:${names.map(escaped).join('|')})`, 'gi'), '<name>']);
}

const counts = new Map(rules.map(([label]) => [label, 0]));
for (const [name, original] of contents) {
  let text = original;
  for (const [label, pattern, replacement] of rules) {
    text = text.replace(pattern, () => {
      counts.set(label, counts.get(label) + 1);
      return replacement;
    });
  }

  // Every record must survive as the same record: same number of lines, each still valid JSON
  const before = original.split('\n');
  const after = text.split('\n');
  if (before.length !== after.length) throw new Error(`${name}: line count changed`);
  after.forEach((line, index) => {
    if (!line) return;
    const type = (json) => JSON.parse(json).type;
    if (type(line) !== type(before[index])) throw new Error(`${name}:${index + 1} changed type`);
  });

  const destination = join(target, name);
  mkdirSync(join(destination, '..'), { recursive: true });
  writeFileSync(destination, text);
  const records = after.filter(Boolean).length;
  console.log(`${relative(root, destination)}: ${records} records, ${(text.length / 1e6).toFixed(1)} MB`);
}
for (const [label, count] of counts) console.log(`redacted ${count} x ${label}`);
