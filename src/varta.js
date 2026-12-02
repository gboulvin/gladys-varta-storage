// -----------------------------------------------------------------------------
// Local client of the VARTA pulse / element battery.
//
// The battery serves its live values as XML on the local network:
// `http://<host>/cgi/ems_data.xml`. No account, no cloud. The parser is
// deliberately tolerant (it indexes every leaf tag, and `<id>`/`<value>`
// pairs) and the names of the values are matched through the alias lists
// below, because firmware versions differ.
// -----------------------------------------------------------------------------

const REQUEST_TIMEOUT_MS = 8000;
const DATA_PATH = '/cgi/ems_data.xml';

// Only a host name or an IPv4/IPv6 address with an optional port: the value
// ends up in a URL, never accept a path, credentials or a scheme.
const HOST_PATTERN = /^[A-Za-z0-9.-]+(:\d{1,5})?$|^\[[0-9A-Fa-f:]+\](:\d{1,5})?$/;

// Candidate names of each value (compared in lower case).
const ALIASES = {
  soc: ['soc', 'soc_ems', 'battery_soc', 'state_of_charge'],
  // Positive = the battery charges, negative = it discharges.
  batteryPower: ['p_accu', 'pbat', 'battery_power', 'p_battery'],
  // Positive = the house imports from the grid, negative = it exports.
  gridPower: ['p_grid', 'pgrid', 'grid_power', 'p_netz'],
};

/** Strip an optional http:// prefix and trailing slash, then validate. */
export function normalizeHost(rawHost) {
  const host = String(rawHost ?? '')
    .trim()
    .replace(/^http:\/\//i, '')
    .replace(/\/+$/, '');
  if (!HOST_PATTERN.test(host)) {
    throw new Error('Invalid or missing battery address (IP or host name expected).');
  }
  return host;
}

/** Index the XML as a flat `name -> text` map (first occurrence wins). */
export function indexXml(xml) {
  const values = new Map();
  const add = (name, text) => {
    const key = name.trim().toLowerCase();
    if (key && text.trim() !== '' && !values.has(key)) {
      values.set(key, text.trim());
    }
  };
  for (const [, name, text] of xml.matchAll(/<([A-Za-z_][\w.-]*)(?:\s[^>]*)?>([^<]*)<\/\1>/g)) {
    add(name, text);
  }
  for (const [, id, value] of xml.matchAll(/<id>([^<]+)<\/id>\s*<value>([^<]*)<\/value>/gi)) {
    add(id, value);
  }
  return values;
}

function pick(values, aliases) {
  for (const alias of aliases) {
    const raw = values.get(alias);
    if (raw !== undefined) {
      const number = Number(raw.replace(',', '.'));
      if (Number.isFinite(number)) {
        return number;
      }
    }
  }
  return undefined;
}

/**
 * Turn the XML into a reading. The charge is mandatory: without it the
 * answer is not a VARTA one and the poll fails.
 * @returns {{ soc: number, batteryPower?: number, gridPower?: number }}
 */
export function parseEmsXml(xml) {
  const values = indexXml(String(xml));
  const soc = pick(values, ALIASES.soc);
  if (soc === undefined || soc < 0 || soc > 100) {
    throw new Error('The answer holds no valid battery charge (SOC).');
  }
  const reading = { soc };
  const batteryPower = pick(values, ALIASES.batteryPower);
  const gridPower = pick(values, ALIASES.gridPower);
  if (batteryPower !== undefined) reading.batteryPower = batteryPower;
  if (gridPower !== undefined) reading.gridPower = gridPower;
  return reading;
}

/**
 * Read the battery. `fetchImpl` is injectable so the tests never touch the
 * network.
 */
export async function fetchBattery(config, fetchImpl = fetch) {
  const host = normalizeHost(config.host);
  const response = await fetchImpl(`http://${host}${DATA_PATH}`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`The battery answered HTTP ${response.status}.`);
  }
  return parseEmsXml(await response.text());
}
