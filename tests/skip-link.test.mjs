import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { codeBlocks } from '../scripts/lib/markdown.mjs';

const chapter = await readFile(new URL('../docs/09-accessibility.md', import.meta.url), 'utf8');
const css = codeBlocks(chapter)
  .filter((block) => block.lang === 'css')
  .map((block) => block.code)
  .join('\n');

function declarations(selector) {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `no "${selector}" rule in the chapter`);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return new Map(
    body
      .split(';')
      .filter((line) => line.includes(':'))
      .map((line) => [line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim()]),
  );
}

// The skip link carries both classes, so an !important declaration in
// .visually-hidden beats a normal one in the :focus rule and keeps it hidden.
test('the focused skip link overrides the visually hidden styles', () => {
  const hidden = declarations('.visually-hidden');
  const focused = declarations('.skip-to-content-link:focus');

  for (const property of ['position', 'width', 'height', 'margin', 'padding', 'overflow', 'clip']) {
    assert.match(hidden.get(property), /!important$/);
    assert.match(focused.get(property) ?? '', /!important$/, `${property} stays hidden on focus`);
  }
});
