// -----------------------------------------------------------------------------
// Dashboard widgets: declared in the manifest `widgets`, served here by key
// (`gladys.onWidgetGet`, `gladys.onWidgetAction`). The content is declarative:
// the core renders it with its own theme and translations.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, battery, isUnreachable, lastReading, readBattery } from './devices/battery.js';

const logger = createLogger({ name: 'widgets' });

export const BATTERY_STATUS_WIDGET = 'battery_status';
const ACTIONS = { REFRESH: 'refresh' };

function connectionStatus() {
  if (isUnreachable()) {
    return {
      value: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Inaccesible' },
      color: WIDGET_COLORS.DANGER,
    };
  }
  if (!lastReading()) {
    return {
      value: { en: 'Waiting', fr: 'En attente', de: 'Wartet', es: 'En espera' },
      color: WIDGET_COLORS.NEUTRAL,
    };
  }
  return {
    value: { en: 'Connected', fr: 'Connectée', de: 'Verbunden', es: 'Conectada' },
    color: WIDGET_COLORS.SUCCESS,
  };
}

function lowThresholdStatus(config) {
  const reading = lastReading();
  const low = reading !== undefined && reading.soc < config.low_battery_threshold;
  return {
    label: {
      en: 'Low-charge alert',
      fr: 'Alerte charge faible',
      de: 'Warnung niedriger Ladestand',
      es: 'Alerta de carga baja',
    },
    icon: 'bell',
    value: `${config.low_battery_threshold} %`,
    color: low ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
  };
}

export const WIDGETS = {
  [BATTERY_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${BATTERY_STATUS_WIDGET}`);
      const { features } = battery.buildDevice(gladys, config);
      const idOf = (key) => features.find((f) => f.external_id.endsWith(key)).external_id;
      return {
        // The connection and threshold rows are computed: refreshed on a
        // short TTL and after each action. The tiles are live.
        ttl_seconds: 60,
        components: [
          {
            type: 'gauge',
            label: {
              en: 'Charge',
              fr: 'Charge',
              de: 'Ladestand',
              es: 'Carga',
            },
            device_feature: idOf(FEATURE.LEVEL),
          },
          {
            type: 'value',
            label: {
              en: 'Charging',
              fr: 'Charge en cours',
              de: 'Laden',
              es: 'Cargando',
            },
            icon: 'battery-charging',
            device_feature: idOf(FEATURE.CHARGE_POWER),
          },
          {
            type: 'value',
            label: {
              en: 'Discharging',
              fr: 'Décharge en cours',
              de: 'Entladen',
              es: 'Descargando',
            },
            icon: 'battery',
            device_feature: idOf(FEATURE.DISCHARGE_POWER),
          },
          {
            type: 'status',
            items: [
              {
                label: {
                  en: 'Connection',
                  fr: 'Connexion',
                  de: 'Verbindung',
                  es: 'Conexión',
                },
                icon: 'wifi',
                ...connectionStatus(),
              },
              lowThresholdStatus(config),
            ],
          },
          {
            type: 'button',
            label: {
              en: 'Refresh now',
              fr: 'Rafraîchir maintenant',
              de: 'Jetzt aktualisieren',
              es: 'Actualizar ahora',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${BATTERY_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const { soc } = await readBattery(gladys, config);
        return {
          en: `Battery at ${soc}%.`,
          fr: `Batterie à ${soc} %.`,
          de: `Batterie bei ${soc} %.`,
          es: `Batería al ${soc} %.`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (config changed, reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
