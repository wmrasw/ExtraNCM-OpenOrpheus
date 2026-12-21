import fs from 'node:fs';
import path from 'node:path';

function readObject(file) {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch {}
  return {};
}

// BetterNCM v1 app.readConfig/writeConfig: one JSON object in the host data directory,
// matching official ExtraNCM dataDir/config.json semantics (own key -> value; else def or null).
export function createAppConfigStore(filePath) {
  const file = path.resolve(String(filePath));
  return {
    file,
    read(key, def) {
      const obj = readObject(file);
      const k = String(key);
      return Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : (def === undefined ? null : def);
    },
    write(key, value) {
      const obj = readObject(file);
      obj[String(key)] = value;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = file + '.tmp-' + process.pid + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      try {
        fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), 'utf8');
        fs.renameSync(tmp, file);
      } catch (e) {
        try { fs.rmSync(tmp, { force: true }); } catch {}
        throw e;
      }
      return true;
    },
  };
}
