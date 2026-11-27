/**
 * 真實相機 WebAR（AR.js 3.4.7 + A-Frame 1.6.0）生命週期與備援控制模組
 * 說明：
 * - 嚴格依 URL ?tag= 驗證設備白名單，未知 tag 不啟動相機。
 * - 動態掛載 <a-scene>，避免異常環境下搶先開啟攝影機或污染樣式。
 * - 支援相機拒權、無相機、非 HTTPS、WebGL 不可用時切換明確標示之非 AR 備援畫面。
 * - 離開 AR 或切換備援時完整釋放 MediaStream tracks、renderer 與事件監聽器。
 */

import { getDeviceById, getTagFromSearch } from './devices.js';

let activeAbortController = null;
let startupTimerId = null;
let trackedStreams = new Set();
let originalGetUserMedia = null;
let arVideoObserver = null;
let currentMode = 'idle'; // 'idle' | 'ar' | 'fallback' | 'invalid'

/**
 * 檢查是否處於 LINE 內建瀏覽器。
 */
function isLineInAppBrowser() {
  return /\bLine\//i.test(navigator.userAgent || '');
}

/**
 * 檢查瀏覽器是否支援 WebGL。
 */
function checkWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

/**
 * 觀察 navigator.mediaDevices.getUserMedia，收集串流以便離頁停止 tracks，並即時攔截權限或裝置錯誤。
 * 不修改原始請求參數或權限行為。
 */
function installMediaStreamTracker(onMediaError) {
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    return;
  }
  if (!originalGetUserMedia) {
    originalGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  }

  navigator.mediaDevices.getUserMedia = (constraints) => {
    return originalGetUserMedia(constraints)
      .then((stream) => {
        trackedStreams.add(stream);
        return stream;
      })
      .catch((err) => {
        onMediaError(err);
        throw err;
      });
  };
}

/**
 * 還原 getUserMedia 原生函式參照。
 */
function restoreMediaStreamTracker() {
  if (navigator.mediaDevices && originalGetUserMedia) {
    navigator.mediaDevices.getUserMedia = originalGetUserMedia;
  }
}

/**
 * 全面停止相機串流、釋放 A-Frame / Three.js 場景、移除 AR.js 產生的 DOM 與事件。
 */
export function cleanupARSession() {
  if (startupTimerId !== null) {
    clearTimeout(startupTimerId);
    startupTimerId = null;
  }

  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }

  if (arVideoObserver) {
    arVideoObserver.disconnect();
    arVideoObserver = null;
  }

  // 1. 停止所有追蹤中的 MediaStream tracks
  for (const stream of trackedStreams) {
    try {
      for (const track of stream.getTracks()) {
        track.stop();
      }
    } catch {
      // 忽略已停止的串流例外
    }
  }
  trackedStreams.clear();

  // 2. 停止並移除頁面上所有 <video>（含 AR.js 插入的 #arjs-video）
  const videos = document.querySelectorAll('video');
  for (const video of videos) {
    try {
      if (video.srcObject && typeof video.srcObject.getTracks === 'function') {
        for (const track of video.srcObject.getTracks()) {
          track.stop();
        }
      }
      video.pause();
      video.srcObject = null;
    } catch {
      // 忽略清理例外
    }
    video.remove();
  }

  // 3. 釋放 Three.js WebGLRenderer 並移除 <a-scene>
  const sceneContainer = document.getElementById('ar-scene-container');
  if (sceneContainer) {
    const sceneEl = sceneContainer.querySelector('a-scene');
    if (sceneEl) {
      try {
        if (sceneEl.renderer && typeof sceneEl.renderer.dispose === 'function') {
          sceneEl.renderer.dispose();
        }
      } catch {
        // 忽略 renderer 釋放例外
      }
    }
    sceneContainer.replaceChildren();
  }

  // 4. 移除 AR.js 可能加到 body / html 的 inline 樣式
  document.documentElement.removeAttribute('style');
  document.body.removeAttribute('style');
  restoreMediaStreamTracker();
}

/**
 * 將 MediaDevices 錯誤碼轉換為使用者可理解之繁體中文說明。
 */
function formatCameraErrorReason(err) {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return '相機權限未授權或已被拒絕。請於瀏覽器網址列／系統設定允許相機權限後重試。';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return '此裝置找不到可用的攝影機（桌面無鏡頭或外接相機未連接）。';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return '攝影機正被其他應用程式佔用，或硬體暫時無法讀取。';
  }
  if (name === 'OverconstrainedError') {
    return '瀏覽器無法滿足攝影機解析度或鏡頭方向要求。';
  }
  return `相機或 WebAR 初始化失敗（${err?.message || name || '未知錯誤'}）。`;
}

/**
 * 切換頁面顯示區塊。
 */
function setViewMode(mode) {
  currentMode = mode;
  const invalidPanel = document.getElementById('ar-invalid-panel');
  const fallbackPanel = document.getElementById('ar-fallback-panel');
  const hudOverlay = document.getElementById('ar-hud-overlay');

  invalidPanel.hidden = mode !== 'invalid';
  fallbackPanel.hidden = mode !== 'fallback';
  hudOverlay.hidden = mode !== 'ar';

  if (mode === 'ar') {
    document.documentElement.classList.add('ar-root');
    document.body.classList.add('ar-page');
    document.body.classList.remove('ar-non-camera-mode');
  } else {
    document.documentElement.classList.remove('ar-root');
    document.body.classList.remove('ar-page');
    document.body.classList.add('ar-non-camera-mode');
  }
}

/**
 * 顯示明確標示的非 AR 備援頁面（絕不假裝真實 AR）。
 */
function showFallbackView(device, reasonText) {
  cleanupARSession();
  setViewMode('fallback');

  document.getElementById('fallback-reason').textContent = reasonText;
  document.getElementById('fallback-device-id').textContent = device.id;
  document.getElementById('fallback-device-name').textContent = device.name;
  document.getElementById('fallback-device-location').textContent = device.location;
  document.getElementById('fallback-device-status').textContent = device.statusLabel;
  document.getElementById('fallback-device-reminder').textContent = device.reminder;
  document.getElementById('fallback-ar-color').textContent = device.arColorLabel;

  const backBtn = document.getElementById('btn-fallback-back-device');
  backBtn.setAttribute('href', `./device.html?tag=${encodeURIComponent(device.id)}`);
}

/**
 * 啟動真實相機 WebAR 場景。
 */
function startARExperience(device) {
  cleanupARSession();

  // 環境前置檢查：HTTPS 安全來源、getUserMedia、WebGL、A-Frame / AR.js 載入狀態
  if (!window.isSecureContext) {
    showFallbackView(
      device,
      '目前網頁非安全來源（HTTPS 或 localhost），瀏覽器禁止存取攝影機。請改以 GitHub Pages HTTPS 網址或 http://localhost 開啟。'
    );
    return;
  }

  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    showFallbackView(
      device,
      '目前瀏覽器不支援相機存取 API（navigator.mediaDevices.getUserMedia）。建議改用新版 Chrome 或 iOS Safari。'
    );
    return;
  }

  if (!checkWebGLSupport()) {
    showFallbackView(device, '此裝置或瀏覽器無法建立 WebGL 繪圖環境，無法渲染 3D AR 物件。');
    return;
  }

  if (typeof window.AFRAME === 'undefined') {
    showFallbackView(device, 'A-Frame 或 AR.js 核心套件尚未載入完成（可能受網路連線影響），請重試。');
    return;
  }

  setViewMode('ar');
  activeAbortController = new AbortController();
  const { signal } = activeAbortController;

  const trackingBadge = document.getElementById('ar-tracking-status');
  trackingBadge.className = 'ar-tracking-pill tracking-waiting';
  trackingBadge.textContent = '請將相機對準 Hiro 圖卡（啟動相機中…）';

  let cameraReady = false;
  let markerVisible = false;

  const handleCameraFailure = (err) => {
    if (currentMode !== 'ar') {
      return;
    }
    showFallbackView(device, formatCameraErrorReason(err));
  };

  installMediaStreamTracker(handleCameraFailure);

  window.addEventListener(
    'camera-error',
    (event) => {
      handleCameraFailure(event?.detail?.error || event?.detail || new Error('相機啟動失敗'));
    },
    { signal }
  );

  window.addEventListener(
    'arjs-video-loaded',
    () => {
      cameraReady = true;
      if (startupTimerId !== null) {
        clearTimeout(startupTimerId);
        startupTimerId = null;
      }
      if (!markerVisible && currentMode === 'ar') {
        trackingBadge.className = 'ar-tracking-pill tracking-waiting';
        trackingBadge.textContent = '相機已就緒｜請將相機對準 Hiro 圖卡';
      }
    },
    { signal }
  );

  // 監測 body 插入之 #arjs-video，確保能取得其 srcObject 串流並套用安全播放屬性
  arVideoObserver = new MutationObserver(() => {
    const arVideo = document.getElementById('arjs-video');
    if (arVideo) {
      arVideo.setAttribute('playsinline', '');
      arVideo.setAttribute('webkit-playsinline', '');
      arVideo.muted = true;
      if (arVideo.srcObject instanceof MediaStream) {
        trackedStreams.add(arVideo.srcObject);
      }
    }
  });
  arVideoObserver.observe(document.body, { childList: true, subtree: true });

  // 動態建立 <a-scene> 與 Hiro marker + 設備專屬色 3D 方塊
  const container = document.getElementById('ar-scene-container');
  const scene = document.createElement('a-scene');
  scene.setAttribute('embedded', '');
  scene.setAttribute('vr-mode-ui', 'enabled: false');
  scene.setAttribute('renderer', 'logarithmicDepthBuffer: true; antialias: true; alpha: true');
  scene.setAttribute(
    'arjs',
    'sourceType: webcam; debugUIEnabled: false; cameraParametersUrl: ./assets/camera_para.dat;'
  );

  const marker = document.createElement('a-marker');
  marker.setAttribute('id', 'hiro-marker');
  marker.setAttribute('preset', 'hiro');
  marker.setAttribute('emitevents', 'true');

  // 底座邊框參考面（隨圖卡移動）
  const basePlane = document.createElement('a-plane');
  basePlane.setAttribute('position', '0 0.02 0');
  basePlane.setAttribute('rotation', '-90 0 0');
  basePlane.setAttribute('width', '1.1');
  basePlane.setAttribute('height', '1.1');
  basePlane.setAttribute('material', 'color: #ffffff; opacity: 0.38; side: double');
  marker.appendChild(basePlane);

  // 核心 3D 狀態方塊：嚴格為 <a-marker> 子物件（AC001 綠色 / AC002 橘色）
  const box = document.createElement('a-box');
  box.setAttribute('id', 'device-ar-box');
  box.setAttribute('position', '0 0.5 0');
  box.setAttribute('width', '0.85');
  box.setAttribute('height', '0.85');
  box.setAttribute('depth', '0.85');
  box.setAttribute(
    'material',
    `color: ${device.arColor}; opacity: 0.92; metalness: 0.12; roughness: 0.35`
  );
  marker.appendChild(box);

  const cameraEntity = document.createElement('a-entity');
  cameraEntity.setAttribute('camera', '');

  scene.appendChild(marker);
  scene.appendChild(cameraEntity);
  container.replaceChildren(scene);

  // 綁定 markerFound / markerLost 真實追蹤狀態
  marker.addEventListener(
    'markerFound',
    () => {
      markerVisible = true;
      cameraReady = true;
      if (startupTimerId !== null) {
        clearTimeout(startupTimerId);
        startupTimerId = null;
      }
      trackingBadge.className = 'ar-tracking-pill tracking-found';
      trackingBadge.textContent = `● 已辨識 Hiro 圖卡（顯示 ${device.arColorLabel}）`;
    },
    { signal }
  );

  marker.addEventListener(
    'markerLost',
    () => {
      markerVisible = false;
      trackingBadge.className = 'ar-tracking-pill tracking-waiting';
      trackingBadge.textContent = '圖卡已移開｜請將相機對準 Hiro 圖卡';
    },
    { signal }
  );

  // 啟動逾時保護（12 秒內未就緒即切換備援提示）
  startupTimerId = setTimeout(() => {
    if (!cameraReady && currentMode === 'ar') {
      const arVideo = document.getElementById('arjs-video');
      const hasLiveStream = Boolean(arVideo && arVideo.srcObject);
      if (hasLiveStream) {
        cameraReady = true;
        trackingBadge.className = 'ar-tracking-pill tracking-waiting';
        trackingBadge.textContent = '相機已就緒｜請將相機對準 Hiro 圖卡';
        return;
      }
      showFallbackView(
        device,
        '相機啟動逾時（可能尚未授權或瀏覽器環境不支援 WebRTC 相機串流）。'
      );
    }
  }, 12000);
}

/**
 * 初始化 AR 頁面。
 */
function initARPage() {
  const rawTag = getTagFromSearch();
  const device = getDeviceById(rawTag);

  if (!device) {
    cleanupARSession();
    setViewMode('invalid');
    const detail = document.getElementById('ar-invalid-detail');
    if (detail) {
      detail.textContent = rawTag
        ? `標籤「${rawTag}」不在設備白名單內，已停用 AR 相機啟動。`
        : '網址缺少 ?tag= 設備參數，請先由首頁選擇設備。';
    }
    return;
  }

  document.title = `${device.id} AR 巡檢視圖｜RainFlow AR MVP`;

  // LINE 內建瀏覽器提醒
  const lineBanner = document.getElementById('line-browser-banner');
  if (lineBanner) {
    lineBanner.hidden = !isLineInAppBrowser();
  }

  // 填入 HUD 設備資訊（清楚區分 HTML HUD 與 3D AR 物件）
  document.getElementById('hud-device-id').textContent = device.id;
  document.getElementById('hud-device-name').textContent = device.name;
  document.getElementById('hud-device-status').textContent = `${device.statusLabel}｜${device.reminder}`;
  document.getElementById('hud-ar-legend').textContent = `3D 物件：${device.arColorLabel}`;

  const backToDeviceUrl = `./device.html?tag=${encodeURIComponent(device.id)}`;
  const hudBackBtn = document.getElementById('btn-ar-back-device');
  hudBackBtn.setAttribute('href', backToDeviceUrl);
  hudBackBtn.addEventListener('click', (event) => {
    event.preventDefault();
    cleanupARSession();
    window.location.href = backToDeviceUrl;
  });

  // 查看圖卡按鈕（先釋放相機或於互動對話框預覽）
  const toggleHiroBtn = document.getElementById('btn-ar-show-hiro');
  const hiroPreviewDialog = document.getElementById('ar-hiro-dialog');
  const closeHiroDialogBtn = document.getElementById('btn-close-ar-hiro');
  if (toggleHiroBtn && hiroPreviewDialog && closeHiroDialogBtn) {
    toggleHiroBtn.addEventListener('click', () => {
      if (typeof hiroPreviewDialog.showModal === 'function') {
        hiroPreviewDialog.showModal();
      } else {
        hiroPreviewDialog.setAttribute('open', '');
      }
    });
    closeHiroDialogBtn.addEventListener('click', () => {
      if (typeof hiroPreviewDialog.close === 'function') {
        hiroPreviewDialog.close();
      } else {
        hiroPreviewDialog.removeAttribute('open');
      }
    });
  }

  // 備援頁「重試啟動 AR」按鈕
  const retryBtn = document.getElementById('btn-fallback-retry');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      startARExperience(device);
    });
  }

  startARExperience(device);
}

// 頁面生命週期清理：返回上一頁或關閉時徹底停止攝影機與事件
window.addEventListener('pagehide', () => {
  cleanupARSession();
});

window.addEventListener('beforeunload', () => {
  cleanupARSession();
});

// 處理瀏覽器前進／後退快取（bfcache），確保重新進入時不重複疊加資源
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    initARPage();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  initARPage();
});

