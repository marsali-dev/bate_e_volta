"use strict";

/* Teste local de rolagem com Edge em perfil temporário e dados fictícios. */
const { spawn } = require("node:child_process");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function freePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function main() {
  const temp = path.resolve(os.tmpdir());
  const profile = await fs.mkdtemp(path.join(temp, "bate-chat-scroll-"));
  const port = await freePort();
  const server = spawn(process.execPath, ["server/server.cjs"], {
    cwd: root, env: { ...process.env, PORT: String(port) },
    windowsHide: true, stdio: "ignore",
  });
  const browser = spawn(process.env.EDGE_PATH ||
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", [
    "--headless=new", "--disable-gpu", "--no-first-run",
    "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank",
  ], { windowsHide: true, stdio: "ignore" });
  let socket;

  try {
    let debugPort;
    for (let i = 0; i < 100 && !debugPort; i++) {
      try {
        debugPort = (await fs.readFile(path.join(profile, "DevToolsActivePort"), "utf8"))
          .split("\n")[0];
      } catch { await delay(100); }
    }
    if (!debugPort) throw new Error("Edge não iniciou. Confira EDGE_PATH.");
    const targets = await fetch("http://127.0.0.1:" + debugPort + "/json/list")
      .then(response => response.json());
    socket = new WebSocket(targets.find(target => target.type === "page").webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    });
    let id = 0;
    const pending = new Map();
    const errors = [];
    socket.addEventListener("message", event => {
      const message = JSON.parse(event.data);
      if (message.method === "Runtime.exceptionThrown") errors.push(message.params);
      const task = pending.get(message.id);
      if (!task) return;
      pending.delete(message.id);
      if (message.error) task.reject(new Error(message.error.message));
      else task.resolve(message.result);
    });
    function command(method, params = {}) {
      const request = ++id;
      return new Promise((resolve, reject) => {
        pending.set(request, { resolve, reject });
        socket.send(JSON.stringify({ id: request, method, params }));
      });
    }
    async function evaluate(expression) {
      const result = await command("Runtime.evaluate", {
        expression, returnByValue: true, awaitPromise: true,
      });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
      return result.result.value;
    }
    let navigation = 0;
    async function open(route) {
      const url = "http://127.0.0.1:" + port + route +
        (route.includes("?") ? "&" : "?") + "test=" + (++navigation);
      await command("Page.navigate", { url });
      for (let i = 0; i < 100; i++) {
        await delay(100);
        try {
          if (await evaluate("location.search.includes('test=" + navigation +
            "') && document.readyState === 'complete'")) return;
        } catch {}
      }
      throw new Error("Página não carregou: " + route);
    }
    async function wheel(selector) {
      const point = await evaluate(`(() => {
        const element = document.querySelector(${JSON.stringify(selector)});
        element.scrollIntoView({ block: "center", behavior: "instant" });
        element.scrollTop = 0;
        const rect = element.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      })()`);
      await command("Input.dispatchMouseEvent", {
        type: "mouseWheel", ...point, deltaX: 0, deltaY: 320,
      });
      await delay(250);
      assert.ok(await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollTop > 0`),
        "A área deve rolar: " + selector);
    }

    await command("Runtime.enable");
    await command("Page.enable");
    await open("/");
    // Dados isolados no perfil temporário, sem alterar o navegador do usuário.
    await evaluate(`(() => {
      const cases = [];
      const chats = {};
      const agreements = {};
      for (let i = 0; i < 30; i++) {
        const id = "scroll-" + i;
        cases.push({
          id, company: "Empresa " + i, title: "Problema " + i,
          category: "Tecnologia", description: "Descrição de teste",
          date: "2099-01-01T00:00:00Z", status: "progress", mine: true,
          offer: { supplier: "Prestadora " + i, service: "Tecnologia", proposal: "Proposta" }
        });
        chats[id] = { caseId: id, messages: Array.from({ length: 80 }, (_, n) => ({
          id: id + "-" + n, senderRole: "proponente", senderName: "Prestadora",
          text: "Mensagem de teste " + n, sentAt: "2026-12-17T12:00:00Z",
          readBy: ["publicador", "proponente"]
        })) };
        agreements[id] = { publicador: true, proponente: true };
      }
      localStorage.setItem("bate-volta-final-v1", JSON.stringify(cases));
      localStorage.setItem("bate-volta-conversations-v1", JSON.stringify(chats));
      localStorage.setItem("bate-volta-chat-safety-v1", JSON.stringify({ agreements, bans: {} }));
    })()`);

    // O aviso exige leitura confirmada no primeiro acesso e reaparece em uma tentativa.
    await evaluate(`(() => {
      const key = "bate-volta-chat-safety-v1";
      const state = JSON.parse(localStorage.getItem(key));
      delete state.agreements["scroll-0"].publicador;
      localStorage.setItem(key, JSON.stringify(state));
    })()`);
    await open("/pages/conversas.html?perfil=publicador&id=scroll-0");
    assert.equal(await evaluate("document.querySelector('.chat-safety-dialog')?.open"), true);
    assert.equal(await evaluate("!!document.querySelector('.chat-safety-dialog .safety-warning-icon svg')"), true);
    assert.equal(await evaluate("document.querySelector('[data-safety-agree]').disabled"), true);
    await evaluate("document.querySelector('[data-safety-ack]').click(); document.querySelector('[data-safety-agree]').click()");
    assert.equal(await evaluate("document.querySelector('.chat-safety-dialog').open"), false);
    assert.equal(await evaluate("document.querySelector('.chat-safety-tools').hidden"), true);
    assert.equal(await evaluate("document.querySelector('[data-contract-label]').textContent"),
      "Formar contrato e fechar negócio");
    assert.equal(await evaluate(`getComputedStyle(
      document.querySelector('[data-contract-link] .chat-contract-icon')
    ).backgroundImage.includes('contract-agreement-light.png')`), true);
    // Prévia opcional do ícone real em tamanho de uso e ampliado.
    if (process.env.CONTRACT_ICON_PREVIEW) {
      await evaluate(`(() => {
        const overlay = document.createElement('div');
        overlay.id = 'contract-icon-preview';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;' +
          'align-items:center;justify-content:center;gap:32px;background:#202631;color:#8E85F0';
        for (const theme of ['light', 'dark']) {
          for (const size of [22, 100]) {
            const copy = document.createElement('span');
            const image = new URL('../assets/contract-agreement-' + theme + '.png', location.href);
            copy.style.cssText = 'display:block;width:' + size + 'px;height:' + size +
              'px;background:' + (theme === 'light' ? '#5148b8' : '#8e85f0') +
              ' url(' + image.href + ') center / contain no-repeat';
            overlay.append(copy);
          }
        }
        document.body.append(overlay);
      })()`);
      const preview = await command("Page.captureScreenshot", { format: "png" });
      await fs.writeFile(process.env.CONTRACT_ICON_PREVIEW, Buffer.from(preview.data, "base64"));
      await evaluate("document.querySelector('#contract-icon-preview').remove()");
    }
    assert.equal(await evaluate(`Boolean(document.querySelector(".chat-messages")
      .compareDocumentPosition(document.querySelector(".chat-contract-action")) &
      Node.DOCUMENT_POSITION_FOLLOWING)`), true, "O contrato fica abaixo do histórico.");
    await evaluate(`(() => {
      const form = document.querySelector("[data-chat-form]");
      form.elements.message.value = "teste@example.com";
      form.requestSubmit();
    })()`);
    assert.equal(await evaluate("!!document.querySelector('.chat-safety-feedback.is-violation .safety-error-face svg')"), true);
    await open("/pages/conversas.html?perfil=publicador&id=scroll-0");
    assert.equal(await evaluate("document.querySelector('.chat-safety-dialog')?.open || false"), false);

    // O seletor de teste deve alternar os dois lados também na tela de publicações.
    for (const route of [
      "/pages/conversas.html?perfil=publicador&id=scroll-0",
      "/pages/minhas-publicacoes.html?aba=chat&conversa=scroll-0",
    ]) {
      await open(route);
      if (route.includes("minhas-publicacoes")) {
        await evaluate("document.querySelector('[data-mine-view=chat]').click()");
      }
      for (const role of ["proponente", "publicador"]) {
        await evaluate(`(() => {
          const picker = document.querySelector("[data-chat-profile]");
          picker.value = "${role}";
          picker.dispatchEvent(new Event("change", { bubbles: true }));
        })()`);
        assert.equal(await evaluate("new URL(location.href).searchParams.get('perfil')"), role);
        assert.equal(await evaluate("document.querySelector('[data-chat-profile]').value"), role);
      }
      assert.ok(await evaluate("document.querySelector('.chat-contract-button').getBoundingClientRect().height <= 44"));
    }

    for (const viewport of [
      { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false },
      { width: 987, height: 843, deviceScaleFactor: 1, mobile: false },
      { width: 390, height: 844, deviceScaleFactor: 1, mobile: true },
    ]) {
      await command("Emulation.setDeviceMetricsOverride", viewport);
      for (const route of [
        "/pages/conversas.html?perfil=publicador&id=scroll-0",
        "/pages/minhas-publicacoes.html?aba=chat&conversa=scroll-0",
      ]) {
        await open(route);
        if (route.includes("minhas-publicacoes")) {
          await evaluate("document.querySelector('[data-mine-view=chat]').click()");
        }
        for (const theme of ["light", "dark"]) {
          await evaluate(`if (document.documentElement.dataset.theme !== "${theme}")
            document.querySelector("[data-theme-toggle]").click()`);
          // A rolagem por mouse deve ser testada após o snapshot do tema desaparecer.
          for (let i = 0; i < 40; i++) {
            if (await evaluate(`document.documentElement.dataset.theme === "${theme}" &&
              !document.documentElement.classList.contains("theme-transition-active")`)) break;
            await delay(50);
          }
          assert.equal(await evaluate("!!document.querySelector('[data-safety-sound]')"), false);
          assert.equal(await evaluate("document.documentElement.scrollWidth > innerWidth"), false);
          assert.equal(await evaluate(`getComputedStyle(document.querySelector('.chat-contract-icon'))
            .backgroundImage.includes('contract-agreement-${theme}.png')`), true);
          assert.equal(await evaluate(`getComputedStyle(
            document.querySelector('.chat-messages'), '::-webkit-scrollbar'
          ).width`), "10px", "O histórico deve usar a barra personalizada.");
          assert.ok(await evaluate("document.querySelector('.chat-messages').clientHeight >= 220"),
            "O histórico deve ter espaço de leitura.");
          await evaluate("document.querySelector('[data-chat-layout-option=focus]').click()");
          assert.equal(await evaluate("getComputedStyle(document.querySelector('.chat-sidebar')).display"), "none");
          assert.equal(await evaluate("document.querySelector('[data-chat-layout-option=focus]').getAttribute('aria-pressed')"), "true");
          await evaluate("document.querySelector('[data-chat-layout-option=split]').click()");
          assert.notEqual(await evaluate("getComputedStyle(document.querySelector('.chat-sidebar')).display"), "none");
          if (process.env.CHAT_PREVIEW_DIR && viewport.width === 987 && route.includes("conversas")) {
            await evaluate("document.querySelector('.chat-workspace').scrollIntoView({block:'center',behavior:'instant'})");
            const image = await command("Page.captureScreenshot", { format: "png" });
            await fs.writeFile(path.join(process.env.CHAT_PREVIEW_DIR, "chat-" + theme + ".png"),
              Buffer.from(image.data, "base64"));
          }
          assert.equal(await evaluate(`(() => {
            const list = document.querySelector(".chat-list");
            const workspace = document.querySelector(".chat-workspace");
            const height = workspace.clientHeight;
            const extra = list.firstElementChild.cloneNode(true);
            list.append(extra);
            const unchanged = workspace.clientHeight === height;
            extra.remove();
            return unchanged && list.scrollHeight > list.clientHeight;
          })()`), true, "A lista não deve aumentar a área do bate-papo.");
          await wheel(".chat-list");
          await wheel(".chat-messages");
          const before = await evaluate("document.querySelector('.chat-messages').scrollTop");
          await evaluate("renderChatPage()");
          const after = await evaluate("document.querySelector('.chat-messages').scrollTop");
          assert.ok(Math.abs(before - after) < 3, "A leitura deve manter a posição.");
          await evaluate("window.scrollTo({ top: 0, behavior: 'instant' })");
          await command("Input.dispatchMouseEvent", {
            type: "mouseWheel", x: 2, y: Math.floor(viewport.height / 2),
            deltaX: 0, deltaY: 320,
          });
          await delay(250);
          assert.ok(await evaluate("window.scrollY > 0"), "A página deve rolar fora do bate-papo.");
        }
      }
    }
    // Textos longos em ambos os lados não alteram a lista até a expansão.
    await evaluate(`(() => {
      const key = 'bate-volta-final-v1';
      const cases = JSON.parse(localStorage.getItem(key));
      cases[0].description = 'Descrição longa do problema. '.repeat(80);
      cases[0].offer.proposal = 'Descrição longa da solução. '.repeat(80);
      localStorage.setItem(key, JSON.stringify(cases));
    })()`);
    for (const width of [1280, 390]) {
      await command("Emulation.setDeviceMetricsOverride", {
        width, height: 900, deviceScaleFactor: 1, mobile: width < 700,
      });
      for (const route of ["/pages/buscar-solucoes.html", "/pages/minhas-publicacoes.html"]) {
        await open(route);
        await delay(300);
        const initial = await evaluate(`(() => {
          const cards = [...document.querySelectorAll('.case-card[data-case-compact]')];
          const card = cards.find(item => item.querySelector('.case-expand-button:not([hidden])'));
          return { count: cards.length, heights: cards.map(item => item.offsetHeight),
            id: card?.id, height: card?.offsetHeight };
        })()`);
        assert.ok(initial.count >= 2 && initial.id, "O texto longo deve oferecer leitura.");
        assert.equal(new Set(initial.heights).size, 1, "Os cartões devem ter altura uniforme.");
        assert.equal(await evaluate(`(() => {
          const card = document.getElementById(${JSON.stringify(initial.id)});
          return !!card.querySelector('.case-description + .case-text-expand:not([hidden])') &&
            !!card.querySelector('.proposal-row p + .case-text-expand:not([hidden])');
        })()`), true, "Problema e proposta devem ter leitura independente visível.");
        await evaluate(`document.getElementById(${JSON.stringify(initial.id)})
          .querySelector('.case-description + .case-text-expand').click()`);
        assert.ok(await evaluate(`document.getElementById(${JSON.stringify(initial.id)})
          .classList.contains('is-expanded')`));
        await evaluate(`document.getElementById(${JSON.stringify(initial.id)})
          .querySelector('.case-description + .case-text-expand').click()`);
        if (process.env.CASE_PREVIEW_DIR && route.includes("buscar-solucoes")) {
          await evaluate(`document.getElementById(${JSON.stringify(initial.id)})
            .scrollIntoView({ block: 'center', behavior: 'instant' })`);
          const preview = await command("Page.captureScreenshot", { format: "png" });
          await fs.writeFile(path.join(process.env.CASE_PREVIEW_DIR, "cases-" + width + ".png"),
            Buffer.from(preview.data, "base64"));
        }
        await evaluate(`document.getElementById(${JSON.stringify(initial.id)})
          .querySelector('.case-expand-button').click()`);
        assert.ok(await evaluate(`document.getElementById(${JSON.stringify(initial.id)})
          .offsetHeight > ${initial.height}`), "Ler mais deve expandir o cartão.");
        await evaluate(`document.getElementById(${JSON.stringify(initial.id)})
          .querySelector('.case-expand-button').click()`);
        assert.equal(await evaluate(`document.getElementById(${JSON.stringify(initial.id)}).offsetHeight`),
          initial.height, "Voltar deve restaurar a altura.");
      }
    }
    // Conclusão com nota obrigatória e avaliação da outra empresa.
    await open("/pages/minhas-publicacoes.html");
    await evaluate("document.querySelector('[data-resolve=scroll-0]').click()");
    assert.equal(await evaluate("document.querySelector('.service-review-dialog').open"), true);
    if (process.env.CASE_PREVIEW_DIR) {
      const preview = await command("Page.captureScreenshot", { format: "png" });
      await fs.writeFile(path.join(process.env.CASE_PREVIEW_DIR, "review-dialog.png"),
        Buffer.from(preview.data, "base64"));
    }
    assert.equal(await evaluate("document.querySelector('.service-review-dialog form').checkValidity()"), false);
    await evaluate(`(() => {
      const form = document.querySelector('.service-review-dialog form');
      form.querySelector('[name=rating][value="5"]').click();
      form.elements.comment.value = 'Serviço concluído no prazo.';
      form.requestSubmit();
    })()`);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('bate-volta-final-v1'))
      .find(item => item.id === 'scroll-0').completion.reviews.publicador.rating`), 5);
    assert.equal(await evaluate("!!document.querySelector('.review-reminder')"), false);
    await evaluate(`BateVoltaAccount.register({name:'Prestadora 0', cnpj:'12345678000190',
      email:'prestadora@example.com', password:'senha-segura'})`);
    await open("/pages/avaliacoes.html?perfil=proponente");
    assert.equal(await evaluate("!!document.querySelector('.review-reminder')"), true);
    await evaluate("document.querySelector('[data-review-open=scroll-0]').click()");
    await evaluate(`(() => {
      const form = document.querySelector('.service-review-dialog form');
      form.querySelector('[name=rating][value="3"]').click();
      form.requestSubmit();
    })()`);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('bate-volta-final-v1'))
      .find(item => item.id === 'scroll-0').completion.reviews.proponente.rating`), 3);
    assert.equal(await evaluate("!!document.querySelector('.review-reminder')"), false);
    await evaluate("BateVoltaAccount.logout()");
    await open("/pages/rankings.html");
    assert.ok(await evaluate("document.querySelector('[data-review-rank-best]').children.length > 0"));
    assert.ok(await evaluate("document.querySelector('[data-review-rank-worst]').children.length > 0"));

    // A assinatura sozinha não libera contatos; a quitação simulada libera.
    await open("/pages/conversas.html?perfil=publicador&id=scroll-29");
    assert.equal(await evaluate(`(() => {
      const record = { id: 'scroll-29', company: 'Empresa 29' };
      const contract = { status: 'closed', instanceId: 'test-contact', revision: 1,
        signatures: { publicador: {}, proponente: {} } };
      localStorage.setItem(ContractStore.key, JSON.stringify({ [record.id]: contract }));
      const blocked = !ChatSafetyUi.check(record, 'publicador', 'teste@exemplo.com').allowed;
      PaymentStore.save(record.id + ':test-contact:1', {
        items: [{ amount: 100, paid: 100, refunded: 0 }],
      }, 0);
      return blocked && ChatSafetyUi.check(record, 'publicador', 'teste@exemplo.com').allowed;
    })()`), true);

    // O resumo fica ao lado e acompanha a rolagem no computador.
    for (const width of [1280, 987, 760, 390]) {
      await command("Emulation.setDeviceMetricsOverride", {
        width, height: 800, deviceScaleFactor: 1, mobile: width < 700,
      });
      await open("/pages/contrato.html?id=scroll-1&perfil=publicador");
      assert.equal(await evaluate(`Boolean(document.querySelector('.signature-canvas')) &&
        !document.querySelector('[name=signedPdf], [data-upload-signature], [name=signatureMode]') &&
        !window.ContractSignatures.readSignedPdf`), true,
      "A assinatura deve aceitar somente desenho no site.");
      const layout = await evaluate(`(() => {
        const editor = document.querySelector('.contract-editor');
        const summary = document.querySelector('.contract-summary');
        const left = editor.getBoundingClientRect();
        const right = summary.getBoundingClientRect();
        return { position: getComputedStyle(summary).position,
          beside: right.left >= left.right - 1,
          below: right.top >= left.bottom - 1,
          overflow: document.documentElement.scrollWidth > innerWidth };
      })()`);
      assert.equal(layout.overflow, false, "Sem rolagem horizontal no contrato.");
      assert.equal(layout.position, width > 720 ? "sticky" : "static");
      assert.equal(width > 720 ? layout.beside : layout.below, true);
      if (width > 720) {
        const top = await evaluate(`(() => {
          window.scrollTo({ top: 600, behavior: 'instant' });
          return document.querySelector('.contract-summary').getBoundingClientRect().top;
        })()`);
        assert.ok(top >= 68 && top <= 90, "O resumo acompanha a rolagem abaixo do cabeçalho.");
      }
    }

    // As etapas calculam valores sobre o total enquanto os campos são editados.
    await open("/pages/contrato.html?id=scroll-1&perfil=publicador");
    const stages = await evaluate(`(() => {
      const amount = document.querySelector('[name=amount]');
      amount.value = '20000';
      amount.dispatchEvent(new Event('input', { bubbles: true }));
      const mode = document.querySelector('[data-plan-mode]');
      mode.value = 'stages';
      mode.dispatchEvent(new Event('change', { bubbles: true }));
      const rows = () => [...document.querySelectorAll('.payment-stage-row')];
      const first = rows()[0].querySelector('[data-stage-amount]').textContent;
      const second = rows()[1].querySelector('input[type=number]');
      second.value = '35';
      second.dispatchEvent(new Event('input', { bubbles: true }));
      const over = document.querySelector('[data-stage-balance-label]').textContent;
      rows()[3].querySelector('button').click();
      const third = rows()[2].querySelector('input[type=number]');
      third.value = '40';
      third.dispatchEvent(new Event('input', { bubbles: true }));
      return { first, over, count: rows().length,
        allocated: document.querySelector('[data-stage-allocated]').textContent,
        balance: document.querySelector('[data-stage-balance]').textContent };
    })()`);
    assert.ok(stages.first.includes("5.000,00"));
    assert.equal(stages.over, "Excedente");
    assert.equal(stages.count, 3);
    assert.ok(stages.allocated.includes("20.000,00") && stages.allocated.includes("100%"));
    assert.ok(stages.balance.includes("0,00") && stages.balance.includes("0%"));

    // A tarifa segue o método e o número de parcelas, sem campo editável de taxa.
    const fees = await evaluate(`(() => {
      const select = (selector, value) => {
        const input = document.querySelector(selector);
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const text = (selector) => document.querySelector(selector).textContent;
      select('[data-plan-method]', 'boleto');
      const boleto = text('[data-summary-method-fee]');
      select('[data-plan-method]', 'credit');
      select('[data-card-count]', '3');
      select('[data-plan-payer]', 'client');
      return { boleto, fee: text('[data-summary-method-fee]'),
        client: text('[data-summary-client-total]'), net: text('[data-summary-total]'),
        note: text('[data-tariff-note]'),
        manual: !!document.querySelector('[data-plan-tariff]'),
        draft: document.querySelector('[name=text]').value };
    })()`);
    assert.ok(fees.boleto.includes("6,00"));
    assert.ok(fees.fee.includes("900,00"));
    assert.ok(fees.client.includes("20.900,00"));
    assert.ok(fees.net.includes("19.000,00"));
    assert.ok(fees.note.includes("4,5%"));
    assert.equal(fees.manual, false);
    assert.ok(fees.draft.includes("Cartão de crédito · 3x"));
    if (process.env.PAYMENT_PREVIEW_DIR) {
      for (const width of [1280, 390]) {
        await command("Emulation.setDeviceMetricsOverride", {
          width, height: 850, deviceScaleFactor: 1, mobile: width < 700,
        });
        for (const theme of ["light", "dark"]) {
          await evaluate(`document.documentElement.dataset.theme = '${theme}';
            document.querySelector('[data-plan-editor]').scrollIntoView({block:'start',behavior:'instant'})`);
          await delay(200);
          const preview = await command("Page.captureScreenshot", { format: "png" });
          await fs.writeFile(path.join(process.env.PAYMENT_PREVIEW_DIR, `payment-${width}-${theme}.png`),
            Buffer.from(preview.data, "base64"));
        }
      }
    }

    // As duas empresas leem a mesma tarifa antes de assinar a versão.
    await command("Emulation.setDeviceMetricsOverride", {
      width: 1280, height: 850, deviceScaleFactor: 1, mobile: false,
    });
    async function drawSignature() {
      const point = await evaluate(`(() => {
        const canvas = document.querySelector('.signature-canvas');
        canvas.scrollIntoView({ block: 'center', behavior: 'instant' });
        const rect = canvas.getBoundingClientRect();
        const x = rect.left + rect.width / 3;
        const y = rect.top + rect.height / 2;
        if (document.elementFromPoint(x, y) !== canvas) throw Error('Assinatura fora da área visível');
        return { x, y };
      })()`);
      await command("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
      await command("Input.dispatchMouseEvent", { type: "mousePressed", ...point, button: "left", clickCount: 1 });
      await delay(80);
      await command("Input.dispatchMouseEvent", {
        type: "mouseMoved", x: point.x + 60, y: point.y + 15, buttons: 1,
      });
      await delay(80);
      await command("Input.dispatchMouseEvent", {
        type: "mouseReleased", x: point.x + 60, y: point.y + 15, button: "left", clickCount: 1,
      });
    }
    await open("/pages/contrato.html?id=scroll-2&perfil=publicador");
    assert.ok(await evaluate(`(() => {
      const buttons = document.querySelectorAll('[data-ai-draft]');
      const text = document.querySelector('[name=text]');
      return buttons.length === 1 && !document.querySelector('[data-local-draft]')
        && Boolean(buttons[0].compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING);
    })()`));
    await evaluate("document.querySelector('[data-ai-draft]').click()");
    await delay(800);
    assert.ok(await evaluate("document.querySelector('[name=text]').value.includes('CONTRATO DE PRESTAÇÃO')"));
    // Os campos de direitos seguem os mesmos tokens nos dois temas.
    for (const theme of ["light", "dark"]) {
      const consistent = await evaluate(`(() => {
        document.documentElement.dataset.theme = '${theme}';
        const select = getComputedStyle(document.querySelector('[name=intellectualProperty]'));
        const text = getComputedStyle(document.querySelector('[name=ipDetails]'));
        return select.borderRadius === text.borderRadius
          && select.backgroundColor === text.backgroundColor
          && select.fontFamily === text.fontFamily;
      })()`);
      assert.equal(consistent, true, "Campos com estilo consistente em " + theme);
    }
    await evaluate("document.documentElement.dataset.theme = 'light'");
    await evaluate(`(() => {
      const set = (name, value) => {
        const input = document.querySelector('[name=' + name + ']');
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      Object.entries({ clientCnpj: '11222333000181', deadline: '2027-02-28',
        amount: '20000', scope: 'Entrega de teste', payment: 'Após a entrega',
        approvalCriteria: 'Conferência da entrega', cancellationTerms: 'Acordo entre as partes',
        signerName: 'Ana' }).forEach(([name, value]) => set(name, value));
      const method = document.querySelector('[data-plan-method]');
      method.value = 'credit';
      method.dispatchEvent(new Event('input', { bubbles: true }));
      method.dispatchEvent(new Event('change', { bubbles: true }));
      const count = document.querySelector('[data-card-count]');
      count.value = '3';
      count.dispatchEvent(new Event('input', { bubbles: true }));
      count.dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelector('[name=confidentiality]').click();
      set('clientAddress', 'Rua Exemplo, 10, Campinas, SP');
    })()`);
    // Reabrir a página recupera o rascunho sem misturar contratos.
    await delay(650);
    await open("/pages/contrato.html?id=scroll-2&perfil=publicador");
    assert.equal(await evaluate("document.querySelector('[name=clientCnpj]').value"), "11.222.333/0001-81");
    assert.equal(await evaluate("document.querySelector('[name=scope]').value"), "Entrega de teste");
    assert.equal(await evaluate("document.querySelectorAll('[name=clientRepresentative]').length"), 0);
    assert.equal(await evaluate("document.querySelector('[name=supplierCnpj]').type"), "hidden");
    assert.ok(await evaluate("document.querySelector('[name=text]').value.includes('sigilo')"));
    await evaluate(`document.querySelector('[name=signerName]').value = 'Ana';
      document.querySelector('[name=signerTitle]').value = 'Diretora'`);
    await drawSignature();
    await delay(100);
    assert.ok(await evaluate(`document.querySelector('[data-signature-preview]').textContent.includes('Ana')
      && document.querySelector('[data-signature-preview]').textContent.includes('Diretora')
      && !!document.querySelector('[data-signature-preview] canvas')`));
    assert.ok(await evaluate(`window.ContractPdf.buildPdf('Contrato', {}, {
      role: 'publicador', name: 'Ana', title: 'Diretora', strokes: []
    }).text().then(text => text.includes('Ana') && text.includes('Diretora'))`));
    await evaluate(`document.querySelector('[name=signerAuthority]').click();
      document.querySelector('[name=consent]').click();
      document.querySelector('[data-contract-form]').requestSubmit()`);
    for (let i = 0; i < 50; i++) {
      await delay(100);
      try {
        if (await evaluate("!!JSON.parse(localStorage.getItem('bate-volta-contracts-v1') || '{}')['scroll-2']")) break;
      } catch {}
    }
    await open("/pages/contrato.html?id=scroll-2&perfil=proponente");
    await delay(100);
    assert.ok(await evaluate(`document.querySelector('[data-signature-preview]').textContent.includes('Ana')
      && document.querySelector('[data-signature-preview]').textContent.includes('Diretora')`));
    assert.equal(await evaluate("document.querySelector('[data-accept-contract]').hidden"), false);
    assert.ok(await evaluate("document.querySelector('[data-summary-method]').textContent.includes('3x')"));
    assert.ok(await evaluate("document.querySelector('[name=text]').value.includes('Cartão de crédito · 3x')"));
    await evaluate(`document.querySelector('[name=signerName]').value = 'Bruno'`);
    await drawSignature();
    await evaluate(`document.querySelector('[name=signerAuthority]').click();
      document.querySelector('[name=consent]').click();
      document.querySelector('[data-accept-contract]').click()`);
    let closed = false;
    for (let i = 0; i < 50 && !closed; i++) {
      await delay(100);
      try {
        closed = await evaluate(`JSON.parse(localStorage.getItem('bate-volta-contracts-v1') || '{}')
          ['scroll-2']?.status === 'closed'`);
      } catch {}
    }
    assert.equal(closed, true, "As duas assinaturas devem fechar o contrato.");
    await open("/pages/pagamentos.html?id=scroll-2");
    assert.ok(await evaluate("document.querySelector('[data-fee-detail]').textContent.includes('900,00')"));
    await open("/");
    assert.ok(await evaluate("document.querySelectorAll('[data-home-reviews] .review-stars').length > 0"));
    assert.deepEqual(errors, []);
    console.log("Rolagem, temas e tamanhos de tela conferidos.");
  } finally {
    socket?.close();
    browser.kill();
    server.kill();
    await delay(800);
    // Remove somente o perfil temporário criado por este teste.
    if (path.dirname(profile) === temp && path.basename(profile).startsWith("bate-chat-scroll-")) {
      await fs.rm(profile, { recursive: true, force: true }).catch(() => {});
    }
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
