# RainFlow AR MVP（純 Three.js 商用雙門電冰箱 WebAR ＋ 模擬 NFC 工作站）

本專案已升級為 **純 Three.js 3D 雙門電冰箱 ＋ 自訂 `RF-01` AR 圖卡** 版本，完整保留「模擬 NFC／掃描 QR Code → 檢視電冰箱狀態與庫溫 → 純 Three.js WebAR 追蹤並互動開關冰箱門 → 規則式異常報修草稿 → 人工確認儲存本機工單」流程。

> **Demo 示範聲明**：所有設備資料（`RF001`、`RF002`）、庫溫數值、保養日期與工單紀錄皆為示範用範例資料；工單僅儲存於目前瀏覽器之 `localStorage`，不代表真實設備連線或雲端派工系統。

---

## 線上部署與檔案結構

- **GitHub Repository**：`https://github.com/tmparz/rainflow-ar-mvp`
- **GitHub Pages 線上網址**：`https://tmparz.github.io/rainflow-ar-mvp/`

```text
.
├── index.html                           # F01 NFC 模擬入口、動態 QR Code、自訂 RF-01 圖卡預覽
├── device.html                          # F02/F04/F05/F06 電冰箱資訊、庫溫、報修草稿、工單列表、語音輸入
├── ar.html                              # F03 純 Three.js + ar-threex.mjs 真實相機 WebAR 與非 AR 3D 備援頁
├── assets/
│   ├── rf01-marker.png                  # 自訂 RF-01 電冰箱 AR 圖卡（取代 HIRO，保留標準黑框與白邊）
│   ├── rf01.patt                        # RF-01 圖卡對應之 16x16 BGR 四向特徵矩陣檔
│   └── camera_para.dat                  # AR.js 3.4.7 相機校正參數（同源載入）
├── css/app.css                          # 手機優先工業巡檢樣式（360px 零水平捲動）
├── js/
│   ├── devices.js                       # 電冰箱設備白名單（RF001 / RF002）與子路徑 URL 工具
│   ├── work-orders.js                   # 電冰箱規則式草稿解析 (parseReport) 與本機儲存
│   ├── fridge-model.js                  # 純 Three.js 雙門電冰箱 3D 模型與開關門／視角控制
│   ├── app.js                           # 首頁與設備頁互動邏輯
│   └── ar.js                            # 純 Three.js + ARToolkit 相機追蹤、Raycaster 點擊互動與資源清理
├── docs/
│   ├── 20261128-001-implementation_plan.md
│   ├── 20261128-002-test_report.md
│   ├── 20261128-003-deployment_guide.md
│   ├── 20261128-004-threejs_fridge_plan.md
│   └── 20261128-005-threejs_fridge_test_report.md
├── README.md
└── TEST_REPORT.md
```

---

## 固定執行依賴版本

本專案不引用 `master` 或 `latest` 浮動版本：

- **Three.js**：`0.164.1`（`https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.min.js`，僅於 `ar.html` 透過 `<script type="importmap">` 載入）
- **AR.js (Three.js ES Module build)**：`3.4.7`（`https://cdn.jsdelivr.net/gh/AR-js-org/AR.js@3.4.7/three.js/build/ar-threex.mjs`，僅於 `ar.html` 載入）
- **qrcode-generator**：`1.4.4`（`https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js`，僅於 `index.html` 載入）

---

## 本機開發與啟動方式

```bash
python -m http.server 8000 --bind 127.0.0.1
```

啟動後於瀏覽器開啟：`http://localhost:8000/`（手機實測相機 WebAR 請使用 HTTPS 的 GitHub Pages 線上網址）。

---

## 3D 電冰箱互動與自訂 `RF-01` 圖卡說明

1. **為什麼移除原本的 HIRO 字樣**：ARToolKit 依靠外圍純黑正方形框進行 3D 空間定位，中心白色區域可自由替換為自訂非對稱圖樣與對應 `.patt` 特徵檔。本專案已實作 **左上定位角標 ＋ 雙門冰箱圖標 ＋ `RF01` 字樣** 的專用圖卡（`assets/rf01-marker.png` 與 `assets/rf01.patt`）。
2. **純 Three.js 3D 雙門電冰箱互動**：
   - **開關冰箱門**：在手機對準 `RF-01` 圖卡出現電冰箱後，可直接**點擊電冰箱 3D 模型**或按下方**「開關冰箱門」**按鈕，展開上下門檢視內部透明層架、冷媒模組與待保養機型（`RF002`）的橘紅警示燈。
   - **切換擺放視角**：若將 `RF-01` 圖卡顯示於垂直電腦螢幕或貼在真實冰箱門面上，可點擊**「視角：桌面平放／螢幕立面」**將電冰箱立正朝向使用者。
3. **非 AR 備援預覽**：當裝置無攝影機或未授權權限時，系統切換至明確標示的非 AR 備援頁，並提供純 Three.js 3D 模型互動預覽與返回建單功能。

---

## 後續實體 NFC 寫入網址

- `RF001`（一樓商用雙門冷藏櫃）：`https://tmparz.github.io/rainflow-ar-mvp/device.html?tag=RF001`
- `RF002`（二樓廚房雙門冷凍櫃）：`https://tmparz.github.io/rainflow-ar-mvp/device.html?tag=RF002`
