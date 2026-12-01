import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  italic,
  lineLimit,
  minimumScaleFactor,
  padding,
  shapes,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type WordOfTheDayWidgetProps = {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  definition: string;
  example: string;
  categoryName: string;
  overlineLabel: string;
  emptyHint: string;
};

const INITIAL_WORD_PROPS: WordOfTheDayWidgetProps = {
  word: 'serenity',
  phonetic: '/səˈrenəti/',
  partOfSpeech: 'noun',
  meaning: 'sự thanh bình, yên tĩnh',
  definition: 'The state of being calm, peaceful, and untroubled.',
  example: 'Early morning walks brought a quiet serenity to her day.',
  categoryName: 'Daily Life',
  overlineLabel: 'WORD OF THE DAY',
  emptyHint: 'Open Lingo to add your first word',
};

const WordOfTheDayLayout = (
  props: WordOfTheDayWidgetProps,
  environment: WidgetEnvironment
) => {
  'widget';

  const isDark = environment.colorScheme === 'dark';
  const family = environment.widgetFamily ?? 'systemSmall';
  const isSmall = family === 'systemSmall';
  const isLarge = family === 'systemLarge';

  const bg = isDark ? '#1C1917' : '#F5F0E8';
  const surface = isDark ? '#282420' : '#FFFCF7';
  const primary = isDark ? '#F5EFE6' : '#191714';
  const secondary = isDark ? '#B2A89C' : '#6F665C';
  const accent = isDark ? '#EC9A5E' : '#C96D2E';
  const softAccent = isDark ? '#38291E' : '#F6DDC7';

  const hasWord = Boolean(props.word);
  const metaLine = [props.phonetic, props.partOfSpeech]
    .filter(Boolean)
    .join(' · ');

  return (
    <VStack
      alignment="leading"
      spacing={isSmall ? 6 : 8}
      modifiers={[
        frame({ maxWidth: 9999, maxHeight: 9999, alignment: 'topLeading' }),
        padding({ all: isSmall ? 2 : 4 }),
        containerBackground(bg, 'widget'),
        widgetURL('lingo://home'),
      ]}
    >
      {/* Top Overline + Book Pill */}
      <HStack alignment="center" spacing={6}>
        <Image
          systemName="book.closed.fill"
          size={11}
          color={accent}
        />
        <Text
          modifiers={[
            font({ size: 10, weight: 'bold' }),
            foregroundStyle(accent),
            lineLimit(1),
          ]}
        >
          {props.overlineLabel || 'WORD OF THE DAY'}
        </Text>
        <Spacer />
        {!isSmall && props.categoryName ? (
          <Text
            modifiers={[
              font({ size: 10, weight: 'semibold' }),
              foregroundStyle(accent),
              padding({ horizontal: 8, vertical: 3 }),
              background(softAccent, shapes.capsule()),
              lineLimit(1),
            ]}
          >
            {props.categoryName}
          </Text>
        ) : null}
      </HStack>

      {hasWord ? (
        <>
          <VStack alignment="leading" spacing={3}>
            <Text
              modifiers={[
                font({
                  size: isSmall ? 22 : isLarge ? 30 : 26,
                  weight: 'bold',
                  design: 'serif',
                }),
                foregroundStyle(primary),
                lineLimit(1),
                minimumScaleFactor(0.72),
              ]}
            >
              {props.word}
            </Text>

            {metaLine ? (
              <Text
                modifiers={[
                  font({ size: isSmall ? 11 : 12, weight: 'regular' }),
                  foregroundStyle(secondary),
                  lineLimit(1),
                ]}
              >
                {metaLine}
              </Text>
            ) : null}
          </VStack>

          <Text
            modifiers={[
              font({ size: isSmall ? 13 : 15, weight: 'semibold' }),
              foregroundStyle(primary),
              lineLimit(isSmall ? 2 : 2),
            ]}
          >
            {props.meaning}
          </Text>

          {!isSmall && props.example ? (
            <VStack
              alignment="leading"
              spacing={4}
              modifiers={[
                frame({ maxWidth: 9999, alignment: 'leading' }),
                padding({ horizontal: 10, vertical: 8 }),
                background(surface, shapes.roundedRectangle({ cornerRadius: 10 })),
              ]}
            >
              <Text
                modifiers={[
                  font({ size: 12, design: 'serif' }),
                  italic(),
                  foregroundStyle(secondary),
                  lineLimit(isLarge ? 3 : 2),
                ]}
              >
                {`“${props.example}”`}
              </Text>
            </VStack>
          ) : null}

          {isLarge && props.definition ? (
            <Text
              modifiers={[
                font({ size: 13, weight: 'regular' }),
                foregroundStyle(secondary),
                lineLimit(4),
              ]}
            >
              {props.definition}
            </Text>
          ) : null}

          <Spacer />
        </>
      ) : (
        <>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 14, weight: 'medium', design: 'serif' }),
              foregroundStyle(secondary),
              lineLimit(3),
            ]}
          >
            {props.emptyHint}
          </Text>
          <Spacer />
        </>
      )}
    </VStack>
  );
};

export const WordOfTheDayWidget = createWidget<WordOfTheDayWidgetProps>(
  'WordOfTheDayWidget',
  WordOfTheDayLayout,
  INITIAL_WORD_PROPS
);

export default WordOfTheDayWidget;
