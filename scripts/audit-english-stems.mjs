#!/usr/bin/env node
/**
 * 英文题干保真度体检——机械部分。
 *
 * 已有的门禁能保证的事：英文覆盖层每条记录都带着它所翻译那张中文卡的哈希（`src`），
 * 所以"翻译完之后中文又改过"会被发现；它也能保证英文的选项顺序与答案字母跟中文一致。
 * 它**不能**保证英文题干把中文题干的意思说对了——那需要有人读两个版本。
 *
 * 这个脚本做的是读之前的一层筛子：把两侧题干里的数字都抽出来比对。一道题的数字被翻译
 * 改动（50 万写成 50、4.9% 写成 49%、0.2 写成 2），题干就已经不是同一道题了，而数字是
 * 少数能机械比对的锚。它只会漏判（数字一样而意思不同），不会误判成"没问题"。
 *
 * 已知的假阳性，都属于写法差异而不是翻译错误：
 *   - 中文写阿拉伯数字、英文写成词：`第 1 排` / `The first row`、`3 阶` / `third-degree`、
 *     `把 3 瓶` / `Three bottles`；
 *   - 单位前换算：`50 万` / `500000`、`40 万元` / `400000`；
 *   - 并列数字：中文 `3 和 4` 抽成 `34`，英文 `3 and 4` 抽成 `3,4`；
 *   - 负号与减号：`−12` 与 `12`。
 * 所以它是**报告**，不是门禁：退出码永远是 0，除非加 `--strict`（那样上面这些会失败）。
 *
 * 用法：
 *   node scripts/audit-english-stems.mjs           # 人读报表
 *   node scripts/audit-english-stems.mjs --strict  # 有任何差异就 exit 1（当前会因假阳性失败）
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readAllDecks } from './lib/deck-cards.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const strict = process.argv.includes('--strict');
const OVERLAYS = [
  'src/data/flashcard-i18n.ts',
  'src/data/flashcard-i18n-drill.ts',
  'src/data/flashcard-i18n-scenario.ts',
];

/**
 * 覆盖层直接用正则读，而不是 import：`flashcard-i18n.ts` 内部用的是无扩展名 import，
 * 那是 TypeScript/Metro 的解析方式，Node 的 ESM 解析器会拒绝。这里只取 front/back 两个字段。
 */

/** 覆盖层条目可能用单引号或双引号，两种都要能读。 */
const ENTRY =
  /['"]([a-z0-9-]+)['"]\s*:\s*\{\s*front\s*:\s*(['"])((?:\\.|(?!\2).)*)\2\s*,\s*back\s*:\s*(['"])((?:\\.|(?!\4).)*)\4/g;
const unescape = (t) =>
  t.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\\\/g, '\\');

function readOverlay() {
  const entries = new Map();
  for (const rel of OVERLAYS) {
    const text = readFileSync(path.join(root, rel), 'utf8');
    // 概念卡用单引号、练习与情境卡用双引号，两种都要接
    for (const m of text.matchAll(ENTRY)) {
      entries.set(m[1], { front: unescape(m[3]), back: unescape(m[5]) });
    }
  }
  return entries;
}

/** 题干 = 选项行之前的部分（概念卡没有选项行，整段都是题干）。 */
const stemOf = (front) => {
  const out = [];
  for (const line of front.split('\n')) {
    if (/^[A-D][.、)]/.test(line.trim())) break;
    out.push(line);
  }
  return out.join('\n');
};

/** 数字集合：去千分位、去重、排序，只比较"出现了哪些数"。 */
const numbersIn = (text) => {
  const found = text.match(/-?(?:\d[\d,]*(?:\.\d+)?|\.\d+)/g) || [];
  return [...new Set(found.map((t) => Number(t.replace(/,/g, ''))))].sort((a, b) => a - b);
};

const { subject, amc10 } = readAllDecks(root);
const cards = [...amc10.cards, ...subject.cards];
const overlay = readOverlay();

const differing = [];
const oneSided = [];
let checked = 0;

for (const card of cards) {
  const en = overlay.get(card.id);
  if (!en) continue;
  checked += 1;
  const zhNums = numbersIn(stemOf(card.front));
  const enNums = numbersIn(stemOf(en.front));
  if (zhNums.join(',') === enNums.join(',')) continue;
  if (!zhNums.length || !enNums.length) oneSided.push({ id: card.id, zh: zhNums, en: enNums });
  else differing.push({ id: card.id, zh: zhNums, en: enNums });
}

console.log(`有英文覆盖的卡：${checked} / ${cards.length}`);
console.log(`\n两侧题干数字集合不同：${differing.length} 张`);
for (const d of differing) console.log(`  ${d.id}\n    中 ${d.zh.join(',') || '(无)'}\n    英 ${d.en.join(',') || '(无)'}`);
console.log(`\n只有一侧有数字：${oneSided.length} 张`);
for (const d of oneSided) console.log(`  ${d.id}  中 ${d.zh.join(',') || '(无)'} / 英 ${d.en.join(',') || '(无)'}`);

console.log(
  '\n注意：上面每一条都可能是写法差异（数字写成词、万/万元换算、并列数字、负号）。' +
    '这个脚本只负责把候选列出来，判定要人去读两个版本。',
);

if (strict && differing.length + oneSided.length) process.exitCode = 1;
