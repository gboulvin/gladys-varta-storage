import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the host and coerces numbers coming from a form', () => {
  const config = normalizeConfig({
    host: ' 192.168.1.5 ',
    poll_frequency: '120',
    low_battery_threshold: '15',
  });
  assert.equal(config.host, '192.168.1.5');
  assert.equal(config.poll_frequency, 120);
  assert.equal(config.low_battery_threshold, 15);
});

test('normalizeConfig falls back to the default for an invalid number', () => {
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 60);
});
