# Changelog

All notable changes to this project are written here. The format follows [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added

- A stats readout for checks on phones, shown with `?stats=1`.
- Label textures in KTX2 for the real bottle.
- The model of the olive oil bottle.
- A size and triangle report for built assets, with limits that the checks enforce.
- Brass foil and paper grain on the label.

### Changed

- The browser tests on GitHub skip three tests that depend on speed or timing. They still run on the owner's Mac.
- On GitHub, release tags can no longer be moved or deleted, and the required check must come from GitHub Actions.
- The olive oil labels are the final artwork, in the brand's fonts, with a bottle number.
- The label is now 44 mm wide and sits on the flat face of the bottle.
- The inspection stage shows the real bottle (a Blender model with compressed textures), with the stand-in as the fallback.
- The tone mapper and the glass tint are the owner's choice.

## [0.1.0] - 2026-12-23

The first release: the inspection stage and the production workflow.

### Added

- The inspection stage: turn the bottle by drag, touch or arrow keys. An idle bottle sways.
- A closer view of the label.
- Variant switching, with a turn of the bottle.
- Add to cart: the bottle flies to the cart badge.
- The cart panel: quantities, remove and subtotal.
- Placeholder sounds, with a mute button.
- A phone layout.
- A fallback when 3D is not available.
- The production workflow: local guard, formatter and strict lint, agent rules and hooks, checks on pull requests, pull-request template and Dependabot settings.
- Protection of `main` on GitHub: every change arrives through a pull request with a passing check, and is merged as one commit.
