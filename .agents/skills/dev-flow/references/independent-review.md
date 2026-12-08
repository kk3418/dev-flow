# Independent Review Protocol

這份文件定義獨立審查的共用規則。實際的 prompt、輸入清單與輸出格式在兩個 skill：

- `../../requirement-review/SKILL.md`：需求審查（對需求討論冷讀、對程式碼熱讀）
- `../../code-review/SKILL.md`：code review（full）與人工 comment 查證（comments）

## 為什麼要獨立

實作者與作者最難看到自己的盲點。獨立 reviewer 的價值來自：

- **沒有作者的理由**：不會被「因為……所以這樣做」說服。
- **沒有先前的討論**：不會被既有結論錨定。
- **不同的 context**：會把沒寫清楚的地方當成缺陷，而不是自動補腦。

要保留這些價值，**不能**把目前對話、需求、作者推理整包丟給 reviewer。給什麼、不給什麼，取決於審查種類。

## 審查類型與 context 隔離

> Code review engine 由 `initial` 解析並寫入 `.dev-flow/<TASK-ID>/config.md` 的 `code_review.engine`；未設定時使用 `code-review` 的內建清單。

| 審查 | Skill／模式 | 時機 | 可以讀 | 不要讀 | 產出 |
| --- | --- | --- | --- | --- | --- |
| 需求與評估審查 | `requirement-review` | 技術確認完成後、實作 gate 前 | `requirement.md` + addendum、`preview.md`、repo code、專案文件、專案 memory | ClickUp 原文、需求討論、`requirement-check`／`implement-preview` 的推理與取捨、先前 review | `review-requirement.md` |
| Code review | `code-review` / full | 階段 5（必要）／pre-merge（選用） | PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、先前 review 結論／triage | `review-code.md`、`review-merge.md` |
| Comment 查證 | `code-review` / comments | 人工 review 後 | 人工 comments、PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、實作方先前的回覆／triage | `review-human.md` |

### 名詞

- **需求討論冷讀**：requirement-review 的 reviewer 不看 ClickUp 原文、需求討論、需求分析者的推理；只看整理後的 Requirement Brief，獨立判斷品質。
- **程式碼熱讀**：reviewer 可以讀 repo code、專案文件、專案 memory，驗證需求的假設與描述。
- **查證與決策分離**：reviewer 只判斷「這條意見是否成立、證據是什麼」；fix／won't fix 由有 context 的實作者決定。

### 為什麼 requirement-review 可以讀 code、requirement 和 preview，卻不能讀需求討論

- 審查標的就是 requirement.md 與 preview.md；它們必須自包含、可驗收，reviewer 看不懂就是它們的缺陷。
- 讀 code 才能驗證需求描述與現狀一致、preview 的假設結案有真實證據。
- 讀 ClickUp 原文與需求討論、或各階段 agent 的推理過程，會讓 reviewer 被過程與立場說服，失去獨立判斷品質的視角；「計劃冷讀」的價值由「討論與取捨冷讀」承接。
- 技術可行性的查證動作由 `implement-preview` 負責；審查只驗證其結案品質，不重做查證。

### 為什麼 code review 不能讀 preview／memory

- `preview.md` 是作者的技術推理與取捨；reviewer 看了會傾向「有寫評估就好」，而不是「code 是否真的正確」。
- Memory 可能含先前的結論、triage、作者推理，會造成 anchoring。
- Code review 的判斷依據應該是：PR、diff、需求卡、PR 附帶文件、code、測試證據。
- **時機**：階段 5 的 full review 在 PR 已建立且 E2E 全部跑完後執行，是必要的；`pre-merge-check` 內的第二次 full review 是選用，由使用者決定。不要讓 reviewer 看還在修的版本。

## 共用規則

1. **全新 session**：用 `subagent`，不要傳 `sessionID`；不要讓 reviewer 繼承目前對話。
2. **唯讀**：reviewer 只能讀與執行測試，不能改檔案、不能 commit。
3. **給原始素材**：diff 用 `git diff`／`gh pr diff`，不要只給作者整理的摘要。
4. **要求證據**：每個 finding 要有檔案:行、為什麼重要、建議；不確定的標「需要確認」。
5. **不要預設 reviewer 是對的**：作者要逐項 triage；reviewer 的判定也可能錯。
6. **查證與決策分離**：reviewer 只查證與建議，不決定 fix／won't fix。
7. **保存原文**：review 輸出原封不動存到 `review-*.md`，不要只留摘要。
8. **一次一個關注點**：可以開多個 reviewer（正確性、安全、測試），但每個都要獨立 context，不要讓它們互相污染。
9. **重大修改後走複查模式**：修正後不重跑一輪全新完整審查，而是「複查」——開**新的** reviewer session，輸入允許包含前一輪 findings 原文與 triage（這是先前 review 結論的唯一例外），任務只有兩個：前一輪 findings 是否確實修好、有沒有帶入新問題。複查確認 → 直接結案進下一階段；沒修好或有新問題 → 依「複查收斂」處理。適用於 `requirement-review` 的複審與 code review 的複查（分別見 `requirement-review/SKILL.md` 與 `code-review/SKILL.md`）。
10. **Memory 衛生**：若 memory／專案文件混有本次需求內容，先排除或改用只含專案知識的摘要。若 harness 自動注入 AGENTS.md／memory，要求 reviewer 忽略與本次任務、技術評估、作者推理有關的內容，並在輸出註明是否受到污染。

## 審查期間凍結

Reviewer 看的必須是同一個版本，複查看的必須只是修正。

- 開 reviewer 前，把 PR head SHA 記進 review log 的「輸入」。
- Reviewer 跑完前不 push、不改 PR description。
- 複查的 diff 只能是「對前輪 findings 的修正」。前輪 head 之後若加了非修正的改動（新功能、重構、與 findings 無關的補測試／story），這些改動**不能用複查帶過**：對這些 commit 另跑一輪 full review（範圍限於這些 commit）。
- 使用者在審查中途要求加東西時，先說明這會讓本輪看的版本過期，請使用者選：取消本輪、改完再審；或等本輪結束，新增的部分另跑 full review。

## 複查收斂（code review）

適用於 `code-review` full／comments 修正後的複查。`requirement-review` 的複審照它自己的準則 6。

- 第一輪複查一定要跑。
- 複查回報「前輪沒修好」→ 修完再複查。
- 複查回報新問題時，依新問題決定：

| 新問題 | 處理 |
| --- | --- |
| 有 blocker／major，或修正會改產品行為 | 修完再複查 |
| 只有 minor／nit，且修正不改產品行為（測試、文字、註解） | 主 agent 修完，逐條附**還原驗證**後結案，不再開 reviewer |

- **還原驗證**：把該條的修正還原，確認對應測試變紅，再改回來；指令與輸出記進 review log。要還原的是「這條 finding 的修正本身」，不是另外挑一種改壞法。
- **上限 2 輪**：第二輪複查後仍需要再複查 → `BLOCKED`，停下由使用者決定（再跑一輪、具名 waiver、或回前面的階段）。
- 要不要先問使用者再修，依 `config.md` 的 `code_review.fix_policy`：`ask`（預設，triage 後先問）或 `auto`（triage 後直接修，結案時一次回報）。不論哪個，blocker 與 Won't fix 都要回報。

## 嚴重度定義

嚴重度是 finding 的**共通詞彙**，用來描述證據的分量；gate 結論不靠數嚴重度，由各 skill 的判斷準則決定（見各 skill 的 Gate 段）。

| 嚴重度 | 定義 | 處理 |
| --- | --- | --- |
| `blocker` | 安全漏洞、資料遺失、規格核心行為錯誤、build／測試失敗、無法回滾 | 逐條確認；承認要修就必須修完，或具名 waiver |
| `major` | 可能造成 bug／regression、重要 AC 缺測試、明顯效能或維運風險 | 修正，或開票 + 具名 waiver |
| `minor` | 邊界案例、可維護性、次要測試缺口 | 可修、可開票、可記錄 |
| `nit` | 風格、命名、個人偏好 | 可忽略，但不要累積太多 |

## Triage

每一條 finding 都要有一行紀錄：

```markdown
| # | 嚴重度 | 問題 | 查證 | 決定 | 理由 | Commit／Ticket |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | blocker | ... | 對照 AC-2、重現 | Fix | ... | abc123 |
| 2 | major | ... | 查 code，實際不會發生 | Won't fix | ... | — |
| 3 | minor | ... | 超出範圍 | Follow-up | ... | TICKET-1 |
```

決定：

- **Fix**：修正，補／改測試。
- **Won't fix**：不修，寫證據與理由。
- **Clarify**：需要需求方／API 擁有者決定。
- **Follow-up**：開票，不在這個 PR 做。
- **Escalate**：與 reviewer 僵持，找 owner／tech lead 決定。

規則：

- **逐條 triage**：每一條 finding 都要逐條確認是否該修；承認要修的必須修完，不能留「之後再說」（硬規則）。
- **複查**：有接受修正時，修完後發一輪複查 review（新 session，只查證修好與沒帶入新問題）；複查確認 → PASS（硬規則）。之後幾輪照「複查收斂」，最多 2 輪。
- Blocker／major 不能只寫「之後再說」；要嘛修，要嘛具名 waiver。
- 不要因為 finding 很多就只挑簡單的修；先處理 correctness 與安全相關的。
- 修正後重跑測試；行為有變就更新 PR。
- 如果 finding 揭露 spec／設計問題，回到前面的階段，不要只補 code。
- Triage 由有 context 的實作者／主 agent 做，不是 reviewer。
- Gate 結論由實作者／主 agent 依各 skill 的判斷準則決定，不是數 blocker／major 的數量。

## 記錄格式

`review-requirement.md` / `review-code.md` / `review-human.md` / `review-merge.md` 建議長這樣：

```markdown
# Review Log — <TASK-ID> — <種類>

- Reviewer session: <id／時間>
- 輸入: <PR head SHA／plan 版本／comment IDs>
- 隔離檢查: <確認沒有違反該審查類型的禁止輸入；或註明污染>
- 結論: PASS / PASS WITH RISKS / BLOCKED

## Findings（原文）

<reviewer 輸出，原封不動>

## Triage

| # | 嚴重度 | 問題 | 查證 | 決定 | 理由 | Commit／Ticket |
| --- | --- | --- | --- | --- | --- | --- |

## 後續

- 回到哪個階段：
- 重跑哪些 gate：
```

## 反模式

- 把目前對話摘要丟給 reviewer，讓它繼承作者的結論。
- 需求審查時給 ClickUp 原文或需求討論，失去討論冷讀效果。
- Code review 時給 plan／memory／先前的 triage，讓 reviewer 被作者意圖錨定。
- 只給作者整理的 diff 摘要，不給原始 diff。
- 讓 reviewer 修改程式碼，失去獨立性。
- 修正後沿用同一個 reviewer session，讓它確認自己的建議（複審也要開新 session，用前一輪 findings 原文當輸入）。
- 把 reviewer 的每個建議當命令，沒有查證。
- 把 reviewer 的判定當最終決定，沒有區分查證與決策。
- 只留下「LGTM」，沒有具體檢查。
- 把 blocker 降級成 minor 只為了通過 gate。
- Reviewer 還在跑就 push，或把新功能／重構混進修正，用複查帶過。
- 複查一輪接一輪，只剩 minor／nit 還繼續開 reviewer。
- Review log 只留摘要，沒有原文與 triage。
