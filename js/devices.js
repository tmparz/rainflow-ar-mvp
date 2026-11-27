/**
 * 設備白名單資料與 URL 工具模組（Device Registry - 商用電冰箱示範版）
 * 說明：本版使用靜態示範資料，未來可替換為後端 API 查詢。
 */

export const DEVICES = Object.freeze({
  RF001: Object.freeze({
    id: 'RF001',
    name: '一樓商用雙門冷藏櫃',
    location: '一樓門市生鮮區',
    status: 'normal',
    statusLabel: '正常',
    temperature: '冷藏 3°C ／ 冷凍 -18°C',
    lastMaintainedAt: '2026-10-15',
    arColor: '#16a34a',
    interiorGlow: '#38bdf8',
    bodyColor: '#e2e8f0',
    arColorLabel: '3D 雙門電冰箱（綠燈／冰藍冷光）',
    reminder: '庫溫穩定，門封條與壓縮機運轉正常'
  }),
  RF002: Object.freeze({
    id: 'RF002',
    name: '二樓廚房雙門冷凍櫃',
    location: '二樓備料廚房區',
    status: 'maintenance_due',
    statusLabel: '待保養（溫度偏高）',
    temperature: '冷藏 9°C ／ 冷凍 -10°C',
    lastMaintainedAt: '2026-08-01',
    arColor: '#ea580c',
    interiorGlow: '#fb923c',
    bodyColor: '#cbd5e1',
    arColorLabel: '3D 雙門電冰箱（橘燈警示／待除霜保養）',
    reminder: '冷凍室溫度偏高且門封微滲水，請安排除霜與壓縮機檢查'
  })
});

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

export function listDevices() {
  return [DEVICES.RF001, DEVICES.RF002];
}

export function getTagFromSearch(search = window.location.search) {
  const params = new URLSearchParams(search);
  return params.get('tag');
}

export function buildDeviceUrl(deviceId, baseHref = window.location.href) {
  return new URL(`./device.html?tag=${encodeURIComponent(deviceId)}`, baseHref).href;
}

export function buildArUrl(deviceId, baseHref = window.location.href) {
  return new URL(`./ar.html?tag=${encodeURIComponent(deviceId)}`, baseHref).href;
}

export function buildHomeUrl(baseHref = window.location.href) {
  return new URL('./index.html', baseHref).href;
}
