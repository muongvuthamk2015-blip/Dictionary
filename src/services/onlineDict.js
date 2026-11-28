/**
 * Online Dictionary & Google Translate Integration Service
 * Provides direct deep links to top trusted dictionaries (Cambridge, Oxford, Merriam-Webster, Wiktionary)
 * and Google Translate (English ↔ Khmer), plus live in-depth English definitions from Free Dictionary API.
 */
(function () {
  'use strict';

  window.KD = window.KD || {};
  window.KD.online = window.KD.online || {};

  const defCache = new Map();

  function isKhmer(text) {
    return /[\u1780-\u17FF]/.test(text);
  }

  function getCleanWord(text) {
    return text.trim().replace(/^[^a-zA-Z0-9\u1780-\u17FF]+|[^a-zA-Z0-9\u1780-\u17FF]+$/g, '');
  }

  /**
   * Generates reputable external dictionary & translation links for any word or sentence.
   */
  function buildUrls(query) {
    const raw = query.trim();
    const clean = getCleanWord(raw);
    const encoded = encodeURIComponent(clean || raw);
    const khmer = isKhmer(raw);

    // Google Translate: Automatically detects direction
    const gTranslateUrl = khmer
      ? `https://translate.google.com/?sl=km&tl=en&text=${encodeURIComponent(raw)}&op=translate`
      : `https://translate.google.com/?sl=en&tl=km&text=${encodeURIComponent(raw)}&op=translate`;

    // Only English headwords have direct entries in English monolingual dictionaries
    const lower = clean.toLowerCase();

    return {
      isKhmer: khmer,
      googleTranslate: {
        name: 'Google Translate',
        kmName: 'Google បកប្រែ',
        url: gTranslateUrl,
        icon: '🌐',
        color: '#1a73e8',
        tagline: khmer ? 'បកប្រែ ខ្មែរ → អង់គ្លេស' : 'បកប្រែ អង់គ្លេស → ខ្មែរ',
      },
      cambridge: {
        name: 'Cambridge Dictionary',
        kmName: 'វចនានុក្រម ខេមប្រីជ',
        url: `https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(lower)}`,
        icon: '📘',
        color: '#c0082c',
        tagline: 'និយមន័យអង់គ្លេសកម្រិតអន្តរជាតិ',
      },
      oxford: {
        name: 'Oxford Learner’s',
        kmName: 'វចនានុក្រម អកហ្វត',
        url: `https://www.oxfordlearnersdictionaries.com/definition/english/${encodeURIComponent(lower)}`,
        icon: '🎓',
        color: '#002147',
        tagline: 'ពន្យល់ក្បោះក្បាយសម្រាប់អ្នករៀន',
      },
      merriam: {
        name: 'Merriam-Webster',
        kmName: 'មេរៀម វ៉ិបស្ទ័រ',
        url: `https://www.merriam-webster.com/dictionary/${encodeURIComponent(lower)}`,
        icon: '📚',
        color: '#2a4b7c',
        tagline: 'វចនានុក្រមអាមេរិកស្តង់ដារ',
      },
      wiktionary: {
        name: 'Wiktionary',
        kmName: 'វិគីវចនានុក្រម',
        url: khmer
          ? `https://km.wiktionary.org/wiki/${encodeURIComponent(raw)}`
          : `https://en.wiktionary.org/wiki/${encodeURIComponent(lower)}`,
        icon: '📖',
        color: '#006699',
        tagline: 'ប្រភពវាក្យសព្ទសេរីទូទាំងពិភពលោក',
      },
      youglish: {
        name: 'YouGlish',
        kmName: 'YouGlish (ស្តាប់វីដេអូពិត)',
        url: `https://youglish.com/pronounce/${encodeURIComponent(lower)}/english`,
        icon: '▶️',
        color: '#ff0000',
        tagline: 'ស្តាប់ជនជាតិដើមនិយាយក្នុង YouTube',
      },
      thesaurus: {
        name: 'Thesaurus.com',
        kmName: 'Thesaurus (ពាក្យន័យដូច)',
        url: `https://www.thesaurus.com/browse/${encodeURIComponent(lower)}`,
        icon: '🔄',
        color: '#d97706',
        tagline: 'ស្វែងរកពាក្យន័យដូច & ន័យផ្ទុយរាប់ម៉ឺនពាក្យ',
      },
    };
  }

  /**
   * Fetches rich English monolingual definition from free API when online.
   * Returns parsed definition object or null.
   */
  async function fetchEnglishDefinition(word) {
    const clean = getCleanWord(word).toLowerCase();
    if (!clean || isKhmer(clean) || clean.includes(' ')) {
      return null;
    }

    if (defCache.has(clean)) {
      return defCache.get(clean);
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const resp = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!resp.ok) {
        const notFoundResult = { notFound: true, word: clean };
        defCache.set(clean, notFoundResult);
        return notFoundResult;
      }

      const json = await resp.json();
      if (!Array.isArray(json) || !json.length) {
        return null;
      }

      const first = json[0];
      const audioObj = (first.phonetics || []).find((p) => p.audio && p.audio.trim().length > 0);

      const result = {
        word: first.word || clean,
        phonetic: first.phonetic || (first.phonetics && first.phonetics[0] && first.phonetics[0].text) || '',
        audioUrl: audioObj ? audioObj.audio : '',
        meanings: (first.meanings || []).map((m) => {
          const defSyns = (m.definitions || []).flatMap((d) => d.synonyms || []);
          const allSyns = Array.from(new Set([...(m.synonyms || []), ...defSyns])).filter(Boolean);
          const defAnts = (m.definitions || []).flatMap((d) => d.antonyms || []);
          const allAnts = Array.from(new Set([...(m.antonyms || []), ...defAnts])).filter(Boolean);

          return {
            partOfSpeech: m.partOfSpeech || '',
            definitions: (m.definitions || []).slice(0, 4).map((d) => ({
              definition: d.definition || '',
              example: d.example || '',
              synonyms: (d.synonyms || []).slice(0, 6),
              antonyms: (d.antonyms || []).slice(0, 6),
            })),
            synonyms: allSyns.slice(0, 10),
            antonyms: allAnts.slice(0, 8),
          };
        }),
        sourceUrls: first.sourceUrls || [],
      };

      defCache.set(clean, result);
      return result;
    } catch (err) {
      console.warn('[OnlineDict] Live English explanation lookup skipped:', err.message);
      return { offline: true, word: clean };
    }
  }

  window.KD.online = {
    buildUrls,
    fetchEnglishDefinition,
    isKhmer,
  };
})();
