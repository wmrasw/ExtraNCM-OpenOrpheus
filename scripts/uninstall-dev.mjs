#!/usr/bin/env node
// Remove a dev-installed copy of this plugin. Does not edit Open Orpheus settings.
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const meta = JSON.parse(readFileSync(join(ROOT, 'plugin', 'metadata.json'), 'utf8'));
if (!/^[a-z0-9][a-z0-9._-]*$/i.test(meta.id || '')) throw new Error('metadata.json id is missing or invalid');
const dataDir = process.env.OPEN_ORPHEUS_CUSTOM_DATA_DIR
  ? resolve(process.env.OPEN_ORPHEUS_CUSTOM_DATA_DIR)
  : join(process.env.APPDATA || join(homedir(), 'AppData', 'Roaming'), 'open-orpheus');
const target = join(dataDir, 'plugins', meta.id);
const userPluginsDir = join(dataDir, 'extrancm-openorheus', 'plugins');
if (!existsSync(target)) {
  console.log('Nothing to remove at: ' + target);
  process.exit(0);
}
rmSync(target, { recursive: true, force: true });
console.log('Removed: ' + target);
console.log('If it was still enabled in Plugin Manager, disable it there first/next; this script does not edit Open Orpheus settings.');
console.log('Your user plugin directory is separate and was left untouched: ' + userPluginsDir);
