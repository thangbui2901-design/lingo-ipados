# Lingo — Personal English Vocabulary Studio

> **"Learn English Smarter, Every Day."**

**Lingo** is a private, offline-first personal English vocabulary studio crafted for **iPhone and iPad (iOS / iPadOS 17+)** using **React Native, Expo SDK 58, TypeScript, and Expo Router**.

Built with an **Editorial Modern – Premium Academic** aesthetic (Warm Ivory `#F5F0E8`, Alabaster `#FFFCF7`, Editorial Ink `#191714`, Terracotta `#E88B48`, Soft Accent `#F6DDC7`, Dark Espresso iPad Sidebar `#24221F`, Georgia Serif headlines + SF Pro UI), Lingo operates **100% locally on your device**:

- **No Login / No Register / No User Account**
- **No Backend / No Cloud Database / No Required Internet**
- **Full Data Ownership**: Local Expo SQLite database + portable JSON/CSV Backup & Restore

---

## Core Features

- **Editorial Home Dashboard**: Time-of-day greeting, daily **Word of the Day** (`serenity` + daily rotation with US/UK pronunciation & full detail sheet), Spaced Repetition quick card, animated Daily Goal ring, Quick Access, Recent Vocabulary Trail, and Daily Inspiration quotes.
- **Vocabulary Library**: 54 curated original starter words across 10 topics (`Daily Life`, `Business`, `Education`, `Technology`, `Travel`, `Environment`, `Health`, `Society`, `TOEIC`, `IELTS`), custom topics (`+ New Topic`), real-time search & status filters, iPad Master-Detail **Split View / Grid** toggle, Add/Edit/Delete with duplicate checks, optional custom local pronunciation clips, personal notes, and **CSV / JSON Bulk Import with Preview & Duplicate Protection**.
- **6-Mode Spaced Repetition Review Studio**: Session filters (topic, level, count), **Swipeable 3D Flashcards** (`Again / Hard / Good / Easy` saving `review_history`), **Multiple Choice**, **Listen & Choose**, **Fill in the Blank**, **Match Word & Meaning**, **Difficult Words**, and **Retry Missed Words**.
- **Progress Analytics**: Real SQLite metrics (`Total Words`, `Mastered`, `Review`, `Favorites`, `Streak`, `Daily Average`), 7-day / 30-day Study Activity SVG bar chart, cumulative Vocabulary Growth line chart, Mastery rings, and Vocabulary Mastery by Category.
- **Settings & Portability**: Live Light/Dark/System theme & Reading Text Size (`Compact / Standard / Large`), US/UK accent, Daily Goals, on-device **Local Notifications** (`expo-notifications`), **Backup JSON / Export CSV / Restore JSON**, Cache Cleanup, Reset Progress, and Delete All Data.

---

## Project Architecture

```text
lingo/
├── app.json                    # Expo SDK 58 config (iOS/iPadOS orientation, Split View, Splash, Audio, Local Notifications)
├── eas.json                    # EAS Build profiles (development, preview, production)
├── eslint.config.js            # Expo ESLint Flat Config
├── assets/                     # Branded Lingo app icon (1024x1024), splash icon, adaptive icons
└── src/
    ├── app/                    # Expo Router screens ONLY
    │   ├── _layout.tsx         # Root Stack + GestureHandler + SafeArea + ThemeProvider + StudyStateProvider
    │   ├── index.tsx           # Persistent first-launch onboarding gate
    │   ├── welcome.tsx         # Editorial Welcome + skippable goal personalization
    │   └── (main)/             # Responsive App Shell (5-tab iPhone BottomBar / 5-item Dark iPad Sidebar)
    │       ├── _layout.tsx
    │       ├── home.tsx
    │       ├── vocabulary.tsx
    │       ├── review.tsx
    │       ├── progress.tsx
    │       └── settings.tsx
    ├── theme/                  # Editorial Design System (palette, typography, tokens, motion physics, ThemeContext)
    ├── hooks/                  # useResponsiveLayout, useAppHaptics
    ├── context/                # StudyStateContext (SQLite/Web reactive state)
    ├── database/               # 5-table Expo SQLite schema v2, migrations, repository.ts & repository.web.ts
    ├── data/                   # 54 curated original vocabulary words (10 topics) & editorial quotes
    ├── services/               # speech.ts, mediaStorage.ts, vocabImport.ts, notifications.ts, backupService.ts
    └── components/
        ├── icons/              # SVG Editorial icons + LingoLogo vector mark
        ├── motion/             # EditorialReveal, ScreenTransition, AnimatedHeartButton, AudioWaveformBars, SegmentedControl, EditorialSwitch, FlipFlashcard, EditorialArtwork
        ├── ui/                 # Shared Editorial UI primitives
        ├── navigation/         # ResponsiveShell, ScreenContainer, Dark iPad Sidebar, iPhone BottomTabBar
        ├── vocabulary/         # WordDetailPanel, WordFormSheet, WordImportSheet
        └── review/             # SwipeableFlashcardDeck, MatchPairsGame
```

---

## Setup & Running on Windows 10 / 11

```powershell
# Install dependencies
npm install

# Run TypeScript typecheck & ESLint
npm run typecheck
npm run lint

# Start Expo dev server (Expo Go on iPhone/iPad + Web preview)
npx expo start
```

- **iPhone / iPad (Expo Go)**: Scan the QR code or connect via `exp://<YOUR-PC-IP>:8081` on the same Wi-Fi network.
- **Web Preview**: Open `http://localhost:8081` and resize between `< 768px` (iPhone layout) and `>= 768px` (iPad Dark Sidebar & Split View).

---

## EAS Cloud Build for iOS / iPadOS (No Mac Required)

```powershell
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform ios --profile development
npx eas-cli@latest build --platform ios --profile production
```
