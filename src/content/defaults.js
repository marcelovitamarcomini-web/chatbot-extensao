(() => {
  window.ChatbotMenuDefaults = Object.freeze({
    enabled: false,
    allowedHosts: [],
    selectors: {
      unreadConversation: '',
      conversationTitle: '',
      lastIncomingMessage: '',
      messageInput: '',
      sendButton: ''
    },
    timings: {
      scanIntervalMs: 2500,
      afterOpenDelayMs: 900,
      afterTypeDelayMs: 250,
      conversationCooldownMs: 10 * 60 * 1000
    },
    menu: {
      greeting: 'Olá! Sou o assistente virtual. Escolha uma opção digitando o número correspondente:',
      options: [
        { key: '1', label: 'Orçamento', reply: 'Você escolheu Orçamento. Por favor, informe o produto/serviço desejado, quantidade e prazo esperado. Em breve retornaremos com as próximas orientações.' },
        { key: '2', label: 'Cadastro', reply: 'Você escolheu Cadastro. Por favor, informe seu nome completo, CPF/CNPJ, telefone e e-mail para seguirmos com o atendimento.' },
        { key: '3', label: 'Financeiro', reply: 'Você escolheu Financeiro. Por favor, informe o número do pedido, nota fiscal ou boleto para localizarmos sua solicitação.' },
        { key: '4', label: 'Falar com atendente', reply: 'Certo, vou encaminhar sua conversa para um atendente. Aguarde um momento, por favor.', handoff: true }
      ],
      invalidReply: 'Não consegui identificar a opção. Responda apenas com um número:\n1 - Orçamento\n2 - Cadastro\n3 - Financeiro\n4 - Falar com atendente'
    }
  });
})();
