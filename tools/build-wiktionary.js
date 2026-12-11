/**
 * Robust compiler that combines:
 * 1. Curated vocabulary extracted from 'ពាក្យភាសាអង់គ្លេស.pdf'
 * 2. High-precision programming terms
 * 3. Cleaned Wiktionary bilingual lexicon (filtering out single-character / archaic corruptions)
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TSV_PATH = path.join(ROOT, 'data-source', 'wiktionary-km-en.tsv');
const PROG_PATH = path.join(ROOT, 'data-source', 'khmer-prog.js');
const PDF_CURATED = path.join(ROOT, 'data-source', 'pdf_words_curated.js');
const NEWSPAPER_CURATED = path.join(ROOT, 'data-source', 'newspaper_words_curated.js');
const EFC_CURATED = path.join(ROOT, 'data-source', 'english_for_cambodia_curated.js');
const CONVERSATION_CURATED = path.join(ROOT, 'data-source', 'daily_conversation_curated.js');
const TOEFL_IFL_CURATED = path.join(ROOT, 'data-source', 'toefl_ifl_curated.js');
const IFL_500_CURATED = path.join(ROOT, 'data-source', 'ifl_500_curated.js');
const EALD_CURATED = path.join(ROOT, 'data-source', 'eald_dictionary_curated.js');
const PHRASEBOOK_CURATED = path.join(ROOT, 'data-source', 'phrasebook_curated.js');
const SYN_ANT_CURATED = path.join(ROOT, 'data-source', 'synonyms_antonyms_curated.js');
const VERB_FORMS_CURATED = path.join(ROOT, 'data-source', 'verb_forms_curated.js');
const OUT_DIR = path.join(ROOT, 'src', 'data', 'shards');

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
  for (const [re, code] of POS_MAP) {
    if (re.test(raw)) return code;
  }
  return 'o';
}

const entries = new Map(); // english lowercase -> { word, senses: Map(pos -> Set(kmWords)), examples: [] }

function addWord(enWord, kmWord, pos, exampleEn = '', exampleKm = '', priority = false) {
  enWord = enWord.trim();
  kmWord = kmWord.trim();
  if (!enWord || !kmWord || !/[\u1780-\u17FF]/.test(kmWord) || /[\u1780-\u17FF]/.test(enWord)) return;
  if (enWord.length > 50 || enWord.length < 2) return;

  const key = enWord.toLowerCase();
  let item = entries.get(key);
  if (!item) {
    item = { word: enWord, senses: new Map(), examples: [] };
    entries.set(key, item);
  } else if (priority) {
    // Curated high-priority source overrides casing
    item.word = enWord;
  }

  const p = posCode(pos);
  if (!item.senses.has(p)) item.senses.set(p, new Set());
  
  if (priority) {
    // If priority (like from PDF or manual curation), prepend meaning
    const existing = Array.from(item.senses.get(p));
    item.senses.set(p, new Set([kmWord, ...existing]));
  } else {
    item.senses.get(p).add(kmWord);
  }

  if (exampleEn) {
    if (priority) item.examples.unshift({ en: exampleEn, km: exampleKm || '' });
    else item.examples.push({ en: exampleEn, km: exampleKm || '' });
  }
}

// 1. Blacklist archaic / corrupt single-letter characters from Wiktionary
const STOP_KM = new Set([
  'ក', '្ក', 'ការក', 'រស្ស', '្ច', 'ច', 'ខ', 'គ', 'ឃ', 'ង', 'ឆ', 'ជ', 'ឈ', 'ញ',
  'ដ', 'ឋ', 'ឌ', 'ឍ', 'ណ', 'ត', 'ថ', 'ទ', 'ធ', 'ន', 'ប', 'ផ', 'ព', 'ភ', 'ម',
  'យ', 'រ', 'ល', 'វ', 'ស', 'ហ', 'ឡ', 'អ',
  '្ង', '្ញ', '្ដ', '្ឋ', '្ឌ', '្ឍ', '្ណ', '្ត', '្ថ', '្ទ', '្ធ', '្ន', '្ប', '្ផ', '្ព', '្ភ', '្ម', '្យ', '្រ', '្ល', '្វ', '្ស', '្ហ', '្ឡ', '្អ'
]);

// 2. Parse Wiktionary TSV cleanly
if (fs.existsSync(TSV_PATH)) {
  console.log('Processing cleaned Wiktionary TSV...');
  const tsvLines = fs.readFileSync(TSV_PATH, 'utf8').split('\n').filter(Boolean);

  for (const line of tsvLines) {
    const [head, body] = line.split('\t');
    if (!head || !body) continue;

    const kmCandidates = head.split('|').filter(p => /[\u1780-\u17FF]/.test(p));
    const kmWord = kmCandidates.find(p => !p.startsWith('ការ') && !p.startsWith('ភាព') && !p.startsWith('ក្')) || kmCandidates[0];
    if (!kmWord || STOP_KM.has(kmWord) || kmWord.length <= 1) continue;

    const parts = body.split(/<i>(.*?)<\/i>/);
    for (let i = 1; i < parts.length; i += 2) {
      const rawPos = parts[i].trim();
      const content = parts[i + 1] || '';
      const lis = content.match(/<li>(.*?)<\/li>/g) || [];

      for (const li of lis) {
        let defText = li.replace(/<\/?li>/g, '').replace(/<[^>]+>/g, '').trim();
        defText = defText.replace(/\([^)]*\)/g, '').replace(/\[[^\]]*\]/g, '').trim();

        const glosses = defText.split(/[;,/]/).map(g => g.trim()).filter(Boolean);
        for (let gloss of glosses) {
          gloss = gloss.replace(/^(to be|to|be|a|an)\s+/i, '').trim();
          gloss = gloss.replace(/["'“”]/g, '').trim();
          if (/^[a-zA-Z\s'-]+$/.test(gloss)) {
            const words = gloss.split(/\s+/);
            if (words.length <= 3 && words.every(w => w.length > 1 || w.toLowerCase() === 'a' || w.toLowerCase() === 'i')) {
              addWord(gloss, kmWord, rawPos);
            }
          }
        }
      }
    }
  }
}

// 3. Parse Programming Lexicon
if (fs.existsSync(PROG_PATH)) {
  console.log('Processing Programming Terms...');
  const progRaw = fs.readFileSync(PROG_PATH, 'utf8');
  const matches = progRaw.matchAll(/"([^"]+?)\s*-\s*([^"]+?)":\s*\[\s*"([^"]+?)"\s*\]/g);
  for (const match of matches) {
    const en = match[1].trim();
    const km = match[2].trim();
    const def = match[3].trim();
    if (en && km) {
      addWord(en, km, 'n', `We use ${en} in software development.`, `យើងប្រើ ${km} ក្នុងការអភិវឌ្ឍន៍កម្មវិធី។`, true);
    }
  }
}

// 4. Inject High-Quality PDF Curated Words (Highest Priority)
if (fs.existsSync(PDF_CURATED)) {
  console.log('Processing Curated PDF Vocabulary...');
  const pdfWords = require(PDF_CURATED);
  for (const item of pdfWords) {
    addWord(item.en, item.km, item.pos, item.exEn || '', item.exKm || '', true);
  }
}

// 5. Inject Newspaper, Media & Journalism Key Vocabulary (Highest Priority)
if (fs.existsSync(NEWSPAPER_CURATED)) {
  console.log('Processing Curated Newspaper Vocabulary...');
  const newsWords = require(NEWSPAPER_CURATED);
  for (const item of newsWords) {
    addWord(item.en, item.km, item.pos, item.exEn || '', item.exKm || '', true);
  }
}

// 6. Inject English for Cambodia Grade 7 to 12 Vocabulary (Highest Priority)
if (fs.existsSync(EFC_CURATED)) {
  console.log('Processing English for Cambodia (G7-G12) Vocabulary...');
  const efcWords = require(EFC_CURATED);
  for (const item of efcWords) {
    addWord(item.en, item.km, item.pos, item.exEn || '', item.exKm || '', true);
  }
}

// 7. Inject Daily Conversation & Common Idioms (Highest Priority)
if (fs.existsSync(CONVERSATION_CURATED)) {
  console.log('Processing Daily Conversation Vocabulary...');
  const convWords = require(CONVERSATION_CURATED);
  for (const item of convWords) {
    addWord(item.en, item.km, item.pos, item.exEn || '', item.exKm || '', true);
  }
}

// 8. Inject 200+ TOEFL Words for IFL (Highest Priority)
if (fs.existsSync(TOEFL_IFL_CURATED)) {
  console.log('Processing Curated TOEFL IFL Vocabulary...');
  const toeflWords = require(TOEFL_IFL_CURATED);
  for (const item of toeflWords) {
    addWord(item.en, item.km, item.pos, item.exEn || '', item.exKm || '', true);
  }
}

// 9. Inject 500+ Essential Words for IFL (Highest Priority)
if (fs.existsSync(IFL_500_CURATED)) {
  console.log('Processing Curated 500 IFL Vocabulary...');
  const iflWords = require(IFL_500_CURATED);
  for (const item of iflWords) {
    addWord(item.en, item.km, item.pos, item.exEn || '', item.exKm || '', true);
  }
}

// 10. Inject EALD Bilingual Dictionary (NSW DET) (Highest Priority)
if (fs.existsSync(EALD_CURATED)) {
  console.log('Processing Curated EALD Bilingual Dictionary Vocabulary...');
  const ealdWords = require(EALD_CURATED);
  for (const item of ealdWords) {
    addWord(item.en, item.km, item.pos, item.exEn || '', item.exKm || '', true);
  }
}

// 11. Inject English-Khmer Phrasebook (CAL) (Highest Priority)
if (fs.existsSync(PHRASEBOOK_CURATED)) {
  console.log('Processing Curated English-Khmer Phrasebook Vocabulary...');
  const pbWords = require(PHRASEBOOK_CURATED);
  for (const item of pbWords) {
    addWord(item.en, item.km, item.pos, item.exEn || '', item.exKm || '', true);
  }
}

// 12. Inject Curated Synonyms & Antonyms (472 entries, CAM-EDU)
if (fs.existsSync(SYN_ANT_CURATED)) {
  console.log('Processing Curated Synonyms & Antonyms Vocabulary...');
  const saWords = require(SYN_ANT_CURATED);
  for (const item of saWords) {
    addWord(item.en, item.km, item.pos || 'o', '', '', true);
  }
}

// 13. Inject Curated 1,000 English Verb Forms (999 verbs, CAM-EDU)
if (fs.existsSync(VERB_FORMS_CURATED)) {
  console.log('Processing Curated 1,000 English Verb Forms Vocabulary...');
  const vfWords = require(VERB_FORMS_CURATED);
  for (const item of vfWords) {
    addWord(item.en, item.km, 'v', '', '', true);
  }
}

console.log(`Total indexed vocabulary: ${entries.size}`);

// Group into shards A-Z and _
const shards = new Map();
for (const [lower, item] of entries) {
  const c = lower[0];
  const key = c >= 'a' && c <= 'z' ? c : '_';
  if (!shards.has(key)) shards.set(key, []);

  const senseRows = [];
  for (const [pos, kmSet] of item.senses) {
    const kmStr = Array.from(kmSet).slice(0, 5).join('; ');
    const ex = item.examples[0] || null;
    senseRows.push([
      pos,
      kmStr,
      ex ? ex.en : '',
      ex ? ex.km : ''
    ]);
  }

  shards.get(key).push({
    lower,
    row: [item.word, ...senseRows]
  });
}

// Sort each shard alphabetically
for (const list of shards.values()) {
  list.sort((a, b) => (a.lower < b.lower ? -1 : a.lower > b.lower ? 1 : 0));
}

// Output to src/data/shards
fs.mkdirSync(OUT_DIR, { recursive: true });
const keys = [...shards.keys()].sort();
const counts = {};
let totalWords = 0;
let totalBytes = 0;

for (const key of keys) {
  const list = shards.get(key);
  counts[key] = list.length;
  totalWords += list.length;
  const body = list.map(e => JSON.stringify(e.row)).join(',\n');
  const js = `/* Generated dictionary shard */\nwindow.KD.data.registerShard(${JSON.stringify(key)}, [\n${body}\n]);\n`;
  fs.writeFileSync(path.join(OUT_DIR, `${key}.js`), js, 'utf8');
  totalBytes += Buffer.byteLength(js);
}

const manifest = `/* Generated Shard Manifest */\nObject.assign(window.KD.data.shardManifest, ${JSON.stringify({
  keys,
  counts,
  total: totalWords,
  attribution: 'Curated vocabulary from 1,000 English Verb Forms, Synonyms & Antonyms (CAM-EDU), EALD Bilingual Dictionary, English-Khmer Phrasebook, 500+ Essential Words for IFL, 200+ TOEFL Words for IFL, Daily Conversation, English for Cambodia (G7-G12), Newspapers, & Wiktionary.'
})});\n`;

fs.writeFileSync(path.join(OUT_DIR, 'manifest.js'), manifest, 'utf8');

console.log(`Successfully generated ${keys.length} shard files (${(totalBytes / 1024 / 1024).toFixed(2)} MB) with ${totalWords.toLocaleString()} words!`);
