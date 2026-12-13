# About these files

The `.jsonl` and `.jsonl.record` files are Claude Code's own session history, copied by
[`scripts/export-prompts.mjs`](../scripts/export-prompts.mjs). They are not summarised, edited or
converted: every record is kept, in order.

Only these values are replaced, as the assessment allows:

| Replaced with             | What it was                                              |
| ------------------------- | -------------------------------------------------------- |
| `<redacted-email>`        | personal email addresses                                 |
| `<redacted-id>`           | Claude account and organisation identifiers              |
| `<user>`                  | the local Windows user name inside file paths            |
| `<name>`                  | a personal name                                          |
| `<other-project>`         | folder names of unrelated projects on the same computer  |
| `<redacted-access-token>` | access tokens in links to private Stitch images          |
| `<redacted-secret>`       | local passwords or keys (the script checks for them)     |

The session used to build the project is one continuous conversation, so it is one file. Large
tool outputs that Claude Code stored in separate side files are not included.
