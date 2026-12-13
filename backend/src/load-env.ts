import { config } from 'dotenv';
import { resolve } from 'node:path';

// The single .env lives at the repository root, two levels above both src/ and dist/.
// Variables already set in the environment win, so deployments need no file.
config({ path: resolve(import.meta.dirname, '../../.env'), quiet: true });
