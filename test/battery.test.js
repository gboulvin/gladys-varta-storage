import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  BATTERY_LOW_TRIGGER,
  BATTERY_UNREACHABLE_TRIGGER,
  resetBatteryState,
  setFetchForTests,
} from '../src/devices/battery.js';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { BATTERY_STATUS_WIDGET, WIDGETS } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ host: '10.0.0.2' });
let soc;
let failing;
let gladys;

const xml = () => `<d><SOC>${soc}</SOC><P_ACCU>500</P_ACCU><P_GRID>-20</P_GRID></d>`;

beforeEach(() => {
  resetBatteryState();
  soc = 50;
  failing = false;
  gladys = createFakeGladys();
  setFetchForTests(async () => {
    if (failing) throw new Error('timeout');
    return { ok: true, text: async () => xml() };
  });
});

const [blueprint] = DEVICE_BLUEPRINTS;

test('every feature carries name, min, max, read_only and has_feedback', () => {
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const f of device.features) {
      for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(f[key], undefined, `${f.external_id} lacks ${key}`);
      }
    }
  }
});

test('device external_ids are stable and routed back to the blueprint', () => {
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(findBlueprintByDevice(gladys, device), blueprint);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'x' }), undefined);
  // The address is not part of the id: changing it keeps the device.
  const other = buildDiscoveredDevices(gladys, normalizeConfig({ host: '10.9.9.9' }));
  assert.equal(other[0].external_id, device.external_id);
});

test('a poll publishes the level and the split battery and grid powers', async () => {
  await blueprint.onPoll(gladys, config);
  const published = gladys.fake.states.map((s) => s.state);
  assert.deepEqual(published, [50, 500, 0, -20]);
});

test('battery_low fires once on the crossing, and again after a recovery', async () => {
  soc = 10;
  await blueprint.onPoll(gladys, config);
  await blueprint.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, BATTERY_LOW_TRIGGER);
  assert.equal(gladys.fake.sceneEvents[0].data.soc, 10);
  soc = 60;
  await blueprint.onPoll(gladys, config);
  soc = 5;
  await blueprint.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 2);
});

test('battery_unreachable fires after three failures in a row, once', async () => {
  failing = true;
  for (let i = 0; i < 5; i += 1) {
    await assert.rejects(blueprint.onPoll(gladys, config), /timeout/);
  }
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, BATTERY_UNREACHABLE_TRIGGER);
});

test('the poller applies the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const poll = createPoller();
  const [device] = buildDiscoveredDevices(gladys, config);
  const slow = normalizeConfig({ host: '10.0.0.2', poll_frequency: 300 });
  assert.equal(await poll(gladys, device, slow), true);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, device, slow), false);
  t.mock.timers.tick(240_000);
  assert.equal(await poll(gladys, device, slow), true);
});

test('the test_connection action answers in the four languages', async () => {
  const message = await blueprint.actions.test_connection(gladys, { config });
  for (const lang of ['en', 'fr', 'de', 'es']) assert.match(message[lang], /50/);
});

test('the refresh_battery scene action returns its declared outputs', async () => {
  const out = await SCENE_ACTIONS.refresh_battery(gladys, { fields: {}, config });
  assert.deepEqual(out, { soc: 50, battery_power: 500, grid_power: -20 });
});

test('the battery_status widget is valid, bound to real features, and refreshes', async () => {
  const widget = WIDGETS[BATTERY_STATUS_WIDGET];
  const content = await widget.get(gladys, { settings: {}, language: 'en', config });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(
    blueprint.buildDevice(gladys, config).features.map((f) => f.external_id),
  );
  for (const c of content.components.filter((c) => c.device_feature)) {
    assert.ok(featureIds.has(c.device_feature));
  }
  const toast = await widget.action(gladys, { actionKey: 'refresh', params: {}, config });
  assert.match(toast.en, /50/);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }), /Unknown/);
});
