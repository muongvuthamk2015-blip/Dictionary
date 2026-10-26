/**
 * Complete consolidated data builder for eald-bilingual-dictionary-khmer.pdf
 * (NSW Department of Education and Training: Bilingual Dictionary for ESL Beginners)
 * Combines Parts 1 through 5 covering A-Z.
 */

const part1 = require('./eald_data_builder_part1.js');
const part2 = require('./eald_data_builder_part2.js');
const part3 = require('./eald_data_builder_part3.js');
const part4 = require('./eald_data_builder_part4.js');
const part5 = require('./eald_data_builder_part5.js');

const allEntries = [...part1, ...part2, ...part3, ...part4, ...part5];

module.exports = allEntries;
