/** UI controller for the English → Khmer dictionary. */
(function () {
  'use strict';

  const { POS_ORDER, POS_LABELS } = window.KD.data;
  const { search, findEntry, randomEntry } = window.KD.search;
  const store = window.KD.storage;
  const speech = window.KD.speech;
  const loader = window.KD.loader;

  /** How many results are rendered at once (the full list can have 10,000+ words). */
  const PAGE_SIZE = 100;

  const $ = (selector) => document.querySelector(selector);
  const els = {
    form: $('#search-form'),
    input: $('#q'),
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

    const groups = POS_ORDER
      .map((pos) => ({ pos, senses: entry.senses.filter((s) => s.pos === pos) }))
      .filter((g) => g.senses.length);

    els.detail.replaceChildren(
      h('header', { class: 'entry-head' },
        h('h2', { lang: 'en' }, entry.word),
        h('div', { class: 'entry-actions' }, speakButton, favButton),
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
    );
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
    els.detail.replaceChildren(
      h('div', { class: 'empty' },
        h('p', { class: 'big', 'aria-hidden': 'true' }, '🔍'),
        h('h2', null, `No results for “${state.query.trim()}”`),
        h('p', { lang: 'km' }, 'រកមិនឃើញពាក្យនេះទេ។'),
        suggestions.length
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
    if (!findEntry(word)) return false;
    state.query = word;
    els.input.value = word;
    state.pos = 'all';
    for (const chip of els.filters.children) chip.setAttribute('aria-pressed', String(chip.dataset.pos === 'all'));
    await runSearch('none');
    selectWord(word, { record: true, scroll: scroll && narrow.matches });
    return true;
  }

  /* ───────── events ───────── */
  els.input.addEventListener('input', () => {
    state.query = els.input.value;
    runSearch('top');
    if (!state.query.trim() && !state.selected) renderWelcome();
  });

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const top = state.results[0];
    if (top && state.query.trim()) selectWord(top.entry.word, { record: true, scroll: narrow.matches });
  });

  els.random.addEventListener('click', () => openWord(randomEntry(state.selected).word, true));

  els.clearHistory.addEventListener('click', () => {
    store.clearHistory();
    renderSaved();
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
  if (credit) $('#attribution').textContent = credit;
  renderFilters();
  renderSaved();
  renderWelcome();
  runSearch('none');
  const initial = location.hash ? decodeURIComponent(location.hash.slice(1)) : '';
  if (initial) openWord(initial);
})();
