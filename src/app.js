/** UI controller for the English → Khmer dictionary. */
(function () {
  'use strict';

  const { POS_ORDER, POS_LABELS } = window.KD.data;
  const { search, findEntry, randomEntry } = window.KD.search;
  const store = window.KD.storage;
  const speech = window.KD.speech;
  const loader = window.KD.loader;
  const online = window.KD.online;

  /** How many results are rendered at once (the full list can have 10,000+ words). */
  const PAGE_SIZE = 100;

  const $ = (selector) => document.querySelector(selector);
  const els = {
    form: $('#search-form'),
    input: $('#q'),
    clearSearch: $('#clear-search-btn'),
    filters: $('#pos-filters'),
    random: $('#random-btn'),
    results: $('#results'),
    count: $('#result-count'),
    notice: $('#notice'),
    detail: $('#detail'),
    favorites: $('#favorites'),
    history: $('#history'),
    clearHistory: $('#clear-history'),
    stats: $('#stats'),
  };

  const state = { query: '', pos: 'all', results: [], shown: PAGE_SIZE, selected: null };

  const narrow = window.matchMedia('(max-width: 760px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ───────── tiny DOM helper ───────── */
  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value == null || value === false) continue;
      if (key === 'class') el.className = value;
      else if (key === 'on') for (const [event, fn] of Object.entries(value)) el.addEventListener(event, fn);
      else if (value === true) el.setAttribute(key, '');
      else el.setAttribute(key, value);
    }
    for (const child of children.flat()) if (child != null && child !== false) el.append(child);
    return el;
  }

  /** Wraps the first occurrence of `needle` in `text` with <mark>. */
  function highlight(text, needle) {
    const q = needle.trim().toLowerCase();
    const at = q ? text.toLowerCase().indexOf(q) : -1;
    if (at < 0) return text;
    return [text.slice(0, at), h('mark', null, text.slice(at, at + q.length)), text.slice(at + q.length)];
  }

  /** Bolds inflected forms of the headword in an example sentence. */
  function emphasise(sentence, word) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const stem = word.length > 3 && word.endsWith('e') ? escaped.slice(0, -1) : escaped;
    const re = new RegExp(`\\b(${stem}(?:e|es|s|ed|d|ing|ly|er)?)\\b`, 'i');
    const match = re.exec(sentence);
    if (!match) return sentence;
    return [
      sentence.slice(0, match.index),
      h('strong', null, match[0]),
      sentence.slice(match.index + match[0].length),
    ];
  }

  /* ───────── part-of-speech filter ───────── */
  function renderFilters() {
    const make = (value, en, km) =>
      h(
        'button',
        {
          type: 'button',
          class: 'chip',
          'data-pos': value,
          'aria-pressed': String(state.pos === value),
          on: { click: () => setPos(value) },
        },
        en,
        km ? h('span', { class: 'km', lang: 'km' }, km) : null,
      );
    els.filters.replaceChildren(
      make('all', 'All', 'ទាំងអស់'),
      ...POS_ORDER.map((pos) => make(pos, POS_LABELS[pos].en, POS_LABELS[pos].km)),
    );
  }

  function setPos(pos) {
    state.pos = pos;
    for (const chip of els.filters.children) chip.setAttribute('aria-pressed', String(chip.dataset.pos === pos));
    runSearch('keep');
  }

  /* ───────── results list ───────── */
  let searchToken = 0;

  async function runSearch(autoSelect) {
    const token = ++searchToken;
    const query = state.query;

    // Imported words are loaded in shards; fetch the ones this query needs.
    if (loader.needsLoad(query)) {
      els.notice.textContent = 'Loading dictionary data… · កំពុងផ្ទុកទិន្នន័យ…';
      await loader.ensureFor(query, (done, total) => {
        if (token === searchToken && total > 1) els.notice.textContent = `Loading dictionary data… ${done}/${total}`;
      });
      if (token !== searchToken) return; // a newer search superseded this one
      els.stats.textContent = statsText();
    }

    const response = search(query, { pos: state.pos });
    state.results = response.results;
    state.shown = PAGE_SIZE;
    renderResults(response);

    if (response.results.length) {
      // Only auto-open a word when the user has actually typed something.
      if (state.query.trim()) {
        const stillThere = response.results.some((r) => r.entry.word === state.selected);
        if (autoSelect === 'top' || (autoSelect === 'keep' && !stillThere) || !state.selected) {
          selectWord(response.results[0].entry.word, { record: false });
        }
      }
    } else if (state.query.trim()) {
      state.selected = null;
      renderNotFound(response.suggestions);
    }
  }

  function renderResults({ results, lemma, suggestions }) {
    els.count.textContent = results.length ? `(${results.length.toLocaleString()})` : '';

    els.notice.replaceChildren();
    if (lemma) {
      els.notice.append(`Showing “${lemma.to}” for “${lemma.from}”.`);
    } else if (!results.length && state.query.trim()) {
      els.notice.append(
        suggestions.length ? 'No exact match. ' : 'No words found. ',
        state.pos !== 'all' ? 'Try the “All” filter.' : '',
      );
    }

    const query = state.query;
    const visible = results.slice(0, state.shown);
    const hidden = results.length - visible.length;
    const items = visible.map(({ entry, matchedOn }) => {
      // For Khmer queries show the sense that actually matched.
      const first = (matchedOn === 'khmer' && entry.senses.find((s) => s.km.includes(query.trim()))) || entry.senses[0];
      const kmText = first.km;
      const pos = [...new Set(entry.senses.map((s) => POS_LABELS[s.pos].en))].join(' · ');
      return h(
        'li',
        null,
        h(
          'button',
          {
            type: 'button',
            class: 'result-btn',
            'data-word': entry.word,
            'aria-current': entry.word === state.selected ? 'true' : null,
            on: { click: () => selectWord(entry.word, { record: true, scroll: narrow.matches }) },
          },
          h('span', { class: 'result-word', lang: 'en' }, matchedOn === 'word' ? highlight(entry.word, query) : entry.word),
          h('span', { class: 'result-pos' }, pos),
          h('span', { class: 'result-km', lang: 'km' }, matchedOn === 'khmer' ? highlight(kmText, query) : kmText),
        ),
      );
    });

    if (hidden > 0) {
      items.push(
        h('li', { class: 'more' },
          h('button', {
            type: 'button',
            class: 'btn',
            on: {
              click: () => {
                state.shown += PAGE_SIZE;
                renderResults({ results, lemma, suggestions });
              },
            },
          }, `Show more · បង្ហាញបន្ថែម (${Math.min(hidden, PAGE_SIZE)} of ${hidden.toLocaleString()} left)`),
        )
      );
    }

    els.results.replaceChildren(...items);
  }

  /* ───────── entry detail ───────── */
  function selectWord(word, { record = false, scroll = false } = {}) {
    const entry = findEntry(word);
    if (!entry) return;
    state.selected = entry.word;

    for (const btn of els.results.querySelectorAll('.result-btn')) {
      if (btn.dataset.word === entry.word) btn.setAttribute('aria-current', 'true');
      else btn.removeAttribute('aria-current');
    }

    renderDetail(entry);
    if (record) {
      store.addHistory(entry.word);
      renderSaved();
    }
    history.replaceState(null, '', `#${encodeURIComponent(entry.word)}`);
    if (scroll) els.detail.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }

  function renderDetail(entry) {
    const favButton = h('button', {
      type: 'button',
      class: 'icon-btn',
      'aria-pressed': String(store.isFavorite(entry.word)),
      'aria-label': 'Favorite · ចូលចិត្ត',
      title: 'Favorite',
      on: {
        click: () => {
          const now = store.toggleFavorite(entry.word);
          favButton.setAttribute('aria-pressed', String(now));
          favButton.textContent = now ? '★' : '☆';
          renderSaved();
        },
      },
    }, store.isFavorite(entry.word) ? '★' : '☆');

    const speakButton = speech.supported
      ? h('button', {
          type: 'button',
          class: 'icon-btn',
          'aria-label': `Pronounce “${entry.word}” in US female voice`,
          title: 'Pronounce (US Female Voice · សំឡេងស្រីអាមេរិក)',
          on: { click: () => speech.speak(entry.word) },
        }, '🔊')
      : null;

    const urls = online ? online.buildUrls(entry.word) : null;
    const onlineToolbar = urls
      ? h('div', { class: 'online-toolbar' },
          h('span', { class: 'online-toolbar-label' }, '🌐 វចនានុក្រមអនឡាញ & Google បកប្រែ / Online Reference:'),
          h('div', { class: 'online-links' },
            h('a', {
              class: 'ext-link-btn gtranslate',
              href: urls.googleTranslate.url,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: urls.googleTranslate.tagline,
            }, h('span', { class: 'ext-icon' }, '🌐'), h('span', null, 'Google Translate')),
            h('a', {
              class: 'ext-link-btn cambridge',
              href: urls.cambridge.url,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: urls.cambridge.tagline,
            }, h('span', { class: 'ext-icon' }, '📘'), h('span', null, 'Cambridge')),
            h('a', {
              class: 'ext-link-btn oxford',
              href: urls.oxford.url,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: urls.oxford.tagline,
            }, h('span', { class: 'ext-icon' }, '🎓'), h('span', null, 'Oxford')),
            h('a', {
              class: 'ext-link-btn merriam',
              href: urls.merriam.url,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: urls.merriam.tagline,
            }, h('span', { class: 'ext-icon' }, '📚'), h('span', null, 'Merriam-Webster')),
            h('a', {
              class: 'ext-link-btn youglish',
              href: urls.youglish.url,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: urls.youglish.tagline,
            }, h('span', { class: 'ext-icon' }, '▶️'), h('span', null, 'YouGlish (ស្តាប់វីដេអូ)')),
            urls.thesaurus ? h('a', {
              class: 'ext-link-btn thesaurus',
              href: urls.thesaurus.url,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: urls.thesaurus.tagline,
            }, h('span', { class: 'ext-icon' }, '🔄'), h('span', null, 'Thesaurus.com')) : null,
            h('a', {
              class: 'ext-link-btn',
              href: urls.wiktionary.url,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: urls.wiktionary.tagline,
            }, h('span', { class: 'ext-icon' }, '📖'), h('span', null, 'Wiktionary')),
          ),
        )
      : null;

    const groups = POS_ORDER
      .map((pos) => ({ pos, senses: entry.senses.filter((s) => s.pos === pos) }))
      .filter((g) => g.senses.length);

    // Offline Verb Forms (1,000 English Verb Forms: V1, V2, V3, -s/-es, -ing)
    const wordKey = entry.word.toLowerCase();
    const verbRows = (window.KD.data && window.KD.data.verbForms && window.KD.data.verbForms[wordKey]) || null;
    const makeVerbCell = (text) => {
      const speakText = String(text || '').split('/')[0].replace(/\([^)]*\)/g, '').trim();
      return h('td', null,
        speech.supported && speakText
          ? h('button', {
              type: 'button',
              class: 'verb-form-btn',
              lang: 'en',
              title: `Pronounce “${speakText}” · ស្តាប់សំឡេង`,
              on: { click: () => speech.speak(speakText) },
            }, text)
          : h('span', { lang: 'en' }, text)
      );
    };
    const verbFormsSection = verbRows && verbRows.length
      ? h('section', { class: 'verb-forms-panel' },
          h('h3', { class: 'verb-forms-title' },
            h('span', { class: 'verb-forms-icon', 'aria-hidden': 'true' }, '📘'),
            h('span', null, 'ទម្រង់កិរិយាសព្ទ · Verb Forms (V1 – V5)'),
          ),
          h('div', { class: 'verb-forms-table-wrap' },
            h('table', { class: 'verb-forms-table' },
              h('thead', null,
                h('tr', null,
                  h('th', null, 'Base (V1)'),
                  h('th', null, 'Past (V2)'),
                  h('th', null, 'Past Part. (V3)'),
                  h('th', null, '-s / -es'),
                  h('th', null, '-ing'),
                  verbRows.length > 1 ? h('th', null, 'ន័យខ្មែរ') : null,
                )
              ),
              h('tbody', null,
                ...verbRows.map((row) =>
                  h('tr', null,
                    makeVerbCell(row[0]),
                    makeVerbCell(row[1]),
                    makeVerbCell(row[2]),
                    makeVerbCell(row[3]),
                    makeVerbCell(row[4]),
                    verbRows.length > 1 ? h('td', { class: 'verb-km-cell', lang: 'km' }, row[5]) : null,
                  )
                )
              )
            )
          ),
        )
      : null;

    // Offline Thesaurus: Synonyms & Antonyms
    const thesMap = (window.KD.data && window.KD.data.thesaurus) || window.KD.thesaurus;
    const thesEntry = (thesMap && thesMap[wordKey]) || null;
    const kmSynDisplay = thesEntry && thesEntry.kmSyn
      ? (Array.isArray(thesEntry.kmSyn) ? thesEntry.kmSyn.join(' · ') : String(thesEntry.kmSyn))
      : '';
    const thesaurusSection = thesEntry
      ? h('section', { class: 'thesaurus-panel' },
          h('h3', { class: 'thesaurus-title' },
            h('span', { class: 'thesaurus-icon' }, '🔄'),
            h('span', null, 'ពាក្យន័យដូច & ន័យផ្ទុយ · Synonyms & Antonyms'),
          ),
          kmSynDisplay
            ? h('div', { class: 'km-syn-box' },
                h('span', { class: 'syn-label' }, 'ន័យស្រដៀងជាភាសាខ្មែរ: '),
                h('span', { class: 'km-syn-text', lang: 'km' }, kmSynDisplay),
              )
            : null,
          thesEntry.syn && thesEntry.syn.length
            ? h('div', { class: 'en-syn-box' },
                h('span', { class: 'syn-label' }, 'Synonyms (ពាក្យអង់គ្លេសន័យដូច): '),
                h('div', { class: 'thes-chips' },
                  ...thesEntry.syn.map((synWord) =>
                    h('button', {
                      type: 'button',
                      class: 'synonym-chip',
                      title: `Search "${synWord}" · ស្វែងរក "${synWord}"`,
                      on: { click: () => openWord(synWord, true) },
                    }, synWord)
                  )
                ),
              )
            : null,
          thesEntry.ant && thesEntry.ant.length
            ? h('div', { class: 'en-ant-box' },
                h('span', { class: 'ant-label' }, 'Antonyms (ពាក្យន័យផ្ទុយ): '),
                h('div', { class: 'thes-chips' },
                  ...thesEntry.ant.map((antWord) =>
                    h('button', {
                      type: 'button',
                      class: 'antonym-chip',
                      title: `Search "${antWord}" · ស្វែងរក "${antWord}"`,
                      on: { click: () => openWord(antWord, true) },
                    }, antWord)
                  )
                ),
              )
            : null,
        )
      : null;

    // Live In-Depth English Definition container
    const enDefSection = h('section', { class: 'en-def-section' });

    els.detail.replaceChildren(
      h('header', { class: 'entry-head' },
        h('h2', { lang: 'en' }, entry.word),
        h('div', { class: 'entry-actions' }, speakButton, favButton),
      ),
      h('h3', { class: 'section-heading' },
        h('span', null, '🇰🇭 ការបកប្រែជាភាសាខ្មែរ · Khmer Meanings & Examples')
      ),
      ...groups.map(({ pos, senses }) =>
        h('section', { class: 'pos-group' },
          h('h3', { class: 'pos-title' },
            h('span', { class: 'pos-badge' }, POS_LABELS[pos].en),
            h('span', { class: 'pos-km', lang: 'km' }, POS_LABELS[pos].km),
          ),
          h('ol', { class: 'senses' },
            ...senses.map((sense) =>
              h('li', null,
                h('p', { class: 'sense-km', lang: 'km' }, sense.km),
                sense.gloss ? h('p', { class: 'sense-gloss' }, sense.gloss) : null,
                sense.example
                  ? h('div', { class: 'example' },
                      h('div', { class: 'example-header' },
                        h('span', { class: 'example-label' }, 'Example · ឧទាហរណ៍'),
                        speech.supported
                          ? h('button', {
                              type: 'button',
                              class: 'mini-speak-btn',
                              title: 'Pronounce example (US Female) · ស្តាប់ប្រយោគ (សំឡេងស្រី)',
                              'aria-label': 'Pronounce example sentence',
                              on: { click: () => speech.speak(sense.example.en) },
                            }, '🔈')
                          : null,
                      ),
                      h('p', { class: 'ex-en', lang: 'en' }, emphasise(sense.example.en, entry.word)),
                      sense.example.km ? h('p', { class: 'ex-km', lang: 'km' }, sense.example.km) : null,
                    )
                  : null,
              ),
            ),
          ),
        ),
      ),
      verbFormsSection,
      thesaurusSection,
      enDefSection,
    );

    // Fetch live deep English definitions & explanations
    const currentWord = entry.word;
    if (online && !online.isKhmer(currentWord)) {
      enDefSection.replaceChildren(
        h('div', { class: 'en-def-loading' },
          h('span', null, '⏳'),
          h('span', null, 'កំពុងស្វែងរកការពន្យល់ជាភាសាអង់គ្លេសលម្អិត... / Loading English definitions...')
        )
      );

      online.fetchEnglishDefinition(currentWord).then((res) => {
        if (state.selected !== currentWord) return;

        if (!res || res.notFound) {
          enDefSection.replaceChildren(
            h('h3', { class: 'section-heading' },
              h('span', null, '🇬🇧 ការពន្យល់ជាភាសាអង់គ្លេស · English Explanation')
            ),
            h('div', { class: 'en-def-card' },
              h('p', { style: 'margin: 0; color: var(--muted); line-height: 1.6;' },
                'មិនមានទិន្នន័យស្វ័យប្រវត្តិនេះទេ។ លោកអ្នកអាចចុចមើលការពន្យល់ក្បោះក្បាយក្នុង ',
                h('a', { href: urls.cambridge.url, target: '_blank', rel: 'noopener noreferrer', style: 'color: var(--brand); font-weight: 600;' }, 'Cambridge Dictionary'),
                ' ឬ ',
                h('a', { href: urls.oxford.url, target: '_blank', rel: 'noopener noreferrer', style: 'color: var(--brand); font-weight: 600;' }, 'Oxford Learner’s'),
                ' បាន។'
              )
            )
          );
        } else if (res.offline) {
          enDefSection.replaceChildren(
            h('h3', { class: 'section-heading' },
              h('span', null, '🇬🇧 ការពន្យល់ជាភាសាអង់គ្លេស · English Explanation')
            ),
            h('div', { class: 'en-def-card' },
              h('p', { style: 'margin: 0; color: var(--muted); font-size: .9rem;' },
                '⚡ កំពុងប្រើប្រាស់ Offline (ទិន្នន័យក្នុងម៉ាស៊ីន)។ នៅពេលភ្ជាប់អ៊ីនធឺណិត ប្រព័ន្ធនឹងបង្ហាញការពន្យល់ជាភាសាអង់គ្លេសកម្រិតស៊ីជម្រៅ សំនៀង IPA និងពាក្យដូចគ្នា (Synonyms) ដោយស្វ័យប្រវត្តិ។'
              )
            )
          );
        } else {
          const audioBtn = res.audioUrl
            ? h('button', {
                type: 'button',
                class: 'audio-btn',
                title: 'Play Native Pronunciation Audio',
                on: {
                  click: () => {
                    const audio = new Audio(res.audioUrl);
                    audio.play().catch(() => speech.speak(res.word));
                  },
                },
              }, '🔊 Native Audio')
            : null;

          const headerChildren = [
            res.phonetic ? h('span', { class: 'ipa-badge' }, res.phonetic) : null,
            audioBtn,
          ].filter(Boolean);

          const meaningBlocks = res.meanings.map((m) =>
            h('div', { class: 'en-pos-block' },
              h('span', { class: 'en-pos-label' }, m.partOfSpeech),
              h('ol', { class: 'en-senses-list' },
                ...m.definitions.map((d) =>
                  h('li', { class: 'en-sense-item' },
                    h('span', { class: 'en-def-text' }, d.definition),
                    d.example ? h('span', { class: 'en-def-example' }, `“${d.example}”`) : null,
                  )
                )
              ),
              m.synonyms && m.synonyms.length
                ? h('div', { class: 'synonyms-container' },
                    h('span', { class: 'synonyms-label' }, 'Synonyms (ពាក្យដូច):'),
                    ...m.synonyms.map((syn) =>
                      h('button', {
                        type: 'button',
                        class: 'synonym-chip',
                        title: `Search "${syn}"`,
                        on: { click: () => openWord(syn, true) },
                      }, syn)
                    )
                  )
                : null,
              m.antonyms && m.antonyms.length
                ? h('div', { class: 'antonyms-container' },
                    h('span', { class: 'antonyms-label' }, 'Antonyms (ពាក្យផ្ទុយ):'),
                    ...m.antonyms.map((ant) =>
                      h('button', {
                        type: 'button',
                        class: 'antonym-chip',
                        title: `Search "${ant}"`,
                        on: { click: () => openWord(ant, true) },
                      }, ant)
                    )
                  )
                : null
            )
          );

          enDefSection.replaceChildren(
            h('h3', { class: 'section-heading' },
              h('span', null, '🇬🇧 ការពន្យល់ជាភាសាអង់គ្លេស · English Definitions & Explanations')
            ),
            h('div', { class: 'en-def-card' },
              headerChildren.length ? h('div', { class: 'en-def-header' }, ...headerChildren) : null,
              ...meaningBlocks
            )
          );
        }
      });
    }
  }

  function renderWelcome() {
    els.detail.replaceChildren(
      h('div', { class: 'empty' },
        h('p', { class: 'big', 'aria-hidden': 'true' }, '📖'),
        h('h2', null, 'Look up a word'),
        h('p', { lang: 'km' }, 'វាយពាក្យអង់គ្លេស ឬខ្មែរ ដើម្បីមើលការបកប្រែ ថ្នាក់ពាក្យ និងឧទាហរណ៍។'),
        h('p', null, 'Type an English or Khmer word to see its translation, part of speech and examples.'),
      ),
    );
  }

  function renderNotFound(suggestions) {
    const query = state.query.trim();
    if (!query) return;

    if (!online || !online.fetchLiveTranslation) {
      renderOfflineNotFound(query, suggestions);
      return;
    }

    // Show live loading state immediately in detail panel
    els.detail.replaceChildren(
      h('header', { class: 'entry-head' },
        h('h2', { lang: online.isKhmer(query) ? 'km' : 'en' }, query),
      ),
      h('div', { class: 'live-trans-loading' },
        h('div', { class: 'live-spinner' }),
        h('div', { class: 'live-loading-info' },
          h('strong', null, 'កំពុងទាញយកការបកប្រែ & និយមន័យពី Online ដោយស្វ័យប្រវត្តិ...'),
          h('p', null, 'ពាក្យនេះមិនទាន់មានក្នុងទិន្នន័យ Backup (Offline) ទេ។ កម្មវិធីកំពុងភ្ជាប់ Google Translate & វចនានុក្រមអនឡាញដើម្បីបកប្រែជូនភ្លាមៗ...'),
        ),
      ),
    );

    online.fetchLiveTranslation(query).then((res) => {
      if (state.query.trim() !== query) return;

      if (!res || res.notFound || (!res.translation && (!res.meanings || !res.meanings.length))) {
        renderOfflineNotFound(query, suggestions);
        return;
      }

      renderLiveEntry(res, suggestions);
    }).catch((err) => {
      console.warn('[LiveTranslation] Error:', err);
      if (state.query.trim() === query) {
        renderOfflineNotFound(query, suggestions);
      }
    });
  }

  function renderLiveEntry(res, suggestions) {
    const speakButton = speech.supported
      ? h('button', {
          type: 'button',
          class: 'icon-btn',
          'aria-label': `Pronounce “${res.word}”`,
          title: 'Pronounce · ស្តាប់សំឡេង',
          on: {
            click: () => {
              if (res.audioUrl) {
                new Audio(res.audioUrl).play().catch(() => speech.speak(res.word));
              } else {
                speech.speak(res.word);
              }
            },
          },
        }, '🔊')
      : null;

    const favButton = h('button', {
      type: 'button',
      class: 'icon-btn',
      'aria-pressed': String(store.isFavorite(res.word)),
      'aria-label': 'Favorite · ចូលចិត្ត',
      title: 'Favorite',
      on: {
        click: () => {
          const now = store.toggleFavorite(res.word);
          favButton.setAttribute('aria-pressed', String(now));
          favButton.textContent = now ? '★' : '☆';
          renderSaved();
        },
      },
    }, store.isFavorite(res.word) ? '★' : '☆');

    store.addHistory(res.word);
    renderSaved();

    const banner = h('div', { class: 'live-entry-banner' },
      h('span', { class: 'live-badge' }, '🌐 បកប្រែផ្ទាល់ពី Online (Auto Live-Lookup)'),
      res.phonetic ? h('span', { class: 'ipa-badge' }, res.phonetic) : null,
    );

    const translationSection = res.translation
      ? h('section', { class: 'live-khmer-section' },
          h('h3', { class: 'section-heading' },
            h('span', null, res.isKhmer ? '🇬🇧 ការបកប្រែជាភាសាអង់គ្លេស · English Translation' : '🇰🇭 ការបកប្រែជាភាសាខ្មែរ · Khmer Meaning')
          ),
          h('div', { class: 'live-main-translation' },
            h('p', { class: 'live-trans-text', lang: res.isKhmer ? 'en' : 'km' }, res.translation),
            res.alternatives && res.alternatives.length
              ? h('div', { class: 'live-alts-box' },
                  h('span', { class: 'syn-label' }, 'ន័យស្រដៀងផ្សេងទៀត: '),
                  h('span', { class: 'km-syn-text' }, res.alternatives.join(', ')),
                )
              : null,
          )
        )
      : null;

    const enMeaningsSection = res.meanings && res.meanings.length
      ? h('section', { class: 'en-def-section' },
          h('h3', { class: 'section-heading' },
            h('span', null, '🇬🇧 និយមន័យជាភាសាអង់គ្លេស · English Definitions & Examples')
          ),
          h('div', { class: 'en-def-card' },
            ...res.meanings.map((m) =>
              h('div', { class: 'en-pos-block' },
                h('span', { class: 'en-pos-label' }, m.partOfSpeech),
                h('ol', { class: 'en-senses-list' },
                  ...m.definitions.map((d) =>
                    h('li', { class: 'en-sense-item' },
                      h('span', { class: 'en-def-text' }, d.definition),
                      d.example ? h('span', { class: 'en-def-example' }, `“${d.example}”`) : null,
                    )
                  )
                ),
                m.synonyms && m.synonyms.length
                  ? h('div', { class: 'synonyms-container' },
                      h('span', { class: 'synonyms-label' }, 'Synonyms (ពាក្យដូច):'),
                      ...m.synonyms.map((syn) =>
                        h('button', {
                          type: 'button',
                          class: 'synonym-chip',
                          title: `Search "${syn}"`,
                          on: { click: () => openWord(syn, true) },
                        }, syn)
                      )
                    )
                  : null,
                m.antonyms && m.antonyms.length
                  ? h('div', { class: 'antonyms-container' },
                      h('span', { class: 'antonyms-label' }, 'Antonyms (ពាក្យផ្ទុយ):'),
                      ...m.antonyms.map((ant) =>
                        h('button', {
                          type: 'button',
                          class: 'antonym-chip',
                          title: `Search "${ant}"`,
                          on: { click: () => openWord(ant, true) },
                        }, ant)
                      )
                    )
                  : null,
              )
            )
          )
        )
      : null;

    els.detail.replaceChildren(
      h('header', { class: 'entry-head' },
        h('h2', { lang: res.isKhmer ? 'km' : 'en' }, res.word),
        h('div', { class: 'entry-actions' }, speakButton, favButton),
      ),
      banner,
      translationSection,
      enMeaningsSection,
    );
  }

  function renderOfflineNotFound(query, suggestions) {
    els.detail.replaceChildren(
      h('div', { class: 'empty' },
        h('p', { class: 'big', 'aria-hidden': 'true' }, '🔍'),
        h('h2', null, `No results for “${query}”`),
        h('p', { lang: 'km' }, 'រកមិនឃើញពាក្យនេះក្នុងទិន្នន័យ Backup (Offline) ទេ។'),
        h('p', { style: 'color: var(--muted); font-size: .9rem; line-height: 1.6;' },
          '⚡ ប្រសិនបើលោកអ្នកកំពុងប្រើ Offline សូមភ្ជាប់អ៊ីនធឺណិតដើម្បីឱ្យប្រព័ន្ធទាញយកការបកប្រែអូតូពី Google Translate និងវចនានុក្រមអនឡាញ។'
        ),
        suggestions && suggestions.length
          ? h('div', null,
              h('p', null, 'Did you mean:'),
              h('div', { class: 'suggestions' },
                ...suggestions.map((word) =>
                  h('button', { type: 'button', class: 'btn', on: { click: () => openWord(word) } }, word),
                ),
              ),
            )
          : null,
      ),
    );
  }

  /* ───────── favorites & history ───────── */
  function renderSaved() {
    // Saved words may live in a shard that is not loaded yet; openWord() loads it on click.
    const chips = (words) =>
      words.map((word) =>
        h('li', null, h('button', { type: 'button', lang: 'en', on: { click: () => openWord(word, true) } }, word)),
      );
    els.favorites.replaceChildren(...chips(store.favorites()));
    els.history.replaceChildren(...chips(store.history()));
  }

  /**
   * Puts `word` in the search box and shows it.
   * @returns {Promise<boolean>} false if the word does not exist
   */
  async function openWord(word, scroll = false) {
    await loader.ensureFor(word);
    state.query = word;
    els.input.value = word;
    if (els.clearSearch) els.clearSearch.hidden = !word;
    state.pos = 'all';
    for (const chip of els.filters.children) chip.setAttribute('aria-pressed', String(chip.dataset.pos === 'all'));
    if (!findEntry(word)) {
      await runSearch('top');
      if (scroll && narrow.matches) els.detail.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      return false;
    }
    await runSearch('none');
    selectWord(word, { record: true, scroll: scroll && narrow.matches });
    return true;
  }

  // Smart sentence translation helper
  const sentenceHelper = h('div', { class: 'sentence-helper', hidden: true });
  els.form.after(sentenceHelper);

  function updateSentenceHelper() {
    const q = state.query.trim();
    const words = q.split(/\s+/).filter(Boolean);
    if (words.length >= 3) {
      const gUrl = online ? online.buildUrls(q).googleTranslate.url : `https://translate.google.com/?sl=auto&tl=km&text=${encodeURIComponent(q)}&op=translate`;
      sentenceHelper.hidden = false;
      sentenceHelper.replaceChildren(
        h('span', null, '💡 មើលទៅដូចជាប្រយោគពេញលេញ? ចង់បកប្រែទាំងមូលមែនទេ?'),
        h('a', { href: gUrl, target: '_blank', rel: 'noopener noreferrer' },
          h('span', null, '🌐 បកប្រែតាម Google Translate')
        )
      );
    } else {
      sentenceHelper.hidden = true;
    }
  }

  /* ───────── clear search helper ───────── */
  function clearSearch() {
    state.query = '';
    els.input.value = '';
    state.selected = null;
    if (location.hash) {
      history.replaceState(null, '', location.pathname + location.search);
    }
    if (els.clearSearch) els.clearSearch.hidden = true;
    updateSentenceHelper();
    runSearch('none');
    renderWelcome();
    els.input.focus();
  }

  /* ───────── events ───────── */
  els.input.addEventListener('input', () => {
    state.query = els.input.value;
    if (els.clearSearch) {
      els.clearSearch.hidden = !els.input.value;
    }
    updateSentenceHelper();
    runSearch('top');
    if (!state.query.trim()) {
      state.selected = null;
      if (location.hash) {
        history.replaceState(null, '', location.pathname + location.search);
      }
      renderWelcome();
    }
  });

  els.input.addEventListener('search', () => {
    if (!els.input.value) {
      clearSearch();
    }
  });

  if (els.clearSearch) {
    els.clearSearch.addEventListener('click', () => {
      clearSearch();
    });
  }

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const top = state.results[0];
    if (top && state.query.trim()) selectWord(top.entry.word, { record: true, scroll: narrow.matches });
  });

  els.random.addEventListener('click', () => openWord(randomEntry(state.selected).word, true));

  els.clearHistory.addEventListener('click', () => {
    store.clearHistory();
    renderSaved();
    clearSearch();
  });

  // Keyboard: "/" focuses search, ↓ enters the list, arrows move inside it.
  document.addEventListener('keydown', (event) => {
    const typing = /^(input|textarea|select)$/i.test(event.target.tagName) || event.target.isContentEditable;
    if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      els.input.focus();
      els.input.select();
    }
  });

  els.input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      const first = els.results.querySelector('.result-btn');
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  els.results.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const buttons = [...els.results.querySelectorAll('.result-btn')];
    const i = buttons.indexOf(document.activeElement);
    if (i < 0) return;
    event.preventDefault();
    if (event.key === 'ArrowDown') buttons[Math.min(i + 1, buttons.length - 1)].focus();
    else if (i === 0) els.input.focus();
    else buttons[i - 1].focus();
  });

  window.addEventListener('hashchange', () => {
    const word = decodeURIComponent(location.hash.slice(1));
    if (word && word !== state.selected) openWord(word);
  });

  /* ───────── boot ───────── */
  const statsText = () => `${loader.totalWords().toLocaleString()} words · ពាក្យ`;
  els.stats.textContent = statsText();
  const credit = loader.attribution();
  const attrEl = $('#attribution');
  if (credit && attrEl) attrEl.textContent = credit;
  renderFilters();
  renderSaved();

  // Reset search box to clean state on reload, refresh, or reopen
  els.input.value = '';
  state.query = '';
  state.selected = null;
  if (location.hash) {
    history.replaceState(null, '', location.pathname + location.search);
  }
  if (els.clearSearch) els.clearSearch.hidden = true;
  renderWelcome();
  runSearch('none');
})();
