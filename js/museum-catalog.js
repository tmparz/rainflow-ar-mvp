/**
 * 博物館立體文物靜態資料與查詢模組（零 Three.js 依賴，供首頁與導覽頁共用）
 */

export const EXHIBITS = Object.freeze({
  DING_01: Object.freeze({
    id: 'DING_01',
    name: '商周獸面紋青銅三足鼎',
    era: '商代晚期至西周早期（示範展品）',
    dimensions: '高 38 公分 × 口徑 29 公分（1:1 空間比例）',
    materialLabel: '青銅鑄造・銅綠古鏽與鎏金銘文',
    galleryLocation: '一樓華夏青銅禮器廳・第 03 展櫃',
    summary:
      '古代王室祭祀與宴饗重器，採三足分立穩固結構與雙立耳便於抬舉。腹壁鑄有對稱扉稜與饕餮紋飾帶，揭開拱形鼎蓋即可窺見鼎腹內底鑄刻金文。',
    glbPath: './assets/bronze-ding.glb',
    usdzPath: './assets/bronze-ding.usdz',
    defaultCameraPos: [0.58, 0.44, 0.76],
    defaultLookAt: [0, 0.19, 0],
    hotspots: Object.freeze([
      Object.freeze({
        id: 'ears',
        number: '1',
        title: '對稱雙立耳與圓拱鼎蓋',
        description:
          '口沿兩側豎立厚實對稱雙耳，古人祭祀搬運時可穿入木槓抬舉；頂部圓拱形鼎蓋設有三個環狀蓋鈕，既可提握，翻轉放置時亦可充當托足。',
        position: [-0.145, 0.31, 0],
        cameraPos: [-0.52, 0.48, 0.48],
        lookAt: [0, 0.25, 0],
        openLid: false
      }),
      Object.freeze({
        id: 'body',
        number: '2',
        title: '深腹扉稜與獸面紋飾帶',
        description:
          '鼎腹周身以高浮雕凸起「扉稜」區分裝飾分區，象徵威嚴莊重的禮器法度；深腹造型可容納祭祀牲禮，外壁受千年埋藏呈現自然氧化銅綠與古銅光澤。',
        position: [0.15, 0.20, 0.08],
        cameraPos: [0.44, 0.24, 0.40],
        lookAt: [0, 0.20, 0],
        openLid: false
      }),
      Object.freeze({
        id: 'inscription',
        number: '3',
        title: '腹內底鑄刻金文（點擊自動揭蓋）',
        description:
          '在玻璃展櫃外無法從上方俯瞰鼎腹內部！本系統自動為您升起青銅鼎蓋：鼎腹內底鑄有「子孫永寶用」金文銘記，記錄受封賞賜與宗族傳承之史實。',
        position: [0, 0.17, 0.02],
        cameraPos: [0.22, 0.56, 0.36],
        lookAt: [0, 0.15, 0],
        openLid: true
      }),
      Object.freeze({
        id: 'legs',
        number: '4',
        title: '柱狀三足承重結構',
        description:
          '三足呈 120 度等角分佈，即使置於不平整地面亦能保持絕對穩定；中空與實足交界處加厚鑄造以承受熱膨脹與鼎身重量。',
        position: [0.09, 0.06, 0.075],
        cameraPos: [0.36, 0.14, 0.42],
        lookAt: [0, 0.08, 0],
        openLid: false
      })
    ])
  }),
  VASE_02: Object.freeze({
    id: 'VASE_02',
    name: '宋代粉青釉雙貫耳瓶',
    era: '南宋官窯系風格（示範展品）',
    dimensions: '高 30 公分 × 腹徑 16 公分（1:1 空間比例）',
    materialLabel: '瓷胎厚釉・粉青釉色與紫口鐵足',
    galleryLocation: '二樓宋元瓷韻特展室・第 07 展櫃',
    summary:
      '承襲古代投壺與青銅禮器造型之南宋名瓷，通體施以失透潤澤的粉青厚釉。頸部兩側附管狀雙貫耳，胎骨含鐵量高，於口沿與圈足呈現經典「紫口鐵足」特徵。',
    glbPath: './assets/celadon-vase.glb',
    usdzPath: './assets/celadon-vase.usdz',
    defaultCameraPos: [0.44, 0.32, 0.58],
    defaultLookAt: [0, 0.15, 0],
    hotspots: Object.freeze([
      Object.freeze({
        id: 'rim',
        number: '1',
        title: '微撇口沿（紫口特徵）',
        description:
          '口沿釉層因燒製時向下流淌而較薄，隱約透出深褐色胎體色澤，形成宋代官窯鑑賞關鍵之一的「紫口」韻味。',
        position: [0.048, 0.292, 0],
        cameraPos: [0.22, 0.37, 0.28],
        lookAt: [0, 0.27, 0],
        openLid: false
      }),
      Object.freeze({
        id: 'ears',
        number: '2',
        title: '頸部對稱雙貫耳與粉青厚釉',
        description:
          '長頸兩側附垂直管狀雙耳，保留先秦青銅壺穿繩提攜之形式美感；瓶腹圓潤飽滿，表面猶如凝脂美玉般的淡雅粉青光澤。',
        position: [-0.072, 0.225, 0],
        cameraPos: [-0.28, 0.24, 0.34],
        lookAt: [0, 0.19, 0],
        openLid: false
      }),
      Object.freeze({
        id: 'foot',
        number: '3',
        title: '無釉露胎圈足（鐵足特徵）',
        description:
          '圈足底端刮釉露胎墊燒，高溫還原氣氛下含鐵胎土呈現沉穩深鐵灰色，與粉青釉面形成極致對比，俗稱「鐵足」。',
        position: [0.048, 0.014, 0.025],
        cameraPos: [0.26, 0.10, 0.32],
        lookAt: [0, 0.04, 0],
        openLid: false
      })
    ])
  })
});

export function listExhibits() {
  return [EXHIBITS.DING_01, EXHIBITS.VASE_02];
}

export function getExhibitById(id) {
  if (typeof id !== 'string') {
    return null;
  }
  const normalized = id.trim();
  if (!normalized || !Object.hasOwn(EXHIBITS, normalized)) {
    return null;
  }
  return EXHIBITS[normalized];
}

export function getExhibitFromSearch(search = window.location.search) {
  const params = new URLSearchParams(search);
  return params.get('exhibit');
}

export function buildMuseumUrl(exhibitId, baseHref = window.location.href) {
  return new URL(`./museum.html?exhibit=${encodeURIComponent(exhibitId)}`, baseHref).href;
}

