# DailyStreak

![DailyStreak](docs/screenshots/dailystreak.png)

A daily study check-in app that turns AP Computer Science review into a habit: one tap to check in, one lesson per day, and streaks that keep you coming back.

Built with Expo, it runs on **iOS** and the **web** from a single TypeScript codebase, with Supabase handling accounts and cloud-synced check-in history.

## Features

- **Daily check-in** — a one-tap button with instant feedback
- **Streak tracking** — Duolingo-style: if today is still unchecked, yesterday keeps your streak alive
- **Contribution calendar** — a GitHub-style heat map of the last 12 weeks, with today highlighted
- **Daily lesson** — knowledge cards with a short quiz and instant explanations, rotating daily per course
- **Multi-course framework** — any AP course or subject plugs in via the course registry (AP CSA / CSP / Calculus AB included)
- **i18n** — full UI + lesson content in **中文 / English / Español**: device language detected on first launch, switchable in Profile, persisted locally
- **Cloud sync** — email sign-up; history follows you across devices
- **Stats** — total check-ins and current streak at a glance
- **Accessibility-minded** — visible focus rings, `prefers-reduced-motion` support, screen-reader labels, polite live regions for feedback

## Tech Stack

| Layer | Choice |
|---|---|
| Cross-platform | [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/) (React Native 0.86 + TypeScript) |
| Navigation | expo-router (file-based routing, classic tabs) |
| i18n | Custom typed dictionaries (`src/i18n/`) + `expo-localization` for device detection |
| Backend | [Supabase](https://supabase.com) — Auth, Postgres, Row Level Security |
| Session storage | AsyncStorage (persisted auth session) |

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- (iOS) the [Expo Go](https://expo.dev/go) app on your iPhone, on the same Wi-Fi as your machine

### 1. Install

```bash
npm install
```

### 2. Configure Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run everything in [`supabase/schema.sql`](supabase/schema.sql). It creates the `profiles` and `checkins` tables, enables row-level security, and adds a trigger that seeds a profile on sign-up.
3. Optional but recommended: under **Authentication → Sign In / Up → Email**, turn off **Confirm email** so sign-ups are immediate.
4. Copy the **Project URL** and **anon public key** from **Project Settings → API** into `.env`:

```bash
cp .env.example .env
```

### 3. Run

```bash
# Web — open http://localhost:8081
npm run web

# iOS — scan the QR code with Expo Go
npm start
```

## Project Structure

```
src/
├── app/
│   ├── _layout.tsx          # Root layout: I18nProvider + session gate (auth vs. tabs)
│   ├── auth.tsx             # Sign in / sign up
│   └── (tabs)/
│       ├── _layout.tsx      # Bottom tabs: check-in / study / profile
│       ├── index.tsx        # Check-in home (streak, calendar, stats)
│       ├── study.tsx        # Daily lesson + quiz
│       └── profile.tsx      # Profile, stats, language switcher, sign out
├── components/              # Sidebar, streak calendar
├── i18n/                    # Typed dictionaries (zh/en/es), course-content overlays, provider
├── data/courses.ts          # Course registry + lesson libraries (the framework core)
├── hooks/                   # useSessionUser, useTheme, …
└── lib/                     # Supabase client, check-in & streak logic, i18n error helpers
supabase/schema.sql          # Database schema (run in the SQL Editor)
```

## Internationalization

DailyStreak ships three locales: **中文 (zh, base)**, **English (en)**, and **Español (es)**.

- `src/i18n/locales/{zh,en,es}.ts` — UI strings. zh defines the key set; en/es are typed against it, so a missing or extra key fails `tsc`.
- `src/i18n/content/{en,es}.ts` — translations of course content (lesson bodies, questions, options, explanations, skills, course descriptions). The Chinese text in `courses.ts` is the fallback whenever an overlay entry is missing.
- `src/i18n/context.tsx` — `I18nProvider` + `useI18n()` (`t`, `locale`, `setLocale`, `formatDate`). Device language is detected via `expo-localization` on first launch; the manual choice from **Profile → Language** is persisted to AsyncStorage.
- `src/i18n/core.ts` — `t()` with `{param}` interpolation, `Intl.PluralRules` plural forms (a dictionary entry may hold per-category templates; no key uses one today), `Intl.DateTimeFormat` dates, and the course-content localizer.
- `src/data/flashcard-i18n.ts`, `src/data/flashcard-i18n-scenario.ts` — per-card translations keyed by card id: the AMC 10 concept cards in the first file, the 262 scenario items in the second, kept apart so the two card families never move each other's text. `localizeFlashcard()` returns the Chinese card whenever the entry is missing, so a half-translated deck degrades card by card instead of breaking.
- `npm run i18n:check` — CI-friendly completeness audit: dictionary key parity across locales and full course-content coverage.
- `npm run check:flashcards` — the deck gate; it also holds the overlay to a structural standard: an entry for every scenario card, the same four option letters, the same keyed answer letter as the Chinese, an English `Correct option` matching the option it names, no Chinese characters left, and no entry pointing at a card that does not exist.

## Adding a Course

DailyStreak is a framework: check-ins, streaks, the calendar, and cloud sync are course-agnostic. To plug in any AP course or subject:

1. Open [`src/data/courses.ts`](src/data/courses.ts).
2. Write an item array for the course (lessons rotate daily and loop once exhausted):

```ts
const MY_ITEMS: StudyItem[] = [
  {
    day: 1,
    subject: 'MYSUB',
    title: 'Knowledge point title',
    body: 'Knowledge card text',
    question: 'Quiz question',
    options: ['A', 'B', 'C', 'D'],
    answerIndex: 0,            // index of the correct option
    explanation: 'Answer explanation',
  },
];
```

3. Register it:

```ts
{
  id: 'mycourse',
  name: 'My Course',
  shortName: 'MY',
  color: '#1677ff',            // badge / switcher accent
  description: 'One-line intro',
  items: MY_ITEMS,
},
```

That's it: the course appears in the study tab switcher, and the selected course is persisted locally. Lessons start from `CONTENT_START` in the same file.

### Translating the course (optional)

Chinese is the base language and works out of the box. To make a new course fully available in English and Spanish, add entries to both `src/i18n/content/en.ts` and `src/i18n/content/es.ts`:

```ts
// src/i18n/content/en.ts
descriptions: {
  // …
  mycourse: 'One-line intro in English',
},
skills: {
  // …
  '技能名': 'Skill label in English',
},
items: {
  // …
  'mycourse-1': { title, body, question, options: [/* same order */], explanation },
},
```

Any entry you skip silently falls back to the Chinese base at runtime. Run `npm run i18n:check` to see exactly what is still missing.

## Deployment (Web)

```bash
npx expo export -p web   # outputs to dist/
```

The web build is a static bundle, so `dist/` can be served by any static host (Vercel, Netlify, Cloudflare Pages).

The live site is on Vercel and deploys itself: the `dailystreak` project is connected to this repository, so every push to `main` builds and publishes production. Nothing has to be uploaded by hand — running `vercel deploy ./dist` alongside the git integration only creates a second deployment that no domain points at.

To ask what production is actually doing:

```bash
npm run deploy:verify                    # delivery + content; content needs to reach the live bytes
npm run deploy:verify -- --delivery-only # delivery only; says so, and proves no more than that
npm run deploy:verify -- --wait          # after a push: wait up to 300 s for the build to catch up
```

The check keeps two things apart that are easy to blur. **Delivery** is what the Vercel API records: which commit the newest `READY` production deployment was built from, which deployment each public domain (`dailystreak-app.vercel.app`, `dist-six-vert-70.vercel.app`) actually points at, and whether `ssoProtection` is off — if it is not, production serves Vercel's login page instead of the app. **Content** is what a visitor's browser downloads: the script fetches the live `index.html` and the `entry-*.js` it references and compares both byte for byte with a local build of the same commit. Only the second one can support the sentence "production is running this code"; the first supports "Vercel built this commit and the domains point at it", which is a different claim, and `--delivery-only` exists to say that out loud instead of letting a green run imply more.

One thing worth knowing before trusting either: the Metro bundle *filename* looks like a content hash and is not usable as one. For commit `c3cdafa` the Vercel build log named `entry-ee0a0540…`, the same name a local build produced; for `aa7e073`, which only touched documentation and this script, the Vercel build log named `entry-916c6498…` — the name from three commits earlier — while the local build still produced `entry-ee0a0540…`. Same source, different names, so equal names prove nothing and unequal names do not prove a difference. That is why the content check compares bytes.

## Flashcard Question Bank

The 1466 practice cards are generated data, not copy typed into the app:

| Decks | Cards | Source material | Generator |
|---|---|---|---|
| AMC 10（算术与数论 / 代数·函数·数列 / 几何 / 组合·概率 / 综合·策略） | 564 | the `2*-Flashcards-*.md` files of the AMC 10 material pack | `scripts/build-amc10-flashcards.js` |
| AP CSA, CSP, Precalculus, Calculus BC, Statistics | 640 | the `*原创选择题*.md` banks plus their answer keys | `scripts/build-subject-decks.js` |
| 五科情境题（`*-scenario`） | 262 | authored for this repo: stimulus plus two to four reasoning steps per item | `scripts/build-subject-decks.js` |

Those numbers are not typed here by hand: `npm run bank:stats` computes every count in this
section from the generated data, and `npm run check:flashcards` fails when this table, the English
coverage table below, the difficulty ranges, or the totals quoted in the prose stop matching it.
The tables used to be maintained by hand and drifted twice before anyone noticed (a bank of 254
scenario items was described as 125, and 1454 cards as 1289), which is exactly the class of error
a reader cannot see.

Both builders read the sources committed under `content/` — the AMC 10 flashcard decks and the five
subject question banks with their answer keys, and nothing else from the material pack (the PDFs and the
study guides stay outside the repo). They write committed TS modules — `src/data/amc10-flashcards.ts` and
`src/data/subject-decks/*.ts` — each headed with `// AUTO-GENERATED … Do not hand-edit.`. To change a card,
edit the markdown under `content/` and regenerate:

```bash
node scripts/build-amc10-flashcards.js [srcDir]   # default: content/amc10-flashcards
node scripts/build-subject-decks.js [baseDir]     # default: content/subject-banks
```

Regenerating leaves the committed data untouched unless the markdown changed, and because the verification
ledger keys on a hash of each card's text, a real edit drops those cards back to `verified: false` until
somebody reworks them.

### How the bank is checked

`npm run precheck` runs every gate below; CI runs the same set on each push.

- **Card shape and provenance** - ids are consecutive and match the source item numbers, exactly four `A./B./C./D.`
  lines, no empty or duplicated options, `答案：X` and `正确选项：…` agree character for character, a difficulty level on
  every item, and an ID-shaped record of where each card came from.
- **Answer balance** - no deck may park the correct option on one letter, and the correct option may not be the
  longest one at a rate a student could exploit.
- **Source and generated files agree** - both builders are re-run into a temporary directory and compared, so a
  parser regression fails the commit instead of quietly shipping.
- **English overlay** - every card's translation is pinned to a hash of the Chinese card it came from, so editing one
  side without the other is a failure rather than a silent mismatch. Option order is compared between the two
  languages by a language-neutral signature taken from inside the options (numbers, and identifiers written the same
  way in both); where that signature carries no information, the order is recorded in
  `scripts/overlay-attestations.json` after somebody reads the two versions, and the record is pinned to the same
  hash - edit the Chinese and the record goes stale and the gate turns red until it is read again.
- **A packer and a bundle check** - the decks are packed into one blob, and the pack is compared against the source
  every run.

What none of this establishes: that an answer is *right*. The gates check shape, sync and cross-language agreement;
they never recompute a card. That is what the adversarial review passes and `docs/answer-audit-2026-11.md` are for.

### Difficulty, and what tagging it revealed

All 902 drill and scenario items carry a `difficulty` from 1 to 4, assigned against the rubric written into
`content/subject-banks/difficulty.json` and enforced by the gate. The levels are a rubric judgement, not an
empirical calibration: nobody has answered these items and had their score recorded, so read them as "how much
work this asks for", not as "how often students get it wrong". Two independent sets of reviewers graded the two
families without seeing each other's work, which is what makes the comparison below worth anything. The rubric
itself, with a worked example at every level and the judgement calls that go wrong most often, is written out in
[docs/difficulty-rubric.md](docs/difficulty-rubric.md).

| Deck family | Level 1 | Level 2 | Level 3 | Level 4 |
|---|---|---|---|---|
| Drill banks (640 items, five subjects) | 44–71% | 15–40% | 8–16% | 3–4% |
| Scenario decks (262 items, five subjects) | 2–12% | 30–52% | 28–56% | 7–8% |

The drill banks are still overwhelmingly level 1 and have little at the top (22 level-4 items across 640, four to five per bank); the scenario decks have almost
nothing at the bottom and half their items at level 3. So the format difference is measured rather than asserted:
the content written to require two to four steps really does require them, and the material generated in bulk as
one-line questions really is one-line. The level-1 items added to the CSA and the precalculus scenario decks are the same
fix at the other end of the scale: those were the two scenario decks with nothing at level 1, so anyone warming up
in them had to start at level 2. The CSA pair asks one thing each - how `+` associates once a string appears, and
how many passes a loop whose variable doubles makes - while still carrying code as the stimulus; the precalculus
pair asks how far 135° is in radians (one conversion formula) and which kind of sequence 405, 270, 180, 120, 80 is
(one ratio to check), each behind a stem that supplies the situation rather than replacing it. The statistics drill bank now has fourteen items at level 3 or 4, so a
"hard practice" filter over it draws on fourteen rather than on one. Closing the gap further needs new items - a
condition that must be checked before the routine applies, a method the student must choose, several interacting
facts held at once - not a relabelling of what is there. The four items added to the precalculus scenario deck
are the first level-4 items in that deck: two exponential models that must be set equal and solved by combining
exponents, an energy ratio from a logarithmic magnitude scale, a temperature threshold that also requires
knowing when the model is still rising, and a geometric sum with a fixed yearly cost subtracted from it.
The two items added to the calculus BC scenario deck are its first level-4 items beyond the second batch, and
they are the two shapes the deck had nowhere else: one asks whether a series converges before asking for its
sum, so the telescoping partial sum has to settle both questions at once, and one asks how fast a camera's
elevation angle changes while a rocket climbs, which needs the triangle's secant squared before the derivative
of the tangent relation means anything. With them every scenario deck now carries four level-4 items.

### Which cards exist in English

The Chinese text is the base and the English overlay is built in three layers, one per card family, because the
three families move for different reasons and a translation round on one should not be able to disturb the
other two:

| Layer | File | Cards | Status |
|---|---|---|---|
| AMC 10 concept cards | `src/data/flashcard-i18n.ts` | 564 of 564 | complete |
| Drill banks | `src/data/flashcard-i18n-drill.ts` | 640 of 640 | complete |
| Scenario decks | `src/data/flashcard-i18n-scenario.ts` | 262 of 262 | required by the gate |

`localizeFlashcard()` falls through the layers and returns the Chinese card whenever an entry is missing, so a
half-translated deck degrades card by card rather than breaking. The gate enforces full coverage only for the
scenario decks, reports the fraction everywhere else, and holds every entry that does exist to a structural
standard: four option lines with the same letters, the same keyed answer letter as the Chinese, an English
`Correct option` matching the option it names character for character, no Chinese characters left, and no entry
pointing at a card id that does not exist.

### How the overlay stays in step with the Chinese

Every entry also records `src`, a hash of the Chinese card's front at the moment it was translated, and the gate
fails when that hash stops matching. Without it there are two silent failures: a reordering of options whose
answer letter happens not to move leaves the English options in the old order, and a rewording of a distractor
leaves the English describing something the Chinese no longer says. Both look fine to every other check.

The rotation that balances answer letters is frozen in `content/subject-banks/rotation-plan.json` for the same
reason. It used to be derived from the deck's item count, so appending a batch of items reshuffled the answer
letters of the items already in the deck - which invalidated their translations, and did it to sixteen cards
before anyone noticed. The plan is now a committed per-deck letter list that only ever grows at the end.

### Provenance, and what this bank is not

Every card carries `source` and `verified`:

- `source: 'amc10-concept'` — the AMC 10 cards are a rewrite of the pack's knowledge map（知识点拆解），
  not exam questions. Expect prompts like "运算顺序是什么？" rather than competition problems.
- `source: 'ai-mcq'` — the AP items are AI-written multiple choice. The material pack says so itself
  （“文件名标注「原创」的题由AI生成”）, and its own QA report records that the original questions were
  never independently recomputed.
- `verified` — whether the answer went through an independent recomputation pass.
  `scripts/flashcard-verification.json` records a hash of the text that was checked, and the builders stamp
  the flag only while the hash still matches, so editing a card drops it back to unverified until somebody
  reworks it. The practice screen shows the state on every card and repeats the provenance note under the
  filters.

### What "verified" does and does not mean

On 2026-09-19 every card was recomputed by independent reviewers — sixteen sharded passes, with hand
recomputation of every flagged item and of the eighteen questions the answer parser had been dropping.
That pass found and fixed two wrong answer keys, two questions with a second defensible option, one
question with no context at all, three unusable stems, and twenty-six concept cards missing a condition or
an equality case. So `verified` means an AI recomputation pass with spot checks from a human-driven
session — **not** a human expert review — and the bank is still review material: prefer official College
Board questions when the stakes are real.

### Guarding the generated data

```bash
npm run check:flashcards   # 声明张数 / id 连续且等于源题号 / 四个选项 / 无重复标签 / 答案字母自洽 / 来源字段 / 承接行齐全
```

### The bundle carries a packed copy

The app does not import the generated deck modules directly. `scripts/pack-decks.mjs` packs them into
`src/data/deck-pack.ts` — a gzip+base64 blob that `src/data/deck-pack-loader.ts` unpacks at startup — and
`src/data/flashcards.ts` imports only that loader. The packed form is 196 KB instead of 586 KB of plain
object literals, which takes about 390 KB off the web bundle and keeps the card text out of a
straightforward grep of the shipped JS. That is obfuscation, not protection: the app has to unpack it, so
anybody can. The plain modules stay in the repo because the deck check reads them.

Two gates keep it honest: `check:flashcards` re-packs and compares, so a stale blob fails the commit, and
it also fails if any app file imports a plain deck module again. Both builders refresh the blob on their
own, so `npm run pack:decks` is only needed when you pack without regenerating. The three sizes in the
paragraph above are printed by `npm run bank:stats` and compared against this file, so they cannot drift
on their own either.

The check exists because all 240 CSA and CSP cards once shipped with their first option reading
`A. A. 3`: the builder split the option line and left the label inside the first option's text, which
the UI then prefixed a second time. It also pinned the runtime parser down — a stem may span several
lines, so the option block is located by the first `A. ` line instead of assuming line two.

The deck check also keeps the two gaming holes closed: every deck has to keep each answer letter near
25% so guessing "always B" scores like random, and the correct option may not be the longest more than
40% of the time per deck (30% overall) so option length does not signal the answer. That metric counts a
tie as the longest option and charges it to the first of the tied ones, which reads higher than "uniquely
longest"; the decks currently sit at 28–36% and the bank at 26%, or 13–28% and 20% on the stricter
reading. Scenario decks have their own gate: at least 20 items, and at least 75% of stems at least 30
characters, so a single-step drill cannot be relabelled as a scenario item; none of them ever has the
correct option as the longest under either reading.

`content/` is the source and `src/data/*.ts` is the product, and the two are now compared on every check:
the gate rebuilds both deck builders into a temporary directory and diffs the result against the committed
modules. Without it, editing a question in `content/` and forgetting to regenerate left the repo holding
two contradictory versions of the same card — the app serves the generated one — while every shape check
passed, because each copy was individually well formed. That is not hypothetical: five rounds of option
rewrites committed on 2026-09-25 sat in `content/` without reaching the app until the builders were rerun
by hand, which is why the gate exists.

Two more failure modes are guarded now. The answer key parser used to join the whole key file into one
line and anchor its regex at the start, so every `## 1–20` heading swallowed the first answer of its
block — eighteen questions never reached the app. The builder now refuses to write anything if a source
question would be dropped, and the check requires ids to run `deck-001…deck-120`, so a missing number
cannot hide. Cards whose stem says "上题/上式" also carry the referenced question as an inlined
`【承接上题】` line, because cards are shown one at a time and free practice shuffles by default.
No card relies on that inlining any more: on 2026-10-15 the nineteen stems that used to say "上题/上式"
were rewritten to restate the setting they need in the stem itself, so each of those cards is a
self-contained single question and the inlining stays in the builder as a backstop rather than as
something the shipped deck depends on.

## Quality Gates

```bash
npm run precheck           # 本地一键门禁: i18n completeness + 闪卡数据校验 + 英文覆盖层对齐 + ruff + type check + lint + UXE 设计契约
npm run check:flashcards   # 闪卡生成数据完整性校验（张数 / id 连续 / 选项 / 答案字母 / 来源字段 / 承接行）
npm run check:overlays     # 英文覆盖层对齐（src 重算 / 选项顺序重排；"需人读"和"某侧无信号"只报不红）
npm run typecheck          # tsc --noEmit
npm run lint               # Expo ESLint
npm run lint:py            # ruff 检查 .uxe/scripts（配置在 pyproject.toml）
npm run i18n:check         # i18n completeness audit
npm run uxe:check          # UXE 设计契约检查（antd token 一致性 / 对比度 / 明暗对称）
```

`npm install` 自动把 git 钩子装到 `.git/hooks`（`scripts/install-hooks.js`，幂等）：

- **pre-commit** — 运行 `npm run precheck`（快门禁：i18n / 闪卡数据 / 英文覆盖层对齐 / ruff / 类型 / lint / UXE 设计契约）。
- **pre-push** — 运行完整 `precheck` + `expo export -p web` 构建门禁，与 CI check job 对齐。

单次跳过用 `--no-verify`（`git commit --no-verify` / `git push --no-verify`）。ruff 只需装一次：`python3 -m pip install --user ruff`。

Two lint layers guard the i18n setup:

- **Type level** — `en`/`es` dictionaries are typed against `zh`, so a missing or extra key fails `tsc`.
- **ESLint `local/no-hardcoded-copy`** — hardcoded Chinese copy in `src/{app,components,hooks,lib}` fails lint; UI strings must go through `t()` (`src/i18n/` and the course base in `src/data/courses.ts` are exempt).

Browser smoke test: Playwright, 152 assertion call sites - `assert(...)` 125, `assertI18n` 20, `assertLabel` 7 - verifying the auth gate, sign-up, check-in, and all three tabs against a running dev server.

```bash
npx playwright install chromium   # once, after npm install
npm run web &                     # dev server
npm run smoke                     # 152 assertion call sites, exits non-zero on failure
```

CI (`.github/workflows/ci.yml`) runs i18n check, flashcard data integrity, English overlay alignment, ruff, type check, lint, web export, and the smoke test on every push (smoke needs the `EXPO_PUBLIC_SUPABASE_*` repo secrets).

The repo also carries a UXE design contract (`.uxe/`) that audits surfaces, tokens, and AI-tell patterns on rendered output.

## License

[MIT](LICENSE) — covering the source code and the content written for this project.

Content provenance is documented in [NOTICE](NOTICE): which parts of the question bank came from a
third-party study pack, which were written here, and why no MAA or College Board material is included.
NOTICE also records the bank's current composition (quoted from `npm run bank:stats`, not hand-kept)
and how far the English overlay's alignment is machine-checked, together with the part that is not.
The MIT licence covers this repository's own work and cannot cover anyone else's.

If you want to practise with your own copies of real exam questions, put them in `content/local/`. That
directory and the file generated from it are gitignored, and the app loads them at runtime on your
machine only, so they never reach a commit or a deployment — see [docs/local-bank.md](docs/local-bank.md).
