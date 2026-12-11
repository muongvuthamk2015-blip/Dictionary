/**
 * Search service: ranks matches for English or Khmer queries,
 * resolves inflected forms (went → go) and offers "did you mean" suggestions.
 */
(function () {
  'use strict';

  const { ENTRIES } = window.KD.data;

  const KHMER_RE = /[\u1780-\u17FF]/;

  const IRREGULAR = {
    went: 'go', gone: 'go', goes: 'go', going: 'go',
    ate: 'eat', eaten: 'eat',
    saw: 'see', seen: 'see',
    came: 'come',
    gave: 'give', given: 'give',
    took: 'take', taken: 'take',
    bought: 'buy',
    sold: 'sell',
    wrote: 'write', written: 'write',
    spoke: 'speak', spoken: 'speak',
    knew: 'know', known: 'know',
    thought: 'think',
    forgot: 'forget', forgotten: 'forget',
    ran: 'run',
    sat: 'sit',
    stood: 'stand',
    slept: 'sleep',
    taught: 'teach',
    made: 'make',
    found: 'find',
    paid: 'pay',
    sent: 'send',
    said: 'say',
    met: 'meet',
    did: 'do', does: 'do', done: 'do',
    has: 'have', had: 'have',
    am: 'be', is: 'be', are: 'be', was: 'be', were: 'be', been: 'be',
    children: 'child', men: 'man', women: 'woman', feet: 'foot', mice: 'mouse',
    better: 'good', best: 'good', worse: 'bad', worst: 'bad',
    cannot: 'can', could: 'can',
  };

  // Auto-register inflected verb forms from the curated 1,000 Verb Forms dataset
  // without overriding core irregular mappings above (e.g. went → go, saw → see).
  if (window.KD.data && window.KD.data.verbForms) {
    for (const [base, rows] of Object.entries(window.KD.data.verbForms)) {
      for (const row of rows) {
        for (let i = 1; i <= 4; i++) {
          const cell = row[i];
          if (!cell) continue;
          for (const part of String(cell).split('/')) {
            const form = part.trim().toLowerCase();
            if (form && form !== base && !(form in IRREGULAR)) {
              IRREGULAR[form] = base;
            }
          }
        }
      }
    }
  }

  const normalize = (s) => s.normalize('NFC').trim().toLowerCase();
  const isKhmer = (s) => KHMER_RE.test(s);

  /** Lookup rows. Khmer meanings are split lazily – only Khmer queries need them. */
  function makeRow(entry) {
    let meanings = null;
    let kmText = null;
    return {
      entry,
      lower: normalize(entry.word),
      pos: [...new Set(entry.senses.map((s) => s.pos))],
      get meanings() {
        meanings ??= entry.senses.flatMap((s) => s.km.split(/[;,/]/).map((m) => m.normalize('NFC').trim()).filter(Boolean));
        return meanings;
      },
      get kmText() {
        kmText ??= this.meanings.join(' | ');
        return kmText;
      },
    };
  }

  const byLower = (a, b) => (a.lower < b.lower ? -1 : a.lower > b.lower ? 1 : 0);
  /** Fast, locale-independent ordering (localeCompare is too slow for 100k+ words). */
  const compareWords = (a, b) => {
    const x = a.toLowerCase();
    const y = b.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  };

  let index = ENTRIES.map(makeRow);
  const byWord = new Map(index.map((r) => [r.lower, r.entry]));

  /**
   * Adds more entries (e.g. a freshly loaded shard). Words that already exist –
   * such as the hand-written core words – are kept as they are.
   */
  function addEntries(entries) {
    let added = 0;
    for (const entry of entries) {
      const row = makeRow(entry);
      if (byWord.has(row.lower)) continue;
      byWord.set(row.lower, entry);
      index.push(row);
      added++;
    }
    if (added) index.sort(byLower);
    return added;
  }

  function lemmaCandidates(q) {
    const out = [];
    if (IRREGULAR[q]) out.push(IRREGULAR[q]);
    if (q.endsWith('ies')) out.push(q.slice(0, -3) + 'y');
    if (q.endsWith('es')) out.push(q.slice(0, -2));
    if (q.endsWith('s')) out.push(q.slice(0, -1));
    for (const suffix of ['ing', 'ed']) {
      if (q.endsWith(suffix) && q.length > suffix.length + 1) {
        const base = q.slice(0, -suffix.length);
        out.push(base, base + 'e');
        if (base.length > 2 && base.at(-1) === base.at(-2)) out.push(base.slice(0, -1)); // running → run
      }
    }
    if (q.endsWith('ly')) out.push(q.slice(0, -2));
    return out;
  }

  function editDistance(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let rowMin = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        rowMin = Math.min(rowMin, cur[j]);
      }
      if (rowMin > limit) return limit + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  function scoreEnglish(row, q) {
    if (row.lower === q) return 100;
    if (row.lower.startsWith(q)) return 80 - Math.min(row.lower.length - q.length, 20) * 0.5;
    if (row.lower.split(/\s+/).some((token) => token.startsWith(q))) return 60;
    if (row.lower.includes(q)) return 40;
    return 0;
  }

  function scoreKhmer(row, q) {
    if (row.meanings.includes(q)) return 90;
    if (row.meanings.some((m) => m.startsWith(q))) return 70;
    if (row.kmText.includes(q)) return 50;
    return 0;
  }

  /**
   * @param {string} query
   * @param {{ pos?: string }} [options]
   * @returns {import('../types/dictionary').SearchResponse}
   */
  function search(query, options = {}) {
    const pos = options.pos && options.pos !== 'all' ? options.pos : null;
    const q = normalize(query || '');
    const pool = pos ? index.filter((r) => r.pos.includes(pos)) : index;

    if (!q) {
      return { results: pool.map((r) => ({ entry: r.entry, score: 0, matchedOn: 'word' })), suggestions: [] };
    }

    const khmer = isKhmer(q);
    let results = [];
    for (const row of pool) {
      const score = khmer ? scoreKhmer(row, q) : scoreEnglish(row, q);
      if (score > 0) results.push({ entry: row.entry, score, matchedOn: khmer ? 'khmer' : 'word' });
    }

    let lemma;
    if (!khmer && !results.some((r) => r.score === 100)) {
      for (const candidate of lemmaCandidates(q)) {
        const entry = byWord.get(candidate);
        if (entry && (!pos || entry.senses.some((s) => s.pos === pos))) {
          results = results.filter((r) => r.entry !== entry);
          results.unshift({ entry, score: 99, matchedOn: 'word' });
          lemma = { from: query.trim(), to: entry.word };
          break;
        }
      }
    }

    results.sort((a, b) => b.score - a.score || compareWords(a.entry.word, b.entry.word));

    let suggestions = [];
    if (!results.length && !khmer && q.length >= 3) {
      const limit = q.length < 5 ? 1 : 2;
      suggestions = index
        .map((r) => ({ word: r.entry.word, d: editDistance(q, r.lower, limit) }))
        .filter((r) => r.d <= limit)
        .sort((a, b) => a.d - b.d || a.word.localeCompare(b.word))
        .slice(0, 4)
        .map((r) => r.word);
    }

    return { results, lemma, suggestions };
  }

  /** @returns {import('../types/dictionary').Entry | undefined} */
  function findEntry(word) {
    return byWord.get(normalize(word || ''));
  }

  function randomEntry(excludeWord) {
    const pool = index.length > 1 ? index.filter((r) => r.entry.word !== excludeWord) : index;
    return pool[Math.floor(Math.random() * pool.length)].entry;
  }

  window.KD.search = { search, findEntry, randomEntry, isKhmer, addEntries, lemmaCandidates, normalize, size: () => index.length };
})();
