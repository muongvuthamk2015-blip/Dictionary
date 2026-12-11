/**
 * Generates src/data/verbForms.js
 * Curated 1,000 English Verb Forms (V1, V2, V3, -s/-es, -ing) with Khmer meanings.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const srcPath = path.resolve(__dirname, '..', 'data-source', 'verb_forms_curated.js');
const outPath = path.resolve(__dirname, '..', 'src', 'data', 'verbForms.js');

const list = require(srcPath);
const verbMap = {};

for (const item of list) {
  const key = item.en.trim().toLowerCase();
  if (!key) continue;
  const row = [
    item.v1 || item.en,
    item.v2,
    item.v3,
    item.vs,
    item.ving,
    item.km,
  ];
  if (!verbMap[key]) verbMap[key] = [];
  verbMap[key].push(row);
}

const sorted = {};
for (const key of Object.keys(verbMap).sort()) {
  sorted[key] = verbMap[key];
}

const jsContent = `/**
 * Curated 1,000 English Verb Forms (V1, V2, V3, -s/-es, -ing) with Khmer meanings.
 * Row format: [v1, v2, v3, vs, ving, km]
 */
(function () {
  'use strict';
  window.KD = window.KD || {};
  window.KD.data = window.KD.data || {};
  window.KD.data.verbForms = ${JSON.stringify(sorted)};
})();
`;

fs.writeFileSync(outPath, jsContent, 'utf8');
console.log(
  `Successfully written verbForms with ${Object.keys(sorted).length} unique verbs (${list.length} rows) to ${outPath} (${(Buffer.byteLength(jsContent) / 1024).toFixed(1)} KB)`
);
