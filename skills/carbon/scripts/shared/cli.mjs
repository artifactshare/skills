/**
 * Command line of the design-system bundlers, shared by the skills (src/shared/, copied into each
 * skill's scripts/shared/): `--key value` pairs over a table of defaults, and running main() only
 * when the file is the entry point.
 */

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Read `--key value` pairs; every key must be in `defaults`, and `required` keys must be given. */
export function parseArgs(argv, defaults, required = []) {
  const args = { ...defaults };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i].replace(/^--/, '');
    if (!(key in args) || argv[i + 1] === undefined) throw new Error(`unknown or empty option ${argv[i]}`);
    args[key] = argv[i + 1];
    i += 1;
  }
  const missing = required.filter((key) => !args[key]);
  if (missing.length) throw new Error(`${missing.map((key) => `--${key}`).join(' and ')} ${missing.length > 1 ? 'are' : 'is'} required`);
  return args;
}

/** Run main() when `moduleUrl` is the script node was started with; print the error and exit 1 on failure. */
export function runIfMain(moduleUrl, main) {
  if (!process.argv[1] || moduleUrl !== pathToFileURL(fs.realpathSync(process.argv[1])).href) return;
  try {
    main();
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

export const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
