import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import {
  AnimatedHeartButton,
  AudioWaveformBars,
  EditorialArtwork,
} from '@/components/motion';
import { Button, CategoryChip, IconButton } from '@/components/ui';
import type { EditorialWordRecord } from '@/data/editorialStarterData';
import { useI18n, type TranslationKey } from '@/i18n';
import { speakEnglish, stopSpeech } from '@/services/speech';
import { FONT_FAMILIES, useTheme } from '@/theme';
import type { EnglishAccent, LearningStatus, ReviewHistoryEntry } from '@/types';

export interface WordDetailPanelProps {
  word: EditorialWordRecord;
  latestReview?: ReviewHistoryEntry | null;
  onToggleFavorite: () => void;
  onChangeStatus: (status: LearningStatus) => void;
  onUpdateNote: (note: string) => void;
  onEditPress?: () => void;
  onDeletePress?: () => void;
}

const STATUS_OPTIONS: { value: LearningStatus; labelKey: TranslationKey }[] = [
  { value: 'new', labelKey: 'newStatus' },
  { value: 'learning', labelKey: 'learningStatus' },
  { value: 'review', labelKey: 'reviewStatus' },
  { value: 'mastered', labelKey: 'masteredStatus' },
];

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

/**
 * Isolated custom audio button so Expo Audio only allocates a native player
 * when a word actually has an attached local pronunciation file.
 */
function CustomAudioButton({
  uri,
  onWillPlay,
  onPlayingChange,
}: {
  uri: string;
  onWillPlay: () => void;
  onPlayingChange: (playing: boolean) => void;
}) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    player.replace(uri);
  }, [player, uri]);

  useEffect(() => {
    onPlayingChange(status.playing);
  }, [onPlayingChange, status.playing]);

  const handlePress = async () => {
    onWillPlay();
    if (status.playing) {
      player.pause();
      return;
    }
    try {
      await player.seekTo(0);
      player.play();
    } catch {
      // Ignore if file moved externally
    }
  };

  return (
    <Button
      label={status.playing ? 'Pause' : 'Audio'}
      variant={status.playing ? 'accent' : 'primary'}
      size="sm"
      leftIcon={status.playing ? 'pause' : 'play'}
      onPress={handlePress}
    />
  );
}

export function WordDetailPanel({
  word,
  latestReview,
  onToggleFavorite,
  onChangeStatus,
  onUpdateNote,
  onEditPress,
  onDeletePress,
}: WordDetailPanelProps) {
  const { colors, typography, radius } = useTheme();
  const { t } = useI18n();
  const [speakingAccent, setSpeakingAccent] = useState<EnglishAccent | null>(null);
  const [customPlaying, setCustomPlaying] = useState(false);

  const handlePronounce = (accent: EnglishAccent) => {
    if (speakingAccent === accent) {
      stopSpeech();
      setSpeakingAccent(null);
      return;
    }
    setSpeakingAccent(accent);
    speakEnglish(word.word, {
      accent,
      rate: 0.9,
      onDone: () => setSpeakingAccent((curr) => (curr === accent ? null : curr)),
    });
  };

  const metaLine = [word.partOfSpeech, word.categoryName, word.level]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.container}>
      {/* Calm Editorial Header */}
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <Text style={[typography.caption, { color: colors.tertiaryText }]}>
            {metaLine}
          </Text>
          <Text style={[typography.displayLarge, { color: colors.primaryText }]}>
            {word.word}
          </Text>
          <Text style={[typography.phonetic, { color: colors.secondaryText }]}>
            {word.phonetic}
          </Text>
        </View>

        <View style={styles.topActions}>
          <AnimatedHeartButton
            active={word.isFavorite}
            size={21}
            onPress={onToggleFavorite}
            accessibilityLabel={`Favorite ${word.word}`}
          />
          {onEditPress && (
            <IconButton
              icon="edit"
              size="sm"
              variant="subtle"
              onPress={onEditPress}
              accessibilityLabel={`Edit ${word.word}`}
            />
          )}
          {onDeletePress && (
            <IconButton
              icon="trash"
              size="sm"
              variant="ghost"
              iconColor={colors.error}
              onPress={onDeletePress}
              accessibilityLabel={`Delete ${word.word}`}
            />
          )}
        </View>
      </View>

      <EditorialArtwork
        kind={word.artwork}
        height={132}
        borderRadius={radius.md}
      />

      {/* Pronunciation Controls */}
      <View style={styles.pronounceRow}>
        {word.audioUri && (
          <CustomAudioButton
            uri={word.audioUri}
            onWillPlay={() => {
              stopSpeech();
              setSpeakingAccent(null);
            }}
            onPlayingChange={setCustomPlaying}
          />
        )}
        <Button
          label={speakingAccent === 'en-US' ? 'Playing US' : 'US'}
          variant={speakingAccent === 'en-US' ? 'accent' : 'secondary'}
          size="sm"
          leftIcon="volume"
          onPress={() => handlePronounce('en-US')}
        />
        <Button
          label={speakingAccent === 'en-GB' ? 'Playing UK' : 'UK'}
          variant={speakingAccent === 'en-GB' ? 'accent' : 'secondary'}
          size="sm"
          leftIcon="volume"
          onPress={() => handlePronounce('en-GB')}
        />
        {(speakingAccent || customPlaying) && (
          <AudioWaveformBars active barCount={6} maxHeight={18} />
        )}
      </View>

      {/* Meaning & Definition */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.tertiaryText }]}>
          {t('meaning')}
        </Text>
        <Text style={[typography.h3, { color: colors.primaryText }]}>
          {word.meaning}
        </Text>
        {word.definition ? (
          <Text style={[typography.body, styles.defText, { color: colors.secondaryText }]}>
            {word.definition}
          </Text>
        ) : null}
      </View>

      {word.example ? (
        <View
          style={[
            styles.exampleBox,
            {
              backgroundColor: colors.surfaceSubtle,
              borderLeftColor: colors.accent,
              borderRadius: radius.md,
            },
          ]}
        >
          <Text
            style={[
              typography.bodyLarge,
              styles.exampleText,
              { color: colors.primaryText },
            ]}
          >
            “{word.example}”
          </Text>
        </View>
      ) : null}

      {/* Word Relationships */}
      {word.synonyms.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.tertiaryText }]}>
            {t('synonyms')}
          </Text>
          <View style={styles.chipWrap}>
            {word.synonyms.map((syn) => (
              <CategoryChip key={syn} label={syn} />
            ))}
          </View>
        </View>
      )}

      {word.antonyms.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.tertiaryText }]}>
            {t('antonyms')}
          </Text>
          <View style={styles.chipWrap}>
            {word.antonyms.map((ant) => (
              <CategoryChip key={ant} label={ant} />
            ))}
          </View>
        </View>
      )}

      {word.wordFamily.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.tertiaryText }]}>
            {t('wordFamily')}
          </Text>
          <View style={styles.chipWrap}>
            {word.wordFamily.map((fam) => (
              <CategoryChip key={fam} label={fam} />
            ))}
          </View>
        </View>
      )}

      {word.collocations.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.tertiaryText }]}>
            {t('collocations')}
          </Text>
          <View style={styles.chipWrap}>
            {word.collocations.map((col) => (
              <CategoryChip key={col} label={col} />
            ))}
          </View>
        </View>
      )}

      {/* Status & Schedule */}
      <View style={styles.section}>
        <View style={styles.statusHeader}>
          <Text style={[styles.sectionLabel, { color: colors.tertiaryText }]}>
            {t('status')}
          </Text>
          {latestReview && (
            <Text style={[typography.caption, { color: colors.tertiaryText }]}>
              {t('nextReview')} {formatShortDate(latestReview.nextReviewDate)}
            </Text>
          )}
        </View>
        <View style={styles.chipWrap}>
          {STATUS_OPTIONS.map((opt) => (
            <CategoryChip
              key={opt.value}
              label={t(opt.labelKey)}
              selected={word.learningStatus === opt.value}
              onPress={() => onChangeStatus(opt.value)}
            />
          ))}
        </View>
      </View>

      {/* Personal Notes */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.tertiaryText }]}>
          {t('notes')}
        </Text>
        <TextInput
          value={word.notes}
          onChangeText={onUpdateNote}
          placeholder={t('notePlaceholder')}
          placeholderTextColor={colors.tertiaryText}
          multiline
          textAlignVertical="top"
          style={[
            styles.noteInput,
            typography.body,
            {
              color: colors.primaryText,
              backgroundColor: colors.surfaceSubtle,
              borderRadius: radius.md,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    flex: 1,
    gap: 3,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pronounceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  section: {
    gap: 6,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  defText: {
    marginTop: 2,
  },
  exampleBox: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderLeftWidth: 3,
  },
  exampleText: {
    fontFamily: FONT_FAMILIES.serif,
    fontStyle: 'italic',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noteInput: {
    borderWidth: 0,
    minHeight: 78,
    padding: 12,
  },
});
