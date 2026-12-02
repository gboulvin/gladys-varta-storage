// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions`, handled here by key, registered by index.js with
// `gladys.onSceneAction`. Throwing fails THIS action only.
// Scene TRIGGERS are fired by the device (src/devices/battery.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { readBattery } from './devices/battery.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the battery now (instead of waiting for the next poll) and expose
  // the values to the next actions of the scene.
  async refresh_battery(gladys, { config }) {
    logger.info('Scene action refresh_battery');
    const reading = await readBattery(gladys, config);
    return {
      soc: reading.soc,
      battery_power: reading.batteryPower ?? 0,
      grid_power: reading.gridPower ?? 0,
    };
  },
};
