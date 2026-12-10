# Underline 📖

A reading-quote archive — collect the good lines you find while reading, and let AI turn them into ready-to-post Instagram card copy.

## Why I built it

A good line found in a book usually ends up scattered across a notes app or a photo, and sharing it on Instagram later means retyping it and hand-crafting a hook line, source citation, and hashtags every single time. Underline exists to cut that process down. Save a quote along with its book and page, and the app can group quotes by theme and generate several card-copy drafts (hook + quote + comment + hashtags) at once — just copy and paste. It's built as a PWA with an Electron desktop build so the same account stays in sync in real time between phone and laptop, since reading happens mostly on the phone and polishing the card copy happens mostly on the laptop.

## Features

- **Collect** — save quotes you find in books by typing or pasting them, recorded with book title and page number.
- **Library** — browse and search saved quotes grouped by book.
- **Studio** — group saved quotes by theme and generate multiple card-copy drafts, each made of a hook line + verbatim quote with source + comment + hashtags. Copy and paste straight into Instagram.

Because it's a Next.js PWA, the same account stays synced in real time whether you're on your phone (added to the home screen) or your laptop (browser or the Electron app).

## Tech stack

- Next.js (App Router) + Tailwind CSS — mobile-first responsive PWA
- Firebase — Google sign-in (Auth) + Firestore (storing and syncing quotes/books/drafts)
- OpenAI API — card-copy generation via `/api/compose`; the key is only ever used server-side
- Electron — desktop build for macOS (a self-contained .app with the Next server bundled inside)

## Setup

### 1. Create a Firebase project

1. Create a new project in the [Firebase console](https://console.firebase.google.com)
2. Enable **Authentication → Sign-in method → Google**
3. Create a **Firestore Database** (production mode) → paste the contents of `firestore.rules` into the Rules tab
4. **Project settings → General → Your apps → Add web app** → copy the `firebaseConfig` values

### 2. Environment variables

Fill these into a `.env.local` file:

```bash
OPENAI_API_KEY=sk-...            # https://platform.openai.com/api-keys
OPENAI_MODEL=gpt-5-mini          # defaults to gpt-5-mini if left blank

NEXT_PUBLIC_FIREBASE_API_KEY=...             # copied from firebaseConfig
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

### 3. Run it

```bash
npm install
npm run dev
```

To test on your phone, visit `http://<mac-ip>:3000` on the same Wi-Fi network and add it to your home screen.
(Camera/clipboard access needs HTTPS, so for real use a Vercel deployment is recommended.)

### 3.1 Desktop app (Electron)

```bash
# dev: runs the Next dev server alongside the Electron window
npm run electron:dev

# package: produces dist/mac-arm64/Underline.app and a .dmg
npm run electron:build
```

- The packaged app bundles the Next server inside it, so it runs standalone with no separate deployment needed.
- `.env.local` is bundled into the app at build time, so **changing a key means running `electron:build` again**.
- Since the app is ad-hoc signed for personal use, the first launch may need right-click → Open to get past Gatekeeper.

### 4. Deploy (Vercel)

1. Push to GitHub, then import the repo on [Vercel](https://vercel.com)
2. Register the same environment variables as `.env.local` in the Vercel project settings
3. In the Firebase console → Authentication → Settings → **Authorized domains**, add your `*.vercel.app` domain

## Data model (Firestore)

```
users/{uid}/books/{id}    — title, author, createdAt
users/{uid}/quotes/{id}   — text, bookId, bookTitle, author, page, createdAt
users/{uid}/drafts/{id}   — themes[] (generated card-copy drafts), createdAt
```

## Icon

Edit `assets/icon.svg` and run `npm run icons` to regenerate the favicon, PWA icons, and macOS app icon all at once.

## Ideas not yet built

- Book search autocomplete (Aladin/Kakao book APIs)
- iOS packaging via Capacitor
- Photo OCR capture (photograph a book page with the camera → extract quotes; an implementation exists in the git history)
- A saved tone profile that learns the user's own writing style
