const CONFIG_KEY = 'chatbotMenuConfig';
const STATE_KEY = 'chatbotMenuRuntimeState';
const DEFAULTS = window.ChatbotMenuDefaults;

const form = document.querySelector('#configForm');
const feedback = document.querySelector('#feedback');
const optionContainer = document.querySelector('#options');

renderOptionFields();
loadForm();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const config = readFormConfig();
  await chrome.storage.sync.set({ [CONFIG_KEY]: config });
  showFeedback('Configuração salva. Recarregue a página de chat se necessário.');
});

document.querySelector('#resetState').addEventListener('click', async () => {
  await chrome.storage.local.set({ [STATE_KEY]: { conversations: {} } });
  showFeedback('Estado das conversas limpo.');
});

async function loadForm() {
  const data = await chrome.storage.sync.get(CONFIG_KEY);
  const config = merge(DEFAULTS, data[CONFIG_KEY] || {});

  setValue('enabled', config.enabled, 'checked');
  setValue('allowedHosts', config.allowedHosts.join('\n'));
  setValue('unreadConversation', config.selectors.unreadConversation);
  setValue('conversationTitle', config.selectors.conversationTitle);
  setValue('lastIncomingMessage', config.selectors.lastIncomingMessage);
  setValue('messageInput', config.selectors.messageInput);
  setValue('sendButton', config.selectors.sendButton);
  setValue('greeting', config.menu.greeting);
  setValue('invalidReply', config.menu.invalidReply);
  setValue('scanIntervalMs', config.timings.scanIntervalMs);
  setValue('afterOpenDelayMs', config.timings.afterOpenDelayMs);
  setValue('afterTypeDelayMs', config.timings.afterTypeDelayMs);
  setValue('conversationCooldownMs', config.timings.conversationCooldownMs);

  config.menu.options.forEach((option, index) => {
    setValue(`option-${index}-key`, option.key);
    setValue(`option-${index}-label`, option.label);
    setValue(`option-${index}-reply`, option.reply);
    setValue(`option-${index}-handoff`, option.handoff, 'checked');
  });
}

function renderOptionFields() {
  optionContainer.innerHTML = DEFAULTS.menu.options.map((option, index) => `
    <fieldset class="option-card">
      <legend>Opção ${index + 1}</legend>
      <label>Número<input id="option-${index}-key" maxlength="4" value="${escapeHtml(option.key)}"></label>
      <label>Rótulo<input id="option-${index}-label" maxlength="80" value="${escapeHtml(option.label)}"></label>
      <label>Resposta<textarea id="option-${index}-reply" rows="5">${escapeHtml(option.reply)}</textarea></label>
      <label><input id="option-${index}-handoff" type="checkbox"> Encaminhar para atendente</label>
    </fieldset>
  `).join('');
}

function readFormConfig() {
  return {
    enabled: getChecked('enabled'),
    allowedHosts: getValue('allowedHosts')
      .split('\n')
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean),
    selectors: {
      unreadConversation: getValue('unreadConversation'),
      conversationTitle: getValue('conversationTitle'),
      lastIncomingMessage: getValue('lastIncomingMessage'),
      messageInput: getValue('messageInput'),
      sendButton: getValue('sendButton')
    },
    timings: {
      scanIntervalMs: Number(getValue('scanIntervalMs')),
      afterOpenDelayMs: Number(getValue('afterOpenDelayMs')),
      afterTypeDelayMs: Number(getValue('afterTypeDelayMs')),
      conversationCooldownMs: Number(getValue('conversationCooldownMs'))
    },
    menu: {
      greeting: getValue('greeting'),
      invalidReply: getValue('invalidReply'),
      options: [0, 1, 2, 3].map((index) => ({
        key: getValue(`option-${index}-key`),
        label: getValue(`option-${index}-label`),
        reply: getValue(`option-${index}-reply`),
        handoff: getChecked(`option-${index}-handoff`)
      }))
    }
  };
}

function setValue(id, value, property = 'value') {
  document.querySelector(`#${id}`)[property] = value;
}

function getValue(id) {
  return document.querySelector(`#${id}`).value.trim();
}

function getChecked(id) {
  return document.querySelector(`#${id}`).checked;
}

function showFeedback(message) {
  feedback.textContent = message;
  window.setTimeout(() => { feedback.textContent = ''; }, 4500);
}

function merge(base, override) {
  const output = { ...base };
  for (const [key, value] of Object.entries(override || {})) {
    output[key] = value && typeof value === 'object' && !Array.isArray(value)
      ? merge(base[key] || {}, value)
      : value;
  }
  return output;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
