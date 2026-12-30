# Accessibility

An accessible theme works with a keyboard, a screen reader, zoom and high contrast settings. It also tends to be faster, easier to use on small phones and better for SEO. Shopify Theme Store themes must meet accessibility requirements, and stores in many markets face legal risk without them. This chapter covers the patterns that matter most in Shopify themes, with Liquid and HTML you can reuse.

[Back to the handbook](../README.md#chapters) | Previous: [Performance](08-performance.md) | Next: [Common Recipes](10-common-recipes.md)

## Contents

- [Page structure and skip link](#page-structure-and-skip-link)
- [Keyboard and focus](#keyboard-and-focus)
- [Visually hidden text](#visually-hidden-text)
- [Images and icons](#images-and-icons)
- [Menus and disclosures](#menus-and-disclosures)
- [Drawers and modals](#drawers-and-modals)
- [Forms and errors](#forms-and-errors)
- [Prices, variants and live updates](#prices-variants-and-live-updates)
- [Color, contrast and motion](#color-contrast-and-motion)
- [Testing](#testing)
- [Checklist](#checklist)

## Page structure and skip link

- One `<h1>` per page: the product title on product pages, the collection title on collection pages. Section headings are `<h2>`. Let merchants choose a heading size with a class, not by changing the heading level.
- Use landmarks: `<header>`, `<nav>`, `<main id="MainContent">`, `<footer>`.
- Set the page language: `<html lang="{{ request.locale.iso_code }}">`.
- Add a skip link as the first focusable element so keyboard users can jump past the header:

```liquid
<a class="skip-to-content-link visually-hidden" href="#MainContent">
  {{ 'accessibility.skip_to_text' | t }}
</a>
```

```css
.skip-to-content-link:focus {
  position: fixed !important;
  inset-block-start: 1rem;
  inset-inline-start: 1rem;
  z-index: 1000;
  width: auto !important;
  height: auto !important;
  margin: 0 !important;
  padding: 1rem 1.5rem !important;
  clip: auto !important;
  overflow: visible !important;
  background: #ffffff;
  color: #121212;
}
```

The `!important` flags are needed: the link also has the `visually-hidden` class (see [Visually hidden text](#visually-hidden-text)), whose `!important` declarations would otherwise keep it hidden when it receives focus.

## Keyboard and focus

- Every interactive element must be reachable with Tab and usable with Enter or Space. Use `<a href>` for navigation and `<button type="button">` for actions; never a `<div>` with a click handler.
- Never remove focus outlines without a replacement. Use `:focus-visible` so the ring shows for keyboard users and not on mouse click:

```css
:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}

.button:focus-visible {
  box-shadow: 0 0 0 3px rgb(var(--color-background)), 0 0 0 5px rgb(var(--color-foreground));
}
```

- Keep the DOM order the same as the visual order. Reordering with CSS `order` or absolute positioning confuses keyboard users.
- After an action that changes context (opening a drawer, applying a filter), move focus to the new content or announce it.

## Visually hidden text

Text for screen readers that is hidden on screen. Use it for icon-only buttons, price labels and extra context in "Read more" links.

```css
.visually-hidden {
  position: absolute !important;
  width: 1px !important;
  height: 1px !important;
  margin: -1px !important;
  padding: 0 !important;
  overflow: hidden !important;
  clip: rect(0 0 0 0) !important;
  white-space: nowrap !important;
  border: 0 !important;
}
```

```liquid
<a href="{{ article.url }}">
  {{ 'blogs.article.read_more' | t }}
  <span class="visually-hidden">: {{ article.title | escape }}</span>
</a>
```

Do not use `display: none` or `hidden` for this; that hides the text from screen readers too.

## Images and icons

- Product and content images use the merchant's alt text: `alt: image.alt`. Remind merchants to fill it in; Shopify's media editor has an alt text field.
- Decorative images and icons next to visible text use an empty `alt=""` and SVGs use `aria-hidden="true" focusable="false"`.
- Icon-only buttons need an accessible name:

```liquid
<button type="button" class="header__icon" aria-label="{{ 'general.search.search' | t }}">
  {% render 'icon-search' %}
</button>

<a href="{{ routes.cart_url }}" class="header__icon">
  {% render 'icon-cart' %}
  <span class="visually-hidden">{{ 'templates.cart.cart' | t }}</span>
  {%- if cart.item_count > 0 -%}
    <span class="cart-count" aria-hidden="true">{{ cart.item_count }}</span>
    <span class="visually-hidden">{{ 'sections.header.cart_count' | t: count: cart.item_count }}</span>
  {%- endif -%}
</a>
```

## Menus and disclosures

The `<details>` and `<summary>` elements give you an accessible disclosure for free: keyboard support, expanded state and no JavaScript. Dawn uses them for menus, filters and FAQs.

```liquid
<nav aria-label="{{ 'sections.header.menu' | t }}">
  <ul class="menu">
    {%- for link in section.settings.menu.links -%}
      <li>
        {%- if link.links != blank -%}
          <details class="menu__item">
            <summary class="menu__link{% if link.child_active %} menu__link--active{% endif %}">
              {{- link.title | escape -}}
            </summary>
            <ul class="menu__submenu">
              {%- for child in link.links -%}
                <li>
                  <a href="{{ child.url }}"{% if child.current %} aria-current="page"{% endif %}>
                    {{- child.title | escape -}}
                  </a>
                </li>
              {%- endfor -%}
            </ul>
          </details>
        {%- else -%}
          <a class="menu__link" href="{{ link.url }}"{% if link.current %} aria-current="page"{% endif %}>
            {{- link.title | escape -}}
          </a>
        {%- endif -%}
      </li>
    {%- endfor -%}
  </ul>
</nav>
```

If you build a custom disclosure with a button, keep `aria-expanded` in sync and point `aria-controls` at the panel. Close open menus with Escape and return focus to the button.

## Drawers and modals

Cart drawers, menu drawers and quick view modals need:

1. `role="dialog"` and `aria-modal="true"`, with `aria-labelledby` pointing at the drawer heading.
2. Focus moved into the drawer when it opens, and trapped inside it while open.
3. Escape to close, and a visible close button with an accessible name.
4. Focus returned to the element that opened it when it closes.
5. The page behind made inert so screen reader users cannot wander into it.

The native `<dialog>` element opened with `showModal()` does most of this: it traps focus, closes on Escape and makes the rest of the page inert.

```liquid
<dialog id="CartDrawer" class="drawer" aria-labelledby="CartDrawerHeading">
  <div class="drawer__header">
    <h2 id="CartDrawerHeading">{{ 'sections.cart.title' | t }}</h2>
    <button type="button" class="drawer__close" aria-label="{{ 'accessibility.close' | t }}" data-close-drawer>
      {% render 'icon-close' %}
    </button>
  </div>
  <div id="CartDrawerItems">
    {% render 'cart-drawer-items' %}
  </div>
</dialog>
```

```javascript
const drawer = document.getElementById('CartDrawer');
let opener = null;

document.addEventListener('click', (event) => {
  const openButton = event.target.closest('[data-open-cart]');
  if (openButton) {
    opener = openButton;
    drawer.showModal();
  }
  if (event.target.closest('[data-close-drawer]')) drawer.close();
});

drawer.addEventListener('close', () => opener?.focus());
```

## Forms and errors

- Every input has a visible `<label>` linked with `for` / `id`. Placeholders are not labels.
- Use the right `type`, `autocomplete` and `inputmode` so phones show the right keyboard.
- Show errors next to the field and link them with `aria-describedby`; set `aria-invalid="true"` on the field.
- Put a summary of errors at the top of the form and move focus to it after a failed submit.

```liquid
{%- form 'contact', id: 'ContactForm' -%}
  {%- if form.errors -%}
    <div class="form__message" role="alert" tabindex="-1" id="ContactFormErrors">
      {{ form.errors | default_errors }}
    </div>
  {%- endif -%}
  {%- if form.posted_successfully? -%}
    <p class="form__message" role="status">{{ 'templates.contact.form.post_success' | t }}</p>
  {%- endif -%}

  <div class="field">
    <label for="ContactForm-phone">{{ 'templates.contact.form.phone' | t }}</label>
    <input
      type="tel"
      id="ContactForm-phone"
      name="contact[phone]"
      autocomplete="tel"
      inputmode="tel"
      placeholder="0300 0000000"
      value="{{ form.phone | escape }}"
    >
  </div>

  <div class="field">
    <label for="ContactForm-email">{{ 'templates.contact.form.email' | t }} <span aria-hidden="true">*</span></label>
    <input
      type="email"
      id="ContactForm-email"
      name="contact[email]"
      autocomplete="email"
      required
      aria-required="true"
      {% if form.errors contains 'email' %}
        aria-invalid="true"
        aria-describedby="ContactForm-email-error"
      {% endif %}
      value="{{ form.email | escape }}"
    >
    {%- if form.errors contains 'email' -%}
      <p id="ContactForm-email-error" class="field__error">
        {{ form.errors.translated_fields.email | capitalize }} {{ form.errors.messages.email }}
      </p>
    {%- endif -%}
  </div>

  <button type="submit" class="button">{{ 'templates.contact.form.send' | t }}</button>
{%- endform -%}
```

## Prices, variants and live updates

- Label prices so a screen reader says "Regular price Rs. 4,500, Sale price Rs. 3,600" instead of two bare numbers. Wrap the old price in `<s>` and add visually hidden labels (see the price snippet in [Snippets with render](03-liquid-essentials.md#snippets-with-render)).
- Variant pickers: use `<fieldset>` and `<legend>` for each option and real radio inputs or a `<select>`. Sold-out options stay focusable and say "Sold out" in their label.
- When the cart count, price or stock message changes without a page load, announce it with a live region:

```liquid
<p class="visually-hidden" id="CartStatus" role="status" aria-live="polite" aria-atomic="true"></p>
```

```javascript
document.getElementById('CartStatus').textContent = `${productTitle} added to cart`;
```

## Color, contrast and motion

- Text needs a contrast ratio of at least 4.5:1 (3:1 for large text and UI borders). Check every color scheme the theme offers, including text on image overlays.
- Never use color alone to show state (sale, error, selected). Add text or an icon.
- Respect reduced motion: stop autoplaying slideshows and long animations for users who ask for it, and give every autoplaying slideshow a pause button.

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
```

- Text must stay readable at 200% zoom and at 320 px width without horizontal scrolling.

## Testing

1. **Keyboard pass:** unplug the mouse and buy a product: menu, search, variant picker, add to cart, cart drawer, checkout button.
2. **Screen reader pass:** VoiceOver (macOS, iOS) or NVDA (Windows) on the home, product and cart pages.
3. **Automated checks:** Lighthouse accessibility audit and axe DevTools catch missing labels, alt text and contrast issues. They find roughly a third of problems; manual testing finds the rest.
4. **Zoom and small screens:** 200% zoom and a 360 px wide viewport.

## Checklist

- [ ] A skip link, landmarks, `lang` and one `<h1>` per page.
- [ ] Every interactive element works with the keyboard and shows a visible focus ring.
- [ ] Icon-only buttons and links have accessible names.
- [ ] Menus use `<details>` or buttons with `aria-expanded`.
- [ ] Drawers and modals trap focus, close on Escape and return focus.
- [ ] Every form field has a label, and errors are linked with `aria-describedby`.
- [ ] Prices have visually hidden labels and cart updates are announced.
- [ ] Color contrast passes in every color scheme and motion respects `prefers-reduced-motion`.
