# 博物館立體文物 AR 原型實作計畫（NFC 銘牌 ＋ Three.js 解剖熱點 ＋ 免圖卡桌面 AR）

- 文件編號：`docs/20261128-006-museum_ar_plan.md`
- 建立日期：2026-11-28
- 前置文件：[docs/20261128-004-threejs_fridge_plan.md](./20261128-004-threejs_fridge_plan.md)（已保留不覆寫）

## 1. 系統定位與設計原則

1. **模擬博物館真實落地方案（方案 C）**：結合「展櫃 NFC 銘牌 URL 入口（`museum.html?exhibit=DING_01|VASE_02`）＋ 網頁端 Three.js 360° 解剖熱點導覽 ＋ `@google/model-viewer` / iOS Quick Look 免圖卡真實桌面擺放 AR」。
2. **不破壞既有工業設備模組**：保留 `RF001`、`RF002` 電冰箱 NFC + 自訂 `RF-01` Marker AR 流程，於首頁新增博物館文物展區入口。
3. **1:1 真實實體比例靜態資產**：透過 Three.js 官方 `GLTFExporter` 與 `USDZExporter` 預先產出靜態 `.glb` 與 `.usdz` 檔案存放於 `assets/`，確保免標記擺放於真實桌面時尺寸符合真實文物比例（青銅鼎高 `38 cm`、粉青釉雙貫耳瓶高 `30 cm`）。

---

## 2. 八大面向審查摘要

| 評估面向 | 審查分析與決策 |
|---|---|
| **商業價值** | 無須要求觀眾下載 App、亦無須於古物玻璃櫃貼黑白框圖卡，即可達成 360° 部位拆解導覽與把國寶擺在桌面欣賞。 |
| **技術可行性** | Three.js `0.164.1`（`OrbitControls` + 3D 投影熱點）搭配 `@google/model-viewer@3.5.0`（Android WebXR/Scene Viewer + iOS Quick Look `.usdz`）為目前跨雙平台最穩定技術組合。 |
| **開發成本** | 兩件文物以程式化 `LatheGeometry` 與標準 PBR `MeshStandardMaterial` 建構並匯出 `.glb`/`.usdz`，免外包美術費用。 |
| **維護成本** | 固定 CDN 版本（`three@0.164.1`、`model-viewer@3.5.0`），展品資料與熱點座標集中管理於 `js/museum-models.js`。 |
| **資安風險** | 維持 `?exhibit=` 嚴格白名單（未知編號拒載錯誤不誤導），所有說明文字使用 `textContent` 防 XSS。 |
| **擴充性** | 日後取得真實 Photogrammetry / LiDAR 掃描之 `.glb`/`.usdz` 時，僅需替換 `assets/` 檔案與熱點 3D 座標即可無痛升級為真品掃描模型。 |
| **測試難度** | 桌面 Chrome 可完整驗證白名單、360° 旋轉、熱點投影、青銅鼎揭蓋與 `.glb` 載入；手機桌面 AR（WebXR / Quick Look）必須於實機環境驗證並誠實標註。 |
| **上線風險** | LINE 內建瀏覽器可能阻擋 Quick Look 或 WebXR 喚起，需提醒改用 Safari／Chrome 開啟；`.glb`/`.usdz` 應控制體積以利展廳網路快速下載。 |

