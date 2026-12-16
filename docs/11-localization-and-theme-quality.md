# Localization and Theme Quality

A theme that is ready for more than one language and passes automated checks is cheaper to maintain and easier to hand over. This chapter covers storefront translations with locale files and the `t` filter, translated theme editor labels, language and country selectors, right-to-left languages such as Urdu and Arabic, and the quality tooling (Theme Check, formatting, review habits) that keeps a theme healthy.

[Back to the handbook](../README.md#chapters) | Previous: [Common Recipes](10-common-recipes.md)

## Contents

- [Locale files](#locale-files)
- [The t filter](#the-t-filter)
- [Schema translations](#schema-translations)
- [Language and country selector](#language-and-country-selector)
- [Right-to-left languages](#right-to-left-languages)
- [Theme Check and quality](#theme-check-and-quality)
- [Formatting and editor setup](#formatting-and-editor-setup)
- [Release review](#release-review)
- [Checklist](#checklist)

## Locale files

Storefront text lives in `locales/`:

| File | Purpose |
| --- | --- |
| `en.default.json` | Default storefront translations. Exactly one file is marked `.default`. |
| `ur.json`, `ar.json`, `fr.json` ... | Other languages, same keys. |
| `en.default.schema.json` | Theme editor labels for schema `t:` keys. |
| `ur.schema.json` ... | Editor labels in other languages (optional). |

Keys are nested by area. Keep the structure predictable so translators can find things:

```json
{
  "general": {
    "search": {
      "search": "Search",
      "placeholder": "Search products"
    }
  },
  "products": {
    "product": {
      "add_to_cart": "Add to cart",
      "sold_out": "Sold out",
      "low_stock": {
        "one": "Only {{ count }} item left",
        "other": "Only {{ count }} items left"
      },
      "whatsapp_order": "I want to order {{ title }}",
      "whatsapp_button": "Order on WhatsApp"
    }
  },
  "accessibility": {
    "skip_to_text": "Skip to content",
    "close": "Close"
  }
}
```

The same keys in Urdu:

```json
{
  "general": {
    "search": {
      "search": "تلاش کریں",
      "placeholder": "مصنوعات تلاش کریں"
    }
  },
  "products": {
    "product": {
      "add_to_cart": "کارٹ میں شامل کریں",
      "sold_out": "ختم ہو گیا",
      "low_stock": {
        "one": "صرف {{ count }} آئٹم باقی ہے",
        "other": "صرف {{ count }} آئٹمز باقی ہیں"
      },
      "whatsapp_order": "میں {{ title }} آرڈر کرنا چاہتا ہوں",
      "whatsapp_button": "واٹس ایپ پر آرڈر کریں"
    }
  },
  "accessibility": {
    "skip_to_text": "مواد پر جائیں",
    "close": "بند کریں"
  }
}
```

Merchants publish languages in **Settings > Languages** and can edit translations with the Translate & Adapt app. Text typed into section settings is translated there too, not in locale files.

## The t filter

```liquid
{{ 'products.product.add_to_cart' | t }}

{%- comment -%} Interpolation {%- endcomment -%}
{{ 'products.product.whatsapp_order' | t: title: product.title }}

{%- comment -%} Pluralization: the count variable picks one or other {%- endcomment -%}
{{ 'products.product.low_stock' | t: count: variant.inventory_quantity }}

{%- comment -%} Keys ending in _html are not escaped, so they can contain markup {%- endcomment -%}
{{ 'cart.free_shipping.remaining_html' | t: amount: remaining_money }}
```

Rules:

- Never hard-code customer-facing text in Liquid or JavaScript. Even single-language stores benefit: the merchant can change wording in **Edit default theme content** without a developer.
- Interpolated values are escaped, except in keys ending with `_html`. Use `_html` only for trusted markup.
- Pluralization keys follow the language's plural rules (`zero`, `one`, `two`, `few`, `many`, `other`); provide `one` and `other` at minimum.
- For JavaScript, render the strings you need into the page once:

```liquid
<script>
  window.themeStrings = {
    addToCart: {{ 'products.product.add_to_cart' | t | json }},
    soldOut: {{ 'products.product.sold_out' | t | json }}
  };
</script>
```

## Schema translations

Schema names, labels, `info` text and select options can use `t:` keys that point into `*.schema.json` files. The editor then shows labels in the merchant's admin language.

```liquid
{% schema %}
{
  "name": "t:sections.trust_badges.name",
  "settings": [
    {
      "type": "text",
      "id": "heading",
      "label": "t:sections.trust_badges.settings.heading.label",
      "default": "Why shop with us"
    }
  ],
  "presets": [
    { "name": "t:sections.trust_badges.presets.name" }
  ]
}
{% endschema %}
```

```json
{
  "sections": {
    "trust_badges": {
      "name": "Trust badges",
      "settings": {
        "heading": {
          "label": "Heading"
        }
      },
      "presets": {
        "name": "Trust badges"
      }
    }
  }
}
```

Translating the editor matters most for themes sold to many merchants. For a single client store, plain English labels are fine, but be consistent: all `t:` keys or none.

## Language and country selector

With Shopify Markets, a store can sell in several countries (currencies) and languages. The `localization` form switches both:

```liquid
{%- form 'localization', id: 'FooterLocalization', class: 'localization-form' -%}
  {%- if localization.available_countries.size > 1 -%}
    <label for="FooterCountry">{{ 'localization.country_label' | t }}</label>
    <select id="FooterCountry" name="country_code" onchange="this.form.submit()">
      {%- for country in localization.available_countries -%}
        <option value="{{ country.iso_code }}"{% if country.iso_code == localization.country.iso_code %} selected{% endif %}>
          {{ country.name }} ({{ country.currency.iso_code }} {{ country.currency.symbol }})
        </option>
      {%- endfor -%}
    </select>
  {%- endif -%}

  {%- if localization.available_languages.size > 1 -%}
    <label for="FooterLanguage">{{ 'localization.language_label' | t }}</label>
    <select id="FooterLanguage" name="locale_code" onchange="this.form.submit()">
      {%- for language in localization.available_languages -%}
        <option value="{{ language.iso_code }}" lang="{{ language.iso_code }}"{% if language.iso_code == localization.language.iso_code %} selected{% endif %}>
          {{ language.endonym_name | capitalize }}
        </option>
      {%- endfor -%}
    </select>
  {%- endif -%}

  <noscript><button class="button">{{ 'localization.update' | t }}</button></noscript>
{%- endform -%}
```

Submitting on `change` is convenient but can surprise keyboard users who scroll through options; Dawn uses a custom disclosure for this reason. At minimum, keep the `<noscript>` button.

## Right-to-left languages

Urdu, Arabic and Persian read right to left. Set `dir` on the `<html>` element from the active language:

```liquid
{%- liquid
  assign rtl_languages = 'ar,fa,he,ur' | split: ','
  assign direction = 'ltr'
  if rtl_languages contains request.locale.iso_code
    assign direction = 'rtl'
  endif
-%}
<html lang="{{ request.locale.iso_code }}" dir="{{ direction }}">
```

Then write CSS that works in both directions with logical properties:

```css
.card__badge {
  inset-inline-start: 1rem;   /* left in LTR, right in RTL */
  margin-inline-end: 0.5rem;
  padding-inline: 1rem;
  text-align: start;
}

.icon-arrow {
  transform: scaleX(1);
}

[dir='rtl'] .icon-arrow {
  transform: scaleX(-1);       /* point arrows the other way */
}

:lang(ur) {
  font-family: 'Noto Nastaliq Urdu', serif;
  line-height: 2;              /* Nastaliq script needs more line height */
}
```

Test the slideshow, drawers (they should open from the other side), breadcrumbs, quantity buttons and price layout in RTL. Numbers and product codes stay left to right inside RTL text, which browsers handle automatically when markup is clean.

## Theme Check and quality

Theme Check is the official linter for Shopify themes (see [Theme Check and packaging](02-shopify-cli-workflow.md#theme-check-and-packaging) for commands). Configure it with `.theme-check.yml` in the theme root:

```yaml
extends: theme-check:recommended

ignore:
  - node_modules/**
  - src/**

# Turn a check off only with a reason
UnusedAssign:
  enabled: true
```

Checks that catch real bugs:

| Check | Finds |
| --- | --- |
| `LiquidHTMLSyntaxError` | Broken Liquid or HTML structure. |
| `UndefinedObject` | Variables that are never assigned or passed to a snippet. |
| `UnusedAssign` | Variables assigned but never used. |
| `MissingTemplate` | `render` or `section` calls to files that do not exist. |
| `TranslationKeyExists` | `t` keys missing from the default locale. |
| `MatchingTranslations` | Locale files whose keys differ from the default. |
| `ValidSchema` | Invalid JSON in `{% schema %}`. |
| `DeprecatedTag` | `include` and other deprecated tags. |
| `ParserBlockingScript` | Scripts without `defer` or `async`. |
| `RemoteAsset` | Assets loaded from third-party domains. |

Run Theme Check before every commit (an editor extension makes this automatic) and in CI before every deploy.

## Formatting and editor setup

- Install the **Shopify Liquid** extension for VS Code: syntax highlighting, completion for objects and filters, hover docs and inline Theme Check results.
- Format Liquid with Prettier and `@shopify/prettier-plugin-liquid` so diffs show real changes, not whitespace:

```json
{
  "plugins": ["@shopify/prettier-plugin-liquid"],
  "printWidth": 120,
  "singleQuote": true,
  "overrides": [
    {
      "files": "*.liquid",
      "options": { "singleQuote": false }
    }
  ]
}
```

- Keep an `.editorconfig` (two spaces, LF line endings, final newline) so every editor agrees.

## Release review

Before publishing a theme update, walk through:

1. Theme Check passes with no errors.
2. Merchant edits were pulled and committed (see [Pulling merchant changes](02-shopify-cli-workflow.md#pulling-merchant-changes)).
3. Home, collection, product (simple and with variants), cart, search, 404 and customer pages work on a phone.
4. Every new section can be added from the editor, looks finished with its preset and handles empty settings.
5. The theme works in each published language, including RTL ones.
6. Keyboard and screen reader check of changed areas (see [Accessibility](09-accessibility.md#testing)).
7. Performance report and Lighthouse numbers are no worse than before.
8. The change was previewed on an unpublished theme and approved by the client.

## Checklist

- [ ] All customer-facing text comes from locale files through the `t` filter.
- [ ] Every non-default locale has the same keys as `en.default.json`.
- [ ] Plural strings provide at least `one` and `other`.
- [ ] Schema labels consistently use `t:` keys or plain text, not a mix.
- [ ] `<html>` has the right `lang` and `dir`, and CSS uses logical properties.
- [ ] `.theme-check.yml` is committed and Theme Check runs locally and in CI.
- [ ] Liquid is formatted with Prettier and the Liquid plugin.
- [ ] Every release follows the review list above.
