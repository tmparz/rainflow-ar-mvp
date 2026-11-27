# RainFlow AR MVP（AR + NFC 智慧設備工作站）

本專案為依據 [AR_NFC_MVP_SPEC.md](./AR_NFC_MVP_SPEC.md) 實作之最小可行產品（MVP），驗證「模擬 NFC／掃描 QR Code → 檢視設備狀態 → 開啟真實相機 WebAR 追蹤 Hiro 圖卡 → 規則式異常報修草稿 → 人工確認儲存本機工單」完整閉環。

> **Demo 示範聲明**：所有設備資料（`AC001`、`AC002`）、保養日期與工單紀錄皆為示範用範例資料；工單僅儲存於目前瀏覽器之 `localStorage`，不代表真實設備連線或雲端派工系統。

---

## 線上部署與檔案結構

- **GitHub Repository**：`https://github.com/tmparz/rainflow-ar-mvp`
- **GitHub Pages 線上網址**：`https://tmparz.github.io/rainflow-ar-mvp/`（已啟用 HTTPS 並完成子路徑實測）

```text
.
├── index.html                           # F01 NFC 模擬入口、動態 QR Code、Hiro 圖卡預覽
├── device.html                          # F02/F04/F05/F06 設備資訊、報修草稿、工單列表、語音輸入
├── ar.html                              # F03 真實相機 WebAR 與非 AR 備援頁面
├── assets/
│   ├── hiro.png                         # 官方 Hiro 圖卡（保留白邊與原始比例）
│   ├── camera_para.dat                  # AR.js 3.4.7 相機校正參數（同源載入）
│   └── patt.hiro                        # AR.js 3.4.7 Hiro marker pattern 檔
├── css/app.css                          # 手機優先工業巡檢樣式（360px 零水平捲動）
├── js/
│   ├── devices.js                       # 設備白名單與相對/子路徑 URL 生成
│   ├── work-orders.js                   # 規則式草稿解析 (parseReport) 與本機儲存 (saveWorkOrder)
│   ├── app.js                           # 首頁與設備頁互動邏輯
│   └── ar.js                            # AR 場景動態掛載、追蹤狀態與串流資源清理
├── docs/
│   ├── 20261128-001-implementation_plan.md
│   ├── 20261128-002-test_report.md
│   └── 20261128-003-deployment_guide.md
├── README.md
└── TEST_REPORT.md
```

---

## 固定執行依賴版本

本專案不引用 `master` 或 `latest` 浮動版本：

- **A-Frame**：`1.6.0`（`https://aframe.io/releases/1.6.0/aframe.min.js`，僅於 `ar.html` 載入）
- **AR.js (A-Frame build)**：`3.4.7`（`https://cdn.jsdelivr.net/gh/AR-js-org/AR.js@3.4.7/aframe/build/aframe-ar.js`，僅於 `ar.html` 載入）
- **qrcode-generator**：`1.4.4`（`https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js`，僅於 `index.html` 載入）

---

## 本機開發與啟動方式

請勿以 `file://` 直接開啟網頁（瀏覽器會阻擋 ES Modules 與相機權限）。請使用本機 HTTP 伺服器：

```bash
python -m http.server 8000 --bind 127.0.0.1
```

啟動後請於瀏覽器開啟：`http://localhost:8000/`

> 注意：同區網手機存取普通內網 HTTP IP（例如 `http://192.168.x.x:8000`）通常**不符合瀏覽器相機安全來源（Secure Context）要求**，手機實測相機 WebAR 請使用 GitHub Pages 的 **HTTPS** 網址。

---

## GitHub Pages 部署說明

1. 將專案推送至 GitHub Repository（預設分支 `main`）。
2. 前往 Repository 的 **Settings → Pages**。
3. **Build and deployment → Source** 選擇 **Deploy from a branch**。
4. Branch 選擇 **`main`**、資料夾選擇 **`/ (root)`**，點選 **Save**。
5. 站內連結與資產皆採相對路徑（`./device.html?tag=...`、`./assets/hiro.png`）與 `new URL(..., window.location.href)`，可直接相容 `/repository-name/` 子路徑，QR Code 會自動指向實際部署站點 URL。

---

## 手機實機測試指引

1. **電腦端**：開啟首頁，點選「全螢幕顯示圖卡」或列印 `assets/hiro.png`（務必保留白色外框）。
2. **手機端（Android Chrome / iOS Safari）**：
   - 掃描首頁顯示的 `AC001` 或 `AC002` QR Code，確認進入對應設備資訊頁。
   - 點選「啟動 AR 辨識（真實相機）」，允許相機存取權限。
   - 將後置鏡頭對準 Hiro 圖卡：`AC001` 應顯示**綠色 3D 方塊**，`AC002` 應顯示**橘色 3D 方塊**；將圖卡移出鏡頭後，3D 方塊應消失並提示重新對準。
   - 返回設備頁測試「填入示範文字」→「產生工單草稿」→ 修改優先度 →「確認建立工單」，並重新整理確認本機工單列表仍保留。
3. **LINE 內建瀏覽器**：若於 LINE 內點擊連結開啟 AR 時無法啟動相機或 WebGL，頁頂將提示改以外部瀏覽器（Safari / Chrome）開啟。

---

## 功能邊界與後續實體 NFC 寫入方式

- **本版限制**：
  - 「模擬 NFC 感應」按鈕僅做 URL 導向，未發出真實 NFC 射頻訊號。
  - 同一張 Hiro 圖卡僅作為 AR 空間錨點，圖卡本身不辨識設備型號，設備身份完全由網址 `?tag=AC001` / `?tag=AC002` 決定。
  - 規則式建單尚未串接 LLM API；語音輸入（P1）若經瀏覽器辨識服務處理，可能需透過網路。
  - 工單僅儲存於同一瀏覽器 `localStorage`（key：`rainflow.ar-mvp.workorders.v1`）。
- **實體 NFC 標籤寫入方式**：
  1. 取得可寫入的 NTAG213 / NTAG215 / NTAG216 NFC 貼紙。
  2. 使用手機 NFC 寫入工具（如 NFC Tools），新增一筆 **URL / URI (NDEF)** 紀錄。
  3. 寫入線上設備專屬 HTTPS 網址（例如 `https://tmparz.github.io/rainflow-ar-mvp/device.html?tag=AC001`）。
  4. 貼於對應設備旁後，手機靠卡感應即可直接開啟同一套系統流程，無須修改核心頁面程式碼。

