/**
 * 首頁（NFC 模擬 / QR Code / RF-01 圖卡預覽）與設備頁（電冰箱資訊 / 工單草稿確認 / 工單列表 / 語音輸入）邏輯
 */

import {
  buildDeviceUrl,
  buildHomeUrl,
  getDeviceById,
  getTagFromSearch,
  listDevices
} from './devices.js';
import { buildMuseumUrl, listExhibits } from './museum-catalog.js';
import {
  CATEGORY_OPTIONS,
  DEMO_REPORT_TEXT,
  MAX_DESCRIPTION_LENGTH,
  PRIORITY_OPTIONS,
  clearWorkOrders,
  getPriorityLabel,
  listWorkOrders,
  parseReport,
  saveWorkOrder
} from './work-orders.js';

function el(tag, options = {}) {
  const node = document.createElement(tag);
  if (options.className) {
    node.className = options.className;
  }
  if (options.text !== undefined) {
    node.textContent = String(options.text);
  }
  if (options.attrs) {
    for (const [key, value] of Object.entries(options.attrs)) {
      node.setAttribute(key, String(value));
    }
  }
  return node;
}

function formatDateTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString || '未知時間';
  }
  return date.toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

function createStatusBadge(device) {
  const isNormal = device.status === 'normal';
  return el('span', {
    className: `status-badge ${isNormal ? 'status-normal' : 'status-warning'}`,
    text: `${isNormal ? '●' : '▲'} ${device.statusLabel}`
  });
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 改用下方備援複製
    }
  }
  try {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(temp);
    return ok;
  } catch {
    return false;
  }
}

function createQrSvgElement(targetUrl) {
  if (typeof window.qrcode !== 'function') {
    return el('p', {
      className: 'hint-error',
      text: 'QR Code 產生元件尚未載入，請直接使用下方網址開啟。'
    });
  }
  const qr = window.qrcode(0, 'M');
  qr.addData(targetUrl);
  qr.make();

  const svgMarkup = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
  const svg = doc.documentElement;
  svg.classList.add('qr-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `設備連結 QR Code：${targetUrl}`);
  return document.importNode(svg, true);
}

function initIndexPage() {
  const grid = document.getElementById('device-grid');
  if (!grid) {
    return;
  }

  const devices = listDevices();
  grid.replaceChildren();

  for (const device of devices) {
    const deviceUrl = buildDeviceUrl(device.id);
    const card = el('article', {
      className: 'card device-card',
      attrs: { 'data-device-id': device.id }
    });

    const header = el('div', { className: 'card-header' });
    const titleGroup = el('div');
    titleGroup.appendChild(el('span', { className: 'device-id-chip', text: device.id }));
    titleGroup.appendChild(el('h2', { className: 'card-title', text: device.name }));
    header.appendChild(titleGroup);
    header.appendChild(createStatusBadge(device));
    card.appendChild(header);

    const meta = el('dl', { className: 'meta-list' });
    const addMetaRow = (label, value) => {
      const row = el('div', { className: 'meta-row' });
      row.appendChild(el('dt', { text: label }));
      row.appendChild(el('dd', { text: value }));
      meta.appendChild(row);
    };
    addMetaRow('所在位置', device.location);
    addMetaRow('庫溫狀態', `${device.temperature}（Demo）`);
    addMetaRow('上次保養', `${device.lastMaintainedAt}（Demo）`);
    addMetaRow('示範提醒', device.reminder);
    addMetaRow('AR 模型', device.arColorLabel);
    card.appendChild(meta);

    const nfcBtn = el('a', {
      className: 'btn btn-primary btn-block',
      text: `模擬 NFC 感應（進入 ${device.id}）`,
      attrs: {
        href: `./device.html?tag=${encodeURIComponent(device.id)}`,
        'data-testid': `simulate-nfc-${device.id}`
      }
    });
    card.appendChild(nfcBtn);

    const qrBox = el('div', { className: 'qr-panel' });
    qrBox.appendChild(el('div', { className: 'qr-label', text: '手機掃描開啟設備頁（真實 QR Code）' }));
    const qrFrame = el('div', { className: 'qr-frame' });
    qrFrame.appendChild(createQrSvgElement(deviceUrl));
    qrBox.appendChild(qrFrame);

    const urlRow = el('div', { className: 'url-row' });
    const urlText = el('code', {
      className: 'url-text',
      text: deviceUrl,
      attrs: { 'data-testid': `device-url-${device.id}` }
    });
    const copyBtn = el('button', {
      className: 'btn btn-secondary btn-sm',
      text: '複製網址',
      attrs: { type: 'button' }
    });
    copyBtn.addEventListener('click', async () => {
      const copied = await copyText(deviceUrl);
      copyBtn.textContent = copied ? '已複製' : '請手動複製';
      setTimeout(() => {
        copyBtn.textContent = '複製網址';
      }, 1800);
    });
    urlRow.appendChild(urlText);
    urlRow.appendChild(copyBtn);
    qrBox.appendChild(urlRow);

    card.appendChild(qrBox);
    grid.appendChild(card);
  }

  // 渲染首頁博物館文物展櫃卡片
  const museumGrid = document.getElementById('museum-grid');
  if (museumGrid) {
    museumGrid.replaceChildren();
    for (const exhibit of listExhibits()) {
      const exhibitUrl = buildMuseumUrl(exhibit.id);
      const card = el('article', {
        className: 'card device-card',
        attrs: { 'data-exhibit-id': exhibit.id }
      });

      const header = el('div', { className: 'card-header' });
      const titleGroup = el('div');
      titleGroup.appendChild(el('span', { className: 'device-id-chip', text: exhibit.id }));
      titleGroup.appendChild(el('h3', { className: 'card-title', text: exhibit.name }));
      header.appendChild(titleGroup);
      header.appendChild(el('span', { className: 'status-badge status-normal', text: '● 免圖卡空間 AR' }));
      card.appendChild(header);

      const meta = el('dl', { className: 'meta-list' });
      const addRow = (label, value) => {
        const row = el('div', { className: 'meta-row' });
        row.appendChild(el('dt', { text: label }));
        row.appendChild(el('dd', { text: value }));
        meta.appendChild(row);
      };
      addRow('展櫃位置', exhibit.galleryLocation);
      addRow('文物尺寸', exhibit.dimensions);
      addRow('材質工藝', exhibit.materialLabel);
      card.appendChild(meta);

      card.appendChild(
        el('a', {
          className: 'btn btn-primary btn-block',
          text: `模擬 NFC 銘牌（進入 ${exhibit.id}）`,
          attrs: {
            href: `./museum.html?exhibit=${encodeURIComponent(exhibit.id)}`,
            'data-testid': `simulate-nfc-${exhibit.id}`
          }
        })
      );

      const qrBox = el('div', { className: 'qr-panel' });
      qrBox.appendChild(el('div', { className: 'qr-label', text: '手機掃描進入文物 3D 熱點與桌面 AR' }));
      const qrFrame = el('div', { className: 'qr-frame' });
      qrFrame.appendChild(createQrSvgElement(exhibitUrl));
      qrBox.appendChild(qrFrame);

      const urlRow = el('div', { className: 'url-row' });
      urlRow.appendChild(
        el('code', {
          className: 'url-text',
          text: exhibitUrl,
          attrs: { 'data-testid': `exhibit-url-${exhibit.id}` }
        })
      );
      const copyBtn = el('button', {
        className: 'btn btn-secondary btn-sm',
        text: '複製網址',
        attrs: { type: 'button' }
      });
      copyBtn.addEventListener('click', async () => {
        const copied = await copyText(exhibitUrl);
        copyBtn.textContent = copied ? '已複製' : '請手動複製';
        setTimeout(() => {
          copyBtn.textContent = '複製網址';
        }, 1800);
      });
      urlRow.appendChild(copyBtn);
      qrBox.appendChild(urlRow);

      card.appendChild(qrBox);
      museumGrid.appendChild(card);
    }
  }

  const openModalBtn = document.getElementById('open-marker-modal');
  const closeModalBtn = document.getElementById('close-marker-modal');
  const markerModal = document.getElementById('marker-modal');
  if (openModalBtn && closeModalBtn && markerModal) {
    openModalBtn.addEventListener('click', () => {
      if (typeof markerModal.showModal === 'function') {
        markerModal.showModal();
      } else {
        markerModal.setAttribute('open', '');
      }
    });
    closeModalBtn.addEventListener('click', () => {
      if (typeof markerModal.close === 'function') {
        markerModal.close();
      } else {
        markerModal.removeAttribute('open');
      }
    });
    markerModal.addEventListener('click', (event) => {
      if (event.target === markerModal && typeof markerModal.close === 'function') {
        markerModal.close();
      }
    });
  }
}

function initDevicePage() {
  const invalidSection = document.getElementById('invalid-device-section');
  const validContainer = document.getElementById('valid-device-container');
  if (!invalidSection || !validContainer) {
    return;
  }

  const rawTag = getTagFromSearch();
  const device = getDeviceById(rawTag);

  if (!device) {
    invalidSection.hidden = false;
    validContainer.hidden = true;
    const reasonEl = document.getElementById('invalid-tag-detail');
    if (reasonEl) {
      reasonEl.textContent = rawTag
        ? `接收到的標籤「${rawTag}」不在系統設備白名單內。`
        : '網址缺少 ?tag= 設備參數，系統不會自動載入其他設備。';
    }
    return;
  }

  invalidSection.hidden = true;
  validContainer.hidden = false;

  document.title = `${device.id} ${device.name}｜RainFlow AR MVP`;

  document.getElementById('device-id-badge').textContent = device.id;
  document.getElementById('device-name').textContent = device.name;
  document.getElementById('device-location').textContent = device.location;
  document.getElementById('device-temperature').textContent = `${device.temperature}（Demo 示範數值）`;
  document.getElementById('device-last-maintained').textContent = `${device.lastMaintainedAt}（Demo 示範日期）`;
  document.getElementById('device-reminder').textContent = device.reminder;
  document.getElementById('device-ar-preview').textContent = device.arColorLabel;

  const statusHost = document.getElementById('device-status-host');
  statusHost.replaceChildren(createStatusBadge(device));

  const arLink = document.getElementById('btn-start-ar');
  arLink.setAttribute('href', `./ar.html?tag=${encodeURIComponent(device.id)}`);

  const homeLink = document.getElementById('btn-back-home');
  homeLink.setAttribute('href', buildHomeUrl());

  document.getElementById('btn-scroll-report').addEventListener('click', () => {
    const section = document.getElementById('report-section');
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('report-description')?.focus();
  });

  document.getElementById('btn-scroll-orders').addEventListener('click', () => {
    document.getElementById('orders-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  const shareBtn = document.getElementById('btn-share-device');
  const shareHint = document.getElementById('share-status-hint');
  if (shareBtn) {
    const deviceUrl = buildDeviceUrl(device.id);
    shareBtn.addEventListener('click', async () => {
      if (navigator.share) {
        try {
          await navigator.share({
            title: `${device.id} ${device.name}｜RainFlow AR`,
            text: `查看電冰箱 ${device.id}（${device.name}）巡檢與 Three.js AR 狀態`,
            url: deviceUrl
          });
          return;
        } catch (err) {
          if (err?.name === 'AbortError') {
            return;
          }
        }
      }
      const copied = await copyText(deviceUrl);
      if (shareHint) {
        shareHint.textContent = copied
          ? '已複製設備網址，可直接貼到 LINE 或訊息傳送。'
          : `請複製此網址分享：${deviceUrl}`;
      }
    });
  }

  const descriptionInput = document.getElementById('report-description');
  const charCountEl = document.getElementById('description-char-count');
  const fillDemoBtn = document.getElementById('btn-fill-demo');
  const generateDraftBtn = document.getElementById('btn-generate-draft');
  const reportFeedback = document.getElementById('report-feedback');

  const draftCard = document.getElementById('draft-confirm-card');
  const draftDeviceIdEl = document.getElementById('draft-device-id');
  const draftCategoriesHost = document.getElementById('draft-categories-host');
  const draftPrioritySelect = document.getElementById('draft-priority');
  const draftDescriptionInput = document.getElementById('draft-description');
  const draftFeedback = document.getElementById('draft-feedback');
  const confirmSubmitBtn = document.getElementById('btn-confirm-submit');
  const cancelDraftBtn = document.getElementById('btn-cancel-draft');

  const ordersListHost = document.getElementById('orders-list-host');
  const ordersDeviceFilterLabel = document.getElementById('orders-device-label');
  const clearOrdersTrigger = document.getElementById('btn-clear-orders-trigger');
  const clearConfirmPanel = document.getElementById('clear-confirm-panel');
  const clearOrdersConfirmBtn = document.getElementById('btn-clear-orders-confirm');
  const clearOrdersCancelBtn = document.getElementById('btn-clear-orders-cancel');
  const ordersFeedback = document.getElementById('orders-feedback');

  ordersDeviceFilterLabel.textContent = `${device.id}（${device.name}）`;

  const updateCharCount = () => {
    const len = descriptionInput.value.length;
    charCountEl.textContent = `${len} / ${MAX_DESCRIPTION_LENGTH} 字`;
  };
  descriptionInput.addEventListener('input', updateCharCount);
  updateCharCount();

  const showFeedback = (target, type, message) => {
    target.className = `feedback-box feedback-${type}`;
    target.textContent = message;
    target.hidden = !message;
  };

  fillDemoBtn.addEventListener('click', () => {
    descriptionInput.value = DEMO_REPORT_TEXT;
    updateCharCount();
    showFeedback(reportFeedback, 'info', '已填入示範電冰箱異常描述，您可修改文字或點選「產生工單草稿」。');
  });

  initVoiceInput(descriptionInput, updateCharCount, reportFeedback);

  draftPrioritySelect.replaceChildren();
  for (const opt of PRIORITY_OPTIONS) {
    const optionEl = el('option', {
      text: opt.label,
      attrs: { value: opt.value }
    });
    draftPrioritySelect.appendChild(optionEl);
  }

  const renderDraftCategories = (selectedList) => {
    draftCategoriesHost.replaceChildren();
    for (const cat of CATEGORY_OPTIONS) {
      const label = el('label', { className: 'checkbox-pill' });
      const checkbox = el('input', {
        attrs: {
          type: 'checkbox',
          name: 'draft-category',
          value: cat
        }
      });
      checkbox.checked = selectedList.includes(cat);
      label.appendChild(checkbox);
      label.appendChild(el('span', { text: cat }));
      draftCategoriesHost.appendChild(label);
    }
  };

  let isSubmitting = false;

  generateDraftBtn.addEventListener('click', () => {
    showFeedback(draftFeedback, 'info', '');
    const parsed = parseReport(descriptionInput.value, device.id);
    if (!parsed.ok) {
      showFeedback(reportFeedback, 'error', parsed.error);
      draftCard.hidden = true;
      return;
    }

    isSubmitting = false;
    confirmSubmitBtn.disabled = false;
    confirmSubmitBtn.textContent = '確認建立工單';

    showFeedback(reportFeedback, 'info', '');
    const draft = parsed.data;
    draftDeviceIdEl.textContent = `${device.id}（${device.name}，固定不可變更）`;
    renderDraftCategories(draft.categories);
    draftPrioritySelect.value = draft.priority;
    draftDescriptionInput.value = draft.description;
    draftCard.hidden = false;
    draftCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  cancelDraftBtn.addEventListener('click', () => {
    draftCard.hidden = true;
    isSubmitting = false;
    showFeedback(draftFeedback, 'info', '');
  });

  confirmSubmitBtn.addEventListener('click', () => {
    if (isSubmitting || draftCard.hidden) {
      return;
    }

    const selectedCategories = Array.from(
      draftCategoriesHost.querySelectorAll('input[name="draft-category"]:checked')
    ).map((node) => node.value);

    isSubmitting = true;
    confirmSubmitBtn.disabled = true;
    confirmSubmitBtn.textContent = '儲存中…';

    const result = saveWorkOrder({
      deviceId: device.id,
      categories: selectedCategories,
      description: draftDescriptionInput.value,
      priority: draftPrioritySelect.value
    });

    if (!result.ok) {
      isSubmitting = false;
      confirmSubmitBtn.disabled = false;
      confirmSubmitBtn.textContent = '確認建立工單';
      showFeedback(draftFeedback, 'error', result.error);
      return;
    }

    draftCard.hidden = true;
    showFeedback(draftFeedback, 'info', '');
    descriptionInput.value = '';
    updateCharCount();
    showFeedback(
      reportFeedback,
      'success',
      `已確認建立本機示範工單！工單編號：${result.data.id}（僅儲存於此瀏覽器 localStorage）`
    );
    renderWorkOrdersList();
  });

  function renderWorkOrdersList() {
    const res = listWorkOrders(device.id);
    ordersListHost.replaceChildren();

    if (!res.ok) {
      showFeedback(ordersFeedback, 'error', res.error);
      return;
    }

    if (res.data.length === 0) {
      const empty = el('div', {
        className: 'empty-state',
        text: `目前設備 ${device.id} 尚無本機示範工單紀錄。`
      });
      ordersListHost.appendChild(empty);
      clearOrdersTrigger.disabled = true;
      return;
    }

    clearOrdersTrigger.disabled = false;
    for (const order of res.data) {
      const item = el('article', {
        className: 'order-item',
        attrs: { 'data-order-id': order.id }
      });

      const topRow = el('div', { className: 'order-top' });
      topRow.appendChild(el('strong', { className: 'order-id', text: order.id }));
      topRow.appendChild(
        el('span', {
          className: 'order-status-tag',
          text: order.status === 'submitted' ? '本機已確認建立 (submitted)' : String(order.status)
        })
      );
      item.appendChild(topRow);

      const metaLine = el('div', { className: 'order-meta' });
      metaLine.appendChild(el('span', { text: `設備：${order.deviceId}` }));
      metaLine.appendChild(el('span', { text: `優先度：${getPriorityLabel(order.priority)}` }));
      metaLine.appendChild(el('span', { text: `建立時間：${formatDateTime(order.createdAt)}` }));
      item.appendChild(metaLine);

      const catRow = el('div', { className: 'order-categories' });
      const categories = Array.isArray(order.categories) ? order.categories : [];
      for (const cat of categories) {
        catRow.appendChild(el('span', { className: 'cat-chip', text: cat }));
      }
      item.appendChild(catRow);

      item.appendChild(el('p', { className: 'order-desc', text: order.description }));
      ordersListHost.appendChild(item);
    }
  }

  clearOrdersTrigger.addEventListener('click', () => {
    clearConfirmPanel.hidden = false;
  });

  clearOrdersCancelBtn.addEventListener('click', () => {
    clearConfirmPanel.hidden = true;
  });

  clearOrdersConfirmBtn.addEventListener('click', () => {
    const res = clearWorkOrders();
    clearConfirmPanel.hidden = true;
    if (!res.ok) {
      showFeedback(ordersFeedback, 'error', res.error);
      return;
    }
    showFeedback(ordersFeedback, 'info', '已清除本專案於此瀏覽器儲存的本機示範工單。');
    renderWorkOrdersList();
  });

  renderWorkOrdersList();
}

function initVoiceInput(textarea, onTextChange, feedbackTarget) {
  const voiceBtn = document.getElementById('btn-voice-input');
  const voiceHint = document.getElementById('voice-support-hint');
  if (!voiceBtn || !voiceHint) {
    return;
  }

  const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognitionCtor) {
    voiceBtn.disabled = true;
    voiceBtn.textContent = '語音輸入（此瀏覽器不支援）';
    voiceHint.textContent = '目前瀏覽器不支援 Web Speech API，請直接使用上方文字框或手機鍵盤麥克風輸入。';
    return;
  }

  voiceHint.textContent = '支援繁體中文語音輸入（點擊啟動；語音辨識可能由瀏覽器服務經網路處理，結果仍可手動編輯）。';

  let recognition = null;
  let isListening = false;

  const resetButton = () => {
    isListening = false;
    voiceBtn.classList.remove('btn-listening');
    voiceBtn.textContent = '語音輸入（繁中）';
  };

  voiceBtn.addEventListener('click', () => {
    if (isListening && recognition) {
      recognition.stop();
      return;
    }

    try {
      recognition = new SpeechRecognitionCtor();
      recognition.lang = 'zh-TW';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        isListening = true;
        voiceBtn.classList.add('btn-listening');
        voiceBtn.textContent = '辨識中…（點擊停止）';
        feedbackTarget.hidden = false;
        feedbackTarget.className = 'feedback-box feedback-info';
        feedbackTarget.textContent = '請對著麥克風說出電冰箱異常描述…';
      };

      recognition.onresult = (event) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          const prefix = textarea.value.trim() ? `${textarea.value.trim()} ` : '';
          textarea.value = `${prefix}${transcript}`.slice(0, MAX_DESCRIPTION_LENGTH);
          onTextChange();
          feedbackTarget.hidden = false;
          feedbackTarget.className = 'feedback-box feedback-success';
          feedbackTarget.textContent = '語音辨識結果已填入文字框，請檢視或編輯後再產生工單草稿。';
        }
      };

      recognition.onerror = (event) => {
        const errCode = event?.error || 'unknown';
        feedbackTarget.hidden = false;
        feedbackTarget.className = 'feedback-box feedback-error';
        feedbackTarget.textContent = `語音輸入失敗（${errCode}），請改以文字輸入或重試。`;
        resetButton();
      };

      recognition.onend = () => {
        resetButton();
      };

      recognition.start();
    } catch (err) {
      feedbackTarget.hidden = false;
      feedbackTarget.className = 'feedback-box feedback-error';
      feedbackTarget.textContent = `無法啟動語音輸入（${err?.message || '未知錯誤'}），請直接使用文字輸入。`;
      resetButton();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initIndexPage();
  initDevicePage();
});
