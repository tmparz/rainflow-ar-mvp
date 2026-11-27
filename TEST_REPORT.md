# RainFlow AR MVP 測試報告（BDD 驗收紀錄）

- 對應正式文件：[docs/20261128-002-test_report.md](./docs/20261128-002-test_report.md)
- 測試基準規格：[AR_NFC_MVP_SPEC.md](./AR_NFC_MVP_SPEC.md)
- 最後更新：2026-11-28

> **誠實測試原則**：未經實際環境執行的功能，絕不標示為測試通過。凡涉及實體手機鏡頭追蹤、實體 QR Code 掃描或實體 NFC 標籤感應之項目，於桌面瀏覽器完成邏輯驗證後仍標註為 **「待實機驗證」**。

## 1. 測試環境與範圍

1. **單元邏輯驗證（Node.js v22.16.0）**：直接載入 ES Modules（`js/devices.js`、`js/work-orders.js`）搭配記憶體儲存 mock 驗證白名單、URL 建構、規則比對、驗證上限與儲存隔離。
2. **本機瀏覽器驗證（Windows Chrome Default Profile via Open Browser Use）**：透過 `http://localhost:8123/` 實機操作 DOM 互動、視窗模擬 `360×780` 響應式檢測、`localStorage` 持久化及 AR 初始化／逾時備援流程。
3. **GitHub Pages 線上子路徑驗證（Chrome Default Profile via OBU）**：實機開啟 `https://tmparz.github.io/rainflow-ar-mvp/`、`device.html?tag=AC002`、`ar.html?tag=AC002` 與 `assets/*` 驗證子路徑相容性與 QR 編碼網址。

---

## 2. BDD 驗收條件總表（T01–T14）

| ID | 測試項目 | 狀態 | 實測證據與備註 |
|---|---|---|---|
| **T01** | 首頁點選模擬 `AC001` 進入正常設備頁 | **通過（本機桌面）** | 點擊 `[data-testid="simulate-nfc-AC001"]` 後導向 `device.html?tag=AC001`，顯示 `AC001`、`一樓冷氣機`、`● 正常`、`2026-10-01（Demo 示範日期）`，360px 視窗 `scrollWidth === 360`。 |
| **T02** | 手機掃描 `AC002` QR Code 開啟待保養頁 | **待實機驗證** | 本機桌面已驗證首頁成功產生真實 QR Code SVG（`qrcode-generator@1.4.4`）並編碼正確設備網址；**手機實體鏡頭掃碼流程待手機實機驗證**。 |
| **T03** | 未知或缺少 `tag` 開啟網址不誤載資料 | **通過（本機桌面）** | 實測 `device.html?tag=INVALID`、`device.html`、`ar.html?tag=INVALID` 皆顯示「無效的設備標籤」錯誤卡片並隱藏設備／報修區，AR 頁未建立 `<a-scene>` 與 `<video>`（數量均為 0）。 |
| **T04** | `AC001` AR 對準 Hiro 圖卡顯示綠色 3D 方塊 | **待實機驗證** | 本機桌面已驗證 `ar.html?tag=AC001` 動態建立 `<a-marker preset="hiro">` 並掛載材質顏色 `#16a34a` 之 `<a-box>`；**真實相機追蹤與移動跟隨待具相機之手機實機驗證**。 |
| **T05** | `AC002` AR 對準同一圖卡顯示橘色方塊與 `AC002` HUD | **待實機驗證** | 本機桌面已驗證 `ar.html?tag=AC002` 掛載材質顏色 `#ea580c` 之 `<a-box>` 且 HUD 顯示 `AC002`；**真實相機追蹤待手機實機驗證**。 |
| **T06** | 標記已追蹤時移開圖卡物件消失並提示重新對準 | **待實機驗證** | 程式已綁定 `markerFound` / `markerLost` 事件並將 3D 方塊置為 `<a-marker>` 子節點；**實際移開實體圖卡行為待手機實機驗證**。 |
| **T07** | 無相機或拒絕權限時顯示備援頁並可返回建單 | **通過（本機桌面）** | 桌面 Chrome 無可用實體相機串流時，12 秒逾時正確呼叫 `cleanupARSession()` 並顯示「非 AR 備援檢視（相機未啟動）」，點擊返回按鈕可回到 `device.html?tag=AC001`。 |
| **T08** | AR 運作中返回設備頁停止相機並保留設備 ID | **部分通過／待實機相機驗證** | 本機已驗證返回動作保留 `AC001` 回到 `device.html?tag=AC001`，且 `cleanupARSession()` 涵蓋停止 tracks、移除 `<video>`、dispose renderer；**真實運作中串流 `track.stop()` 待手機實機開啟相機後驗證**。 |
| **T09** | 輸入異常描述產生草稿，分類符合規則且尚未儲存 | **通過（本機桌面）** | 點選填入示範文字並「產生工單草稿」，預勾選 `["冷房異常", "異音"]`、預設優先度 `normal`、設備鎖定 `AC002`，此時 `localStorage` 仍為 `null`。 |
| **T10** | 修改草稿並確認建立，防連點僅存一筆且設備 ID 正確 | **通過（本機桌面）** | 修改優先度為 `high` 與文字後程式同步連點兩次「確認建立工單」，實測 `localStorage` 僅寫入 **1 筆**（`WO-20261128-344F4KX`），`deviceId === "AC002"`。 |
| **T11** | 重新整理後本機工單仍存在且依設備篩選 | **通過（本機桌面）** | 重新導向／重整 `device.html?tag=AC002` 後列表顯示 `1` 筆工單；切換至 `device.html?tag=AC001` 顯示空狀態（`0` 筆）；測試兩段式清除後 key 完全移除。 |
| **T12** | 空白異常描述嘗試產生草稿或建立時阻擋且不儲存 | **通過（本機桌面）** | 輸入空白字串點擊「產生工單草稿」，顯示「請輸入異常描述後再產生工單草稿。」且草稿卡保持隱藏、`localStorage` 為 `null`。 |
| **T13** | GitHub Pages 子路徑部署後路徑與 QR 指向正確 | **通過（線上桌面實測）** | 已部署至 `https://tmparz.github.io/rainflow-ar-mvp/`。實測首頁 QR 自動指向 `https://tmparz.github.io/rainflow-ar-mvp/device.html?tag=AC001` 與 `AC002`；`assets/hiro.png` 與 `assets/camera_para.dat` 回傳 `200 OK`；`device.html?tag=AC002` 與 `ar.html?tag=AC002` 均於子路徑正常載入。 |
| **T14** | P1 語音輸入不支援或未啟用時仍可用文字完成建單 | **通過（本機桌面）** | 桌面 Chrome 偵測到支援語音介面（按鈕啟用且不自動送出），不支援之瀏覽器亦會自動停用按鈕並保留純文字建單完整流程；純文字建單已於 `T10` 驗證通過。 |

---

## 3. 實機待辦驗證清單（Android Chrome / iOS Safari）

1. 開啟已部署之 GitHub Pages HTTPS 網址，以手機掃描 `AC001`、`AC002` QR Code（驗收 `T02`）。
2. 於電腦螢幕開啟全螢幕 Hiro 圖卡，手機分別進入 `AC001` / `AC002` AR 模式授權相機，測試對準追蹤與移開圖卡消失（驗收 `T04`、`T05`、`T06`、`T08`）。
3. 若具備實體 NTAG 標籤，寫入線上 HTTPS 設備 URL 後測試靠卡開啟流程。

