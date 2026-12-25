// Environment gate for the ExtraNCM OpenOrpheus adapter.
// Pure: callers pass the observed versions, so this can be tested without Electron.

export const SUPPORTED_HOST_VERSIONS = Object.freeze(['0.22.3', '0.22.4']);
export const SUPPORTED = Object.freeze({
  hostVersion: '0.22.4',
  hostVersions: SUPPORTED_HOST_VERSIONS,
  electronVersion: '45.7.0',
  clientVersion: '3.1.44.205670',
});

function text(value) {
  return value === undefined || value === null ? '' : String(value).trim();
}

export function checkEnvironment(environment) {
  const input = environment && typeof environment === 'object' ? environment : {};
  const actual = {
    hostVersion: text(input.hostVersion),
    electronVersion: text(input.electronVersion),
    clientVersion: text(input.clientVersion),
  };
  const errors = [];
  if (!SUPPORTED.hostVersions.includes(actual.hostVersion)) {
    errors.push('hostVersion: expected ' + SUPPORTED.hostVersions.join(' or ') + ', got ' + (actual.hostVersion || '(missing)'));
  }
  for (const key of ['electronVersion', 'clientVersion']) {
    if (actual[key] !== SUPPORTED[key]) {
      errors.push(key + ': expected ' + SUPPORTED[key] + ', got ' + (actual[key] || '(missing)'));
    }
  }
  return { ok: errors.length === 0, supported: { ...SUPPORTED, hostVersions: [...SUPPORTED.hostVersions] }, actual, errors };
}
