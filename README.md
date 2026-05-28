# Chatbot Menu Corporativo

Extensão de navegador Manifest V3 para automatizar um atendimento inicial simples, sem IA e sem integração externa.

## Menu padrão

```text
1 - Orçamento
2 - Cadastro
3 - Financeiro
4 - Falar com atendente
```

## Como funciona

- A extensão fica pausada por padrão.
- Depois de configurada, roda apenas nos domínios permitidos.
- Ela procura uma conversa não lida usando seletores CSS configuráveis.
- Ao abrir a conversa, envia o menu inicial.
- Quando o usuário responde com `1`, `2`, `3` ou `4`, envia a resposta cadastrada.
- Ao escolher `4 - Falar com atendente`, a conversa entra em handoff e o bot não responde mais naquela conversa.

## Instalação para teste

1. Abra `chrome://extensions`.
2. Ative o modo de desenvolvedor.
3. Clique em **Carregar sem compactação**.
4. Selecione a pasta deste projeto.
5. Abra as opções da extensão e configure os seletores do seu sistema de chat.

## Validação local

```bash
npm run validate
```

## Atenção

Esta extensão depende dos seletores HTML do sistema de atendimento usado pela empresa. Antes de usar em produção, valide em uma conta de teste e ajuste os seletores com cuidado.
