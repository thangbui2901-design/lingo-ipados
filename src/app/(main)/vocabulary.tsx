import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { LingoIcon } from '@/components/icons';
import { SegmentedControl } from '@/components/motion';
import {
  ScreenContainer,
  useDictionary,
  useSpotlightSearch,
} from '@/components/navigation';
import {
  BottomSheet,
  Card,
  ConfirmationDialog,
  EmptyState,
  IconButton,
  LoadingState,
  PrimaryButton,
  SearchField,
  WordCard,
} from '@/components/ui';
import {
  EditorialBookCard,
  getBookTheme,
  NewBookShelfCard,
} from '@/components/vocabulary/EditorialBookCard';
import { WordDetailPanel } from '@/components/vocabulary/WordDetailPanel';
import {
  WordFormSheet,
  type WordFormValues,
} from '@/components/vocabulary/WordFormSheet';
import { WordImportSheet } from '@/components/vocabulary/WordImportSheet';
import { useStudyState } from '@/context';
import type { EditorialWordRecord } from '@/data/editorialStarterData';
import { useAppHaptics, useResponsiveLayout } from '@/hooks';
import { useI18n, type TranslationKey } from '@/i18n';
import { deleteLocalMediaFile } from '@/services/mediaStorage';
import { speakEnglish } from '@/services/speech';
import type { ParsedImportWord } from '@/services/vocabImport';
import { useTheme } from '@/theme';
import type { VocabularyCategory } from '@/types';

const STATUS_KEYS: { id: string; labelKey: TranslationKey }[] = [
  { id: 'All', labelKey: 'all' },
  { id: 'New', labelKey: 'newStatus' },
  { id: 'Learning', labelKey: 'learningStatus' },
  { id: 'Review', labelKey: 'reviewStatus' },
  { id: 'Mastered', labelKey: 'masteredStatus' },
  { id: 'Favorites', labelKey: 'favorites' },
];

const VIEW_MODES = [
  { value: 'split', label: 'Split' },
  { value: 'grid', label: 'Grid' },
] as const;

type ViewMode = (typeof VIEW_MODES)[number]['value'];

function BookViewTransition({
  mode,
  children,
}: {
  mode: 'shelf' | 'book';
  children: React.ReactNode;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(0);
    progress.set(
      withSpring(1, {
        damping: 24,
        stiffness: 270,
        mass: 0.75,
      })
    );
  }, [progress]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (mode === 'book') {
      return {
        opacity: interpolate(p, [0, 0.35, 1], [0.2, 0.94, 1]),
        transform: [
          { perspective: 1100 },
          { translateX: interpolate(p, [0, 1], [28, 0]) },
          { scale: interpolate(p, [0, 1], [0.95, 1]) },
          { rotateY: `${interpolate(p, [0, 1], [-6, 0])}deg` },
        ],
      };
    }
    return {
      opacity: interpolate(p, [0, 0.35, 1], [0.3, 0.95, 1]),
      transform: [{ translateX: interpolate(p, [0, 1], [-18, 0]) }],
    };
  });

  return <Animated.View style={animStyle}>{children}</Animated.View>;
}

export default function VocabularyScreen() {
  const { colors, typography, radius, subtleShadow } = useTheme();
  const { isTablet, canSplitDetail, width } = useResponsiveLayout();
  const haptics = useAppHaptics();
  const { t } = useI18n();
  const { openSpotlight } = useSpotlightSearch();
  const { openDictionary } = useDictionary();
  const {
    isReady,
    words,
    categories,
    reviewHistory,
    settings,
    pendingOpenBookId,
    setPendingOpenBookId,
    toggleFavoriteWord,
    setWordStatus,
    updateWordNote,
    addNewWord,
    editWord,
    removeWord,
    addCustomCategory,
    removeCategory,
  } = useStudyState();

  const [openBookId, setOpenBookId] = useState<number | null>(null);
  const [bookSearch, setBookSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [selectedWordId, setSelectedWordId] = useState<number>(1);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Add / Edit Word Sheet
  const [wordFormOpen, setWordFormOpen] = useState(false);
  const [editingWord, setEditingWord] = useState<EditorialWordRecord | null>(null);

  // Delete Word & Delete Book Confirmations
  const [wordToDelete, setWordToDelete] = useState<EditorialWordRecord | null>(null);
  const [bookToDelete, setBookToDelete] = useState<VocabularyCategory | null>(null);

  // Import CSV / JSON Sheet
  const [importSheetOpen, setImportSheetOpen] = useState(false);

  // Create New Book Folder Sheet
  const [createBookOpen, setCreateBookOpen] = useState(false);
  const [newBookName, setNewBookName] = useState('');
  const [newBookDesc, setNewBookDesc] = useState('');
  const [bookError, setBookError] = useState<string | null>(null);

  // Support jumping directly into a book folder from macOS Spotlight search
  const effectiveOpenBookId = pendingOpenBookId ?? openBookId;

  const openBookIndex = useMemo(() => {
    if (effectiveOpenBookId === null) return -1;
    return categories.findIndex((c) => c.id === effectiveOpenBookId);
  }, [categories, effectiveOpenBookId]);

  const openBook = openBookIndex >= 0 ? categories[openBookIndex] : null;

  const wordsRef = useRef(words);
  const categoriesRef = useRef(categories);
  const accentRef = useRef(settings.pronunciationAccent);
  useEffect(() => {
    wordsRef.current = words;
    categoriesRef.current = categories;
    accentRef.current = settings.pronunciationAccent;
  }, [categories, settings.pronunciationAccent, words]);

  const { bookCounts, bookMasteredCounts } = useMemo(() => {
    const counts = new Map<number, number>();
    const mastered = new Map<number, number>();
    const nameToId = new Map<string, number>();
    for (const c of categories) {
      counts.set(c.id, 0);
      mastered.set(c.id, 0);
      nameToId.set(c.name, c.id);
    }
    for (const w of words) {
      const targetId =
        w.categoryId ??
        (w.categoryName ? nameToId.get(w.categoryName) : undefined) ??
        null;
      if (targetId !== null) {
        counts.set(targetId, (counts.get(targetId) ?? 0) + 1);
        if (w.learningStatus === 'mastered') {
          mastered.set(targetId, (mastered.get(targetId) ?? 0) + 1);
        }
      }
    }
    return { bookCounts: counts, bookMasteredCounts: mastered };
  }, [categories, words]);

  const openBookAllWords = useMemo(() => {
    if (!openBook) return [];
    return words.filter(
      (w) => w.categoryId === openBook.id || w.categoryName === openBook.name
    );
  }, [openBook, words]);

  const filteredBookWords = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return openBookAllWords.filter((item) => {
      if (statusFilter === 'Favorites' && !item.isFavorite) return false;
      if (
        statusFilter !== 'All' &&
        statusFilter !== 'Favorites' &&
        item.learningStatus !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.phonetic.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q)
      );
    });
  }, [bookSearch, openBookAllWords, statusFilter]);

  const activeWord = useMemo(() => {
    const pool = openBook ? filteredBookWords : words;
    return (
      pool.find((w) => w.id === selectedWordId) ??
      words.find((w) => w.id === selectedWordId) ??
      pool[0] ??
      null
    );
  }, [filteredBookWords, openBook, selectedWordId, words]);

  const activeWordLatestReview = useMemo(() => {
    if (!activeWord) return null;
    return reviewHistory.find((r) => r.wordId === activeWord.id) ?? null;
  }, [activeWord, reviewHistory]);

  const useSplitView = canSplitDetail && viewMode === 'split';
  const useGridView = isTablet && viewMode === 'grid';
  const bookCardWidth =
    width >= 1160 ? '23.4%' : width >= 768 ? '31.6%' : '47.8%';
  const bookCardWidthStyle = useMemo(
    () => ({ width: bookCardWidth }) as const,
    [bookCardWidth]
  );

  const handleOpenBook = useCallback(
    (bookId: number) => {
      setBookSearch('');
      setStatusFilter('All');
      setPendingOpenBookId(null);
      setOpenBookId(bookId);
    },
    [setPendingOpenBookId]
  );

  const handleRequestDeleteBook = useCallback((bookId: number) => {
    const target = categoriesRef.current.find((c) => c.id === bookId);
    if (target) setBookToDelete(target);
  }, []);

  const handleOpenCreateBook = useCallback(() => {
    setBookError(null);
    setCreateBookOpen(true);
  }, []);

  const handleBackToShelf = useCallback(() => {
    haptics.selection();
    setPendingOpenBookId(null);
    setOpenBookId(null);
    setMobileDetailOpen(false);
  }, [haptics, setPendingOpenBookId]);

  const isBookOpen = openBook !== null;
  const handleSelectWord = useCallback(
    (wordId: number) => {
      setSelectedWordId(wordId);
      if (!isBookOpen || !useSplitView) {
        setMobileDetailOpen(true);
      }
    },
    [isBookOpen, useSplitView]
  );

  const handlePlayWordAudio = useCallback((wordText: string) => {
    speakEnglish(wordText, { accent: accentRef.current });
  }, []);

  const handleRequestDeleteWord = useCallback((wordId: number) => {
    const target = wordsRef.current.find((w) => w.id === wordId);
    if (target) setWordToDelete(target);
  }, []);

  const handleWordFormSubmit = async (values: WordFormValues) => {
    if (editingWord) {
      const duplicate = words.some(
        (w) =>
          w.id !== editingWord.id &&
          w.word.toLowerCase() === values.word.trim().toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `"${values.word.trim()}" already exists in your library.`,
        };
      }
      const cat = categories.find((c) => c.name === values.categoryName);
      const updated = await editWord(editingWord.id, {
        word: values.word,
        phonetic: values.phonetic,
        partOfSpeech: values.partOfSpeech,
        meaning: values.meaning,
        definition: values.definition,
        example: values.example,
        synonyms: values.synonyms,
        antonyms: values.antonyms,
        wordFamily: values.wordFamily,
        collocations: values.collocations,
        categoryId: cat?.id ?? editingWord.categoryId,
        level: values.level,
        notes: values.notes,
        audioUri: values.audioUri,
      });
      if (!updated) {
        return { ok: false, error: 'Could not update word.' };
      }
      return { ok: true };
    }

    const res = await addNewWord({
      word: values.word,
      phonetic: values.phonetic,
      partOfSpeech: values.partOfSpeech,
      meaning: values.meaning,
      definition: values.definition,
      example: values.example,
      synonyms: values.synonyms,
      antonyms: values.antonyms,
      wordFamily: values.wordFamily,
      collocations: values.collocations,
      categoryName: values.categoryName || openBook?.name || 'Daily Life',
      level: values.level,
      notes: values.notes,
    });
    if (res.ok && res.created) {
      if (values.audioUri) {
        await editWord(res.created.id, { audioUri: values.audioUri });
      }
      setSelectedWordId(res.created.id);
    }
    return { ok: res.ok, error: res.error };
  };

  const handleConfirmDeleteWord = async () => {
    if (!wordToDelete) return;
    deleteLocalMediaFile(wordToDelete.audioUri);
    await removeWord(wordToDelete.id);
    setWordToDelete(null);
    setMobileDetailOpen(false);
  };

  const handleConfirmDeleteBook = async () => {
    if (!bookToDelete) return;
    const deletingId = bookToDelete.id;
    await removeCategory(deletingId);
    setBookToDelete(null);
    if (effectiveOpenBookId === deletingId) {
      setPendingOpenBookId(null);
      setOpenBookId(null);
      setMobileDetailOpen(false);
    }
  };

  const handleConfirmBulkImport = async (rows: ParsedImportWord[]) => {
    let imported = 0;
    let skipped = 0;
    for (const row of rows) {
      const res = await addNewWord({
        word: row.word,
        phonetic: row.phonetic,
        partOfSpeech: row.partOfSpeech,
        meaning: row.meaning,
        definition: row.definition,
        example: row.example,
        synonyms: row.synonyms,
        antonyms: row.antonyms,
        categoryName: openBook?.name ?? row.categoryName,
        level: row.level,
        notes: row.notes,
      });
      if (res.ok) imported += 1;
      else skipped += 1;
    }
    return { imported, skipped };
  };

  const handleCreateBook = async () => {
    const res = await addCustomCategory(newBookName, newBookDesc);
    if (!res.ok) {
      setBookError(res.error ?? 'Unable to create book.');
      return;
    }
    setNewBookName('');
    setNewBookDesc('');
    setBookError(null);
    setCreateBookOpen(false);
    if (res.created) {
      handleOpenBook(res.created.id);
    }
  };

  if (!isReady) {
    return (
      <ScreenContainer>
        <LoadingState label={t('loadingLingo')} />
      </ScreenContainer>
    );
  }

  const openBookTheme = getBookTheme(Math.max(0, openBookIndex));
  const deleteBookWordCount = bookToDelete ? bookCounts.get(bookToDelete.id) ?? 0 : 0;

  return (
    <ScreenContainer>
      {openBook === null ? (
        /* ============================================================== */
        /* VIEW 1: SIMPLE EDITORIAL BOOKSHELF                             */
        /* ============================================================== */
        <BookViewTransition key="bookshelf-view" mode="shelf">
          <View style={styles.headerRow}>
            <View style={styles.titleBlock}>
              <View style={styles.titleRow}>
                <Text
                  style={[
                    isTablet ? typography.displayLarge : typography.h1,
                    { color: colors.primaryText },
                  ]}
                >
                  {t('bookshelfTitle')}
                </Text>
                <View
                  style={[
                    styles.countPill,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderRadius: radius.pill,
                    },
                  ]}
                >
                  <Text style={[typography.caption, { color: colors.secondaryText }]}>
                    {categories.length}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.headerActions}>
              <IconButton
                icon="bookOpen"
                variant="surface"
                size="sm"
                iconColor={colors.accentText}
                onPress={() => openDictionary()}
                accessibilityLabel={t('dictionary')}
              />
              <IconButton
                icon="search"
                variant="surface"
                size="sm"
                onPress={openSpotlight}
                accessibilityLabel={t('search')}
              />
              <PrimaryButton
                label={t('newBook')}
                size="sm"
                leftIcon="plus"
                onPress={() => {
                  setBookError(null);
                  setCreateBookOpen(true);
                }}
              />
            </View>
          </View>

          {/* macOS Spotlight Search Trigger Bar */}
          <Pressable
            onPress={() => {
              haptics.selection();
              openSpotlight();
            }}
            accessibilityRole="button"
            accessibilityLabel={t('searchShelfPlaceholder')}
            style={({ pressed }) => [
              styles.spotlightTrigger,
              subtleShadow,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.lg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <LingoIcon name="search" size={17} color={colors.secondaryText} />
            <Text
              style={[
                typography.bodySmall,
                { color: colors.tertiaryText, flex: 1 },
              ]}
              numberOfLines={1}
            >
              {t('spotlightPlaceholder')}
            </Text>
          </Pressable>

          {/* Simple Book Folders Grid */}
          <View style={styles.booksGrid}>
            {categories.map((book, idx) => (
              <EditorialBookCard
                key={book.id}
                bookId={book.id}
                title={book.name}
                wordCount={bookCounts.get(book.id) ?? 0}
                masteredCount={bookMasteredCounts.get(book.id) ?? 0}
                wordsLabel={t('words')}
                themeIndex={idx}
                onPressBook={handleOpenBook}
                onDeleteBook={handleRequestDeleteBook}
                style={bookCardWidthStyle}
              />
            ))}

            <NewBookShelfCard
              label={t('newBook')}
              onPress={handleOpenCreateBook}
              style={bookCardWidthStyle}
            />
          </View>
        </BookViewTransition>
      ) : (
        /* ============================================================== */
        /* VIEW 2: OPENED BOOK FOLDER (SWIPE LEFT ON WORDS TO DELETE)     */
        /* ============================================================== */
        <BookViewTransition key={`book-view-${openBook.id}`} mode="book">
          <View style={styles.openedHeaderRow}>
            <Pressable
              onPress={handleBackToShelf}
              accessibilityRole="button"
              accessibilityLabel={t('backToShelf')}
              style={({ pressed }) => [
                styles.backPill,
                subtleShadow,
                {
                  backgroundColor: colors.surface,
                  borderRadius: radius.pill,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <LingoIcon
                name="chevronLeft"
                size={17}
                color={colors.primaryText}
              />
              <Text style={[typography.buttonSmall, { color: colors.primaryText }]}>
                {t('backToShelf')}
              </Text>
            </Pressable>

            <View style={styles.headerActions}>
              <IconButton
                icon="trash"
                variant="surface"
                size="sm"
                iconColor={colors.error}
                onPress={() => setBookToDelete(openBook)}
                accessibilityLabel={`${t('deleteBookTitle')} ${openBook.name}`}
              />
              <IconButton
                icon="upload"
                variant="surface"
                size="sm"
                onPress={() => setImportSheetOpen(true)}
                accessibilityLabel="Import words"
              />
              <PrimaryButton
                label={t('addWord')}
                size="sm"
                leftIcon="plus"
                onPress={() => {
                  setEditingWord(null);
                  setWordFormOpen(true);
                }}
              />
            </View>
          </View>

          <View style={styles.bookHeroRow}>
            <View
              style={[
                styles.bookMiniSpine,
                { backgroundColor: openBookTheme.cover },
              ]}
            />
            <View style={styles.bookHeroCopy}>
              <View style={styles.titleRow}>
                <Text
                  style={[
                    isTablet ? typography.displayLarge : typography.h1,
                    { color: colors.primaryText },
                  ]}
                  numberOfLines={1}
                >
                  {openBook.name}
                </Text>
                <View
                  style={[
                    styles.countPill,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderRadius: radius.pill,
                    },
                  ]}
                >
                  <Text style={[typography.caption, { color: colors.secondaryText }]}>
                    {filteredBookWords.length}
                  </Text>
                </View>
              </View>
              {openBook.description ? (
                <Text
                  style={[typography.caption, { color: colors.secondaryText, marginTop: 2 }]}
                  numberOfLines={1}
                >
                  {openBook.description}
                </Text>
              ) : null}
            </View>
          </View>

          {openBookAllWords.length > 0 && (
            <>
              <View style={styles.searchToolbar}>
                <SearchField
                  value={bookSearch}
                  onChangeText={setBookSearch}
                  placeholder={t('searchBookWordsPlaceholder')}
                  style={styles.searchFlex}
                />
                {canSplitDetail && (
                  <SegmentedControl
                    options={VIEW_MODES}
                    value={viewMode}
                    onChange={setViewMode}
                    style={styles.viewModeToggle}
                  />
                )}
              </View>

              <View style={styles.filterStrip}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.tabRow}
                >
                  {STATUS_KEYS.map((item) => {
                    const active = statusFilter === item.id;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => {
                          haptics.selection();
                          setStatusFilter(item.id);
                        }}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        style={[
                          styles.statusTab,
                          {
                            backgroundColor: active
                              ? colors.softAccent
                              : 'transparent',
                            borderRadius: radius.pill,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typography.buttonSmall,
                            {
                              color: active
                                ? colors.accentText
                                : colors.secondaryText,
                              fontWeight: active ? '700' : '500',
                            },
                          ]}
                        >
                          {t(item.labelKey)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </>
          )}

          <View
            style={[
              styles.splitLayout,
              useSplitView && openBookAllWords.length > 0
                ? styles.splitRow
                : styles.splitColumn,
            ]}
          >
            <View
              style={
                useSplitView && openBookAllWords.length > 0
                  ? styles.listPane
                  : undefined
              }
            >
              {openBookAllWords.length === 0 ? (
                <Card>
                  <EmptyState
                    icon="bookOpen"
                    title={t('emptyBookTitle')}
                    description={t('emptyBookDesc')}
                    actionLabel={t('addFirstWord')}
                    onActionPress={() => {
                      setEditingWord(null);
                      setWordFormOpen(true);
                    }}
                  />
                </Card>
              ) : filteredBookWords.length === 0 ? (
                <Card>
                  <EmptyState
                    icon="vocabulary"
                    title={t('noMatchingWords')}
                    description={t('noMatchingWordsDesc')}
                    actionLabel={t('resetFilters')}
                    onActionPress={() => {
                      setBookSearch('');
                      setStatusFilter('All');
                    }}
                  />
                </Card>
              ) : (
                <View style={useGridView ? styles.wordGrid : styles.wordList}>
                  {filteredBookWords.map((item) => (
                    <View
                      key={item.id}
                      style={useGridView ? styles.gridItem : undefined}
                    >
                      <WordCard
                        wordId={item.id}
                        word={item.word}
                        phonetic={item.phonetic}
                        partOfSpeech={item.partOfSpeech}
                        meaning={item.meaning}
                        status={item.learningStatus}
                        isFavorite={item.isFavorite}
                        selected={useSplitView && activeWord?.id === item.id}
                        deleteLabel={t('delete')}
                        onPressWord={handleSelectWord}
                        onPlayWord={handlePlayWordAudio}
                        onToggleFavoriteWord={toggleFavoriteWord}
                        onDeleteWord={handleRequestDeleteWord}
                      />
                    </View>
                  ))}
                </View>
              )}
            </View>

            {useSplitView && openBookAllWords.length > 0 && (
              <View style={styles.detailPane}>
                <Card>
                  {activeWord ? (
                    <WordDetailPanel
                      word={activeWord}
                      latestReview={activeWordLatestReview}
                      onToggleFavorite={() => toggleFavoriteWord(activeWord.id)}
                      onChangeStatus={(nextStatus) =>
                        setWordStatus(activeWord.id, nextStatus)
                      }
                      onUpdateNote={(note) => updateWordNote(activeWord.id, note)}
                      onEditPress={() => {
                        setEditingWord(activeWord);
                        setWordFormOpen(true);
                      }}
                      onDeletePress={() => setWordToDelete(activeWord)}
                    />
                  ) : (
                    <EmptyState
                      icon="bookOpen"
                      title={t('selectWordTitle')}
                      description={t('selectWordDesc')}
                    />
                  )}
                </Card>
              </View>
            )}
          </View>
        </BookViewTransition>
      )}

      {/* Mobile Word Detail Sheet */}
      <BottomSheet
        visible={(!openBook || !useSplitView) && mobileDetailOpen && activeWord !== null}
        onClose={() => setMobileDetailOpen(false)}
        title={activeWord?.word}
        subtitle={
          activeWord ? `${activeWord.phonetic} · ${activeWord.partOfSpeech}` : undefined
        }
        maxWidth={640}
      >
        {activeWord && (
          <WordDetailPanel
            word={activeWord}
            latestReview={activeWordLatestReview}
            onToggleFavorite={() => toggleFavoriteWord(activeWord.id)}
            onChangeStatus={(nextStatus) =>
              setWordStatus(activeWord.id, nextStatus)
            }
            onUpdateNote={(note) => updateWordNote(activeWord.id, note)}
            onEditPress={() => {
              setMobileDetailOpen(false);
              setEditingWord(activeWord);
              setWordFormOpen(true);
            }}
            onDeletePress={() => setWordToDelete(activeWord)}
          />
        )}
      </BottomSheet>

      {/* Add / Edit Word Sheet */}
      <WordFormSheet
        visible={wordFormOpen}
        editingWord={editingWord}
        defaultCategoryName={openBook?.name}
        categories={categories}
        onClose={() => {
          setWordFormOpen(false);
          setEditingWord(null);
        }}
        onSubmit={handleWordFormSubmit}
      />

      {/* Bulk Import Sheet */}
      <WordImportSheet
        visible={importSheetOpen}
        existingWords={words.map((w) => w.word)}
        onClose={() => setImportSheetOpen(false)}
        onConfirmImport={handleConfirmBulkImport}
      />

      {/* Create New Word Book Sheet */}
      <BottomSheet
        visible={createBookOpen}
        onClose={() => setCreateBookOpen(false)}
        title={t('createNewBookTitle')}
        subtitle={t('createNewBookSubtitle')}
      >
        <View style={styles.catStack}>
          {bookError && (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.softError, borderRadius: radius.md },
              ]}
            >
              <Text style={[typography.bodySmall, { color: colors.error }]}>
                {bookError}
              </Text>
            </View>
          )}
          <TextInput
            value={newBookName}
            onChangeText={setNewBookName}
            placeholder={t('bookNamePlaceholder')}
            placeholderTextColor={colors.tertiaryText}
            autoFocus
            onSubmitEditing={handleCreateBook}
            style={[
              styles.input,
              typography.body,
              {
                color: colors.primaryText,
                backgroundColor: colors.surfaceSubtle,
                borderRadius: radius.md,
              },
            ]}
          />
          <TextInput
            value={newBookDesc}
            onChangeText={setNewBookDesc}
            placeholder={t('bookDescPlaceholder')}
            placeholderTextColor={colors.tertiaryText}
            style={[
              styles.input,
              typography.body,
              {
                color: colors.primaryText,
                backgroundColor: colors.surfaceSubtle,
                borderRadius: radius.md,
              },
            ]}
          />
          <PrimaryButton
            label={t('createBook')}
            fullWidth
            onPress={handleCreateBook}
          />
        </View>
      </BottomSheet>

      {/* Delete Word Confirmation Dialog */}
      <ConfirmationDialog
        visible={wordToDelete !== null}
        title={`${t('delete')} "${wordToDelete?.word ?? ''}"?`}
        message={t('deleteWordConfirm')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        destructive
        onCancel={() => setWordToDelete(null)}
        onConfirm={handleConfirmDeleteWord}
      />

      {/* Delete Book Folder Confirmation Dialog */}
      <ConfirmationDialog
        visible={bookToDelete !== null}
        title={`${t('deleteBookTitle')} "${bookToDelete?.name ?? ''}"?`}
        message={`${t('deleteBookConfirm')} (${deleteBookWordCount} ${t('words')})`}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        destructive
        onCancel={() => setBookToDelete(null)}
        onConfirm={handleConfirmDeleteBook}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  spotlightTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 13,
    gap: 10,
    marginBottom: 18,
  },
  booksGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  openedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 10,
    paddingRight: 14,
    paddingVertical: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bookHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  bookMiniSpine: {
    width: 6,
    height: 36,
    borderRadius: 3,
  },
  bookHeroCopy: {
    flex: 1,
    minWidth: 0,
  },
  searchToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  searchFlex: {
    flex: 1,
  },
  viewModeToggle: {
    width: 148,
  },
  filterStrip: {
    marginBottom: 14,
  },
  tabRow: {
    alignItems: 'center',
    gap: 6,
    paddingRight: 12,
  },
  statusTab: {
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  splitLayout: {
    gap: 16,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  splitColumn: {
    flexDirection: 'column',
  },
  listPane: {
    flex: 0.88,
  },
  detailPane: {
    flex: 1.18,
  },
  wordList: {
    gap: 10,
  },
  wordGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  gridItem: {
    width: '48.8%',
  },
  catStack: {
    gap: 12,
  },
  errorBox: {
    padding: 12,
  },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
});
