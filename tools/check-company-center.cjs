"use strict";

/* Teste da central no Edge com sessão e dados fictícios isolados. */
const { spawn } = require("node:child_process");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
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
  const profile = await fs.mkdtemp(path.join(temp, "bate-profile-check-"));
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
      if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") errors.push(message.params);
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

    /* Capturas são opcionais e ficam fora do projeto publicado. */
    async function capture(name) {
      if (!process.env.CENTER_CAPTURE_DIR) return;
      const screenshot = await command("Page.captureScreenshot", { format: "png" });
      await fs.writeFile(path.join(process.env.CENTER_CAPTURE_DIR, name + ".png"),
        Buffer.from(screenshot.data, "base64"));
    }
    let navigation = 0;
    async function open(route) {
      const url = new URL("http://127.0.0.1:" + port + route);
      url.searchParams.set("test", String(++navigation));
      await command("Page.navigate", { url: url.href });
      for (let i = 0; i < 100; i++) {
        await delay(100);
        try {
          if (await evaluate("location.search.includes('test=" + navigation +
            "') && document.readyState === 'complete'")) return;
        } catch {}
      }
      throw new Error("Página não carregou: " + route);
    }

    await command("Runtime.enable");
    await command("Page.enable");
    await command("Emulation.setDeviceMetricsOverride", {
      width: 1600, height: 900, deviceScaleFactor: 1, mobile: false,
    });

    // A central sem sessão redireciona para o acesso existente.
    await command("Page.navigate", {
      url: "http://127.0.0.1:" + port + "/pages/central-empresa.html",
    });
    for (let i = 0; i < 80; i++) {
      await delay(100);
      try {
        if (await evaluate("location.pathname.endsWith('acesso.html') && document.readyState === 'complete'")) break;
      } catch {}
    }
    assert.ok(await evaluate("location.search.includes('destino=central')"));

    // O atalho abre a central sem preencher o cadastro.
    await evaluate("document.querySelector('[data-start-demo]').click()");
    for (let i = 0; i < 80; i++) {
      await delay(100);
      try {
        if (await evaluate("location.pathname.endsWith('central-empresa.html') && !!document.querySelector('[data-company-center]:not([hidden])')")) break;
      } catch {}
    }
    assert.ok(await evaluate("document.querySelector('[data-center-welcome]').textContent.includes('Empresa de teste')"));
    assert.equal(await evaluate("localStorage.getItem('bate-volta-accounts-v1')"), null);
    await open("/pages/acesso.html?modo=entrar&destino=central");
    await evaluate("BateVoltaAccount.logout()");

    // O login real do protótipo retorna à central após autenticar.
    await evaluate(`(async () => {
      await BateVoltaAccount.register({ name: "Conta de teste", cnpj: "77777777777777",
        email: "teste@example.com", password: "senha-teste-123" });
      BateVoltaAccount.logout();
      document.querySelector('[name="email"]').value = "teste@example.com";
      document.querySelector('[name="password"]').value = "senha-teste-123";
      document.querySelector("#account-form").requestSubmit();
    })()`);
    for (let i = 0; i < 80; i++) {
      await delay(100);
      try {
        if (await evaluate("location.pathname.endsWith('central-empresa.html') && !!document.querySelector('[data-company-center]:not([hidden])')")) break;
      } catch {}
    }
    assert.ok(await evaluate("location.pathname.endsWith('central-empresa.html')"));
    assert.ok(await evaluate("document.querySelector('[data-center-welcome]').textContent.includes('Conta de teste')"));

    // A sessão é fictícia e existe somente no perfil temporário do teste.
    await evaluate(`(() => {
      const account = { id: "center-test", name: "Empresa A", cnpj: "11111111111111" };
      localStorage.setItem("bate-volta-accounts-v1", JSON.stringify([account]));
      sessionStorage.setItem("bate-volta-account-session-v1", account.id);
      localStorage.setItem("bate-volta-company-profiles-v1", JSON.stringify({
        "cnpj:11111111111111": { ...account, sectors: ["Logística"] }
      }));
      const publications = [
        { id: "center-a", company: "Empresa A", cnpj: account.cnpj, title: "Carga da A",
          category: "Logística", status: "progress", offers: [
            { id: "b", supplier: "Empresa B", cnpj: "22222222222222", accepted: true }
          ] },
        { id: "center-c", company: "Empresa C", cnpj: "33333333333333", title: "Carga da C",
          category: "Logística", status: "open", offers: [] },
        { id: "center-d", company: "Empresa D", cnpj: "44444444444444", title: "Entrega da D",
          category: "Logística", status: "progress", offers: [
            { id: "a", supplier: "Empresa A", cnpj: account.cnpj, accepted: true }
          ] },
        { id: "center-x", company: "Empresa X", cnpj: "99999999999999", title: "Segredo de X",
          category: "Financeiro", status: "progress", offers: [
            { id: "y", supplier: "Empresa Y", cnpj: "88888888888888" }
          ] }
      ];
      localStorage.setItem("bate-volta-final-v1", JSON.stringify(publications));
      localStorage.setItem("bate-volta-conversations-v1", JSON.stringify({
        "center-a--b": { messages: [{ senderRole: "proponente", readBy: ["proponente"] }] },
        "center-x--y": { messages: [{ senderRole: "proponente" }] }
      }));
      localStorage.setItem("bate-volta-contracts-v1", JSON.stringify({
        "center-a--b": { status: "pending", authorRole: "proponente",
          signatures: { proponente: {} }, data: { valueCents: 200000, deadline: "2027-01-01" } },
        "center-d--a": { status: "closed", instanceId: "i", revision: 1,
          feePolicy: "supplier-deducted", feeBps: 500,
          data: { valueCents: 100000, deadline: "2027-01-01" } },
        "center-x--y": { status: "pending", authorRole: "proponente", signatures: {} }
      }));
      localStorage.setItem("bate-volta-payments-beta-v1", JSON.stringify({
        "center-d--a:i:1": { state: { feeBps: 500, methodFeeBps: 50, methodFeeFixedCents: 0,
          methodFeePayer: "supplier", service: "executing", items: [
            { amount: 100000, paid: 0, refunded: 0, released: 0 }
          ] } }
      }));
    })()`);
    await open("/pages/central-empresa.html");
    assert.ok(await evaluate("!document.querySelector('[data-company-center]').hidden"));
    assert.ok(await evaluate("document.querySelector('[data-center-welcome]').textContent.includes('Empresa A')"));
    assert.equal(await evaluate("document.querySelectorAll('.center-metric').length"), 9);
    assert.ok(await evaluate("document.querySelector('[data-center-panel]').textContent.includes('945,00')"));
    assert.ok(await evaluate("!!document.querySelector('[data-center-shortcut][aria-current=page]')"));
    assert.equal(await evaluate("document.querySelector('[data-center-panel]').textContent.includes('Segredo de X')"), false);
    assert.equal(await evaluate("document.documentElement.scrollWidth > innerWidth"), false);
    await capture("central-desktop");

    await evaluate("document.querySelector('[data-center-tab=oportunidades]').click()");
    await delay(100);
    assert.ok(await evaluate("document.querySelector('[data-center-panel]').textContent.includes('Carga da C')"));
    await evaluate(`(() => { const input = document.querySelector('.center-filters input');
      input.value = "inexistente"; input.dispatchEvent(new Event("input")); })()`);
    assert.ok(await evaluate("document.querySelector('[data-center-panel]').textContent.includes('Nenhuma oportunidade corresponde')"));
    await evaluate("document.querySelector('[data-center-tab=meus-problemas]').click()");
    await delay(100);
    assert.ok(await evaluate("document.querySelector('[data-center-panel]').textContent.includes('Empresa B')"));
    assert.equal(await evaluate("document.querySelector('[data-center-panel]').textContent.includes('Segredo de X')"), false);
    await evaluate("document.querySelector('[data-center-tab=contratos]').click()");
    await delay(100);
    assert.ok(await evaluate("document.querySelector('[data-center-panel]').textContent.includes('Aguardando sua assinatura')"));
    await evaluate("document.querySelector('[data-center-tab=financeiro]').click()");
    await delay(100);
    assert.ok(await evaluate("document.querySelector('[data-center-panel]').textContent.includes('Nenhum pagamento real')"));
    assert.ok(await evaluate("document.querySelector('[data-center-panel]').textContent.includes('Entrega da D')"));

    // O seletor móvel e o tema usam os mesmos módulos da navegação lateral.
    await command("Emulation.setDeviceMetricsOverride", {
      width: 390, height: 844, deviceScaleFactor: 1, mobile: true,
    });
    await command("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    await evaluate("document.querySelector('[data-theme-toggle]').click()");
    await delay(100);
    assert.equal(await evaluate("document.documentElement.dataset.theme"), "dark");
    assert.equal(await evaluate("getComputedStyle(document.querySelector('.center-mobile-nav')).display"), "block");
    await evaluate(`(() => { const select = document.querySelector('[data-center-select]');
      select.value = "visao-geral"; select.dispatchEvent(new Event("change")); })()`);
    await delay(100);
    assert.ok(await evaluate("document.querySelector('[data-center-tab=visao-geral]').getAttribute('aria-current') === 'page'"));
    assert.equal(await evaluate("document.documentElement.scrollWidth > innerWidth"), false);
    assert.equal(await evaluate("innerWidth"), 390);
    await capture("central-mobile-escuro");

    // A abertura direta do HTML também deve permitir o atalho da beta.
    await command("Page.navigate", {
      url: pathToFileURL(path.join(root, "pages/acesso.html")).href + "?modo=cadastro",
    });
    for (let i = 0; i < 80; i++) {
      await delay(100);
      try {
        if (await evaluate("location.protocol === 'file:' && document.readyState === 'complete' && !!document.querySelector('[data-start-demo]')")) break;
      } catch {}
    }
    await evaluate("document.querySelector('[data-start-demo]').click()");
    for (let i = 0; i < 80; i++) {
      await delay(100);
      try {
        if (await evaluate("location.pathname.endsWith('central-empresa.html') && !!document.querySelector('[data-company-center]:not([hidden])')")) break;
      } catch {}
    }
    assert.ok(await evaluate("location.pathname.endsWith('central-empresa.html') && !document.querySelector('[data-company-center]').hidden"));
    assert.deepEqual(errors, []);
    console.log("Central conferida no computador, celular, tema escuro e sessão local.");
  } finally {
    socket?.close();
    browser.kill();
    server.kill();
    await delay(800);
    // Remove somente o perfil temporário criado por este teste.
    if (path.dirname(profile) === temp && path.basename(profile).startsWith("bate-profile-check-")) {
      await fs.rm(profile, { recursive: true, force: true }).catch(() => {});
    }
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
