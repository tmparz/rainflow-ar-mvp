# RainFlow AR MVP（AR + NFC 智慧設備工作站）實作計畫與專案評估

- 文件編號：`docs/20261128-001-implementation_plan.md`
- 建立日期：2026-11-28
- 參考規格：[AR_NFC_MVP_SPEC.md](../AR_NFC_MVP_SPEC.md)

## 1. 上下文管理與技能使用說明

- **環境檢查結果**：目前已檢查系統可用技能清單，本環境**無法使用 `project-memory` skill**（未安裝於環境中）。
- **替代管理方式**：改以 `docs/` 目錄下依日期與三碼流水號命名之正式文件（`docs/20261128-001-implementation_plan.md`、`docs/20261128-002-test_report.md`、`docs/20261128-003-deployment_guide.md`）以及專案根目錄 `README.md`、`TEST_REPORT.md` 進行持續記錄與交付追蹤。
- **既有規格保護**：原始規格檔 `AR_NFC_MVP_SPEC.md` 維持原貌不作修改。

---

## 2. MVP 架構與模組邊界設計

本專案採用純靜態前端架構（HTML5 + CSS3 + 原生 JavaScript ES Modules），無需建置工具或後端服務，並透過相對路徑確保本機伺服器與 GitHub Pages 子路徑相容性。

### 2.1 模組資料流與邊界

```text
NFC 模擬 / QR Code / 設備 URL (?tag=AC001|AC002)
  └─▶ Device Registry (js/devices.js)
        ├─▶ 設備資訊與報修工作台 (device.html + js/app.js)
        │     ├─▶ Report Parser (js/work-orders.js: parseReport)
        │     └─▶ Work Order Repository (js/work-orders.js: save/list/clear)
        └─▶ 真實相機 WebAR 檢視 (ar.html + js/ar.js)
              └─▶ 相機/環境失敗時切換「非 AR 備援檢視」
```

### 2.2 依賴版本固定策略

| 元件 | 固定版本 / 來源 | 載入頁面 | 備註 |
|---|---|---|---|
| A-Frame | `1.6.0` (`https://aframe.io/releases/1.6.0/aframe.min.js`) | 僅 `ar.html` | 首頁與設備頁不下載 3D 資源 |
| AR.js (A-Frame build) | `3.4.7` (`https://cdn.jsdelivr.net/gh/AR-js-org/AR.js@3.4.7/aframe/build/aframe-ar.js`) | 僅 `ar.html` | 使用官方 Marker-based API |
| Hiro 圖卡與參數 | AR.js `3.4.7` 官方檔案本地化 (`assets/hiro.png`, `assets/camera_para.dat`, `assets/patt.hiro`) | `index.html`, `ar.html` | 同源載入避免外部路徑失效 |
| qrcode-generator | `1.4.4` (`https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js`) | 僅 `index.html` | 動態編碼當前部署網址 |

---

## 3. 專案管理與八大面向嚴格評估

依據專業專案經理與資深全端工程師標準，對本 MVP 進行風險與可行性審查：

| 評估面向 | 審查結論與關鍵風險分析 | 因應措施與設計決策 |
|---|---|---|
| **1. 商業價值** | 以極低成本驗證「掃碼／NFC 感應 → AR 視覺確認 → 快速報修建單」巡檢動線，並確認同一 URL 入口可由模擬平滑替換為實體 NDEF URI 標籤。 | 優先交付 P0 核心閉環與 P1 語音輔助，不提前開發多人派工與複雜報表。 |
| **2. 技術可行性** | Marker-based WebAR（AR.js + A-Frame）技術成熟，可於手機瀏覽器直接運行；但辨識穩定度高度受環境光線、鏡頭對焦與 Hiro 圖卡列印平整度影響。 | 固定 `3.4.7` + `1.6.0` 相容組合、將 `camera_para.dat` 本地化，並嚴格實作非 AR 備援頁面與資源釋放機制。 |
| **3. 開發成本** | 純靜態前端專案，無須後端伺服器、資料庫或雲端建置管線，開發週期極短。 | 控制單一職責模組，嚴格維持原生 JS，避免引入框架增加維護複雜度。 |
| **4. 維護成本** | 雖不引用 `master`/`latest`，但仍依賴外部 jsDelivr 與 `aframe.io` CDN；若未來瀏覽器更改 WebRTC 或自動播放政策，需重新回歸測試。 | 將核心業務邏輯與資料層抽離為純函式 ES Modules，並提供明確版本紀錄與測試報告。 |
| **5. 資安風險** | 1. URL `tag` 參數若未經白名單檢查可能導致錯誤狀態或 DOM 異常。<br>2. 報修輸入直接以 `innerHTML` 插入會造成 XSS。<br>3. 正式上線若僅靠 URL `tag=AC001` 無簽章驗證，易遭未授權猜測或竄改。 | MVP 階段實作嚴格設備白名單（拒絕未知 `tag`）並全面使用 `textContent`；文件明確警告正式環境須補齊簽章 Token、後端驗證與帳號權限控管。 |
| **6. 擴充性** | 目前採用規則式 `parseReport` 與 `localStorage`，不具備跨裝置同步與語意理解能力。 | 嚴格分離 `parseReport(text, deviceId)` 與 `saveWorkOrder(draft)` 介面，未來可直接替換為 LLM API 與後端 REST/GraphQL API。 |
| **7. 測試難度** | 桌面無後置鏡頭與手機實體環境限制，自動化腳本無法取代「手機鏡頭對準實體 Hiro 圖卡追蹤」與「實體 NFC 感應距離」測試。 | 桌面瀏覽器（OBU Chrome）完整驗證入口、白名單、建單、備援與 GitHub Pages 子路徑；未經手機實機追蹤之項目一律誠實標註「待實機驗證」。 |
| **8. 上線風險** | 1. **LINE 內建瀏覽器相容性**：部分機型之 LINE WebView 會阻擋 `getUserMedia` 或 WebGL。<br>2. **共用圖卡誤認風險**：本版 AC001/AC002 共用同一張 Hiro 圖卡，設備身份僅由 URL `tag` 決定，不具實物辨識能力。 | 於 UI 與文件清楚標示「Hiro 圖卡僅為 AR 錨點，不辨識設備本體」；偵測到 LINE 環境或相機錯誤時引導改用 Safari/Chrome 或切換非 AR 備援頁面。 |

---

## 4. P0／P1 範圍與驗收對照

- **P0 必做（T01–T13）**：雙設備模擬 NFC 入口與動態 QR Code、未知 `tag` 阻擋、設備資訊頁、真實 Hiro WebAR 與生命週期清理、無相機備援頁、規則式草稿與人工確認防連點、本機工單列表與清除確認、360px 響應式零水平捲動、GitHub Pages 子路徑部署與驗證。
- **P1 選做（T14）**：`SpeechRecognition` / `webkitSpeechRecognition` 繁體中文（`zh-TW`）語音輸入，不支援時安全降級為純文字建單。
- **明確排除**：實體 NFC 寫入、LINE LIFF/Messaging API、雲端資料庫、真實 AI API、無標記空間定位。

