# Shopify Developer Handbook: Online Store 2.0 Theme Development Guide

The Shopify Developer Handbook is a free, open-source Shopify theme development guide for Online Store 2.0 that covers Liquid, section and block schema, JSON templates, metafields and metaobjects, theme app extensions, the Shopify CLI workflow, performance, accessibility and copy-paste recipes. It is written by [Muhammad Asim Saleem](https://www.asimsaleem.dev) for developers who build and maintain Shopify themes for real stores, with Dawn and Horizon conventions and examples for Pakistani stores (PKR prices, cash on delivery, WhatsApp ordering, Urdu and RTL).

[![CI](https://github.com/asimcreative/shopify-developer-handbook/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/shopify-developer-handbook/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Shopify Online Store 2.0](https://img.shields.io/badge/Shopify-Online%20Store%202.0-7AB55C.svg?logo=shopify&logoColor=white)](https://shopify.dev/docs/storefronts/themes) [![Liquid](https://img.shields.io/badge/Liquid-templates-004c3f.svg)](https://shopify.dev/docs/api/liquid) [![Chapters: 11](https://img.shields.io/badge/chapters-11-success.svg)](#chapters) [![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

Every chapter ends with a checklist you can use in code review, and every JSON sample, Liquid snippet and section schema in this handbook is checked automatically: JSON must parse, Liquid tags must be balanced and schemas must follow Shopify's rules (see [Checks](#checks)).

## Table of contents

- [Who this is for](#who-this-is-for)
- [Features](#features)
- [Chapters](#chapters)
- [Quick reference](#quick-reference)
- [How to use this handbook](#how-to-use-this-handbook)
- [Checks](#checks)
- [FAQ](#faq)
- [Contributing](#contributing)
- [License](#license)
- [Author](#author)

## Who this is for

- **Web developers new to Shopify** who know HTML, CSS and JavaScript and want to learn Shopify theme development the current way, not from tutorials written for vintage themes.
- **Freelancers and agencies** who customize Dawn, Horizon or premium themes for clients and want a shared reference for code review.
- **Laravel, WordPress and PHP developers** moving into Shopify work who need the mental model fast: where things live, what Liquid can and cannot do, and how merchants edit themes.
- **Developers building stores for Pakistan and similar markets**, where cash on delivery, WhatsApp ordering, PKR prices and Urdu matter.

## Features

- **11 chapters** covering the full theme workflow, from folder structure to release review.
- **Real, working code**: sections with complete schemas, JSON templates, snippets, theme blocks, app blocks and JavaScript you can copy.
- **Online Store 2.0 only**: JSON templates, section groups, theme blocks, app blocks, dynamic sources. No vintage theme patterns.
- **Checklists** at the end of every chapter for code review and handover.
- **Performance and accessibility** built into the examples: responsive images, `defer` scripts, skip links, focus management, labelled forms.
- **Pakistan-ready recipes**: PKR money format, COD note with limit, free delivery bar, WhatsApp order button, delivery city attribute, Urdu RTL layout.
- **Automatically checked samples** with a dependency-free Node.js checker.

## Chapters

| # | Chapter | What you learn |
| --- | --- | --- |
| 1 | [Online Store 2.0 and Theme Structure](docs/01-online-store-2-0-and-theme-structure.md) | What OS 2.0 changed, theme folders, the layout file, how a page renders, Dawn and Horizon, limits |
| 2 | [Shopify CLI Workflow](docs/02-shopify-cli-workflow.md) | `theme dev`, push, pull, share, publish, `--only` / `--ignore`, `.shopifyignore`, Theme Check, GitHub integration, CI deploys |
| 3 | [Liquid Essentials](docs/03-liquid-essentials.md) | Objects, tags and filters, `blank`, loops and pagination, `render`, `{% doc %}`, the `liquid` tag, whitespace control, common mistakes |
| 4 | [Sections and Blocks Schema](docs/04-sections-and-blocks-schema.md) | Section anatomy, every setting type, section blocks, presets, `enabled_on`, theme blocks, static blocks, app blocks, `settings_schema.json` |
| 5 | [JSON Templates and Section Groups](docs/05-json-templates-and-section-groups.md) | Template format, blocks and `block_order`, alternate templates, `layout` and `wrapper`, header and footer groups |
| 6 | [Metafields and Metaobjects](docs/06-metafields-and-metaobjects.md) | Definitions, `.value`, types, dynamic sources, metaobjects, metaobject pages, pitfalls |
| 7 | [Theme App Extensions](docs/07-theme-app-extensions.md) | App blocks, app embed blocks, targets, `shopify.extension.toml`, assets, app data, what themes must support |
| 8 | [Performance](docs/08-performance.md) | `image_url` and `image_tag`, the LCP image, CSS and JavaScript loading, fonts, Liquid render time, Section Rendering API |
| 9 | [Accessibility](docs/09-accessibility.md) | Skip link, focus, visually hidden text, menus, drawers with `<dialog>`, forms and errors, live regions, contrast and motion |
| 10 | [Common Recipes](docs/10-common-recipes.md) | PKR money format, COD note, free shipping bar, related products, size chart, WhatsApp order, delivery estimate, low stock |
| 11 | [Localization and Theme Quality](docs/11-localization-and-theme-quality.md) | Locale files, the `t` filter, schema translations, language and country selector, Urdu RTL, Theme Check, Prettier, release review |

## Quick reference

Common questions and where they are answered:

- Why does my empty heading still render? [Truthy, falsy and blank](docs/03-liquid-essentials.md#truthy-falsy-and-blank)
- How do I stop overwriting the merchant's theme editor changes? [Pulling merchant changes](docs/02-shopify-cli-workflow.md#pulling-merchant-changes)
- Which setting types exist and what do they return? [Setting types](docs/04-sections-and-blocks-schema.md#setting-types)
- How do theme blocks and `content_for 'blocks'` work? [Theme blocks](docs/04-sections-and-blocks-schema.md#theme-blocks)
- How do I show a metafield or a metaobject? [Reading metafields in Liquid](docs/06-metafields-and-metaobjects.md#reading-metafields-in-liquid)
- How do I make images responsive? [Responsive images](docs/08-performance.md#responsive-images)
- How do I build an accessible cart drawer? [Drawers and modals](docs/09-accessibility.md#drawers-and-modals)
- How do I show prices as `Rs.4,599`? [PKR money format](docs/10-common-recipes.md#pkr-money-format)
- How do I support Urdu? [Right-to-left languages](docs/11-localization-and-theme-quality.md#right-to-left-languages)

## How to use this handbook

- **Learning Shopify theme development:** read chapters 1 to 5 in order, then pick topics as you need them.
- **Starting a client project:** follow [Shopify CLI Workflow](docs/02-shopify-cli-workflow.md) to set up Git, local development and safe deploys.
- **Code review:** link to a chapter checklist in pull request comments ("see the Performance checklist").
- **Copying code:** every sample is self-contained. Snippet names such as `product-card` or `icon-cart` refer to the snippets Dawn ships; rename them for your theme.

Read it offline by cloning the repository:

```bash
git clone https://github.com/asimcreative/shopify-developer-handbook.git
cd shopify-developer-handbook
npm test
```

## Checks

`npm test` runs three checks with Node.js 22 or later and no dependencies:

| Script | What it checks |
| --- | --- |
| `scripts/check.mjs` | Required files exist; every relative link and `#anchor` resolves; code fences are closed; each chapter has an intro, correct Previous / Next navigation, a Contents list that matches its sections and a final checklist; the README links every chapter. |
| `scripts/check-code.mjs` | Every JSON block parses. Every Liquid block has balanced tags (also inside `{% liquid %}`) and no deprecated `include`. Every `{% schema %}` and every JSON template, section group, block definition and `settings_schema.json` sample follows Shopify's rules: section names of 25 characters or less, known setting types, unique IDs, valid `range` steps and defaults, `select` defaults that match an option, preset block types that exist, `order` entries that exist. JavaScript samples pass `node --check`; CSS braces balance. |
| `node --test` | Unit tests for the checker helpers in `tests/`. |

```bash
npm test             # everything
npm run check        # links and chapter structure
npm run check:code   # code samples
```

## FAQ

### Is this an official Shopify resource?

No. It is an independent handbook. For API details always check [shopify.dev](https://shopify.dev/docs/storefronts/themes), which is the source of truth.

### Does it cover vintage (pre Online Store 2.0) themes?

No. Vintage themes cannot use app blocks, JSON templates or theme blocks. If you maintain one, the best advice is to migrate it.

### Does it cover the Dawn or Horizon theme?

Both are covered. Examples follow Dawn conventions because most themes and tutorials do; theme blocks and static blocks (the Horizon approach) are explained in [Sections and Blocks Schema](docs/04-sections-and-blocks-schema.md#theme-blocks).

### Can I change checkout with Liquid?

No. Checkout is customized with checkout settings, branding and checkout UI extensions, not theme Liquid. This handbook covers the online store theme.

### Is the Shopify Developer Handbook free, and can I use the code in client projects?

Yes. It is free to read and everything is MIT licensed, including the code samples, so you can copy them into client themes.

### Why the Pakistan examples?

Cash on delivery, WhatsApp ordering, PKR formatting and Urdu are everyday requirements for stores in Pakistan and are rarely covered in Shopify guides. The patterns apply to any market with a settings change.

## Contributing

Corrections and new recipes are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and run `npm test` before you open a pull request.

## License

[MIT](LICENSE) © 2026 Muhammad Asim Saleem

Shopify, Liquid, Dawn and Horizon are trademarks or projects of Shopify Inc. This handbook is not affiliated with or endorsed by Shopify.

## Author

Built by [Asim Saleem](https://www.asimsaleem.dev), a web developer in Karachi, Pakistan, working with Laravel, PHP, JavaScript, WordPress and Shopify.

- Website: [asimsaleem.dev](https://www.asimsaleem.dev)
- GitHub: [@asimcreative](https://github.com/asimcreative)
