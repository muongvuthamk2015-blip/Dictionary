/**
 * Persistent favourites + search history (localStorage, fails gracefully
 * when storage is unavailable, e.g. private mode).
 */
(function () {
  'use strict';

  const FAV_KEY = 'kd:favorites';
  const HIST_KEY = 'kd:history';
  const HISTORY_LIMIT = 12;

  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(value) ? value.filter((v) => typeof v === 'string') : [];
    } catch {
      return [];
    }
  }

  function write(key, list) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {
      /* storage unavailable – keep working in memory only */
    }
  }

  const memory = { favorites: read(FAV_KEY), history: read(HIST_KEY) };

  window.KD.storage = {
    favorites: () => [...memory.favorites],
    history: () => [...memory.history],
    isFavorite: (word) => memory.favorites.includes(word),

    /** @returns {boolean} the new favourite state */
    toggleFavorite(word) {
      const i = memory.favorites.indexOf(word);
      if (i >= 0) memory.favorites.splice(i, 1);
      else memory.favorites.unshift(word);
      write(FAV_KEY, memory.favorites);
      return i < 0;
    },

    addHistory(word) {
      memory.history = [word, ...memory.history.filter((w) => w !== word)].slice(0, HISTORY_LIMIT);
      write(HIST_KEY, memory.history);
    },

    clearHistory() {
      memory.history = [];
      write(HIST_KEY, memory.history);
    },
  };
})();
