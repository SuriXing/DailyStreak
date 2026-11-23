# 答案抽样复核（2026-11-15）

这份文件记录一次**独立解题复核**：从五个学科的练习册里每科抽 30 道选择题，不看题库记录的答案，
自己把题做一遍，再把我的答案与题库的"答案"行比对。

## 为什么要做

`scripts/flashcard-verification.json` 和卡片上的 `verified` 标记保证的是**「这段文本被核验过、
之后没被改」**（哈希一致），它**不保证核验本身算对了**。而题库历史上出现过的错法恰恰是答案键错，
不是文本被改：两处 Precalculus 答案键就是被手工重算才发现并修掉的。机械门禁能查结构、能查中英对齐，
唯独查不了"这道题算出来到底是不是 B"。

## 方法

1. 每科按等距抽样取 30 道（`deck` 内第 `⌊k·n/30⌋` 道，k = 0..29）。
2. **先只看题干与四个选项**，不看 `答案：` 与 `简析：`。计算类自己算到底，概念类按 College Board 口径判断。
3. 全部解完后再一次性与题库答案比对，凡不一致的单独复核，判断是题库错还是我错。
4. 抽样脚本、题目 dump、比对脚本都用现成题库模块（`scripts/lib/deck-cards.mjs` + 三份覆盖层）直接读，
   不经过任何中间导出，避免"审的是副本"。

## 结果

| 学科 | 比对题数 | 与题库一致 | 不一致 |
|---|---|---|---|
| AP CSP | 30 | 30 | 0 |
| AP CSA | 36 | 36 | 0 |
| AP Statistics | 37 | 37 | 0 |
| AP Precalculus | 37 | 37 | 0 |
| AP Calculus BC | 37 | 37 | 0 |
| **合计** | **177** | **177** | **0** |

（每科比 30 略多，是因为"每科 10 题"那一轮用过的题也一并计入，重复的题按 id 去重。）

## 抽样到的题目

- **AP CSP**（30 题）：csp-001、csp-005、csp-009、csp-014、csp-018、csp-022、csp-027、csp-031、csp-035、csp-040、csp-044、csp-048、csp-053、csp-057、csp-061、csp-066、csp-070、csp-074、csp-079、csp-083、csp-087、csp-092、csp-096、csp-100、csp-105、csp-109、csp-113、csp-117、csp-122、csp-126
- **AP CSA**（36 题）：csa-001、csa-005、csa-009、csa-013、csa-017、csa-022、csa-025、csa-026、csa-030、csa-034、csa-037、csa-038、csa-043、csa-047、csa-049、csa-051、csa-055、csa-059、csa-061、csa-064、csa-068、csa-072、csa-073、csa-076、csa-080、csa-085、csa-089、csa-093、csa-097、csa-101、csa-106、csa-109、csa-110、csa-114、csa-118、csa-122
- **AP Statistics**（37 题）：stats-001、stats-005、stats-009、stats-013、stats-018、stats-022、stats-025、stats-026、stats-030、stats-035、stats-037、stats-039、stats-043、stats-047、stats-049、stats-052、stats-056、stats-060、stats-061、stats-065、stats-069、stats-073、stats-077、stats-082、stats-085、stats-086、stats-090、stats-094、stats-097、stats-099、stats-103、stats-107、stats-109、stats-111、stats-116、stats-120、stats-124
- **AP Precalculus**（37 题）：precalc-001、precalc-005、precalc-009、precalc-013、precalc-018、precalc-022、precalc-025、precalc-026、precalc-030、precalc-035、precalc-037、precalc-039、precalc-043、precalc-047、precalc-049、precalc-052、precalc-056、precalc-060、precalc-061、precalc-065、precalc-069、precalc-073、precalc-077、precalc-082、precalc-085、precalc-086、precalc-090、precalc-094、precalc-097、precalc-099、precalc-103、precalc-107、precalc-109、precalc-111、precalc-116、precalc-120、precalc-124
- **AP Calculus BC**（37 题）：calcbc-001、calcbc-005、calcbc-009、calcbc-013、calcbc-018、calcbc-022、calcbc-025、calcbc-026、calcbc-030、calcbc-035、calcbc-037、calcbc-039、calcbc-043、calcbc-047、calcbc-049、calcbc-052、calcbc-056、calcbc-060、calcbc-061、calcbc-065、calcbc-069、calcbc-073、calcbc-077、calcbc-082、calcbc-085、calcbc-086、calcbc-090、calcbc-094、calcbc-097、calcbc-099、calcbc-103、calcbc-107、calcbc-109、calcbc-111、calcbc-116、calcbc-120、calcbc-124

## 几道真的算过的题

写成这样是为了让人能复核我不是在"看着答案点头"：

- `precalc-073` R(x)=(x²-4)/(x²+3x+2)：分子分母都含 (x+2)，x=-2 是孔洞；约分得 (x-2)/(x+1)，代入 x=-2 得 4 → C。
- `precalc-124` h(4)=3+2cos(π(4-1)/3)=3+2cos(π)=3-2=1 → D。
- `calcbc-082` x=t²+1, y=t³：dy/dx=(3t²)/(2t)=3t/2，t=1 得 3/2 → B。
- `calcbc-124` ∫₁^∞ x⁻³dx = [−1/(2x²)]₁^∞ = 1/2 → C（不是发散）。
- `stats-039` b=r·s_y/s_x=0.6×10/4=1.5 → D；`stats-052` SD=√(np(1−p))=√4.2 → D。
- `csa-122` 边走边删：[2,4,6,8] → 删 2 得 [4,6,8] → i=1 时 a.get(1)=6 也被删 → [4,8] → A。
- `csp-122` 640×480×24bit = 921,600 B ≈ 900 KB，8:1 压缩后 ≈112 KB → A。

## 这份复核不能证明什么

- **覆盖率**：每科 30 题是抽样，不是全量。科目题量 126–130 张，所以每科覆盖约 23–29%，
  全库 902 张里约 20%。**"0 不一致"是对这 177 题的结论，不是对全库的结论。**
- **单一解题者**：解的是我。如果我和出题人共享同一个误解（比如对某个 CSP 表述的同样误读），
  这道题会被判"一致"而实际都错。真正独立的做法是两个人分别解、或换一个不同来源的解题者。
- **概念题是判断不是计算**：CSP 的口径题（如"选择题占总分多少"）依赖当季考试规则，
  这类题的"正确"具有时效性，我按 2026 年的口径判。
- 这次复核**没有**改动任何卡片，也没有更新 `verified` 或台账——它只是读。

## 想继续的话

- 每科扩到 60 题（覆盖约 46–48%），或直接全量 640 张练习册卡；
- 或者对 `*-scenario` 的 262 张情境题做同样的复核（它们解析更长、错法更隐蔽）。
