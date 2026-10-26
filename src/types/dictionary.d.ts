/** Shared data shapes for the English → Khmer dictionary. */

export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'preposition'
  | 'conjunction'
  | 'interjection'
  | 'numeral'
  | 'other';

export interface Example {
  /** English example sentence. */
  en: string;
  /** Khmer translation of the example sentence (may be empty for imported words). */
  km: string;
}

export interface Sense {
  pos: PartOfSpeech;
  /** Khmer translation(s); several synonyms are separated with ";". */
  km: string;
  /** Optional short English hint that distinguishes between senses. */
  gloss: string;
  /** `null` when the source has no example sentence. */
  example: Example | null;
}

export interface Entry {
  word: string;
  senses: Sense[];
}

export interface SearchResult {
  entry: Entry;
  /** Higher is a better match. */
  score: number;
  /** Where the query matched. */
  matchedOn: 'word' | 'khmer';
}

export interface SearchResponse {
  results: SearchResult[];
  /** Set when the query was an inflected form (e.g. "went" → "go"). */
  lemma?: { from: string; to: string };
  /** "Did you mean" suggestions when nothing matched. */
  suggestions: string[];
}
