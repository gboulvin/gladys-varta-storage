// -----------------------------------------------------------------------------
// Device type: VARTA BATTERY (pulse / element), read locally.
//
// One battery per integration: its platform id is the fixed `main`, NOT the IP
// address, so changing the address in the configuration never creates a new
// device (external ids are forever).
//
// Besides the states, a poll fires two scene triggers, on TRANSITIONS only
// (the core admits 300 events per minute): `battery_low` when the charge falls
// under the configured threshold, `battery_unreachable` after repeated read
// failures.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { fetchBattery } from '../varta.js';

const DEVICE_TYPE = 'varta-battery';
const PLATFORM_DEVICE_ID = 'main';

const logger = createLogger({ name: DEVICE_TYPE });

export const FEATURE = {
  LEVEL: 'level',
  CHARGE_POWER: 'charge-power',
  DISCHARGE_POWER: 'discharge-power',
  GRID_POWER: 'grid-power',
};

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const BATTERY_LOW_TRIGGER = 'battery_low';
export const BATTERY_UNREACHABLE_TRIGGER = 'battery_unreachable';

// A single lost request is noise on a home network: report after this many.
const FAILURES_BEFORE_UNREACHABLE = 3;

// Last known situation, shared with the widget and the scene action.
const state = { reading: undefined, readAt: undefined, failures: 0, low: false, offline: false };

/** Last successful reading, if any. */
export function lastReading() {
  return state.reading ? { ...state.reading, readAt: state.readAt } : undefined;
}

export function isUnreachable() {
  return state.offline;
}

/** Forget everything (tests). */
export function resetBatteryState() {
  Object.assign(state, {
    reading: undefined,
    readAt: undefined,
    failures: 0,
    low: false,
    offline: false,
  });
}

let fetchImpl;
/** Replace the HTTP client (tests never touch the network). */
export function setFetchForTests(fn) {
  fetchImpl = fn;
}

async function fireEvent(gladys, key, data) {
  try {
    await gladys.publishSceneEvent(key, data);
  } catch (err) {
    logger.error(`Scene event ${key} failed`, err);
  }
}

/**
 * Read the battery, publish the states and fire the trigger transitions.
 * Throws when the battery cannot be read, so Gladys and the caller see it.
 */
export async function readBattery(gladys, config) {
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  let reading;
  try {
    reading = await fetchBattery(config, fetchImpl);
  } catch (err) {
    state.failures += 1;
    if (state.failures >= FAILURES_BEFORE_UNREACHABLE && !state.offline) {
      state.offline = true;
      await fireEvent(gladys, BATTERY_UNREACHABLE_TRIGGER, { device: ids.device });
    }
    throw err;
  }
  state.failures = 0;
  state.offline = false;
  state.reading = reading;
  state.readAt = Date.now();

  const states = [{ device_feature_external_id: ids.feature(FEATURE.LEVEL), state: reading.soc }];
  if (reading.batteryPower !== undefined) {
    states.push(
      {
        device_feature_external_id: ids.feature(FEATURE.CHARGE_POWER),
        state: Math.max(reading.batteryPower, 0),
      },
      {
        device_feature_external_id: ids.feature(FEATURE.DISCHARGE_POWER),
        state: Math.max(-reading.batteryPower, 0),
      },
    );
  }
  if (reading.gridPower !== undefined) {
    states.push({
      device_feature_external_id: ids.feature(FEATURE.GRID_POWER),
      state: reading.gridPower,
    });
  }
  await gladys.publishStates(states);

  const threshold = config.low_battery_threshold;
  if (reading.soc < threshold && !state.low) {
    state.low = true;
    await fireEvent(gladys, BATTERY_LOW_TRIGGER, {
      device: ids.device,
      soc: reading.soc,
      threshold,
    });
  } else if (reading.soc >= threshold) {
    state.low = false;
  }
  return reading;
}

const featureBase = { read_only: true, has_feedback: false, keep_history: true };

export const battery = {
  key: DEVICE_TYPE,

  sceneTriggers: [BATTERY_LOW_TRIGGER, BATTERY_UNREACHABLE_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'VARTA battery',
      external_id: ids.device,
      // Gladys polls once a minute; the user's own interval is applied by the
      // poll dispatcher (createPoller in ./index.js).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          ...featureBase,
          name: 'Battery level',
          external_id: ids.feature(FEATURE.LEVEL),
          category: DEVICE_FEATURE_CATEGORIES.BATTERY_STORAGE,
          type: DEVICE_FEATURE_TYPES.BATTERY_STORAGE.BATTERY_LEVEL,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
        },
        {
          ...featureBase,
          name: 'Charge power',
          external_id: ids.feature(FEATURE.CHARGE_POWER),
          category: DEVICE_FEATURE_CATEGORIES.BATTERY_STORAGE,
          type: DEVICE_FEATURE_TYPES.BATTERY_STORAGE.CHARGE_POWER,
          unit: DEVICE_FEATURE_UNITS.WATT,
          min: 0,
          max: 20000,
        },
        {
          ...featureBase,
          name: 'Discharge power',
          external_id: ids.feature(FEATURE.DISCHARGE_POWER),
          category: DEVICE_FEATURE_CATEGORIES.BATTERY_STORAGE,
          type: DEVICE_FEATURE_TYPES.BATTERY_STORAGE.DISCHARGE_POWER,
          unit: DEVICE_FEATURE_UNITS.WATT,
          min: 0,
          max: 20000,
        },
        {
          ...featureBase,
          name: 'Grid power',
          external_id: ids.feature(FEATURE.GRID_POWER),
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.POWER,
          unit: DEVICE_FEATURE_UNITS.WATT,
          min: -50000,
          max: 50000,
        },
      ],
    };
  },

  // Manifest action: the "Test the connection" button of the Configuration screen.
  actions: {
    async test_connection(gladys, { config }) {
      logger.info('Action test_connection');
      const { soc, batteryPower } = await fetchBattery(config, fetchImpl);
      const power = batteryPower === undefined ? '' : `, ${batteryPower} W`;
      return {
        en: `Battery reached: ${soc}%${power}.`,
        fr: `Batterie joignable : ${soc} %${power}.`,
        de: `Batterie erreichbar: ${soc} %${power}.`,
        es: `Batería alcanzada: ${soc} %${power}.`,
      };
    },
  },

  async onPoll(gladys, config) {
    const reading = await readBattery(gladys, config);
    logger.info(`Read: ${reading.soc}%`);
  },
};
