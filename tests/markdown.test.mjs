import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codeBlocks, headings, isExternal, links, scan, slugify } from '../scripts/lib/markdown.mjs';

test('slugify follows GitHub heading slugs', () => {
  assert.equal(slugify('What Online Store 2.0 changed'), 'what-online-store-20-changed');
  assert.equal(slugify('Dawn, Horizon and starting points'), 'dawn-horizon-and-starting-points');
  assert.equal(slugify('Push, list, share and publish'), 'push-list-share-and-publish');
  assert.equal(slugify('The t filter'), 'the-t-filter');
});

test('headings strip inline code and number duplicate slugs', () => {
  const md = ['# Title', '## Use `render`', '## Notes', '## Notes', '```', '## Not a heading', '```'].join('\n');
  const result = headings(md);
  assert.deepEqual(
    result.map((h) => [h.level, h.slug]),
    [
      [1, 'title'],
      [2, 'use-render'],
      [2, 'notes'],
      [2, 'notes-1'],
    ],
  );
});

test('scan reports unclosed fences and blanks code lines', () => {
  const closed = scan('text\n```liquid\n[link](x.md)\n```\n');
  assert.equal(closed.unclosedFence, false);
  assert.equal(closed.prose[2], '');
  assert.equal(scan('```json\n{}\n').unclosedFence, true);
});

test('links ignore code and inline code', () => {
  const md = 'See [one](a.md#x) and `[two](b.md)`.\n```\n[three](c.md)\n```\n![img](i.png)';
  const found = links(md).map((link) => link.target);
  assert.deepEqual(found, ['a.md#x', 'i.png']);
});

test('isExternal detects schemes and protocol-relative URLs', () => {
  assert.equal(isExternal('https://shopify.dev'), true);
  assert.equal(isExternal('mailto:hello@example.com'), true);
  assert.equal(isExternal('//cdn.example.com/x.js'), true);
  assert.equal(isExternal('docs/01-online-store-2-0-and-theme-structure.md'), false);
  assert.equal(isExternal('#contents'), false);
});

test('codeBlocks returns language, code and opening line', () => {
  const md = 'intro\n\n```json\n{ "a": 1 }\n```\n\n```liquid\n{{ x }}\n```';
  assert.deepEqual(codeBlocks(md), [
    { lang: 'json', code: '{ "a": 1 }', line: 3 },
    { lang: 'liquid', code: '{{ x }}', line: 7 },
  ]);
});

test('codeBlocks reads the language from an info string with more words', () => {
  const md = '```liquid title="sections/x.liquid"\n{{ x }}\n```\n\ntext\n\n```json\n{}\n```';
  assert.deepEqual(codeBlocks(md), [
    { lang: 'liquid', code: '{{ x }}', line: 1 },
    { lang: 'json', code: '{}', line: 7 },
  ]);
});
