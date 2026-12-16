// Liquid and Shopify schema checks used by scripts/check-code.mjs. No dependencies.

export const BLOCK_TAGS = new Set([
  'if', 'unless', 'case', 'for', 'tablerow', 'capture', 'form', 'paginate',
  'comment', 'raw', 'schema', 'style', 'stylesheet', 'javascript', 'doc',
]);
// Tags whose body is not Liquid: everything up to the end tag is skipped.
export const OPAQUE_TAGS = new Set(['comment', 'raw', 'schema', 'stylesheet', 'javascript', 'doc']);

export const SETTING_TYPES = new Set([
  'text', 'textarea', 'number', 'range', 'checkbox', 'select', 'radio', 'color',
  'color_background', 'color_scheme', 'color_scheme_group', 'font_picker',
  'image_picker', 'video', 'video_url', 'url', 'richtext', 'inline_richtext',
  'html', 'liquid', 'link_list', 'collection', 'collection_list', 'product',
  'product_list', 'blog', 'page', 'article', 'metaobject', 'metaobject_list',
  'text_alignment',
]);
export const SIDEBAR_TYPES = new Set(['header', 'paragraph']);
export const APP_BLOCK_TARGETS = new Set(['section', 'head', 'body', 'compliance_head']);

/** Yields { name, markup, index } for every {% tag %} outside opaque blocks, including lines of {% liquid %}. */
export function* tags(source) {
  const re = /\{%-?\s*([\s\S]*?)\s*-?%\}/g;
  let match;
  let opaque = null;
  while ((match = re.exec(source))) {
    const markup = match[1].trim();
    const name = markup.split(/\s+/)[0];
    if (opaque) {
      if (name === `end${opaque}`) {
        opaque = null;
        yield { name, markup, index: match.index };
      }
      continue;
    }
    if (name === 'liquid') {
      for (const line of markup.slice('liquid'.length).split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        yield { name: trimmed.split(/\s+/)[0], markup: trimmed, index: match.index };
      }
      continue;
    }
    yield { name, markup, index: match.index };
    if (OPAQUE_TAGS.has(name)) opaque = name;
  }
}

export function lineOf(source, index) {
  return source.slice(0, index).split('\n').length;
}

/** Checks that block tags are balanced and that {% include %} is not used. Returns error strings. */
export function checkTags(source) {
  const errors = [];
  const stack = [];
  for (const { name, index } of tags(source)) {
    if (name === 'include') errors.push(`line ${lineOf(source, index)}: {% include %} is deprecated, use {% render %}`);
    if (BLOCK_TAGS.has(name)) {
      stack.push({ name, index });
    } else if (name.startsWith('end') && BLOCK_TAGS.has(name.slice(3))) {
      const open = stack.pop();
      if (!open || open.name !== name.slice(3)) {
        errors.push(
          `line ${lineOf(source, index)}: {% ${name} %} does not match ` +
            (open ? `{% ${open.name} %} opened on line ${lineOf(source, open.index)}` : 'any open tag'),
        );
        return errors;
      }
    }
  }
  for (const open of stack) errors.push(`line ${lineOf(source, open.index)}: {% ${open.name} %} is never closed`);
  return errors;
}

/** Validates a settings array. Returns the number of real (non-sidebar) settings. */
export function checkSettings(settings, where, errors) {
  if (settings === undefined) return 0;
  if (!Array.isArray(settings)) {
    errors.push(`${where}.settings must be an array`);
    return 0;
  }
  const ids = new Set();
  let count = 0;
  settings.forEach((setting, i) => {
    const at = `${where}.settings[${i}]`;
    if (!setting || typeof setting.type !== 'string') {
      errors.push(`${at} has no "type"`);
      return;
    }
    if (SIDEBAR_TYPES.has(setting.type)) {
      if (typeof setting.content !== 'string' || !setting.content) errors.push(`${at} (${setting.type}) needs "content"`);
      return;
    }
    if (!SETTING_TYPES.has(setting.type)) {
      errors.push(`${at} has unknown type "${setting.type}"`);
      return;
    }
    count += 1;
    if (typeof setting.id !== 'string' || !setting.id) errors.push(`${at} needs an "id"`);
    else if (ids.has(setting.id)) errors.push(`${at} duplicate id "${setting.id}"`);
    else ids.add(setting.id);
    if (typeof setting.label !== 'string' || !setting.label) errors.push(`${at} needs a "label"`);

    if (setting.type === 'range') {
      const { min, max, step = 1, default: def } = setting;
      if (![min, max, step, def].every((n) => typeof n === 'number')) {
        errors.push(`${at} range needs numeric min, max, step and default`);
      } else {
        if (min >= max) errors.push(`${at} min must be lower than max`);
        if (def < min || def > max) errors.push(`${at} default ${def} is outside ${min}-${max}`);
        if ((max - min) / step > 101) errors.push(`${at} has more than 101 steps`);
        const steps = (def - min) / step;
        if (Math.abs(steps - Math.round(steps)) > 1e-9) errors.push(`${at} default ${def} is not on a step from ${min}`);
      }
    }
    if (setting.type === 'select' || setting.type === 'radio') {
      const values = Array.isArray(setting.options) ? setting.options.map((o) => o && o.value) : [];
      if (values.length === 0) errors.push(`${at} needs "options"`);
      if (values.some((v) => typeof v !== 'string')) errors.push(`${at} every option needs a string "value"`);
      if (setting.default !== undefined && !values.includes(setting.default)) {
        errors.push(`${at} default "${setting.default}" is not one of the options`);
      }
    }
    if (setting.type === 'checkbox' && setting.default !== undefined && typeof setting.default !== 'boolean') {
      errors.push(`${at} checkbox default must be true or false`);
    }
    if (setting.type === 'color' && setting.default !== undefined && !/^#[0-9a-f]{6}$/i.test(setting.default)) {
      errors.push(`${at} color default should be a 6-digit hex value`);
    }
    if ((setting.type === 'metaobject' || setting.type === 'metaobject_list') && !setting.metaobject_type) {
      errors.push(`${at} needs "metaobject_type"`);
    }
  });
  return count;
}

function checkPlacement(schema, errors) {
  if (schema.enabled_on && schema.disabled_on) errors.push('use either "enabled_on" or "disabled_on", not both');
  for (const key of ['enabled_on', 'disabled_on']) {
    const value = schema[key];
    if (value === undefined) continue;
    if (typeof value !== 'object' || Array.isArray(value)) {
      errors.push(`"${key}" must be an object`);
      continue;
    }
    for (const prop of Object.keys(value)) {
      if (prop !== 'templates' && prop !== 'groups') errors.push(`"${key}" has unknown key "${prop}"`);
      else if (!Array.isArray(value[prop])) errors.push(`"${key}.${prop}" must be an array`);
    }
  }
}

/**
 * Validates a section, theme block or app block schema object.
 * Returns { settings, blocks, presets } counts; problems go into `errors`.
 */
export function checkSchema(schema, errors) {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    errors.push('schema must be a JSON object');
    return { settings: 0, blocks: 0, presets: 0 };
  }
  if (typeof schema.name !== 'string' || !schema.name) errors.push('schema needs a "name"');
  else if (!schema.name.startsWith('t:') && schema.name.length > 25) {
    errors.push(`schema name "${schema.name}" is longer than 25 characters`);
  }
  if (schema.target !== undefined && !APP_BLOCK_TARGETS.has(schema.target)) {
    errors.push(`unknown app block target "${schema.target}"`);
  }
  if (schema.max_blocks !== undefined && (schema.max_blocks < 1 || schema.max_blocks > 50)) {
    errors.push('"max_blocks" must be between 1 and 50');
  }
  checkPlacement(schema, errors);

  let settings = checkSettings(schema.settings, 'schema', errors);
  const blockTypes = new Set();
  const blocks = schema.blocks ?? [];
  if (!Array.isArray(blocks)) errors.push('"blocks" must be an array');
  const acceptsThemeBlocks = Array.isArray(blocks) && blocks.some((block) => block?.type === '@theme');
  (Array.isArray(blocks) ? blocks : []).forEach((block, i) => {
    const at = `schema.blocks[${i}]`;
    if (!block || typeof block.type !== 'string') {
      errors.push(`${at} needs a "type"`);
      return;
    }
    if (blockTypes.has(block.type)) errors.push(`${at} duplicate block type "${block.type}"`);
    blockTypes.add(block.type);
    const reference = block.type.startsWith('@') || (acceptsThemeBlocks && block.name === undefined);
    if (!reference && typeof block.name !== 'string') errors.push(`${at} needs a "name"`);
    settings += checkSettings(block.settings, at, errors);
  });
  const localBlocks = [...blockTypes].filter((type) => !type.startsWith('@'));
  if (acceptsThemeBlocks && blocks.some((b) => b && !b.type.startsWith('@') && Array.isArray(b.settings))) {
    errors.push('a schema cannot mix @theme blocks with section-defined blocks');
  }

  const presets = schema.presets ?? [];
  if (!Array.isArray(presets)) errors.push('"presets" must be an array');
  (Array.isArray(presets) ? presets : []).forEach((preset, i) => {
    if (!preset || typeof preset.name !== 'string' || !preset.name) errors.push(`schema.presets[${i}] needs a "name"`);
    const presetBlocks = preset?.blocks ?? [];
    const list = Array.isArray(presetBlocks) ? presetBlocks : Object.values(presetBlocks);
    list.forEach((block, j) => {
      if (!block || typeof block.type !== 'string') {
        errors.push(`schema.presets[${i}].blocks[${j}] needs a "type"`);
      } else if (!acceptsThemeBlocks && !localBlocks.includes(block.type)) {
        errors.push(`schema.presets[${i}].blocks[${j}] uses unknown block type "${block.type}"`);
      }
    });
  });
  return { settings, blocks: blockTypes.size, presets: Array.isArray(presets) ? presets.length : 0 };
}

/** Validates a section or block definition used inside a schema's "blocks" array. */
export function checkBlockDefinition(block, errors) {
  if (typeof block.type !== 'string' || !block.type) errors.push('block needs a "type"');
  if (typeof block.name !== 'string' || !block.name) errors.push('block needs a "name"');
  return checkSettings(block.settings, 'block', errors);
}

/** Validates a JSON template or section group: { sections, order }. Returns the number of sections. */
export function checkTemplate(template, errors) {
  const { sections, order } = template;
  if (!sections || typeof sections !== 'object' || Array.isArray(sections)) {
    errors.push('template needs a "sections" object');
    return 0;
  }
  if (!Array.isArray(order)) {
    errors.push('template needs an "order" array');
    return 0;
  }
  if (Object.keys(sections).length > 25) errors.push('a template can hold at most 25 sections');
  const seen = new Set();
  for (const id of order) {
    if (!(id in sections)) errors.push(`order lists "${id}" which is not in sections`);
    if (seen.has(id)) errors.push(`order lists "${id}" twice`);
    seen.add(id);
  }
  for (const [id, section] of Object.entries(sections)) {
    if (!section || typeof section.type !== 'string') errors.push(`section "${id}" needs a "type"`);
    checkBlocks(section?.blocks, section?.block_order, `section "${id}"`, errors);
  }
  if ('type' in template) {
    const groupTypes = ['header', 'footer', 'aside'];
    if (!groupTypes.includes(template.type) && !/^custom\.[a-z0-9_-]+$/.test(template.type)) {
      errors.push(`unknown section group type "${template.type}"`);
    }
    if (typeof template.name !== 'string' || !template.name) errors.push('section group needs a "name"');
  }
  return Object.keys(sections).length;
}

function checkBlocks(blocks, blockOrder, where, errors) {
  if (blocks === undefined && blockOrder === undefined) return;
  if (!blocks || typeof blocks !== 'object' || Array.isArray(blocks)) {
    errors.push(`${where} "blocks" must be an object keyed by block id`);
    return;
  }
  if (!Array.isArray(blockOrder)) {
    errors.push(`${where} has blocks but no "block_order" array`);
    return;
  }
  if (Object.keys(blocks).length > 50) errors.push(`${where} has more than 50 blocks`);
  for (const id of blockOrder) {
    if (!(id in blocks)) errors.push(`${where} block_order lists "${id}" which is not in blocks`);
  }
  for (const [id, block] of Object.entries(blocks)) {
    if (!block || typeof block.type !== 'string') errors.push(`${where} block "${id}" needs a "type"`);
    if (block?.blocks !== undefined) checkBlocks(block.blocks, block.block_order, `${where} block "${id}"`, errors);
  }
}

/** Returns the bodies of {% schema %} tags in a Liquid source, with their line numbers. */
export function schemaBodies(source) {
  return [...source.matchAll(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/g)].map((match) => ({
    body: match[1],
    line: lineOf(source, match.index),
  }));
}

/**
 * Guesses what a parsed JSON value is: 'template', 'schema', 'block', 'settings_schema' or 'other'.
 * Locale files, configs and other JSON are 'other' and only need to parse.
 */
export function classifyJson(value) {
  if (Array.isArray(value)) {
    return value.length > 0 && value.every((group) => group && typeof group.name === 'string') ? 'settings_schema' : 'other';
  }
  if (!value || typeof value !== 'object') return 'other';
  if ('order' in value && 'sections' in value) return 'template';
  if (typeof value.name === 'string' && typeof value.type === 'string' && Array.isArray(value.settings)) return 'block';
  if (typeof value.name === 'string' && ['settings', 'blocks', 'presets', 'target'].some((key) => key in value)) return 'schema';
  return 'other';
}
