import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card, ProgressBar } from '@/components/ui';
import type { EditorialWordRecord } from '@/data/editorialStarterData';
import { useAppHaptics } from '@/hooks';
import { useTheme } from '@/theme';

export interface MatchPairsGameProps {
  words: EditorialWordRecord[];
  onComplete: (result: { total: number; correct: number; missedIds: number[] }) => void;
}

export function MatchPairsGame({ words, onComplete }: MatchPairsGameProps) {
  const { colors, typography } = useTheme();
  const haptics = useAppHaptics();

  const roundWords = useMemo(() => words.slice(0, 6), [words]);
  // Deterministic non-matching shuffle for the right column
  const meaningColumn = useMemo(() => {
    const copy = [...roundWords];
    return copy.sort((a, b) => a.meaning.localeCompare(b.meaning));
  }, [roundWords]);

  const [selectedWordId, setSelectedWordId] = useState<number | null>(null);
  const [matchedIds, setMatchedIds] = useState<number[]>([]);
  const [errorPair, setErrorPair] = useState<{ wordId: number; meaningId: number } | null>(null);
  const [missedIds, setMissedIds] = useState<number[]>([]);

  const handleTapMeaning = (meaningWordId: number) => {
    if (matchedIds.includes(meaningWordId) || selectedWordId === null) return;

    if (selectedWordId === meaningWordId) {
      haptics.success();
      const nextMatched = [...matchedIds, meaningWordId];
      setMatchedIds(nextMatched);
      setSelectedWordId(null);
      setErrorPair(null);

      if (nextMatched.length === roundWords.length) {
        const uniqueMissed = Array.from(new Set(missedIds));
        onComplete({
          total: roundWords.length,
          correct: Math.max(0, roundWords.length - uniqueMissed.length),
          missedIds: uniqueMissed,
        });
      }
    } else {
      haptics.error();
      setErrorPair({ wordId: selectedWordId, meaningId: meaningWordId });
      setMissedIds((prev) => [...prev, selectedWordId]);
      setTimeout(() => {
        setErrorPair(null);
        setSelectedWordId(null);
      }, 550);
    }
  };

  return (
    <View style={styles.stack}>
      <ProgressBar
        progress={
          roundWords.length > 0 ? matchedIds.length / roundWords.length : 0
        }
        height={6}
        label="Tap an English word on the left, then its matching meaning on the right"
        valueLabel={`${matchedIds.length} / ${roundWords.length}`}
      />

      <View style={styles.columns}>
        {/* Left: English Words */}
        <View style={styles.column}>
          {roundWords.map((item) => {
            const matched = matchedIds.includes(item.id);
            const selected = selectedWordId === item.id;
            const isErr = errorPair?.wordId === item.id;

            return (
              <Card
                key={item.id}
                onPress={matched ? undefined : () => setSelectedWordId(item.id)}
                style={[
                  styles.tile,
                  {
                    backgroundColor: matched
                      ? colors.softSuccess
                      : isErr
                        ? colors.softError
                        : selected
                          ? colors.softAccent
                          : colors.surface,
                    borderColor: matched
                      ? colors.success
                      : isErr
                        ? colors.error
                        : selected
                          ? colors.accent
                          : colors.border,
                    opacity: matched ? 0.68 : 1,
                  },
                ]}
              >
                <Text
                  style={[typography.h3, { color: colors.primaryText }]}
                  numberOfLines={1}
                >
                  {item.word}
                </Text>
                <Text
                  style={[typography.caption, { color: colors.secondaryText }]}
                  numberOfLines={1}
                >
                  {item.partOfSpeech}
                </Text>
              </Card>
            );
          })}
        </View>

        {/* Right: Vietnamese Meanings */}
        <View style={styles.column}>
          {meaningColumn.map((item) => {
            const matched = matchedIds.includes(item.id);
            const isErr = errorPair?.meaningId === item.id;

            return (
              <Card
                key={item.id}
                onPress={matched ? undefined : () => handleTapMeaning(item.id)}
                style={[
                  styles.tile,
                  {
                    backgroundColor: matched
                      ? colors.softSuccess
                      : isErr
                        ? colors.softError
                        : colors.surface,
                    borderColor: matched
                      ? colors.success
                      : isErr
                        ? colors.error
                        : colors.border,
                    opacity: matched ? 0.68 : 1,
                  },
                ]}
              >
                <Text
                  style={[typography.bodySmall, { color: colors.primaryText }]}
                  numberOfLines={2}
                >
                  {item.meaning}
                </Text>
              </Card>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 14,
  },
  columns: {
    flexDirection: 'row',
    gap: 10,
  },
  column: {
    flex: 1,
    gap: 10,
  },
  tile: {
    minHeight: 68,
    justifyContent: 'center',
    padding: 12,
    borderWidth: 1.5,
  },
});
