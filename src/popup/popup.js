const CONFIG_KEY = 'chatbotMenuConfig';
const DEFAULTS = {
  enabled: false,
  allowedHosts: []
};

const statusEl = document.querySelector('#status');
const hostMessageEl = document.querySelector('#hostMessage');
const openOptionsButton = document.querySelector('#openOptions');

init();

async function init() {
  const config = await loadConfig();
  const tab = await getActiveTab();
  const host = safeHostname(tab?.url);
  const isAllowed = host && config.allowedHosts.includes(host);

  statusEl.textContent = config.enabled ? 'Ativo' : 'Pausado';
  statusEl.classList.toggle('on', config.enabled);
  statusEl.classList.toggle('off', !config.enabled);

  hostMessageEl.textContent = config.enabled
    ? `Automação ${isAllowed ? 'permitida' : 'não permitida'} para este site${host ? ` (${host})` : ''}.`
    : 'A automação está pausada. Abra as configurações para ativar com segurança.';
}

openOptionsButton.addEventListener('click', () => chrome.runtime.openOptionsPage());

async function loadConfig() {
  const data = await chrome.storage.sync.get(CONFIG_KEY);
  return { ...DEFAULTS, ...(data[CONFIG_KEY] || {}) };
}

async function getActiveTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab;
  } catch (_error) {
    return null;
  }
}

function safeHostname(url) {
  try {
    return url ? new URL(url).hostname : '';
  } catch (_error) {
    return '';
  }
}
