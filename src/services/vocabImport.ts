import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { ProficiencyLevel } from '@/types';

export interface ParsedImportWord {
  rowNumber: number;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  definition: string;
  example: string;
  synonyms: string[];
  antonyms: string[];
  categoryName: string;
  level: ProficiencyLevel;
  notes: string;
  status: 'valid' | 'duplicate' | 'invalid';
  reason?: string;
}

export interface ImportPreviewSummary {
  rows: ParsedImportWord[];
  validCount: number;
  duplicateCount: number;
  invalidCount: number;
}

const VALID_LEVELS: ProficiencyLevel[] = [
  'Beginner',
  'Elementary',
  'Intermediate',
  'Upper Intermediate',
  'Advanced',
];

function normalizeLevel(raw: unknown): ProficiencyLevel {
  if (typeof raw === 'string') {
    const match = VALID_LEVELS.find(
      (lvl) => lvl.toLowerCase() === raw.trim().toLowerCase()
    );
    if (match) return match;
  }
  return 'Intermediate';
}

function splitList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((v): v is string => typeof v === 'string')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[;|,]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Parses RFC-4180 CSV text cleanly (handles quoted commas and escaped quotes).
 */
function parseCsvMatrix(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const input = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) rows.push(row);
  return rows;
}

function buildRowsFromObjects(
  rawObjects: Record<string, unknown>[],
  existingLowerSet: Set<string>
): ImportPreviewSummary {
  const seenInBatch = new Set<string>();
  const rows: ParsedImportWord[] = rawObjects.map((obj, idx) => {
    const getStr = (...keys: string[]): string => {
      for (const key of keys) {
        const val = obj[key];
        if (typeof val === 'string' && val.trim().length > 0) {
          return val.trim();
        }
      }
      return '';
    };

    const word = getStr('word', 'english', 'english_word', 'term');
    const meaning = getStr('meaning', 'vietnamese', 'vietnamese_meaning', 'translation');
    const phonetic = getStr('phonetic', 'ipa', 'pronunciation');
    const partOfSpeech = getStr('part_of_speech', 'partOfSpeech', 'pos', 'type') || 'noun';
    const definition = getStr('definition', 'english_definition') || meaning;
    const example = getStr('example', 'sentence', 'example_sentence');
    const categoryName = getStr('category', 'categoryName', 'topic') || 'Daily Life';
    const level = normalizeLevel(obj.level);
    const notes = getStr('notes', 'note');
    const synonyms = splitList(obj.synonyms);
    const antonyms = splitList(obj.antonyms);

    const lower = word.toLowerCase();
    let status: ParsedImportWord['status'] = 'valid';
    let reason: string | undefined;

    if (!word || !meaning) {
      status = 'invalid';
      reason = !word ? 'Missing English word' : 'Missing Vietnamese meaning';
    } else if (existingLowerSet.has(lower)) {
      status = 'duplicate';
      reason = 'Already exists in your library (will not overwrite)';
    } else if (seenInBatch.has(lower)) {
      status = 'duplicate';
      reason = 'Duplicate inside import file';
    } else {
      seenInBatch.add(lower);
    }

    return {
      rowNumber: idx + 1,
      word,
      phonetic: phonetic || (word ? `/${lower}/` : ''),
      partOfSpeech,
      meaning,
      definition,
      example,
      synonyms,
      antonyms,
      categoryName,
      level,
      notes,
      status,
      reason,
    };
  });

  return {
    rows,
    validCount: rows.filter((r) => r.status === 'valid').length,
    duplicateCount: rows.filter((r) => r.status === 'duplicate').length,
    invalidCount: rows.filter((r) => r.status === 'invalid').length,
  };
}

export function parseVocabularyImport(
  rawText: string,
  format: 'csv' | 'json',
  existingWords: string[]
): { ok: boolean; error?: string; summary?: ImportPreviewSummary } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please select a CSV/JSON file or paste content to preview.' };
  }

  const existingLowerSet = new Set(
    existingWords.map((w) => w.trim().toLowerCase())
  );

  if (format === 'json') {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : parsed &&
            typeof parsed === 'object' &&
            Array.isArray((parsed as { words?: unknown }).words)
          ? (parsed as { words: unknown[] }).words
          : null;

      if (!list) {
        return {
          ok: false,
          error: 'JSON must be an array of word objects or an object containing a "words" array.',
        };
      }

      const objects = list.filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === 'object'
      );
      return {
        ok: true,
        summary: buildRowsFromObjects(objects, existingLowerSet),
      };
    } catch {
      return { ok: false, error: 'Invalid JSON syntax. Please check commas and quotes.' };
    }
  }

  // CSV format
  const matrix = parseCsvMatrix(trimmed);
  if (matrix.length < 2) {
    return {
      ok: false,
      error: 'CSV requires a header row (e.g. word,phonetic,part_of_speech,meaning,example,category,level) and at least one data row.',
    };
  }

  const headers = matrix[0].map((h) =>
    h.toLowerCase().replace(/\s+/g, '_').trim()
  );
  const objects: Record<string, unknown>[] = matrix.slice(1).map((cols) => {
    const obj: Record<string, unknown> = {};
    headers.forEach((h, i) => {
      obj[h] = cols[i] ?? '';
    });
    return obj;
  });

  return {
    ok: true,
    summary: buildRowsFromObjects(objects, existingLowerSet),
  };
}

export async function pickTextImportFile(
  format: 'csv' | 'json'
): Promise<{ canceled: boolean; content?: string; fileName?: string; error?: string }> {
  try {
    const res = await DocumentPicker.getDocumentAsync({
      type:
        format === 'json'
          ? ['application/json', 'text/plain', '*/*']
          : ['text/csv', 'text/comma-separated-values', 'text/plain', '*/*'],
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (res.canceled || !res.assets || res.assets.length === 0) {
      return { canceled: true };
    }

    const asset = res.assets[0];
    let text = '';

    if (Platform.OS === 'web') {
      if (asset.file) {
        text = await asset.file.text();
      } else {
        const response = await fetch(asset.uri);
        text = await response.text();
      }
    } else {
      const file = new File(asset.uri);
      text = await file.text();
    }

    return {
      canceled: false,
      content: text,
      fileName: asset.name,
    };
  } catch (err: unknown) {
    return {
      canceled: false,
      error:
        err instanceof Error ? err.message : 'Unable to read the selected file.',
    };
  }
}

export const SAMPLE_IMPORT_CSV = `word,phonetic,part_of_speech,meaning,definition,example,synonyms,category,level
tranquil,/ˈtræŋkwɪl/,adjective,yên tĩnh; thanh bình,Free from disturbance; calm.,We enjoyed a tranquil evening overlooking the bay.,peaceful;calm,Daily Life,Intermediate
articulate,/ɑːrˈtɪkjələt/,adjective,diễn đạt lưu loát; rõ ràng,Able to express thoughts clearly and effectively.,She gave an articulate presentation on urban design.,eloquent;fluent,Business,Upper Intermediate`;
