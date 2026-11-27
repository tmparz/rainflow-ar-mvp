# RainFlow AR MVP 升級版測試報告（純 Three.js 電冰箱 ＋ 自訂 RF-01 圖卡）

- 文件編號：`docs/20261128-005-threejs_fridge_test_report.md`
- 建立日期：2026-11-28
- 前置版本報告：[docs/20261128-002-test_report.md](./20261128-002-test_report.md)（已保留不覆寫）

## 1. 升級測試環境與範圍

1. **ES Module 單元驗證（Node.js `v22.16.0`）**：驗證 `RF001` / `RF002` 白名單、舊版 `AC001` 標籤正確拒載回傳 `null`、電冰箱報修規則比對與本機儲存隔離。
2. **本機 Chrome 實測（OBU `Default` Profile, `http://localhost:8123/`）**：
   - `index.html`、`device.html` 在 `360×780` 視窗零水平捲動、觸控按鈕最小高度 `44px`。
   - **自訂 `RF-01` 圖卡對 `rf01.patt` 之真實 ARToolKit 辨識自檢**：使用 `ArToolkitSource({ sourceType: 'image', sourceUrl: './assets/rf01-marker.png' })` 搭配 `ArToolkitContext` 與 `./assets/rf01.patt`，實測於 **2 次迭代** 內成功辨識（`markerRoot.visible === true`，估算 3D 座標 `[-0.015, -0.002, -1.339]`）。
   - **純 Three.js 雙門電冰箱開關門動畫驗證**：於非 AR 備援 3D 預覽點擊「開門檢視內部」並將分頁切至前景後，實測上門轉角 `upperDoorPivot.rotation.y` 由 `0` 平滑開啟至 `1.849` rad、下門 `lowerDoorPivot.rotation.y` 開啟至 `1.649` rad。
3. **GitHub Pages 線上子路徑驗證（Chrome Default Profile via OBU）**：實測 `https://tmparz.github.io/rainflow-ar-mvp/`、`device.html?tag=RF002` 與 `ar.html?tag=RF001`。

---

## 2. 升級項目驗收矩陣

| 測試項目 | 狀態 | 實測結果與備註 |
|---|---|---|
| 電冰箱設備白名單（`RF001` / `RF002`）與舊 ID 阻擋 | **通過（本機桌面）** | `RF001`、`RF002` 正常載入並顯示庫溫；`AC001` 與無效 tag 回傳 `null` 並攔截。 |
| 360px 響應式版面與按鈕觸控尺寸 | **通過（本機桌面）** | `index.html` 與 `device.html?tag=RF002` 於 `360×780` 皆 `scrollWidth === 360`；按鈕最小高度 `44px`。 |
| 電冰箱報修規則式解析與防連點建單 | **通過（本機桌面）** | 示範文字命中 `["冷度異常", "異音／震動", "漏水／結霜異常"]`；連點兩次確認建單僅儲存 `1` 筆。 |
| 自訂 `RF-01` 圖卡與 `rf01.patt` 特徵辨識 | **通過（靜態影像 ARToolKit 實測）** | 真實 `ArToolkitContext` + `ArMarkerControls` 對 `assets/rf01-marker.png` 成功回傳 `visible === true`。 |
| 純 Three.js 雙門電冰箱模型與開關門動畫 | **通過（本機桌面 Three.js 實測）** | 成功建立 `THREE.WebGLRenderer` 畫布，點擊開門後上／下門 Pivot 旋轉至 `1.849` / `1.649` rad。 |
| 相機拒權／無相機非 AR 備援頁面切換 | **通過（本機桌面）** | 相機權限未授權或不可用時自動進入非 AR 備援頁，顯示純 Three.js 互動預覽與返回設備頁按鈕。 |
| 手機掃描 QR Code 開啟 `RF002` 並以實體鏡頭追蹤 `RF-01` 圖卡 | **待實機驗證** | 需使用 Android Chrome / iOS Safari 實體手機鏡頭掃碼與對準圖卡移動測試。 |
| GitHub Pages 線上子路徑部署驗證（Three.js + `RF-01`） | **通過（線上桌面實測）** | 已確認 `rf01-marker.png`、`rf01.patt`、`js/fridge-model.js` 皆 `200 OK`；首頁 QR 指向 `device.html?tag=RF001/RF002`；`ar.html?tag=RF001` 成功建立 Three.js 畫布與電冰箱模型（`hasActiveFridge === true`）。 |

