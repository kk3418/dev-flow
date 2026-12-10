---
name: skill-authoring
description: "製作與修改 dev-flow skills 的參照：改動該放哪（回到 dev-flow 或留在單一 repo）、寫法慣例、跨檔一致性檢查、格式檢查 script。維護 dev-flow repo 本身時使用，不屬於開發流程的任何階段，也不發布到全域。"
---

# Skill Authoring（製作與修改 skill 的參照）

## 這個 skill 在做什麼

新增或修改 `.agents/skills/` 底下的 skill、`AGENTS.md`、`README.md` 時照這份做。它管三件事：

1. 這個改動該不該進 dev-flow。
2. 怎麼寫才跟其他 skill 一致。
3. 改完怎麼檢查。

這個 skill 只在 dev-flow repo 裡用，不連結到全域 skill 資料夾。

## 先判斷改動該放哪

使用流程時發現要調整，先分清楚是流程的問題還是那個 repo 的問題。判斷原則：**換一個 repo、換一張卡，這條還成立嗎？**

| 情況 | 放哪 |
| --- | --- |
| 換 repo 還成立（流程順序、gate、審查隔離、判斷準則） | dev-flow 的 skill |
| 只對單一 repo 成立（啟動指令、測試慣例、工作區位置、協作者） | 那個 repo 的 `config.md`，由 `initial` 寫入 |
| 只對單一任務成立 | 那次任務的 `state.md` |
| 一次性的意外，沒有重複的跡象 | 先不改，記下來，第二次再遇到才進 skill |

全域的 skill 是指向這個 repo 的連結。**在別的 repo 工作時不要直接改 skill 檔**——那會改到這裡的工作區，而且沒有分支、沒有檢查。先把要調整的事記下來，回到 dev-flow repo 開分支再改。

## 寫法慣例

### 結構

每個階段 skill 依序有這些段落；不適用的省略，不要留空標題：

| 段落 | 內容 |
| --- | --- |
| frontmatter | `name` 與資料夾同名（lowercase kebab-case）；`description` 寫「做什麼＋哪個階段使用」，一句話讓 agent 判斷要不要載入 |
| 目標／這個 skill 在做什麼 | 這個階段要達成什麼，以及它不做什麼 |
| 前置 | 進來前要有的工件與上一個 gate |
| 步驟 | 編號的步驟；每步寫清楚產出寫到哪個檔 |
| Gate | 表格：`PASS`／`PASS WITH RISKS`／`BLOCKED` 各自的條件 |
| Handoff | 下一個要載入的 skill、交接什麼 |
| 反模式 | 這個階段實際發生過或最容易犯的錯，一條一句 |

給 subagent 的 prompt 與輸出模板放在 code fence 裡，讓使用者看得出哪些字會原樣送出去。

### 判斷寫成 guideline，不寫成清單

需要判斷的地方（做多深、要不要做、算不算問題），寫**判斷原則＋一兩個例子**，原則通常是「這件事出錯的代價」。不要寫固定輪數、固定數量、逐項必做的清單。

- 清單若保留當提示，明寫「是提示，不是逐項打勾」。
- 例子用括號或「例：」帶出，讓讀的人看得出那不是規則本身。

### 硬規則要少，而且標出來

不能靠判斷的事才寫成硬規則：逐條確認、承認要修就修完、複查、審查隔離、合併要使用者同意。寫法是 `**硬規則—名稱**：內容`，並交代為什麼不能放軟。一個 skill 的硬規則超過五六條時，先檢查是不是把 guideline 寫成了規則。

階段本身可以跳過（規則在 `dev-flow` 的「跳過規則」），所以 skill 裡不要再寫「本階段不得跳過」。

### 一條規則只定義在一處

同一條規則在兩個檔各寫一遍，遲早會不一致。定義放在下表的位置，其他地方只寫一句話並指過去：

| 規則 | 定義在 |
| --- | --- |
| 階段順序、gate 進出、跳過、回溯 | `dev-flow` |
| PR 標題、段落、版面 | `feature-dev/references/pr-conventions.md` |
| 需求補充與 out of scope 的判斷 | `requirement-check` |
| 審查隔離、嚴重度、triage、複查收斂 | `self-review`；需求審查的在 `implement-preview` |
| 行為測試的範圍、副作用盤點、畫面比對 | `behavior-verify` |
| 合併與收尾 | `merge` |
| 任務設定項目（`config.md` 的欄位） | `initial` |

例外是流程總表與產出物清單：`AGENTS.md`、`README.md`、`dev-flow` 三處都有，改其中一處就要三處一起改。

### 產出物要有人寫

列在產出物清單的每個檔，都要有某個階段 skill 的某個步驟明寫「把什麼寫進這個檔」。新增工件時同時改清單與負責寫它的步驟；移除時全 repo 搜檔名。

### 不綁特定 agent 品牌

主體用中立的說法（「全新 session 的 subagent」「工具呼叫紀錄」）。只有某個品牌才有的做法，獨立成一小段並在標題寫品牌名（例：「Claude Code 的做法」），其他品牌寫「用它自己的機制做同樣的事；做不到就記未驗證」。沒驗證過的品牌不要寫猜測的路徑或指令。

### 有明確對錯的檢查寫成 script

結果不該因 agent 而異的檢查，放在 skill 目錄的 `scripts/` 底下；skill 內文只寫什麼時候跑、每個 exit code 怎麼處理。需要讀懂內容才能判斷的才留給 agent。

### 文字

- 繁體中文，全形標點；技術名詞、檔名、指令維持原文並用反引號。
- 寫現在的規則，不寫沿革（某天某個 PR 發生什麼事）；理由用一句話講原因即可。
- 表格每列欄數一致；沒有內容的格寫 `—`。
- 不寫給特定人的指示，不寫內部代號。

## 步驟

### 步驟 1：開分支

在 dev-flow repo 開新分支再改，不直接改 `master`。

### 步驟 2：修改

照「寫法慣例」改。改名或刪除 skill、工件、段落時，先全 repo 搜舊名稱，連 `README.md` 與 `AGENTS.md` 一起處理。

### 步驟 3：跨檔一致性檢查

script 查不到的部分，改完後自己對一遍。範圍依改動判斷：只改單一 skill 內部的措辭，看前三項即可；動到階段、gate、工件或規則的歸屬，全部都看。

- 這次改的規則，在其他檔有沒有另一份說法？有就改成指向，或一起改。
- 被改的 skill，它的 frontmatter `description` 還符合內容嗎？`README.md` 的 skill 表那一列呢？
- 上一個階段的 Handoff、下一個階段的前置，還對得上這個 skill 的 Gate 嗎？
- 流程總表三處（`AGENTS.md`、`README.md`、`dev-flow`）的階段、skill 名、gate 描述一致嗎？
- 審查隔離矩陣（`AGENTS.md`、`README.md`、`dev-flow`）與各審查 skill 自己的可讀／不可讀清單一致嗎？
- `AGENTS.md` 的「不要」與各 skill 的反模式，有沒有還在禁止已經放寬的事，或漏了新加的硬規則？
- `initial` 產生的 `config.md` 欄位，與其他 skill 讀的欄位名稱一致嗎？

### 步驟 4：跑格式檢查

```bash
node .agents/skills/skill-authoring/scripts/check-skills.mjs
```

它檢查：frontmatter（`name` 與資料夾同名、有 `description`）、code fence 成對、表格欄數、簡體字、`.agents/skills/…` 與 `scripts/`／`references/` 路徑是否存在、產出物清單三處一致且每個檔都有階段 skill 提到。

| exit | 意思 |
| --- | --- |
| 0 | 通過 |
| 1 | 列出每個問題的檔案與行號；修完再跑 |

簡體字是用常見字比對，報出來的逐個確認；確定是繁體也用的字就從 script 的清單拿掉。

### 步驟 5：交給使用者

說明改了哪些檔、哪些是連帶修改、哪些沒驗證（例如沒有實際拿任務跑過）。commit、push、合併都等使用者指示。

## Gate

| 結論 | 條件 |
| --- | --- |
| `PASS` | 格式檢查 exit 0；一致性檢查做過且沒有留下兩份說法；連帶的 `AGENTS.md`／`README.md` 已同步 |
| `PASS WITH RISKS` | 檢查通過，但改動沒有實際跑過流程，或有刻意留待之後處理的不一致（寫明是哪一處） |
| `BLOCKED` | 格式檢查沒過；或改動與現有硬規則衝突，需要使用者決定 |

## 反模式

- 在別的 repo 直接改全域的 skill 檔。
- 把單一 repo 的做法寫進流程 skill。
- 同一條規則在兩個檔各寫一份，只改了其中一份。
- 產出物清單多了一個檔，卻沒有任何步驟寫它。
- 把判斷寫成固定清單或固定輪數；或把 guideline 標成硬規則。
- 主體寫死某個 agent 品牌的工具名或路徑；或替沒驗證過的品牌猜做法。
- 改名、刪除之後沒有全 repo 搜舊名稱。
- 只跑格式檢查就當一致性也檢查過了。
