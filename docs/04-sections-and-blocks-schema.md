# Sections and Blocks Schema

The `{% schema %}` tag turns a Liquid file into something merchants can configure in the theme editor: a name, settings, blocks and presets. Getting the schema right is most of the work of a good section. This chapter covers section anatomy, every common setting type, section blocks, theme blocks, static blocks, app blocks and the rules that make sections easy to use.

[Back to the handbook](../README.md#chapters) | Previous: [Liquid Essentials](03-liquid-essentials.md) | Next: [JSON Templates and Section Groups](05-json-templates-and-section-groups.md)

## Contents

- [Anatomy of a section](#anatomy-of-a-section)
- [Setting types](#setting-types)
- [Section blocks](#section-blocks)
- [Presets and default content](#presets-and-default-content)
- [Where a section can be added](#where-a-section-can-be-added)
- [Theme blocks](#theme-blocks)
- [Static blocks](#static-blocks)
- [App blocks](#app-blocks)
- [Global theme settings](#global-theme-settings)
- [Schema design rules](#schema-design-rules)
- [Checklist](#checklist)

## Anatomy of a section

A section is a Liquid file in `sections/` with markup, optional `{% stylesheet %}` / `{% javascript %}` tags and exactly one `{% schema %}` tag containing JSON.

```liquid
{%- comment -%} sections/announcement-text.liquid {%- endcomment -%}
<div class="announcement color-{{ section.settings.color_scheme }}">
  <div class="page-width">
    {%- if section.settings.text != blank -%}
      <p class="announcement__text">{{ section.settings.text }}</p>
    {%- endif -%}
    {%- if section.settings.link != blank -%}
      <a href="{{ section.settings.link }}">{{ section.settings.link_label | escape }}</a>
    {%- endif -%}
  </div>
</div>

{% schema %}
{
  "name": "Announcement text",
  "tag": "section",
  "class": "section-announcement",
  "settings": [
    {
      "type": "inline_richtext",
      "id": "text",
      "label": "Text",
      "default": "Cash on delivery available across Pakistan"
    },
    {
      "type": "url",
      "id": "link",
      "label": "Link"
    },
    {
      "type": "text",
      "id": "link_label",
      "label": "Link label",
      "default": "Learn more"
    },
    {
      "type": "color_scheme",
      "id": "color_scheme",
      "label": "Color scheme",
      "default": "scheme-1"
    }
  ],
  "presets": [
    {
      "name": "Announcement text"
    }
  ]
}
{% endschema %}
```

Top-level schema attributes:

| Attribute | Purpose |
| --- | --- |
| `name` | Name in the editor (25 characters max). Use a `t:` key in themes you translate. |
| `tag` | Wrapper element: `div` (default), `section`, `article`, `aside`, `header` or `footer`. |
| `class` | Extra class on the wrapper element Shopify adds around every section. |
| `limit` | How many times the section can appear in a template (`1` or `2`). |
| `settings` | Section settings, read with `section.settings.id`. |
| `blocks` | Block types the section accepts. |
| `max_blocks` | Maximum blocks in this section (up to 50). |
| `presets` | Makes the section available in "Add section" with default settings and blocks. |
| `enabled_on` / `disabled_on` | Restrict where the section can be added. |
| `locales` | Section-specific translations (prefer the theme `locales/` files). |

Shopify wraps every section in `<div id="shopify-section-{{ section.id }}" class="shopify-section">`. Do not hard-code IDs that assume one instance; derive them from `section.id`.

## Setting types

Basic inputs:

| Type | Returns | Notes |
| --- | --- | --- |
| `text` | string | Single line. |
| `textarea` | string | Multi-line plain text. |
| `richtext` | HTML string | Paragraphs, bold, italic, links. Default must be wrapped in `<p>`. |
| `inline_richtext` | HTML string | Bold, italic and links without paragraph tags; good for headings. |
| `number` | number | Free number input. Optional `placeholder`. |
| `range` | number | Slider. Needs `min`, `max`, `step`, `default`; at most 101 steps. Optional `unit`. |
| `checkbox` | boolean | Always set a `default`. |
| `select` | string | Dropdown. Needs `options` with `value` and `label`. |
| `radio` | string | Like `select`, shown as radio buttons. |
| `text_alignment` | string | `left`, `center` or `right`. |

Specialized inputs:

| Type | Returns | Notes |
| --- | --- | --- |
| `image_picker` | image object or nil | Use with `image_url` and `image_tag`. |
| `video` | video object | A video uploaded to Shopify. |
| `video_url` | URL object | YouTube or Vimeo. Needs `accept`: `["youtube", "vimeo"]`. |
| `url` | string | Link picker (products, collections, pages, external). |
| `color` | color object | Hex default such as `#121212`. |
| `color_background` | string | CSS background, including gradients. |
| `color_scheme` / `color_scheme_group` | scheme | Theme-wide color schemes (Dawn pattern). |
| `font_picker` | font object | Needs a `default` such as `assistant_n4`. |
| `product` / `product_list` | product / array | `product_list` takes an optional `limit`. |
| `collection` / `collection_list` | collection / array | |
| `page`, `blog`, `article`, `link_list` | object | `link_list` returns a menu. |
| `metaobject` / `metaobject_list` | metaobject / array | Needs `metaobject_type`. |
| `html`, `liquid` | string | Raw code inputs for power users. Avoid in client themes. |

Sidebar-only settings (`header`, `paragraph`) have no `id`; they group and explain settings.

```json
{
  "name": "Product highlights",
  "settings": [
    {
      "type": "header",
      "content": "Layout"
    },
    {
      "type": "range",
      "id": "columns",
      "label": "Columns on desktop",
      "min": 2,
      "max": 5,
      "step": 1,
      "default": 4
    },
    {
      "type": "select",
      "id": "image_ratio",
      "label": "Image ratio",
      "options": [
        { "value": "adapt", "label": "Adapt to image" },
        { "value": "portrait", "label": "Portrait" },
        { "value": "square", "label": "Square" }
      ],
      "default": "square"
    },
    {
      "type": "checkbox",
      "id": "show_vendor",
      "label": "Show vendor",
      "default": false
    },
    {
      "type": "paragraph",
      "content": "Products come from the collection selected below."
    },
    {
      "type": "collection",
      "id": "collection",
      "label": "Collection"
    }
  ]
}
```

Settings can be shown or hidden based on other settings with `visible_if`, which takes a Liquid condition. For example, show a button label only when the button is enabled: `"visible_if": "{{ section.settings.show_button }}"`.

## Section blocks

Blocks are repeatable items inside a section: slides, columns, FAQ rows. Section blocks are defined inside the section schema and only exist in that section.

```liquid
{%- comment -%} sections/trust-badges.liquid {%- endcomment -%}
<div class="trust-badges page-width">
  {%- for block in section.blocks -%}
    {%- case block.type -%}
      {%- when 'badge' -%}
        <div class="trust-badges__item" {{ block.shopify_attributes }}>
          {%- if block.settings.icon != blank -%}
            {{ block.settings.icon | image_url: width: 96 | image_tag: loading: 'lazy', alt: '' }}
          {%- endif -%}
          <p>{{ block.settings.title | escape }}</p>
        </div>
      {%- when 'text' -%}
        <div class="trust-badges__text rte" {{ block.shopify_attributes }}>
          {{ block.settings.text }}
        </div>
    {%- endcase -%}
  {%- endfor -%}
</div>

{% schema %}
{
  "name": "Trust badges",
  "tag": "section",
  "max_blocks": 6,
  "blocks": [
    {
      "type": "badge",
      "name": "Badge",
      "settings": [
        { "type": "image_picker", "id": "icon", "label": "Icon" },
        { "type": "text", "id": "title", "label": "Title", "default": "Cash on delivery" }
      ]
    },
    {
      "type": "text",
      "name": "Text",
      "limit": 1,
      "settings": [
        { "type": "richtext", "id": "text", "label": "Text", "default": "<p>Free returns within 7 days.</p>" }
      ]
    }
  ],
  "presets": [
    {
      "name": "Trust badges",
      "blocks": [
        { "type": "badge", "settings": { "title": "Cash on delivery" } },
        { "type": "badge", "settings": { "title": "Delivery in 3-5 days" } },
        { "type": "badge", "settings": { "title": "Easy returns" } }
      ]
    }
  ]
}
{% endschema %}
```

Always print `{{ block.shopify_attributes }}` on the block's root element. The theme editor uses those attributes to select, highlight and scroll to the block.

## Presets and default content

A section without `presets` cannot be added from the theme editor; it can only be placed in a JSON template by a developer. That is the right choice for page-specific sections such as `main-product`. Every reusable section should have a preset with sensible defaults so it looks complete the moment it is added.

- Give each preset a clear `name`; it is what merchants see in the section picker.
- Fill presets with realistic blocks, not one empty block.
- Use `category` to group presets in the picker (for example "Text", "Image", "Products").
- A section can have several presets, for example "Testimonials (grid)" and "Testimonials (slider)" with different defaults.

## Where a section can be added

Use `enabled_on` or `disabled_on` (not both) to control where a section can be added. Each accepts `templates` and `groups`.

```json
{
  "name": "Size guide",
  "settings": [
    { "type": "page", "id": "size_page", "label": "Size guide page" }
  ],
  "enabled_on": {
    "templates": ["product"]
  },
  "presets": [
    { "name": "Size guide" }
  ]
}
```

```json
{
  "name": "Newsletter",
  "settings": [
    { "type": "inline_richtext", "id": "heading", "label": "Heading", "default": "Join our newsletter" }
  ],
  "disabled_on": {
    "groups": ["header"]
  },
  "presets": [
    { "name": "Newsletter" }
  ]
}
```

Use `"templates": ["*"]` for every template and `"groups": ["header", "footer", "aside", "custom.overlay"]` for section groups.

## Theme blocks

Theme blocks live in their own files in `blocks/`. Any section that accepts `@theme` blocks can use them, and they can contain other blocks. Write a heading, a button or a product price once and use it everywhere.

```liquid
{%- comment -%} blocks/heading.liquid {%- endcomment -%}
{%- liquid
  assign tag = block.settings.tag
-%}
<{{ tag }} class="heading heading--{{ block.settings.size }}" {{ block.shopify_attributes }}>
  {{- block.settings.text -}}
</{{ tag }}>

{% schema %}
{
  "name": "Heading",
  "settings": [
    { "type": "inline_richtext", "id": "text", "label": "Text", "default": "Heading" },
    {
      "type": "select",
      "id": "tag",
      "label": "HTML tag",
      "options": [
        { "value": "h2", "label": "H2" },
        { "value": "h3", "label": "H3" },
        { "value": "p", "label": "Paragraph" }
      ],
      "default": "h2"
    },
    {
      "type": "select",
      "id": "size",
      "label": "Size",
      "options": [
        { "value": "small", "label": "Small" },
        { "value": "medium", "label": "Medium" },
        { "value": "large", "label": "Large" }
      ],
      "default": "medium"
    }
  ],
  "presets": [
    { "name": "Heading" }
  ]
}
{% endschema %}
```

A container block that accepts other theme blocks renders its children with `{% content_for 'blocks' %}`:

```liquid
{%- comment -%} blocks/group.liquid {%- endcomment -%}
<div class="group group--{{ block.settings.direction }}" {{ block.shopify_attributes }}>
  {% content_for 'blocks' %}
</div>

{% schema %}
{
  "name": "Group",
  "blocks": [{ "type": "@theme" }, { "type": "@app" }],
  "settings": [
    {
      "type": "select",
      "id": "direction",
      "label": "Direction",
      "options": [
        { "value": "row", "label": "Horizontal" },
        { "value": "column", "label": "Vertical" }
      ],
      "default": "column"
    }
  ],
  "presets": [
    { "name": "Group" }
  ]
}
{% endschema %}
```

A section uses theme blocks in exactly the same way:

```liquid
{%- comment -%} sections/custom-section.liquid {%- endcomment -%}
<div class="custom-section page-width">
  {% content_for 'blocks' %}
</div>

{% schema %}
{
  "name": "Custom section",
  "blocks": [{ "type": "@theme" }, { "type": "@app" }],
  "presets": [
    {
      "name": "Custom section",
      "blocks": [
        { "type": "heading" },
        { "type": "group" }
      ]
    }
  ]
}
{% endschema %}
```

Things to know:

- A section uses either theme blocks or its own section blocks, not both.
- Block files whose name starts with an underscore (`_slide.liquid`) are **private**: they are not offered through `@theme` and are only used where a schema names them explicitly, such as a slideshow that accepts only `_slide`.
- Keep each theme block self-contained: read its own `block.settings` plus global and page objects such as `product`, and avoid depending on the settings of whichever section happens to contain it.

## Static blocks

A static block is a theme block that the section renders at a fixed position. Merchants can edit its settings but cannot move or delete it, which is useful for parts of a layout that must always exist, such as the price on a product page.

```liquid
<div class="product-info">
  {% content_for 'block', type: 'heading', id: 'product-title' %}
  {% content_for 'block', type: 'price', id: 'price' %}
  {% content_for 'blocks' %}
</div>
```

The `id` must be unique within the section; it links the static block to its saved settings in the template JSON. Dynamic blocks rendered by `{% content_for 'blocks' %}` can sit next to static ones.

## App blocks

Apps from the Shopify App Store add content through app blocks (see [Theme App Extensions](07-theme-app-extensions.md)). A section accepts them by listing `@app` in its blocks. With section blocks, render them in the block loop:

```liquid
{%- for block in section.blocks -%}
  {%- case block.type -%}
    {%- when '@app' -%}
      {% render block %}
    {%- when 'title' -%}
      <h1 {{ block.shopify_attributes }}>{{ product.title | escape }}</h1>
  {%- endcase -%}
{%- endfor -%}

{% schema %}
{
  "name": "Product information",
  "blocks": [
    { "type": "@app" },
    { "type": "title", "name": "Title", "limit": 1 }
  ]
}
{% endschema %}
```

Accept `@app` in the main product section and in general content sections. Merchants install review, upsell and badge apps there; without `@app` they have to ask a developer to edit code.

## Global theme settings

`config/settings_schema.json` defines the settings under **Theme settings** in the editor. It is an array of groups. The first entry (`theme_info`) describes the theme.

```json
[
  {
    "name": "theme_info",
    "theme_name": "Client Theme",
    "theme_version": "1.0.0",
    "theme_author": "Your Studio",
    "theme_documentation_url": "https://example.com/docs",
    "theme_support_url": "https://example.com/support"
  },
  {
    "name": "Cart",
    "settings": [
      {
        "type": "select",
        "id": "cart_type",
        "label": "Cart type",
        "options": [
          { "value": "drawer", "label": "Drawer" },
          { "value": "page", "label": "Page" }
        ],
        "default": "drawer"
      },
      {
        "type": "number",
        "id": "free_shipping_threshold",
        "label": "Free shipping threshold (PKR)",
        "default": 5000
      }
    ]
  }
]
```

Read them anywhere with `settings.id`, for example `{{ settings.cart_type }}`.

## Schema design rules

- **Fewer, better settings.** Every setting is a decision for the merchant. Offer the ones that change real outcomes.
- **Stable IDs.** Renaming a setting `id` throws away saved values in every template. Add a new setting instead and migrate.
- **Defaults that look finished.** A newly added section should look good without changes.
- **Readable labels and `info` text.** Explain units and side effects: `"info": "Recommended: 1200 x 600 px"`.
- **Sidebar order follows page order.** Put settings in the order things appear on screen.
- **Translate the editor.** Use `t:` keys for names, labels and options in themes for more than one market (see [Localization](11-localization-and-theme-quality.md#schema-translations)).

## Checklist

- [ ] Every section has exactly one valid `{% schema %}` with a short `name`.
- [ ] Reusable sections have at least one preset with realistic defaults.
- [ ] Every block root element outputs `{{ block.shopify_attributes }}`.
- [ ] Main sections and content sections accept `@app` blocks.
- [ ] `range` settings have `min`, `max`, `step` and a `default` on a step.
- [ ] `select` and `radio` defaults match one of their options.
- [ ] Setting IDs are never renamed after the theme is live.
- [ ] Shared UI is written once as a theme block or snippet.
