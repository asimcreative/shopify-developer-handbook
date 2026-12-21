# Theme App Extensions

Theme app extensions are how apps add UI to Online Store 2.0 themes without editing theme code. An app ships app blocks (placed by merchants inside sections) and app embed blocks (global scripts or floating UI such as a chat button). When the app is uninstalled, its blocks disappear cleanly. This chapter is an overview for theme developers and for developers building a small app for a client.

[Back to the handbook](../README.md#chapters) | Previous: [Metafields and Metaobjects](06-metafields-and-metaobjects.md) | Next: [Performance](08-performance.md)

## Contents

- [Why theme app extensions exist](#why-theme-app-extensions-exist)
- [Extension structure](#extension-structure)
- [App blocks](#app-blocks)
- [App embed blocks](#app-embed-blocks)
- [Assets, snippets and locales](#assets-snippets-and-locales)
- [Reading app data](#reading-app-data)
- [Developing and releasing](#developing-and-releasing)
- [What theme developers must do](#what-theme-developers-must-do)
- [Checklist](#checklist)

## Why theme app extensions exist

Before OS 2.0, apps installed by writing snippets into `theme.liquid` and product templates. Uninstalling the app left dead code behind, theme updates removed the app's code, and two apps could break each other. Theme app extensions solve this:

- Merchants add, move and remove app blocks in the theme editor, like any block.
- App code is hosted by Shopify, versioned with the app and never copied into the theme.
- Uninstalling the app removes its blocks from every template automatically.
- App assets are served from the Shopify CDN.

## Extension structure

Theme app extensions live inside an app project created with Shopify CLI. Generate one with `shopify app generate extension` and choose the theme app extension template. The folder looks like this:

```text
extensions/store-reviews/
├── assets/              CSS, JavaScript and images used by the blocks
├── blocks/              App blocks and app embed blocks (.liquid with a schema)
├── locales/             Translations (en.default.json, en.default.schema.json)
├── snippets/            Liquid partials used by the blocks
└── shopify.extension.toml
```

The configuration file names the extension and its type:

```toml
name = "Store reviews"
type = "theme"
```

Blocks, snippets and assets follow the same rules as in a theme, with a few restrictions: no `layout/`, `templates/` or `sections/`, and file sizes are limited, so keep JavaScript and CSS small.

## App blocks

An app block is a Liquid file in `blocks/` whose schema sets `"target": "section"`. Merchants add it to any section that accepts `@app` blocks.

```liquid
{%- comment -%} extensions/store-reviews/blocks/star-rating.liquid {%- endcomment -%}
{%- assign rating = product.metafields.reviews.rating.value -%}
<div class="sr-rating" {{ block.shopify_attributes }}>
  {%- if rating != blank -%}
    <span class="sr-rating__stars" style="--sr-color: {{ block.settings.star_color }};" aria-hidden="true">
      {%- for i in (1..5) -%}
        {%- if rating.rating >= i -%}&#9733;{%- else -%}&#9734;{%- endif -%}
      {%- endfor -%}
    </span>
    <span class="visually-hidden">{{ 'rating.label' | t: value: rating.rating, max: rating.scale_max }}</span>
    {%- if block.settings.show_count -%}
      <span class="sr-rating__count">({{ product.metafields.reviews.rating_count.value | default: 0 }})</span>
    {%- endif -%}
  {%- endif -%}
</div>

{% schema %}
{
  "name": "Star rating",
  "target": "section",
  "stylesheet": "star-rating.css",
  "enabled_on": {
    "templates": ["product"]
  },
  "settings": [
    { "type": "color", "id": "star_color", "label": "Star color", "default": "#f5a623" },
    { "type": "checkbox", "id": "show_count", "label": "Show review count", "default": true }
  ]
}
{% endschema %}
```

Notes:

- `"stylesheet"` and `"javascript"` name files in the extension's `assets/` folder. Shopify loads them only on pages where the block is used, and loads the script with `defer`.
- `enabled_on` / `disabled_on` limit the templates where the block can be added, just like sections.
- The block sees the page objects (`product` on product pages), global objects and its own `block.settings`. It does not see the variables of the section around it.
- A rating metafield's `.value` is an object: the score is `rating.rating`, next to `rating.scale_min` and `rating.scale_max`. `rating.value` does not exist, so a comparison with it is never true and every star stays empty.
- Product ratings stored in the standard `reviews.rating` metafield are also used by Shopify for search and structured data, so writing ratings there is good practice for review apps.

## App embed blocks

App embed blocks are for code that is not tied to a place on the page: analytics, chat buttons, cookie banners, floating WhatsApp buttons. Their schema targets `head` or `body` (or `compliance_head` for consent tools that must load first). Merchants turn them on in **Theme settings > App embeds**. They are off by default.

```liquid
{%- comment -%} extensions/store-reviews/blocks/whatsapp-button.liquid {%- endcomment -%}
{%- if block.settings.phone != blank -%}
  <a
    class="wa-float wa-float--{{ block.settings.position }}"
    href="https://wa.me/{{ block.settings.phone | remove: '+' | remove: ' ' }}?text={{ block.settings.message | url_encode }}"
    target="_blank"
    rel="noopener"
  >
    <span class="visually-hidden">{{ 'whatsapp.label' | t }}</span>
    <img src="{{ 'whatsapp.svg' | asset_url }}" width="28" height="28" alt="">
  </a>
{%- endif -%}

{% schema %}
{
  "name": "WhatsApp button",
  "target": "body",
  "stylesheet": "whatsapp.css",
  "settings": [
    { "type": "text", "id": "phone", "label": "WhatsApp number", "info": "International format, for example 923000000000" },
    { "type": "text", "id": "message", "label": "Prefilled message", "default": "Hi, I have a question about my order." },
    {
      "type": "select",
      "id": "position",
      "label": "Position",
      "options": [
        { "value": "right", "label": "Bottom right" },
        { "value": "left", "label": "Bottom left" }
      ],
      "default": "right"
    }
  ]
}
{% endschema %}
```

Apps can link merchants straight to the app embed toggle in the theme editor with a deep link of the form `https://<store>.myshopify.com/admin/themes/current/editor?context=apps&activateAppId=<api-key>/<block-handle>`, which saves them from searching through theme settings.

## Assets, snippets and locales

- Reference extension assets with `asset_url`, just like in a theme: `{{ 'whatsapp.svg' | asset_url }}`. The URL points to the app's assets, not the theme's.
- Use `{% render 'snippet-name' %}` for snippets inside the extension. Extensions cannot render theme snippets, and themes cannot render extension snippets.
- Translations in `locales/` work with the `t` filter. Schema labels can use `t:` keys with `en.default.schema.json`.
- Scope CSS with a unique prefix (`sr-`, `wa-`) so it never collides with theme styles, and avoid styling global elements such as `body` or `button`.

## Reading app data

App blocks run on the storefront and cannot call the app's backend while rendering. Data reaches them in two ways:

1. **Metafields** that the app writes through the Admin API: app-owned metafields on the shop or products (read with `app.metafields` or the resource's metafields) or standard ones such as `reviews.rating`.
2. **JavaScript** that calls an app proxy or a public endpoint after the page loads.

Metafields are the fast path: the value is part of the cached page and needs no extra request. Use `"available_if"` in the schema with an app metafield to show a block only when a feature is enabled for the store, for example `"available_if": "{{ app.metafields.flags.ratings_enabled }}"`.

## Developing and releasing

```bash
# Preview the extension on a development store
shopify app dev

# Create and release an app version that includes the extension
shopify app deploy
```

`shopify app dev` gives a preview link where the app blocks are available in the theme editor. `shopify app deploy` creates a new app version; merchants receive the updated blocks without reinstalling.

## What theme developers must do

Theme app extensions only work if the theme cooperates:

- Use JSON templates and sections for every page, so app blocks have a place to go.
- Accept `{ "type": "@app" }` in the main product section, cart sections and general content sections (see [App blocks](04-sections-and-blocks-schema.md#app-blocks)).
- Render app blocks with `{% render block %}` in section block loops, or use `{% content_for 'blocks' %}` with theme blocks.
- Keep `{{ content_for_header }}` in the layout; app embeds and app scripts depend on it.
- Never copy an app's code into the theme to "save a request". It will break when the app updates.

## Checklist

- [ ] Main product, cart and general content sections accept `@app` blocks.
- [ ] App block files set the right `target` (`section`, `head`, `body` or `compliance_head`).
- [ ] Extension CSS and JavaScript are small, scoped and loaded through the schema.
- [ ] Block data comes from metafields where possible, not storefront API calls.
- [ ] App embeds are documented for merchants, with a deep link to turn them on.
- [ ] No app code is pasted into theme files.
