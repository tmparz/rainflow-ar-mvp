# 博物館立體文物 AR 原型測試報告

- 文件編號：`docs/20261128-007-museum_ar_test_report.md`
- 建立日期：2026-11-28
- 對應計畫：[docs/20261128-006-museum_ar_plan.md](./20261128-006-museum_ar_plan.md)

## 1. 測試範圍與環境

1. **靜態 1:1 模型資產驗證**：由 Three.js `GLTFExporter` 與 `USDZExporter` 匯出 `bronze-ding.glb`（184,548 bytes）、`bronze-ding.usdz`（492,611 bytes）、`celadon-vase.glb`（68,872 bytes）、`celadon-vase.usdz`（196,427 bytes）。
2. **本機瀏覽器實測（Chrome Default Profile via OBU, `http://localhost:8123/`）**：
   - `index.html`、`museum.html?exhibit=DING_01`、`museum.html?exhibit=VASE_02`、`museum.html?exhibit=INVALID`。
   - `360×780` 行動版視窗零水平捲動、觸控按鈕尺寸 `>= 44px`。

---

## 2. 驗收結果矩陣

| 測試項目 | 狀態 | 實測證據與備註 |
|---|---|---|
| 首頁雙主題入口（電冰箱 ＋ 博物館文物） | **通過（本機桌面）** | `index.html` 同時渲染 `RF001`/`RF002` 與 `DING_01`/`VASE_02`（共 4 組 QR Code），`scrollWidth === 360`，最小按鈕高 `44px`。 |
| 未知展品編號攔截（`?exhibit=INVALID`） | **通過（本機桌面）** | 顯示「展品編號『INVALID』不在館藏示範白名單內。」並隱藏舞台與 AR 區。 |
| `DING_01` 360° 舞台與 4 個 3D 投影熱點 | **通過（本機桌面）** | 4 個熱點座標全部精確投影於 `326×360` 舞台中央範圍內（`top: 114.4px ~ 264px`）。 |
| 點擊熱點 `③` 觸發青銅鼎揭蓋看金文 | **通過（本機桌面）** | 點擊 `inscription` 熱點後 `isLidOpen() === true`，`lidGroup.position.y` 由 `0` 升起至 `0.14` m，解說標題同步切換。 |
| `@google/model-viewer@3.5.0` 載入 `.glb` 與 `.usdz` 路徑 | **通過（本機桌面）** | `DING_01`（`bronze-ding.glb`）與 `VASE_02`（`celadon-vase.glb`）實測 `mvLoaded === true`。 |
| 桌面瀏覽器點擊「啟動手機空間 AR」引導 | **通過（本機桌面）** | 非行動 AR 環境點擊後自動展開手機掃碼提示與該展品專屬 QR Code SVG。 |
| `VASE_02` 宋代粉青釉雙貫耳瓶載入 | **通過（本機桌面）** | 正常顯示 3 個熱點並隱藏揭蓋按鈕，`scrollWidth === 360`。 |
| 手機真實空間桌面擺放（Android WebXR / iOS AR Quick Look） | **待實機驗證** | 需使用支援 ARCore 之 Android 手機或 iPhone Safari 實機掃碼對準真實桌面擺放測試。 |
| GitHub Pages 線上子路徑部署驗證 | **通過（線上桌面實測）** | 已實測 `https://tmparz.github.io/rainflow-ar-mvp/museum.html?exhibit=DING_01` 與 `bronze-ding.glb`/`.usdz`、`celadon-vase.glb` 均回傳 `200 OK`，`mvLoaded === true` 且 4 個熱點完整渲染。 |

