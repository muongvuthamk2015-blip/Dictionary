/**
 * Lazy loader for imported dictionary shards (src/data/shards/<key>.js).
 * English queries only need the shard of their first letter; Khmer queries
 * need every shard because they search the translations.
 */
(function () {
  'use strict';

  const { shardManifest: manifest, shardRows, toEntry } = window.KD.data;
  const { addEntries, lemmaCandidates, normalize, isKhmer } = window.KD.search;

  /** key → Promise<void> (resolved when loaded, or failed) */
  const loading = new Map();
  const done = new Set();

  const keyOf = (word) => {
    const c = word.charAt(0).toLowerCase();
    return c >= 'a' && c <= 'z' ? c : '_';
  };

  function keysFor(query) {
    const q = normalize(query || '');
    if (!q || !manifest.keys.length) return [];
    if (isKhmer(q)) return [...manifest.keys];
    const wanted = new Set([keyOf(q), ...lemmaCandidates(q).map(keyOf)]);
    return manifest.keys.filter((k) => wanted.has(k));
  }

  function loadShard(key) {
    if (loading.has(key)) return loading.get(key);
    const promise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = `src/data/shards/${encodeURIComponent(key)}.js?v=2.5.0`;
      script.async = true;
      script.onload = () => {
        const rows = shardRows[key] || [];
        delete shardRows[key]; // free the raw rows once indexed
        addEntries(rows.map(toEntry));
        done.add(key);
        script.remove();
        resolve();
      };
      script.onerror = () => {
        loading.delete(key); // allow a retry on the next search
        script.remove();
        resolve();
      };
      document.head.append(script);
    });
    loading.set(key, promise);
    return promise;
  }

  window.KD.loader = {
    /** True if answering `query` requires data that is not loaded yet. */
    needsLoad: (query) => keysFor(query).some((k) => !done.has(k)),

    /**
     * Loads everything needed for `query`.
     * @param {(loaded: number, total: number) => void} [onProgress]
     */
    async ensureFor(query, onProgress) {
      const keys = keysFor(query).filter((k) => !done.has(k));
      let finished = 0;
      onProgress?.(0, keys.length);
      for (const key of keys) {
        await loadShard(key);
        onProgress?.(++finished, keys.length);
      }
    },

    /** Words available in total (core + imported shards). */
    totalWords: () => window.KD.data.ENTRIES.length + (manifest.total || 0),
    attribution: () => manifest.attribution || '',
  };
})();
