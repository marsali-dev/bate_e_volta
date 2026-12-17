"use strict";

/* Gera um toque curto de notificação, sem áudio de terceiros. */
const fs = require("node:fs");
const path = require("node:path");

const sampleRate = 44100;
const duration = 0.48;
// Mantém o arquivo suave inclusive em reprodutores sem controle de volume.
const masterGain = 0.32;
const samples = Math.round(sampleRate * duration);
const output = Buffer.alloc(44 + samples * 2);
const destination = path.join(__dirname, "../assets/notification-chime.wav");
const notes = [
  { frequency: 659.25, start: 0, length: 0.24, volume: 0.42 },
  { frequency: 880, start: 0.13, length: 0.34, volume: 0.38 }
];

output.write("RIFF", 0);
output.writeUInt32LE(36 + samples * 2, 4);
output.write("WAVEfmt ", 8);
output.writeUInt32LE(16, 16);
output.writeUInt16LE(1, 20);
output.writeUInt16LE(1, 22);
output.writeUInt32LE(sampleRate, 24);
output.writeUInt32LE(sampleRate * 2, 28);
output.writeUInt16LE(2, 32);
output.writeUInt16LE(16, 34);
output.write("data", 36);
output.writeUInt32LE(samples * 2, 40);

for (let index = 0; index < samples; index++) {
  const time = index / sampleRate;
  const value = masterGain * notes.reduce((sum, note) => {
    const local = time - note.start;
    if (local < 0 || local >= note.length) return sum;
    const attack = Math.min(1, local / 0.008);
    const release = Math.min(1, (note.length - local) / 0.045);
    const wave = Math.sin(2 * Math.PI * note.frequency * local)
      + 0.12 * Math.sin(4 * Math.PI * note.frequency * local);
    return sum + note.volume * attack * release * Math.exp(-local * 5) * wave;
  }, 0);
  output.writeInt16LE(Math.round(Math.max(-1, Math.min(1, value)) * 32767), 44 + index * 2);
}

fs.writeFileSync(destination, output);
console.log("Toque de notificação criado em " + destination);
