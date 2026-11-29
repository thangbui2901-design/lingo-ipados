import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet, Button, CategoryChip, PrimaryButton } from '@/components/ui';
import type { EditorialWordRecord } from '@/data/editorialStarterData';
import { pickAndPersistAudioFile } from '@/services/mediaStorage';
import { useTheme } from '@/theme';
import type { ProficiencyLevel, VocabularyCategory } from '@/types';

const LEVELS: ProficiencyLevel[] = [
  'Beginner',
  'Elementary',
  'Intermediate',
  'Upper Intermediate',
  'Advanced',
];

export interface WordFormValues {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  definition: string;
  example: string;
  synonyms: string[];
  antonyms: string[];
  wordFamily: string[];
  collocations: string[];
  categoryName: string;
  level: ProficiencyLevel;
  notes: string;
  audioUri: string | null;
}

export interface WordFormSheetProps {
  visible: boolean;
  editingWord?: EditorialWordRecord | null;
  defaultCategoryName?: string;
  categories: VocabularyCategory[];
  onClose: () => void;
  onSubmit: (values: WordFormValues) => Promise<{ ok: boolean; error?: string }>;
}

function parseCsvTags(text: string): string[] {
  return text
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function WordFormBody({
  editingWord,
  defaultCategoryName,
  categories,
  onClose,
  onSubmit,
}: Omit<WordFormSheetProps, 'visible'>) {
  const { colors, typography, radius } = useTheme();

  const [word, setWord] = useState(editingWord?.word ?? '');
  const [phonetic, setPhonetic] = useState(editingWord?.phonetic ?? '');
  const [pos, setPos] = useState(editingWord?.partOfSpeech ?? 'noun');
  const [meaning, setMeaning] = useState(editingWord?.meaning ?? '');
  const [definition, setDefinition] = useState(editingWord?.definition ?? '');
  const [example, setExample] = useState(editingWord?.example ?? '');
  const [synonymsText, setSynonymsText] = useState(
    editingWord ? editingWord.synonyms.join(', ') : ''
  );
  const [antonymsText, setAntonymsText] = useState(
    editingWord ? editingWord.antonyms.join(', ') : ''
  );
  const [wordFamilyText, setWordFamilyText] = useState(
    editingWord ? editingWord.wordFamily.join(', ') : ''
  );
  const [collocationsText, setCollocationsText] = useState(
    editingWord ? editingWord.collocations.join(', ') : ''
  );
  const [categoryName, setCategoryName] = useState(
    editingWord?.categoryName ??
      defaultCategoryName ??
      categories[0]?.name ??
      'Daily Life'
  );
  const [level, setLevel] = useState<ProficiencyLevel>(
    editingWord?.level ?? 'Intermediate'
  );
  const [notes, setNotes] = useState(editingWord?.notes ?? '');
  const [audioUri, setAudioUri] = useState<string | null>(
    editingWord?.audioUri ?? null
  );
  const [audioLabel, setAudioLabel] = useState<string | null>(
    editingWord?.audioUri ? 'Attached local audio' : null
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handlePickAudio = async () => {
    const picked = await pickAndPersistAudioFile('pronunciation');
    if (picked.canceled) return;
    if (picked.error || !picked.uri) {
      setError(picked.error ?? 'Could not attach audio file.');
      return;
    }
    setAudioUri(picked.uri);
    setAudioLabel(picked.fileName ?? 'Local pronunciation audio');
    setError(null);
  };

  const handleSave = async () => {
    setSaving(true);
    const res = await onSubmit({
      word,
      phonetic,
      partOfSpeech: pos,
      meaning,
      definition,
      example,
      synonyms: parseCsvTags(synonymsText),
      antonyms: parseCsvTags(antonymsText),
      wordFamily: parseCsvTags(wordFamilyText),
      collocations: parseCsvTags(collocationsText),
      categoryName,
      level,
      notes,
      audioUri,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? 'Unable to save vocabulary word.');
      return;
    }
    onClose();
  };

  const inputStyle = [
    styles.input,
    typography.body,
    {
      color: colors.primaryText,
      backgroundColor: colors.surfaceSubtle,
      borderColor: colors.border,
      borderRadius: radius.md,
    },
  ];

  return (
    <View style={styles.formStack}>
      {error && (
        <View
          style={[
            styles.errorBanner,
            { backgroundColor: colors.softError, borderRadius: radius.md },
          ]}
        >
          <Text style={[typography.bodySmall, { color: colors.error }]}>
            {error}
          </Text>
        </View>
      )}

      <View style={styles.fieldGroup}>
        <Text style={[typography.caption, { color: colors.secondaryText }]}>
          English Word *
        </Text>
        <TextInput
          value={word}
          onChangeText={setWord}
          placeholder="e.g. lucid"
          placeholderTextColor={colors.tertiaryText}
          style={inputStyle}
        />
      </View>

      <View style={styles.rowTwo}>
        <View style={[styles.fieldGroup, styles.flex1]}>
          <Text style={[typography.caption, { color: colors.secondaryText }]}>
            Phonetic (IPA)
          </Text>
          <TextInput
            value={phonetic}
            onChangeText={setPhonetic}
            placeholder="/ˈluːsɪd/"
            placeholderTextColor={colors.tertiaryText}
            style={inputStyle}
          />
        </View>

        <View style={[styles.fieldGroup, styles.flex1]}>
          <Text style={[typography.caption, { color: colors.secondaryText }]}>
            Part of Speech
          </Text>
          <TextInput
            value={pos}
            onChangeText={setPos}
            placeholder="adjective"
            placeholderTextColor={colors.tertiaryText}
            style={inputStyle}
          />
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[typography.caption, { color: colors.secondaryText }]}>
          Vietnamese Meaning *
        </Text>
        <TextInput
          value={meaning}
          onChangeText={setMeaning}
          placeholder="e.g. rõ ràng, mạch lạc"
          placeholderTextColor={colors.tertiaryText}
          style={inputStyle}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[typography.caption, { color: colors.secondaryText }]}>
          English Definition
        </Text>
        <TextInput
          value={definition}
          onChangeText={setDefinition}
          placeholder="Expressed clearly and easy to understand."
          placeholderTextColor={colors.tertiaryText}
          style={inputStyle}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[typography.caption, { color: colors.secondaryText }]}>
          Example Sentence
        </Text>
        <TextInput
          value={example}
          onChangeText={setExample}
          placeholder="She wrote a lucid summary of the article."
          placeholderTextColor={colors.tertiaryText}
          multiline
          style={[inputStyle, styles.multilineInput]}
        />
      </View>

      <View style={styles.rowTwo}>
        <View style={[styles.fieldGroup, styles.flex1]}>
          <Text style={[typography.caption, { color: colors.secondaryText }]}>
            Synonyms (comma-separated)
          </Text>
          <TextInput
            value={synonymsText}
            onChangeText={setSynonymsText}
            placeholder="clear, coherent"
            placeholderTextColor={colors.tertiaryText}
            style={inputStyle}
          />
        </View>

        <View style={[styles.fieldGroup, styles.flex1]}>
          <Text style={[typography.caption, { color: colors.secondaryText }]}>
            Antonyms
          </Text>
          <TextInput
            value={antonymsText}
            onChangeText={setAntonymsText}
            placeholder="obscure, vague"
            placeholderTextColor={colors.tertiaryText}
            style={inputStyle}
          />
        </View>
      </View>

      <View style={styles.rowTwo}>
        <View style={[styles.fieldGroup, styles.flex1]}>
          <Text style={[typography.caption, { color: colors.secondaryText }]}>
            Word Family
          </Text>
          <TextInput
            value={wordFamilyText}
            onChangeText={setWordFamilyText}
            placeholder="lucidity (n), lucidly (adv)"
            placeholderTextColor={colors.tertiaryText}
            style={inputStyle}
          />
        </View>

        <View style={[styles.fieldGroup, styles.flex1]}>
          <Text style={[typography.caption, { color: colors.secondaryText }]}>
            Collocations
          </Text>
          <TextInput
            value={collocationsText}
            onChangeText={setCollocationsText}
            placeholder="lucid prose, lucid mind"
            placeholderTextColor={colors.tertiaryText}
            style={inputStyle}
          />
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[typography.caption, { color: colors.secondaryText }]}>
          Category
        </Text>
        <View style={styles.chipWrap}>
          {categories.map((cat) => (
            <CategoryChip
              key={cat.id}
              label={cat.name}
              selected={categoryName === cat.name}
              onPress={() => setCategoryName(cat.name)}
            />
          ))}
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[typography.caption, { color: colors.secondaryText }]}>
          Level
        </Text>
        <View style={styles.chipWrap}>
          {LEVELS.map((lvl) => (
            <CategoryChip
              key={lvl}
              label={lvl}
              selected={level === lvl}
              onPress={() => setLevel(lvl)}
            />
          ))}
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[typography.caption, { color: colors.secondaryText }]}>
          Pronunciation Audio (Optional MP3 / M4A / WAV / AAC)
        </Text>
        <View style={styles.audioRow}>
          <Button
            label={audioUri ? 'Replace Audio' : 'Attach Audio File'}
            variant="secondary"
            size="sm"
            leftIcon="fileAudio"
            onPress={handlePickAudio}
          />
          {audioUri && (
            <Button
              label="Remove"
              variant="ghost"
              size="sm"
              onPress={() => {
                setAudioUri(null);
                setAudioLabel(null);
              }}
            />
          )}
        </View>
        {audioLabel && (
          <Text style={[typography.caption, { color: colors.success }]}>
            {audioLabel}
          </Text>
        )}
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[typography.caption, { color: colors.secondaryText }]}>
          Personal Notes
        </Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Memory cues or personal context..."
          placeholderTextColor={colors.tertiaryText}
          multiline
          style={[inputStyle, styles.multilineInput]}
        />
      </View>

      <PrimaryButton
        label={editingWord ? 'Save Changes' : 'Save to Vocabulary'}
        fullWidth
        loading={saving}
        onPress={handleSave}
      />
    </View>
  );
}

export function WordFormSheet({
  visible,
  editingWord,
  defaultCategoryName,
  categories,
  onClose,
  onSubmit,
}: WordFormSheetProps) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={editingWord ? `Edit "${editingWord.word}"` : 'Add Word'}
      subtitle={
        defaultCategoryName && !editingWord
          ? `Book: ${defaultCategoryName}`
          : undefined
      }
      maxWidth={620}
    >
      {visible && (
        <WordFormBody
          key={
            editingWord
              ? `edit-${editingWord.id}`
              : `create-${defaultCategoryName ?? 'default'}`
          }
          editingWord={editingWord}
          defaultCategoryName={defaultCategoryName}
          categories={categories}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  formStack: {
    gap: 14,
  },
  errorBanner: {
    padding: 12,
  },
  fieldGroup: {
    gap: 6,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  multilineInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
