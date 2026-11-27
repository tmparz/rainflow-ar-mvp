/**
 * 設備白名單資料與 URL 工具模組（Device Registry）
 * 說明：本版使用靜態示範資料，未來可替換為後端 API 查詢。
 */

export const DEVICES = Object.freeze({
  AC001: Object.freeze({
    id: 'AC001',
    name: '一樓冷氣機',
    location: '一樓展示區',
    status: 'normal',
    statusLabel: '正常',
    lastMaintainedAt: '2026-10-01',
    arColor: '#16a34a',
    arColorLabel: '綠色 3D 方塊',
    reminder: '設備狀態正常'
  }),
  AC002: Object.freeze({
    id: 'AC002',
    name: '二樓冷氣機',
    location: '二樓辦公區',
    status: 'maintenance_due',
    statusLabel: '待保養',
    lastMaintainedAt: '2026-08-01',
    arColor: '#ea580c',
    arColorLabel: '橘色 3D 方塊',
    reminder: '請安排例行保養'
  })
});

/**
 * 依設備標籤 ID 查詢白名單設備。
 * 若 tag 缺失、非字串或不在白名單內，一律回傳 null，絕不回傳預設設備。
 * @param {string | null | undefined} tag
 * @returns {object | null}
 */
export function getDeviceById(tag) {
  if (typeof tag !== 'string') {
    return null;
  }
  const normalized = tag.trim();
  if (!normalized || !Object.hasOwn(DEVICES, normalized)) {
    return null;
  }
  return DEVICES[normalized];
}

/**
 * 取得所有示範設備清單。
 * @returns {Array<object>}
 */
export function listDevices() {
  return [DEVICES.AC001, DEVICES.AC002];
}

/**
 * 從 URL 查詢字串擷取 tag 參數。
 * @param {string} [search]
 * @returns {string | null}
 */
export function getTagFromSearch(search = window.location.search) {
  const params = new URLSearchParams(search);
  return params.get('tag');
}

/**
 * 產生相容子路徑部署之設備資訊頁完整 URL。
 * @param {string} deviceId
 * @param {string} [baseHref]
 * @returns {string}
 */
export function buildDeviceUrl(deviceId, baseHref = window.location.href) {
  return new URL(`./device.html?tag=${encodeURIComponent(deviceId)}`, baseHref).href;
}

/**
 * 產生相容子路徑部署之 AR 頁面完整 URL。
 * @param {string} deviceId
 * @param {string} [baseHref]
 * @returns {string}
 */
export function buildArUrl(deviceId, baseHref = window.location.href) {
  return new URL(`./ar.html?tag=${encodeURIComponent(deviceId)}`, baseHref).href;
}

/**
 * 產生首頁完整 URL。
 * @param {string} [baseHref]
 * @returns {string}
 */
export function buildHomeUrl(baseHref = window.location.href) {
  return new URL('./index.html', baseHref).href;
}

