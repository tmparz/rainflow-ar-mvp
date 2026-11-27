/**
 * 純 Three.js + AR.js (ar-threex.mjs) 真實相機 WebAR 與非 AR 3D 預覽備援模組
 * 說明：
 * - 嚴格依 URL ?tag= 驗證白名單（RF001 / RF002），未知 tag 不啟動相機。
 * - 使用自訂 RF-01 圖卡特徵檔 ./assets/rf01.patt（patternRatio = 0.5）。
 * - 支援 HUD 按鈕或點擊 3D 電冰箱模型開關冰箱門，以及切換「桌面平放／螢幕立面」擺放視角。
 * - 無法開啟相機時切換明確標示之非 AR 備援頁面，並提供獨立的純 Three.js 3D 電冰箱互動預覽。
 */

import * as THREE from 'three';
import { ArToolkitContext, ArToolkitSource, ArMarkerControls } from 'threex';
import { getDeviceById, getTagFromSearch } from './devices.js';
import { createFridgeModel } from './fridge-model.js';

let activeAbortController = null;
let startupTimerId = null;
let animFrameId = null;
let fallbackAnimFrameId = null;
let trackedStreams = new Set();
let originalGetUserMedia = null;
let activeRenderer = null;
let activeFridge = null;
let activeArToolkitSource = null;
let fallbackRenderer = null;
let fallbackFridge = null;
let currentMode = 'idle'; // 'idle' | 'ar' | 'fallback' | 'invalid'

function isLineInAppBrowser() {
  return /\bLine\//i.test(navigator.userAgent || '');
}

function checkWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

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

function restoreMediaStreamTracker() {
  if (navigator.mediaDevices && originalGetUserMedia) {
    navigator.mediaDevices.getUserMedia = originalGetUserMedia;
  }
}

function cleanupFallbackPreview() {
  if (fallbackAnimFrameId !== null) {
    cancelAnimationFrame(fallbackAnimFrameId);
    fallbackAnimFrameId = null;
  }
  if (fallbackFridge) {
    fallbackFridge.dispose();
    fallbackFridge = null;
  }
  if (fallbackRenderer) {
    try {
      fallbackRenderer.dispose();
    } catch {
      // 忽略釋放例外
    }
    fallbackRenderer = null;
  }
  const wrap = document.getElementById('fallback-3d-canvas-wrap');
  if (wrap) {
    wrap.replaceChildren();
  }
}

/**
 * 徹底停止相機串流、釋放 Three.js 資源、移除 AR DOM 與事件監聽。
 */
export function cleanupARSession() {
  if (startupTimerId !== null) {
    clearTimeout(startupTimerId);
    startupTimerId = null;
  }
  if (animFrameId !== null) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }

  cleanupFallbackPreview();

  for (const stream of trackedStreams) {
    try {
      for (const track of stream.getTracks()) {
        track.stop();
      }
    } catch {
      // 忽略已停止例外
    }
  }
  trackedStreams.clear();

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

  if (activeFridge) {
    activeFridge.dispose();
    activeFridge = null;
  }
  if (activeRenderer) {
    try {
      activeRenderer.dispose();
    } catch {
      // 忽略釋放例外
    }
    activeRenderer = null;
  }
  activeArToolkitSource = null;

  const sceneContainer = document.getElementById('ar-scene-container');
  if (sceneContainer) {
    sceneContainer.replaceChildren();
  }

  document.documentElement.removeAttribute('style');
  document.body.removeAttribute('style');
  restoreMediaStreamTracker();
}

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
  return `相機或 WebAR 初始化失敗（${err?.message || name || '未知錯誤'}）。`;
}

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
 * 備援頁內之純 Three.js 3D 電冰箱互動預覽（非 AR 模式・無相機）。
 */
function initFallback3DPreview(device) {
  cleanupFallbackPreview();
  const wrap = document.getElementById('fallback-3d-canvas-wrap');
  const doorBtn = document.getElementById('btn-fallback-toggle-doors');
  const rotateBtn = document.getElementById('btn-fallback-toggle-rotate');
  if (!wrap) {
    return;
  }

  if (!checkWebGLSupport()) {
    const msg = document.createElement('p');
    msg.className = 'hint-muted';
    msg.textContent = '此裝置不支援 WebGL，僅顯示下方文字設備規格。';
    wrap.replaceChildren(msg);
    if (doorBtn) doorBtn.disabled = true;
    if (rotateBtn) rotateBtn.disabled = true;
    return;
  }

  const width = Math.max(280, Math.min(480, wrap.clientWidth || 320));
  const height = 280;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.domElement.className = 'fallback-3d-canvas';
  wrap.replaceChildren(renderer.domElement);
  fallbackRenderer = renderer;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 30);
  camera.position.set(1.25, 1.18, 2.05);
  camera.lookAt(0, 0.62, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 1.35));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.25);
  dirLight.position.set(2.5, 4, 3);
  scene.add(dirLight);

  const fridge = createFridgeModel(device);
  scene.add(fridge.root);
  fallbackFridge = fridge;

  // 曝露於 window 供自動化驗證備援互動狀態（不含業務資料）
  window.__rainflowFallbackFridge = fridge;

  let autoRotate = true;
  if (doorBtn) {
    doorBtn.disabled = false;
    doorBtn.textContent = '開門檢視內部';
    doorBtn.onclick = () => {
      const opened = fridge.toggleDoors();
      doorBtn.textContent = opened ? '關閉冰箱門' : '開門檢視內部';
    };
  }
  if (rotateBtn) {
    rotateBtn.disabled = false;
    rotateBtn.textContent = '暫停旋轉';
    rotateBtn.onclick = () => {
      autoRotate = !autoRotate;
      rotateBtn.textContent = autoRotate ? '暫停旋轉' : '繼續旋轉';
    };
  }

  renderer.domElement.onclick = () => {
    const opened = fridge.toggleDoors();
    if (doorBtn) {
      doorBtn.textContent = opened ? '關閉冰箱門' : '開門檢視內部';
    }
  };

  let lastTime = performance.now();
  const startTime = lastTime;

  const tick = (now) => {
    if (currentMode !== 'fallback') {
      return;
    }
    fallbackAnimFrameId = requestAnimationFrame(tick);
    const delta = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    if (autoRotate) {
      fridge.root.rotation.y += delta * 0.55;
    }
    fridge.update(delta, (now - startTime) / 1000);
    renderer.render(scene, camera);
  };
  fallbackAnimFrameId = requestAnimationFrame(tick);
}

function showFallbackView(device, reasonText) {
  cleanupARSession();
  setViewMode('fallback');

  document.getElementById('fallback-reason').textContent = reasonText;
  document.getElementById('fallback-device-id').textContent = device.id;
  document.getElementById('fallback-device-name').textContent = device.name;
  document.getElementById('fallback-device-location').textContent = device.location;
  document.getElementById('fallback-device-status').textContent = `${device.statusLabel}（${device.temperature}）`;
  document.getElementById('fallback-device-reminder').textContent = device.reminder;
  document.getElementById('fallback-ar-color').textContent = device.arColorLabel;

  const backBtn = document.getElementById('btn-fallback-back-device');
  backBtn.setAttribute('href', `./device.html?tag=${encodeURIComponent(device.id)}`);

  initFallback3DPreview(device);
}

function startARExperience(device) {
  cleanupARSession();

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
    showFallbackView(device, '此裝置或瀏覽器無法建立 WebGL 繪圖環境，無法渲染 3D 電冰箱。');
    return;
  }

  setViewMode('ar');
  activeAbortController = new AbortController();
  const { signal } = activeAbortController;

  const trackingBadge = document.getElementById('ar-tracking-status');
  const doorBtn = document.getElementById('btn-ar-toggle-doors');
  const poseBtn = document.getElementById('btn-ar-toggle-pose');

  trackingBadge.className = 'ar-tracking-pill tracking-waiting';
  trackingBadge.textContent = '啟動相機中…請將鏡頭對準 RF-01 圖卡';

  let cameraReady = false;
  let lastMarkerVisible = false;

  const handleCameraFailure = (err) => {
    if (currentMode !== 'ar') {
      return;
    }
    showFallbackView(device, formatCameraErrorReason(err));
  };

  installMediaStreamTracker(handleCameraFailure);

  const container = document.getElementById('ar-scene-container');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(new THREE.Color('#000000'), 0);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.domElement.className = 'ar-three-canvas';
  container.replaceChildren(renderer.domElement);
  activeRenderer = renderer;

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  scene.add(camera);

  scene.add(new THREE.AmbientLight(0xffffff, 1.25));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(2, 4, 3);
  scene.add(keyLight);

  const markerRoot = new THREE.Group();
  markerRoot.visible = false;
  scene.add(markerRoot);

  const fridge = createFridgeModel(device);
  markerRoot.add(fridge.root);
  activeFridge = fridge;
  window.__rainflowActiveFridge = fridge;

  const syncDoorBtnText = () => {
    if (doorBtn) {
      doorBtn.textContent = fridge.isDoorsOpen() ? '關閉冰箱門' : '開關冰箱門（開啟）';
    }
  };
  const syncPoseBtnText = () => {
    if (poseBtn) {
      poseBtn.textContent = fridge.getPoseMode() === 'wall' ? '視角：螢幕立面' : '視角：桌面平放';
    }
  };
  syncDoorBtnText();
  syncPoseBtnText();

  if (doorBtn) {
    doorBtn.addEventListener(
      'click',
      () => {
        fridge.toggleDoors();
        syncDoorBtnText();
      },
      { signal }
    );
  }
  if (poseBtn) {
    poseBtn.addEventListener(
      'click',
      () => {
        const nextMode = fridge.getPoseMode() === 'tabletop' ? 'wall' : 'tabletop';
        fridge.setPoseMode(nextMode);
        syncPoseBtnText();
      },
      { signal }
    );
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  renderer.domElement.addEventListener(
    'click',
    (event) => {
      if (!markerRoot.visible) {
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(fridge.root.children, true);
      if (hits.length > 0) {
        fridge.toggleDoors();
        syncDoorBtnText();
      }
    },
    { signal }
  );

  let arToolkitContext = null;

  const arToolkitSource = new ArToolkitSource({
    sourceType: 'webcam',
    sourceWidth: window.innerWidth > window.innerHeight ? 640 : 480,
    sourceHeight: window.innerWidth > window.innerHeight ? 480 : 640
  });
  activeArToolkitSource = arToolkitSource;

  const syncResize = () => {
    if (!activeArToolkitSource || currentMode !== 'ar') {
      return;
    }
    try {
      activeArToolkitSource.onResizeElement();
      activeArToolkitSource.copyElementSizeTo(renderer.domElement);
      if (arToolkitContext && arToolkitContext.arController !== null) {
        activeArToolkitSource.copyElementSizeTo(arToolkitContext.arController.canvas);
      }
    } catch {
      // 忽略尚未初始化完成之 resize
    }
  };

  window.addEventListener('resize', syncResize, { signal });

  const initContext = () => {
    if (currentMode !== 'ar' || arToolkitContext) {
      return;
    }
    arToolkitContext = new ArToolkitContext({
      cameraParametersUrl: './assets/camera_para.dat',
      detectionMode: 'mono',
      patternRatio: 0.5
    });

    arToolkitContext.init(() => {
      if (currentMode !== 'ar') {
        return;
      }
      camera.projectionMatrix.copy(arToolkitContext.getProjectionMatrix());
      const videoEl = arToolkitSource.domElement;
      if (arToolkitContext.arController && videoEl) {
        const orientation = videoEl.videoWidth > videoEl.videoHeight ? 'landscape' : 'portrait';
        arToolkitContext.arController.orientation = orientation;
        arToolkitContext.arController.options.orientation = orientation;
      }
      syncResize();
    });

    new ArMarkerControls(arToolkitContext, markerRoot, {
      type: 'pattern',
      patternUrl: './assets/rf01.patt',
      changeMatrixMode: 'modelViewMatrix',
      smooth: true,
      smoothCount: 5,
      smoothTolerance: 0.01,
      smoothThreshold: 2
    });
  };

  arToolkitSource.init(
    () => {
      if (currentMode !== 'ar') {
        return;
      }
      const videoEl = arToolkitSource.domElement;
      if (videoEl) {
        videoEl.setAttribute('playsinline', '');
        videoEl.setAttribute('webkit-playsinline', '');
        videoEl.muted = true;
        if (videoEl.srcObject instanceof MediaStream) {
          trackedStreams.add(videoEl.srcObject);
        }
        const onCanPlay = () => {
          cameraReady = true;
          if (startupTimerId !== null) {
            clearTimeout(startupTimerId);
            startupTimerId = null;
          }
          if (!lastMarkerVisible && currentMode === 'ar') {
            trackingBadge.className = 'ar-tracking-pill tracking-waiting';
            trackingBadge.textContent = '相機已就緒｜請將鏡頭對準 RF-01 圖卡';
          }
          initContext();
        };
        if (videoEl.readyState >= 2) {
          onCanPlay();
        } else {
          videoEl.addEventListener('canplay', onCanPlay, { once: true, signal });
        }
      }
      setTimeout(syncResize, 400);
    },
    (err) => {
      handleCameraFailure(err || new Error('無法初始化攝影機串流'));
    }
  );

  let lastNow = performance.now();
  const startNow = lastNow;

  const animate = (now) => {
    if (currentMode !== 'ar') {
      return;
    }
    animFrameId = requestAnimationFrame(animate);
    const delta = Math.min(0.1, (now - lastNow) / 1000);
    lastNow = now;

    if (arToolkitContext && arToolkitSource && arToolkitSource.ready && arToolkitContext.arController) {
      arToolkitContext.update(arToolkitSource.domElement);

      if (markerRoot.visible !== lastMarkerVisible) {
        lastMarkerVisible = markerRoot.visible;
        if (lastMarkerVisible) {
          trackingBadge.className = 'ar-tracking-pill tracking-found';
          trackingBadge.textContent = '● 已辨識 RF-01 圖卡｜點擊冰箱或按按鈕可開門';
        } else {
          trackingBadge.className = 'ar-tracking-pill tracking-waiting';
          trackingBadge.textContent = '圖卡已移開｜請將鏡頭對準 RF-01 圖卡';
        }
      }
    }

    fridge.update(delta, (now - startNow) / 1000);
    renderer.render(scene, camera);
  };
  animFrameId = requestAnimationFrame(animate);

  startupTimerId = setTimeout(() => {
    if (!cameraReady && currentMode === 'ar') {
      const videoEl = arToolkitSource?.domElement;
      if (videoEl && videoEl.srcObject) {
        cameraReady = true;
        initContext();
        return;
      }
      showFallbackView(
        device,
        '相機啟動逾時（可能尚未授權、桌面無實體攝影機或環境不支援 WebRTC 相機串流）。'
      );
    }
  }, 10000);
}

function initARPage() {
  const rawTag = getTagFromSearch();
  const device = getDeviceById(rawTag);

  if (!device) {
    cleanupARSession();
    setViewMode('invalid');
    const detail = document.getElementById('ar-invalid-detail');
    if (detail) {
      detail.textContent = rawTag
        ? `標籤「${rawTag}」不在電冰箱設備白名單內，已停用 AR 相機啟動。`
        : '網址缺少 ?tag= 設備參數，請先由首頁選擇設備（RF001 或 RF002）。';
    }
    return;
  }

  document.title = `${device.id} Three.js 電冰箱 AR｜RainFlow AR MVP`;

  const lineBanner = document.getElementById('line-browser-banner');
  if (lineBanner) {
    lineBanner.hidden = !isLineInAppBrowser();
  }

  document.getElementById('hud-device-id').textContent = device.id;
  document.getElementById('hud-device-name').textContent = device.name;
  document.getElementById('hud-device-status').textContent = `${device.statusLabel}｜${device.temperature}`;
  document.getElementById('hud-ar-legend').textContent = device.arColorLabel;

  const backToDeviceUrl = `./device.html?tag=${encodeURIComponent(device.id)}`;
  const hudBackBtn = document.getElementById('btn-ar-back-device');
  hudBackBtn.setAttribute('href', backToDeviceUrl);
  hudBackBtn.addEventListener('click', (event) => {
    event.preventDefault();
    cleanupARSession();
    window.location.href = backToDeviceUrl;
  });

  const toggleMarkerBtn = document.getElementById('btn-ar-show-marker');
  const markerPreviewDialog = document.getElementById('ar-marker-dialog');
  const closeMarkerDialogBtn = document.getElementById('btn-close-ar-marker');
  if (toggleMarkerBtn && markerPreviewDialog && closeMarkerDialogBtn) {
    toggleMarkerBtn.addEventListener('click', () => {
      if (typeof markerPreviewDialog.showModal === 'function') {
        markerPreviewDialog.showModal();
      } else {
        markerPreviewDialog.setAttribute('open', '');
      }
    });
    closeMarkerDialogBtn.addEventListener('click', () => {
      if (typeof markerPreviewDialog.close === 'function') {
        markerPreviewDialog.close();
      } else {
        markerPreviewDialog.removeAttribute('open');
      }
    });
  }

  const retryBtn = document.getElementById('btn-fallback-retry');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      startARExperience(device);
    });
  }

  startARExperience(device);
}

window.addEventListener('pagehide', () => {
  cleanupARSession();
});

window.addEventListener('beforeunload', () => {
  cleanupARSession();
});

window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    initARPage();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  initARPage();
});
