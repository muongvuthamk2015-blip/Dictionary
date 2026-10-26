#!/usr/bin/env node
/**
 * Imports a large English → Khmer CSV into lazily loaded shard files.
 *
 *   node tools/import-csv.js [path/to/dictionary.csv] [options]
 *
 * Default input: data-source/dictionary.csv
 * Output:        src/data/shards/<letter>.js  +  src/data/shards/manifest.js
 *
 * Columns are detected from the header row. Override with e.g.
 *   --word=English --km=Khmer --pos=POS --def=Definition --example=Example
 *   --example-km=ExampleKhmer
 * Other options:
 *   --attribution="Data © …"   text shown in the page footer
 *   --max-senses=6             senses kept per word
 *   --dry-run                  parse and report only, write nothing
 *   --out=<dir>                write shards somewhere else (testing)
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
let OUT_DIR = path.join(ROOT, 'src', 'data', 'shards');

/* ───────── CLI ───────── */
const args = process.argv.slice(2);
const flags = {};
const positional = [];
for (const arg of args) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(arg);
  if (m) flags[m[1]] = m[2] ?? true;
  else positional.push(arg);
}
const inputPath = path.resolve(positional[0] || path.join(ROOT, 'data-source', 'dictionary.csv'));
if (flags.out) OUT_DIR = path.resolve(String(flags.out));
const MAX_SENSES = Number(flags['max-senses'] || 6);
const ATTRIBUTION =
  flags.attribution ||
  'Additional word data: mrrtmob/english-khmer-dictionary (huggingface.co/datasets/mrrtmob/english-khmer-dictionary), licensed CC BY 4.0.';

if (!fs.existsSync(inputPath)) {
  console.error(`Input file not found: ${inputPath}\nPut the CSV there or pass its path as the first argument.`);
  process.exit(1);
}

/* ───────── CSV parsing (RFC 4180: quotes, escaped quotes, multi-line fields) ───────── */
function* parseCSV(text, delimiter) {
  let row = [];
  let field = '';
  let quoted = false;
  const n = text.length;
  for (let i = 0; i < n; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += c;
    } else if (c === '"' && field === '') {
      quoted = true;
    } else if (c === delimiter) {
      row.push(field); field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') yield row;
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); yield row; }
}

/* ───────── helpers ───────── */
const KHMER = /[\u1780-\u17FF]/;
const clean = (s) => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function truncate(s, max) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const stop = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf(';'), cut.lastIndexOf(','));
  return (stop > max * 0.6 ? cut.slice(0, stop) : cut).replace(/[;,\s]+$/, '') + '…';
}

const POS_MAP = [
  [/^(n|noun|nouns|propn|proper noun|nom)\b/i, 'n'],
  [/^(v|verb|vb|vt|vi|vbt|vbi|aux|auxiliary)\b/i, 'v'],
  [/^(adj|adjective|a)\b/i, 'adj'],
  [/^(adv|adverb)\b/i, 'adv'],
  [/^(pron|pronoun)\b/i, 'pron'],
  [/^(prep|preposition)\b/i, 'prep'],
  [/^(conj|conjunction)\b/i, 'conj'],
  [/^(interj|interjection|int|exclamation|excl)\b/i, 'i'],
  [/^(num|numeral|number|numerals)\b/i, 'num'],
];
function posCode(raw) {
  const first = clean(raw).split(/[,/;|]/)[0].trim().replace(/\.$/, '');
  for (const [re, code] of POS_MAP) if (re.test(first)) return code;
  return 'o';
}

/** Splits a combined "English … Khmer …" example cell into its two languages. */
function splitExample(cell) {
  const parts = String(cell ?? '').split(/\r?\n|\s*\|\s*|\s{2,}/).map(clean).filter(Boolean);
  let en = '';
  let km = '';
  for (const part of parts) {
    if (KHMER.test(part)) km ||= part;
    else en ||= part;
  }
  return { en, km };
}

/* ───────── read + detect columns ───────── */
let text = fs.readFileSync(inputPath, 'utf8');
if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

const newline = text.search(/\r?\n/);
const firstLine = newline < 0 ? text : text.slice(0, newline);
const delimiter = [',', '\t', ';', '|']
  .map((d) => [d, firstLine.split(d).length])
  .sort((a, b) => b[1] - a[1])[0][0];

const rows = parseCSV(text, delimiter);
const header = rows.next().value;
if (!header) { console.error('The file is empty.'); process.exit(1); }
const names = header.map((h) => h.trim().toLowerCase());

function findColumn(override, candidates, label, required = false) {
  if (override) {
    const i = names.indexOf(String(override).toLowerCase());
    if (i < 0) { console.error(`Column "${override}" (for ${label}) not found. Columns: ${header.join(', ')}`); process.exit(1); }
    return i;
  }
  for (const c of candidates) {
    const i = names.indexOf(c);
    if (i >= 0) return i;
  }
  if (required) {
    console.error(`Could not detect the ${label} column. Columns: ${header.join(', ')}\nUse --${label}=<column name>.`);
    process.exit(1);
  }
  return -1;
}

const col = {
  word: findColumn(flags.word, ['word', 'english', 'headword', 'en', 'term', 'entry', 'english_word', 'lemma'], 'word', true),
  km: findColumn(flags.km, ['khmer', 'khmer_translation', 'translation', 'km', 'khmer_word', 'meaning_km', 'khmer_meaning'], 'km', true),
  pos: findColumn(flags.pos, ['pos', 'part_of_speech', 'partofspeech', 'type', 'class', 'word_type', 'part of speech']),
  def: findColumn(flags.def, ['definition', 'definitions', 'def', 'gloss', 'english_definition', 'meaning', 'description']),
  example: findColumn(flags.example, ['example', 'examples', 'example_sentence', 'sentence', 'example_en', 'english_example']),
  exampleKm: findColumn(flags['example-km'], ['example_km', 'example_khmer', 'khmer_example', 'example_translation', 'sentence_km']),
};
const describe = (i) => (i >= 0 ? `"${header[i]}"` : '(none)');
console.log(`Input     ${inputPath}`);
console.log(`Delimiter ${JSON.stringify(delimiter)}`);
console.log(`Columns   word=${describe(col.word)} km=${describe(col.km)} pos=${describe(col.pos)} definition=${describe(col.def)} example=${describe(col.example)} exampleKm=${describe(col.exampleKm)}`);

/* ───────── build entries ───────── */
const entries = new Map(); // lower-case word → { word, senses: [] }
let total = 0;
let skipped = 0;

for (const r of rows) {
  total++;
  const word = clean(r[col.word]);
  let km = clean(r[col.km]);
  if (!word || !km || word.length > 60 || KHMER.test(word) || !KHMER.test(km)) { skipped++; continue; }
  km = truncate(km, 160);

  const code = col.pos >= 0 ? posCode(r[col.pos]) : 'o';
  const gloss = col.def >= 0 ? truncate(clean(r[col.def]), 110) : '';

  let en = '';
  let kmExample = '';
  if (col.exampleKm >= 0) {
    en = clean(r[col.example]);
    kmExample = clean(r[col.exampleKm]);
  } else if (col.example >= 0) {
    ({ en, km: kmExample } = splitExample(r[col.example]));
  }
  en = truncate(en, 220);
  kmExample = truncate(kmExample, 220);

  const key = word.toLowerCase();
  let entry = entries.get(key);
  if (!entry) entries.set(key, (entry = { word, senses: [] }));
  else if (word === word.toLowerCase()) entry.word = word; // prefer the lower-case spelling

  if (entry.senses.length >= MAX_SENSES) continue;
  if (entry.senses.some((s) => s[0] === code && s[1] === km)) continue;
  entry.senses.push([code, km, en, kmExample, gloss]);
}

/* ───────── group into shards ───────── */
const shards = new Map();
for (const [lower, entry] of entries) {
  const c = lower[0];
  const key = c >= 'a' && c <= 'z' ? c : '_';
  if (!shards.has(key)) shards.set(key, []);
  // trim trailing empty fields to keep files small
  const senses = entry.senses.map((s) => {
    const out = [...s];
    while (out.length > 2 && out[out.length - 1] === '') out.pop();
    return out;
  });
  shards.get(key).push({ lower, row: [entry.word, ...senses] });
}
for (const list of shards.values()) list.sort((a, b) => (a.lower < b.lower ? -1 : a.lower > b.lower ? 1 : 0));

const keys = [...shards.keys()].sort();
const counts = Object.fromEntries(keys.map((k) => [k, shards.get(k).length]));
const words = entries.size;
console.log(`Rows read ${total.toLocaleString()}, skipped ${skipped.toLocaleString()}, unique words ${words.toLocaleString()}`);

if (flags['dry-run']) {
  console.log('Dry run – nothing written.');
  console.log('Sample:', JSON.stringify(shards.get(keys[0]).slice(0, 2).map((e) => e.row)));
  process.exit(0);
}

/* ───────── write ───────── */
fs.mkdirSync(OUT_DIR, { recursive: true });
for (const f of fs.readdirSync(OUT_DIR)) if (f.endsWith('.js')) fs.unlinkSync(path.join(OUT_DIR, f));

let bytes = 0;
for (const key of keys) {
  const body = shards.get(key).map((e) => JSON.stringify(e.row)).join(',\n');
  const js = `/* Generated by tools/import-csv.js – do not edit. */\nwindow.KD.data.registerShard(${JSON.stringify(key)}, [\n${body}\n]);\n`;
  fs.writeFileSync(path.join(OUT_DIR, `${key}.js`), js, 'utf8');
  bytes += Buffer.byteLength(js);
}

const manifest = `/* Generated by tools/import-csv.js – do not edit. */\nObject.assign(window.KD.data.shardManifest, ${JSON.stringify({ keys, counts, total: words, attribution: ATTRIBUTION })});\n`;
fs.writeFileSync(path.join(OUT_DIR, 'manifest.js'), manifest, 'utf8');

console.log(`Wrote ${keys.length} shard files (${(bytes / 1048576).toFixed(1)} MB) to ${path.relative(ROOT, OUT_DIR)}`);
console.log('Open index.html and search – imported words load on demand.');
