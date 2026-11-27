/**
 * 博物館立體文物註冊表與純 Three.js 1:1 比例模型建構模組
 * 說明：
 * - 採用真實公尺（m）為單位：DING_01 高 0.38m、VASE_02 高 0.30m，便於免圖卡空間 AR 以 1:1 比例擺放桌上。
 * - 幾何體與材質皆嚴格採用標準 BufferGeometry 與 MeshStandardMaterial，確保 GLTFExporter 與 USDZExporter 相容匯出。
 */

import * as THREE from 'three';
import {
  EXHIBITS,
  buildMuseumUrl,
  getExhibitById,
  getExhibitFromSearch,
  listExhibits
} from './museum-catalog.js';

export {
  EXHIBITS,
  buildMuseumUrl,
  getExhibitById,
  getExhibitFromSearch,
  listExhibits
};

/**
 * 建構商周青銅三足鼎（1:1 比例，高 0.38m）
 */
function buildBronzeDing(trackGeo, trackMat) {
  const group = new THREE.Group();
  group.name = 'BronzeDing_DING01';

  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4c6659',
      metalness: 0.72,
      roughness: 0.38
    })
  );
  const darkPatinaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2c3d35',
      metalness: 0.65,
      roughness: 0.5
    })
  );
  const goldInscriptionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d4af37',
      metalness: 0.88,
      roughness: 0.24
    })
  );

  // 1. 柱狀三足（120度對稱，底部 y=0 貼齊地面）
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3 + Math.PI / 6;
    const radius = 0.095;
    const legGroup = new THREE.Group();
    legGroup.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);

    // 柱足主體
    const leg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.017, 0.135, 18)),
      bronzeMat
    );
    leg.position.y = 0.0675;
    legGroup.add(leg);

    // 足底墊環
    const pad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.020, 0.021, 0.012, 18)),
      darkPatinaMat
    );
    pad.position.y = 0.006;
    legGroup.add(pad);

    // 足頂獸首加厚環
    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.028, 0.023, 0.026, 18)),
      darkPatinaMat
    );
    collar.position.y = 0.125;
    legGroup.add(collar);

    group.add(legGroup);
  }

  // 2. 雙層中空深腹鼎身（LatheGeometry 繞 Y 軸旋轉）
  const bodyPoints = [
    new THREE.Vector2(0.0, 0.112),
    new THREE.Vector2(0.095, 0.116),
    new THREE.Vector2(0.136, 0.150),
    new THREE.Vector2(0.146, 0.205),
    new THREE.Vector2(0.141, 0.258),
    new THREE.Vector2(0.149, 0.278),
    new THREE.Vector2(0.134, 0.281),
    new THREE.Vector2(0.124, 0.254),
    new THREE.Vector2(0.126, 0.195),
    new THREE.Vector2(0.112, 0.146),
    new THREE.Vector2(0.0, 0.126)
  ];
  const bodyMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(bodyPoints, 48)), bronzeMat);
  group.add(bodyMesh);

  // 3. 鼎腹外壁弦紋飾帶與 6 道立體扉稜
  for (const bandY of [0.175, 0.238]) {
    const band = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.144, 0.005, 10, 48)),
      darkPatinaMat
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = bandY;
    group.add(band);
  }

  const flangeGeo = trackGeo(new THREE.BoxGeometry(0.009, 0.088, 0.018));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const flange = new THREE.Mesh(flangeGeo, darkPatinaMat);
    flange.position.set(Math.cos(a) * 0.147, 0.208, Math.sin(a) * 0.147);
    flange.rotation.y = -a + Math.PI / 2;
    group.add(flange);
  }

  // 4. 腹內底金文銘牌（揭開鼎蓋即可清楚看見）
  const plaque = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.006, 24)),
    darkPatinaMat
  );
  plaque.position.y = 0.128;
  group.add(plaque);

  // 用精簡立體金條拼出古文字象形紋飾塊（完全無須貼圖即可呈現清晰金文質感）
  const glyphPositions = [
    [-0.022, 0.015, 0.010, 0.022],
    [0.0, 0.015, 0.018, 0.008],
    [0.022, 0.012, 0.010, 0.024],
    [-0.018, -0.014, 0.018, 0.009],
    [0.005, -0.012, 0.010, 0.020],
    [0.024, -0.015, 0.014, 0.010]
  ];
  for (const [gx, gz, gw, gd] of glyphPositions) {
    const stroke = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(gw, 0.005, gd)),
      goldInscriptionMat
    );
    stroke.position.set(gx, 0.133, gz);
    group.add(stroke);
  }

  // 5. 口沿對稱雙立耳
  const earGeo = trackGeo(new THREE.TorusGeometry(0.036, 0.0095, 12, 24, Math.PI));
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, bronzeMat);
    ear.position.set(side * 0.138, 0.278, 0);
    ear.rotation.y = Math.PI / 2;
    group.add(ear);

    const earBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.024, 0.026, 0.032)),
      darkPatinaMat
    );
    earBase.position.set(side * 0.138, 0.268, 0);
    group.add(earBase);
  }

  // 6. 可開合圓拱鼎蓋群組（獨立 lidGroup 支援平滑揭蓋）
  const lidGroup = new THREE.Group();
  lidGroup.name = 'BronzeDingLid';
  const lidPoints = [
    new THREE.Vector2(0.145, 0.281),
    new THREE.Vector2(0.145, 0.292),
    new THREE.Vector2(0.125, 0.326),
    new THREE.Vector2(0.075, 0.352),
    new THREE.Vector2(0.0, 0.358)
  ];
  const lidMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(lidPoints, 48)), bronzeMat);
  lidGroup.add(lidMesh);

  // 蓋頂三環鈕
  const knobGeo = trackGeo(new THREE.TorusGeometry(0.016, 0.0045, 10, 20));
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const knob = new THREE.Mesh(knobGeo, darkPatinaMat);
    knob.position.set(Math.cos(a) * 0.068, 0.354, Math.sin(a) * 0.068);
    knob.rotation.y = -a;
    lidGroup.add(knob);
  }

  // 蓋頂中心寶頂
  const finial = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.022, 0.022, 20)),
    darkPatinaMat
  );
  finial.position.y = 0.366;
  lidGroup.add(finial);

  group.add(lidGroup);

  return { group, lidGroup };
}

/**
 * 建構宋代粉青釉雙貫耳瓶（1:1 比例，高 0.30m）
 */
function buildCeladonVase(trackGeo, trackMat) {
  const group = new THREE.Group();
  group.name = 'CeladonVase_VASE02';

  const celadonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#88b8a8',
      metalness: 0.08,
      roughness: 0.14
    })
  );
  const ironFootMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4a3c35',
      metalness: 0.12,
      roughness: 0.84
    })
  );

  // 瓶身輪廓（y: 0.012 .. 0.30）
  const vasePoints = [
    new THREE.Vector2(0.0, 0.020),
    new THREE.Vector2(0.044, 0.016),
    new THREE.Vector2(0.056, 0.042),
    new THREE.Vector2(0.082, 0.115),
    new THREE.Vector2(0.076, 0.165),
    new THREE.Vector2(0.046, 0.215),
    new THREE.Vector2(0.041, 0.275),
    new THREE.Vector2(0.050, 0.298),
    new THREE.Vector2(0.044, 0.300),
    new THREE.Vector2(0.035, 0.275),
    new THREE.Vector2(0.032, 0.180),
    new THREE.Vector2(0.0, 0.165)
  ];
  const body = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(vasePoints, 48)), celadonMat);
  group.add(body);

  // 紫口微露胎細環
  const purpleRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.047, 0.0028, 10, 40)),
    ironFootMat
  );
  purpleRim.rotation.x = Math.PI / 2;
  purpleRim.position.y = 0.299;
  group.add(purpleRim);

  // 鐵足圈足底環（y: 0 .. 0.018）
  const footRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.047, 0.018, 40)),
    ironFootMat
  );
  footRing.position.y = 0.009;
  group.add(footRing);

  // 頸部對稱管狀雙貫耳
  const tubeGeo = trackGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.052, 20));
  const holeGeo = trackGeo(new THREE.CylinderGeometry(0.0055, 0.0055, 0.054, 16));
  const bridgeGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.014, 0.014));
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(tubeGeo, celadonMat);
    ear.position.set(side * 0.064, 0.232, 0);
    group.add(ear);

    const innerHole = new THREE.Mesh(holeGeo, ironFootMat);
    innerHole.position.set(side * 0.064, 0.232, 0);
    group.add(innerHole);

    for (const by of [0.214, 0.250]) {
      const bridge = new THREE.Mesh(bridgeGeo, celadonMat);
      bridge.position.set(side * 0.052, by, 0);
      group.add(bridge);
    }
  }

  return { group, lidGroup: null };
}

/**
 * 建立純淨之博物館文物 3D 物件（供網頁檢視器與 GLB/USDZ 匯出共用）。
 */
export function createExhibitModel(exhibitId) {
  const exhibit = getExhibitById(exhibitId);
  if (!exhibit) {
    throw new Error(`未知展品編號：${exhibitId}`);
  }

  const geometries = [];
  const materials = [];
  const trackGeo = (g) => {
    geometries.push(g);
    return g;
  };
  const trackMat = (m) => {
    materials.push(m);
    return m;
  };

  const built =
    exhibit.id === 'DING_01'
      ? buildBronzeDing(trackGeo, trackMat)
      : buildCeladonVase(trackGeo, trackMat);

  let lidOpen = false;
  let lidProgress = 0;

  const setLidOpen = (open) => {
    lidOpen = Boolean(open);
    return lidOpen;
  };

  const toggleLid = () => setLidOpen(!lidOpen);

  const update = (deltaSec = 0.016) => {
    if (!built.lidGroup) {
      return;
    }
    const target = lidOpen ? 1 : 0;
    const step = Math.min(1, Math.max(0.06, deltaSec * 6.5));
    lidProgress += (target - lidProgress) * step;

    // 鼎蓋平滑垂直升起 0.14m 並微傾以露出腹內底金文
    built.lidGroup.position.y = lidProgress * 0.14;
    built.lidGroup.position.x = lidProgress * 0.025;
    built.lidGroup.rotation.z = -lidProgress * 0.24;
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
  };

  return {
    exhibit,
    group: built.group,
    lidGroup: built.lidGroup,
    hasLid: Boolean(built.lidGroup),
    isLidOpen: () => lidOpen,
    setLidOpen,
    toggleLid,
    update,
    dispose
  };
}
