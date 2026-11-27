# RainFlow AR MVP 測試報告（電冰箱 Marker AR ＋ 博物館免圖卡空間 AR）

- 博物館模組最新報告：[docs/20261128-007-museum_ar_test_report.md](./docs/20261128-007-museum_ar_test_report.md)
- 電冰箱模組報告：[docs/20261128-005-threejs_fridge_test_report.md](./docs/20261128-005-threejs_fridge_test_report.md)
- 歷史初版報告：[docs/20261128-002-test_report.md](./docs/20261128-002-test_report.md)
- 最後更新：2026-11-28

> **誠實測試原則**：未經實際執行之項目絕不標示通過。手機實體鏡頭掃描 QR Code 與手機鏡頭對準自訂 `RF-01` 圖卡追蹤項目，一律標註為 **「待實機驗證」**。

## 驗收結果總覽

| 項目 | 狀態 | 實測證據 |
|---|---|---|
| 電冰箱設備白名單（`RF001`、`RF002`）與未知 tag 阻擋 | **通過（本機桌面）** | `RF001`、`RF002` 正常載入；舊 ID `AC001` 及無效參數皆拒載。 |
| 360px 響應式介面與觸控尺寸 | **通過（本機桌面）** | `scrollWidth === 360`、可見按鈕最小高度 `44px`。 |
| 電冰箱報修規則式解析、防連點建單與列表篩選 | **通過（本機桌面）** | 示範文字命中 3 項分類，連點確認僅儲存 1 筆。 |
| 自訂 `RF-01` 圖卡與 `rf01.patt` 特徵辨識 | **通過（靜態圖卡 ARToolKit 實測）** | 真實 `ArToolkitContext` 對 `assets/rf01-marker.png` 於 2 次更新內回傳 `visible === true`。 |
| 純 Three.js 雙門電冰箱 3D 模型與開關門動畫 | **通過（本機桌面 Three.js 實測）** | 切換開啟雙門後上／下門角度平滑旋轉至 `1.849` / `1.649` rad。 |
| 無相機／拒權切換非 AR 備援檢視與 3D 預覽 | **通過（本機桌面）** | 相機失敗後自動切換至非 AR 備援頁，並提供 Three.js 模型預覽與返回建單。 |
| 手機掃碼 QR Code 與實體鏡頭追蹤 `RF-01` | **待實機驗證** | 需於 Android Chrome / iOS Safari 以實機鏡頭掃碼並對準螢幕或列印圖卡測試。 |
| GitHub Pages 線上子路徑部署驗證 | **通過（線上桌面實測）** | 已於 `https://tmparz.github.io/rainflow-ar-mvp/` 實測首頁、`device.html?tag=RF002` 與 `ar.html?tag=RF001`，`rf01-marker.png`、`rf01.patt`、`js/fridge-model.js` 皆回傳 `200 OK`，Three.js 3D 電冰箱正常初始化。 |
| 博物館 `DING_01` / `VASE_02` 360° 舞台與熱點揭蓋 | **通過（本機與線上桌面實測）** | 4 個熱點座標完整落於 `326×360` 舞台內，點擊「腹內底鑄刻金文」後 `lidGroup.position.y` 升起至 `0.14` m；線上版 `museum.html?exhibit=DING_01` 實測 `mvLoaded === true`，`.glb`/`.usdz` 皆 `200 OK`。 |
| 博物館免圖卡真實桌面 AR（WebXR / iOS Quick Look） | **待實機驗證** | 桌面端已驗證自動顯示手機掃碼 QR 引導框；實體手機擺放於真實桌面體驗待實機測試。 |
