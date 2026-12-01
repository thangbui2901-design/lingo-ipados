import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import type { EditorialWordRecord } from '@/data/editorialStarterData';

export interface DictionaryDefinitionItem {
  definition: string;
  example?: string;
  synonyms: string[];
  antonyms: string[];
}

export interface DictionaryMeaningGroup {
  partOfSpeech: string;
  definitions: DictionaryDefinitionItem[];
  synonyms: string[];
  antonyms: string[];
}

export interface DictionaryEntry {
  word: string;
  phonetic: string;
  vietnameseMeaning: string;
  meanings: DictionaryMeaningGroup[];
  synonyms: string[];
  antonyms: string[];
  source: 'library' | 'cache' | 'online';
  savedWordId?: number;
  categoryName?: string;
  lookedUpAt: string;
}

export interface DictionaryLookupResult {
  ok: boolean;
  entry?: DictionaryEntry;
  /** If the user typed Vietnamese, offer an English translation to look up */
  suggestedEnglish?: string;
  errorKind?: 'not_found' | 'offline' | 'empty';
}

const CACHE_KEY = 'lingo_dict_cache_v1';
const CACHE_FILE_NAME = 'lingo_dict_cache_v1.json';
const MAX_CACHED_ENTRIES = 80;

let memoryCache: DictionaryEntry[] | null = null;
const autocompleteCache = new Map<string, string[]>();

function dedupeStrings(items: string[], limit: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= limit) break;
  }
  return out;
}

function hasVietnameseDiacritics(input: string): boolean {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
    input
  );
}

async function readCacheFromDisk(): Promise<DictionaryEntry[]> {
  if (memoryCache !== null) return memoryCache;

  try {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.localStorage) {
        memoryCache = [];
        return memoryCache;
      }
      const raw = window.localStorage.getItem(CACHE_KEY);
      if (!raw) {
        memoryCache = [];
        return memoryCache;
      }
      const parsed = JSON.parse(raw);
      memoryCache = Array.isArray(parsed) ? (parsed as DictionaryEntry[]) : [];
      return memoryCache;
    }

    const file = new File(Paths.document, CACHE_FILE_NAME);
    if (!file.exists) {
      memoryCache = [];
      return memoryCache;
    }
    const raw = await file.text();
    const parsed = JSON.parse(raw);
    memoryCache = Array.isArray(parsed) ? (parsed as DictionaryEntry[]) : [];
    return memoryCache;
  } catch {
    memoryCache = [];
    return memoryCache;
  }
}

async function writeCacheToDisk(entries: DictionaryEntry[]): Promise<void> {
  const trimmed = entries.slice(0, MAX_CACHED_ENTRIES);
  memoryCache = trimmed;
  try {
    const serialized = JSON.stringify(trimmed);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(CACHE_KEY, serialized);
      }
      return;
    }
    const file = new File(Paths.document, CACHE_FILE_NAME);
    if (!file.exists) {
      file.create({ intermediates: true, overwrite: true });
    }
    file.write(serialized);
  } catch {
    // Non-fatal: keep in-memory cache working even if storage write fails
  }
}

export async function getRecentDictionaryHistory(): Promise<DictionaryEntry[]> {
  const list = await readCacheFromDisk();
  return [...list];
}

export async function clearDictionaryHistory(): Promise<void> {
  await writeCacheToDisk([]);
}

async function recordInCache(entry: DictionaryEntry): Promise<void> {
  const list = await readCacheFromDisk();
  const key = entry.word.trim().toLowerCase();
  const filtered = list.filter((e) => e.word.trim().toLowerCase() !== key);
  const stored: DictionaryEntry = {
    ...entry,
    source: entry.source === 'library' ? 'library' : 'cache',
    lookedUpAt: new Date().toISOString(),
  };
  await writeCacheToDisk([stored, ...filtered]);
}

function buildEntryFromLocalWord(word: EditorialWordRecord): DictionaryEntry {
  return {
    word: word.word,
    phonetic: word.phonetic,
    vietnameseMeaning: word.meaning,
    meanings: [
      {
        partOfSpeech: word.partOfSpeech || 'noun',
        definitions: [
          {
            definition: word.definition || word.meaning,
            example: word.example || undefined,
            synonyms: word.synonyms,
            antonyms: word.antonyms,
          },
        ],
        synonyms: word.synonyms,
        antonyms: word.antonyms,
      },
    ],
    synonyms: word.synonyms,
    antonyms: word.antonyms,
    source: 'library',
    savedWordId: word.id,
    categoryName: word.categoryName,
    lookedUpAt: new Date().toISOString(),
  };
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

async function translateTextFree(
  text: string,
  from: 'en' | 'vi',
  to: 'vi' | 'en',
  signal?: AbortSignal
): Promise<string> {
  const cleaned = text.trim();
  if (!cleaned) return '';

  // Primary: public Google Translate gtx endpoint (no API key required)
  try {
    const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(cleaned)}`;
    const res = await fetchWithTimeout(gtxUrl, 4500, signal);
    if (res.ok) {
      const data: unknown = await res.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const joined = (data[0] as unknown[])
          .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
          .join('')
          .trim();
        if (joined) return joined;
      }
    }
  } catch {
    // Fall through to MyMemory fallback
  }

  // Fallback: MyMemory free translation API
  try {
    const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(cleaned)}&langpair=${from}|${to}`;
    const res = await fetchWithTimeout(mmUrl, 4500, signal);
    if (res.ok) {
      const data = (await res.json()) as {
        responseData?: { translatedText?: string };
      };
      const translated = data.responseData?.translatedText?.trim() ?? '';
      if (translated && translated.toLowerCase() !== cleaned.toLowerCase()) {
        return translated;
      }
    }
  } catch {
    // Ignore translation failures so English dictionary results still display
  }

  return '';
}

interface FreeDictPhonetic {
  text?: string;
}

interface FreeDictDefinition {
  definition?: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
}

interface FreeDictMeaning {
  partOfSpeech?: string;
  definitions?: FreeDictDefinition[];
  synonyms?: string[];
  antonyms?: string[];
}

interface FreeDictApiItem {
  word?: string;
  phonetic?: string;
  phonetics?: FreeDictPhonetic[];
  meanings?: FreeDictMeaning[];
}

function parseFreeDictionaryPayload(
  items: FreeDictApiItem[],
  fallbackWord: string,
  vietnameseMeaning: string
): DictionaryEntry | null {
  if (!Array.isArray(items) || items.length === 0) return null;

  const first = items[0];
  const word = (first.word ?? fallbackWord).trim();

  let phonetic = (first.phonetic ?? '').trim();
  if (!phonetic) {
    for (const item of items) {
      if (item.phonetic?.trim()) {
        phonetic = item.phonetic.trim();
        break;
      }
      const found = item.phonetics?.find((p) => Boolean(p.text?.trim()));
      if (found?.text) {
        phonetic = found.text.trim();
        break;
      }
    }
  }

  const meaningsMap = new Map<string, DictionaryMeaningGroup>();
  const allSynonyms: string[] = [];
  const allAntonyms: string[] = [];

  for (const item of items) {
    for (const m of item.meanings ?? []) {
      const pos = (m.partOfSpeech ?? 'other').trim().toLowerCase();
      const groupSyns = Array.isArray(m.synonyms) ? m.synonyms : [];
      const groupAnts = Array.isArray(m.antonyms) ? m.antonyms : [];
      allSynonyms.push(...groupSyns);
      allAntonyms.push(...groupAnts);

      const defs: DictionaryDefinitionItem[] = [];
      for (const d of m.definitions ?? []) {
        const defText = (d.definition ?? '').trim();
        if (!defText) continue;
        const dSyns = Array.isArray(d.synonyms) ? d.synonyms : [];
        const dAnts = Array.isArray(d.antonyms) ? d.antonyms : [];
        allSynonyms.push(...dSyns);
        allAntonyms.push(...dAnts);
        defs.push({
          definition: defText,
          example: d.example?.trim() || undefined,
          synonyms: dedupeStrings(dSyns, 6),
          antonyms: dedupeStrings(dAnts, 6),
        });
      }

      if (defs.length === 0) continue;

      const existing = meaningsMap.get(pos);
      if (existing) {
        existing.definitions = [...existing.definitions, ...defs].slice(0, 4);
        existing.synonyms = dedupeStrings(
          [...existing.synonyms, ...groupSyns],
          8
        );
        existing.antonyms = dedupeStrings(
          [...existing.antonyms, ...groupAnts],
          6
        );
      } else {
        meaningsMap.set(pos, {
          partOfSpeech: pos,
          definitions: defs.slice(0, 4),
          synonyms: dedupeStrings(groupSyns, 8),
          antonyms: dedupeStrings(groupAnts, 6),
        });
      }
    }
  }

  const meanings = Array.from(meaningsMap.values()).slice(0, 5);
  if (meanings.length === 0) return null;

  return {
    word,
    phonetic,
    vietnameseMeaning: vietnameseMeaning.trim(),
    meanings,
    synonyms: dedupeStrings(allSynonyms, 10),
    antonyms: dedupeStrings(allAntonyms, 8),
    source: 'online',
    lookedUpAt: new Date().toISOString(),
  };
}

/**
 * Hybrid Offline + Free Online English Dictionary lookup:
 * 1. Instant match in user's personal offline SQLite library.
 * 2. Instant match in persistent on-device dictionary cache.
 * 3. Free online lookup (Free Dictionary API + Vietnamese translation) and caches it offline.
 */
export async function lookupDictionaryWord(
  rawQuery: string,
  localWords: EditorialWordRecord[],
  options?: { forceOnline?: boolean; signal?: AbortSignal }
): Promise<DictionaryLookupResult> {
  const cleaned = rawQuery.trim();
  if (!cleaned) {
    return { ok: false, errorKind: 'empty' };
  }

  const lower = cleaned.toLowerCase();
  const localMatch = localWords.find((w) => w.word.trim().toLowerCase() === lower);

  // 1. Return instant match from user's library (unless they asked for expanded online details)
  if (localMatch && !options?.forceOnline) {
    const entry = buildEntryFromLocalWord(localMatch);
    await recordInCache(entry);
    return { ok: true, entry };
  }

  // 2. Check persistent offline cache
  if (!options?.forceOnline) {
    const cachedList = await readCacheFromDisk();
    const cachedHit = cachedList.find(
      (c) => c.word.trim().toLowerCase() === lower && c.meanings.length > 0
    );
    if (cachedHit) {
      const entry: DictionaryEntry = {
        ...cachedHit,
        source: localMatch ? 'library' : 'cache',
        savedWordId: localMatch?.id,
        categoryName: localMatch?.categoryName,
        vietnameseMeaning:
          cachedHit.vietnameseMeaning || localMatch?.meaning || '',
      };
      await recordInCache(entry);
      return { ok: true, entry };
    }
  }

  // 3. If user typed Vietnamese text, check local meaning matches first or translate VI -> EN
  if (hasVietnameseDiacritics(cleaned)) {
    const meaningMatch = localWords.find((w) =>
      w.meaning.toLowerCase().includes(lower)
    );
    if (meaningMatch && !options?.forceOnline) {
      const entry = buildEntryFromLocalWord(meaningMatch);
      await recordInCache(entry);
      return { ok: true, entry };
    }

    const translatedEn = await translateTextFree(
      cleaned,
      'vi',
      'en',
      options?.signal
    );
    if (translatedEn && translatedEn.toLowerCase() !== lower) {
      // Automatically look up the translated English word if it's a single/short term
      const enRes = await fetchOnlineEnglishEntry(
        translatedEn,
        cleaned,
        localMatch,
        options?.signal
      );
      if (enRes.ok && enRes.entry) {
        return enRes;
      }
      return {
        ok: false,
        suggestedEnglish: translatedEn,
        errorKind: 'not_found',
      };
    }
  }

  return fetchOnlineEnglishEntry(cleaned, '', localMatch, options?.signal);
}

async function fetchOnlineEnglishEntry(
  englishQuery: string,
  presetViMeaning: string,
  localMatch: EditorialWordRecord | undefined,
  signal?: AbortSignal
): Promise<DictionaryLookupResult> {
  const dictUrl = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(
    englishQuery.toLowerCase()
  )}`;

  try {
    const [dictResponse, translatedVi] = await Promise.all([
      fetchWithTimeout(dictUrl, 7000, signal),
      presetViMeaning
        ? Promise.resolve(presetViMeaning)
        : translateTextFree(englishQuery, 'en', 'vi', signal),
    ]);

    if (dictResponse.status === 404) {
      // For short English phrases not in Free Dictionary API, still provide quick translation if available
      if (
        translatedVi &&
        translatedVi.toLowerCase() !== englishQuery.toLowerCase()
      ) {
        const phraseEntry: DictionaryEntry = {
          word: englishQuery,
          phonetic: '',
          vietnameseMeaning: translatedVi,
          meanings: [
            {
              partOfSpeech: 'phrase',
              definitions: [
                {
                  definition: translatedVi,
                  synonyms: [],
                  antonyms: [],
                },
              ],
              synonyms: [],
              antonyms: [],
            },
          ],
          synonyms: [],
          antonyms: [],
          source: localMatch ? 'library' : 'online',
          savedWordId: localMatch?.id,
          categoryName: localMatch?.categoryName,
          lookedUpAt: new Date().toISOString(),
        };
        await recordInCache(phraseEntry);
        return { ok: true, entry: phraseEntry };
      }
      return { ok: false, errorKind: 'not_found' };
    }

    if (!dictResponse.ok) {
      return { ok: false, errorKind: 'offline' };
    }

    const payload = (await dictResponse.json()) as FreeDictApiItem[];
    const parsed = parseFreeDictionaryPayload(
      payload,
      englishQuery,
      translatedVi || localMatch?.meaning || ''
    );

    if (!parsed) {
      return { ok: false, errorKind: 'not_found' };
    }

    const finalEntry: DictionaryEntry = {
      ...parsed,
      savedWordId: localMatch?.id,
      categoryName: localMatch?.categoryName,
    };

    await recordInCache(finalEntry);
    return { ok: true, entry: finalEntry };
  } catch {
    if (localMatch) {
      return { ok: true, entry: buildEntryFromLocalWord(localMatch) };
    }
    return { ok: false, errorKind: 'offline' };
  }
}

export function normalizePartOfSpeechForSave(pos: string): string {
  const clean = pos.trim().toLowerCase();
  if (clean.includes('noun')) return 'noun';
  if (clean.includes('verb')) return 'verb';
  if (clean.includes('adj')) return 'adjective';
  if (clean.includes('adv')) return 'adverb';
  if (clean.includes('prep')) return 'preposition';
  if (clean.includes('conj')) return 'conjunction';
  if (clean.includes('pron')) return 'pronoun';
  if (clean.includes('interj')) return 'interjection';
  return clean || 'noun';
}

interface DatamuseSuggestItem {
  word?: string;
}

/**
 * Fetches live English prefix autocomplete suggestions (e.g. "be" -> "bee",
 * "benefit", "believe", ...) via free Datamuse Suggest API with an in-memory cache.
 */
export async function fetchWordAutocompleteSuggestions(
  rawPrefix: string,
  signal?: AbortSignal
): Promise<string[]> {
  const prefix = rawPrefix.trim().toLowerCase();
  if (!prefix || hasVietnameseDiacritics(prefix)) return [];

  const cached = autocompleteCache.get(prefix);
  if (cached) return cached;

  try {
    const url = `https://api.datamuse.com/sug?s=${encodeURIComponent(prefix)}&max=10`;
    const res = await fetchWithTimeout(url, 3000, signal);
    if (!res.ok) return [];
    const data = (await res.json()) as DatamuseSuggestItem[];
    if (!Array.isArray(data)) return [];

    const words = dedupeStrings(
      data
        .map((item) => item.word ?? '')
        .filter((w) => /^[a-zA-Z][a-zA-Z\s'-]*$/.test(w)),
      10
    );

    if (autocompleteCache.size > 120) {
      autocompleteCache.clear();
    }
    autocompleteCache.set(prefix, words);
    return words;
  } catch {
    return [];
  }
}
