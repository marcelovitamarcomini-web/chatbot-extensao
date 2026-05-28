# Chatbot Menu Corporativo

Esta extensão implementa um chatbot simples de menu para páginas web de atendimento. Ela não usa IA, não chama APIs externas e não envia dados para servidores terceiros.

## Fluxo implementado

1. A extensão verifica periodicamente se existe uma conversa não lida no domínio permitido.
2. Ao encontrar uma conversa, ela abre a conversa.
3. A extensão lê a última mensagem recebida.
4. Se a conversa ainda não recebeu o menu recentemente, envia:

```text
Olá! Sou o assistente virtual. Escolha uma opção digitando o número correspondente:

1 - Orçamento
2 - Cadastro
3 - Financeiro
4 - Falar com atendente
```

5. Na próxima resposta do usuário, identifica `1`, `2`, `3` ou `4`.
6. A opção `4` marca a conversa como atendimento humano e o bot para de responder naquela conversa.

## Configuração obrigatória

Abra as opções da extensão e configure:

- domínios permitidos;
- seletor CSS da conversa não lida;
- seletor CSS do título/identificador único da conversa;
- seletor CSS das mensagens recebidas;
- seletor CSS do campo de digitação;
- seletor CSS do botão enviar.

A extensão vem pausada por padrão. Ative apenas depois de testar os seletores.

## Segurança operacional

- Use primeiro em ambiente de homologação ou em uma conta de teste.
- Não habilite em domínios que não sejam do sistema de atendimento.
- Evite usar seletores genéricos como `button` ou `div`.
- Revise todos os textos do menu antes de ativar.
- A opção de falar com atendente deve permanecer como handoff para evitar loops indesejados.

## Limitações conhecidas

Cada sistema de chat tem uma estrutura de HTML diferente. Por isso, esta extensão usa seletores configuráveis em vez de assumir uma plataforma específica. Isso reduz risco de envio errado, mas exige validação dos seletores no sistema real.
