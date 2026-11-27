# AR + NFC 智慧設備工作站｜MVP 開發指令

版本：0.1  
專案暫名：RainFlow AR MVP  
目標：交付可以在手機實際操作、部署至 GitHub Pages 的最小可行產品。

## 1. 給開發 AI 的指令

你是一位熟悉 WebAR、JavaScript 與行動網頁的資深工程師。請依本文件直接實作可執行的專案，而非只提供架構、示意圖或程式碼片段。

如在既有 repository 工作，先檢查原有結構，不破壞既有功能。若為空白專案，使用下述最小架構。沒有必要時不要加入框架、後端、付費服務或外部帳號。優先完成 P0，P1 不得阻礙 P0 交付。

## 2. 驗證目標與範圍

目前沒有實體 NFC 標籤，也沒有提供 LINE Channel ID 或 AI API Key。第一版應在這些條件下完整跑通：

```text
模擬 NFC 感應／掃 QR Code／開啟設備網址
    → 取得設備 ID
    → 顯示設備資料與狀態
    → 使用手機相機辨識實體 AR 圖卡
    → 在圖卡上呈現與設備狀態相關的 3D 內容
    → 文字描述異常（可選語音輸入）
    → 產生示範工單草稿
    → 人工確認並儲存至本機
```

最重要的驗證是：**同一網址入口能從模擬 NFC 平滑替換成實體 NFC，且 AR 使用真實相機與標記追蹤，而非假動畫。**

### P0：必做

- 兩台虛擬設備、模擬 NFC 按鈕、可直接開啟的設備專屬 URL。
- 真實 QR Code，可用手機掃描並開啟同一個設備 URL。
- 設備資訊與狀態頁。
- 真實 marker-based WebAR（相機＋Hiro marker＋3D 物件）。
- 相機不可用時，提供清楚標示的非 AR 備援頁面。
- 異常文字輸入、規則式工單草稿、人工修改及確認、本機工單列表。
- 手機響應式 UI、README、GitHub Pages 部署說明、驗收紀錄。

### P1：有餘力才做

- 使用 Web Speech API 的繁體中文語音輸入，不能使用時保留文字輸入。
- LINE 分享設備連結：使用系統分享能力或複製網址；無須 LINE 登入。
- 工單 JSON 匯出。

### 明確排除

- 實體 NFC 讀寫、Android HCE、Web NFC API、LINE Touch 正式整合。
- LINE Messaging API Webhook、LIFF SDK 登入、MINI App 上架審查。
- 真實 LLM／AI API、雲端資料庫、多人登入、派工、權限管理、付費金流。
- SLAM、無標記空間定位、設備實物辨識、精準零件位置導引、IoT 即時監控。
- 不使用真實客戶、照護或健康資料。

## 3. 技術架構

- HTML5、CSS、原生 JavaScript（ES modules 可選）。無須 React、Vue 或大型框架。
- AR.js + A-Frame：採用官方 marker-based 範例所列的相容版本組合。可先使用 AR.js 3.4.7 與 A-Frame 1.6.0，固定版本並在 README 記錄實際測試版本；不要引用 `master` 或 `latest` 作為執行依賴。
- QR Code：使用輕量 QR 產生函式庫，固定版本；生成內容為目前部署站點的完整設備 URL，而非寫死 localhost 或範例網域。
- 設備資料：靜態 JSON 或 JS 常數。
- 工單：localStorage，需處理儲存失敗。僅供同一瀏覽器展示，並非正式共享資料庫。
- HTTPS 靜態部署；本機使用 localhost 開發。不要以 `file://` 作為正式測試方式。
- AR 頁獨立載入 AR 函式庫，首頁不必下載相機或 3D 資源。

建議目錄（可依既有專案微調）：

```text
index.html             # NFC 模擬、設備選擇、QR Code
device.html           # 設備資訊、報修、工單列表
ar.html               # 真實相機 AR 頁
assets/hiro.png       # 官方 Hiro 圖卡，原始比例及白邊保留
css/app.css
js/devices.js         # 設備資料與查詢
js/app.js             # NFC 入口與設備 UI
js/work-orders.js     # 草稿解析、驗證、儲存
js/ar.js              # AR 狀態與生命週期
README.md
TEST_REPORT.md
```

注意：上列路徑是邏輯結構，不要求建立無用途的檔案。所有站內網址使用相對路徑或 URL API，須相容 GitHub Pages 的 `/repository-name/` 子路徑。

## 4. 測試資料

| 欄位 | AC001 | AC002 |
|---|---|---|
| 設備名稱 | 一樓冷氣機 | 二樓冷氣機 |
| 位置 | 一樓展示區 | 二樓辦公區 |
| 狀態 | 正常 | 待保養 |
| 上次保養 | 2026-10-01 | 2026-08-01 |
| AR 物件 | 綠色 3D 方塊 | 橘色 3D 方塊 |
| 示範提醒 | 設備狀態正常 | 請安排例行保養 |

所有設備資料都是示範資料，UI 明確標示「Demo」。日期不代表真實設備資訊。

## 5. 功能與操作畫面

### F01｜NFC 模擬入口

首頁顯示兩張設備卡，每張卡提供「模擬 NFC 感應」按鈕、專屬 URL 及 QR Code。

- 點選 AC001：進入 `device.html?tag=AC001`。
- 點選 AC002：進入 `device.html?tag=AC002`。
- 手機掃描對應 QR Code 也應進入相同頁面。
- 直接輸入網址、重新整理、瀏覽器返回均能正確載入設備。
- `tag` 缺失或不在設備白名單內，顯示錯誤與返回首頁按鈕；不得自動載入另一台設備。
- 未來將上述 HTTPS URL 寫入 NDEF URI 標籤即可驗證實體 NFC 入口，不需改動核心設備頁。

注意：模擬按鈕只模擬 URL 導向，沒有真的發出 NFC 訊號，也不能驗證手機的 NFC 感應距離或系統行為。

### F02｜設備資訊頁

顯示設備名稱、ID、位置、狀態、上次保養日期、示範提醒。提供「啟動 AR」、「建立報修工單」、「查看工單」及「返回首頁」。

AR 頁同樣攜帶 `tag`：`ar.html?tag=AC001`。返回設備頁時保留原設備 ID。

### F03｜真實 WebAR

1. 使用者點選啟動 AR 後，進入獨立 AR 頁並授權相機。
2. 以後置相機為優先，畫面提示「請將相機對準 Hiro 圖卡」。
3. 使用 AR.js 的 `hiro` marker，3D 方塊必須是 marker 的子物件，隨圖卡的位置、角度及距離變動。
4. AC001 顯示綠色方塊；AC002 顯示橘色方塊。設備中文名稱及狀態可用 HTML HUD 呈現，無須製作中文字型 3D 資產。HUD 須與真實 AR 物件區分。
5. 在 markerFound／markerLost 或等效追蹤狀態下，顯示「已辨識」／「請對準圖卡」。標記離開相機後，AR 物件應消失（允許追蹤短暫平滑延遲）。
6. 提供返回設備頁及查看圖卡的入口。退出 AR 時停止相機 tracks、釋放場景及事件資源；重複進出不得疊加相機或事件。
7. 相機拒絕授權、無相機、非安全來源、WebGL 不可用或 AR 初始化失敗時，提供可理解的提示、重試或返回。備援畫面不得冒充真實 AR。

圖卡來源：官方 Hiro marker。將圖卡放在專案內供下載、列印或另一台裝置全螢幕顯示。使用同一支手機時，必須另有實體圖卡或第二個螢幕，才能對著圖卡測試。

**本版使用同一張 Hiro 圖卡作為 AR 錨點。設備身份由 URL 的 tag 決定，圖卡本身不辨識設備 ID。** 不得宣稱具備實物辨識或精準定位維修零件的能力。

### F04｜工單草稿與確認

設備頁提供異常描述 textarea，預設空白；另有「填入示範文字」按鈕：

> 冷氣不冷，而且有異音，請安排檢查。

點選「產生工單草稿」後，使用本機規則式 parser 產生下列欄位：

| 欄位 | 示例 |
|---|---|
| 設備 ID | AC002（由當前頁面取得，不由文字推測） |
| 異常分類 | 冷房異常、異音 |
| 原始描述 | 冷氣不冷，而且有異音，請安排檢查。 |
| 處理優先度 | 一般（預設，可人工修改） |
| 狀態 | 草稿 |

最小 parser：辨識「不冷／冷房不足」、「異音／噪音」、「漏水」、「不啟動／無法開機」等詞；未命中顯示「其他／待確認」，不可捏造故障原因。允許多個分類。

- 介面明確標示「規則式建單 Demo，尚未串接 AI」。
- 草稿須可修改分類、描述及優先度，設備 ID 固定。
- 描述不得空白；最多 500 字。使用者必須按下「確認建立」才可儲存。
- 草稿解析與儲存函式分離，例如 `parseReport(text)` 和 `saveWorkOrder(order)`，便於日後替換成 LLM API 與後端。
- 防止快速連點重複儲存，建立成功顯示工單編號。
- 使用 textContent 或安全等效方法呈現使用者輸入，不直接插入未消毒 HTML。

### F05｜工單列表

- 顯示本機已確認的工單，預設只列出目前設備，最新優先。
- 顯示工單編號、建立時間、設備 ID、分類、描述、優先度及狀態。
- 重新整理後資料仍存在；無紀錄時顯示空狀態。
- 提供「清除本機示範工單」功能，清除前需確認，且只移除本專案的儲存 key。
- 不模擬已通知主管、已派工、已同步雲端等實際未執行的動作。

建議資料模型：

```json
{
  "id": "WO-unique-id",
  "deviceId": "AC002",
  "categories": ["冷房異常", "異音"],
  "description": "冷氣不冷，而且有異音，請安排檢查。",
  "priority": "normal",
  "status": "submitted",
  "createdAt": "ISO-8601 timestamp"
}
```

localStorage key：`rainflow.ar-mvp.workorders.v1`。`submitted` 僅代表本機確認建立。

### F06｜P1 語音輸入

如果支援 `SpeechRecognition` 或 `webkitSpeechRecognition`，在文字區旁提供「語音輸入」按鈕，語系設定 `zh-TW`。必須由使用者主動啟動，顯示辨識中、停止、錯誤及辨識結果；結果仍可編輯，不得直接送出工單。不支援時隱藏或停用按鈕並提示可改用手機鍵盤語音輸入。瀏覽器的辨識服務可能經網路處理語音，不應宣稱完全離線或私有。

## 6. UI 要求

- 繁體中文、手機優先、直覺的設備巡檢工具風格。
- 主要按鈕至少約 44 × 44 CSS px；狀態除顏色外需搭配文字。
- 360px 寬度手機畫面不應產生整頁水平捲動。
- 不需要複雜儀表板、3D 精緻模型、品牌動畫或登入流程。
- 相機畫面不可被固定元件完全遮擋；保留明確退出方式。

## 7. 驗收條件（BDD / Given-When-Then）

| ID | Given | When | Then |
|---|---|---|---|
| T01 | 首頁 | 點選模擬 AC001 | 顯示 AC001 正常設備資料 |
| T02 | AC002 QR Code | 手機掃描 | 開啟 AC002 待保養設備頁 |
| T03 | 未知 tag | 開啟網址 | 顯示無效設備，不誤載資料 |
| T04 | AC001 AR、相機已授權 | 對準 Hiro 圖卡 | 綠色 3D 方塊隨標記移動 |
| T05 | AC002 AR、相機已授權 | 對準同一圖卡 | 橘色 3D 方塊，HUD 顯示 AC002 |
| T06 | 標記已追蹤 | 移開圖卡 | 物件消失，提示重新對準 |
| T07 | 無相機或拒絕權限 | 開啟 AR | 顯示錯誤／備援，仍可返回建單 |
| T08 | AR 正在運作 | 返回設備頁 | 相機停止，設備 ID 保留 |
| T09 | 異常描述已輸入 | 產生草稿 | 分類符合規則、尚未儲存 |
| T10 | 草稿已修改 | 確認建立 | 僅儲存一筆，顯示正確設備 ID |
| T11 | 已有本機工單 | 重新整理 | 原工單仍存在且依設備篩選 |
| T12 | 空白異常描述 | 嘗試產生草稿／建立 | 顯示驗證提示，不儲存 |
| T13 | GitHub Pages 子路徑部署 | 開啟設備／AR／圖卡 | 資源路徑正確，QR 指向實際部署網址 |
| T14 | P1 語音不支援 | 開啟報修 | 仍可使用文字完成建單 |

P0 驗收必須涵蓋 T01–T13。沒有手機、相機或 HTTPS 實機環境的項目，須在測試報告中標註「待實機驗證」，不得將 mock 或自動化測試描述成實體 AR／NFC 測試通過。

## 8. 部署與手機測試方式

- 提供可直接執行的本機開發指令，例如 `python -m http.server 8000` 後開啟 `http://localhost:8000/`。同區網手機存取普通 HTTP IP 通常不符合相機安全來源要求，請改用 HTTPS 部署。
- GitHub Pages 使用靜態網站部署，README 說明從 repository Settings → Pages 設定來源，或使用既有 Pages workflow；沒有部署權限時只需交付可部署程式及步驟，不虛構已上線網址。
- 電腦開啟首頁，手機掃描設備 QR Code；電腦另開 Hiro 圖卡，手機開啟 AR 並對準圖卡。
- Android Chrome 與 iOS Safari 各做一次實機測試；LINE 內建瀏覽器可作額外相容性測試，但不列為第一版必過項目。若 LINE 無法取得相機或 WebGL，提示以外部瀏覽器開啟。
- 實體 NFC 到貨後，將同一個 HTTPS 設備 URL 寫入標籤再測試手機的實際感應及跳轉流程。

## 9. 最終交付物

1. 完整可執行的原始碼及靜態資產（包括 Hiro 圖卡）。
2. README.md：本機啟動、GitHub Pages 部署、手機測試、依賴版本、功能限制及後續 NFC 寫入方式。
3. TEST_REPORT.md：逐項記錄 P0 驗收結果、實際測試環境、失敗原因及未驗證項目。
4. 最終回報：完成項目、執行方式、實際部署網址（僅在確實部署後提供）、已知問題。

完成 P0 即停止擴張範圍。不要自行開發完整企業管理系統。

## 10. 後續擴充（本次不實作）

保留清楚模組邊界即可：NFC URL → Device Registry → AR View → Report Parser → Work Order Repository。未來可以替換 parser 為 AI 結構化輸出，將 localStorage 替換成後端 API，再串接 LINE Messaging API、LIFF 或 MINI App。LINE Touch 的正式動作限制及 AR 相容性須另外驗證，不假設與一般 NDEF URL 標籤等同。

## 11. 技術參考

- AR.js 官方文件：https://ar-js-org.github.io/AR.js-Docs/
- Marker-based AR：https://ar-js-org.github.io/AR.js-Docs/marker-based/
- 官方基本範例：https://github.com/AR-js-org/AR.js/blob/master/aframe/examples/marker-based/basic.html
- Hiro 圖卡：https://raw.githubusercontent.com/AR-js-org/AR.js/master/data/images/hiro.png
- 相機安全來源與權限：https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
- 語音辨識相容性：https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition

實作時核對官方文件、依賴相容性及素材使用條件，避免使用不明第三方 API。
