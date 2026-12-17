# Bate e Volta

**Guia do projeto:** [Comece aqui Indiano Marsali](ZZ_COMECE%20AQUI%20INDIANO%20MARSALI.md)

## Abrir no Windows

Execute `Iniciar Bate e Volta.cmd` com Node.js instalado. O navegador abrirá
em `http://127.0.0.1:4173`. Mantenha a janela do servidor aberta enquanto
testa o site.

Use esse endereço para testar mensagens e notificações entre abas. Abrir
arquivos HTML diretamente pode separar o armazenamento de cada página.
Para conferir o áudio, clique em **Testar som** no bate-papo. O navegador
precisa de uma interação para liberar a reprodução.

Protótipo B2B para apresentar a contratação de serviços entre empresas.
Contratos, assinaturas, pagamentos, repasses e documentos são demonstrativos.
Não há movimentação de dinheiro, emissão fiscal ou integração com provedores externos.

## Abrir a beta

Com Node.js 18 ou superior, abra o terminal na pasta do projeto e execute
`node server/server.cjs`. Acesse `http://127.0.0.1:4173`.
Para trocar a porta, configure a variável de ambiente `PORT`.

Também é possível abrir os arquivos HTML diretamente. Para testar a persistência
entre páginas e abas, prefira o servidor local e mantenha o mesmo endereço e porta.
Os dados ficam no armazenamento local do navegador usado na demonstração.

## Demonstrar um contrato

1. Na página inicial, abra um problema com proposta no **Bate-papo**.
2. A contratante seleciona **Fechar negócio e formar contrato**.
3. Informe os dados das empresas, representantes, escopo, critérios de aprovação
   e cancelamento. Escolha a modalidade e confira os vencimentos.
4. Revise o texto. **Gerar contrato com IA** usa um modelo local demonstrativo,
   com uma breve indicação de carregamento. É possível baixar a minuta em PDF.
5. Assine desenhando ou anexando um PDF de demonstração. O outro perfil pode
   ler, ampliar, marcar trechos e solicitar revisão pelo bate-papo.
6. A contratante envia uma nova versão se necessário. Após as duas assinaturas,
   abra **Painel financeiro beta** no contrato ou no cartão do bate-papo.

O botão de apagar contrato é destinado a testes e pede confirmação. Os perfis são
simulados. Assinaturas desenhadas e PDFs anexados não têm identidade ou validade
jurídica verificadas pelo protótipo.

## Demonstrar pagamentos

O menu **Para sua empresa → Painel financeiro beta** mostra os contratos
assinados neste navegador. O exemplo de R$ 20.000 funciona separadamente dos
contratos e usa entrada de 30% e saldo na entrega.

- A comissão padrão é 5%. No exemplo, são R$ 1.000 de comissão e
  R$ 19.000 líquidos para a prestadora, antes de eventual tarifa adicional.
- A comissão é descontada da prestadora em cada pagamento. A tarifa opcional
  do meio de pagamento pode ficar com a contratante ou com a prestadora.
- A assinatura cria o calendário, sem confirmar pagamentos ou concluir serviços.
- Use os controles para simular início, entrega, ajustes, aprovação, pagamento
  e repasse. Uma parcela por etapa precisa ser aprovada antes do pagamento.
- Simule atraso, contestação, cancelamento e devolução parcial ou total.
  O histórico registra cada ação e os valores são recalculados.
- Os anexos locais aceitam PDF, PNG e JPEG de até 800 KB, com limite de quatro
  por simulação. Use apenas arquivos fictícios. Nenhuma nota fiscal é emitida.

O valor do serviço recorrente representa o total do período contratado, dividido
em mensalidades. O prazo comercial conta a partir da data de referência informada.
Os calendários são simulados, sem feriados bancários ou cobrança automática.

## Organização

### Conta de demonstração

Use **Criar conta** para cadastrar nome, CNPJ, e-mail e senha da empresa.
O logo é opcional. A conta conectada preenche a identificação ao publicar
um problema. Sem conta, a identificação continua disponível no formulário.
O menu **Minha conta** permite sair e testar outro acesso.

Os dados ficam neste navegador. A senha é derivada com PBKDF2 e sal aleatório,
mas esta demonstração não fornece autenticação segura de produção nem valida
o CNPJ em uma fonte externa. Use dados fictícios e abra pelo servidor local.

- `pages/acesso.html` contém a página de acesso.
- `styles/account.css` contém os estilos responsivos da página.
- `scripts/accounts/store.js` guarda as contas locais e a sessão.
- `scripts/accounts/access.js` controla os formulários.
- `scripts/accounts/form-security.js` controla a visibilidade da primeira senha.
- `styles/account-security.css` estiliza esse controle e a verificação rápida.
- `tests/accounts.test.cjs` testa cadastro, acesso e saída.

No cadastro, a primeira senha começa visível e pode ser ocultada. A confirmação
permanece mascarada. A caixa “Não sou um robô” é uma simulação local de um clique
para a beta. Ela não detecta robôs. Uma versão pública precisa validar um
CAPTCHA real no servidor.

- `index.html` e `pages/` contêm as páginas independentes.
- `styles/` contém os estilos compartilhados, os temas e os estilos específicos
  de contratos, bate-papo e pagamentos.
- `scripts/contracts/` separa editor, modelos, armazenamento de versões,
  revisão, assinatura, PDF e áudio de lápis.
- `scripts/payments/config.js` centraliza a comissão em pontos-base.
  O valor 500 corresponde a 5%.
- `scripts/payments/` separa calendário, cálculos, editor comercial, estados,
  histórico, simulação, armazenamento e interface financeira.
- `server/` serve os arquivos localmente. As rotas antigas de contrato não
  enviam dados a serviços externos e a geração externa está desativada.
- `tests/payments.test.cjs` verifica as regras financeiras sem navegador.

### Arquivos desta etapa

Criados

- `pages/pagamentos.html` e `styles/payments.css`.
- `scripts/payments/config.js`, `calculations.js`, `plans.js`,
  `plan-editor.js`, `calculation-summary.js`, `payment-status.js`,
  `payment-history.js`, `simulation.js`, `store.js` e `payment-ui.js`.
- `tests/payments.test.cjs`.

Alterados

- `index.html`, `pages/contrato.html`, `pages/conversas.html` e
  `pages/minhas-publicacoes.html`.
- `scripts/contracts/editor.js`, `store.js`, `templates.js` e
  `assistant.js`, além de `scripts/chat.js`.
- `server/contracts/service.cjs`, `server/server.cjs` e `README.md`.

## Testar

Execute `node --test tests/payments.test.cjs` na pasta do projeto.
No navegador, teste os modos claro e escuro, a largura de celular, a revisão,
as assinaturas e a recarga do painel. A preferência de movimento reduzido é
respeitada pelas transições. O som de clique é sintetizado localmente.

## Limites da demonstração

Os valores financeiros usam centavos inteiros. Os dados e anexos são locais,
sem autenticação ou sincronização entre dispositivos. O armazenamento do
navegador tem limite de espaço e pode ser apagado pelo próprio navegador.
Contratos antigos assinados com outra regra de comissão permanecem intactos
e não são simulados pela regra atual.

Antes de operar com empresas reais, será necessário planejar autenticação e
autorização por empresa, armazenamento compartilhado e auditável, revisão
jurídica dos contratos, assinaturas verificáveis, proteção de dados e integração
financeira e fiscal adequada. A beta não oferece esses serviços.

O áudio `assets/pencil-writing.wav` é um trecho de **Pencil #1**, de Joseph
Sardin, disponibilizado sob CC0 pelo
[BigSoundBank](https://bigsoundbank.com/pencil-s0221.html).

## Segurança do bate-papo na beta

Cada empresa precisa aceitar as regras da conversa. O envio fica disponível
após os dois aceites. Antes das duas assinaturas, o filtro bloqueia contatos
comuns, como e-mails, telefones, links e perfis sociais.

As duas primeiras tentativas geram advertências. A terceira suspende o envio
por 3 horas. Após o prazo, uma nova tentativa suspende por 5 dias. A próxima
gera suspensão permanente. A contagem é por empresa neste navegador.

- `scripts/chat-safety.js` contém o filtro e as regras de suspensão.
- `scripts/chat-safety-ui.js` controla o aviso, o aceite e os bloqueios.
- `styles/chat-safety.css` define a aparência dos avisos.
- `tests/chat-safety.test.cjs` testa as regras com Node.js.

O filtro usa padrões e pode deixar passar formas disfarçadas ou bloquear
textos legítimos. Os aceites e as suspensões ficam no armazenamento local e
podem ser alterados pelo usuário. Para uso real, valide mensagens e permissões
no servidor, com contas identificadas e registros de auditoria.
