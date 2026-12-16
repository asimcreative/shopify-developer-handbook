# Contributing

Thanks for helping improve the Shopify Developer Handbook. Corrections, clearer explanations and new recipes are all welcome.

## Before you start

- Check the [shopify.dev theme documentation](https://shopify.dev/docs/storefronts/themes) for anything that depends on Shopify behaviour. If a feature changed, link the source in your pull request.
- For a new chapter or a large change, open an issue first so we can agree on scope.

## Writing style

- Plain, direct English. Short sentences. Explain why, not only how.
- Online Store 2.0 only: JSON templates, sections, theme blocks, app blocks. No vintage theme patterns.
- Code must work as written. Use Dawn names (`product-card`, `icon-cart`, `visually-hidden`) for snippets and classes that the sample relies on.
- Escape merchant and product text (`| escape`) and guard settings with `!= blank`.
- Use placeholder data: `example.com` domains, `923000000000` or `0300 0000000` for phone numbers, `my-store` for store names. No real customer or personal data.

## Chapter structure

Every chapter in `docs/` follows the same layout, and `npm test` enforces it:

1. `# Title` on the first line.
2. An intro paragraph (at least 25 words).
3. The navigation line: `[Back to the handbook](../README.md#chapters) | Previous: [Title](file.md) | Next: [Title](file.md)`.
4. `## Contents` with a link to every `##` section, in order.
5. The content sections.
6. `## Checklist` as the last section, with at least three `- [ ]` items.

If you add a chapter, number it, add it to the README chapter table and update the Previous / Next links of its neighbours.

## Code samples

Tag every fenced block with its language (`liquid`, `json`, `javascript`, `css`, `bash`, `text` ...). The checker validates:

- `json`: must parse; templates, section groups, schemas and block definitions must follow Shopify's rules.
- `liquid`: balanced tags, no `{% include %}`, valid `{% schema %}` JSON.
- `javascript`: must pass `node --check`.
- `css`: balanced braces.

## Running the checks

```bash
npm test
```

Node.js 22 or later is required. There are no dependencies to install.

## Pull requests

- One topic per pull request.
- Describe what changed and why, and link Shopify documentation for behaviour changes.
- Make sure `npm test` passes.

By contributing you agree that your contribution is licensed under the [MIT License](LICENSE).
