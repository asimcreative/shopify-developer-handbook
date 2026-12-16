# JSON Templates and Section Groups

JSON templates decide which sections appear on a page, in what order and with which settings. Section groups do the same for shared areas such as the header and footer. Most of these files are written by the theme editor, but developers create the defaults, alternate templates and the structure merchants start from. This chapter explains the file format and how to work with it safely.

[Back to the handbook](../README.md#chapters) | Previous: [Sections and Blocks Schema](04-sections-and-blocks-schema.md) | Next: [Metafields and Metaobjects](06-metafields-and-metaobjects.md)

## Contents

- [Anatomy of a JSON template](#anatomy-of-a-json-template)
- [Blocks inside a template](#blocks-inside-a-template)
- [Alternate templates](#alternate-templates)
- [Template-level options](#template-level-options)
- [Section groups](#section-groups)
- [Liquid templates that remain](#liquid-templates-that-remain)
- [Editing JSON safely](#editing-json-safely)
- [Checklist](#checklist)

## Anatomy of a JSON template

A JSON template has two required keys:

- `sections`: an object whose keys are section IDs (unique in the template) and whose values describe each section instance.
- `order`: an array of section IDs in the order they render.

```json
{
  "sections": {
    "main": {
      "type": "main-page",
      "settings": {
        "padding_top": 36,
        "padding_bottom": 36
      }
    },
    "faq": {
      "type": "collapsible-content",
      "settings": {
        "heading": "Frequently asked questions"
      }
    }
  },
  "order": ["main", "faq"]
}
```

Each section instance has:

| Key | Purpose |
| --- | --- |
| `type` | The section file name in `sections/`, without `.liquid`. |
| `settings` | Saved values for the section settings (by setting `id`). |
| `blocks` | Saved blocks, keyed by block ID. |
| `block_order` | Order of the blocks. |
| `disabled` | `true` hides the section without deleting it. |
| `custom_css` | Custom CSS the merchant added in the editor. |

A section ID that is listed in `sections` but not in `order` is not rendered. A section ID in `order` that does not exist in `sections` is an error.

## Blocks inside a template

Blocks work the same way as sections: an object keyed by ID plus an order array.

```json
{
  "sections": {
    "main": {
      "type": "main-product",
      "blocks": {
        "vendor": {
          "type": "text",
          "settings": { "text": "{{ product.vendor }}" }
        },
        "title": {
          "type": "title",
          "settings": {}
        },
        "price": {
          "type": "price",
          "settings": {}
        },
        "cod_note": {
          "type": "text",
          "settings": { "text": "Cash on delivery available" }
        },
        "buy_buttons": {
          "type": "buy_buttons",
          "settings": { "show_dynamic_checkout": true }
        }
      },
      "block_order": ["vendor", "title", "price", "cod_note", "buy_buttons"],
      "settings": {
        "enable_sticky_info": true
      }
    },
    "related": {
      "type": "related-products",
      "settings": {
        "heading": "You may also like",
        "products_to_show": 4
      }
    }
  },
  "order": ["main", "related"]
}
```

A setting value such as `"{{ product.vendor }}"` or `"{{ product.metafields.custom.fabric.value }}"` is a **dynamic source**: the theme editor stored a connection to product data instead of fixed text. See [Dynamic sources](06-metafields-and-metaobjects.md#dynamic-sources).

With theme blocks, blocks can contain blocks. Nested blocks use the same `blocks` / `block_order` pair inside the parent block, and static blocks are marked with `"static": true`.

## Alternate templates

Create another template for the same page type by adding a suffix: `product.preorder.json`, `collection.sale.json`, `page.contact.json`. Merchants assign them per resource in the admin (the **Theme template** box on a product, collection or page).

Typical alternate templates:

- `product.preorder.json`: a pre-order notice block and a different button label.
- `product.bundle.json`: a bundle builder section.
- `page.contact.json`: a contact form section.
- `page.faq.json`: FAQ sections driven by a metaobject.
- `collection.landing.json`: a campaign landing page with a banner and featured products.

Name alternate templates after their purpose, not the product they were first made for (`product.unstitched.json`, not `product.lawn-3pc-red.json`).

## Template-level options

Besides `sections` and `order`, a template can set:

| Key | Purpose |
| --- | --- |
| `layout` | Another layout from `layout/` (without `.liquid`), or `false` for no layout. |
| `wrapper` | An HTML element with optional ID, classes and attributes that wraps all sections, for example `"div#landing.landing-page"`. |

```json
{
  "layout": "theme",
  "wrapper": "div#landing.landing-page[data-campaign=eid]",
  "sections": {
    "hero": {
      "type": "image-banner",
      "settings": { "image_height": "large" }
    }
  },
  "order": ["hero"]
}
```

## Section groups

Section groups are JSON files in `sections/` that hold the sections of a shared area. The layout renders a group with the `sections` tag:

```liquid
<body>
  {% sections 'header-group' %}
  <main id="MainContent">{{ content_for_layout }}</main>
  {% sections 'footer-group' %}
</body>
```

A section group file looks like a template plus `type` and `name`:

```json
{
  "type": "header",
  "name": "Header group",
  "sections": {
    "announcement": {
      "type": "announcement-bar",
      "settings": {
        "text": "Free delivery on orders above Rs. 5,000"
      }
    },
    "header": {
      "type": "header",
      "settings": {
        "menu": "main-menu",
        "sticky_header_type": "on-scroll-up"
      }
    }
  },
  "order": ["announcement", "header"]
}
```

`type` is `header`, `footer`, `aside` or a custom group such as `custom.overlay` for things like a cart drawer or popups. Merchants can add and reorder sections in the group, and the same group appears on every page that uses the layout. Use `enabled_on` / `disabled_on` with `groups` to keep page-specific sections out of shared groups.

## Liquid templates that remain

Some templates stay in Liquid:

- `templates/gift_card.liquid` (the gift card page uses its own standalone HTML).
- `templates/robots.txt.liquid` when you customize `robots.txt`.
- Classic customer account templates in `templates/customers/` in older themes. Stores that use the new customer accounts do not render them.

Everything else should be JSON so merchants can edit it.

## Editing JSON safely

The theme editor owns most JSON files. Treat them as data:

1. **Pull first.** Run `shopify theme pull --only "templates/*.json"` before editing (see [Pulling merchant changes](02-shopify-cli-workflow.md#pulling-merchant-changes)).
2. **Keep the header comment.** Shopify adds an auto-written comment block at the top of JSON templates. JSON does not allow comments, but Shopify accepts and keeps that block; leave it as it is.
3. **Keep IDs stable.** Section and block IDs are referenced by `order` and `block_order`. Renaming an ID without updating the order arrays drops content.
4. **Validate.** A trailing comma or missing quote breaks the template. Run `shopify theme check`, which validates JSON templates and references to sections.
5. **Prefer presets over template edits** for new reusable sections, so merchants add them from the editor.

## Checklist

- [ ] Every ID in `order` exists in `sections`, and every ID in `block_order` exists in `blocks`.
- [ ] Section `type` values match files in `sections/`.
- [ ] Alternate templates are named by purpose and assigned in the admin.
- [ ] The header, footer and other shared areas are section groups rendered with `{% sections %}`.
- [ ] JSON files are pulled from the store before editing and checked after.
- [ ] Section and block IDs are not renamed without updating their order arrays.
