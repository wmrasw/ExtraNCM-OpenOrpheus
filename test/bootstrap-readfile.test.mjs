import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../plugin/bootstrap-multi.js', import.meta.url), 'utf8');

test('bootstrap exposes v1 fs.readFile via the existing mountFile bridge and returns a Blob', async () => {
  assert.match(src, /readFile: function \(p\) \{ return bridgeRequest\('mountFile', \[String\(p\)\]\)\.then\(dataUrlToBlob\); \}/);
  const m = src.match(/(function dataUrlToBlob\(dataUrl\) \{[\s\S]*?\n    \})/);
  assert.ok(m, 'dataUrlToBlob helper should exist');
  const decode = new Function(m[1] + '; return dataUrlToBlob;')();
  const srcBytes = [0, 1, 2, 200, 255];
  const blob = decode('data:image/webp;base64,' + Buffer.from(srcBytes).toString('base64'));
  assert.ok(blob instanceof Blob);
  assert.equal(blob.size, srcBytes.length);
  assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())], srcBytes);
  assert.throws(() => decode('not-a-data-url'), /invalid file data URL/);
});
