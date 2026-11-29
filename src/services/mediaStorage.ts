import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

export interface PickedAudioResult {
  canceled: boolean;
  uri?: string;
  fileName?: string;
  sizeBytes?: number;
  isWebSessionOnly?: boolean;
  error?: string;
}

export interface StorageStats {
  audioFileCount: number;
  audioTotalBytes: number;
  cacheFileCount: number;
  cacheTotalBytes: number;
}

const ALLOWED_AUDIO_EXTENSIONS = ['.mp3', '.m4a', '.wav', '.aac'];

function sanitizeFileName(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const ext = ALLOWED_AUDIO_EXTENSIONS.find((e) =>
    cleaned.toLowerCase().endsWith(e)
  );
  const stamp = Date.now();
  return ext ? `${stamp}_${cleaned}` : `${stamp}_${cleaned}.m4a`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function pickAndPersistAudioFile(
  subfolder: 'lessons' | 'pronunciation' = 'lessons'
): Promise<PickedAudioResult> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: [
        'audio/mpeg',
        'audio/mp4',
        'audio/x-m4a',
        'audio/wav',
        'audio/x-wav',
        'audio/aac',
        'audio/*',
      ],
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { canceled: true };
    }

    const asset = result.assets[0];
    const lowerName = asset.name.toLowerCase();
    const hasSupportedExt =
      ALLOWED_AUDIO_EXTENSIONS.some((ext) => lowerName.endsWith(ext)) ||
      (asset.mimeType?.startsWith('audio/') ?? false);

    if (!hasSupportedExt) {
      return {
        canceled: false,
        error: 'Unsupported format. Please select an MP3, M4A, WAV, or AAC audio file.',
      };
    }

    // On Web, browsers expose a session blob URL rather than a persistent app sandbox directory
    if (Platform.OS === 'web') {
      return {
        canceled: false,
        uri: asset.uri,
        fileName: asset.name,
        sizeBytes: asset.size ?? 0,
        isWebSessionOnly: true,
      };
    }

    const targetDir = new Directory(Paths.document, 'lingo_audio', subfolder);
    if (!targetDir.exists) {
      targetDir.create({ intermediates: true, idempotent: true });
    }

    const destFile = new File(targetDir, sanitizeFileName(asset.name));
    const sourceFile = new File(asset.uri);
    await sourceFile.copy(destFile);

    return {
      canceled: false,
      uri: destFile.uri,
      fileName: asset.name,
      sizeBytes: asset.size ?? destFile.info().size ?? 0,
      isWebSessionOnly: false,
    };
  } catch (err: unknown) {
    return {
      canceled: false,
      error:
        err instanceof Error
          ? err.message
          : 'Unable to import the selected audio file.',
    };
  }
}

export function deleteLocalMediaFile(uri: string | null | undefined): void {
  if (!uri || Platform.OS === 'web') return;
  try {
    if (!uri.startsWith('file://')) return;
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore cleanup errors for already-removed files
  }
}

function walkDirectoryStats(dir: Directory): { count: number; bytes: number } {
  if (!dir.exists) return { count: 0, bytes: 0 };
  let count = 0;
  let bytes = 0;
  try {
    for (const entry of dir.list()) {
      if (entry instanceof Directory) {
        const sub = walkDirectoryStats(entry);
        count += sub.count;
        bytes += sub.bytes;
      } else {
        count += 1;
        bytes += entry.info().size ?? 0;
      }
    }
  } catch {
    // Ignore unreadable paths
  }
  return { count, bytes };
}

export function getAudioStorageStats(): StorageStats {
  if (Platform.OS === 'web') {
    return {
      audioFileCount: 0,
      audioTotalBytes: 0,
      cacheFileCount: 0,
      cacheTotalBytes: 0,
    };
  }
  const audioDir = new Directory(Paths.document, 'lingo_audio');
  const cacheDir = new Directory(Paths.cache, 'lingo_exports');
  const audio = walkDirectoryStats(audioDir);
  const cache = walkDirectoryStats(cacheDir);
  return {
    audioFileCount: audio.count,
    audioTotalBytes: audio.bytes,
    cacheFileCount: cache.count,
    cacheTotalBytes: cache.bytes,
  };
}

export function clearTempExportCache(): number {
  if (Platform.OS === 'web') return 0;
  try {
    const cacheDir = new Directory(Paths.cache, 'lingo_exports');
    if (!cacheDir.exists) return 0;
    const stats = walkDirectoryStats(cacheDir);
    cacheDir.delete();
    return stats.bytes;
  } catch {
    return 0;
  }
}
