#!/usr/bin/env node
// Checks the code samples in README.md and docs/. No dependencies: `npm run check:code`.
//
// - ```json blocks must parse. Blocks that look like JSON templates, section
//   groups, section schemas, block definitions or settings_schema.json are
//   also checked against the basic Shopify rules (see scripts/lib/liquid.mjs).
// - ```liquid blocks must have balanced block tags (also inside {% liquid %}),
//   must not use the deprecated {% include %}, and every {% schema %} body
//   must parse as JSON and pass the same schema rules.
// - ```javascript blocks must pass `node --check` (as ES modules).
// - ```css blocks must have balanced braces.

import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { codeBlocks } from './lib/markdown.mjs';
import {
  checkBlockDefinition,
  checkSchema,
  checkSettings,
  checkTags,
  checkTemplate,
  classifyJson,
  schemaBodies,
} from './lib/liquid.mjs';

const run = promisify(execFile);
const root = fileURLToPath(new URL('..', import.meta.url));

async function markdownFiles() {
  const docs = (await readdir(join(root, 'docs')))
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => join(root, 'docs', name));
  return [join(root, 'README.md'), ...docs];
}

function checkJsonValue(value, errors, counts) {
  const kind = classifyJson(value);
  counts[kind] = (counts[kind] ?? 0) + 1;
  if (kind === 'template') checkTemplate(value, errors);
  if (kind === 'schema') checkSchema(value, errors);
  if (kind === 'block') checkBlockDefinition(value, errors);
  if (kind === 'settings_schema') {
    value.forEach((group, i) => {
      if (group.name === 'theme_info') return;
      if (!Array.isArray(group.settings)) errors.push(`settings group ${i} ("${group.name}") needs a "settings" array`);
      else checkSettings(group.settings, `group[${i}]`, errors);
    });
  }
}

function checkCss(code, errors) {
  const stripped = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(["'])(?:\\.|(?!\1).)*\1/g, '""');
  let depth = 0;
  for (const char of stripped) {
    if (char === '{') depth += 1;
    if (char === '}') depth -= 1;
    if (depth < 0) break;
  }
  if (depth !== 0) errors.push('unbalanced braces');
}

const counts = { blocks: 0, json: 0, liquid: 0, schemas: 0, javascript: 0, css: 0 };
const kinds = {};
const failures = [];
const scripts = [];

for (const file of await markdownFiles()) {
  const rel = relative(root, file).replaceAll('\\', '/');
  const source = await readFile(file, 'utf8');
  for (const block of codeBlocks(source)) {
    counts.blocks += 1;
    const errors = [];
    if (block.lang === 'json') {
      counts.json += 1;
      try {
        checkJsonValue(JSON.parse(block.code), errors, kinds);
      } catch (error) {
        errors.push(`invalid JSON: ${error.message}`);
      }
    } else if (block.lang === 'liquid') {
      counts.liquid += 1;
      errors.push(...checkTags(block.code));
      for (const schema of schemaBodies(block.code)) {
        counts.schemas += 1;
        try {
          checkSchema(JSON.parse(schema.body), errors);
        } catch (error) {
          errors.push(`schema on line ${schema.line} is not valid JSON: ${error.message}`);
        }
      }
    } else if (block.lang === 'javascript' || block.lang === 'js') {
      counts.javascript += 1;
      scripts.push({ rel, line: block.line, code: block.code });
    } else if (block.lang === 'css') {
      counts.css += 1;
      checkCss(block.code, errors);
    }
    if (errors.length) failures.push({ rel, line: block.line, lang: block.lang, errors });
  }
}

// JavaScript: node --check on each block, written to a temporary folder outside the repository.
if (scripts.length) {
  const dir = await mkdtemp(join(tmpdir(), 'handbook-js-'));
  try {
    await Promise.all(
      scripts.map(async (script, i) => {
        const path = join(dir, `block-${i}.mjs`);
        await writeFile(path, script.code);
        try {
          await run(process.execPath, ['--check', path]);
        } catch (error) {
          const message = (error.stderr || error.message).split('\n').find((line) => /Error/.test(line)) || 'syntax error';
          failures.push({ rel: script.rel, line: script.line, lang: 'javascript', errors: [message.trim()] });
        }
      }),
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

console.log(
  `Checked ${counts.blocks} code blocks: ${counts.json} JSON, ${counts.liquid} Liquid ` +
    `(${counts.schemas} schemas), ${counts.javascript} JavaScript, ${counts.css} CSS.`,
);
console.log(
  `JSON blocks by kind: ${Object.entries(kinds)
    .sort()
    .map(([kind, n]) => `${n} ${kind}`)
    .join(', ')}.`,
);
if (failures.length) {
  failures.sort((a, b) => a.rel.localeCompare(b.rel) || a.line - b.line);
  console.log(`\n${failures.length} block(s) failed:`);
  for (const failure of failures) {
    console.log(`  - ${failure.rel}:${failure.line} (${failure.lang})`);
    for (const error of failure.errors) console.log(`      ${error}`);
  }
  process.exit(1);
}
console.log('Every code block passed.');
