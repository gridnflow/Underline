# Underline 📖

독서 기록 아카이브 — 책을 읽다 만난 좋은 문장을 모아두면, AI가 조합해서 인스타그램 카드에 쓸 문구를 만들어주는 앱.

- **수집** — 책 페이지를 카메라로 찍으면 AI가 텍스트를 추출(OCR). 직접 입력·붙여넣기도 가능.
- **서재** — 저장한 문장을 책별로 모아보고 검색.
- **스튜디오** — 모아둔 문장을 테마별로 묶고, 후킹 문장 + 인용(원문 그대로, 출처 표기) + 코멘트 + 해시태그로 구성된 카드 문구를 여러 안으로 생성. 복사해서 인스타그램에 붙여넣기.

Next.js PWA라서 폰(홈 화면에 추가)과 맥북(브라우저 또는 Electron 앱)에서 같은 계정으로 실시간 동기화됩니다.

## 테크스택

- Next.js (App Router) + Tailwind CSS — 모바일 우선 반응형 PWA
- Firebase — Google 로그인(Auth) + Firestore(문장/책/보관함 저장·동기화)
- OpenAI API — 사진 OCR(`/api/extract`) + 카드 문구 생성(`/api/compose`). 키는 서버 라우트에서만 사용.
- Electron — 맥북용 데스크톱 앱 (Next 서버를 앱 안에 내장한 자립형 .app)

## 셋업

### 1. Firebase 프로젝트 만들기

1. [Firebase 콘솔](https://console.firebase.google.com)에서 새 프로젝트 생성
2. **Authentication → 로그인 방법 → Google** 사용 설정
3. **Firestore Database** 생성 (프로덕션 모드) → 규칙 탭에 `firestore.rules` 내용 붙여넣기
4. **프로젝트 설정 → 일반 → 내 앱 → 웹 앱 추가** → `firebaseConfig` 값 복사

### 2. 환경 변수

`.env.local` 파일에 키를 채워넣으세요:

```bash
OPENAI_API_KEY=sk-...            # https://platform.openai.com/api-keys
OPENAI_MODEL=gpt-5-mini          # 비우면 gpt-5-mini

NEXT_PUBLIC_FIREBASE_API_KEY=...             # firebaseConfig에서 복사
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

### 3. 실행

```bash
npm install
npm run dev
```

폰에서 테스트하려면 같은 와이파이에서 `http://<맥 IP>:3000` 접속 후 "홈 화면에 추가".
(카메라·클립보드는 HTTPS가 필요하므로 실사용은 Vercel 배포를 권장)

### 3-1. 맥북 앱 (Electron)

```bash
# 개발: Next 개발 서버 + Electron 창을 같이 띄움
npm run electron:dev

# 패키징: dist/mac-arm64/Underline.app 및 .dmg 생성
npm run electron:build
```

- 패키징된 앱은 Next 서버를 내장하고 있어서 별도 배포 없이 단독으로 동작합니다.
- `.env.local`이 앱 안에 함께 번들되므로, **키를 바꾸면 다시 `electron:build`** 해야 합니다.
- 앱은 개인용(ad-hoc 서명)이라 처음 실행 시 우클릭 → 열기로 Gatekeeper를 통과시켜야 할 수 있습니다.

### 4. 배포 (Vercel)

1. GitHub에 푸시 후 [Vercel](https://vercel.com)에서 import
2. 환경 변수(.env.local과 동일)를 Vercel 프로젝트 설정에 등록
3. Firebase 콘솔 → Authentication → 설정 → **승인된 도메인**에 `*.vercel.app` 도메인 추가

## 데이터 구조 (Firestore)

```
users/{uid}/books/{id}    — title, author, createdAt
users/{uid}/quotes/{id}   — text, bookId, bookTitle, author, page, createdAt
users/{uid}/drafts/{id}   — themes[](생성된 카드 문구), createdAt
```

## 아이콘

`assets/icon.svg`를 수정한 뒤 `npm run icons`를 실행하면 파비콘·PWA·맥 앱 아이콘이 전부 다시 생성됩니다.

## 남은 아이디어

- 책 검색 자동완성 (알라딘/카카오 책 API)
- iOS 앱 패키징 (Capacitor)
- iOS 단축어로 앱 안 열고 사진 → 수집
- 톤 프로필 저장 (내 말투 학습)
