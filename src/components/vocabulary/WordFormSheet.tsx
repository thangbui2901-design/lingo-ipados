import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { LingoIcon } from '@/components/icons';
import {
  BottomSheet,
  Button,
  CategoryChip,
  IconButton,
  PrimaryButton,
} from '@/components/ui';
import { useStudyState } from '@/context';
import type { EditorialWordRecord } from '@/data/editorialStarterData';
import { useAppHaptics } from '@/hooks';
import { useI18n } from '@/i18n';
import {
  fetchWordAutocompleteSuggestions,
  lookupDictionaryWord,
  normalizePartOfSpeechForSave,
  type DictionaryEntry,
  type DictionaryMeaningGroup,
} from '@/services/dictionaryService';
import { pickAndPersistAudioFile } from '@/services/mediaStorage';
import { speakEnglish } from '@/services/speech';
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
  const haptics = useAppHaptics();
  const { t } = useI18n();
  const { words, settings } = useStudyState();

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

  // Smart Auto-fill & Prefix Autocomplete states
  const [autoFilling, setAutoFilling] = useState(false);
  const [autoFillNotice, setAutoFillNotice] = useState<{
    kind: 'success' | 'warn';
    text: string;
  } | null>(null);
  const [fetchedEntry, setFetchedEntry] = useState<DictionaryEntry | null>(null);
  const [selectedMeaningIdx, setSelectedMeaningIdx] = useState(0);
  const [isTypingWord, setIsTypingWord] = useState(false);
  const [suggestState, setSuggestState] = useState<{
    prefix: string;
    items: string[];
  }>({ prefix: '', items: [] });

  const abortRef = useRef<AbortController | null>(null);
  const wordsRef = useRef(words);
  useEffect(() => {
    wordsRef.current = words;
  }, [words]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Debounced live English autocomplete suggestions while typing word
  useEffect(() => {
    const trimmed = word.trim().toLowerCase();
    if (!isTypingWord || trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchWordAutocompleteSuggestions(trimmed, controller.signal)
        .then((items) => {
          if (!controller.signal.aborted) {
            setSuggestState({ prefix: trimmed, items });
          }
        })
        .catch(() => undefined);
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isTypingWord, word]);

  const wordSuggestions = useMemo(() => {
    const q = word.trim().toLowerCase();
    if (!isTypingWord || q.length < 2) return [];
    if (
      !suggestState.prefix ||
      (suggestState.prefix !== q && !q.startsWith(suggestState.prefix))
    ) {
      return [];
    }
    return suggestState.items
      .filter((item) => item.toLowerCase().startsWith(q) && item.toLowerCase() !== q)
      .slice(0, 5);
  }, [isTypingWord, suggestState, word]);

  const applyMeaningGroup = useCallback(
    (entry: DictionaryEntry, groupIdx: number) => {
      const group: DictionaryMeaningGroup | undefined =
        entry.meanings[groupIdx] ?? entry.meanings[0];
      if (!group) return;

      const bestDef =
        group.definitions.find((d) => Boolean(d.example)) ?? group.definitions[0];
      const mergedSynonyms =
        group.synonyms.length > 0 ? group.synonyms : entry.synonyms;
      const mergedAntonyms =
        group.antonyms.length > 0 ? group.antonyms : entry.antonyms;

      setSelectedMeaningIdx(groupIdx);
      setPos(normalizePartOfSpeechForSave(group.partOfSpeech));
      if (bestDef?.definition) {
        setDefinition(bestDef.definition);
      }
      if (bestDef?.example) {
        setExample(bestDef.example);
      }
      if (mergedSynonyms.length > 0) {
        setSynonymsText(mergedSynonyms.slice(0, 6).join(', '));
      }
      if (mergedAntonyms.length > 0) {
        setAntonymsText(mergedAntonyms.slice(0, 6).join(', '));
      }
    },
    []
  );

  const handleAutoFill = useCallback(
    async (overrideTerm?: string) => {
      const target = (overrideTerm ?? word).trim();
      if (!target || autoFilling) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setWord(target);
      setIsTypingWord(false);
      setAutoFilling(true);
      setAutoFillNotice(null);
      setError(null);

      const res = await lookupDictionaryWord(target, wordsRef.current, {
        forceOnline: true,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;
      setAutoFilling(false);

      if (!res.ok || !res.entry) {
        setFetchedEntry(null);
        haptics.warning();
        setAutoFillNotice({
          kind: 'warn',
          text:
            res.errorKind === 'offline'
              ? t('autoFillOffline')
              : t('autoFillNotFound'),
        });
        return;
      }

      const entry = res.entry;
      haptics.success();
      setFetchedEntry(entry);
      setWord(entry.word);
      if (entry.phonetic) setPhonetic(entry.phonetic);
      if (entry.vietnameseMeaning) setMeaning(entry.vietnameseMeaning);

      // Prefer the first meaning group that has an example sentence
      const preferredIdx = Math.max(
        0,
        entry.meanings.findIndex((g) => g.definitions.some((d) => Boolean(d.example)))
      );
      applyMeaningGroup(entry, preferredIdx);

      setAutoFillNotice({
        kind: 'success',
        text: `${t('autoFillSuccess')} ✓`,
      });
    },
    [applyMeaningGroup, autoFilling, haptics, t, word]
  );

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
          {t('formEnglishWord')}
        </Text>
        <View style={styles.wordInputRow}>
          <TextInput
            value={word}
            onChangeText={(txt) => {
              setWord(txt);
              setIsTypingWord(txt.trim().length >= 2);
              setAutoFillNotice(null);
            }}
            onSubmitEditing={() => {
              if (word.trim()) {
                handleAutoFill().catch(() => undefined);
              }
            }}
            placeholder="e.g. lucid"
            placeholderTextColor={colors.tertiaryText}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={[inputStyle, styles.flex1]}
          />
          {word.trim().length > 0 && (
            <IconButton
              icon="volume"
              variant="subtle"
              size="sm"
              onPress={() =>
                speakEnglish(word.trim(), {
                  accent: settings.pronunciationAccent,
                })
              }
              accessibilityLabel={`Pronounce ${word.trim()}`}
            />
          )}
          <Button
            label={autoFilling ? t('autoFilling') : t('autoFill')}
            variant="accent"
            size="sm"
            leftIcon="bookOpen"
            loading={autoFilling}
            disabled={!word.trim() || autoFilling}
            onPress={() => {
              handleAutoFill().catch(() => undefined);
            }}
          />
        </View>

        {/* Live Prefix Autocomplete Chips — Tap 1x to Fill & Auto-fill */}
        {wordSuggestions.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestChipsRow}
            keyboardShouldPersistTaps="handled"
          >
            {wordSuggestions.map((item) => (
              <Pressable
                key={item}
                onPress={() => {
                  haptics.selection();
                  handleAutoFill(item).catch(() => undefined);
                }}
                style={({ pressed }) => [
                  styles.suggestChip,
                  {
                    backgroundColor: pressed
                      ? colors.softAccent
                      : colors.surfaceSubtle,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <LingoIcon name="search" size={12} color={colors.accent} />
                <Text
                  style={[
                    typography.caption,
                    { color: colors.primaryText, fontWeight: '600' },
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Auto-fill Feedback Banner */}
        {autoFillNotice && (
          <View
            style={[
              styles.autoFillBanner,
              {
                backgroundColor:
                  autoFillNotice.kind === 'success'
                    ? colors.softSuccess
                    : colors.softAccent,
                borderRadius: radius.md,
              },
            ]}
          >
            <LingoIcon
              name={autoFillNotice.kind === 'success' ? 'check' : 'info'}
              size={14}
              color={
                autoFillNotice.kind === 'success'
                  ? colors.success
                  : colors.accentText
              }
            />
            <Text
              style={[
                typography.caption,
                {
                  color:
                    autoFillNotice.kind === 'success'
                      ? colors.success
                      : colors.accentText,
                  fontWeight: '600',
                  flex: 1,
                },
              ]}
            >
              {autoFillNotice.text}
            </Text>
          </View>
        )}

        {/* Quick Part-of-Speech Switcher when dictionary returned multiple meanings */}
        {fetchedEntry && fetchedEntry.meanings.length > 1 && (
          <View style={styles.posSwitcherRow}>
            <Text style={[typography.caption, { color: colors.tertiaryText }]}>
              {t('autoFillChoosePos')}
            </Text>
            <View style={styles.chipWrap}>
              {fetchedEntry.meanings.map((m, idx) => (
                <CategoryChip
                  key={`${m.partOfSpeech}-${idx}`}
                  label={m.partOfSpeech}
                  selected={selectedMeaningIdx === idx}
                  onPress={() => applyMeaningGroup(fetchedEntry, idx)}
                />
              ))}
            </View>
          </View>
        )}
      </View>

      <View style={styles.rowTwo}>
        <View style={[styles.fieldGroup, styles.flex1]}>
          <Text style={[typography.caption, { color: colors.secondaryText }]}>
            {t('formPhonetic')}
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
            {t('formPartOfSpeech')}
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
          {t('formVietnameseMeaning')}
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
          {t('formEnglishDefinition')}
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
          {t('formExampleSentence')}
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
            {t('formSynonyms')}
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
            {t('formAntonyms')}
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
            {t('formWordFamily')}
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
            {t('formCollocations')}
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
          {t('formCategory')}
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
          {t('formLevel')}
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
          {t('formAudioOptional')}
        </Text>
        <View style={styles.audioRow}>
          <Button
            label={audioUri ? t('formReplaceAudio') : t('formAttachAudio')}
            variant="secondary"
            size="sm"
            leftIcon="fileAudio"
            onPress={handlePickAudio}
          />
          {audioUri && (
            <Button
              label={t('formRemove')}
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
          {t('formPersonalNotes')}
        </Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder={t('notePlaceholder')}
          placeholderTextColor={colors.tertiaryText}
          multiline
          style={[inputStyle, styles.multilineInput]}
        />
      </View>

      <PrimaryButton
        label={editingWord ? t('formSaveChanges') : t('formSaveToVocab')}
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
  const { t } = useI18n();
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={editingWord ? `${t('edit')} "${editingWord.word}"` : t('addWord')}
      subtitle={
        defaultCategoryName && !editingWord
          ? `${t('formBookPrefix')}: ${defaultCategoryName}`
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
  wordInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  suggestChipsRow: {
    gap: 6,
    paddingTop: 4,
  },
  suggestChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 6,
    gap: 5,
  },
  autoFillBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 7,
    marginTop: 2,
  },
  posSwitcherRow: {
    gap: 6,
    marginTop: 2,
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
