# Online Store 2.0 and Theme Structure

Online Store 2.0 (OS 2.0) is the theme architecture every modern Shopify theme uses: JSON templates, sections on every page, app blocks and theme blocks that merchants arrange in the theme editor. This chapter explains how an OS 2.0 theme is laid out on disk, what each folder is for and how a request turns into HTML, so the rest of the handbook has a shared vocabulary.

[Back to the handbook](../README.md#chapters) | Next: [Shopify CLI Workflow](02-shopify-cli-workflow.md)

## Contents

- [What Online Store 2.0 changed](#what-online-store-20-changed)
- [Theme folder structure](#theme-folder-structure)
- [The layout file](#the-layout-file)
- [How a page is rendered](#how-a-page-is-rendered)
- [Dawn, Horizon and starting points](#dawn-horizon-and-starting-points)
- [Limits worth knowing](#limits-worth-knowing)
- [Checklist](#checklist)

## What Online Store 2.0 changed

Before OS 2.0, only the home page could be built from sections. Product, collection and other templates were Liquid files, so every layout change on those pages meant editing code. OS 2.0 introduced:

| Feature | What it means for developers |
| --- | --- |
| **JSON templates** | A template is a JSON file that lists sections and their settings. Merchants can add, remove and reorder sections on any page. |
| **Sections everywhere** | Every page type (product, collection, page, blog, cart, search, 404 and more) is built from sections. |
| **Section groups** | The header, footer and other shared areas are JSON files of sections, so merchants can edit them like any template. |
| **App blocks** | Apps add UI through blocks in the theme editor instead of injecting code into theme files. |
| **Dynamic sources** | Section and block settings can be connected to metafields, so content comes from product data instead of being typed into every template. |
| **Alternate templates** | `product.preorder.json` or `page.contact.json` give merchants different layouts for different products or pages. |
| **Theme blocks** | Reusable blocks live in their own files in `blocks/`, can be nested and are shared by every section that accepts them. |

The practical rule: put layout and content decisions in JSON (merchant-editable), keep markup and logic in Liquid sections, blocks and snippets.

## Theme folder structure

A theme is a folder with a fixed set of top-level directories. Shopify ignores anything else when you upload a theme.

```text
my-theme/
├── assets/          CSS, JavaScript, images and fonts served from the Shopify CDN
├── blocks/          Theme blocks: reusable, nestable blocks (one file per block)
├── config/
│   ├── settings_schema.json   Global theme settings shown under "Theme settings"
│   └── settings_data.json     Saved values of those settings (written by the editor)
├── layout/
│   ├── theme.liquid           Wraps every page
│   └── password.liquid        Wraps the password page
├── locales/
│   ├── en.default.json        Storefront translations
│   └── en.default.schema.json Theme editor translations
├── sections/        Sections (.liquid) and section groups (.json)
├── snippets/        Reusable Liquid partials rendered with {% render %}
└── templates/
    ├── index.json, product.json, collection.json, cart.json ...
    ├── product.preorder.json  An alternate product template
    └── customers/             Classic customer account templates
```

What goes where:

- **`assets/`** holds static files. Reference them with the `asset_url` filter so they are served from the CDN with a cache-busting version. Do not put Liquid logic in assets; a `.css.liquid` or `.js.liquid` asset is rendered once and cannot read page data.
- **`sections/`** holds the building blocks merchants add to templates. Each section is a Liquid file with a `{% schema %}` tag. Section group files (`header-group.json`, `footer-group.json`) also live here.
- **`blocks/`** holds theme blocks. A theme block is a Liquid file with its own schema and can be used by any section that accepts `@theme` blocks.
- **`snippets/`** holds partials that are rendered from sections, blocks or the layout. Snippets have no schema and are not visible in the theme editor.
- **`templates/`** holds one file per page type. Most are JSON; a few special templates such as `gift_card.liquid` stay as Liquid.
- **`config/settings_data.json`** is written by the theme editor. Pull it before editing by hand, or you will overwrite merchant changes (see [Pulling merchant changes](02-shopify-cli-workflow.md#pulling-merchant-changes)).

## The layout file

`layout/theme.liquid` wraps every page that uses the default layout. It must output two objects:

- `{{ content_for_header }}` inside `<head>`: Shopify injects analytics, app scripts and editor scripts here. Never remove it or modify its output.
- `{{ content_for_layout }}` inside `<body>`: the rendered template goes here.

A minimal but realistic layout:

```liquid
<!doctype html>
<html lang="{{ request.locale.iso_code }}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>
      {{- page_title -}}
      {%- if current_page != 1 %} &ndash; {{ 'general.page' | t: page: current_page }}{% endif -%}
      {%- unless page_title contains shop.name %} &ndash; {{ shop.name }}{% endunless -%}
    </title>
    {%- if page_description -%}
      <meta name="description" content="{{ page_description | escape }}">
    {%- endif -%}
    <link rel="canonical" href="{{ canonical_url }}">

    {{ 'base.css' | asset_url | stylesheet_tag }}
    <script src="{{ 'global.js' | asset_url }}" defer></script>

    {{ content_for_header }}
  </head>
  <body>
    <a class="skip-to-content-link visually-hidden" href="#MainContent">
      {{- 'accessibility.skip_to_text' | t -}}
    </a>

    {% sections 'header-group' %}

    <main id="MainContent" role="main" tabindex="-1">
      {{ content_for_layout }}
    </main>

    {% sections 'footer-group' %}
  </body>
</html>
```

A template can choose another layout with the `"layout"` key in its JSON (for example a landing page without header and footer), or set it to `false` to render without a layout.

## How a page is rendered

When a visitor opens `/products/cotton-kurta`:

1. Shopify finds the product and the template assigned to it (`product.json`, or an alternate such as `product.preorder.json`).
2. Each section listed in the template's `order` array is rendered with its saved settings and blocks.
3. The combined section HTML becomes `content_for_layout`, which is placed inside `layout/theme.liquid`.
4. Section groups referenced with `{% sections %}` in the layout (header, footer) are rendered in the same pass.
5. The page is cached by Shopify. Cached pages are why time-based Liquid (such as `'now' | date`) can show stale values; do time-sensitive work in JavaScript.

Inside a section you have the global objects (`shop`, `settings`, `request`, `routes`, `cart`, `localization`), the page objects for that template (`product`, `collection`, `article` ...) and `section` itself with `section.settings`, `section.blocks` and `section.id`.

## Dawn, Horizon and starting points

- **Dawn** is Shopify's long-standing reference theme for OS 2.0. Its conventions (section naming such as `main-product.liquid`, `visually-hidden` utility, `section.index` based lazy loading, predictive search, cart drawer) are what most themes and tutorials follow, and this handbook uses them unless noted.
- **Horizon** is the newer reference theme family built around theme blocks: most UI lives in `blocks/` and sections are thin containers that render `{% content_for 'blocks' %}`. Study it when you build block-heavy themes.
- **Starter themes**: `shopify theme init` clones a minimal starter so you can build from a clean base instead of deleting half of Dawn.

For client work, the usual choice is to start from Dawn or Horizon (fast, accessible, maintained) and customize. Building from a starter makes sense when the design is far from any reference theme.

## Limits worth knowing

These limits shape how you design sections. Check the current Shopify documentation before relying on an exact number in a contract.

| Limit | Value |
| --- | --- |
| Sections per JSON template | 25 |
| Blocks per section | 50 |
| Section schema `name` | 25 characters |
| `range` setting | At most 101 steps between `min` and `max` |
| Settings `id` | Unique within a section or block |
| Products returned by `all_products` | 20 per page (use collections instead) |
| Items in a `for` loop over an array without `paginate` | 50 for most resource lists |

## Checklist

- [ ] The theme uses JSON templates for every page type that supports them.
- [ ] `layout/theme.liquid` outputs `content_for_header` and `content_for_layout`.
- [ ] Static files live in `assets/` and are referenced with `asset_url`.
- [ ] Reusable markup lives in snippets or theme blocks, not copied between sections.
- [ ] `config/settings_data.json` is pulled from the store before you edit it.
- [ ] Time-sensitive output is handled in JavaScript, not cached Liquid.
