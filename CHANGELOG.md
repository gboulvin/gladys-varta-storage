# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-02

### Added

- First version of the Varta Storage integration, created from the Gladys JavaScript template.
- Local reading of a VARTA pulse / element battery (`/cgi/ems_data.xml`): battery level, charge, discharge and grid power.
- Scene triggers "Battery low" and "Battery unreachable", scene action "Read the battery now", dashboard widget "Battery status".
- "Test the connection" button, configurable refresh interval and low-charge threshold.
- Manifest texts and documentation in English, French, German and Spanish; new cover image.

### Removed

- The template demo devices (weather station, plug, light, switch, motion sensor, camera) and their tests.

[Unreleased]: https://github.com/gboulvin/gladys-varta-storage/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-varta-storage/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-varta-storage/releases/tag/v1.1.0
