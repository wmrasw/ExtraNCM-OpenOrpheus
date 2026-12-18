// Pure view-model builder for the Open Orpheus native configuration page.
// The Electron main realm reads the files and passes plain values in, so this
// helper stays dependency-free and is covered by node:test.

const MAX_TEXT = 700;

function text(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  try { return JSON.stringify(value); } catch { return String(value); }
}

function clip(value, max = MAX_TEXT) {
  const s = text(value);
  return s.length > max ? s.slice(0, max) + '…' : s;
}

function list(value) { return Array.isArray(value) ? value : []; }
function isString(value) { return typeof value === 'string' && value.length > 0; }

function pluginErrors(p) {
  const out = [];
  if (isString(p.sourceError)) out.push({ kind: 'source', message: clip(p.sourceError) });
  if (isString(p.onLoadError)) out.push({ kind: 'onLoad', message: clip(p.onLoadError) });
  for (const err of list(p.onLoadErrors)) out.push({ kind: 'onLoad', message: clip(err) });
  if (isString(p.onAllLoadedError)) out.push({ kind: 'onAllLoaded', message: clip(p.onAllLoadedError) });
  return out;
}

export function buildConfigStatus(input = {}) {
  const metadata = input.metadata && typeof input.metadata === 'object' ? input.metadata : {};
  const guard = input.guard && typeof input.guard === 'object' ? input.guard : null;
  const results = input.results && typeof input.results === 'object' ? input.results : null;
  const pluginFiles = list(input.pluginFiles).filter(isString);
  const loaded = list(results && results.loadedPluginsAfter).filter(isString);
  const loadedSet = new Set(loaded);
  const pluginResults = list(results && results.pluginResults).filter((p) => p && typeof p === 'object');

  const plugins = pluginResults.map((p) => {
    const errors = pluginErrors(p);
    const slug = text(p.slug || p.name || '');
    return {
      slug,
      name: text(p.name || p.slug || slug),
      version: text(p.version || ''),
      loaded: loadedSet.has(slug),
      sourceEvaluated: !!p.sourceEvaluated,
      errors,
    };
  });

  // Keep the loaded list visible even if a partial/older result has no pluginResults.
  const seen = new Set(plugins.map((p) => p.slug));
  for (const slug of loaded) if (!seen.has(slug)) plugins.push({ slug, name: slug, version: '', loaded: true, sourceEvaluated: true, errors: [] });

  const runtimeErrors = list(results && results.runtimeErrors).map((e) => clip(e)).filter(Boolean);
  const preloadErrors = list(results && results.preloadErrors).map((e) => clip(e)).filter(Boolean);
  const sourceErrors = plugins.flatMap((p) => p.errors.map((e) => ({ slug: p.slug, ...e })));
  const errors = [
    ...runtimeErrors.map((message) => ({ scope: 'runtime', message })),
    ...preloadErrors.map((message) => ({ scope: 'preload', message })),
    ...sourceErrors.map((e) => ({ scope: e.kind, slug: e.slug, message: e.message })),
  ];

  const atMs = results && typeof results.startedAt === 'number' ? results.startedAt : null;
  const guardErrors = list(guard && guard.errors).map((e) => clip(e, 300)).filter(Boolean);

  return {
    ok: true,
    generatedAt: new Date(typeof input.now === 'number' ? input.now : Date.now()).toISOString(),
    adapter: {
      id: text(metadata.id || ''),
      name: text(metadata.name || metadata.id || ''),
      version: text(metadata.version || ''),
      active: !!input.active,
      injected: !!input.injected,
      startedAt: typeof input.startedAt === 'number' ? new Date(input.startedAt).toISOString() : null,
    },
    environment: {
      guardOk: guard ? !!guard.ok : null,
      guardErrors,
      hostVersion: text(guard && guard.actual && guard.actual.hostVersion),
      electronVersion: text(guard && guard.actual && guard.actual.electronVersion),
      clientVersion: text((guard && guard.actual && guard.actual.clientVersion) || (results && results.clientVersion)),
      supported: guard && guard.supported ? { hostVersion: text(guard.supported.hostVersion), electronVersion: text(guard.supported.electronVersion), clientVersion: text(guard.supported.clientVersion) } : null,
    },
    paths: input.paths && typeof input.paths === 'object' ? input.paths : {},
    pluginFiles,
    injection: {
      hasResults: !!results,
      at: atMs == null ? null : new Date(atMs).toISOString(),
      resultMtime: input.resultMtime == null ? null : new Date(input.resultMtime).toISOString(),
      clientVersion: text(results && results.clientVersion),
      pluginCount: typeof (results && results.pluginCount) === 'number' ? results.pluginCount : plugins.length,
      loadedCount: loaded.length,
      loaded,
      loadOrder: list(results && results.multiLoadOrder).filter(isString),
      plugins,
      runtimeErrors,
      preloadErrors,
      sourceErrors,
      errorCount: errors.length,
      errors,
    },
  };
}
