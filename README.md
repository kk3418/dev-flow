# Dev Flow Skills

一組給 OpenCode 使用的開發流程 skills，把「初始化 → 需求確認 → 技術確認與需求審查 → 實作與撰寫測試 → 行為測試 → self-review → 他人 review 與回覆 → 合併與收尾」變成一條有 gate、有產出、可重跑的流程。

## 包含的 skills

| Skill ID | 階段 | 用途 |
| --- | --- | --- |
| `initial` | 0. Initial | 確認任務資訊、解析工具（含 DB／後端／前端啟動指令）與 repo 測試慣例、建立 `config.md` |
| `dev-flow` | 總控 | 流程狀態機、gate 規則、回溯、審查隔離與 PR 規範 |
| `requirement-check` | 1. 需求確認 | 檢查 ClickUp 是否有明確 spec、可驗收條件、彼此不矛盾，產出 Requirement Brief |
| `implement-preview` | 2. 技術確認與需求審查 | 由全新 session 的 subagent 執行（與主 agent／需求作者 context 隔離）：依 guideline 自行判斷深度做技術評估與可行性查證，並以程式碼熱讀審查需求品質（明確、覆蓋、可驗收、與現狀一致）；findings 由主 agent triage |
| `feature-dev` | 3/4. 實際開發＋撰寫測試 | 依 spec 與技術評估實作；撰寫測試＝AC＋改動的元件／函式／模組（unit test 保護共用函式與行為測試同等重要）；建立 PR（含 API 契約與部署順序） |
| `behavior-verify` | 5. 行為測試 | 把 DB＋後端（＋前端）完整起來逐條測 AC；前端可串測試環境 API；能自動化的測試留在 repo，結果記錄到 PR |
| `self-review` | 6. Self-review | 自帶審查 guideline 的獨立 self-review；支援 full 與他人 comment 查證；修正後複查確認修好且無新問題即 PASS；複查最多 2 輪、審查期間不 push |
| `review-response` | 7/8. 他人 review＋回覆 | 獨立查證他人意見，實作 agent 逐點決定修正、保留、開票；回覆 PR 留言並 push |
| `merge` | 9. 合併與收尾 | PR 無阻斷問題且使用者同意時觸發（合併是 sign-off）：檢查並解決合併衝突、全套測試跑一遍、合併、有實質變動才更新 PR 描述；最後依 initial 確認的項目收尾（上線確認、總覽文件、交付文件、卡片完成、follow-up），不適用記 N/A |

另有一個維護用的 skill `skill-authoring`：新增或修改這個 repo 的 skill 時使用（改動該放哪、寫法慣例、跨檔一致性檢查、格式檢查 script）。它不屬於流程階段，也不用發布到其他環境。

## 使用方式

這個 repo 已經有 `AGENTS.md` 與 `.agents/skills/`。`.agents/skills/` 是跨 agent 的共用位置，OpenCode 會自動發現；`AGENTS.md` 會自動載入。

開始一個任務：

```text
用 dev-flow 流程處理這個任務：<ClickUp URL>
```

或先做初始化：

```text
@initial 開始 <TASK-ID 或 ClickUp URL>
```

`initial` 會建立 `.dev-flow/<TASK-ID>/config.md`，解析環境工具與 repo 測試慣例，然後交給 `dev-flow`。

也可以只載入單一階段，例如：

```text
@requirement-check 檢查 <ClickUp URL>
@implement-preview 為 <TASK-ID> 做技術確認與需求審查
@behavior-verify 跑 <TASK-ID> 的行為測試
@self-review 用 full 模式看 <PR>
@review-response 處理 <PR> 的他人 review
```

### 在其他 repo 使用

複製 `.agents/skills/` 與 `AGENTS.md` 到目標 repo，或在 `opencode.json(c)` 加入：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "skills": ["/Users/chao/dev-flow/.agents/skills"]
}
```

Claude Code 另外需要 `.claude/skills` 指向 `.agents/skills`：

```bash
ln -s ../.agents/skills .claude/skills
```

要全域使用，可把此路徑加進 `~/.config/opencode/opencode.json(c)` 的 `skills` 陣列。

## 流程

```text
Initial（initial：任務資訊、工具、環境啟動指令）
  │ gate
  ▼
需求確認（requirement-check）
  │ gate
  ▼
技術確認與需求審查（implement-preview：隔離 subagent 執行——查證深度依 guideline 由 subagent 判斷，並以程式碼熱讀審查需求：明確、覆蓋、可驗收、與現狀一致；findings 由主 agent triage）
  │ gate
  ▼
實際開發（feature-dev：spec＋repo 慣例＋lint；PR 含 API 契約與部署順序）
  │ gate
  ▼
撰寫測試（feature-dev：AC＋改動的元件／函式／模組；unit test 與行為測試同等重要）
  │ gate
  ▼
行為測試（behavior-verify：DB＋後端（＋前端）完整起來逐條測 AC，結果記錄到 PR）
  │ gate
  ▼
獨立 self-review（self-review / full：PR＋行為測試完成後，階段 6）
  │ gate
  ▼
他人 review（review-response）
  │
  ▼
獨立 comment 查證（self-review / comments）
  │
  ▼
實作 agent 逐點決定 + 修正 + 回覆 + push
  │ gate
  ▼
合併與收尾（merge：使用者同意後——衝突檢查／解衝突 → 全套測試 → 合併 → PR 描述有實質變動才更新 → 收尾依 init 確認）
```

**Self-review 的觸發時機**：PR 建立且行為測試全部跑完後，才載入 `self-review`。不要在 PR 未建立或行為測試未完成時做獨立 self-review。

任何階段發現規格或技術問題，都回到最早受影響的階段重跑，不在地端硬補。需求審查 findings 或技術評估依複查模式確認：查證 agent 只驗證前一輪 findings 確實修好即直接進實作，不重跑一輪完整評估。需要改需求時不得直接改寫 `requirement.md`——先停下詢問使用者，確認後寫進 `requirement.md` 的「需求補充」節。

## 審查隔離矩陣

| 審查 | 可以讀 | 不要讀 |
| --- | --- | --- |
| `implement-preview` 的需求審查 | `requirement.md`（含需求補充）、repo code、專案文件、專案 memory | ClickUp 原文、需求討論、requirement-check 的推理與取捨（複查模式例外：可帶前一輪 findings 原文與 triage，只查證修復） |
| `self-review` / full | PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、先前 review 結果／triage |
| `self-review` / comments | 他人 review comments、PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、實作方先前的回覆／triage |

三個原則：

1. **討論冷讀**：需求審查只看整理後的 Requirement Brief，不看 ClickUp 原文與需求討論，獨立判斷品質。
2. **程式碼熱讀**：審查者讀 code，驗證需求描述與現狀一致——這是需求審查有別於文件自查的價值。
3. **查證與決策分離**：reviewer 只給證據與判定；fix／won't fix 由有 context 的實作者決定。

### Self-review 的審查 guideline

`self-review` 自帶審查 guideline（檢查清單、嚴重度、輸出格式、複查收斂），不套用環境裡其他的 review skill 當引擎。獨立 context、逐條 triage、修正後複查（帶前一輪 findings、只看修好與新問題）都在 skill 內定義。

## 設計原則

- **單一真相**：ClickUp 的 spec 與 AC 是唯一需求來源；所有測試、PR 都對應 AC 編號。需求本身不可回頭改寫，補充一律寫進 `requirement.md` 的「需求補充」節，超出原需求目的的是 out of scope。
- **判斷分兩層**：結果判斷依各階段的準則（block 由負責 agent 依 guideline 判斷，不是數 blocker／major）；流程治理維持硬規則——逐條確認、承認要修就修完、修正後複查、waiver 具名、跳過需記錄。事實性階段（initial、行為測試、合併前、合併後）的條件是可驗證的事實。
- **獨立審查**：self-review 與 implement-preview 的查證／需求審查都使用全新 context 的 subagent 執行，主 agent 不在自己的 context 裡自查自審；findings 由主 agent triage，修正後走複查模式：新 session 只查證前輪 findings 修好且無新問題，確認即結案。
- **先查證再實作**：`implement-preview` 的查證深度由 agent 依 guideline 判斷——錯了代價越高查得越深；讀 code 能結案的讀就結案，runtime 行為本地跑 mock data，實作不靠猜。
- **測試不只覆蓋 AC**：AC 測試保護需求，unit test 保護改動的元件／函式／模組與共用函式，兩者同等重要。
- **行為測試用真環境**：DB＋後端（＋前端）完整起來逐條測 AC；不 mock 被測功能，前端可串測試環境 API。
- **Self-review 在 PR＋行為測試後**：reviewer 看的是已建立、已驗證的 PR，不是還在修的版本。
- **API 契約與部署順序寫進 PR**：由實作 agent 發 PR 時寫進「行為變動」與「合併策略」段，不是獨立階段的 sign-off。
- **查證與決策分離**：reviewer 不替實作者決定要不要修；實作者要逐項查證後決定修正、保留、開票；需要改規格時停下詢問使用者，以需求補充記錄。
- **證據優先**：測試指令、輸出、trace、截圖、commit SHA 都要留下。
- **小 PR、可回滾**：大 PR 逐 commit 說明；跨端變更要寫部署順序與回滾。

## 產出物

工作筆記預設放在 `.dev-flow/<TASK-ID>/`（建議加進 `.gitignore`）：

```text
.dev-flow/<TASK-ID>/
├── state.md          # 目前階段、gate、未解事項
├── config.md         # 工具、環境啟動指令、memory 來源
├── requirement.md    # Requirement Brief + AC
├── preview.md        # 技術評估 + 假設查證 + 需求審查 findings
├── review-self.md    # 階段 6 self-review 原文 + triage
├── behavior.md       # 行為測試清單與證據
├── review-human.md   # 他人 comment 查證 + 實作 agent triage + 回覆
└── review-merge.md   # 合併與收尾紀錄（衝突解法、測試、收尾）
```

團隊要留存的內容同步到 PR description 與 ClickUp；`.dev-flow/` 只是工作區。

## 檔案結構

```text
AGENTS.md                     # always-on 流程入口與審查規則（OpenCode／Codex／Cursor 等）
CLAUDE.md                     # 指向 AGENTS.md，給 Claude Code
README.md
.agents/skills/               # 跨 agent 的 canonical skill 位置
├── initial/SKILL.md
├── dev-flow/
│   └── SKILL.md
├── requirement-check/SKILL.md
├── implement-preview/SKILL.md
├── feature-dev/
│   ├── SKILL.md
│   └── references/
│       └── pr-conventions.md
├── behavior-verify/SKILL.md
├── self-review/
│   ├── SKILL.md
│   └── scripts/
│       └── check-isolation.mjs
├── review-response/SKILL.md
├── merge/SKILL.md
└── skill-authoring/          # 維護用，不屬於流程階段
    ├── SKILL.md
    └── scripts/
        └── check-skills.mjs
.claude/skills -> ../.agents/skills  # Claude Code 相容
```

## 可自訂的地方

- **修正策略**：`self_review.fix_policy` 設 `ask`（預設）或 `auto`，決定 triage 後要不要先問再修。
- **repo 測試慣例**：`config.md` 的 `testing.required` 列出 PR 除了 AC 測試還要附什麼（story、覆蓋率等），`feature-dev` 的 gate 逐項對。
- **查證 subagent 的 memory 來源**：在 `config.md` 指定哪些檔案／MCP 算專案 memory（`implement_preview.memory_sources`）；記得排除需求討論過程與作者推理。
- **嚴重度定義**：blocker / major / minor / nit 的門檻，依團隊調整。
- **工件位置**：改用 PR comment、ClickUp 或 `docs/`，只要每個階段都能拿到。
- **跳過條件**：所有階段都可依代價判斷跳過，但要在 `state.md` 記理由（Gate 記 `SKIPPED`）；合併仍須使用者同意。`implement-preview` 的查證與需求審查深度依 guideline 判斷，深度取捨記錄在 `state.md`／`preview.md`。
- **工具**：ClickUp MCP、GitHub CLI、瀏覽器自動化都可替換；skill 會先找環境中可用的工具，找不到才請使用者提供資料。
