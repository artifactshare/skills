import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('plugin.json skills are "./" paths to existing SKILL.md folders', () => {
  const plugin = JSON.parse(fs.readFileSync(path.join(rootDir, '.claude-plugin', 'plugin.json'), 'utf8'));
  for (const skillPath of plugin.skills) {
    assert.ok(skillPath.startsWith('./'), `Claude Code rejects skills entries without "./": ${skillPath}`);
    assert.ok(fs.existsSync(path.join(rootDir, skillPath, 'SKILL.md')), `Missing SKILL.md under ${skillPath}`);
  }
});
