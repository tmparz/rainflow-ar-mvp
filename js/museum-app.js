/**
 * 博物館立體文物導覽頁邏輯：
 * - Three.js 360° 互動舞台（OrbitControls + 聚光燈 + 圓形展台）
 * - 3D 部位座標即時投影為畫布發光編號熱點（Hotspots），點擊平滑移動攝影機與開合鼎蓋
 * - 整合 Web SpeechSynthesis 語音導覽、GLB/USDZ 免圖卡空間 AR 喚起與桌面手機掃碼引導
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  buildMuseumUrl,
  createExhibitModel,
  getExhibitById,
  getExhibitFromSearch
} from './museum-models.js';

function el(tag, options = {}) {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.text !== undefined) node.textContent = String(options.text);
  if (options.attrs) {
    for (const [k, v] of Object.entries(options.attrs)) {
      node.setAttribute(k, String(v));
    }
  }
  return node;
}

function createQrSvg(url) {
  if (typeof window.qrcode !== 'function') {
    return el('p', { className: 'hint-muted', text: url });
  }
  const qr = window.qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const svgMarkup = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  const doc = new DOMParser().parseFromString(svgMarkup, 'image/svg+xml');
  const svg = doc.documentElement;
  svg.classList.add('qr-svg');
  return document.importNode(svg, true);
}

function initMuseumPage() {
  const invalidSection = document.getElementById('museum-invalid-section');
  const validContainer = document.getElementById('museum-valid-container');
  if (!invalidSection || !validContainer) {
    return;
  }

  const rawParam = getExhibitFromSearch();
  const targetId = rawParam === null ? 'DING_01' : rawParam;
  const exhibit = getExhibitById(targetId);

  if (!exhibit) {
    invalidSection.hidden = false;
    validContainer.hidden = true;
    document.getElementById('museum-invalid-detail').textContent =
      `展品編號「${rawParam}」不在館藏示範白名單內。`;
    return;
  }

  invalidSection.hidden = true;
  validContainer.hidden = false;
  document.title = `${exhibit.name}｜博物館 AR 導覽`;

  // 標示目前選中的展櫃切換鈕
  const activeSwitch = document.getElementById(`switch-${exhibit.id}`);
  if (activeSwitch) {
    activeSwitch.classList.remove('btn-secondary');
    activeSwitch.classList.add('btn-primary');
  }

  // 填入基本文字資料
  document.getElementById('exhibit-id-badge').textContent = exhibit.id;
  document.getElementById('exhibit-name').textContent = exhibit.name;
  document.getElementById('exhibit-era-meta').textContent = `${exhibit.era}｜${exhibit.dimensions}`;
  document.getElementById('exhibit-era').textContent = exhibit.era;
  document.getElementById('exhibit-dimensions').textContent = exhibit.dimensions;
  document.getElementById('exhibit-material').textContent = exhibit.materialLabel;
  document.getElementById('exhibit-location').textContent = exhibit.galleryLocation;

  // 設定 model-viewer 與 iOS Quick Look 資產路徑
  const modelViewer = document.getElementById('museum-model-viewer');
  modelViewer.setAttribute('src', exhibit.glbPath);
  modelViewer.setAttribute('ios-src', exhibit.usdzPath);

  const iosLink = document.getElementById('ios-quicklook-link');
  iosLink.setAttribute('href', exhibit.usdzPath);

  // 初始化 Three.js 360° 舞台
  const stageWrap = document.getElementById('museum-stage-wrap');
  const canvasHost = document.getElementById('museum-canvas-host');
  const hotspotsLayer = document.getElementById('museum-hotspots-layer');

  const getStageSize = () => ({
    w: Math.max(280, stageWrap.clientWidth || 340),
    h: 360
  });

  const size = getStageSize();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(size.w, size.h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  canvasHost.replaceChildren(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, size.w / size.h, 0.05, 20);
  camera.position.set(...exhibit.defaultCameraPos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 0.28;
  controls.maxDistance = 1.4;
  controls.maxPolarAngle = Math.PI * 0.56;
  controls.target.set(...exhibit.defaultLookAt);
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.1;

  // 博物館展櫃燈光
  scene.add(new THREE.AmbientLight(0xf8fafc, 1.35));
  const keySpot = new THREE.DirectionalLight(0xfff7ed, 2.2);
  keySpot.position.set(1.2, 2.2, 1.6);
  scene.add(keySpot);

  const rimLight = new THREE.DirectionalLight(0xbae6fd, 1.15);
  rimLight.position.set(-1.5, 1.2, -1.3);
  scene.add(rimLight);

  const innerLamp = new THREE.PointLight(0xfef08a, 0.85, 0.6);
  innerLamp.position.set(0, 0.25, 0);
  scene.add(innerLamp);

  // 展櫃圓形底座（僅網頁舞台襯托，不包入 GLB/USDZ）
  const pedestalMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    metalness: 0.3,
    roughness: 0.6
  });
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.25, 0.03, 48),
    pedestalMat
  );
  pedestal.position.y = -0.016;
  scene.add(pedestal);

  const ringLine = new THREE.Mesh(
    new THREE.TorusGeometry(0.225, 0.0025, 8, 48),
    new THREE.MeshBasicMaterial({ color: '#d4af37' })
  );
  ringLine.rotation.x = Math.PI / 2;
  ringLine.position.y = -0.001;
  scene.add(ringLine);

  // 掛載 1:1 比例文物 3D 模型
  const artifact = createExhibitModel(exhibit.id);
  scene.add(artifact.group);

  // 曝露於 window 供自動化檢視狀態
  window.__rainflowMuseumState = {
    exhibitId: exhibit.id,
    artifact,
    camera,
    controls,
    modelViewer
  };

  // 相機平滑過渡動畫狀態
  let camAnim = null;
  const startCameraFly = (toPos, toTarget) => {
    camAnim = {
      fromPos: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPos: new THREE.Vector3(...toPos),
      toTarget: new THREE.Vector3(...toTarget),
      progress: 0
    };
  };

  // 建立發光熱點 DOM 與下方快速切換膠囊按鈕
  const hotspotTitleEl = document.getElementById('hotspot-title');
  const hotspotBadgeEl = document.getElementById('hotspot-badge');
  const hotspotDescEl = document.getElementById('hotspot-description');
  const pillsRow = document.getElementById('hotspot-pills-row');
  const toggleLidBtn = document.getElementById('btn-toggle-lid');
  const autoRotateBtn = document.getElementById('btn-toggle-autorotate');
  const resetViewBtn = document.getElementById('btn-reset-view');
  const voiceBtn = document.getElementById('btn-voice-guide');
  const voiceHint = document.getElementById('voice-guide-hint');

  const pinNodes = new Map();
  const pillNodes = new Map();
  let activeHotspotId = null;

  const syncLidButton = () => {
    if (!artifact.hasLid) {
      toggleLidBtn.hidden = true;
      return;
    }
    toggleLidBtn.hidden = false;
    toggleLidBtn.textContent = artifact.isLidOpen() ? '蓋上鼎蓋' : '揭開鼎蓋（看金文）';
  };
  syncLidButton();

  const stopSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (voiceBtn) {
      voiceBtn.textContent = '語音導覽';
      voiceBtn.classList.remove('btn-listening');
    }
  };

  const selectHotspot = (hotspot) => {
    activeHotspotId = hotspot ? hotspot.id : null;
    stopSpeech();

    for (const [id, pin] of pinNodes.entries()) {
      pin.classList.toggle('is-active', id === activeHotspotId);
    }
    for (const [id, pill] of pillNodes.entries()) {
      pill.classList.toggle('btn-primary', id === activeHotspotId);
      pill.classList.toggle('btn-secondary', id !== activeHotspotId);
    }

    if (!hotspot) {
      hotspotTitleEl.textContent = `${exhibit.name}｜展品總覽`;
      hotspotBadgeEl.textContent = '全覽模式';
      hotspotDescEl.textContent = exhibit.summary;
      if (artifact.hasLid) {
        artifact.setLidOpen(false);
        syncLidButton();
      }
      startCameraFly(exhibit.defaultCameraPos, exhibit.defaultLookAt);
      return;
    }

    hotspotTitleEl.textContent = hotspot.title;
    hotspotBadgeEl.textContent = `部位 ${hotspot.number}`;
    hotspotDescEl.textContent = hotspot.description;

    // 停用自動旋轉以便專注看該部位
    controls.autoRotate = false;
    autoRotateBtn.textContent = '繼續旋轉';

    if (artifact.hasLid) {
      artifact.setLidOpen(Boolean(hotspot.openLid));
      syncLidButton();
    }

    startCameraFly(hotspot.cameraPos, hotspot.lookAt);
  };

  hotspotsLayer.replaceChildren();
  pillsRow.replaceChildren();

  const overviewPill = el('button', {
    className: 'btn btn-primary btn-sm',
    text: '展品總覽',
    attrs: { type: 'button', 'data-hotspot-pill': 'overview' }
  });
  overviewPill.addEventListener('click', () => selectHotspot(null));
  pillsRow.appendChild(overviewPill);

  for (const hs of exhibit.hotspots) {
    const pin = el('button', {
      className: 'hotspot-pin',
      text: hs.number,
      attrs: {
        type: 'button',
        'aria-label': `查看部位 ${hs.number}：${hs.title}`,
        'data-hotspot-id': hs.id
      }
    });
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      selectHotspot(hs);
    });
    hotspotsLayer.appendChild(pin);
    pinNodes.set(hs.id, pin);

    const pill = el('button', {
      className: 'btn btn-secondary btn-sm',
      text: `${hs.number}. ${hs.title}`,
      attrs: { type: 'button', 'data-hotspot-pill': hs.id }
    });
    pill.addEventListener('click', () => selectHotspot(hs));
    pillsRow.appendChild(pill);
    pillNodes.set(hs.id, pill);
  }

  // 預設顯示展品總覽
  hotspotTitleEl.textContent = `${exhibit.name}｜展品總覽`;
  hotspotBadgeEl.textContent = '全覽模式';
  hotspotDescEl.textContent = exhibit.summary;

  // 控制鈕事件
  toggleLidBtn.addEventListener('click', () => {
    if (!artifact.hasLid) return;
    artifact.toggleLid();
    syncLidButton();
    if (artifact.isLidOpen()) {
      const ins = exhibit.hotspots.find((h) => h.id === 'inscription');
      if (ins) selectHotspot(ins);
    }
  });

  autoRotateBtn.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    autoRotateBtn.textContent = controls.autoRotate ? '暫停旋轉' : '繼續旋轉';
  });

  resetViewBtn.addEventListener('click', () => {
    controls.autoRotate = true;
    autoRotateBtn.textContent = '暫停旋轉';
    selectHotspot(null);
  });

  // 語音導覽（Web SpeechSynthesis）
  if (!('speechSynthesis' in window)) {
    voiceBtn.disabled = true;
    voiceHint.textContent = '目前瀏覽器不支援語音朗讀功能，請直接閱讀下方文字導覽。';
  } else {
    voiceHint.textContent = '可點擊「語音導覽」朗讀目前選中的文物或部位解說。';
    voiceBtn.addEventListener('click', () => {
      if (window.speechSynthesis.speaking) {
        stopSpeech();
        return;
      }
      const textToRead = `${hotspotTitleEl.textContent}。${hotspotDescEl.textContent}`;
      const utter = new SpeechSynthesisUtterance(textToRead);
      utter.lang = 'zh-TW';
      utter.rate = 0.96;
      utter.onend = () => stopSpeech();
      utter.onerror = () => stopSpeech();
      voiceBtn.textContent = '停止語音';
      voiceBtn.classList.add('btn-listening');
      window.speechSynthesis.speak(utter);
    });
  }

  // 免圖卡空間 AR 啟動與桌面 QR 引導
  const launchArBtn = document.getElementById('btn-launch-space-ar');
  const spaceArFeedback = document.getElementById('space-ar-feedback');
  const desktopQrBox = document.getElementById('desktop-ar-qr-box');
  const museumQrFrame = document.getElementById('museum-qr-frame');
  const museumShareUrlEl = document.getElementById('museum-share-url');

  const exhibitUrl = buildMuseumUrl(exhibit.id);
  museumQrFrame.replaceChildren(createQrSvg(exhibitUrl));
  museumShareUrlEl.textContent = exhibitUrl;

  launchArBtn.addEventListener('click', async () => {
    if (modelViewer && modelViewer.canActivateAR) {
      spaceArFeedback.hidden = false;
      spaceArFeedback.className = 'feedback-box feedback-info';
      spaceArFeedback.textContent = '正在喚起系統空間 AR（對準真實桌面即可擺放文物）…';
      try {
        await modelViewer.activateAR();
        return;
      } catch (err) {
        spaceArFeedback.className = 'feedback-box feedback-error';
        spaceArFeedback.textContent = `空間 AR 喚起失敗（${err?.message || '請改用支援 ARCore/ARKit 之手機瀏覽器'}）。`;
      }
    }

    // 桌面電腦或不支援空間 AR 時顯示手機掃碼引導
    spaceArFeedback.hidden = false;
    spaceArFeedback.className = 'feedback-box feedback-info';
    spaceArFeedback.textContent =
      '目前裝置（如桌面瀏覽器或未支援 ARCore/ARKit）無法直接開啟地面空間 AR。請用 iPhone Safari 或 Android Chrome 掃描下方 QR Code，即可免圖卡將此文物擺放在真實桌面上！';
    desktopQrBox.hidden = false;
  });

  // 響應式重設尺寸
  const onResize = () => {
    const next = getStageSize();
    camera.aspect = next.w / next.h;
    camera.updateProjectionMatrix();
    renderer.setSize(next.w, next.h);
  };
  window.addEventListener('resize', onResize);

  // 投影 3D 熱點座標至 2D 舞台層
  const projVec = new THREE.Vector3();
  const updateHotspotsProjection = () => {
    const { w, h } = getStageSize();
    for (const hs of exhibit.hotspots) {
      const pin = pinNodes.get(hs.id);
      if (!pin) continue;

      let py = hs.position[1];
      if (hs.id === 'ears' && artifact.isLidOpen()) {
        // 蓋子打開時略微調整座標視覺保持自然
        py = hs.position[1];
      }

      projVec.set(hs.position[0], py, hs.position[2]);
      projVec.project(camera);

      const xPx = (projVec.x * 0.5 + 0.5) * w;
      const yPx = (-projVec.y * 0.5 + 0.5) * h;
      const inFront = projVec.z <= 1;

      pin.style.left = `${xPx.toFixed(1)}px`;
      pin.style.top = `${yPx.toFixed(1)}px`;
      pin.style.opacity = inFront ? '1' : '0';
      pin.style.pointerEvents = inFront ? 'auto' : 'none';
    }
  };

  let lastTime = performance.now();
  let frameId = null;

  // 立即渲染首幀並更新熱點 2D 投影座標，確保首毫秒即可顯示完整熱點與模型
  controls.update();
  camera.updateMatrixWorld(true);
  updateHotspotsProjection();
  renderer.render(scene, camera);

  const animate = (now) => {
    frameId = requestAnimationFrame(animate);
    const delta = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    if (camAnim) {
      camAnim.progress = Math.min(1, camAnim.progress + delta * 2.4);
      const ease = 1 - Math.pow(1 - camAnim.progress, 3);
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, ease);
      controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, ease);
      if (camAnim.progress >= 1) {
        camAnim = null;
      }
    }

    artifact.update(delta);
    controls.update();
    updateHotspotsProjection();
    renderer.render(scene, camera);
  };
  frameId = requestAnimationFrame(animate);

  window.addEventListener('pagehide', () => {
    if (frameId !== null) cancelAnimationFrame(frameId);
    stopSpeech();
    window.removeEventListener('resize', onResize);
    controls.dispose();
    artifact.dispose();
    pedestal.geometry.dispose();
    pedestalMat.dispose();
    ringLine.geometry.dispose();
    ringLine.material.dispose();
    renderer.dispose();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initMuseumPage();
});
