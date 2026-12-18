import path from 'node:path';

// User data is shared with Open Orpheus only at its data root. Adapter-owned
// plugin files live in a dedicated subdirectory so they are never scanned by
// Open Orpheus's own plugin manager.
export function adapterDataRoot({ env = process.env, userData } = {}) {
  const custom = env && env.OPEN_ORPHEUS_CUSTOM_DATA_DIR;
  if (typeof custom === 'string' && custom.trim()) return path.resolve(custom);
  if (!userData) throw new Error('userData is required when OPEN_ORPHEUS_CUSTOM_DATA_DIR is not set');
  return path.resolve(userData);
}

export function userPluginsDir(options) {
  return path.join(adapterDataRoot(options), 'extrancm-openorheus', 'plugins');
}

export function adapterUnpackedDir(options) {
  return path.join(adapterDataRoot(options), 'extrancm-openorheus', 'unpacked');
}
