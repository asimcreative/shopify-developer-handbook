# Liquid Essentials

Liquid is Shopify's template language. It reads store data through objects, controls output with tags and transforms values with filters. This chapter is a practical tour of the Liquid you write every day in a theme: output, conditions, loops, snippets with `render`, the `liquid` tag, whitespace control and the mistakes that cause most Liquid bugs.

[Back to the handbook](../README.md#chapters) | Previous: [Shopify CLI Workflow](02-shopify-cli-workflow.md) | Next: [Sections and Blocks Schema](04-sections-and-blocks-schema.md)

## Contents

- [Objects, tags and filters](#objects-tags-and-filters)
- [Truthy, falsy and blank](#truthy-falsy-and-blank)
- [Conditions](#conditions)
- [Loops and pagination](#loops-and-pagination)
- [Variables and capture](#variables-and-capture)
- [Snippets with render](#snippets-with-render)
- [Documenting snippets](#documenting-snippets)
- [The liquid tag](#the-liquid-tag)
- [Whitespace control](#whitespace-control)
- [Filters you will use daily](#filters-you-will-use-daily)
- [Common mistakes](#common-mistakes)
- [Checklist](#checklist)

## Objects, tags and filters

- **Objects** output data: `{{ product.title }}`.
- **Tags** add logic and do not output anything by themselves: `{% if %}`, `{% for %}`, `{% render %}`.
- **Filters** transform an output value and can be chained: `{{ product.price | money }}`.

```liquid
<h1>{{ product.title | escape }}</h1>
<p class="price">{{ product.price | money }}</p>

{% if product.available %}
  <p>{{ 'products.product.in_stock' | t }}</p>
{% endif %}
```

Objects come from three places: **global objects** available everywhere (`shop`, `settings`, `cart`, `request`, `routes`, `localization`, `customer`), **template objects** for the current page (`product` on product pages, `collection` on collection pages) and **section objects** (`section`, `block`).

## Truthy, falsy and blank

Only `nil` and `false` are falsy in Liquid. An empty string, `0` and an empty array are **truthy**. This is the source of many "why does my empty heading render?" bugs.

```liquid
{%- comment -%} Wrong: an empty text setting is "" and still truthy {%- endcomment -%}
{% if section.settings.heading %}
  <h2>{{ section.settings.heading }}</h2>
{% endif %}

{%- comment -%} Right: blank covers nil, false, "" and empty arrays {%- endcomment -%}
{% if section.settings.heading != blank %}
  <h2>{{ section.settings.heading }}</h2>
{% endif %}
```

Use `!= blank` for text, image and resource settings, and `.size > 0` when you need a count.

## Conditions

```liquid
{% if product.compare_at_price > product.price %}
  <span class="badge">{{ 'products.product.on_sale' | t }}</span>
{% elsif product.available == false %}
  <span class="badge">{{ 'products.product.sold_out' | t }}</span>
{% endif %}

{% unless customer %}
  <a href="{{ routes.account_login_url }}">{{ 'customer.log_in' | t }}</a>
{% endunless %}

{% case product.type %}
  {% when 'Shirt', 'Kurta' %}
    {% render 'size-guide-link' %}
  {% when 'Gift Card' %}
    <p>{{ 'products.product.gift_card_note' | t }}</p>
  {% else %}
    {% comment %} No extra info for other types {% endcomment %}
{% endcase %}
```

`contains` works on strings and arrays of strings: `{% if product.tags contains 'cod-available' %}`. Liquid has no parentheses in conditions and evaluates `and` / `or` from right to left, so split complex conditions into separate `assign` statements.

## Loops and pagination

```liquid
<ul class="product-grid">
  {% for product in collection.products limit: 8 %}
    <li class="{% if forloop.first %}is-first{% endif %}">
      {% render 'product-card', product: product, position: forloop.index %}
    </li>
  {% else %}
    <li>{{ 'collections.general.no_matches' | t }}</li>
  {% endfor %}
</ul>
```

Useful `forloop` properties: `index` (1-based), `index0`, `first`, `last`, `length`. Loop parameters: `limit`, `offset`, `reversed`. The `{% else %}` branch runs when the array is empty.

Resource lists such as `collection.products` return at most 50 items in a loop. For more, paginate:

```liquid
{% paginate collection.products by 24 %}
  {% for product in collection.products %}
    {% render 'product-card', product: product %}
  {% endfor %}

  {% if paginate.pages > 1 %}
    {{ paginate | default_pagination }}
  {% endif %}
{% endpaginate %}
```

## Variables and capture

```liquid
{% assign sale_count = 0 %}
{% for product in collection.products %}
  {% if product.compare_at_price > product.price %}
    {% assign sale_count = sale_count | plus: 1 %}
  {% endif %}
{% endfor %}

{% capture whatsapp_text %}
  {{- 'products.product.whatsapp_message' | t: title: product.title -}}
{% endcapture %}

<a href="https://wa.me/923000000000?text={{ whatsapp_text | url_encode }}">WhatsApp</a>
```

`assign` creates or overwrites a variable; `capture` stores rendered output as a string. Variables are scoped to the file and to snippets rendered with `{% render %}` they are **not** visible (see the next section).

## Snippets with render

`{% render %}` includes a snippet in an isolated scope. The snippet only sees global objects and the variables you pass to it.

```liquid
{%- comment -%} Pass named parameters {%- endcomment -%}
{% render 'price', product: product, show_badge: true %}

{%- comment -%} Pass one object under a new name {%- endcomment -%}
{% render 'product-card' with featured_product as product %}

{%- comment -%} Render once per item; forloop is available inside the snippet {%- endcomment -%}
{% render 'product-card' for collection.products as product %}
```

The snippet:

```liquid
{%- comment -%} snippets/price.liquid {%- endcomment -%}
<div class="price{% if product.compare_at_price > product.price %} price--on-sale{% endif %}">
  <span class="visually-hidden">{{ 'products.product.price.regular_price' | t }}</span>
  <span>{{ product.price | money }}</span>
  {% if show_badge and product.compare_at_price > product.price %}
    <s>{{ product.compare_at_price | money }}</s>
  {% endif %}
</div>
```

Isolation is the point: a snippet cannot depend on a variable that happens to exist in the caller, and Shopify can cache and render it faster. The old `include` tag shares the caller's scope; it is deprecated, so do not use it in new code.

## Documenting snippets

Shopify supports a `{% doc %}` tag at the top of snippets and blocks to describe what they render and which parameters they accept. Theme Check and the Liquid language server read it, so editors can autocomplete parameters and warn about missing or unknown ones.

```liquid
{% doc %}
  Renders a product card with image, title and price.

  @param {object} product - The product to display
  @param {boolean} [show_vendor] - Show the vendor above the title

  @example
  {% render 'product-card', product: product, show_vendor: true %}
{% enddoc %}

<div class="product-card">
  {% if show_vendor %}
    <p class="product-card__vendor">{{ product.vendor | escape }}</p>
  {% endif %}
  <a href="{{ product.url }}">{{ product.title | escape }}</a>
  {% render 'price', product: product %}
</div>
```

Optional parameters are written in square brackets. If your tooling does not support `{% doc %}` yet, a `{% comment %}` header with the same information is still worth writing.

## The liquid tag

Long logic is easier to read inside a single `{% liquid %}` tag. Each line is a tag without delimiters; use `echo` to output.

```liquid
{% liquid
  assign current_variant = product.selected_or_first_available_variant
  assign on_sale = false
  if current_variant.compare_at_price > current_variant.price
    assign on_sale = true
  endif

  if on_sale
    assign saving = current_variant.compare_at_price | minus: current_variant.price | money
    echo '<p class="saving">'
    echo 'products.product.you_save' | t: amount: saving
    echo '</p>'
  endif
%}
```

Use the `liquid` tag for logic, and normal HTML with `{{ }}` for markup. A section made only of `echo` lines is hard to read.

## Whitespace control

A hyphen inside the delimiters removes whitespace on that side: `{{-`, `-}}`, `{%-`, `-%}`. It keeps HTML attributes and JSON output tidy.

```liquid
<button
  class="button{%- if section.settings.full_width %} button--full{% endif -%}"
  type="submit"
  {%- unless current_variant.available %} disabled{% endunless -%}
>
  {{- 'products.product.add_to_cart' | t -}}
</button>

<script type="application/json" id="ProductJson-{{ section.id }}">
  {{- product | json -}}
</script>
```

## Filters you will use daily

| Filter | Example | Use |
| --- | --- | --- |
| `money` | `{{ product.price \| money }}` | Format a price with the store's money format. |
| `t` | `{{ 'cart.title' \| t }}` | Translate a locale key. |
| `escape` | `{{ product.title \| escape }}` | Escape HTML in attributes and text. |
| `image_url` / `image_tag` | `{{ image \| image_url: width: 800 \| image_tag }}` | Responsive images (see [Performance](08-performance.md#responsive-images)). |
| `asset_url` | `{{ 'cart.js' \| asset_url }}` | URL of a file in `assets/`. |
| `default` | `{{ block.settings.label \| default: 'Shop now' }}` | Fallback for nil, false or empty values. |
| `json` | `{{ product.variants \| json }}` | Pass data to JavaScript. |
| `where` | `{{ product.variants \| where: 'available' }}` | Filter an array by property. |
| `map` | `{{ collection.products \| map: 'title' }}` | Extract one property from each item. |
| `time_tag` | `{{ article.published_at \| time_tag: format: 'date' }}` | Output a `<time>` element; format names come from the locale file. |
| `url_encode` | `{{ text \| url_encode }}` | Build query strings. |
| `handleize` | `{{ 'Lawn Suits' \| handleize }}` | Turn text into a handle (`lawn-suits`). |

## Common mistakes

- **Testing text with `if`** instead of `!= blank` (see [Truthy, falsy and blank](#truthy-falsy-and-blank)).
- **Forgetting `escape`** on titles and settings printed inside attributes such as `alt=""`, `title=""` or `data-*`.
- **Loops inside loops** over large collections. Each nested loop multiplies render time; filter with `where` or precompute with `assign`.
- **Using `all_products['handle']`** for many products. Use a product list setting or a collection.
- **Expecting a snippet to see the caller's variables.** Pass them to `render` explicitly.
- **Comparing money as text.** Prices are integers in the smallest currency unit (cents, paisa); compare numbers, format only for output.

## Checklist

- [ ] Text settings are tested with `!= blank`.
- [ ] Every value printed inside an HTML attribute is escaped.
- [ ] Snippets are rendered with `{% render %}`, never `include`, and receive everything they use as parameters.
- [ ] Loops over resources use `limit` or `paginate`.
- [ ] Complex logic lives in a `{% liquid %}` tag with clear variable names.
- [ ] Snippets have a `{% doc %}` or comment header that lists their parameters.
