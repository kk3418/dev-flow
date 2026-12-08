---
name: initial
description: "Dev Flow 初始化：在任務開始前確認 Task ID／repo／branch／協作者／部署單位，解析環境工具與預設 code review skill、memory 來源，建立 .dev-flow/<TASK-ID>/ 與 config.md，然後交給 dev-flow。"
---

# Initial

## 這個 skill 在做什麼

每次開始一個新的 dev-flow 任務，先跑這個 skill。它只做 bootstrap，不做需求分析、不做技術評估、不改 code。

產出：

- `.dev-flow/<TASK-ID>/state.md`
- `.dev-flow/<TASK-ID>/config.md`
- 已確認的 Task ID、repo、branch、工具、預設 code review skill、memory 來源
- 下一個要載入的 skill（通常是 `requirement-check`）

## 步驟 1：確認任務基本資訊

先確認這些資訊，缺的問使用者，不要猜：

- ClickUp task ID／URL（需求的單一真相）
- repo、base branch、目前 branch
- 是否有其他人協作（FE/BE、mobile、QA、SRE）
- 會影響的部署單位（web、api、worker、mobile、infra）
- 是否有 deadline 或凍結窗口

若使用者只給自然語言描述，先建立暫存 Task ID（例如 `local-<date>-<slug>`），之後再補 ClickUp。若連 repo／branch 都沒有，Gate = `BLOCKED`，不要進入需求階段。

## 步驟 2：解析環境工具

檢查可用工具，記錄在 `config.md`：

- ClickUp MCP／API
- GitHub CLI（`gh auth status`）
- Playwright（`npx playwright --version`）
- `subagent`
- repo 的測試／lint／build 指令
- repo 的 `docs/`、`AGENTS.md`、memory 來源

找不到的工具不要假裝有；記錄「不可用，需使用者提供資料」。

### repo 的測試慣例

`feature-dev` 的 gate 會逐項對這份清單，所以要在這裡先查清楚「這個 repo 的 PR 除了 AC 測試，還要附什麼」：

- 來源依序：README／CONTRIBUTING／`AGENTS.md`、專案的測試相關 skill、近期幾顆同類已合併 PR 實際附了什麼。
- 常見項目：新增的檔案要有直接的 unit test、新增的共用 UI 元件要有 Storybook story、覆蓋率門檻、snapshot、a11y 檢查。
- 查不到或來源互相矛盾 → 問使用者，不要猜；確定沒有額外慣例就寫 `required: []`。

```yaml
testing:
  commands:
    unit: <指令>
    lint: <指令>
    typecheck: <指令 | N/A>
    build: <指令>
  required:
    - <例：新增的共用 UI 元件要有 story>
    - <例：新增的檔案要有直接的 unit test>
  source: <README／skill／PR 編號>
```

## 步驟 3：解析預設 code review skill

`code-review` skill 需要知道要用哪個 review 引擎。依序找：

1. **明確設定**：`.dev-flow/config.md`、`.opencode/opencode.json(c)`、專案 `AGENTS.md` 是否指定 `codeReviewSkill`／`code_review.engine`。
2. **專案 skills**：`.agents/skills/`、`.claude/skills/`、`.opencode/skills/`、`.codex/skills/` 裡是否有 `code-review`、`review`、`courtroom-code-review` 等。
3. **全域 skills**：`~/.agents/skills/`、`~/.claude/skills/`、`~/.config/opencode/skills/`、`~/.codex/skills/`。
4. **OpenCode commands／agents**：`opencode debug agents`、`opencode debug config`。

判斷：

- 找到多個 → 列給使用者選，不要自己挑。
- 找到一個，且不會自動讀 plan／memory／改檔案 → 用它。
- 找到但會自動讀 plan／memory／改檔案，或是為其他 harness 寫的（例如 Claude Code 專用）而 OpenCode 無法正確載入 → 記錄「不可用於隔離模式」，改用 `code-review` 內建清單。
- 找不到 → 用 `code-review` 內建清單。

> **不要**把 dev-flow 自己的 `code-review` wrapper 當成預設引擎。它是隔離層，不是 review 方法論。預設引擎應該是團隊原本的 review skill；沒有才用 wrapper 的內建清單。

把結果寫進 `config.md`：

```yaml
code_review:
  engine: <skill-id | builtin>
  source: <path>
  isolation_ok: true/false
  fix_policy: ask   # ask：triage 後先問使用者再修；auto：直接修，結案時回報
  notes: ...
```

## 步驟 4：確認 memory 來源

`requirement-review` 可以讀專案 memory，但**不能**讀本次需求的討論過程與各階段 agent 的推理。確認：

- 哪些檔案／MCP 算專案 memory（例如 `AGENTS.md`、`docs/adr/`、memory MCP）。
- 其中是否混有本次任務的需求討論紀錄、ClickUp 原文摘錄、作者推理。
- 若有，先排除那些條目，或建立一份只含專案知識的摘要。

把結果寫進 `config.md`：

```yaml
requirement_review:
  memory_sources:
    - <path / MCP>
  excluded:
    - <需求討論／作者推理相關內容>
```

## 步驟 5：建立工作區

```text
.dev-flow/<TASK-ID>/
├── state.md
└── config.md
```

`config.md` 至少包含：

- Task ID／ClickUp
- repo／base branch／branch
- 協作者／部署單位
- 工具可用性
- code review engine
- memory 來源（requirement-review 用）
- 測試指令與 repo 測試慣例（`testing`）
- 產出位置

`state.md` 用 `dev-flow` 的模板。

## 步驟 6：Handoff

回報：

```text
【Dev Flow】<TASK-ID> — Initial
Gate: PASS / BLOCKED
產出: .dev-flow/<TASK-ID>/config.md
Code review engine: <skill-id | builtin>
下一個: requirement-check
```

若缺少 ClickUp／repo／branch 等關鍵資訊，Gate = `BLOCKED`，不要進入需求階段。

## Gate

| 結論 | 條件 |
| --- | --- |
| `PASS` | Task ID、repo、branch、工具、repo 測試慣例、code review engine、memory 來源已確認並寫入 `config.md` |
| `BLOCKED` | 缺 repo／branch／需求來源；或工具與環境無法確認 |

## 反模式

- 還沒確認 repo／branch 就開始做技術評估。
- 假裝某個 MCP／CLI 可用，實際沒裝。
- 把 dev-flow 的 `code-review` wrapper 當成團隊預設 review 引擎。
- 把本次需求的討論過程／作者推理放進 requirement-review 的 memory 來源。
- 把 bootstrap 做成需求分析；需求分析是 `requirement-check` 的工作。
