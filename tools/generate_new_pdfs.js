/**
 * Builder script to create:
 * 1. data-source/eald_dictionary_curated.js (from eald-bilingual-dictionary-khmer.pdf)
 * 2. data-source/phrasebook_curated.js (from Khmer-phrasebook.pdf)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// Read the complete vocabulary datasets
const ealdData = require('./eald_data_builder.js');
const phrasebookData = require('./phrasebook_data_builder.js');

const ealdPath = path.join(ROOT, 'data-source', 'eald_dictionary_curated.js');
fs.writeFileSync(ealdPath, `/**
 * Curated vocabulary extracted from 'eald-bilingual-dictionary-khmer.pdf'
 * Bilingual Dictionary for ESL Beginners (English/Khmer)
 * NSW Department of Education and Training
 */
module.exports = ${JSON.stringify(ealdData, null, 2)};
`, 'utf8');

const pbPath = path.join(ROOT, 'data-source', 'phrasebook_curated.js');
fs.writeFileSync(pbPath, `/**
 * Curated vocabulary and useful phrases extracted from 'Khmer-phrasebook.pdf'
 * English-Khmer Phrasebook with Useful Wordlist (Center for Applied Linguistics)
 */
module.exports = ${JSON.stringify(phrasebookData, null, 2)};
`, 'utf8');

console.log('Successfully written:');
console.log(' - EALD entries:', ealdData.length, 'to', ealdPath);
console.log(' - Phrasebook entries:', phrasebookData.length, 'to', pbPath);
