"use strict";

/* Servidor local opcional para abrir os arquivos da beta. */
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 4173);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".wav": "audio/wav",
};

function sendJson(response, status, data) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(data));
}

const { createContractService } = require("./contracts/service.cjs");
const contracts = createContractService(sendJson);

/* Aceita apenas os endereços locais usados para abrir o protótipo. */
function isLocalRequest(request) {
  const host = request.headers.host || "";
  if (host !== `localhost:${port}` && host !== `127.0.0.1:${port}`) return false;
  const origin = request.headers.origin;
  return !origin || origin === `http://${host}`;
}

async function serveFile(pathname, response) {
  const relative = pathname === "/" ? "index.html" : pathname.slice(1);
  if (!/^(index\.html|(?:pages|styles|scripts|assets)\/.+)$/.test(relative)) {
    return sendJson(response, 404, { error: "Página não encontrada." });
  }
  const file = path.resolve(root, relative);
  const inside = path.relative(root, file);
  const type = mime[path.extname(file).toLowerCase()];
  if (inside.startsWith("..") || path.isAbsolute(inside) || !type) {
    return sendJson(response, 404, { error: "Arquivo não encontrado." });
  }
  try {
    const content = await fs.readFile(file);
    response.writeHead(200, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
    response.end(content);
  }
  catch {
    sendJson(response, 404, { error: "Arquivo não encontrado." });
  }
}

const server = http.createServer(async (request, response) => {
  if (!isLocalRequest(request)) return sendJson(response, 403, { error: "Acesso recusado." });
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  }
  catch {
    return sendJson(response, 400, { error: "Endereço inválido." });
  }
  if (request.method === "GET" && pathname === "/api/contract-config") {
    return sendJson(response, 200, { aiEnabled: contracts.aiEnabled, feeBps: contracts.feeBps });
  }
  if (request.method === "POST" && pathname === "/api/contract-draft") {
    return contracts.generateDraft(request, response);
  }
  if (request.method !== "GET") return sendJson(response, 405, { error: "Método não permitido." });
  return serveFile(pathname, response);
});

server.listen(port, "127.0.0.1", () => {
  const address = `http://127.0.0.1:${port}`;
  console.log(`Bate e Volta disponível em ${address}`);
  if (process.env.BATE_VOLTA_OPEN_BROWSER === "1" && process.platform === "win32") {
    require("node:child_process").execFile(
      "rundll32.exe",
      ["url.dll,FileProtocolHandler", address],
      { windowsHide: true },
      () => {},
    );
  }
});
