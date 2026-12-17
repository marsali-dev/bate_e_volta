# Comece aqui Indiano Marsali

Marsali, este é o mapa rápido do Bate e Volta. A ideia é facilitar a
localização dos arquivos para você analisar e melhorar a beta.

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
| Cadastro e login | `scripts/accounts/` e `pages/acesso.html` |
| Propostas e bate-papo | `scripts/proposals.js` e `scripts/chat.js` |
| Contratos e assinaturas | `scripts/contracts/` |
| Pagamentos simulados | `scripts/payments/` |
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
- **Menus e atalho do bate-papo:** `scripts/header-navigation.js`, em
  `closeMenus` e `updateChatLink`. Estilos em `styles/header-navigation.css`.
- **Som e resposta visual dos cliques:** `scripts/interaction-feedback.js`,
  em `playPlupSound`, `showVisualFeedback` e `handleActionClick`.
  Visual em `styles/interaction-feedback.css`.

### Problemas, setores e empresas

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
- **Bloqueio de contatos:** `containsContact` e `registerViolation` em
  `scripts/chat-safety.js`. Avisos e diálogo em
  `scripts/chat-safety-ui.js` e `scripts/chat-safety-feedback.js`.
  Estilos em `styles/chat-safety.css`.

### Contratos

- **Tela e estilos:** `pages/contrato.html` e `styles/contracts.css`.
- **Formulário e ações:** `scripts/contracts/editor.js`. Procure
  `readData`, `fillForm`, `validate`, `persist`, `sendReview` e
  `updateActions`.
- **Modelos e cláusulas:** `scripts/contracts/templates.js`, em
  `buildClauses` e `buildDraft`. O botão de geração demonstrativa usa
  `generateDraft` em `scripts/contracts/assistant.js`.
- **Carregamento:** `scripts/contracts/generation-ui.js`, em `start` e
  `finish`.
- **Marcação e revisão:** `scripts/contracts/review.js`, em
  `selectedRange`, `commitSelection` e `renderHighlighted`.
- **Assinatura:** `scripts/contracts/signature.js`, em `createPad` e
  `readSignedPdf`. Som de lápis em `scripts/contracts/pencil-sound.js`.
- **Versões e exclusão de teste:** `scripts/contracts/store.js`, em
  `save`, `getRevision` e `removeForTest`.
- **PDF:** `scripts/contracts/pdf.js`, em `buildPdf` e `download`.

### Pagamentos simulados

- **Comissão e limites:** `scripts/payments/config.js`. `commissionBps: 500`
  representa 5%.
- **Valores e datas:** `scripts/payments/calculations.js`, em `percentage`,
  `split`, `money` e `addDays`.
- **Planos e parcelas:** `scripts/payments/plans.js`, em `validate` e
  `schedule`. Campos do editor em `scripts/payments/plan-editor.js`.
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

## Índice de funções por arquivo

O número entre parênteses indica a linha nesta versão. Se o arquivo mudar,
procure pelo nome da função com Ctrl + F. Funções internas também aparecem.


### scripts/accounts/access.js

- `setMode` (17), `showAccount` (46), `readLogo` (57)

### scripts/accounts/form-security.js

- `initialize` (5), `showPassword` (13), `setSignupMode` (24)

### scripts/accounts/store.js

- `digits` (10), `formatCnpj` (14), `readAccounts` (22), `toHex` (30)
- `derivePassword` (35), `publicAccount` (52), `startSession` (62), `register` (66)
- `login` (95), `current` (105), `logout` (114)

### scripts/app.js

- `assetUrl` (5), `pageUrl` (8), `loadCases` (194), `saveCases` (214)
- `confirmPublicationDeletion` (227), `esc` (254), `initials` (266), `formatDate` (273)
- `statusSvg` (282), `statusLabel` (287), `logoHtml` (290), `statusHtml` (297)
- `proposalsHtml` (301), `caseHtml` (332), `notify` (381), `compressLogo` (391)
- `clearLogoPreview` (436), `setLogoPickerLabel` (443), `previewLogo` (448), `resetLogo` (473)
- `formatCnpj` (481), `setupCnpjInput` (493), `setupCnpj` (526), `checkCnpj` (531)
- `initShared` (542), `renderHomeCases` (602), `initHome` (633), `initComplaint` (655)
- `initMarket` (799), `renderMarket` (840), `initMine` (872), `renderMine` (933)
- `initRankings` (948), `initOffer` (963), `buildCompanyCatalog` (1043), `companyDirectoryRow` (1117)
- `initCompanies` (1124), `renderCompanies` (1154), `initResolve` (1169), `notify` (1183)

### scripts/chat-audio.js

- `playChime` (17), `unlock` (29), `tone` (49), `play` (68)
- `unlockOnInteraction` (102)

### scripts/chat-safety-feedback.js

- `render` (5)

### scripts/chat-safety-ui.js

- `createDialog` (10), `open` (49), `formatBan` (55), `inspect` (62)
- `bannerFor` (73), `update` (100), `check` (152), `feedback` (180)

### scripts/chat-safety.js

- `normalize` (8), `containsPhone` (15), `validCnpj` (29), `digit` (31)
- `spelledDigits` (41), `containsContact` (51), `companyKey` (75), `isSigned` (83)
- `activeBan` (88), `registerViolation` (93), `read` (103), `write` (108)

### scripts/chat.js

- `readConversations` (31), `saveConversations` (43), `currentPageRole` (55), `getCaseList` (68)
- `ensureConversation` (72), `getUnreadCount` (113), `getPeer` (121), `renderInbox` (133)
- `formatMessageTime` (204), `appendMessage` (213), `markConversationRead` (313), `animateThreadChange` (334)
- `renderActiveConversation` (356), `renderChatPage` (419), `sendMessage` (432), `setActiveRole` (478)
- `playNotificationSound` (495), `ensureNotificationStack` (499), `removeNotification` (510), `showNotification` (516)
- `receiveChatEvent` (581), `notifyStoredMessages` (616), `sendChatEvent` (649), `detectNewProposals` (662)
- `initChatPage` (699), `notifyUnreadOnLoad` (743)

### scripts/contracts/assistant.js

- `getConfig` (5), `generateDraft` (13)

### scripts/contracts/editor.js

- `showError` (14), `formatCnpj` (93), `today` (102), `readData` (108)
- `fillForm` (130), `feeRate` (149), `otherRole` (153), `isRecipient` (158)
- `needsFeeUpdate` (162), `usesLegacyFee` (166), `updateSummary` (171), `generateLocal` (192)
- `matchesSaved` (199), `updateActions` (207), `validate` (299), `confirmConsent` (317)
- `showSignatureError` (322), `collectSignature` (329), `renderSignatures` (343), `notifyOtherParty` (362)
- `sendReview` (401), `persist` (445)

### scripts/contracts/generation-ui.js

- `create` (5), `start` (18), `setMessage` (29), `finish` (33)

### scripts/contracts/pdf.js

- `pdfText` (15), `wrapText` (27), `drawSignature` (52), `makePages` (66)
- `nextPage` (71), `addLine` (77), `buildPdf` (106), `download` (134)

### scripts/contracts/pencil-sound.js

- `create` (8), `fadeTo` (23), `frame` (27), `play` (36)
- `start` (43), `move` (56), `stop` (67)

### scripts/contracts/review.js

- `create` (8), `zoom` (28), `renderHighlighted` (34), `renderReader` (51)
- `selectedRange` (56), `addPassage` (72), `renderPassages` (86), `commitSelection` (107)
- `scheduleSelection` (119)

### scripts/contracts/signature.js

- `createPad` (5), `point` (12), `redraw` (20), `finish` (55)
- `readSignedPdf` (87)

### scripts/contracts/store.js

- `readAll` (8), `get` (20), `save` (24), `removeForTest` (40)
- `statusLabel` (65), `archiveRevision` (72), `getRevision` (92), `calculateFee` (100)

### scripts/contracts/templates.js

- `formatMoney` (32), `formatDate` (39), `buildHeader` (46), `buildClauses` (58)
- `buildDraft` (98)

### scripts/header-navigation.js

- `closeMenus` (14), `updateChatLink` (45)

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

- `itemFees` (7), `summarize` (34), `paymentBreakdown` (68)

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
- `renderActions` (207), `renderDocuments` (229), `render` (242), `actDocument` (266)

### scripts/payments/plan-editor.js

- `create` (8), `renderStages` (20), `changed` (64), `updateVisibility` (68)
- `read` (78), `fill` (91), `preview` (105), `syncControls` (118)
- `setReadOnly` (130)

### scripts/payments/plans.js

- `defaults` (16), `normalize` (34), `validate` (38), `schedule` (83)
- `percentageOfTotal` (131), `summary` (135)

### scripts/payments/simulation.js

- `create` (9), `log` (30), `allowedPayment` (34), `apply` (41)

### scripts/payments/store.js

- `read` (8), `get` (18), `save` (23), `documents` (34)
- `attach` (38)

### scripts/proposals.js

- `list` (9), `conversationId` (14), `conversations` (19), `canAdd` (31)
- `add` (41), `toggleAccepted` (53)

### scripts/theme.js

- `readSavedTheme` (14), `updateThemeButtons` (25), `applyTheme` (45), `connectThemeButtons` (69)
- `syncThemeAcrossTabs` (85)

### server/contracts/service.cjs

- `createContractService` (6), `generateDraft` (7)

### server/server.cjs

- `sendJson` (20), `isLocalRequest` (32), `serveFile` (39)
