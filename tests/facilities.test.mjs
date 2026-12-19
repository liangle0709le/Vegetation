import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { houses } from '../src/atlas/houses.js';
import { buildHouse } from '../src/atlas/houseGeometry.js';

test('facility atlas includes both planted houses', () => {
  assert.equal(Object.keys(houses).length, 11);
  assert.ok(houses.solar[5].lettuce && houses.solar[5].soil);
  assert.ok(houses.glass[5].tomato && houses.glass[5].rack);
});

for (const [id, [name, , , , , parts]] of Object.entries(houses)) {
  test(name + ' has selectable geometry for every description', async () => {
    const compressed = await readFile(new URL('../public/facilities/' + id + '.json.gz', import.meta.url));
    const meshes = buildHouse(id, JSON.parse(gunzipSync(compressed).toString('utf8')));
    assert.deepEqual(new Set(meshes.map(m => m.name)), new Set(Object.keys(parts)));
    for (const { name: key, geometry: g, material } of meshes) {
      const [label, description] = parts[key];
      assert.ok(label.trim() && description.trim());
      assert.ok(g.boundingSphere.radius > 0 && Number.isFinite(g.boundingSphere.radius));
      assert.ok(g.index.count && g.index.count % 3 === 0);
      assert.ok(g.index.array.every(i => i < g.attributes.position.count));
      assert.equal(g.attributes.position.count, g.attributes.color.count);
      g.dispose();
      material.dispose();
    }
  });
}
