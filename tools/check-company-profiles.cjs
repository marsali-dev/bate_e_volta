"use strict";

/* Teste local de rolagem com Edge em perfil temporário e dados fictícios. */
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
    async function waitForTheme(theme) {
      for (let i = 0; i < 40; i++) {
        const settled = await evaluate(`document.documentElement.dataset.theme === '${theme}' &&
          !document.documentElement.classList.contains('theme-transition-active') &&
          !document.querySelector('.theme-wipe')`);
        if (settled) return;
        await delay(50);
      }
      throw new Error("A troca de tema não terminou: " + theme);
    }
    // Capturas opcionais para inspeção visual local.
    async function capture(name) {
      if (!process.env.PROFILE_CAPTURE_DIR) return;
      const result = await command("Page.captureScreenshot", { format: "png" });
      await fs.writeFile(path.join(process.env.PROFILE_CAPTURE_DIR, name + ".png"),
        Buffer.from(result.data, "base64"));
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
    await command("Emulation.setDeviceMetricsOverride", { width: 1280, height: 850,
      deviceScaleFactor: 1, mobile: false });
    await open("/pages/perfil-empresa.html?empresa=nome%3Aarco%20facilities&nome=Arco%20Facilities");
    assert.ok(await evaluate("document.querySelector('[data-profile-panel]').textContent.includes('manutenção')"));
    assert.equal(await evaluate("document.querySelector('[data-profile-example]').hidden"), false);
    await capture("arco-demonstracao");
    await open("/pages/perfil-empresa.html?empresa=nome%3Aatlas%20logistica&nome=Atlas%20Log%C3%ADstica");
    assert.ok(await evaluate("document.querySelector('[data-profile-panel]').textContent.includes('rotas')"));
    assert.ok(await evaluate("document.querySelector('[data-profile-reputation]').textContent.includes('/ 5')"));
    assert.ok(await evaluate("document.querySelector('[data-profile-metrics]').textContent.includes('estrelas somadas')"));
    assert.ok(await evaluate("document.querySelector('[data-profile-metrics]').textContent.includes('5 dias')"));
    assert.equal(await evaluate(`(() => { const logo = document.querySelector('[data-profile-logo]');
      const image = logo.querySelector('img'); return getComputedStyle(image).objectFit; })()`), "cover");
    assert.ok(await evaluate(`(() => { const panel = document.querySelector('[data-profile-panel]');
      const sidebar = document.querySelector('[data-profile-sidebar]');
      return sidebar.textContent.includes('Sobre a empresa') && panel.textContent.includes('Serviços recentes')
        && document.querySelector('.profile-indicators .profile-reputation'); })()`));
    assert.ok(await evaluate("!!document.querySelector('[data-profile-shortcut] svg circle')"));
    assert.equal(await evaluate("document.querySelector('[data-profile-panel]').textContent.includes('Avaliações recentes')"), false);
    await evaluate("document.querySelector('[data-profile-tab=avaliacoes]').click()");
    assert.ok(await evaluate("document.querySelector('[data-profile-panel]').textContent.includes('Avaliações')"));
    await evaluate("document.querySelector('[data-profile-tab=geral]').click()");
    await capture("atlas-demonstracao");
    await evaluate("document.querySelector('[data-profile-goto=servicos]').click()");
    assert.equal(await evaluate("document.querySelector('[data-profile-tab=servicos]').getAttribute('aria-selected')"), "true");
    await open("/pages/acesso.html?modo=cadastro");
    await evaluate(`BateVoltaAccount.register({name:'Empresa Teste', cnpj:'12345678000190',
      email:'teste@empresa.com', password:'senha-segura'})`);
    assert.equal(await evaluate("Object.keys(CompanyProfiles.read()).length"), 1);
    await open("/");
    assert.ok(await evaluate("!!document.querySelector('[data-profile-shortcut]')"));
    await open("/pages/perfil-empresa.html?empresa=cnpj%3A12345678000190");
    assert.equal(await evaluate("document.querySelector('[data-profile-name]').textContent"), "Empresa Teste");
    assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-profile-message]')).display"), "none");
    await capture("perfil-claro");
    await evaluate("document.querySelector('[data-profile-edit]').click()");
    assert.equal(await evaluate("document.querySelector('[data-profile-dialog]').open"), true);
    await evaluate(`(() => { const form = document.querySelector('[data-profile-dialog] form');
      form.elements.banner.value = 'grade'; form.elements.sectors.value = 'Tecnologia';
      form.elements.estimatedDays.value = '12';
      form.elements.opportunities.checked = true; form.requestSubmit(); })()`);
    assert.equal(await evaluate("document.querySelector('[data-profile-banner]').dataset.banner"), "grade");
    assert.ok(await evaluate("document.querySelector('[data-profile-metrics]').textContent.includes('12 dias')"));
    await evaluate("document.querySelector('[data-profile-tab=avaliacoes]').click()");
    assert.ok(await evaluate("document.querySelector('[data-profile-panel]').textContent.includes('ainda não recebeu')"));
    await evaluate("document.querySelector('[data-theme-toggle]').click()");
    await waitForTheme("dark");
    assert.equal(await evaluate("document.documentElement.dataset.theme"), "dark");
    await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844,
      deviceScaleFactor: 1, mobile: false });
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"));
    await capture("perfil-escuro-celular");
    await open("/");
    assert.ok(await evaluate(`(() => { const tabs = document.querySelector('.home-category-tabs');
      return tabs.scrollWidth > tabs.clientWidth
        && getComputedStyle(tabs).getPropertyValue('--recent-scroll-thumb').trim() === '#65A9E8'; })()`));
    await open("/pages/buscar-solucoes.html#oportunidades");
    assert.ok(await evaluate("document.querySelector('[data-opportunity-list]').textContent.includes('Compatível')"));
    await evaluate(`(() => { const records = BateVoltaData.getCases(); const record = records.find(r => r.id === 's3');
      record.offers = [{id:'a',supplier:'Prestadora A',valueCents:10000,deadline:'2027-01-10'},
        {id:'b',supplier:'Prestadora B',valueCents:12000,deadline:'2027-01-12'}];
      localStorage.setItem(BateVoltaData.caseStoreKey, JSON.stringify(records)); })()`);
    await open("/pages/buscar-solucoes.html");
    await evaluate("document.querySelector('[data-compare-proposals=\"s3\"]').click()");
    assert.ok(await evaluate("document.querySelector('[data-comparison-dialog]').open"));
    assert.ok(await evaluate("document.querySelector('[data-comparison-dialog]').textContent.includes('Prestadora A')"));
    await evaluate(`(() => {
      const records = BateVoltaData.getCases();
      records.push({id:'browser-profile', company:'Cliente Teste', cnpj:'99999999000199',
        title:'Integração de pedidos', category:'Tecnologia', status:'resolved',
        offers:[{id:'test-offer', supplier:'Empresa Teste', cnpj:'12345678000190', proposal:'Integração entregue'}],
        completion:{offerId:'test-offer', startedAt:'2026-01-01', completedAt:'2026-01-03',
          reviews:{publicador:{rating:0, comment:'Ajustar prazo'}}}});
      localStorage.setItem(BateVoltaData.caseStoreKey, JSON.stringify(records));
      localStorage.setItem('bate-volta-contracts-v1', JSON.stringify({
        'browser-profile--test-offer':{status:'closed',data:{valueCents:200000,deadline:'2026-01-05'}}}));
    })()`);
    await open("/pages/perfil-empresa.html?empresa=cnpj%3A12345678000190");
    await evaluate("document.querySelector('[data-profile-tab=servicos]').click()");
    assert.ok(await evaluate("document.querySelector('[data-profile-panel]').textContent.includes('Nenhum serviço divulgado')"));
    await evaluate("document.querySelector('[data-profile-edit]').click()");
    await evaluate(`(() => { const row = document.querySelector('[data-service-id]');
      row.querySelector('[data-share-service]').checked = true;
      row.querySelector('[data-share-price]').checked = true;
      row.querySelector('[data-share-time]').checked = true;
      document.querySelector('[data-profile-dialog] form').requestSubmit(); })()`);
    assert.ok(await evaluate("document.querySelector('[data-profile-panel]').textContent.includes('2.000,00')"));
    assert.ok(await evaluate("document.querySelector('[data-profile-panel]').textContent.includes('2 dias')"));
    assert.ok(await evaluate("document.querySelector('[data-profile-reputation]').textContent.includes('0,0')"));
    await open("/pages/conversas.html?id=s3--a&perfil=publicador");
    assert.ok(await evaluate("document.querySelector('[data-chat-subtitle] a[href*=perfil-empresa]') !== null"));
    // Confere origem, persistência, rolagem e cliques rápidos no celular.
    await open("/");
    await evaluate("window.scrollTo({top: 300, behavior: 'instant'})");
    const scrollBefore = await evaluate("window.scrollY");
    const origin = await evaluate(`(() => {
      const button = document.querySelector('[data-theme-toggle]');
      const bounds = button.getBoundingClientRect();
      button.click();
      const style = document.documentElement.style;
      return { x: parseFloat(style.getPropertyValue('--theme-origin-x')),
        y: parseFloat(style.getPropertyValue('--theme-origin-y')),
        centerX: Math.max(0, Math.min(innerWidth, bounds.left + bounds.width / 2)),
        centerY: Math.max(0, Math.min(innerHeight, bounds.top + bounds.height / 2)) };
    })()`);
    assert.equal(origin.x, origin.centerX);
    assert.equal(origin.y, origin.centerY);
    await delay(100);
    const reveal = await evaluate(`(() => {
      if (!document.documentElement.classList.contains('theme-transition-active')) return null;
      return getComputedStyle(document.documentElement, '::view-transition-new(root)').animationName;
    })()`);
    if (reveal !== null) assert.equal(reveal, "theme-reveal");
    await capture("tema-expansao");
    await waitForTheme("light");
    assert.equal(await evaluate("localStorage.getItem('bate-volta-theme-v2')"), "light");
    assert.equal(await evaluate("window.scrollY"), scrollBefore);
    await evaluate("document.querySelector('[data-theme-toggle]').click()");
    await waitForTheme("dark");
    await evaluate(`(() => { const button = document.querySelector('[data-theme-toggle]');
      button.click(); button.click(); button.click(); })()`);
    await waitForTheme("light");
    // Exercita a alternativa sem View Transitions.
    await evaluate(`document.startViewTransition = undefined;
      document.querySelector('[data-theme-toggle]').click();`);
    assert.ok(await evaluate("!!document.querySelector('.theme-wipe[data-theme-target=dark]')"));
    await waitForTheme("dark");
    // Movimento reduzido troca o tema imediatamente, sem camada animada.
    await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    const immediateTheme = await evaluate(`(() => { document.querySelector('[data-theme-toggle]').click();
      return document.documentElement.dataset.theme; })()`);
    assert.equal(immediateTheme, "light");
    await waitForTheme("light");
    assert.equal(await evaluate("!!document.querySelector('.theme-wipe')"), false);
    // O projeto também pode ser aberto diretamente como arquivo local.
    await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    await command("Emulation.setDeviceMetricsOverride", { width: 1280, height: 850, deviceScaleFactor: 1, mobile: false });
    await command("Page.navigate", { url: pathToFileURL(path.join(root, "index.html")).href });
    for (let i = 0; i < 40; i++) {
      await delay(50);
      if (await evaluate("location.protocol === 'file:' && document.readyState === 'complete'")) break;
    }
    const fileTheme = await evaluate("document.documentElement.dataset.theme");
    await capture("tema-desktop-antes");
    await evaluate("document.querySelector('[data-theme-toggle]').click()");
    if (process.env.PROFILE_CAPTURE_DIR) {
      await delay(60);
      await evaluate(`document.getAnimations().filter(animation => animation.animationName === 'theme-reveal')
        .forEach(animation => { animation.pause(); animation.currentTime = 90; });`);
      await capture("tema-desktop-origem");
      await evaluate(`document.getAnimations().filter(animation => animation.animationName === 'theme-reveal')
        .forEach(animation => animation.play());`);
    }
    await waitForTheme(fileTheme === "dark" ? "light" : "dark");
    assert.deepEqual(errors, []);
    console.log("Cadastro, perfil, edição, temas, celular, oportunidades e comparação conferidos.");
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
