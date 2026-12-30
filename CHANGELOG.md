# Changelog

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## Unreleased

### Fixed

- Accessibility chapter: the skip link stayed invisible when focused. Its `:focus` styles were overridden by the `!important` declarations of the `visually-hidden` class on the same element.

## 1.0.1 - 2026-12-21

### Fixed

- Common Recipes: the delivery city select had no empty first option, so orders from shoppers who did not touch it were saved with "Karachi", a city they never chose.
- Theme App Extensions and Metafields chapters: the score of a rating metafield is `metafield.value.rating`, not `metafield.value.value`. The star rating block compared against a property that does not exist, so it showed five empty stars for every product.
- `scripts/check-code.mjs` missed a code block whose opening fence had more than the language in its info string (for example ` ```liquid title="x" `): the block was skipped and the following text was read as code. The language is now the first word of the info string.

## 1.0.0 - 2026-12-16

### Added

- 11 chapters on Shopify theme development for Online Store 2.0: theme structure, Shopify CLI workflow, Liquid essentials, sections and blocks schema, JSON templates and section groups, metafields and metaobjects, theme app extensions, performance, accessibility, common recipes, and localization and theme quality.
- A checklist at the end of every chapter.
- Recipes for stores in Pakistan: PKR money format, cash on delivery note, free delivery progress bar, WhatsApp order button, delivery city attribute and Urdu RTL support.
- README with a chapter table, quick reference and FAQ.
- `scripts/check.mjs`: required files, relative links and anchors, closed code fences and chapter structure (intro, navigation, contents, checklist).
- `scripts/check-code.mjs`: JSON parsing, Liquid tag balance, Shopify schema rules for sections, blocks, templates, section groups and `settings_schema.json`, `node --check` for JavaScript and brace balance for CSS.
- Unit tests for the checker helpers, run with `node --test`.
- Contributing guide.
