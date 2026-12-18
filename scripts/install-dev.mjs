#!/usr/bin/env node
// Copy the plugin tree into the Open Orpheus user plugin directory.
// Deliberately does NOT edit the Open Orpheus settings database: discover the
// copied plugin at startup, then enable it in Manage Open Orpheus -> Plugin Manager.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const meta = JSON.parse(readFileSync(join(ROOT, 'plugin', 'metadata.json'), 'utf8'));
if (!/^[a-z0-9][a-z0-9._-]*$/i.test(meta.id || '')) throw new Error('metadata.json id is missing or invalid');

const dataDir = process.env.OPEN_ORPHEUS_CUSTOM_DATA_DIR
  ? resolve(process.env.OPEN_ORPHEUS_CUSTOM_DATA_DIR)
  : join(process.env.APPDATA || join(homedir(), 'AppData', 'Roaming'), 'open-orpheus');
const pluginsDir = join(dataDir, 'plugins');
const target = join(pluginsDir, meta.id);
const userPluginsDir = join(dataDir, 'extrancm-openorheus', 'plugins');
const force = process.argv.includes('--force');

if (existsSync(target) && !force) {
  console.error('Already installed at: ' + target);
  console.error('Use --force to replace the copied plugin tree.');
  process.exit(1);
}
mkdirSync(pluginsDir, { recursive: true });
mkdirSync(userPluginsDir, { recursive: true });
if (existsSync(target)) rmSync(target, { recursive: true, force: true });
cpSync(join(ROOT, 'plugin'), target, { recursive: true });
console.log('Copied ExtraNCM OpenOrpheus to: ' + target);
let pluginCount = 0;
try { pluginCount = readdirSync(userPluginsDir).filter((f) => /\.plugin$/i.test(f)).length; } catch {}
console.log('User plugin directory: ' + userPluginsDir);
console.log('  Found ' + pluginCount + ' .plugin file(s) there. Put supported BetterNCM v1 .plugin files in this folder (one level only).');
console.log('');
console.log('Next steps (Open Orpheus has no plugin installer):');
console.log('  1. Restart Open Orpheus (plugin discovery runs at startup).');
console.log('  2. Open Manage Open Orpheus -> Plugin Manager and enable "' + (meta.name || meta.id) + '".');
console.log('This script did not modify the Open Orpheus settings database.');
console.log('If the version guard rejects this host, the plugin manager will show the activation error.');
