# Varta Storage

Read your VARTA pulse / element battery locally: charge, charge and discharge power, grid power.

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **Varta Storage** and click **Install**.

## Configuration

Fill in **Battery address** (the local IP address of the battery, for example `192.168.1.50`), then use **Test the connection**. Optional: the refresh interval (one minute minimum) and the low-charge threshold (20 % by default). Everything stays on your local network: no account, no cloud.

## Usage

Create the **VARTA battery** device from the discovered devices. It exposes the battery level (%), the charge power (W), the discharge power (W) and the grid power (W, positive when importing). The values come from the battery's local XML page `/cgi/ems_data.xml`.

## Scenes and dashboards

- Trigger **Battery low**: fires once when the charge falls below the threshold (variables `soc`, `threshold`).
- Trigger **Battery unreachable**: fires after three failed reads in a row.
- Action **Read the battery now**: reads immediately and returns `soc`, `battery_power` and `grid_power`.
- Widget **Battery status**: charge gauge, charging and discharging power, connection, refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-varta-storage/issues).
