import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import type { EditorialWordRecord } from '@/data/editorialStarterData';
import type { LingoDatabaseSnapshot, NotificationPrefs } from '@/database';
import type {
  AppSettings,
  ReviewHistoryEntry,
  StudySession,
  VocabularyCategory,
} from '@/types';

export interface LingoBackupArchive {
  app: 'Lingo';
  backupVersion: 2;
  exportedAt: string;
  categories: VocabularyCategory[];
  words: EditorialWordRecord[];
  reviewHistory: ReviewHistoryEntry[];
  studySessions: StudySession[];
  settings: AppSettings;
  notificationPrefs: NotificationPrefs;
  savedQuoteIds: string[];
}

function escapeCsvCell(value: string): string {
  const safe = value ?? '';
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function triggerWebDownload(filename: string, content: string, mimeType: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

async function writeAndShareTextFile(
  filename: string,
  content: string,
  mimeType: string
): Promise<{ ok: boolean; message: string }> {
  if (Platform.OS === 'web') {
    triggerWebDownload(filename, content, mimeType);
    return { ok: true, message: `Downloaded ${filename} to your computer.` };
  }

  try {
    const exportDir = new Directory(Paths.cache, 'lingo_exports');
    if (!exportDir.exists) {
      exportDir.create({ intermediates: true, idempotent: true });
    }
    const targetFile = new File(exportDir, filename);
    await targetFile.write(content);

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(targetFile.uri, {
        mimeType,
        dialogTitle: `Export ${filename}`,
      });
      return { ok: true, message: `Exported ${filename} cleanly.` };
    }

    return {
      ok: true,
      message: `Saved ${filename} locally at ${targetFile.uri}.`,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : 'Unable to export backup file.',
    };
  }
}

export async function exportFullBackupJson(
  snapshot: Pick<
    LingoDatabaseSnapshot,
    | 'categories'
    | 'words'
    | 'reviewHistory'
    | 'studySessions'
    | 'settings'
    | 'notificationPrefs'
    | 'savedQuoteIds'
  >
): Promise<{ ok: boolean; message: string }> {
  const archive: LingoBackupArchive = {
    app: 'Lingo',
    backupVersion: 2,
    exportedAt: new Date().toISOString(),
    categories: snapshot.categories,
    words: snapshot.words,
    reviewHistory: snapshot.reviewHistory,
    studySessions: snapshot.studySessions,
    settings: snapshot.settings,
    notificationPrefs: snapshot.notificationPrefs,
    savedQuoteIds: snapshot.savedQuoteIds,
  };

  const dateTag = new Date().toISOString().slice(0, 10);
  return writeAndShareTextFile(
    `lingo-backup-${dateTag}.json`,
    JSON.stringify(archive, null, 2),
    'application/json'
  );
}

export async function exportVocabularyCsv(
  words: EditorialWordRecord[]
): Promise<{ ok: boolean; message: string }> {
  const header = [
    'word',
    'phonetic',
    'part_of_speech',
    'meaning',
    'definition',
    'example',
    'synonyms',
    'antonyms',
    'category',
    'level',
    'status',
    'is_favorite',
    'notes',
  ].join(',');

  const lines = words.map((w) =>
    [
      w.word,
      w.phonetic,
      w.partOfSpeech,
      w.meaning,
      w.definition,
      w.example,
      w.synonyms.join('; '),
      w.antonyms.join('; '),
      w.categoryName ?? '',
      w.level,
      w.learningStatus,
      w.isFavorite ? 'true' : 'false',
      w.notes,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const dateTag = new Date().toISOString().slice(0, 10);
  return writeAndShareTextFile(
    `lingo-vocabulary-${dateTag}.csv`,
    [header, ...lines].join('\n'),
    'text/csv'
  );
}

export async function pickAndValidateBackupFile(): Promise<{
  canceled: boolean;
  archive?: LingoBackupArchive;
  fileName?: string;
  error?: string;
}> {
  try {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/json', 'text/plain', '*/*'],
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
        const resp = await fetch(asset.uri);
        text = await resp.text();
      }
    } else {
      const file = new File(asset.uri);
      text = await file.text();
    }

    const parsed: unknown = JSON.parse(text);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      (parsed as { app?: unknown }).app !== 'Lingo' ||
      !Array.isArray((parsed as { words?: unknown }).words)
    ) {
      return {
        canceled: false,
        error:
          'This file is not a valid Lingo JSON backup archive (missing app signature or words list).',
      };
    }

    return {
      canceled: false,
      archive: parsed as LingoBackupArchive,
      fileName: asset.name,
    };
  } catch {
    return {
      canceled: false,
      error: 'Unable to parse backup file. Please select a valid Lingo .json backup.',
    };
  }
}
