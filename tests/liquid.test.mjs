import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkSchema, checkTags, checkTemplate, classifyJson, schemaBodies } from '../scripts/lib/liquid.mjs';

test('balanced tags pass, including tags inside {% liquid %}', () => {
  const source = [
    '{% liquid',
    '  if product.available',
    '    echo "yes"',
    '  endif',
    '%}',
    '{% for p in collection.products %}{% if p.available %}{{ p.title }}{% endif %}{% endfor %}',
    '{% comment %}{% if %} ignored{% endcomment %}',
  ].join('\n');
  assert.deepEqual(checkTags(source), []);
});

test('mismatched and unclosed tags are reported', () => {
  assert.match(checkTags('{% if a %}{% for x in y %}{% endif %}')[0], /does not match/);
  assert.match(checkTags('{% capture x %}hello')[0], /never closed/);
  assert.match(checkTags('{% liquid\n  unless a\n    echo 1\n%}')[0], /unless.*never closed/);
});

test('include is flagged as deprecated', () => {
  assert.match(checkTags("{% include 'price' %}")[0], /deprecated/);
});

test('doc tags are opaque', () => {
  assert.deepEqual(checkTags('{% doc %}\n  @example\n  {% if x %}\n{% enddoc %}'), []);
});

test('schemaBodies extracts schema JSON', () => {
  const bodies = schemaBodies('<div></div>\n{% schema %}\n{ "name": "A" }\n{% endschema %}');
  assert.equal(bodies.length, 1);
  assert.equal(JSON.parse(bodies[0].body).name, 'A');
  assert.equal(bodies[0].line, 2);
});

test('a valid section schema has no errors', () => {
  const errors = [];
  const result = checkSchema(
    {
      name: 'Trust badges',
      settings: [
        { type: 'header', content: 'Layout' },
        { type: 'range', id: 'columns', label: 'Columns', min: 1, max: 6, step: 1, default: 3 },
        {
          type: 'select',
          id: 'style',
          label: 'Style',
          options: [
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
          ],
          default: 'a',
        },
      ],
      blocks: [{ type: 'badge', name: 'Badge', settings: [{ type: 'text', id: 'title', label: 'Title' }] }, { type: '@app' }],
      presets: [{ name: 'Trust badges', blocks: [{ type: 'badge' }] }],
    },
    errors,
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(result, { settings: 3, blocks: 2, presets: 1 });
});

test('schema rule violations are reported', () => {
  const errors = [];
  checkSchema(
    {
      name: 'A section name that is far too long',
      settings: [
        { type: 'text', id: 'x', label: 'X' },
        { type: 'text', id: 'x', label: 'X again' },
        { type: 'range', id: 'r', label: 'R', min: 0, max: 1000, step: 1, default: 5 },
        { type: 'select', id: 's', label: 'S', options: [{ value: 'a', label: 'A' }], default: 'b' },
        { type: 'colour', id: 'c', label: 'C' },
        { type: 'checkbox', label: 'No id' },
      ],
      blocks: [{ type: 'slide' }],
      presets: [{ blocks: [{ type: 'missing' }] }],
      enabled_on: { templates: ['product'] },
      disabled_on: { groups: ['header'] },
    },
    errors,
  );
  const text = errors.join('\n');
  assert.match(text, /longer than 25/);
  assert.match(text, /duplicate id "x"/);
  assert.match(text, /more than 101 steps/);
  assert.match(text, /not one of the options/);
  assert.match(text, /unknown type "colour"/);
  assert.match(text, /needs an "id"/);
  assert.match(text, /blocks\[0\] needs a "name"/);
  assert.match(text, /presets\[0\] needs a "name"/);
  assert.match(text, /unknown block type "missing"/);
  assert.match(text, /either "enabled_on" or "disabled_on"/);
});

test('theme block sections accept any preset block type but cannot mix block kinds', () => {
  const ok = [];
  checkSchema({ name: 'Custom', blocks: [{ type: '@theme' }], presets: [{ name: 'Custom', blocks: [{ type: 'heading' }] }] }, ok);
  assert.deepEqual(ok, []);

  const mixed = [];
  checkSchema({ name: 'Mixed', blocks: [{ type: '@theme' }, { type: 'slide', name: 'Slide', settings: [] }] }, mixed);
  assert.match(mixed.join('\n'), /cannot mix/);
});

test('app block targets are validated', () => {
  const errors = [];
  checkSchema({ name: 'Embed', target: 'footer', settings: [] }, errors);
  assert.match(errors[0], /unknown app block target "footer"/);
});

test('templates need every ordered section and block to exist', () => {
  const errors = [];
  const count = checkTemplate(
    {
      sections: {
        main: { type: 'main-product', blocks: { title: { type: 'title' } }, block_order: ['title', 'price'] },
      },
      order: ['main', 'related'],
    },
    errors,
  );
  assert.equal(count, 1);
  assert.match(errors.join('\n'), /"related" which is not in sections/);
  assert.match(errors.join('\n'), /"price" which is not in blocks/);
});

test('section groups need a known type and a name', () => {
  const errors = [];
  checkTemplate({ type: 'sidebar', sections: {}, order: [] }, errors);
  assert.match(errors.join('\n'), /unknown section group type/);
  assert.match(errors.join('\n'), /needs a "name"/);

  const ok = [];
  checkTemplate({ type: 'custom.overlay', name: 'Overlay', sections: {}, order: [] }, ok);
  assert.deepEqual(ok, []);
});

test('classifyJson recognises Shopify JSON files', () => {
  assert.equal(classifyJson({ sections: {}, order: [] }), 'template');
  assert.equal(classifyJson({ name: 'Hero', settings: [] }), 'schema');
  assert.equal(classifyJson({ type: 'cod_note', name: 'COD note', settings: [] }), 'block');
  assert.equal(classifyJson([{ name: 'theme_info' }, { name: 'Colors', settings: [] }]), 'settings_schema');
  assert.equal(classifyJson({ general: { search: 'Search' } }), 'other');
});
