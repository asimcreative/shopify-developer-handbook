# Common Recipes

Small features that clients ask for on almost every Shopify project, written the Online Store 2.0 way: as blocks and sections with settings, guarded for blank values and accessible. Several recipes target stores in Pakistan (PKR prices, cash on delivery, WhatsApp ordering, Urdu), but each one works for any market with a settings change.

[Back to the handbook](../README.md#chapters) | Previous: [Accessibility](09-accessibility.md) | Next: [Localization and Theme Quality](11-localization-and-theme-quality.md)

## Contents

- [PKR money format](#pkr-money-format)
- [Cash on delivery note](#cash-on-delivery-note)
- [Free shipping progress bar](#free-shipping-progress-bar)
- [Related and complementary products](#related-and-complementary-products)
- [Size chart from a metafield](#size-chart-from-a-metafield)
- [WhatsApp order button](#whatsapp-order-button)
- [Delivery estimate](#delivery-estimate)
- [Low stock message](#low-stock-message)
- [Cart note and delivery city](#cart-note-and-delivery-city)
- [Checklist](#checklist)

## PKR money format

Prices in Liquid are integers in the smallest currency unit (paisa for PKR), and the `money` filters format them with the store's money format. Set the format in the admin: **Settings > General > Store defaults > Currency display** (change formatting). Pakistani stores usually drop the decimals:

| Format | Value | Output for 459900 |
| --- | --- | --- |
| HTML with currency | `Rs.{{amount_no_decimals}} PKR` | Rs.4,599 PKR |
| HTML without currency | `Rs.{{amount_no_decimals}}` | Rs.4,599 |
| Email with currency | `Rs.{{amount_no_decimals}} PKR` | Rs.4,599 PKR |
| Email without currency | `Rs.{{amount_no_decimals}}` | Rs.4,599 |

In the theme, use the filters instead of building strings yourself:

```liquid
{{ product.price | money }}                       {%- comment -%} Rs.4,599 {%- endcomment -%}
{{ product.price | money_with_currency }}         {%- comment -%} Rs.4,599 PKR {%- endcomment -%}
{{ product.price | money_without_trailing_zeros }}
{{ product.price | money_without_currency }}      {%- comment -%} 4,599 {%- endcomment -%}
```

When JavaScript must format a price (cart drawer, variant change), use `Intl.NumberFormat` and keep amounts in minor units until the last step:

```javascript
const formatPkr = (minorUnits) =>
  new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 0,
  }).format(minorUnits / 100);

formatPkr(459900); // "Rs 4,599"
```

Better still, re-render prices with the [Section Rendering API](08-performance.md#section-rendering-api) so Liquid's `money` filter stays the single source of truth.

## Cash on delivery note

Cash on delivery is turned on in **Settings > Payments > Manual payment methods**. The theme cannot change payment logic, but it can tell shoppers that COD is available, which is the most important trust signal for many shoppers in Pakistan. Add it as a product block:

```liquid
{%- comment -%} Inside the block loop of sections/main-product.liquid {%- endcomment -%}
{%- when 'cod_note' -%}
  {%- liquid
    assign limit = block.settings.cod_limit | times: 100
    assign variant = product.selected_or_first_available_variant
  -%}
  <div class="cod-note" {{ block.shopify_attributes }}>
    {% render 'icon-truck' %}
    {%- if block.settings.cod_limit > 0 and variant.price > limit -%}
      <p>{{ block.settings.over_limit_text | escape }}</p>
    {%- else -%}
      <p>{{ block.settings.text | escape }}</p>
    {%- endif -%}
  </div>
```

The block definition in the section schema:

```json
{
  "type": "cod_note",
  "name": "Cash on delivery note",
  "limit": 1,
  "settings": [
    { "type": "text", "id": "text", "label": "Text", "default": "Cash on delivery available all over Pakistan" },
    { "type": "number", "id": "cod_limit", "label": "COD limit (PKR)", "info": "0 for no limit", "default": 0 },
    { "type": "text", "id": "over_limit_text", "label": "Text above the limit", "default": "Advance payment required for this item" }
  ]
}
```

## Free shipping progress bar

Show how much more the shopper needs to spend. The threshold is a theme setting in whole rupees; `cart.total_price` is in paisa, so multiply the threshold by 100.

```liquid
{%- comment -%} snippets/free-shipping-bar.liquid {%- endcomment -%}
{%- liquid
  assign threshold = settings.free_shipping_threshold | times: 100
  assign show_bar = false
  if threshold > 0 and cart.currency.iso_code == shop.currency
    assign show_bar = true
  endif
-%}
{%- if show_bar -%}
  {%- liquid
    assign remaining = threshold | minus: cart.total_price
    assign remaining_money = remaining | money
    assign progress = cart.total_price | times: 100 | divided_by: threshold
    if progress > 100
      assign progress = 100
    endif
  -%}
  <div class="free-shipping" role="status">
    {%- if remaining > 0 -%}
      <p>{{ 'cart.free_shipping.remaining_html' | t: amount: remaining_money }}</p>
    {%- else -%}
      <p>{{ 'cart.free_shipping.unlocked' | t }}</p>
    {%- endif -%}
    <progress class="free-shipping__bar" max="100" value="{{ progress }}">{{ progress }}%</progress>
  </div>
{%- endif -%}
```

Locale keys:

```json
{
  "cart": {
    "free_shipping": {
      "remaining_html": "Spend <strong>{{ amount }}</strong> more for free delivery",
      "unlocked": "You have unlocked free delivery"
    }
  }
}
```

Notes: Liquid applies filters left to right, so `'key' | t: amount: remaining | money` would run `money` on the translated sentence, not on the amount. That is why the formatted amount is assigned first. The currency check hides the bar for shoppers browsing in another currency through Shopify Markets, where a PKR threshold would be wrong. The bar is a message, not a discount: create the actual free shipping rate in **Settings > Shipping and delivery**.

## Related and complementary products

Shopify's product recommendations return related products automatically (and complementary products configured in the Search & Discovery app). The section renders empty on page load and fetches itself through the recommendations URL, so the page stays fast.

```liquid
{%- comment -%} sections/related-products.liquid {%- endcomment -%}
<product-recommendations
  class="related-products page-width"
  data-url="{{ routes.product_recommendations_url }}?section_id={{ section.id }}&product_id={{ product.id }}&limit={{ section.settings.products_to_show }}&intent={{ section.settings.intent }}"
>
  {%- if recommendations.performed? and recommendations.products_count > 0 -%}
    <h2>{{ section.settings.heading | escape }}</h2>
    <ul class="grid" role="list">
      {%- for recommendation in recommendations.products -%}
        <li class="grid__item">{% render 'product-card', product: recommendation %}</li>
      {%- endfor -%}
    </ul>
  {%- endif -%}
</product-recommendations>

<script type="module">
  class ProductRecommendations extends HTMLElement {
    connectedCallback() {
      new IntersectionObserver((entries, observer) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        fetch(this.dataset.url)
          .then((response) => response.text())
          .then((text) => {
            const html = new DOMParser().parseFromString(text, 'text/html');
            const fresh = html.querySelector('product-recommendations');
            if (fresh && fresh.innerHTML.trim()) this.innerHTML = fresh.innerHTML;
          });
      }, { rootMargin: '0px 0px 400px 0px' }).observe(this);
    }
  }
  if (!customElements.get('product-recommendations')) {
    customElements.define('product-recommendations', ProductRecommendations);
  }
</script>

{% schema %}
{
  "name": "Related products",
  "tag": "section",
  "enabled_on": { "templates": ["product"] },
  "settings": [
    { "type": "text", "id": "heading", "label": "Heading", "default": "You may also like" },
    {
      "type": "range",
      "id": "products_to_show",
      "label": "Products to show",
      "min": 2,
      "max": 10,
      "step": 1,
      "default": 4
    },
    {
      "type": "select",
      "id": "intent",
      "label": "Recommendation type",
      "options": [
        { "value": "related", "label": "Related" },
        { "value": "complementary", "label": "Complementary" }
      ],
      "default": "related"
    }
  ],
  "presets": [
    { "name": "Related products" }
  ]
}
{% endschema %}
```

For hand-picked products, use a "Pairs well with" metafield instead (see [Metafield types and their values](06-metafields-and-metaobjects.md#metafield-types-and-their-values)).

## Size chart from a metafield

Create a `size_chart` metaobject (title, rich text chart, optional image) and a product metafield `custom.size_chart` that references it. One entry serves every kurta; another every shoe. The block shows a button that opens the chart in a native dialog.

```liquid
{%- when 'size_chart' -%}
  {%- assign chart = product.metafields.custom.size_chart.value -%}
  {%- if chart != blank -%}
    <div class="size-chart" {{ block.shopify_attributes }}>
      <button type="button" class="link" onclick="this.nextElementSibling.showModal()">
        {{ block.settings.label | escape }}
      </button>
      <dialog class="size-chart__dialog" aria-labelledby="SizeChart-{{ block.id }}">
        <h2 id="SizeChart-{{ block.id }}">{{ chart.title.value | escape }}</h2>
        <div class="rte">{{ chart.chart | metafield_tag }}</div>
        {%- if chart.image.value != blank -%}
          {{ chart.image.value | image_url: width: 1000 | image_tag: loading: 'lazy', sizes: '(min-width: 750px) 700px, 100vw' }}
        {%- endif -%}
        <form method="dialog">
          <button class="button">{{ 'accessibility.close' | t }}</button>
        </form>
      </dialog>
    </div>
  {%- endif -%}
```

If the product has no chart, nothing renders, so the block can stay in the template for every product.

## WhatsApp order button

Many shoppers prefer to confirm an order on WhatsApp. This snippet opens a chat with the product, the selected variant and the link prefilled. Use the number in international format without `+` (placeholder `923000000000`).

```liquid
{%- comment -%}
  snippets/whatsapp-order.liquid
  Usage: {% render 'whatsapp-order', product: product, phone: block.settings.phone %}
{%- endcomment -%}
{%- if phone != blank -%}
  {%- liquid
    assign variant = product.selected_or_first_available_variant
    capture message
      echo 'products.product.whatsapp_order' | t: title: product.title
      if product.has_only_default_variant == false
        echo ' (' | append: variant.title | append: ')'
      endif
      echo ' - ' | append: request.origin | append: product.url
    endcapture
  -%}
  <a
    class="button button--secondary whatsapp-order"
    href="https://wa.me/{{ phone | remove: '+' | remove: ' ' }}?text={{ message | url_encode }}"
    target="_blank"
    rel="noopener"
  >
    {{ 'products.product.whatsapp_button' | t }}
  </a>
{%- endif -%}
```

When the variant changes, update the link in JavaScript (or re-render the block with the Section Rendering API), otherwise the message keeps the first variant.

## Delivery estimate

Pages are cached, so a date computed in Liquid with `'now'` can be hours or days old. Put the day range in settings and compute the dates in the browser:

```liquid
<p
  class="delivery-estimate"
  data-min-days="{{ block.settings.min_days }}"
  data-max-days="{{ block.settings.max_days }}"
  {{ block.shopify_attributes }}
>
  {{ 'products.product.delivery_estimate_fallback' | t: min: block.settings.min_days, max: block.settings.max_days }}
</p>
```

```javascript
document.querySelectorAll('.delivery-estimate').forEach((element) => {
  const addBusinessDays = (date, days) => {
    const result = new Date(date);
    while (days > 0) {
      result.setDate(result.getDate() + 1);
      if (result.getDay() !== 0) days -= 1; // skip Sundays
    }
    return result;
  };
  const format = new Intl.DateTimeFormat(document.documentElement.lang || 'en', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const today = new Date();
  const from = addBusinessDays(today, Number(element.dataset.minDays));
  const to = addBusinessDays(today, Number(element.dataset.maxDays));
  element.textContent = `Estimated delivery: ${format.format(from)} - ${format.format(to)}`;
});
```

In a real theme, read the sentence from a translated string rendered into a `data-` attribute rather than hard-coding English in JavaScript.

## Low stock message

Show urgency only when it is true. Inventory numbers are only meaningful when Shopify tracks inventory for the variant.

```liquid
{%- liquid
  assign variant = product.selected_or_first_available_variant
  assign threshold = block.settings.threshold
-%}
{%- if variant.inventory_management == 'shopify'
  and variant.inventory_quantity > 0
  and variant.inventory_quantity <= threshold
-%}
  <p class="low-stock" {{ block.shopify_attributes }}>
    {{ 'products.product.low_stock' | t: count: variant.inventory_quantity }}
  </p>
{%- endif -%}
```

Fake countdowns and invented stock numbers break consumer protection rules in many markets and damage trust; do not build them.

## Cart note and delivery city

Order notes and cart attributes are saved on the order and shown to staff. Inside the cart form:

```liquid
<div class="cart__note field">
  <label for="CartNote">{{ 'sections.cart.note' | t }}</label>
  <textarea id="CartNote" name="note" form="cart" rows="3">{{ cart.note | escape }}</textarea>
</div>

<div class="field">
  <label for="CartCity">{{ 'sections.cart.city' | t }}</label>
  <select id="CartCity" name="attributes[Delivery city]" form="cart">
    <option value="">{{ 'sections.cart.city_choose' | t }}</option>
    {%- assign cities = 'Karachi,Lahore,Islamabad,Rawalpindi,Faisalabad,Multan,Peshawar,Quetta,Other' | split: ',' -%}
    {%- for city in cities -%}
      <option value="{{ city }}"{% if cart.attributes['Delivery city'] == city %} selected{% endif %}>{{ city }}</option>
    {%- endfor -%}
  </select>
</div>
```

Keep the empty first option (for example "Choose your city"). A `<select>` without one starts on its first entry, so every order from a shopper who skips the field would be saved with "Karachi".

The address entered at checkout is still the source of truth for shipping; a cart attribute is useful for delivery promises and for staff who confirm COD orders by phone.

## Checklist

- [ ] The store money format matches the market (for PKR: `Rs.{{amount_no_decimals}}`).
- [ ] Recipes are blocks or sections with settings, not hard-coded text.
- [ ] Money thresholds in settings are converted to minor units before comparing.
- [ ] Dates and anything time-sensitive are computed in JavaScript.
- [ ] Metafield-driven blocks render nothing when the product has no value.
- [ ] Optional selects start on an empty choice, so nothing is saved for shoppers who skip them.
- [ ] Urgency messages use real inventory data.
- [ ] Phone numbers are configured in settings, never hard-coded in the theme.
