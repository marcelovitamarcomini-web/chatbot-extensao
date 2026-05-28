(() => {
  'use strict';

  const DEFAULTS = window.ChatbotMenuDefaults;
  const STATE_KEY = 'chatbotMenuRuntimeState';
  const CONFIG_KEY = 'chatbotMenuConfig';
  const LOG_PREFIX = '[Chatbot Menu]';

  let config = DEFAULTS;
  let runtimeState = { conversations: {} };
  let scanTimer = null;
  let running = false;

  init();

  async function init() {
    config = normalizeConfig(await loadConfig());
    runtimeState = normalizeRuntimeState(await loadRuntimeState());

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync' || !changes[CONFIG_KEY]) return;
      config = normalizeConfig(changes[CONFIG_KEY].newValue);
      restartScanner();
    });

    restartScanner();
  }

  function restartScanner() {
    if (scanTimer) window.clearInterval(scanTimer);
    scanTimer = null;

    if (!shouldRunOnCurrentPage()) return;

    scanTimer = window.setInterval(() => {
      scanForIncomingMessages().catch((error) => safeLog('error', 'Falha ao escanear mensagens.', error));
    }, config.timings.scanIntervalMs);

    scanForIncomingMessages().catch((error) => safeLog('error', 'Falha no scan inicial.', error));
  }

  function shouldRunOnCurrentPage() {
    if (!config.enabled) return false;
    const currentHost = window.location.hostname;
    return config.allowedHosts.some((host) => currentHost === host || currentHost.endsWith(`.${host}`));
  }

  async function scanForIncomingMessages() {
    if (running || !shouldRunOnCurrentPage()) return;
    if (!hasRequiredSelectors()) return;

    const unreadConversation = document.querySelector(config.selectors.unreadConversation);
    if (!unreadConversation) return;

    running = true;
    try {
      openConversation(unreadConversation);
      await delay(config.timings.afterOpenDelayMs);

      const conversationId = getConversationId();
      if (!conversationId) return;

      const lastMessage = readLastIncomingMessage();
      if (!lastMessage) return;

      await handleIncomingMessage(conversationId, lastMessage);
    } finally {
      running = false;
    }
  }

  function hasRequiredSelectors() {
    const selectors = config.selectors;
    return Boolean(
      selectors.unreadConversation &&
      selectors.conversationTitle &&
      selectors.lastIncomingMessage &&
      selectors.messageInput &&
      selectors.sendButton
    );
  }

  function openConversation(element) {
    element.scrollIntoView({ block: 'center', inline: 'nearest' });
    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
    element.click();
  }

  function getConversationId() {
    const titleSelector = config.selectors.conversationTitle;
    const title = document.querySelector(titleSelector)?.textContent?.trim();
    return title ? `${window.location.hostname}:${title}` : '';
  }

  function readLastIncomingMessage() {
    const messages = [...document.querySelectorAll(config.selectors.lastIncomingMessage)];
    const last = messages.at(-1);
    return normalizeText(last?.textContent || '');
  }

  async function handleIncomingMessage(conversationId, incomingText) {
    const conversation = getConversationState(conversationId);
    const incomingFingerprint = fingerprint(incomingText);

    if (conversation.handoff) return;
    if (conversation.lastIncomingFingerprint === incomingFingerprint) return;

    const now = Date.now();
    const shouldShowMenu = !conversation.menuSentAt || now - conversation.menuSentAt > config.timings.conversationCooldownMs;

    let reply;
    if (shouldShowMenu) {
      reply = buildMenuText();
      conversation.stage = 'waiting_option';
      conversation.menuSentAt = now;
    } else if (conversation.stage === 'waiting_option') {
      reply = resolveMenuReply(incomingText, conversation);
    } else {
      reply = buildMenuText();
      conversation.stage = 'waiting_option';
      conversation.menuSentAt = now;
    }

    conversation.lastIncomingFingerprint = incomingFingerprint;
    await sendMessage(reply);
    saveConversationState(conversationId, conversation);
  }

  function resolveMenuReply(incomingText, conversation) {
    const selectedKey = extractSelectedKey(incomingText);
    const option = config.menu.options.find((item) => item.key === selectedKey);

    if (!option) return config.menu.invalidReply;

    if (option.handoff) conversation.handoff = true;
    conversation.stage = option.handoff ? 'handoff' : 'answered';
    return option.reply;
  }

  function extractSelectedKey(text) {
    const trimmed = normalizeText(text);
    const exactNumber = trimmed.match(/^([1-4])$/);
    if (exactNumber) return exactNumber[1];

    const startsWithNumber = trimmed.match(/^([1-4])\b/);
    if (startsWithNumber) return startsWithNumber[1];

    const lower = trimmed.toLowerCase();
    const option = config.menu.options.find((item) => lower.includes(item.label.toLowerCase()));
    return option?.key || '';
  }

  async function sendMessage(text) {
    const input = document.querySelector(config.selectors.messageInput);
    const sendButton = document.querySelector(config.selectors.sendButton);
    if (!input || !sendButton) throw new Error('Campo de mensagem ou botão enviar não encontrado.');

    input.focus();

    if (input.matches('textarea, input')) {
      input.value = text;
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      const inserted = document.execCommand?.('insertText', false, text);
      if (!inserted) input.textContent = text;
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    }

    await delay(config.timings.afterTypeDelayMs);
    sendButton.click();
  }

  function buildMenuText() {
    const options = config.menu.options.map((item) => `${item.key} - ${item.label}`).join('\n');
    return `${config.menu.greeting}\n\n${options}`;
  }

  function getConversationState(conversationId) {
    return runtimeState.conversations[conversationId] || {
      stage: 'new',
      menuSentAt: 0,
      lastIncomingFingerprint: '',
      handoff: false
    };
  }

  function saveConversationState(conversationId, conversation) {
    runtimeState.conversations[conversationId] = conversation;
    pruneRuntimeState();
    chrome.storage.local.set({ [STATE_KEY]: runtimeState });
  }

  function pruneRuntimeState() {
    const entries = Object.entries(runtimeState.conversations);
    if (entries.length <= 300) return;

    runtimeState.conversations = Object.fromEntries(
      entries
        .sort(([, a], [, b]) => (b.menuSentAt || 0) - (a.menuSentAt || 0))
        .slice(0, 300)
    );
  }

  async function loadConfig() {
    const data = await chrome.storage.sync.get(CONFIG_KEY);
    return data[CONFIG_KEY] || DEFAULTS;
  }

  async function loadRuntimeState() {
    const data = await chrome.storage.local.get(STATE_KEY);
    return data[STATE_KEY] || { conversations: {} };
  }

  function normalizeConfig(value) {
    const merged = deepMerge(DEFAULTS, value || {});
    return {
      ...merged,
      enabled: Boolean(merged.enabled),
      allowedHosts: sanitizeHosts(merged.allowedHosts),
      selectors: sanitizeSelectors(merged.selectors),
      timings: sanitizeTimings(merged.timings),
      menu: sanitizeMenu(merged.menu)
    };
  }

  function normalizeRuntimeState(value) {
    return value && typeof value === 'object' && value.conversations ? value : { conversations: {} };
  }

  function sanitizeHosts(hosts) {
    if (!Array.isArray(hosts)) return [];
    return [...new Set(hosts.map((host) => String(host).trim().toLowerCase()).filter(Boolean))];
  }

  function sanitizeSelectors(selectors) {
    const clean = {};
    for (const [key, value] of Object.entries(DEFAULTS.selectors)) {
      clean[key] = typeof selectors?.[key] === 'string' ? selectors[key].trim() : value;
    }
    return clean;
  }

  function sanitizeTimings(timings) {
    return {
      scanIntervalMs: clamp(Number(timings?.scanIntervalMs), 1000, 30000, DEFAULTS.timings.scanIntervalMs),
      afterOpenDelayMs: clamp(Number(timings?.afterOpenDelayMs), 200, 5000, DEFAULTS.timings.afterOpenDelayMs),
      afterTypeDelayMs: clamp(Number(timings?.afterTypeDelayMs), 100, 3000, DEFAULTS.timings.afterTypeDelayMs),
      conversationCooldownMs: clamp(Number(timings?.conversationCooldownMs), 60000, 86400000, DEFAULTS.timings.conversationCooldownMs)
    };
  }

  function sanitizeMenu(menu) {
    const options = Array.isArray(menu?.options) && menu.options.length === 4 ? menu.options : DEFAULTS.menu.options;
    return {
      greeting: String(menu?.greeting || DEFAULTS.menu.greeting).slice(0, 800),
      invalidReply: String(menu?.invalidReply || DEFAULTS.menu.invalidReply).slice(0, 800),
      options: options.map((option, index) => ({
        key: String(option.key || index + 1).slice(0, 4),
        label: String(option.label || DEFAULTS.menu.options[index]?.label || '').slice(0, 80),
        reply: String(option.reply || DEFAULTS.menu.options[index]?.reply || '').slice(0, 1000),
        handoff: Boolean(option.handoff)
      }))
    };
  }

  function deepMerge(base, override) {
    const output = { ...base };
    for (const [key, value] of Object.entries(override || {})) {
      output[key] = value && typeof value === 'object' && !Array.isArray(value)
        ? deepMerge(base[key] || {}, value)
        : value;
    }
    return output;
  }

  function clamp(value, min, max, fallback) {
    if (!Number.isFinite(value)) return fallback;
    return Math.min(Math.max(value, min), max);
  }

  function normalizeText(text) {
    return String(text).replace(/\s+/g, ' ').trim();
  }

  function fingerprint(text) {
    let hash = 0;
    for (let index = 0; index < text.length; index += 1) {
      hash = ((hash << 5) - hash + text.charCodeAt(index)) | 0;
    }
    return `${text.length}:${hash}`;
  }

  function delay(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function safeLog(level, message, error) {
    const method = console[level] || console.info;
    method(LOG_PREFIX, message, error?.message || error || '');
  }
})();
