---
name: merge
description: "合併與收尾：PR 無阻斷問題且使用者同意時觸發（合併是 sign-off，不能自己宣告）——檢查並解決合併衝突、全套測試跑一遍、通過後合併、若 diff／行為／測試案例有實質變動才更新 PR 描述，最後依 initial 確認的項目收尾（上線確認、總覽文件、交付文件、卡片完成、follow-up）；不適用記 N/A。合併階段使用。"
---

# Merge（合併與收尾）

## 觸發條件

- **PR 無阻斷問題**：階段 6 的 code review 已結案（承認要修的已修完並經複查確認，不修的有具名 waiver），人工 review 已處理完。
- **使用者同意合併**——合併是 sign-off，不能由實作者自己宣告通過；使用者沒點頭就停在這裡。

職責邊界：正確性已由 code review 把關，這裡**不重做逐行審查**；只確認可安全合併、執行合併、合併後收尾。

## 步驟 1：衝突檢查與解衝突

```bash
git fetch origin <base>
git log --oneline origin/<base>..HEAD
git diff --stat origin/<base>...HEAD
gh pr list --state open --json number,title,headRefName
```

- **與 base 的衝突**：先理解兩邊意圖再解，不要盲目 `--ours`／`--theirs`；語意衝突（不是單純文字）找兩邊作者確認；解完跑衝突檔案的相關測試；記錄「為什麼這樣解」，避免之後又被改回去。
- **與其他 open PR／分支的衝突**：同一模組／檔案、相同 migration 編號／順序、共用 schema／i18n／lockfile、feature flag 名稱。確認合併順序（migration 先、BE 後 FE、flag 最後開）、downstream PR 誰 rebase。

## 步驟 2：全套測試跑一遍

解衝突／rebase 到最新 base 之後，對**最終狀態**跑：

- lint／typecheck
- unit／integration
- 行為測試（`behavior-verify` 留在 repo 的測試）

紅就是紅：不能為了合併 skip／刪測試；失敗回實作修正，再回來重跑。合併前順手確認：CI 綠（若 repo 有 CI）、approvals 足夠、feature flag 預設關閉、沒有 secret／debug code。

## 步驟 3：合併

- PR「合併策略」段已寫（合併順序、部署順序、feature flag、rollback）；有缺就補進 PR 再合。
- 依 repo 慣例合併（squash／merge／rebase）、刪 branch（依慣例）。
- 部署順序有講究（migration 先上）時，照合併策略段的順序觸發部署。

## 步驟 4：PR 描述更新（有實質變動才需要）

解衝突／rebase 若造成實質變動——影響的 diff、行為改變、測試案例與結果——更新 PR 描述，不讓它跟最終 diff 脫節。沒有實質變動就記「無變動」。合併後的補充以合併前的實際狀態為準，不要無中生有。

## 步驟 5：收尾

**做什麼由 initial 在 `config.md` 確認好的東西決定**；項目不適用就記 `N/A` 與理由，不假裝有：

- **上線確認**（若有部署單位）：按 PR 合併後驗證清單確認部署、smoke test、錯誤率／監控窗口；異常依 rollback 計畫處理，不要硬撐。
- **總覽文件更新**（若有變動）：只更新真的受影響的文件（README／架構文件／API doc／runbook）；文件在另一個 repo 就建 PR 或請 owner 更新。
- **交付文件**（給其他開發者）：行為變動與 API 契約最終版、feature flag／migration 注意事項、runbook——放 repo 慣例位置，來源引用 PR 描述，不重寫會脫節的副本。
- **卡片狀態完成**（若有 ClickUp 卡片）：設為完成，附 PR 連結、驗收結果、上線版本。
- **follow-up 建票**（若團隊有用票）：review 中 won't fix／follow-up 的項目、被隔離的 flaky test、未自動化的行為測試缺口——開成票，不要消失在 review 裡。

## 輸出

紀錄存 `.dev-flow/<TASK-ID>/review-merge.md`：

```markdown
# Merge — <TASK-ID>

## 衝突
- 與 base／其他 PR 的衝突與解法（為什麼這樣解）

## 測試
- 指令與結果（lint／typecheck／unit／integration／行為測試）

## 合併
- Merge SHA／方式／時間

## PR 描述
- 有無實質更新（影響 diff／行為／測試案例）

## 收尾（不適用記 N/A）
- 上線確認 / 文件 / 交付文件 / 卡片 / follow-up
```

## Gate

| 結論 | 條件 |
| --- | --- |
| `PASS` | 衝突已解、全套測試綠；使用者同意後已合併；PR 描述與最終 diff 一致（或無實質變動）；收尾項目完成或記 `N/A` |
| `PASS WITH RISKS` | 收尾有已知問題但已監控／開票；rollback 可用 |
| `BLOCKED` | 使用者未同意合併；衝突解不動（語意衝突無共識）；測試紅且不能為了合併繞過；合併策略缺失且無法補 |

## 反模式

- 使用者沒同意就合併。
- 沒做衝突檢查與全套測試就合併。
- 為了過測試 skip、刪測試。
- 盲目 `--ours`／`--theirs` 解衝突，沒有理解語意。
- 在這裡重做逐行 code review；正確性由階段 6 把關。
- 合併前才發現 migration 編號衝突。
- 解衝突改了行為，PR 描述卻沒更新。
- 收尾項目不適用卻硬做或假裝做了；該關的卡片沒關、follow-up 只留在 review comment。
- 上線異常硬撐不 rollback。
