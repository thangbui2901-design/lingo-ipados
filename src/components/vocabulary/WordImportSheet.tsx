import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { LingoIcon } from '@/components/icons';
import { SegmentedControl } from '@/components/motion';
import { BottomSheet, Button, Card, PrimaryButton } from '@/components/ui';
import {
  parseVocabularyImport,
  pickTextImportFile,
  SAMPLE_IMPORT_CSV,
  type ParsedImportWord,
} from '@/services/vocabImport';
import { useTheme } from '@/theme';

const FORMAT_OPTIONS = [
  { value: 'csv', label: 'CSV File' },
  { value: 'json', label: 'JSON File' },
] as const;

type ImportFormat = (typeof FORMAT_OPTIONS)[number]['value'];

export interface WordImportSheetProps {
  visible: boolean;
  existingWords: string[];
  onClose: () => void;
  onConfirmImport: (
    rows: ParsedImportWord[]
  ) => Promise<{ imported: number; skipped: number }>;
}

export function WordImportSheet({
  visible,
  existingWords,
  onClose,
  onConfirmImport,
}: WordImportSheetProps) {
  const { colors, typography, radius } = useTheme();

  const [format, setFormat] = useState<ImportFormat>('csv');
  const [rawText, setRawText] = useState('');
  const [pickedFileName, setPickedFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [resultBanner, setResultBanner] = useState<string | null>(null);

  const parsed = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseVocabularyImport(rawText, format, existingWords);
  }, [existingWords, format, rawText]);

  const handlePickFile = async () => {
    setError(null);
    setResultBanner(null);
    const res = await pickTextImportFile(format);
    if (res.canceled) return;
    if (res.error || !res.content) {
      setError(res.error ?? 'Could not read the selected file.');
      return;
    }
    setPickedFileName(res.fileName ?? null);
    setRawText(res.content);
  };

  const handleImport = async () => {
    if (!parsed?.ok || !parsed.summary) return;
    const validRows = parsed.summary.rows.filter((r) => r.status === 'valid');
    if (validRows.length === 0) return;

    setImporting(true);
    const outcome = await onConfirmImport(validRows);
    setImporting(false);
    setResultBanner(
      `Imported ${outcome.imported} new words into SQLite (${
        parsed.summary.duplicateCount + outcome.skipped
      } duplicates preserved without overwrite).`
    );
    setRawText('');
    setPickedFileName(null);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Import Vocabulary (CSV / JSON)"
      subtitle="Preview every row before importing. Duplicate words are automatically skipped and never overwritten."
      maxWidth={640}
    >
      <View style={styles.stack}>
        <SegmentedControl
          options={FORMAT_OPTIONS}
          value={format}
          onChange={(next) => {
            setFormat(next);
            setError(null);
            setResultBanner(null);
          }}
        />

        <View style={styles.fileActions}>
          <Button
            label={`Pick .${format.toUpperCase()} File`}
            variant="secondary"
            size="sm"
            leftIcon="upload"
            onPress={handlePickFile}
          />
          {format === 'csv' && (
            <Button
              label="Load CSV Template"
              variant="ghost"
              size="sm"
              onPress={() => {
                setRawText(SAMPLE_IMPORT_CSV);
                setPickedFileName('sample_template.csv');
                setResultBanner(null);
                setError(null);
              }}
            />
          )}
        </View>

        {pickedFileName && (
          <Text style={[typography.caption, { color: colors.accentText }]}>
            Loaded: {pickedFileName}
          </Text>
        )}

        <TextInput
          value={rawText}
          onChangeText={(text) => {
            setRawText(text);
            setResultBanner(null);
          }}
          placeholder={
            format === 'csv'
              ? 'word,phonetic,part_of_speech,meaning,definition,example,category,level\n...'
              : '[{"word": "tranquil", "meaning": "yên tĩnh", "part_of_speech": "adjective"}]'
          }
          placeholderTextColor={colors.tertiaryText}
          multiline
          textAlignVertical="top"
          style={[
            styles.textArea,
            typography.bodySmall,
            {
              color: colors.primaryText,
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
              borderRadius: radius.md,
            },
          ]}
        />

        {(error || (parsed && !parsed.ok)) && (
          <View
            style={[
              styles.banner,
              { backgroundColor: colors.softError, borderRadius: radius.md },
            ]}
          >
            <Text style={[typography.bodySmall, { color: colors.error }]}>
              {error ?? parsed?.error}
            </Text>
          </View>
        )}

        {resultBanner && (
          <View
            style={[
              styles.banner,
              styles.successBanner,
              { backgroundColor: colors.softSuccess, borderRadius: radius.md },
            ]}
          >
            <LingoIcon name="check" size={16} color={colors.success} />
            <Text
              style={[
                typography.bodySmall,
                styles.flex1,
                { color: colors.success },
              ]}
            >
              {resultBanner}
            </Text>
          </View>
        )}

        {/* Live Import Preview */}
        {parsed?.ok && parsed.summary && (
          <View style={styles.previewSection}>
            <View style={styles.summaryStrip}>
              <Text style={[typography.caption, { color: colors.success }]}>
                ✓ {parsed.summary.validCount} New
              </Text>
              <Text style={[typography.caption, { color: colors.warning }]}>
                • {parsed.summary.duplicateCount} Duplicates (Skipped)
              </Text>
              <Text style={[typography.caption, { color: colors.error }]}>
                ✕ {parsed.summary.invalidCount} Invalid
              </Text>
            </View>

            <View style={styles.previewList}>
              {parsed.summary.rows.slice(0, 12).map((row) => (
                <Card key={row.rowNumber} variant="subtle" style={styles.previewRow}>
                  <View style={styles.previewRowTop}>
                    <Text style={[typography.h3, { color: colors.primaryText }]}>
                      {row.word || `(Row ${row.rowNumber})`}
                    </Text>
                    <Text
                      style={[
                        typography.caption,
                        {
                          color:
                            row.status === 'valid'
                              ? colors.success
                              : row.status === 'duplicate'
                                ? colors.warning
                                : colors.error,
                        },
                      ]}
                    >
                      {row.status === 'valid'
                        ? 'Ready'
                        : row.status === 'duplicate'
                          ? 'Duplicate'
                          : 'Invalid'}
                    </Text>
                  </View>
                  <Text style={[typography.bodySmall, { color: colors.secondaryText }]}>
                    {row.meaning || row.reason}
                  </Text>
                  {row.reason && row.meaning ? (
                    <Text style={[typography.caption, { color: colors.warning }]}>
                      {row.reason}
                    </Text>
                  ) : null}
                </Card>
              ))}
              {parsed.summary.rows.length > 12 && (
                <Text style={[typography.caption, { color: colors.tertiaryText }]}>
                  + {parsed.summary.rows.length - 12} more rows in preview
                </Text>
              )}
            </View>

            <PrimaryButton
              label={`Import ${parsed.summary.validCount} New Words`}
              disabled={parsed.summary.validCount === 0}
              loading={importing}
              fullWidth
              onPress={handleImport}
            />
          </View>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  stack: {
    gap: 14,
  },
  fileActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  textArea: {
    borderWidth: 1,
    minHeight: 112,
    padding: 12,
  },
  banner: {
    padding: 12,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewSection: {
    gap: 12,
  },
  summaryStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  previewList: {
    gap: 8,
  },
  previewRow: {
    padding: 12,
    gap: 2,
  },
  previewRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
