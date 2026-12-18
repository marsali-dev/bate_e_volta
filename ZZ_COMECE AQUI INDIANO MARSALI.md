# Comece aqui Indiano Marsali

Marsali, este é o mapa rápido do Bate e Volta. A ideia é facilitar a
localização dos arquivos para você analisar e melhorar a beta.

## Como manter este guia

Após cada alteração, atualize a seção da função correspondente com o arquivo,
o nome da função e uma explicação curta. Revise também o índice de linhas no
fim deste guia. Mantenha as instruções junto ao código da versão atual.

## Onde fica cada coisa

| Se quiser mexer em… | Abra… |
| --- | --- |
| Página inicial | `index.html` |
| Outras telas | `pages/` |
| Fontes | `styles/styles.css`, nas variáveis `--head` e `--body` |
| Cores e modo escuro | `styles/theme.css` e `scripts/theme.js` |
| Layout geral | `styles/styles.css` |
| Busca e animações da página inicial | `styles/home-experience.css` e `scripts/home-experience.js` |
| Problemas, filtros e publicação | `scripts/app.js` |
| Altura e expansão dos cartões | `styles/case-expansion.css` e `scripts/case-expansion.js` |
| Avaliações e notas | `scripts/reviews/`, `styles/service-reviews.css` e `pages/avaliacoes.html` |
| Cadastro e login | `scripts/accounts/` e `pages/acesso.html` |
| Propostas e bate-papo | `scripts/proposals.js` e `scripts/chat.js` |
| Barras de rolagem | `styles/scrollbars.css` |
| Botão de contrato no bate-papo | `styles/contracts.css` e `scripts/chat.js` |
| Contratos e assinaturas | `scripts/contracts/` e `styles/contracts.css` |
| Pagamentos simulados | `scripts/payments/` |
| Central da Empresa | `pages/central-empresa.html`, `styles/company-center.css` e `scripts/company-center/` |
| Imagens, ícones e sons | `assets/` |
| Servidor local | `server/` |
| Testes | `tests/` |

## Como abrir

Com Node.js 18 ou superior, abra o terminal na pasta do projeto e rode
`node server/server.cjs`. Depois, acesse http://127.0.0.1:4173.
Para testar o código, abra outro terminal na mesma pasta e rode `node --test`.

## O que vale revisar

- Separar funções grandes de `scripts/app.js` sem quebrar as telas.
- Planejar banco de dados e autenticação por empresa antes de uso real.
- Conferir celular, acessibilidade e contraste nos dois temas.
- Manter contratos e pagamentos simulados enquanto a beta estiver em teste.

Os dados atuais ficam no navegador. Use apenas dados fictícios nos testes.

## Onde encontrar cada ação

### Resumo do contrato em telas diferentes

Em `styles/contracts.css`, `.contract-layout` posiciona o resumo ao lado do
editor no computador. `.contract-summary` mantém o resumo visível durante a
rolagem. Até 720 px, a regra responsiva coloca o resumo abaixo do editor.

Use Ctrl + F no arquivo indicado para localizar o nome da função. Os nomes
abaixo ajudam a encontrar o trecho antes de fazer uma alteração.

### Página inicial e aparência

- **Texto e estrutura da página:** `index.html`.
- **Busca inicial:** `scripts/home-search-examples.js`, em `update` e
  `refresh`. Os exemplos ficam no array `examples` e o intervalo em `interval`.
- **Fundo e sequência visual:** `scripts/home-experience.js`, em
  `renderJourney` e `scheduleJourneyUpdate`. O visual fica em
  `styles/home-experience.css`.
- **Fontes, espaçamentos e botões gerais:** `styles/styles.css`. Procure
  `--head`, `--body` e `.btn`.
- **Cores dos temas:** `styles/theme.css`. Procure `:root` e
  `:root[data-theme="dark"]`. A troca de tema fica em
  `scripts/theme.js`, em `applyTheme` e `connectThemeButtons`.
- **Expansão circular:** `scripts/theme.js` calcula a origem no botão e o raio até o canto mais distante. `styles/theme.css` anima a revelação em 480 ms. Sem View Transitions, uma camada de cor faz a expansão. Movimento reduzido troca o tema imediatamente.
- **Origem visual:** `prepareThemeIcon` separa somente o desenho do sol e da lua. O fundo do botão participa da expansão, tornando a origem visível no próprio controle.
- **Cliques rápidos:** `runRequestedTheme` mantém uma única transição e aplica a última escolha. `tools/check-company-profiles.cjs` verifica os dois sentidos, a alternativa, o celular e o arquivo local.
- **Menus e atalho do bate-papo:** `scripts/header-navigation.js`, em
  `closeMenus` e `updateChatLink`. Estilos em `styles/header-navigation.css`.
- **Som e resposta visual dos cliques:** `scripts/interaction-feedback.js`,
  em `playPlupSound`, `showVisualFeedback` e `handleActionClick`.
  Visual em `styles/interaction-feedback.css`.

### Problemas, setores e empresas

- **Avaliações:** `scripts/reviews/store.js` valida notas de 0 a 5, conclusão,
  pendências e médias. `display.js` monta estrelas e caixas. `ui.js` controla
  o formulário, avisos e rankings. `scripts/app.js` salva tudo na publicação.
- **Teste das avaliações:** `tests/service-reviews.test.cjs` cobre as regras.
  A beta salva no navegador e usa o seletor de perfil para simular os dois lados.
  Contas e sincronização entre dispositivos exigem um servidor na versão futura.

- **Leitura dos cartões:** `scripts/case-expansion.js` detecta textos e propostas
  cortados. **Ler mais** abre o cartão e **Voltar** restaura a altura definida em
  `styles/case-expansion.css`. A regra vale para problemas e propostas.

- **Exemplos de problemas:** array `SEED` em `scripts/app.js`.
- **Leitura e gravação:** `loadCases` e `saveCases` em `scripts/app.js`.
- **Cards e ícones de status:** `caseHtml`, `statusSvg` e `statusLabel`
  em `scripts/app.js`.
- **Problemas recentes:** `renderHomeCases` em `scripts/app.js`.
- **Formulário e etapas de publicação:** `pages/reclamacoes.html` e
  `initComplaint` em `scripts/app.js`. Os ícones dos setores são os
  símbolos SVG dentro de `pages/reclamacoes.html`.
- **Máscara e validação básica do CNPJ:** `formatCnpj`, `setupCnpjInput`
  e `checkCnpj` em `scripts/app.js`. A conta tem sua própria máscara em
  `scripts/accounts/store.js`.
- **Excluir publicação:** `confirmPublicationDeletion` em `scripts/app.js`;
  diálogo em `scripts/publication-deletion.js` e estilo em
  `styles/publication-deletion.css`. O botão aparece em
  `pages/minhas-publicacoes.html`.
- **Busca e filtros de problemas:** `pages/buscar-solucoes.html`,
  `initMarket` e `renderMarket` em `scripts/app.js`.
- **Minhas publicações e status:** `pages/minhas-publicacoes.html`,
  `initMine`, `renderMine` e `initResolve` em `scripts/app.js`.
- **Ranking:** `pages/rankings.html`, `initRankings`, `BEST` e `MOST`
  em `scripts/app.js`.
- **Catálogo de empresas:** `pages/empresas.html`, `buildCompanyCatalog`,
  `initCompanies` e `renderCompanies` em `scripts/app.js`.
- **Logo enviada pela empresa:** `compressLogo`, `previewLogo` e
  `resetLogo` em `scripts/app.js`. Imagens fixas ficam em `assets/`.

### Conta e cadastro

- **Tela:** `pages/acesso.html`. Aparência em `styles/account.css` e
  `styles/account-security.css`.
- **Troca entre entrar e cadastrar:** `setMode` e `showAccount` em
  `scripts/accounts/access.js`.
- **Cadastro, login, sessão e saída:** `register`, `login`, `current`
  e `logout` em `scripts/accounts/store.js`. `derivePassword` deriva
  a senha localmente.
- **Acesso rápido da beta:** o botão “Pular cadastro e testar a central” em
  `pages/acesso.html` chama `startDemo` em `scripts/accounts/store.js`.
  A sessão usa uma identidade de teste e não cria uma conta com senha.
  Sair da conta encerra essa sessão.
- **Visibilidade da senha e verificação demonstrativa:** `initialize`,
  `showPassword` e `setSignupMode` em `scripts/accounts/form-security.js`.

### Propostas, bate-papo e notificações

- **Limite de propostas, envio e aceite:** `scripts/proposals.js`, em
  `canAdd`, `add` e `toggleAccepted`. A tela de envio é iniciada por
  `initOffer` em `scripts/app.js`.
- **Lista de conversas e mensagens:** `scripts/chat.js`, em `renderInbox`,
  `renderActiveConversation`, `sendMessage` e `initChatPage`.
  Estilos em `styles/chat.css`.
- **Avisos e som de notificação:** `showNotification` e
  `playNotificationSound` em `scripts/chat.js`; áudio em
  `scripts/chat-audio.js` e `assets/notification-chime.wav`.
- **Rolagem do bate-papo:** `styles/chat.css` limita a altura da área,
  da lista e do histórico. As duas áreas rolam separadamente. Em
  `scripts/chat.js`, `renderInbox` preserva a posição da lista e
  `renderActiveConversation` mantém a posição de leitura quando chegam
  mensagens. Ao trocar de conversa ou enviar uma mensagem, o histórico vai
  para o final.
- **Aparência das barras de rolagem:** `styles/scrollbars.css` define as cores
  e o acabamento nos temas claro e escuro. O navegador continua controlando
  a rolagem por mouse, teclado e toque.
- **Atalho de contrato:** a imagem fornecida fica em
  `assets/contract-agreement-source.png`. O script
  `tools/build-contract-icon.cjs` gera as duas versões temáticas com
  preenchimentos alternados. `styles/contracts.css` escolhe a imagem e mantém
  o tamanho de 22 px nas páginas `pages/conversas.html` e
  `pages/minhas-publicacoes.html`.
  `renderActiveConversation`, em `scripts/chat.js`, alterna o texto entre
  formar e abrir o contrato conforme a conversa.
- **Perfil de teste:** o seletor acima do bate-papo aparece nas duas telas.
  `setActiveRole`, em `scripts/chat.js`, alterna entre publicador e proponente.
  O tamanho compacto do botão de contrato fica em `styles/contracts.css`.
- **Visualização do bate-papo:** `scripts/chat-layout.js` alterna entre
  lista e conversa ou conversa ampliada. A função `setLayout` atualiza
  `data-chat-layout` e o estado dos botões. As regras de largura, altura e
  leitura ficam em `styles/chat.css`. No celular, escolher uma conversa
  abre a visualização ampliada. Os controles estão nas duas páginas de chat.
- **Som automático:** o botão de teste foi removido de
  `scripts/chat-safety-ui.js`. O áudio continua em `scripts/chat-audio.js`.
- **Bloqueio de contatos:** `containsContact` e `registerViolation` em
  `scripts/chat-safety.js`. Avisos e diálogo em
  `scripts/chat-safety-ui.js` e `scripts/chat-safety-feedback.js`.
  Estilos em `styles/chat-safety.css`. `canShareContacts` exige as duas
  assinaturas e a quitação integral simulada, sem cancelamento ou contestação.
  `contractPayment` consulta `scripts/payments/store.js` pela versão do contrato.
- **Aviso inicial:** `open` e `createDialog` em
  `scripts/chat-safety-ui.js` mostram as regras no primeiro acesso de cada
  perfil à conversa. A pessoa precisa marcar a caixa de entendimento.
  Após o aceite, o aviso não fica ocupando o histórico. A marca em destaque
  usa `.chat-safety-brand` em `styles/chat-safety.css`.
- **Tentativa de contato:** `warningIcon` e `render` em
  `scripts/chat-safety-feedback.js` exibem o triângulo de aviso e o som
  de erro. A mensagem bloqueada não é enviada.
- **Acesso ao contrato:** o bloco `.chat-contract-action` fica abaixo
  do histórico em `pages/conversas.html` e `pages/minhas-publicacoes.html`.

### Contratos

- **Tela e estilos:** `pages/contrato.html` e `styles/contracts.css`.
  O resumo mostra a regra de contatos e a orientação de escrita fica abaixo
  do contrato completo.
- **Formulário e ações:** `scripts/contracts/editor.js`. Procure
  `readData`, `fillForm`, `validate`, `persist`, `sendReview` e
  `updateActions`.
- **Identificação e rascunho:** a contratante informa nome e CNPJ. A prestadora
  vem da proposta, com CNPJ quando disponível. Cada representante informa seu
  nome ao assinar. `scripts/contracts/draft-cache.js` guarda o rascunho local
  por conversa e perfil. `scheduleAutosave` e `flushAutosave` em `editor.js`
  salvam após uma pausa e ao sair. O cache é limpo ao salvar ou enviar a versão.
- **Proteções opcionais:** `scripts/contracts/terms-options.js` reúne sugestões
  de sigilo, danos, atraso, direitos e foro. Os endereços e as opções ficam em
  uma seção recolhida de `pages/contrato.html`. O editor gera as cláusulas
  escolhidas e pede detalhes quando há licença ou cessão.
  A aparência dos campos usa os tokens dos temas em `styles/contracts.css`.
- **Representantes:** na assinatura, cada pessoa informa o nome, pode incluir
  o cargo e confirma sua autorização. O PDF inclui o cargo quando informado.
  `scripts/contracts/signature-preview.js` mostra nome, cargo e traços no
  documento. A prévia só vira assinatura registrada após a confirmação.
- **Modelos e cláusulas:** `scripts/contracts/templates.js`, em
  `buildClauses` e `buildDraft`. O botão de geração demonstrativa usa
  `generateDraft` em `scripts/contracts/assistant.js`. Há um único botão de
  geração acima do texto em `pages/contrato.html`.
- **Carregamento:** `scripts/contracts/generation-ui.js`, em `start` e
  `finish`.
- **Marcação e revisão:** `scripts/contracts/review.js`, em
  `selectedRange`, `commitSelection` e `renderHighlighted`.
- **Assinatura:** `scripts/contracts/signature.js`, em `createPad`, captura
  os traços no site. Não há envio de PDF assinado. O som de lápis fica em
  `scripts/contracts/pencil-sound.js`.
- **Versões e exclusão de teste:** `scripts/contracts/store.js`, em
  `save`, `getRevision` e `removeForTest`.
- **PDF:** `scripts/contracts/pdf.js`, em `buildPdf` e `download`.

### Pagamentos simulados

- **Comissão e limites:** `scripts/payments/config.js`. `commissionBps: 500`
  representa 5%.
- **Tarifas da beta:** a tabela `tariffs` fica em `scripts/payments/config.js`.
  `scripts/payments/tariffs.js` calcula a taxa por método e parcelas do cartão.
  São valores simulados e configuráveis no código.
- **Cobranças e parcelas:** as etapas definem cobranças do contrato. A tarifa
  fixa de boleto vale por cobrança; as parcelas do cartão não multiplicam o
  número de cobranças. A versão guarda as tarifas usadas na assinatura.
- **Resumo financeiro:** `scripts/payments/calculation-summary.js`, em
  `estimate`, `summarize` e `paymentBreakdown`, compartilha os cálculos entre
  a prévia do contrato e o painel. Planos antigos preservam a tarifa salva.
  O resumo do contrato separa a tarifa simulada do gateway da comissão do
  Bate e Volta e informa quem assume a tarifa. Não há integração financeira real.
- **Valores e datas:** `scripts/payments/calculations.js`, em `percentage`,
  `split`, `money` e `addDays`.
- **Planos e parcelas:** `scripts/payments/plans.js`, em `validate` e
  `schedule`. Campos do editor em `scripts/payments/plan-editor.js`.
- **Valores por etapa:** `stageAmounts` calcula os valores sobre o total do
  contrato. `updateStageAmounts` atualiza cada linha e o saldo distribuído.
  O visual fica em `styles/payments.css`.
- **Simulação de ações:** `scripts/payments/simulation.js`, em `create` e
  `apply`. Resumos em `scripts/payments/calculation-summary.js`.
- **Histórico e anexos:** `scripts/payments/payment-history.js` e
  `scripts/payments/store.js`, em `save` e `attach`.
- **Tela:** `pages/pagamentos.html`, `styles/payments.css` e
  `scripts/payments/payment-ui.js`, em `render` e `act`.

### Servidor e testes

- **Servidor local e porta:** `server/server.cjs`, em `serveFile` e
  `isLocalRequest`. A porta padrão é 4173.
- **Rota antiga de contrato:** `server/contracts/service.cjs`, em
  `createContractService` e `generateDraft`. A geração externa está desativada.
- **Testes:** `tests/accounts.test.cjs`, `tests/chat-safety.test.cjs`,
  `tests/proposals.test.cjs` e `tests/payments.test.cjs`.
- **Teste visual de rolagem:** execute `node tools/check-chat-scrolling.cjs`
  com Node.js 22 ou superior e Edge instalado. A variável `EDGE_PATH` permite
  informar outro caminho do Edge.

## Perfis e oportunidades empresariais

- **Cadastro:** `scripts/accounts/store.js` chama `CompanyProfiles.ensure` após cadastrar ou entrar. O CNPJ identifica o perfil e evita duplicação. A personalização é opcional.
- **Cabeçalho:** `scripts/profiles/header.js` adiciona o atalho de perfil. Sem conta, ele leva ao acesso. O bate-papo continua disponível diretamente.
- **Página:** `pages/perfil-empresa.html` e `scripts/profiles/page.js` organizam as abas, o editor e a autorização individual de serviços e valores.
- **Banners e temas:** os modelos estão em `assets/profile-*.svg`. Os estilos ficam em `styles/profiles.css` e usam as cores de `styles/theme.css`.
- **Exemplos:** `scripts/profiles/demo.js` contém as descrições, serviços, notas e valores fictícios de Atlas Logística e Arco Facilities. A marca da Arco fica em `assets/arco-facilities.svg`.
- **Notas:** `scripts/profiles/core.js` calcula a média de 0 a 5, a distribuição e os dias quando a data de início foi registrada. Sem notas, aparece “Sem avaliações”.
- **Indicadores:** `scripts/profiles/metrics.js` mostra média, quantidade de avaliações, soma das estrelas, serviços, clientes e tempo médio registrado. O prazo estimado é opcional, informado na edição e salvo em `scripts/profiles/store.js`.
- **Logos:** `styles/styles.css` padroniza as molduras das marcas. `styles/profiles.css` aplica o recorte central quadrado e as bordas arredondadas ao perfil e à comparação.
- **Layout do perfil:** `pages/perfil-empresa.html` distribui desempenho, serviços e informações em cartões. `scripts/profiles/page.js` mantém os comentários na aba Avaliações. `styles/profiles.css` organiza as colunas e a versão móvel.
- **Atalho de perfil:** `scripts/profiles/header.js` cria o ícone de pessoa no cabeçalho de todas as páginas.
- **Divulgação:** em `scripts/profiles/page.js`, cada serviço tem opções de mostrar tempo e valor. `store.js` salva as escolhas e `insights.js` remove os dados não autorizados antes de renderizar. `styles/profiles.css` estiliza os indicadores e o contorno da marca.
- **Rolagem da página inicial:** `styles/scrollbars.css` define as cores azuis da barra horizontal de categorias em ambos os temas.
- **Histórico:** `scripts/profiles/insights.js` reúne apenas conclusões e avaliações válidas. O serviço e o preço ficam privados até a autorização da prestadora. Exemplos fictícios são identificados. A data de início pode ser informada ao concluir em `scripts/reviews/ui.js`.
- **Pendências:** `scripts/reviews/store.js` exige conclusão registrada e identifica a executora selecionada pela conta. `scripts/reviews/ui.js` mostra o aviso apenas para essa empresa. Quem publica já avalia ao concluir.
- **Links:** `scripts/profiles/links.js` monta os atalhos para perfis nos cartões, rankings e bate-papos.
- **Oportunidades:** `scripts/profiles/recommendations.js` filtra por interesses e região. `opportunities-ui.js` mostra as sugestões na busca e avisa sobre novidades sem repetir. O aviso depende de o site estar aberto.
- **Comparação:** `scripts/profiles/compare.js` compara até três propostas. Valor e prazo podem ser informados na oferta. O histórico mostra apenas dados autorizados.
- **Persistência:** `scripts/profiles/store.js` guarda preferências e autorizações no navegador. A beta não sincroniza dados entre dispositivos e não substitui autenticação de produção.
- **Desempenho:** o índice é reutilizado até os dados mudarem. Os banners são SVG locais e os módulos não usam bibliotecas externas ou consultas periódicas.
- **Testes:** execute `node --test` e `node tools/check-company-profiles.cjs` com Edge e Node.js 22 ou superior. O teste de escala cria 5.000 serviços fictícios.

## Central da Empresa

- **Entrada:** `scripts/header-navigation.js` cria o atalho no cabeçalho.
  `pages/central-empresa.html` verifica a sessão antes de mostrar os dados.
  O acesso existente retorna à central quando recebe `destino=central`.
- **Dados:** `scripts/company-center/data.js` relaciona publicações, propostas,
  conversas e contratos à empresa conectada. `sameCompany` compara CNPJs e
  aceita o nome em registros antigos sem CNPJ. `unread` conta mensagens
  recebidas ainda não lidas pelo papel correspondente.
- **Financeiro:** `paymentKey` localiza a versão assinada da simulação.
  `build` usa os cálculos de `scripts/payments/` sem criar pagamentos.
  Valores de contratos antigos incompatíveis ficam indisponíveis.
- **Interface:** `scripts/company-center/page.js` carrega os dados e monta
  visão geral, oportunidades, problemas, contratos e financeiro. `render`
  controla a navegação pelo endereço. Os filtros atualizam só a lista.
- **Aparência:** `styles/company-center.css` define as superfícies neutras,
  a navegação lateral, o seletor móvel e as transições leves. Os acentos e
  os temas vêm do site. A preferência por movimento reduzido é respeitada.
- **Limites:** a sessão e os dados são locais à beta. A proteção de dados
  entre empresas em produção exige autenticação e autorização no servidor.
- **Testes:** execute `node --test` e
  `node tools/check-company-center.cjs`. O teste de navegador usa Edge,
  uma sessão temporária e dados fictícios isolados.

## Índice de funções por arquivo

O número entre parênteses indica a linha nesta versão. Se o arquivo mudar,
procure pelo nome da função com Ctrl + F. Funções internas também aparecem.

### scripts/accounts/access.js

- `setMode` (18), `showAccount` (48), `readLogo` (60)

### scripts/accounts/form-security.js

- `initialize` (5), `showPassword` (13), `setSignupMode` (24)

### scripts/accounts/store.js

- `digits` (18), `formatCnpj` (22), `readAccounts` (30), `toHex` (38)
- `derivePassword` (43), `publicAccount` (60), `startDemo` (71), `startSession` (76)
- `register` (80), `login` (112), `current` (123), `logout` (133)

### scripts/app.js

- `assetUrl` (5), `pageUrl` (8), `loadCases` (208), `saveCases` (225)
- `confirmPublicationDeletion` (239), `esc` (266), `initials` (278), `formatDate` (285)
- `statusSvg` (294), `statusLabel` (299), `logoHtml` (302), `statusHtml` (310)
- `proposalsHtml` (314), `caseHtml` (346), `notify` (396), `compressLogo` (406)
- `clearLogoPreview` (451), `setLogoPickerLabel` (458), `previewLogo` (463), `resetLogo` (488)
- `formatCnpj` (496), `setupCnpjInput` (508), `setupCnpj` (541), `checkCnpj` (546)
- `initShared` (557), `renderHomeCases` (617), `initHome` (648), `initComplaint` (670)
- `initMarket` (814), `renderMarket` (855), `initMine` (887), `renderMine` (948)
- `initRankings` (964), `initOffer` (979), `buildCompanyCatalog` (1061), `companyDirectoryRow` (1135)
- `initCompanies` (1142), `renderCompanies` (1172), `initResolve` (1187), `saveServiceReview` (1195)
- `notify` (1231)

### scripts/case-expansion.js

- `needsExpansion` (6), `updateClippedControls` (16), `prepareTextButtons` (37), `refreshCards` (57)
- `scheduleRefresh` (72), `prepareCard` (78), `findCards` (108)

### scripts/chat-audio.js

- `playChime` (17), `unlock` (29), `tone` (49), `play` (68)
- `unlockOnInteraction` (102)

### scripts/chat-layout.js

- `setLayout` (12)

### scripts/chat-safety-feedback.js

- `warningIcon` (6), `render` (15)

### scripts/chat-safety-ui.js

- `createDialog` (10), `open` (66), `formatBan` (76), `inspect` (83)
- `toolsFor` (94), `update` (114), `check` (163), `feedback` (194)

### scripts/chat-safety.js

- `normalize` (8), `containsPhone` (15), `validCnpj` (29), `digit` (31)
- `spelledDigits` (41), `containsContact` (51), `companyKey` (75), `isSigned` (83)
- `canShareContacts` (89), `contractPayment` (96), `activeBan` (102), `registerViolation` (107)
- `read` (117), `write` (122)

### scripts/chat.js

- `readConversations` (31), `saveConversations` (43), `currentPageRole` (55), `getCaseList` (68)
- `ensureConversation` (72), `getUnreadCount` (114), `getPeer` (122), `renderInbox` (136)
- `formatMessageTime` (218), `appendMessage` (227), `markConversationRead` (327), `animateThreadChange` (348)
- `renderActiveConversation` (370), `renderChatPage` (441), `sendMessage` (454), `setActiveRole` (500)
- `playNotificationSound` (519), `ensureNotificationStack` (523), `removeNotification` (534), `showNotification` (540)
- `receiveChatEvent` (605), `notifyStoredMessages` (640), `sendChatEvent` (673), `detectNewProposals` (686)
- `initChatPage` (724), `notifyUnreadOnLoad` (766)

### scripts/contracts/assistant.js

- `getConfig` (5), `generateDraft` (13)

### scripts/contracts/editor.js

- `showError` (15), `scheduleSignaturePreview` (98), `formatCnpj` (122), `today` (131)
- `flushAutosave` (138), `scheduleAutosave` (151), `clearAutosave` (158), `readData` (166)
- `readExtras` (193), `fillExtras` (206), `updateExtraVisibility` (218), `fillForm` (222)
- `feeRate` (240), `otherRole` (244), `isRecipient` (249), `needsFeeUpdate` (253)
- `usesLegacyFee` (257), `updateSummary` (262), `generateLocal` (293), `matchesSaved` (300)
- `updateActions` (308), `validate` (409), `confirmConsent` (435), `showSignatureError` (440)
- `collectSignature` (447), `renderSignatures` (462), `notifyOtherParty` (475), `sendReview` (514)
- `persist` (558)

### scripts/contracts/generation-ui.js

- `create` (5), `start` (18), `setMessage` (29), `finish` (33)

### scripts/contracts/pdf.js

- `pdfText` (15), `wrapText` (27), `drawSignature` (52), `makePages` (66)
- `nextPage` (71), `addLine` (77), `buildPdf` (115), `download` (143)

### scripts/contracts/pencil-sound.js

- `create` (8), `fadeTo` (23), `frame` (27), `play` (36)
- `start` (43), `move` (56), `stop` (67)

### scripts/contracts/review.js

- `create` (8), `zoom` (28), `renderHighlighted` (34), `renderReader` (51)
- `selectedRange` (56), `addPassage` (72), `renderPassages` (86), `commitSelection` (107)
- `scheduleSelection` (119)

### scripts/contracts/signature.js

- `createPad` (5), `point` (12), `redraw` (20), `finish` (55)

### scripts/contracts/store.js

- `readAll` (8), `get` (20), `save` (24), `removeForTest` (40)
- `statusLabel` (65), `archiveRevision` (72), `getRevision` (92), `calculateFee` (100)

### scripts/contracts/templates.js

- `formatMoney` (32), `formatDate` (39), `buildHeader` (46), `buildClauses` (59)
- `buildDraft` (107)

### scripts/company-center/data.js

- `sameCompany` (5), `unread` (13), `paymentKey` (21), `build` (25)

### scripts/company-center/page.js

- `element` (22), `link` (29), `read` (35), `load` (46)
- `heading` (68), `empty` (74), `sectionLink` (81), `chatLink` (85)
- `contractLink` (92), `overview` (100), `row` (146), `profileLink` (159)
- `opportunities` (164), `renderList` (183), `problems` (222)
- `contracts` (252), `finance` (292), `render` (333)

### scripts/header-navigation.js

- `closeMenus` (44), `updateChatLink` (75)

### scripts/home-experience.js

- `clampProgress` (24), `getDesktopProgress` (29), `getMobileProgress` (38), `renderJourney` (49)
- `scheduleJourneyUpdate` (73), `updateMotionPreference` (81), `observeJourney` (97)

### scripts/home-search-examples.js

- `stop` (26), `update` (34), `refresh` (54)

### scripts/interaction-feedback.js

- `findActionControl` (27), `showVisualFeedback` (39), `prepareAudioContext` (60), `playPlupSound` (75)
- `handleActionClick` (122)

### scripts/motion.js

- `animate` (7), `animateActionResult` (22)

### scripts/payments/calculation-summary.js

- `plannedFees` (7), `itemFees` (30), `summarize` (42), `paymentBreakdown` (82)
- `estimate` (92)

### scripts/payments/calculations.js

- `percentage` (5), `ratio` (10), `split` (16), `splitEqual` (29)
- `localDate` (35), `addDays` (40), `addMonths` (47), `money` (56)
- `dateLabel` (63)

### scripts/payments/payment-history.js

- `add` (5), `render` (9)

### scripts/payments/payment-status.js

- `label` (5), `serviceLabel` (18)

### scripts/payments/payment-ui.js

- `error` (21), `demoContract` (26), `showList` (40), `element` (86)
- `act` (94), `actionButton` (107), `renderMetrics` (123), `renderItems` (154)
- `renderActions` (208), `renderDocuments` (230), `render` (243), `actDocument` (267)

### scripts/payments/plan-editor.js

- `create` (9), `currentTariff` (34), `updateMethod` (42), `renderStages` (50)
- `updateStageAmounts` (116), `changed` (138), `updateVisibility` (142), `read` (152)
- `fill` (169), `preview` (190), `syncControls` (205), `setReadOnly` (217)

### scripts/payments/plans.js

- `defaults` (17), `normalize` (35), `validate` (41), `chargeAmounts` (98)
- `schedule` (117), `percentageOfTotal` (165), `validStagePercent` (169), `stageAmounts` (175)
- `summary` (187)

### scripts/payments/simulation.js

- `create` (9), `log` (33), `allowedPayment` (37), `apply` (44)

### scripts/payments/store.js

- `read` (8), `get` (18), `save` (23), `documents` (34)
- `attach` (38)

### scripts/proposals.js

- `list` (9), `conversationId` (14), `conversations` (19), `canAdd` (31)
- `add` (41), `toggleAccepted` (53)

### scripts/reviews/display.js

- `escape` (5), `stars` (11), `summary` (17)

### scripts/reviews/store.js

- `selectedOffer` (8), `makeReview` (12), `complete` (28), `addReview` (45)
- `restoreLegacy` (54), `entries` (63), `sameCompany` (76), `pending` (86)
- `ranking` (97)

### scripts/reviews/ui.js

- `currentRole` (11), `pending` (15), `createDialog` (19), `open` (75)
- `submit` (106), `renderReminder` (123), `renderPage` (149), `renderRankings` (175)
- `renderHome` (188), `render` (202), `init` (210)

### scripts/theme.js

- `readSavedTheme` (19), `updateThemeButtons` (30), `applyTheme` (50), `setTransitionOrigin` (74)
- `fallbackTransition` (89), `finish` (98), `animateTheme` (116), `runRequestedTheme` (149)
- `requestThemeChange` (161), `prepareThemeIcon` (169), `connectThemeButtons` (180)
- `syncThemeAcrossTabs` (194)

### server/contracts/service.cjs

- `createContractService` (6), `generateDraft` (7)

### server/server.cjs

- `sendJson` (20), `isLocalRequest` (32), `serveFile` (39)

### scripts/payments/tariffs.js

- `quote` (7), `label` (22), `description` (28)

### scripts/contracts/draft-cache.js

- `key` (5), `read` (9), `write` (20), `clear` (35)

### scripts/contracts/terms-options.js

- `clauses` (10)

### scripts/contracts/signature-preview.js

- `render` (5)


### scripts/profiles/compare.js

- `rows` (5), `money` (22), `open` (28)

### scripts/profiles/core.js

- `normalize` (5), `identity` (10), `matches` (15), `reputation` (24)
- `elapsedDays` (34), `estimatedDays` (42)

### scripts/profiles/header.js

- `initialize` (5)

### scripts/profiles/insights.js

- `invalidate` (8), `build` (10), `register` (14), `find` (48)
- `index` (98), `publicServices` (110)

### scripts/profiles/links.js

- `escape` (7), `url` (13), `link` (22), `logo` (28)

### scripts/profiles/opportunities-ui.js

- `matches` (5), `initialize` (13), `render` (35), `notifyNew` (51)

### scripts/profiles/page.js

- `stars` (15), `date` (22), `money` (27), `chatUrl` (33)
- `serviceFacts` (53), `serviceCards` (65), `reviewCards` (75), `renderSidebar` (88)
- `renderTab` (98), `render` (126), `edit` (168)

### scripts/profiles/recommendations.js

- `recommend` (5)

### scripts/profiles/store.js

- `read` (8), `write` (15), `ensure` (22), `get` (38)
- `save` (41), `discloseMany` (72), `unseen` (91)

### scripts/profiles/demo.js

- `service` (29)

### scripts/profiles/metrics.js

- `number` (13), `render` (18)

