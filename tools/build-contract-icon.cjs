"use strict";

/* Gera as versões temáticas a partir da imagem fornecida para o contrato. */
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const assets = path.resolve(__dirname, "../assets");

// Reverte os filtros de linha do PNG RGBA de 8 bits.
function paeth(a, b, c) {
  const p = a + b - c;
  const distances = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
  return distances[0] <= distances[1] && distances[0] <= distances[2]
    ? a : distances[1] <= distances[2] ? b : c;
}

function readPng(file) {
  const png = fs.readFileSync(file);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (png[24] !== 8 || png[25] !== 6 || png[28] !== 0) {
    throw new Error("A imagem deve ser PNG RGBA de 8 bits sem entrelaçamento.");
  }
  const chunks = [];
  for (let offset = 8; offset < png.length;) {
    const length = png.readUInt32BE(offset);
    if (png.toString("ascii", offset + 4, offset + 8) === "IDAT") {
      chunks.push(png.subarray(offset + 8, offset + 8 + length));
    }
    offset += length + 12;
  }
  const raw = zlib.inflateSync(Buffer.concat(chunks));
  const stride = width * 4;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x;
      const a = x >= 4 ? pixels[i - 4] : 0;
      const b = y ? pixels[i - stride] : 0;
      const c = y && x >= 4 ? pixels[i - stride - 4] : 0;
      const prediction = [0, a, b, Math.floor((a + b) / 2), paeth(a, b, c)][filter];
      pixels[i] = (raw[y * (stride + 1) + 1 + x] + prediction) & 255;
    }
  }
  return { width, height, pixels };
}

// Identifica regiões fechadas pelo contorno original da ilustração.
function findRegions({ width, height, pixels }) {
  const labels = new Int32Array(width * height).fill(-1);
  const regions = [];
  const queue = new Int32Array(width * height);
  const outline = i => pixels[i * 4 + 3] > 60 && pixels[i * 4] < 105 && pixels[i * 4 + 2] < 170;
  for (let start = 0; start < labels.length; start++) {
    if (labels[start] !== -1 || outline(start)) continue;
    const id = regions.length;
    let head = 0, tail = 0;
    let minX = width, minY = height, maxX = 0, maxY = 0;
    queue[tail++] = start;
    labels[start] = id;
    while (head < tail) {
      const i = queue[head++], x = i % width, y = Math.floor(i / width);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      const neighbors = [x ? i - 1 : -1, x + 1 < width ? i + 1 : -1,
        y ? i - width : -1, y + 1 < height ? i + width : -1];
      for (const n of neighbors) {
        if (n < 0 || labels[n] !== -1 || outline(n)) continue;
        labels[n] = id;
        queue[tail++] = n;
      }
    }
    regions.push({ id, count: tail, minX, minY, maxX, maxY });
  }
  return { labels, regions };
}

const image = readPng(path.join(assets, "contract-agreement-source.png"));
const { labels, regions } = findRegions(image);
if (process.argv.includes("--inspect")) {
  console.log(regions.filter(region => region.count > 300).sort((a, b) => b.count - a.count));
}

// O PNG usa regiões fechadas para a mão superior, a inferior e os punhos.
// A numeração é estável para a imagem original fornecida.
const handRegions = {
  upper: [5, 6],
  lower: [4, 7],
  fold: [3],
};

function makeThemeImage(activeHand, outline, fill) {
  const filled = new Set([...handRegions[activeHand], ...handRegions.fold]);
  const pixels = Buffer.alloc(image.pixels.length);
  for (let i = 0; i < labels.length; i++) {
    const p = i * 4;
    const alpha = image.pixels[p + 3];
    const label = labels[i];
    if (filled.has(label)) {
      pixels.set([...fill, 255], p);
      continue;
    }
    if (!alpha) continue;b 
    // Mantém o contorno e sua suavização ao retirar o preenchimento da mão.
    const red = image.pixels[p];
    const coverage = label < 0 ? 1 : Math.max(0, Math.min(1, (164 - red) / 133));
    pixels.set([...outline, Math.round(alpha * coverage)], p);
  }
  return pixels;
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const name = Buffer.from(type);
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length, 0);
  name.copy(chunk, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(Buffer.concat([name, data])), data.length + 8);
  return chunk;
}

// Reduz para 128 px com média de cor pré-multiplicada pelo alfa.
function writeIcon(file, pixels) {
  const size = 128;
  const scale = image.width / size;
  if (!Number.isInteger(scale) || image.width !== image.height) {
    throw new Error("A imagem original deve ser quadrada e múltipla de 128 px.");
  }
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let alpha = 0, red = 0, green = 0, blue = 0;
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const p = ((y * scale + dy) * image.width + x * scale + dx) * 4;
      const a = pixels[p + 3];
      alpha += a;
      red += pixels[p] * a;
      green += pixels[p + 1] * a;
      blue += pixels[p + 2] * a;
    }
    const out = y * (size * 4 + 1) + 1 + x * 4;
    if (alpha) {
      rows[out] = Math.round(red / alpha);
      rows[out + 1] = Math.round(green / alpha);
      rows[out + 2] = Math.round(blue / alpha);
      rows[out + 3] = Math.round(alpha / (scale * scale));
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  fs.writeFileSync(path.join(assets, file), Buffer.concat([
    signature, pngChunk("IHDR", header), pngChunk("IDAT", zlib.deflateSync(rows)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]));
}

if (!process.argv.includes("--inspect")) {
  writeIcon("contract-agreement-light.png", makeThemeImage("upper", [255, 255, 255], [189, 184, 255]));
  writeIcon("contract-agreement-dark.png", makeThemeImage("lower", [25, 24, 58], [218, 214, 255]));
}
