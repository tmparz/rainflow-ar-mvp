/**
 * 工單草稿解析、驗證與本機儲存模組（Report Parser & Work Order Repository）
 * 說明：parseReport 與 saveWorkOrder 維持清楚邊界，便於未來替換為 LLM API 與後端資料庫。
 */

import { getDeviceById } from './devices.js';

export const STORAGE_KEY = 'rainflow.ar-mvp.workorders.v1';
export const DEMO_REPORT_TEXT = '電冰箱冷藏室不夠冷，壓縮機有異音且門邊漏水，請安排檢查。';
export const MAX_DESCRIPTION_LENGTH = 500;

export const CATEGORY_OPTIONS = Object.freeze([
  '冷度異常',
  '異音／震動',
  '漏水／結霜異常',
  '門封不密／燈不亮',
  '無法啟動',
  '其他／待確認'
]);

export const PRIORITY_OPTIONS = Object.freeze([
  { value: 'low', label: '低' },
  { value: 'normal', label: '一般' },
  { value: 'high', label: '緊急' }
]);

const CATEGORY_RULES = [
  {
    category: '冷度異常',
    pattern: /不冷|不夠冷|退冰|溫度偏高|溫度降不下|冷度不足|回溫|過熱/
  },
  {
    category: '異音／震動',
    pattern: /異音|噪音|怪聲|吵|雜音|震動|轟轟/
  },
  {
    category: '漏水／結霜異常',
    pattern: /漏水|滴水|滲水|積水|結霜|結冰|除霜/
  },
  {
    category: '門封不密／燈不亮',
    pattern: /門封|膠條|關不緊|門開|燈不亮|照明/
  },
  {
    category: '無法啟動',
    pattern: /不啟動|無法開機|打不開|不能開|跳電|斷電|無法運轉|沒過電|沒反應/
  }
];

const PRIORITY_LABEL_MAP = Object.freeze({
  low: '低',
  normal: '一般',
  high: '緊急'
});

export function getPriorityLabel(value) {
  return Object.hasOwn(PRIORITY_LABEL_MAP, value) ? PRIORITY_LABEL_MAP[value] : '一般';
}

export function parseReport(text, deviceId) {
  if (!getDeviceById(deviceId)) {
    return { ok: false, error: '無效的設備 ID，無法產生工單草稿。' };
  }

  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!trimmed) {
    return { ok: false, error: '請輸入異常描述後再產生工單草稿。' };
  }
  if (trimmed.length > MAX_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      error: `異常描述不可超過 ${MAX_DESCRIPTION_LENGTH} 字（目前 ${trimmed.length} 字）。`
    };
  }

  const matched = CATEGORY_RULES
    .filter((rule) => rule.pattern.test(trimmed))
    .map((rule) => rule.category);

  const categories = matched.length > 0 ? matched : ['其他／待確認'];

  return {
    ok: true,
    data: {
      deviceId,
      categories,
      description: trimmed,
      priority: 'normal',
      status: 'draft'
    }
  };
}

export function validateWorkOrderInput(input) {
  const deviceId = typeof input?.deviceId === 'string' ? input.deviceId.trim() : '';
  if (!getDeviceById(deviceId)) {
    return { ok: false, error: '無效的設備 ID，無法儲存工單。' };
  }

  const description = typeof input?.description === 'string' ? input.description.trim() : '';
  if (!description) {
    return { ok: false, error: '請輸入異常描述後再執行操作。' };
  }
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      error: `異常描述不可超過 ${MAX_DESCRIPTION_LENGTH} 字。`
    };
  }

  const rawCategories = Array.isArray(input?.categories) ? input.categories : [];
  const validCategories = [...new Set(rawCategories.filter((c) => CATEGORY_OPTIONS.includes(c)))];
  if (validCategories.length === 0) {
    return { ok: false, error: '請至少勾選一項異常分類。' };
  }

  const priority = typeof input?.priority === 'string' ? input.priority : 'normal';
  if (!Object.hasOwn(PRIORITY_LABEL_MAP, priority)) {
    return { ok: false, error: '無效的處理優先度。' };
  }

  return {
    ok: true,
    data: {
      deviceId,
      categories: validCategories,
      description,
      priority
    }
  };
}

function createWorkOrderId(now = new Date()) {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0');
  const timeSuffix = String(now.getTime()).slice(-3);
  return `WO-${yyyy}${mm}${dd}-${timeSuffix}${randomSuffix}`;
}

function readAllWorkOrders(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ok: true, data: [] };
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { ok: false, data: [], error: '本機工單資料格式異常，無法讀取既有紀錄。' };
    }
    return { ok: true, data: parsed };
  } catch (err) {
    return {
      ok: false,
      data: [],
      error: `無法讀取本機工單（${err?.message || '儲存空間存取受限'}）。`
    };
  }
}

export function saveWorkOrder(draft, storage = window.localStorage) {
  const validated = validateWorkOrderInput(draft);
  if (!validated.ok) {
    return validated;
  }

  const now = new Date();
  const order = {
    id: createWorkOrderId(now),
    deviceId: validated.data.deviceId,
    categories: validated.data.categories,
    description: validated.data.description,
    priority: validated.data.priority,
    status: 'submitted',
    createdAt: now.toISOString()
  };

  const existing = readAllWorkOrders(storage);
  if (!existing.ok) {
    return { ok: false, error: existing.error };
  }

  const nextList = [order, ...existing.data];
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    return { ok: true, data: order };
  } catch (err) {
    return {
      ok: false,
      error: `本機儲存失敗：${err?.message || '瀏覽器儲存空間不足或已停用'}。`
    };
  }
}

export function listWorkOrders(deviceId = null, storage = window.localStorage) {
  const result = readAllWorkOrders(storage);
  if (!result.ok) {
    return result;
  }

  const filtered = deviceId
    ? result.data.filter((item) => item && item.deviceId === deviceId)
    : result.data.slice();

  filtered.sort((a, b) => {
    const tA = Date.parse(a?.createdAt || '') || 0;
    const tB = Date.parse(b?.createdAt || '') || 0;
    return tB - tA;
  });

  return { ok: true, data: filtered };
}

export function clearWorkOrders(storage = window.localStorage) {
  try {
    storage.removeItem(STORAGE_KEY);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: `清除本機工單失敗：${err?.message || '儲存空間存取受限'}。`
    };
  }
}
