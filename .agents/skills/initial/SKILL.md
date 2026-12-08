---
name: initial
description: "Dev Flow 初始化：在任務開始前確認 Task ID／repo／branch／協作者／部署單位，解析環境工具（含 DB／後端／前端啟動指令）與 memory 來源，建立 .dev-flow/<TASK-ID>/ 與 config.md，然後交給 dev-flow。"
---

# Initial

## 這個 skill 在做什麼

每次開始一個新的 dev-flow 任務，先跑這個 skill。它只做 bootstrap，不做需求分析、不做技術評估、不改 code。

產出：

- `.dev-flow/<TASK-ID>/state.md`
- `.dev-flow/<TASK-ID>/config.md`
- 已確認的 Task ID、repo、branch、工具、memory 來源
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
- repo 的啟動指令：DB（docker compose 等）、migration／seed、後端、前端（`behavior-verify` 起環境用）
- 瀏覽器自動化（如 Playwright；行為測試選用）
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

## 步驟 3：確認 memory 來源

`implement-preview` 的查證 subagent 可以讀專案 memory，但**不能**讀本次需求的討論過程與各階段 agent 的推理。確認：

- 哪些檔案／MCP 算專案 memory（例如 `AGENTS.md`、`docs/adr/`、memory MCP）。
- 其中是否混有本次任務的需求討論紀錄、ClickUp 原文摘錄、作者推理。
- 若有，先排除那些條目，或建立一份只含專案知識的摘要。

把結果寫進 `config.md`：

```yaml
implement_preview:
  memory_sources:
    - <path / MCP>
  excluded:
    - <需求討論／作者推理相關內容>
```

## 步驟 4：建立工作區

```text
.dev-flow/<TASK-ID>/
├── state.md
└── config.md
```

`config.md` 至少包含：

- Task ID／ClickUp
- repo／base branch／branch
- 協作者／部署單位
- 工具可用性（含 DB／後端／前端啟動指令）
- memory 來源（implement-preview 查證 subagent 用）
- 測試指令與 repo 測試慣例（`testing`）
- self-review 修正策略（`self_review.fix_policy`：`ask`（預設，triage 後先問使用者再修）或 `auto`（直接修，結案時回報））
- 產出位置

`state.md` 用 `dev-flow` 的模板。

## 步驟 5：Handoff

回報：

```text
【Dev Flow】<TASK-ID> — Initial
Gate: PASS / BLOCKED
產出: .dev-flow/<TASK-ID>/config.md
下一個: requirement-check
```

若缺少 ClickUp／repo／branch 等關鍵資訊，Gate = `BLOCKED`，不要進入需求階段。

## Gate

| 結論 | 條件 |
| --- | --- |
| `PASS` | Task ID、repo、branch、工具（含環境啟動指令）、repo 測試慣例、memory 來源已確認並寫入 `config.md` |
| `BLOCKED` | 缺 repo／branch／需求來源；或工具與環境無法確認 |

## 反模式

- 還沒確認 repo／branch 就開始做技術評估。
- 假裝某個 MCP／CLI 可用，實際沒裝。
- 沒查環境啟動方式（DB／後端／前端），讓行為測試階段起不了環境。
- 把本次需求的討論過程／作者推理放進查證 subagent 的 memory 來源。
- 把 bootstrap 做成需求分析；需求分析是 `requirement-check` 的工作。
