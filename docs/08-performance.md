# Performance

A fast Shopify store converts better, ranks better and costs less on mobile data, which matters for shoppers on 4G in Pakistan and other mobile-first markets. Shopify handles hosting, caching and the CDN; the theme decides how much HTML, CSS, JavaScript and image data each page sends. This chapter covers the theme-side work that moves Core Web Vitals: images, CSS and JavaScript loading, fonts, Liquid render time and measurement.

[Back to the handbook](../README.md#chapters) | Previous: [Theme App Extensions](07-theme-app-extensions.md) | Next: [Accessibility](09-accessibility.md)

## Contents

- [Measure first](#measure-first)
- [Responsive images](#responsive-images)
- [The LCP image](#the-lcp-image)
- [CSS loading](#css-loading)
- [JavaScript loading](#javascript-loading)
- [Fonts](#fonts)
- [Liquid render time](#liquid-render-time)
- [Section Rendering API](#section-rendering-api)
- [Apps and third-party scripts](#apps-and-third-party-scripts)
- [Checklist](#checklist)

## Measure first

- **Web performance dashboard** in the Shopify admin (**Online Store > Themes**, then the performance report) shows Core Web Vitals from real visitors: Largest Contentful Paint (LCP), Interaction to Next Paint (INP) and Cumulative Layout Shift (CLS). Real-user data is what counts; a lab score is a hint.
- **Lighthouse / PageSpeed Insights** for lab tests of the home page, a collection page and a product page. Test the mobile profile.
- **Shopify Theme Inspector for Chrome** shows a flame graph of Liquid render time, so you can see which section or loop is slow.
- **Theme Check** flags parser-blocking scripts, remote assets and large assets during development.

Record the numbers before a change and after it. Performance work without measurement usually optimizes the wrong thing.

## Responsive images

Use `image_url` to request a size from the Shopify image CDN and `image_tag` to output an `<img>` with `srcset`, `sizes`, `width` and `height`. The CDN serves modern formats (WebP or AVIF) to browsers that support them automatically.

```liquid
{{
  product.featured_media
  | image_url: width: 1500
  | image_tag:
    widths: '300, 450, 600, 750, 900, 1200, 1500',
    sizes: '(min-width: 990px) 50vw, 100vw',
    loading: 'lazy',
    alt: product.featured_media.alt
}}
```

Why each part matters:

- `width: 1500` is the largest size the CDN will return for this tag; choose the largest rendered size on a large screen at 2x density, no more.
- `widths` produces the `srcset` candidates.
- `sizes` tells the browser how wide the image will be at each breakpoint, so it picks the right file. A wrong `sizes` (or none) makes phones download desktop images.
- `image_tag` adds `width` and `height` attributes from the image's aspect ratio, which prevents layout shift (CLS).
- `loading: 'lazy'` defers offscreen images.
- `alt` comes from the media's alt text; `image_tag` escapes attribute values for you.

For product cards in a grid of four on desktop and two on mobile:

```liquid
{{
  card_product.featured_media
  | image_url: width: 600
  | image_tag:
    widths: '165, 360, 533, 600',
    sizes: '(min-width: 990px) 25vw, 50vw',
    loading: 'lazy',
    class: 'card__image'
}}
```

Never use the original image URL (`image.src` without a width) or `img_url: 'master'`; that can serve a multi-megabyte file to a phone.

## The LCP image

The largest image above the fold (the hero banner or the first product image) is usually the LCP element. It must **not** be lazy loaded. Dawn uses `section.index` to decide: sections near the top of the page load eagerly, the rest lazily.

```liquid
{%- liquid
  assign is_above_fold = false
  if section.index <= 2
    assign is_above_fold = true
  endif
  assign loading = 'lazy'
  assign priority = 'auto'
  if is_above_fold
    assign loading = 'eager'
    assign priority = 'high'
  endif
-%}

{%- if section.settings.image != blank -%}
  {{
    section.settings.image
    | image_url: width: 2400
    | image_tag:
      widths: '375, 750, 1100, 1500, 1780, 2000, 2400',
      sizes: '100vw',
      loading: loading,
      fetchpriority: priority,
      preload: is_above_fold,
      class: 'banner__image'
  }}
{%- endif -%}
```

`preload: true` makes Shopify send a preload hint for the image, so the browser starts downloading it before it parses the `<img>`. Preload only the one or two images that really are the LCP; preloading many images slows everything down.

## CSS loading

- Keep one small critical stylesheet (`base.css`) in the layout and load section CSS from the section that needs it: `{{ 'section-image-banner.css' | asset_url | stylesheet_tag }}` at the top of the section. Sections that are not on the page do not load their CSS.
- Do not import a framework's full CSS to use three utilities.
- Use the `{% stylesheet %}` tag for a few lines of section CSS. Shopify bundles these into one file.
- Avoid large `.css.liquid` files; they are rendered once and cannot use page data anyway. Use CSS custom properties set from settings in the layout instead:

```liquid
{% style %}
  :root {
    --color-accent: {{ settings.accent_color }};
    --page-width: {{ settings.page_width | append: 'px' }};
    --font-body-family: {{ settings.type_body_font.family }}, {{ settings.type_body_font.fallback_families }};
  }
{% endstyle %}
```

## JavaScript loading

Every script that blocks parsing delays the whole page.

```liquid
{%- comment -%} Good: deferred, runs after the HTML is parsed, in order {%- endcomment -%}
<script src="{{ 'global.js' | asset_url }}" defer></script>

{%- comment -%} Good: a module, deferred by default {%- endcomment -%}
<script type="module" src="{{ 'product-form.js' | asset_url }}"></script>
```

Rules of thumb:

- Never add a `<script src>` without `defer`, `async` or `type="module"`. Theme Check reports parser-blocking scripts.
- Load section JavaScript from the section, so pages without the section do not download it.
- Prefer small custom elements (`class ProductForm extends HTMLElement`) and native browser features (`<details>`, `<dialog>`, `IntersectionObserver`) over libraries such as jQuery or a slider plugin.
- Keep third-party CDNs out of the theme. Put files in `assets/` so they come from the Shopify CDN on the same connection.

## Fonts

- Prefer the system font stack or a font from the Shopify font library (`font_picker` setting), which is served from the Shopify CDN.
- Use `font-display: swap` so text is visible while the font loads:

```liquid
{% style %}
  {{ settings.type_body_font | font_face: font_display: 'swap' }}
  {{ settings.type_header_font | font_face: font_display: 'swap' }}
{% endstyle %}
```

- Preload only the font used above the fold, and only when it is not a system font:

```liquid
{%- unless settings.type_header_font.system? -%}
  <link rel="preload" as="font" href="{{ settings.type_header_font | font_url }}" type="font/woff2" crossorigin>
{%- endunless -%}
```

- Two families and three weights at most. Every weight is another download.

## Liquid render time

Liquid runs on Shopify's servers before the page is cached. Slow Liquid shows up as a slow Time to First Byte.

- **Avoid nested loops** over large arrays. Looping over every product and then every variant and then every tag adds up fast.
- **Use `limit`** on loops that only show a few items.
- **Filter with `where`** instead of looping with an `if` inside: `{% assign available = product.variants | where: 'available' %}`.
- **Avoid `all_products`** for lists; use a collection or a `product_list` setting.
- **Do not rebuild menus or JSON on every snippet call.** Compute once with `assign` or `capture` and pass the result.
- **Mega menus:** do not render every product image of every collection in the header. Render links in Liquid and load images on demand.

## Section Rendering API

To update part of a page (cart drawer, product variant change, filters, pagination), ask Shopify to render specific sections as HTML instead of writing a JavaScript template engine:

```javascript
const url = `${window.location.pathname}?section_id=main-cart-items`;
const html = await fetch(url).then((response) => response.text());
document.querySelector('#main-cart-items').innerHTML =
  new DOMParser().parseFromString(html, 'text/html').querySelector('#main-cart-items').innerHTML;
```

The Cart AJAX API can return section HTML in the same request: pass `sections: ['cart-drawer', 'cart-icon-bubble']` to `/cart/add.js` or `/cart/change.js` and the response contains the rendered sections. One request instead of two, and the markup stays in Liquid.

## Apps and third-party scripts

On many stores the biggest performance problem is not the theme but the apps.

- Review installed apps every few months. Uninstall what is not used and check that leftover code from old (pre-OS 2.0) apps is removed from `theme.liquid`.
- Prefer apps built with theme app extensions; their assets load only where their blocks are used.
- Load chat widgets and marketing pixels after user interaction or after the page has loaded, when the provider allows it.
- Use Shopify's Customer Events (web pixels) for tracking instead of pasting tracking scripts into the theme.

## Checklist

- [ ] Every image uses `image_url` with a width and `image_tag` with `widths` and `sizes`.
- [ ] The LCP image loads eagerly with `fetchpriority: 'high'`; everything below the fold is lazy.
- [ ] No parser-blocking scripts; every script uses `defer`, `async` or `type="module"`.
- [ ] Section CSS and JavaScript load only with their section.
- [ ] Fonts use `font-display: swap` and at most two families.
- [ ] Liquid has no nested loops over large collections.
- [ ] Partial page updates use the Section Rendering API.
- [ ] Core Web Vitals are checked in the admin performance report after each release.
