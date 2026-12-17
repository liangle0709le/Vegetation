import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const modules = ['trialEngine', 'experiments', 'phenologyEngine', 'agronomyData', 'cultivars'];
const bundle = await build({
  stdin: {
    contents: modules.map(m => "export * from './" + m + "'").join('\n'),
    resolveDir: fileURLToPath(new URL('../src/engine/', import.meta.url)),
  },
  platform: 'node', bundle: true, format: 'esm', write: false,
});
const {
  AGRO_PROFILES, CROP_METADATA, CULTIVARS, WHEAT,
  EXPERIMENT_TEMPLATES, generateWeatherSeries, simulateTrial,
} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

function run(id) {
  const t = EXPERIMENT_TEMPLATES.find(x => x.id === id);
  return t.groups.map(g => simulateTrial(g, generateWeatherSeries(
    g.sowDoy, t.durationDays, { ...t.weatherCtrl, ...g.weatherOverride }, 2024
  ), 2024));
}

test('each crop has one representative and wheat shares one temperature profile', () => {
  for (const k of [...Object.keys(AGRO_PROFILES), 'citrus']) {
    assert.ok(CULTIVARS[k].name && CULTIVARS[k].url.startsWith('https://'));
  }
  assert.equal(AGRO_PROFILES.wheat.vernalization, WHEAT.vernalization);
  assert.equal(CROP_METADATA.wheat.baseTemp, WHEAT.baseTemp);
  assert.equal(AGRO_PROFILES.wheat.baseTemp, WHEAT.baseTemp);
});

test('winter wheat counts both 0 and 5, excludes out-of-range days and completes on day 45', () => {
  const crop = EXPERIMENT_TEMPLATES.find(x => x.id === 'vernalization-mystery').groups[0];
  const weather = [-0.1, 5.1, 0, 5, ...Array(43).fill(3)].map((tMean, i) =>
    ({ doy: i + 1, tMean, tMin: tMean - 1, tMax: tMean + 1, rainMm: 0, sunlightPct: 65 }));
  const before = simulateTrial(crop, weather.slice(0, -1));
  assert.equal(before.vernalizedDays, 44);
  assert.ok(!before.events.some(e => e.type === 'vernalization'));
  const after = simulateTrial(crop, weather);
  assert.equal(after.vernalizedDays, 45);
  assert.equal(after.events.find(e => e.type === 'vernalization').doy, 47);
});

test('autumn sowing completes vernalization and spring sowing produces no grain', () => {
  const [autumn, spring] = run('vernalization-mystery');
  assert.ok(autumn.daysToHeading && autumn.estimatedYield > 0);
  assert.equal(spring.daysToHeading, null);
  assert.equal(spring.estimatedYield, 0);
});

test('the grain-fill treatment never changes overwintering conditions', () => {
  const [control, treated] = run('dry-hot-wind');
  const start = control.records.findIndex(d => d.stage === 4);
  assert.ok(start > 0 && start < control.records.length - 1);
  assert.deepEqual(treated.records.slice(0, start + 1), control.records.slice(0, start + 1));
  assert.ok(treated.records[start + 1].tMean > control.records[start + 1].tMean);
});
