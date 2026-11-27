---
name: e2e-verify
description: "用 Playwright 在本機自動跑 E2E，將測試案例留在 repo，產出對應 AC 的測試清單與證據。測試階段使用。"
---

# E2E Verify

## 目標

用真實瀏覽器驗證關鍵使用者旅程，並把測試**留在 repo**，成為可重跑的 regression suite。不是手動點一遍截圖交差。

**程式寫完後，先在**本機**跑一輪完整 E2E，確認全部通過，再把結果記錄到 PR。** 若本機真的無法重現（例如需要外部 sandbox），才改用指定的 staging 環境，並在 PR 註明原因。CI 是選用，不是這個階段的前提。

預設由 agent 自動執行 Playwright suite，不需要使用者手動跑；若主 context 很大或需要平行作業，再開獨立的 E2E subagent（見下方）。

本機 E2E 全部通過後，才進入 `code-review`（full）。這個順序很重要：reviewer 看到的必須是已驗證的 PR，而不是還在修的版本。

## 前置

- `feature-dev` 的 gate 已通過，PR 可執行。
- 有 `requirement.md` 的 AC 清單與 `plan.md` 的測試計劃。
- 知道怎麼啟動 app、測試環境、測試資料、登入方式。
- repo 已有 Playwright 設定；若沒有，先提出最小設定並取得同意。

## 步驟 1：選 E2E 場景

不是每個 AC 都需要 E2E。優先選：

- 核心使用者旅程（註冊、結帳、付款、建立訂單）
- 跨頁面／跨服務的行為
- 權限與角色差異
- 資料持久化與重新載入
- 容易 regression 的關鍵路徑
- 過去發生過 bug 的地方

不適合 E2E 的（用 unit／integration 覆蓋）：

- 純計算、格式轉換
- 大量邊界組合
- 需要極端環境設定的情況

建立矩陣：

| AC | E2E 場景 | 優先級 | 檔案 | 狀態 |
| --- | --- | --- | --- | --- |
| AC-1 | 註冊成功 | P0 | `e2e/auth.spec.ts` | ... |
| AC-2 | 未驗證 email 不能結帳 | P0 | `e2e/checkout.spec.ts` | ... |

## 步驟 2：探索，然後固化

- 用瀏覽器自動化／Playwright MCP 探索流程、找穩定 selector、確認測試資料。
- 探索完要把流程寫成 repo 裡的 Playwright test，不要只留截圖或對話紀錄。
- 若探索發現產品 bug，回報給實作階段，不要為了讓測試過而繞過或改產品行為。

## 步驟 3：寫測試

### 沿用 repo 慣例

- 先讀 `playwright.config.*`、既有 spec、fixture、page object、helper。
- 沿用資料夾結構、命名、tag、project 設定。
- 不要另外引入第二套 E2E 框架。

### Selector

- 優先 `data-testid` 或穩定的 test id。
- 使用者可見的語意用 `getByRole`、`getByLabel`、`getByText`。
- 避免依賴 CSS class、DOM 階層、XPath、nth-child。
- 若缺少 test id，加一個小的、語意清楚的 `data-testid`；不要用醜陋的 selector 硬抓。

### 等待與 assertion

- 用 web-first assertion：`await expect(locator).toBeVisible()`、`toHaveText()`、`toHaveURL()`。
- 不要 `waitForTimeout`；不要用固定 sleep 等 API。
- 等狀態，不要等時間。
- 每個測試要有明確的 success 與 failure assertion，不要只「有跑到」。

### 測試資料與隔離

- 每個測試建立自己的資料（unique email／order id），不要共用帳號。
- 測試後清理，或使用可丟棄的 tenant／sandbox。
- 平行執行要安全；避免共用可變狀態。
- 外部不穩定服務可 mock；**不要 mock 被測功能本身**。
- 登入用 `storageState`／setup project，不要在每個 test 重複登入。
- 敏感資料用環境變數，不要寫進 repo。

### 範例

```ts
import { test, expect } from '@playwright/test';

test('AC-2: 未驗證 email 不能結帳 @e2e', async ({ page }) => {
  await page.goto('/checkout');
  await page.getByTestId('email').fill('unverified@example.com');
  await page.getByTestId('pay').click();

  await expect(page.getByRole('alert')).toHaveText('請先驗證 Email');
  await expect(page).toHaveURL(/\/checkout$/);
});
```

## 步驟 4：在本機執行與留下證據

程式寫完後，先在**本機**跑完整 suite；全部通過才進 PR 記錄與 code review。若真的只能在 staging 跑，在 PR 註明原因。不要只依賴 CI，也不要把「CI 還沒跑」當成還沒驗證的藉口。

用 repo 的指令；沒有特別規定時：

```bash
npx playwright test
npx playwright test --project=chromium
npx playwright test --trace on
npx playwright show-report
npx playwright show-trace <trace-path>
```

建議設定：

- `trace: 'retain-on-failure'` 或 `on-first-retry`
- `screenshot: 'only-on-failure'`
- `video: 'retain-on-failure'`
- 若 CI 有跑 E2E，上傳 HTML report、trace、screenshot 為 artifact

留下：

- 執行指令與環境（local／staging、browser）
- 執行時的 branch 與 commit SHA
- 通過／失敗數
- 失敗的 trace／截圖路徑
- 對應的 AC

## 步驟 5：處理 flaky

- 先重現：`npx playwright test <file> --repeat-each=5`。
- 找根因：race condition、動畫、API 延遲、測試資料污染、selector 不穩。
- 修根因，不要用 `retry` 掩蓋。
- 真的無法立即修，隔離（`test.fixme` 或 quarantine）並開票，在 PR 註明。
- 不要把 flaky test 當成通過。

## 步驟 6：PR E2E 清單

把**本機執行**的結果補進 PR，不要只貼 CI 連結：

```markdown
## E2E 測試清單
| # | 測試 | 對應 AC | 檔案 | 結果 | 證據 |
| --- | --- | --- | --- | --- | --- |
| 1 | 註冊成功 | AC-1 | `e2e/auth.spec.ts` | PASS | 本機 `npx playwright test` 輸出／trace 路徑 |
| 2 | 未驗證 email 不能結帳 | AC-2 | `e2e/checkout.spec.ts` | PASS | ... |

執行環境：local（預設）／staging（例外，註明原因）、browser、branch、commit SHA
未自動化 / 缺口：
- AC-5 需要實體簡訊，改用 staging 手動驗證，步驟見 ...
```

## 步驟 7（選用）：CI

這一步不是強制。repo 已經有 E2E CI，或有明確需求時再做。

- 若已有 CI，確認 E2E 會被執行；若是 required check，確認 branch protection 有設。
- 若 CI 環境無法跑（例如需要外部付款 sandbox），本機或 staging 的執行證據已經足夠，不一定要為此新增 CI job。
- 若 CI 有上傳 artifact，確認失敗時可追；沒有也不阻擋這個階段的 gate。

## 用獨立 E2E agent

若主 context 已經很大，或需要平行作業，可以開一個全新的 subagent 專門寫／跑 E2E：

```text
你是 E2E 測試 agent。目標：用 Playwright 驗證以下 AC，並把測試留在 repo。

輸入：
- AC 清單：...
- 啟動指令：...
- 測試環境與資料：...
- repo 的 Playwright 設定與既有測試慣例：...

步驟：
1. 讀 playwright.config 與既有測試，沿用慣例。
2. 為適合 E2E 的 AC 寫測試；不適合的說明原因。
3. 用穩定 selector、web-first assertion、獨立測試資料。
4. 在本機執行測試，收集失敗證據（trace/screenshot）。
5. 回報：測試清單、AC 對應、本機執行環境、指令、結果、缺口。

限制：
- 不要修改產品程式碼來讓測試通過；發現產品 bug 要回報。
- 不要用 waitForTimeout 或固定 sleep。
- 不要刪除或 skip 既有測試來讓 suite 變綠。
```

主 agent 要驗證 subagent 的結果，不要直接相信「全過」。

## Gate

| 結論 | 條件 |
| --- | --- |
| `PASS` | 本機 E2E 全部通過（或 staging 例外已註明）；測試已 commit；PR 已記錄指令、環境、結果與證據（CI 非必要） |
| `PASS WITH RISKS` | 有明確的環境限制或缺口；已記錄手動驗證方式與 ticket |
| `BLOCKED` | 關鍵 E2E 失敗；測試不穩定且未隔離；測試沒有進 repo |

通過後載入 `code-review`（full 模式）；code review triage 完成後，再載入 `review-response`（若已有人工 review）；完成後進入 `pre-merge-check`。

不要在 E2E 還沒全部跑完時送 code review。

## 反模式

- 只用瀏覽器手動點一遍，沒有留下測試。
- 測試寫在 repo 外，或只貼在 PR comment。
- 用 `waitForTimeout` 讓測試「比較穩」。
- 用 CSS／XPath 抓不穩定的元素。
- 所有測試共用一個帳號，導致平行執行互相污染。
- 為了讓測試過而改產品行為或 skip 測試。
- 把 flaky test 重跑到過就當成沒問題。
- E2E 清單只寫「已測試」，沒有對應 AC 與證據。
- 沒有在本機跑過完整 E2E 就送 code review，只等 CI。
- PR 只貼 CI 連結，沒有本機執行指令、環境與結果。
- 把「CI 有沒有跑 E2E」當成這個階段的必要條件；沒有 CI 就卡住，不先留下本機或 staging 的執行證據。
- E2E 還沒全部跑完就送 code review。
