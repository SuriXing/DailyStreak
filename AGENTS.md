# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing any code.

## Commit Message Style

Subject lines are short, imperative and self-explanatory ("Add a difficulty multi-select to the practice filter"). Conventional-commit prefixes (`feat:` / `fix:` / `chore:`) are optional; no emoji in the subject. Length varies naturally with the change — a small fix gets one compact sentence, a larger change gets the paragraphs it needs; never pad small commits to match big ones and never trim large ones down to a line. Body optional: for substantial changes add context, reason and trade-offs after a blank line, and flag anything that went wrong.

This file is tracked, so convention/documentation updates land as normal commits.

---

# The question bank: rules that exist because breaking them shipped wrong answers

## The answer parser

- Entries are separated by `;` **only**. Splitting on `。` once deleted 42 explanations outright, because a full stop is punctuation, not a delimiter.
- Explanations are read with **balanced parenthesis matching**. The old `[^）]*` pattern cut every explanation at its first `）` (24 of them), and that in turn disabled the "don't rotate options when the explanation names A/B/C/D" guard — the letters were in the part being cut — so 26 cards shipped with rotated options and wrong letter references.
- The generator now refuses to build when the explanation does not appear verbatim in the card, or when anything other than `;`/`。` follows it.

## Writing an explanation changes how the card is built

An item whose explanation mentions a standalone A–D is **not** option-rotated, so its options stay in source order. Writing a letter reference therefore freezes the layout: the reference must be written against **source order**, and then checked on the generated card. Four such references were wrong in one sitting and the gate only caught them after a dedicated check was added ("an explanation may not attach a mistake — forgot / mistook / treated as / only counted — to the letter holding the correct option").

## Numbers

- Every value must be recomputed independently, **including each distractor**. A distractor whose stated mistake does not produce the number it displays teaches nothing. Real examples that had to be rewritten: a "116" nobody can derive, `sqrt(145)` and `sqrt(53)` unrelated to the stated slips, and a claimed `χ²≈10.0` that is actually 16.0.
- The correct option must not be the longest one (the gate checks).
- No hint-leaking parentheses in stems ("hint: use partial fractions" hands over the method). Specification parentheses ("inclusive", "including the sign") are fine.
- Scenario decks (`*-scenario`) need stimulus material — 30+ characters or multiple lines, and ≥75% of the deck must qualify — and their English overlay must be complete.

## Difficulty

Levels 1–4 are a rubric judgement about expected work, not measured difficulty. The rubric, worked examples, and the change procedure live in `docs/difficulty-rubric.md`. After changing a level, re-run the generator chain: the gate fails when a deck has **zero** items at either end of the scale (level 4 *or* level 1) and warns when either end has fewer than three.

---

# The gates: green means "nothing detected", not "correct"

- **The pre-push hook is not CI.** It runs `precheck` plus a web export; the real gate is the GitHub workflow. Always `gh run watch <id>` after pushing. Twice a red CI sat unnoticed because the push looked successful.
- **"Verified N cards" counts cards whose ledger hash still matches, not ledger entries.** Editing text silently returns a card to unverified; the gate now fails on stale entries and prints old→new hashes to paste back.
- **README counts are generated.** `npm run bank:stats` is the single source of truth and the gate compares README against it. Hand-written counts drifted three times (125→254, 1289→1454, 888→890) before this existed.
- **English option order is verified only by a language-neutral fingerprint** — numbers plus, since 2026-10-18, identifiers (dotted paths, camel/Pascal names, `name(`, ALL_CAPS, `int[]`, and a closed list of primitive types and JDK class names; **never bare English words**, and any identifier the Chinese side does not also use is dropped). It still has a hard ceiling: of 902 option cards, **660 are decidable (304 provable, 356 agreeing position by position), 20 need a human, 222 have no digit and no identifier on one side and always need a human** (it was 601 / 20 / 281 before identifiers joined; the 59 that moved are 49 CSA/CSP, and `csa-043/047/077` became provable). Five cards shipped with the English `Answer:` pointing at a distractor before this was understood; do not assume the script covers the rest. Two of its counters — `src` needing a recompute and options needing a reorder — are gated now (`npm run check:overlays`, inside `precheck` and CI, since 2026-10-18); the 242 records are not, because a gate that is red every day is a gate nobody reads.
- **`check-flashcards` cannot see a permutation between the two languages.** It validates each language against itself, so permuted English options with `Answer:`/`Correct option` moved along stay green (`csp-126`). Its one cross-language clause compares the *answer letter*, so a swap that moves `Answer:` along is caught when the swapped pair contains the answer; what it cannot see is a swap between two non-answer options, or a permuted option list whose `Answer:` stayed behind. Only the fingerprint in `sync-overlays.mjs` compares the two sides' order, and it needs the material to be distinctive (a digit or an identifier on both sides). Swapping two options that share an empty fingerprint is invisible to any content comparison — that is the residual 222.
- **The residual no-signal cards are now covered by an explicit attestation table.** `scripts/overlay-attestations.json` records, per card, the correspondence a human (or a model, then spot-checked) actually read out of the two versions: `map[k]` = which Chinese option the English option at position `k` translates, `src` = the Chinese card's hash at the moment of reading, `answerOK` = whether the English `Answer:` pointed at the translated correct option. A matching `src` turns "unprovable" into "checked": the gate reorders the English side from that map and pins `Answer:`/`Correct option:` to the Chinese letters. A missing match makes the check red ("核对记录已作废"), which is the point — Chinese text that changed must be read again, and the table never updates itself. Do not add a record you did not read: an invented map is worse than the honest "no signal" it replaces.
- **The gate validates each language against itself.** It cannot see a mismatch *between* Chinese and English. After editing Chinese card text, always update the English overlay (options, order, `Answer:`, `Correct option:`) and run `node scripts/sync-overlays.mjs --write`.
- **Negative-test every new check**: reintroduce the defect, watch it fail on exactly that line, then restore.

---

# Working in this repo

1. **Read before editing.** Use `read` for files and `grep`/`glob` to find things. `dist/` is a build artifact — never grep it.
2. **One commit, one change.** Small and coherent beats a big tidy-up.
3. **Never pad.** No real change, no commit; an empty day is more honest than a manufactured one.
4. **Commit before risky operations.** `git reset --hard` has already eaten uncommitted fixes once.
5. **Commit dates are wall-clock.** Don't set `GIT_AUTHOR_DATE` or `GIT_COMMITTER_DATE`; landing scripts commit with the real clock.
6. **Report what you did not do.** Unverified parts, known weak spots, and test accounts left behind all belong in the final message.

Pre-commit checklist:

```bash
node scripts/check-flashcards.mjs    # card shape, difficulty, English coverage, ledger, README counts
node scripts/sync-overlays.mjs --check  # English overlay alignment (src / option order); the 242 records do not fail
node scripts/check-i18n.mjs          # zh/en/es dictionaries have identical key sets
npm run test:session                 # filter / order / shuffle unit tests
npx tsc --noEmit
npx expo lint
node scripts/smoke-test.js           # required for UI changes; needs the dev server on 8081 and a reachable Supabase
```

---

# Environment facts worth an hour

- `~/.env` holds `VERCEL_TOKEN`, `SUPABASE_ACCESS_TOKEN`, `TAVILY_API_KEY` and others. There are **no registrar credentials**: nameserver changes at GoDaddy are the owner's job. The `sbp_` Supabase PAT is currently rejected by the management API (`JWT could not be decoded`), so smoke-test accounts cannot be cleaned up from here.
- **DNS inside the sandbox is synthetic** (`198.18.x.x`). For real resolution use DNS-over-HTTPS: `curl -s 'https://dns.google/resolve?name=suri.world&type=NS'`.
- The browser smoke test needs a reachable Supabase, and the dev server on 8081. Each run registers a real test account.
- **Vercel**: the project is `dailystreak` (`dailystreak-app.vercel.app` is just one of its domains). Project-level `ssoProtection` must be `null` or production serves Vercel's own login page. `suri.world` is registered in the account with `ns1/ns2.vercel-dns.com` expected, but the registrar still delegates to GoDaddy, so `dailystreak.suri.world` does not resolve yet.
- **The Vercel project deploys from git**, so a push to `main` builds production by itself; a manual `vercel deploy ./dist` only adds a deployment no domain points at. `npm run deploy:verify` separates what can be observed from what is merely believed: delivery (the API says the newest ready production deployment was built from `origin/main`, each public domain's alias record points at it, `ssoProtection` is `null`) and content (live `index.html` plus its `entry-*.js`, compared byte for byte with a local build of the same commit). Only the content half supports "production is running this code"; `--delivery-only` says so out loud. On this machine the content half usually cannot run — `*.vercel.app` resolves to `69.63.178.13` (a Facebook address, poisoned DNS), direct connections are reset at SNI, and public fetchers time out — so the default mode exits 1 with "content not observed", which is the honest outcome, not a site outage and not a pass.
- **A Metro bundle filename is not a content hash you can lean on.** For `c3cdafa` the Vercel build log named `entry-ee0a0540…`, matching a local build; for `aa7e073`, which touched only docs and a script, the Vercel log named `entry-916c6498…` — a name three commits older — while the local build still produced `entry-ee0a0540…`. Equal names prove nothing and unequal names prove nothing, in both directions. This was already mistaken for byte-level evidence once (2026-11-08); compare bytes, not names.
- **Supabase pauses idle projects** (`INACTIVE`), which presents as "host does not resolve" plus "Failed to fetch" in the app. `.github/workflows/keep-alive.yml` restores the project and polls until it is healthy.

---

# Front end (React Native Web + antd-mobile) pitfalls

- `accessibilityState` is a **no-op** on react-native-web; the selected state never reaches the DOM. Use `aria-selected` / `aria-checked`.
- Changing a chip's role from `button` to `radio`/`checkbox` **loses Space-key activation** (RNW only handles Space for button-ish roles); catch it in `onKeyDown` and `preventDefault`.
- antd dark mode is not automatic: pass a theme object to `Provider` **and** force a remount with a `key` (antd caches styles per instance). Without it, cards render white-on-dark at 1.32:1 — invisible.
- Verify contrast with the **WCAG formula** (alpha composited against the real backdrop), never by eye: 4.5:1 for body text, 3:1 for large text and icons.
- Locate navigation items in the smoke test by **exact match**. `/我的|Me/` matched the substring "Me" inside 16 cards' text ("Men's …"), so `.first()` sometimes clicked a card instead of the tab and CI went intermittently red.
- The smoke test waits for **conditions, not durations**. Its 11 `page.waitForTimeout` calls were wall-clock promises (4 s for the first paint, 7 s for registration, 2.5 s for the practice screen, 800 ms × 3 …); they are now `waitFor(page, predicate, { tries, delay, label })`, which cut a green run from 26.6 s to 7.4–8.9 s on the same machine and made every timeout print the elapsed time, the URL and the first lines of the page. The only `waitForTimeout` left is the poll interval inside `waitFor`. A new wait is a predicate on DOM state; if something genuinely has no observable endpoint it stays a sleep **with a comment saying why** — never a tighter assertion invented just to avoid the sleep.

