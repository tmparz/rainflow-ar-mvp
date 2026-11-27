# RainFlow AR MVP 部署與實體 NFC 寫入指南

- 文件編號：`docs/20261128-003-deployment_guide.md`
- 建立日期：2026-11-28

- **已部署線上網址**：`https://tmparz.github.io/rainflow-ar-mvp/`
- **GitHub Repository**：`https://github.com/tmparz/rainflow-ar-mvp`

## 1. GitHub Pages 靜態部署步驟（已完成驗證）

1. 確認專案根目錄包含 `.nojekyll`（避免 GitHub Pages Jekyll 處理靜態檔案）且所有站內連結使用相對路徑（`./`）。
2. 將程式碼推送至 GitHub Repository `tmparz/rainflow-ar-mvp` 的 `main` 分支。
3. 透過 GitHub Repository **Settings → Pages**（或 GitHub REST API `/repos/{owner}/{repo}/pages`）設定 Source 為 `main` 分支根目錄 `/`。
4. 部署完成後，首頁 QR Code 將自動透過 `new URL('./device.html?tag=...', window.location.href)` 指向 `https://tmparz.github.io/rainflow-ar-mvp/device.html?tag=AC001` 與 `AC002`。

## 2. 本機測試指令

```bash
python -m http.server 8000 --bind 127.0.0.1
```

開啟 `http://localhost:8000/`。注意：切勿用 `file://` 開啟，亦不建議以區網純 HTTP IP 測試手機相機（將因非安全來源遭瀏覽器拒絕）。

## 3. 實體 NFC 標籤（NDEF URI）寫入說明

1. 準備支援 NDEF 格式之 NFC 標籤（如 NTAG213/215/216）。
2. 使用手機 NFC 寫入 App（Android / iOS 皆可使用 NFC Tools）選擇「新增紀錄 → URL / URI」。
3. 貼上各設備對應的正式 HTTPS 網址：
   - 一樓冷氣機：`https://tmparz.github.io/rainflow-ar-mvp/device.html?tag=AC001`
   - 二樓冷氣機：`https://tmparz.github.io/rainflow-ar-mvp/device.html?tag=AC002`
4. 寫入並鎖定（選用）後，將標籤貼於對應設備機身，即可由手機直接感應開啟同一套系統，無須更動程式碼。
5. 若未來規劃整合 LINE Touch 或 LIFF，須於真實實體環境另行評估 LINE 內建瀏覽器對 `getUserMedia` 與 WebGL 的相容性。

