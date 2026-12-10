---
name: implement-preview
description: "技術確認與需求審查：由全新 session 的 subagent 執行，與主 agent／需求作者的 context 完全隔離（不給 ClickUp 原文、需求討論與各階段推理）。subagent 依 guideline 自行判斷查證深度做技術評估與可行性查證，並以程式碼熱讀審查需求品質（明確、覆蓋、可驗收、與現狀一致）；findings 由主 agent triage，需要改寫需求原文時停下詢問使用者走需求補充。技術確認階段使用。"
---

# Implement Preview（技術確認與需求審查）

## 這個 skill 在做什麼

在動手寫 code 之前，對 `requirement.md` 做一次**技術評估、可行性查證與需求審查**：

- 要碰哪些模組、資料表、服務？技術選擇是什麼（語言、框架、API 設計、新增依賴、三方服務）？
- 這些假設在這個 codebase 與環境裡**真的成立嗎**？——查證，不要猜。
- requirement.md 的需求與 AC 站得住嗎？——對照 code 現狀審查，不是文件層面自查。

**執行者是全新 session 的 subagent，不是主 agent。** 主 agent 有 ClickUp 原文、需求討論與 `requirement-check` 的推理在 context 裡，自己審會被過程與立場說服；隔離的 subagent 才能把沒寫清楚的地方當缺陷，而不是自動補腦。主 agent 的角色是：準備輸入、triage findings、與外部對齊、定稿與判斷 gate。

**大原則：能本地跑就在本地跑，用 mock data 查證。** 本地查證不了的，才升級到 DB 直連（唯讀）或線上環境（staging）；升級要在 `preview.md` 註明原因。線上驗證不動真實資料、用完還原。

## 隔離規則（最重要）

### 可以給 subagent

- `.dev-flow/<TASK-ID>/requirement.md`（含「需求補充」節）
- repo 程式碼（唯讀）
- 本機執行環境（可以本地跑指令、起服務、用 mock data 查 DB）
- 專案文件：README、`docs/`、ADR、API doc、runbook
- 專案 memory：`config.md` 的 `implement_preview.memory_sources`（架構決策、慣例、known pitfalls；已排除需求討論與作者推理）

### 絕對不要給 subagent

- ClickUp 原文／連結、需求討論紀錄、comment 串
- `requirement-check` agent 在 conversation 裡的推理、取捨、辯解
- 先前的 review 結論或 triage（複查模式例外，見 Handoff）
- 本次任務的 review log

> **Memory 衛生**：若 memory 或專案文件混有本次需求的討論過程／作者推理，先排除那些條目，或改用只含專案知識的摘要。若 harness 自動注入 memory／AGENTS.md，要求 subagent 忽略與本次任務、需求討論有關的內容。

## 查證深度 guideline

**深度由 subagent 判斷，沒有固定流程或輪數，也不分改動大小。** 逐條假設決定要查到什麼程度，把「查到哪一層、為什麼這樣就夠」記進假設清單的查證方式：

| 假設類型 | 查證深度 |
| --- | --- |
| 讀 code／文件就能回答（既有 utility、pattern、慣例） | 讀就結案，附檔案:行 |
| runtime 行為、資料形狀、整合邊界 | 本地跑起來，用 mock data 驗證 |
| 對外契約（跨端 API、三方服務） | 產出契約草案與待確認問題；三方服務查官方文檔（使用方法、auth、限制、quota） |
| schema／migration、部署、auth／payment 等高風險區 | 深入查證；「應該可以」不是結局 |
| 本地查不了的 | 升級 DB 直連（唯讀）或 staging；註明原因 |

判斷原則：**錯了代價越高，查得越深**。需求核心行為、不可逆變更（migration、對外 API）、安全相關的假設，不能用「讀過 code 應該沒問題」結案；沿用既有模式的小修，不需要為了流程跑儀式性查證。

## 需求審查 guideline

查證的同時，對 `requirement.md`（含需求補充）做以下審查——**用程式碼查證的方式**：每個疑點都對照 repo code、專案文件驗證，不是讀一遍文件就簽過：

1. **需求明確**：沒看過 ClickUp／需求討論的人能理解要做什麼——問題、目標、範圍（in／out scope）、non-goals、名詞定義、假設都寫清楚。看不懂就是 `requirement.md` 的缺陷，不是去要 ClickUp。
2. **覆蓋完整**：每個 R 至少一個 AC、沒有孤兒 AC、有 negative case 與邊界、沒有偷偷新增的行為、AC 之間不矛盾。
3. **AC 可驗收**：每個 AC 可觀察、可測試、沒有實作細節；Given/When/Then（或明確 checklist）完整。
4. **與現狀一致**：需求描述與現有功能／資料／流程一致——這條靠查證，不靠文件互讀。

需求審查的 finding 只收**原需求自己的問題**；原需求沒要求、不做也不影響驗收的改善建議，標為 out of scope 建議，不要寫成需求缺漏。

發現需要**改寫需求原文**或**範圍／目標分歧**才能解決的問題時，標記為「需停下詢問使用者（改原文走需求補充）」，不要建議直接修改 `requirement.md`。

嚴重度用共通詞彙描述證據分量（gate 結論依 Gate 準則判斷，不數數量）：`blocker`＝規格核心缺失／AC 不可驗收；`major`＝覆蓋缺漏、與現狀不一致、假設結案無證據；`minor`＝措辭、邊界、假設標示不完整；`nit`＝格式與偏好。

## 產出

`.dev-flow/<TASK-ID>/preview.md`：

```markdown
# Implement Preview — <TASK-ID>

## 1. 技術評估
- 要碰的模組／檔案／資料表／服務:
- 技術選擇: 語言／框架／API 設計／新增依賴／三方服務（附使用方法與文件）
- 全新 repo 時: repo 決策（框架、專案結構、build 工具）

## 2. 假設清單（逐條結案）
| # | 假設 | 查證深度（依 guideline） | 查證方式與結果 | 證據 |
| --- | --- | --- | --- | --- |
| A-1 | ... | 讀 code 即可 | ... | <檔案:行> |
| A-2 | ... | 本地跑 + mock data | 成立 | <指令與輸出> |

## 3. 對外依賴與契約對齊（沒有對外依賴時標 N/A）
### 跨端協作
| 對接點 | 對方（團隊／owner） | 契約草案（endpoint／欄位／錯誤格式） | 對齊狀態 | 待確認問題 |
| --- | --- | --- | --- | --- |

### 三方服務
| 服務 | 用途 | 文檔連結 | 使用方法／auth／限制／quota | 驗證方式 |
| --- | --- | --- | --- | --- |

## 4. 需求審查（對照程式碼）
| # | 嚴重度 | 問題（需求缺漏／AC 不可驗收／與現狀矛盾） | 證據（檔案:行／AC） | 建議 |
| --- | --- | --- | --- | --- |

（沒有 findings 時寫「無」；需求明確、覆蓋、可驗收、與現狀一致）

## 5. 驗證紀錄
- 本地執行的指令與結果
- 環境升級（DB／staging）的原因與還原方式

## 6. 風險與未解
| # | 風險 | 影響 | 緩解 | 負責人 |
| --- | --- | --- | --- | --- |

## 7. 結論
- Gate: PASS / PASS WITH RISKS / BLOCKED
- 理由:
```

## 步驟 1：主 agent 準備 packet

- 確認 `requirement.md`（含需求補充）是最新版。
- 依上面的隔離規則備妥輸入；**不要**把 ClickUp 原文、需求討論、`requirement-check` 的推理放進 packet。
- 確認 memory 來源已排除本次需求的討論與作者推理（`config.md` 的 `implement_preview.memory_sources`）。

## 步驟 2：開 subagent 執行

用 `subagent` 開**全新 session**，不要傳 `sessionID`；一次一個，唯讀 repo。Prompt 要點：

```text
你是技術確認與需求審查 agent。你與需求作者、主 agent 的 context 完全隔離：
你不會看到 ClickUp 原文、需求討論紀錄、或任何 agent 的推理。
你只會看到：

- Requirement Brief（requirement.md，含需求補充）
- repo 程式碼（唯讀）
- 本機執行環境（可以本地跑指令、起服務、用 mock data 查 DB）
- 專案文件（README、docs、ADR、API doc、runbook）
- 專案 memory（架構決策、慣例、known pitfalls；已排除本次需求的討論與推理）

請不要要求提供 ClickUp 或需求討論；若需求文件 context 不足，視為需求文件的缺陷。

任務：

1. 技術評估：要碰什麼模組／資料表／服務；技術選擇；盤點對外依賴
   （跨端協作點、三方服務）。
2. 假設清單：逐條依查證深度 guideline 判斷要查多深，查到結案；
   每條標「成立／不成立／有風險」，附證據。「應該可以」不是結局。
3. 需求審查：逐項檢查需求明確、覆蓋完整、AC 可驗收、與現狀一致；
   每個疑點對照程式碼驗證，問題記進需求審查表（嚴重度、證據、建議）。
4. 對外依賴：跨端對接點產出 API 契約草案與待確認問題；
   三方服務查官方文檔（使用方法、auth、限制、quota）。

規則：
- 唯讀 repo；不修改程式碼、不 commit；mock data 與驗證腳本放 temp，不進 repo。
- 本地起來的服務／容器用完關掉；連 DB 只用唯讀或 mock。
- 只回報有證據的問題；不確定就標「需要確認」，不要猜。
- 需要改寫需求原文才能解決的，標記「需停下詢問使用者」，不要建議直接改 requirement.md。

輸出：preview.md 草稿（含假設清單、需求審查表、契約草案、風險）
與結論（PASS / PASS WITH RISKS / BLOCKED，附理由）。
```

## 步驟 3：主 agent triage 與收斂

- **自己再查一次，不要盲信**：subagent 可能誤解 codebase 或需求意圖；用 code、spec、重現結果反駁。
- 需求審查 findings 逐條決定並記 triage 表；決策：**Fix**（修正＋補查證）／**Won't fix**（附證據與理由）／**Clarify**（問使用者／owner）／**Follow-up**（開票）。**需要改寫需求原文或範圍／目標分歧 → 停下詢問使用者**，確認後寫進 `requirement.md` 的「需求補充」節；AC 缺漏、措辭 → 一樣寫進「需求補充」節；原需求沒要求的改善建議 → out of scope，不進補充。
- 假設不成立 → 回 `requirement-check`（需求根因，走需求補充）或改技術選擇。
- **對外依賴對齊**：主 agent／使用者帶著 subagent 的契約草案與對方實際對齊；結果（確認／修改／待回）記回 `preview.md`。對方尚未回應不是失敗，但要列進「待確認問題」並帶進風險。沒有對外依賴就標 `N/A`。
- 有新發現需要補查證 → 帶著該問題再開一個聚焦的 subagent（同樣隔離規則），不用重跑整包。
- 定稿 `preview.md`，進 Gate。

## Gate

由主 agent 依以下準則判斷（subagent 的結論是輸入，不是最終決定）：

| 結論 | 條件 |
| --- | --- |
| `PASS` | 隔離執行完成；假設清單全部結案，查證深度與代價相稱（高風險區沒有靠猜）；需求審查 findings 已 triage（需求明確、覆蓋、可驗收、與現狀一致，或問題已有歸宿）；技術選擇明確；契約狀態清楚（已對齊或 N/A）；可以進實作 |
| `PASS WITH RISKS` | 可以進實作，但有留待實作驗證的風險或待對方回應的契約問題；每項有負責人與緩解方式 |
| `BLOCKED` | 技術不可行；需求核心 spec／AC 缺失或不可驗收；需求技術上矛盾（停下詢問使用者）；本地與環境都無法查證關鍵假設；契約問題卡住需求核心行為且無法繞過 |

判斷看準則，不是數問題的數量。

## 步驟 4：Handoff

- Gate 通過後，把 `preview.md` 交給實作（`feature-dev`）：技術選擇、假設結案清單、需求審查 findings 與處置、契約草案與待確認問題、風險。
- **API 契約、部署順序、rollback 的最終版由實作 agent 在發 PR 時寫進 PR**（PR 的「行為變動」與「合併策略」段）；契約草案與對齊結果是實作的輸入，不是 sign-off。
- requirement 之後有變更（需求補充）、依需求 findings 修正後、或實作階段（`feature-dev`）技術選擇改變回頭 → 用**複查模式**：新 subagent（同樣隔離規則）帶前一輪評估與 findings 原文，只查證變更部分的假設與需求仍然成立；確認即結案進實作，不重跑整包。

## 反模式

- 主 agent 在自己的 context 裡做查證與需求審查，不開隔離 subagent——被需求討論與自身推理錨定。
- 把 ClickUp 原文、需求討論、`requirement-check` 的推理放進 subagent 的 packet。
- 不跑不查，用「應該可以」把假設寫成結論。
- 需求審查只在文件層面互讀，沒有對照程式碼驗證需求與現狀一致。
- 需求核心或高風險區的假設（schema、對外 API、安全）只靠讀文件結案，沒有實際查證。
- 為了流程跑儀式性查證：所有假設都全套跑一樣的深度，與出錯代價不相稱。
- 主 agent 盲信 subagent 的 findings，沒有自己 triage。
- 本地能查證的事跑去動線上環境；或線上驗證動了真實資料、用完不還原。
- 三方服務不查官方文檔，憑印象或部落格文章就寫進技術選擇。
- 把 mock data／驗證腳本 commit 進 repo，或改了 repo 程式碼來「配合驗證」。
- 在這個階段就把部署順序／API 契約定死；那是實作後 PR 裡的事。
- 需求有問題時直接改寫 `requirement.md`，沒有停下詢問使用者、寫進「需求補充」節。
