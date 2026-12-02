import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchBattery, normalizeHost, parseEmsXml } from '../src/varta.js';

const XML = `<?xml version="1.0"?>
<cgi><ems_data><SOC>63</SOC><P_ACCU>-1250</P_ACCU><P_GRID>40,5</P_GRID></ems_data></cgi>`;

test('parseEmsXml reads the charge and the powers', () => {
  assert.deepEqual(parseEmsXml(XML), { soc: 63, batteryPower: -1250, gridPower: 40.5 });
});

test('parseEmsXml understands id/value pairs and tolerates missing powers', () => {
  assert.deepEqual(parseEmsXml('<d><id>SOC</id><value>80</value></d>'), { soc: 80 });
});

test('parseEmsXml refuses an answer without a valid charge', () => {
  assert.throws(() => parseEmsXml('<html>nope</html>'), /SOC/);
  assert.throws(() => parseEmsXml('<a><SOC>140</SOC></a>'), /SOC/);
});

test('normalizeHost accepts addresses and rejects anything else', () => {
  assert.equal(normalizeHost(' http://192.168.1.50/ '), '192.168.1.50');
  assert.equal(normalizeHost('varta.local:8080'), 'varta.local:8080');
  for (const bad of ['', undefined, 'a/b', 'user@host', 'https://x', 'a b']) {
    assert.throws(() => normalizeHost(bad), /address/);
  }
});

test('fetchBattery calls the local XML page and reports HTTP errors', async () => {
  let url;
  const ok = async (u) => {
    url = u;
    return { ok: true, text: async () => XML };
  };
  assert.equal((await fetchBattery({ host: '10.0.0.2' }, ok)).soc, 63);
  assert.equal(url, 'http://10.0.0.2/cgi/ems_data.xml');
  await assert.rejects(
    fetchBattery({ host: '10.0.0.2' }, async () => ({ ok: false, status: 500 })),
    /500/,
  );
});
