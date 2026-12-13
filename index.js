import { createHash } from 'node:crypto';

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const pointer = key => key.replaceAll('~', '~0').replaceAll('/', '~1');

function flatten(catalog) {
  if (!record(catalog)) throw new TypeError('Expected a JSON object at the root');
  const leaves = new Map();
  function visit(node, path, depth) {
    if (depth > 100) throw new RangeError('Catalog nesting exceeds 100 levels');
    if (typeof node === 'string') {
      leaves.set(path, node);
      return;
    }
    if (!record(node)) throw new TypeError('Expected a string or object at ' + path);
    if (!Object.keys(node).length && depth) throw new TypeError('Empty group at ' + path);
    for (const key of Object.keys(node).sort()) visit(node[key], path + '/' + pointer(key), depth + 1);
  }
  visit(catalog, '', 0);
  return leaves;
}

const digest = value => createHash('sha256').update(value, 'utf8').digest('hex');
function sourceMap(source) {
  const values = flatten(source);
  if (!values.size) throw new TypeError('Empty source catalog');
  for (const [path, value] of values) {
    if (!value.trim()) throw new TypeError('Empty source string at ' + path);
  }
  return values;
}

/** Record the source version a translator has reviewed, without storing copy. */
export function snapshot(source) {
  return Object.fromEntries([...sourceMap(source)].map(([key, value]) => [key, digest(value)]));
}

// Compare occurrences as a multiset so a repeated variable cannot silently disappear.
function slots(text) {
  const names = /\{\{\s*([\w.-]+)\s*\}\}|(?<!\{)\{([\w.-]+)\}(?!\})|%\(([\w.-]+)\)s/g;
  return Array.from(text.matchAll(names), ([, double, single, percent]) =>
    double ? 'double:' + double : single ? 'single:' + single : 'percent:' + percent
  ).sort().join('|');
}

/** Return deterministic findings. Never include translated or source text. */
export function check(source, target, { baseline } = {}) {
  const from = sourceMap(source);
  const to = flatten(target);
  if (baseline !== undefined && (!record(baseline) ||
      Object.entries(baseline).some(([k, v]) => !k.startsWith('/') ||
        typeof v !== 'string' || !/^[a-f0-9]{64}$/.test(v)))) {
    throw new TypeError('Invalid baseline. Use snapshot to generate it.');
  }
  const findings = [];
  for (const [path, value] of from) {
    const report = code => findings.push({ path, code });
    if (!to.has(path)) { report('missing'); continue; }
    const translated = to.get(path);
    if (!translated.trim()) { report('empty'); continue; }
    if (slots(value) !== slots(translated)) report('placeholders');
    if (baseline !== undefined) {
      if (!Object.hasOwn(baseline, path)) report('unreviewed');
      else if (baseline[path] !== digest(value)) report('stale');
    }
  }
  for (const path of to.keys()) if (!from.has(path)) findings.push({ path, code: 'extra' });
  return findings;
}
