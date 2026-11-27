# RainFlow AR MVP（純 Three.js 雙門電冰箱 WebAR ＋ 博物館免圖卡空間 AR）

本專案整合兩種實務 WebAR 展示路線，皆可由模擬 NFC 銘牌／掃描 QR Code 進入並部署於 GitHub Pages：
1. **設備巡檢路線（Marker-based WebAR）**：`RF001` / `RF002` 商用雙門電冰箱，搭配自訂 `RF-01` 圖卡與規則式工單草稿（[device.html](./device.html)、[ar.html](./ar.html)）。
2. **博物館文物導覽路線（免圖卡空間 AR ＋ Three.js 3D 解剖熱點）**：`DING_01` 商周獸面紋青銅三足鼎與 `VASE_02` 宋代粉青釉雙貫耳瓶，支援 360° 旋轉、點擊編號看細節（青銅鼎可揭蓋看腹內金文）及透過 `.glb`/`.usdz` 直接將 1:1 比例文物擺放於手機真實桌面（[museum.html](./museum.html)）。

> **Demo 示範聲明**：所有設備資料（`RF001`、`RF002`）、庫溫數值、保養日期與工單紀錄皆為示範用範例資料；工單僅儲存於目前瀏覽器之 `localStorage`，不代表真實設備連線或雲端派工系統。

---

## 線上部署與檔案結構

- **GitHub Repository**：`https://github.com/tmparz/rainflow-ar-mvp`
- **GitHub Pages 線上網址**：`https://tmparz.github.io/rainflow-ar-mvp/`

```text
.
├── index.html                           # F01 NFC 模擬入口（電冰箱 + 博物館文物）、動態 QR Code
├── device.html                          # F02/F04/F05/F06 電冰箱資訊、報修草稿、工單列表、語音輸入
├── ar.html                              # F03 純 Three.js + ar-threex.mjs 真實相機 WebAR 與非 AR 備援
├── museum.html                          # 博物館文物 360° Three.js 解剖熱點與免圖卡空間 AR 導覽頁
├── assets/
│   ├── rf01-marker.png                  # 自訂 RF-01 電冰箱 AR 圖卡
│   ├── rf01.patt                        # RF-01 圖卡特徵矩陣檔
│   ├── camera_para.dat                  # AR.js 3.4.7 相機校正參數
│   ├── bronze-ding.glb / .usdz          # 商周青銅三足鼎 1:1 模型（38 cm）
│   └── celadon-vase.glb / .usdz         # 宋代粉青雙貫耳瓶 1:1 模型（30 cm）
├── css/app.css                          # 手機優先樣式（360px 零水平捲動）
├── js/
│   ├── devices.js                       # 電冰箱設備白名單（RF001 / RF002）
│   ├── work-orders.js                   # 電冰箱規則式草稿解析與本機儲存
│   ├── fridge-model.js                  # 純 Three.js 雙門電冰箱 3D 模型
│   ├── museum-catalog.js                # 博物館文物資料與熱點定義（零 Three.js 依賴）
│   ├── museum-models.js                 # 博物館文物 1:1 Three.js 建模與揭蓋控制器
│   ├── museum-app.js                    # 博物館 3D 舞台、熱點投影、語音導覽與空間 AR 喚起
│   ├── app.js                           # 首頁與設備頁互動邏輯
│   └── ar.js                            # 電冰箱 WebAR 追蹤與資源清理
├── docs/
│   ├── 20261128-001-implementation_plan.md
│   ├── 20261128-002-test_report.md
│   ├── 20261128-003-deployment_guide.md
│   ├── 20261128-004-threejs_fridge_plan.md
│   ├── 20261128-005-threejs_fridge_test_report.md
│   ├── 20261128-006-museum_ar_plan.md
│   └── 20261128-007-museum_ar_test_report.md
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
