# Metafields and Metaobjects

Metafields add custom fields to products, variants, collections, customers, orders, pages and the shop. Metaobjects are custom content types (FAQ entries, size charts, designers, store locations) that you define once and reuse. Together they let a theme show structured data without hard-coding content in templates or abusing tags. This chapter covers definitions, reading values in Liquid, dynamic sources and metaobject patterns.

[Back to the handbook](../README.md#chapters) | Previous: [JSON Templates and Section Groups](05-json-templates-and-section-groups.md) | Next: [Theme App Extensions](07-theme-app-extensions.md)

## Contents

- [Metafields or tags](#metafields-or-tags)
- [Metafield definitions](#metafield-definitions)
- [Reading metafields in Liquid](#reading-metafields-in-liquid)
- [Metafield types and their values](#metafield-types-and-their-values)
- [Dynamic sources](#dynamic-sources)
- [Metaobjects](#metaobjects)
- [Metaobject pages](#metaobject-pages)
- [Patterns and pitfalls](#patterns-and-pitfalls)
- [Checklist](#checklist)

## Metafields or tags

Tags were the old way to attach data: `fabric:lawn`, `size-chart:kurta`. They are strings with no type, no validation and no editing UI. Use metafields when the value has a type (number, date, file, reference), when merchants need a proper input, or when the value is shown on the storefront. Keep tags for filtering and grouping.

| Need | Use |
| --- | --- |
| "Fabric: Lawn", "Care: Dry clean only" | Product metafield (single line text) |
| Size chart shared by many products | Metaobject `size_chart`, product metafield referencing it |
| "Pairs well with" products | Product metafield, list of product references |
| Delivery time per product | Product metafield (integer, days) |
| Store-wide announcement or COD limit | Shop metafield |
| FAQ entries | Metaobject `faq` |

## Metafield definitions

Create definitions in **Settings > Custom data**, choose the resource (Products, Variants, Collections ...) and add a definition with a name, a namespace and key, and a type. A definition gives you:

- a typed input on the resource's admin page,
- validation (min and max, allowed file types, regex),
- the ability to connect the field to theme settings (dynamic sources),
- storefront filtering for some types through Search & Discovery.

The default namespace for definitions created in the admin is `custom`, so a definition named "Care instructions" becomes `custom.care_instructions`. Keep keys short, lowercase and stable; changing them later breaks every reference in the theme.

## Reading metafields in Liquid

Metafields are accessed as `resource.metafields.namespace.key`. Add `.value` to get the typed value.

```liquid
{%- assign fabric = product.metafields.custom.fabric -%}
{%- if fabric != blank -%}
  <p class="product__fabric">
    <span class="product__label">{{ 'products.product.fabric' | t }}:</span>
    {{ fabric.value | escape }}
  </p>
{%- endif -%}

{%- comment -%} Rich text metafields render with metafield_tag {%- endcomment -%}
{%- if product.metafields.custom.care_instructions != blank -%}
  <div class="product__care rte">
    {{ product.metafields.custom.care_instructions | metafield_tag }}
  </div>
{%- endif -%}

{%- comment -%} The current variant has its own metafields {%- endcomment -%}
{%- assign variant = product.selected_or_first_available_variant -%}
{%- if variant.metafields.custom.delivery_days.value > 0 -%}
  <p>{{ 'products.product.delivery_days' | t: count: variant.metafields.custom.delivery_days.value }}</p>
{%- endif -%}

{%- comment -%} Shop metafields are available on every page {%- endcomment -%}
{{ shop.metafields.custom.cod_limit.value | money }}
```

Without `.value` you get the metafield object, which prints its value as text but has more properties such as `type` and `list?`. With `.value` you get the real value: a number you can compare, an image you can pass to `image_url`, a product you can link to.

## Metafield types and their values

| Type | `.value` returns | Output |
| --- | --- | --- |
| Single line / multi-line text | string | `{{ m.value \| escape }}` or `\| newline_to_br` |
| Rich text | rich text object | `{{ m \| metafield_tag }}` |
| Integer / decimal | number | Compare and do maths directly |
| True or false | boolean | `{% if m.value %}` |
| Date / date and time | date | `{{ m.value \| date: '%d %b %Y' }}` |
| Money | money object | `{{ m.value \| money }}` |
| Dimension, weight, volume | measurement with `value` and `unit` | `{{ m.value.value }} {{ m.value.unit }}` |
| Rating | rating with `rating`, `scale_min`, `scale_max` | `{{ m.value.rating }} / {{ m.value.scale_max }}` |
| Color | color | `{{ m.value }}` or `{{ m.value \| color_to_rgb }}` |
| URL | string | `href="{{ m.value }}"` |
| File (image) | image | `{{ m.value \| image_url: width: 800 \| image_tag }}` |
| File (other) | generic file with `url` | `<a href="{{ m.value.url }}">` |
| Product / collection / page reference | the referenced object | `{{ m.value.title }}`, `{{ m.value.url }}` |
| Metaobject reference | metaobject | `{{ m.value.field_key.value }}` |
| Any list type | array | `{% for item in m.value %}` |

Lists in practice: a "Pairs well with" list of product references.

```liquid
{%- assign pairs = product.metafields.custom.pairs_well_with.value -%}
{%- if pairs != blank -%}
  <section class="pairs-well" aria-labelledby="PairsHeading-{{ section.id }}">
    <h2 id="PairsHeading-{{ section.id }}">{{ 'products.product.pairs_well_with' | t }}</h2>
    <ul class="grid">
      {%- for item in pairs limit: 4 -%}
        <li>{% render 'product-card', product: item %}</li>
      {%- endfor -%}
    </ul>
  </section>
{%- endif -%}
```

## Dynamic sources

Many section and block settings can be connected to a metafield in the theme editor (the **Connect dynamic source** icon next to a setting). The template then stores a reference such as `"{{ product.metafields.custom.fabric.value }}"` instead of fixed text, and every product shows its own value through one template.

What developers need to do:

- Use setting types that support dynamic sources, such as `text`, `richtext`, `inline_richtext`, `url`, `image_picker`, `color` and the resource pickers (`product`, `collection`, `page`). The editor only offers metafields whose type fits the setting.
- Render the setting normally (`{{ block.settings.text }}`). Shopify resolves the value before your Liquid sees it.
- Provide a generic text block in product sections so merchants can show any metafield without code (Dawn's "Text" block is the example).
- Handle blank values: when a product has no value, the setting is blank. Wrap output in `{% if block.settings.text != blank %}`.

## Metaobjects

A metaobject definition (**Settings > Custom data > Metaobjects**) describes a content type with fields. Entries are created under **Content > Metaobjects**. Example: a `size_chart` definition with fields `title` (single line text), `chart` (rich text) and `image` (file).

Read metaobjects three ways:

1. **Through a reference metafield** on a product: `product.metafields.custom.size_chart.value` returns the entry.
2. **Through a `metaobject` or `metaobject_list` setting** in a section, with `"metaobject_type"` set in the schema.
3. **Through the global `metaobjects` object**: `metaobjects.size_chart.kurta` returns one entry by handle, `metaobjects.faq.values` returns entries of a type.

```liquid
{%- comment -%} 1. A size chart linked from the product {%- endcomment -%}
{%- assign chart = product.metafields.custom.size_chart.value -%}
{%- if chart != blank -%}
  <details class="size-chart">
    <summary>{{ chart.title.value | escape }}</summary>
    <div class="rte">{{ chart.chart | metafield_tag }}</div>
  </details>
{%- endif -%}

{%- comment -%} 3. Every FAQ entry, paginated {%- endcomment -%}
{%- paginate metaobjects.faq.values by 20 -%}
  <div class="faq">
    {%- for entry in metaobjects.faq.values -%}
      <details>
        <summary>{{ entry.question.value | escape }}</summary>
        <div class="rte">{{ entry.answer | metafield_tag }}</div>
      </details>
    {%- endfor -%}
  </div>
{%- endpaginate -%}
```

A section that lets the merchant choose which entries to show:

```liquid
<div class="testimonials page-width">
  {%- for testimonial in section.settings.testimonials -%}
    <figure class="testimonial">
      <blockquote>{{ testimonial.quote | metafield_tag }}</blockquote>
      <figcaption>{{ testimonial.author.value | escape }}, {{ testimonial.city.value | escape }}</figcaption>
    </figure>
  {%- endfor -%}
</div>

{% schema %}
{
  "name": "Testimonials",
  "settings": [
    { "type": "inline_richtext", "id": "heading", "label": "Heading", "default": "What customers say" },
    {
      "type": "metaobject_list",
      "id": "testimonials",
      "label": "Testimonials",
      "metaobject_type": "testimonial"
    }
  ],
  "presets": [
    { "name": "Testimonials" }
  ]
}
{% endschema %}
```

## Metaobject pages

When the **Web pages** option is enabled on a metaobject definition, each entry gets its own URL (for example `/pages/designers/sana`), rendered by a template at `templates/metaobject/designers.json`. Inside that template the `metaobject` object holds the current entry:

```liquid
<article class="designer page-width">
  <h1>{{ metaobject.name.value | escape }}</h1>
  {%- if metaobject.portrait.value != blank -%}
    {{ metaobject.portrait.value | image_url: width: 900 | image_tag: loading: 'eager', sizes: '(min-width: 990px) 50vw, 100vw' }}
  {%- endif -%}
  <div class="rte">{{ metaobject.bio | metafield_tag }}</div>
</article>
```

This is a clean way to build lookbooks, store locator pages, designer pages and recipe pages without a page per entry.

## Patterns and pitfalls

- **Always guard for blank.** Most products will not have every metafield filled.
- **Escape text values.** Metafield text is merchant input; escape it in attributes and HTML.
- **Do not store HTML in text metafields.** Use the rich text type and `metafield_tag`.
- **Reference, do not copy.** If ten products share one size chart, make one metaobject entry and reference it.
- **Plan namespaces.** Use `custom` for merchant-managed fields. Apps use their own namespaces (`app--123456--reviews`), which themes read but should not depend on without the app installed.
- **Keep keys stable.** Treat a metafield key like a database column name.
- **Pakistan store example:** product metafields for `fabric`, `stitching` (stitched or unstitched), `pieces` (integer) and `delivery_days`, plus a shop metafield for the COD order limit, cover most clothing store needs.

## Checklist

- [ ] Every metafield used by the theme has a definition with a clear name and type.
- [ ] Liquid reads `.value` for typed values and uses `metafield_tag` for rich text.
- [ ] Every metafield output is guarded with `!= blank`.
- [ ] Shared structured content (size charts, FAQs, testimonials) uses metaobjects.
- [ ] Product sections offer a generic text block so merchants can use dynamic sources.
- [ ] Metafield namespaces and keys are documented for the client.
