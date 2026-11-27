/**
 * 純 Three.js 立體商用雙門電冰箱 3D 模型建構模組
 * 特點：
 * - 程式化組裝中空箱體、透明層架、內部冷媒／警示物件、金屬把手與頂部狀態指示燈
 * - 右鉸鏈上下雙門支援平滑開關動畫（點擊模型或按下 HUD 按鈕觸發）
 * - 支援 'tabletop'（桌面平放圖卡）與 'wall'（螢幕／門面垂直貼卡）兩種擺放角度
 */

import * as THREE from 'three';

/**
 * 建立純 Three.js 雙門電冰箱模型控制器。
 * @param {object} device 設備資料物件（來自 devices.js）
 */
export function createFridgeModel(device) {
  const root = new THREE.Group();
  root.name = `fridge-${device.id}`;

  const poseGroup = new THREE.Group();
  root.add(poseGroup);

  const isDue = device.status !== 'normal';

  // 追蹤需要釋放的幾何與材質資源
  const geometries = [];
  const materials = [];
  const trackGeo = (geo) => {
    geometries.push(geo);
    return geo;
  };
  const trackMat = (mat) => {
    materials.push(mat);
    return mat;
  };

  // 主要材質定義
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: device.bodyColor || '#e2e8f0',
      metalness: 0.42,
      roughness: 0.34
    })
  );
  const doorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isDue ? '#cbd5e1' : '#f1f5f9',
      metalness: 0.48,
      roughness: 0.28
    })
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.25,
      roughness: 0.65
    })
  );
  const innerWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.55,
      metalness: 0.05
    })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.85,
      roughness: 0.2
    })
  );
  const shelfMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.52,
      roughness: 0.15,
      metalness: 0.1
    })
  );
  const statusMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: device.arColor,
      emissive: device.arColor,
      emissiveIntensity: 0.9,
      roughness: 0.25
    })
  );
  const baseRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: device.arColor,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide
    })
  );

  // 尺吋定義（以 AR 圖卡寬度 = 1.0 為基準）
  const W = 0.72;
  const H = 1.24;
  const D = 0.54;
  const wallT = 0.045;
  const legH = 0.06;
  const baseY = legH;

  // 1. 圖卡錨點參考底座（僅輕微提示標記平面）
  const basePad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.06, 1.06)), baseRingMat);
  basePad.rotation.x = -Math.PI / 2;
  basePad.position.y = 0.004;
  poseGroup.add(basePad);

  // 四角支撐腳墊
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.036, legH, 12));
  const legOffsetX = W / 2 - 0.07;
  const legOffsetZ = D / 2 - 0.07;
  for (const lx of [-legOffsetX, legOffsetX]) {
    for (const lz of [-legOffsetZ, legOffsetZ]) {
      const leg = new THREE.Mesh(legGeo, darkTrimMat);
      leg.position.set(lx, legH / 2, lz);
      poseGroup.add(leg);
    }
  }

  // 2. 中空機體外殼與白色內膽
  const addBox = (parent, w, h, d, x, y, z, mat) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  // 背板（外殼 + 內膽層）
  addBox(poseGroup, W, H, wallT, 0, baseY + H / 2, -D / 2 + wallT / 2, bodyMat);
  addBox(
    poseGroup,
    W - wallT * 2,
    H - wallT * 2,
    0.012,
    0,
    baseY + H / 2,
    -D / 2 + wallT + 0.006,
    innerWallMat
  );

  // 左右側板、頂板、底板
  addBox(poseGroup, wallT, H, D, -W / 2 + wallT / 2, baseY + H / 2, 0, bodyMat);
  addBox(poseGroup, wallT, H, D, W / 2 - wallT / 2, baseY + H / 2, 0, bodyMat);
  addBox(poseGroup, W, wallT, D, 0, baseY + H - wallT / 2, 0, bodyMat);
  addBox(poseGroup, W, wallT, D, 0, baseY + wallT / 2, 0, bodyMat);

  // 中間冷凍／冷藏分隔板
  const dividerY = baseY + H * 0.62;
  addBox(poseGroup, W - wallT * 1.5, wallT, D - 0.02, 0, dividerY, 0, bodyMat);

  // 背面散熱網格飾條
  for (let i = 0; i < 4; i++) {
    addBox(
      poseGroup,
      W * 0.68,
      0.018,
      0.018,
      0,
      baseY + 0.14 + i * 0.055,
      -D / 2 - 0.008,
      darkTrimMat
    );
  }

  // 3. 內部玻璃層架與儲物示意幾何（開門即可清楚看見）
  const innerW = W - wallT * 2.2;
  const innerD = D - wallT * 1.4;
  // 上層冷凍室層架
  addBox(poseGroup, innerW, 0.016, innerD, 0, baseY + H * 0.81, 0.01, shelfMat);
  // 下層冷藏室兩層玻璃層架
  addBox(poseGroup, innerW, 0.016, innerD, 0, baseY + H * 0.43, 0.01, shelfMat);
  addBox(poseGroup, innerW, 0.016, innerD, 0, baseY + H * 0.24, 0.01, shelfMat);

  // 內部儲物箱與冷源／警示零件
  const itemBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35 })
  );
  const itemMintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#34d399', roughness: 0.4 })
  );
  const itemAlertMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#ea580c',
      emissiveIntensity: 0.75,
      roughness: 0.3
    })
  );

  // 下層儲物盒
  addBox(poseGroup, 0.16, 0.11, 0.22, -0.14, baseY + H * 0.24 + 0.065, 0.03, itemBlueMat);
  addBox(poseGroup, 0.14, 0.13, 0.18, 0.12, baseY + H * 0.43 + 0.075, 0.02, itemMintMat);
  // 上層冷凍模組（待保養機型 RF002 顯示異常橘紅警示方塊）
  const topModule = addBox(
    poseGroup,
    0.26,
    0.11,
    0.2,
    0,
    baseY + H * 0.62 + 0.08,
    0.02,
    isDue ? itemAlertMat : itemBlueMat
  );

  // 內部照明點光源
  const interiorLight = new THREE.PointLight(device.interiorGlow || '#38bdf8', 0.9, 1.8);
  interiorLight.position.set(0, baseY + H * 0.5, 0.12);
  poseGroup.add(interiorLight);

  // 4. 頂部數位控溫面板與狀態燈
  const headerPanelY = baseY + H + 0.032;
  addBox(poseGroup, W * 0.88, 0.064, 0.09, 0, headerPanelY, D / 2 - 0.05, darkTrimMat);
  const statusBeacon = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.028, 0.028)),
    statusMat
  );
  statusBeacon.position.set(0, headerPanelY, D / 2 + 0.002);
  poseGroup.add(statusBeacon);

  // 5. 可開關上下雙門（右鉸鏈 Pivot，開門往右側打開）
  const doorThickness = 0.042;
  const upperDoorH = H * 0.36;
  const lowerDoorH = H * 0.59;
  const doorW = W - 0.012;

  const createDoorPivot = (doorHeight, centerY, handleHeight) => {
    const pivot = new THREE.Group();
    pivot.position.set(W / 2 - 0.008, centerY, D / 2 + 0.002);

    // 門封黑邊
    const seal = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorW, doorHeight, 0.014)),
      darkTrimMat
    );
    seal.position.set(-doorW / 2, 0, 0.006);
    pivot.add(seal);

    // 不鏽鋼門面
    const panel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorW - 0.01, doorHeight - 0.01, doorThickness)),
      doorMat
    );
    panel.position.set(-doorW / 2, 0, 0.014 + doorThickness / 2);
    pivot.add(panel);

    // 左側垂直金屬門把
    const handleX = -doorW + 0.065;
    const handleZ = 0.014 + doorThickness + 0.036;
    const bar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.014, 0.014, handleHeight, 12)),
      chromeMat
    );
    bar.position.set(handleX, 0, handleZ);
    pivot.add(bar);

    // 把手上下支撐座
    const mountGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.024, 0.038));
    for (const my of [-handleHeight * 0.38, handleHeight * 0.38]) {
      const mount = new THREE.Mesh(mountGeo, chromeMat);
      mount.position.set(handleX, my, handleZ - 0.018);
      pivot.add(mount);
    }

    poseGroup.add(pivot);
    return pivot;
  };

  const upperDoorPivot = createDoorPivot(upperDoorH, baseY + H * 0.81, upperDoorH * 0.56);
  const lowerDoorPivot = createDoorPivot(lowerDoorH, baseY + H * 0.315, lowerDoorH * 0.54);

  let doorsOpen = false;
  let currentUpperAngle = 0;
  let currentLowerAngle = 0;
  let poseMode = 'tabletop'; // 'tabletop' | 'wall'

  const setDoorsOpen = (open) => {
    doorsOpen = Boolean(open);
    return doorsOpen;
  };

  const toggleDoors = () => setDoorsOpen(!doorsOpen);

  const setPoseMode = (mode) => {
    poseMode = mode === 'wall' ? 'wall' : 'tabletop';
    if (poseMode === 'wall') {
      // 當圖卡垂直顯示於電腦螢幕時，旋轉模型使冰箱立正面向使用者
      poseGroup.rotation.set(Math.PI / 2, 0, 0);
      poseGroup.position.set(0, 0.15, 0.55);
    } else {
      poseGroup.rotation.set(0, 0, 0);
      poseGroup.position.set(0, 0, 0);
    }
    return poseMode;
  };

  const update = (deltaSec = 0.016, elapsedSec = 0) => {
    const step = Math.min(1, Math.max(0.05, deltaSec * 8));
    const targetUpper = doorsOpen ? 1.85 : 0;
    const targetLower = doorsOpen ? 1.65 : 0;

    currentUpperAngle += (targetUpper - currentUpperAngle) * step;
    currentLowerAngle += (targetLower - currentLowerAngle) * step;

    upperDoorPivot.rotation.y = currentUpperAngle;
    lowerDoorPivot.rotation.y = currentLowerAngle;

    // 待保養設備 RF002 狀態燈與內部異常模組呼吸閃爍
    if (isDue) {
      const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsedSec * 4.2));
      statusMat.emissiveIntensity = pulse * 1.4;
      itemAlertMat.emissiveIntensity = pulse * 1.1;
    } else {
      statusMat.emissiveIntensity = 0.9;
    }

    // 內部照明在開門時增強
    interiorLight.intensity = doorsOpen ? 1.8 : 0.45;
  };

  const dispose = () => {
    for (const geo of geometries) {
      geo.dispose();
    }
    for (const mat of materials) {
      mat.dispose();
    }
    topModule.geometry?.dispose?.();
  };

  return {
    root,
    poseGroup,
    upperDoorPivot,
    lowerDoorPivot,
    isDoorsOpen: () => doorsOpen,
    getPoseMode: () => poseMode,
    setDoorsOpen,
    toggleDoors,
    setPoseMode,
    update,
    dispose
  };
}

