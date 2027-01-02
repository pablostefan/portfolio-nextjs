#!/usr/bin/env node
// Reprova prévia que treme: conta quantas vezes a imagem sobe e desce de um quadro para o outro.
// Uso: node scripts/conferir-previas.mjs [pasta]   (precisa do ffmpeg)
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const pasta = process.argv[2] ?? 'public/clinicas/modelos/previas';
const MODELOS = ['casa-lume', 'aurora', 'prisma', 'orvalho', 'quintal'];
const ALCANCE = 14; // maior deslocamento procurado, em linhas
const LIMITE = 15; // idas e voltas por vídeo; cena 3D girando fica abaixo disso

/** Brilho médio de cada linha da imagem, quadro a quadro. */
function perfis(arquivo, recorte, altura) {
  const filtro = `${recorte ? `crop=${recorte},` : ''}scale=1:${altura}:flags=area,format=gray16le`;
  const bruto = execFileSync('ffmpeg', ['-v', 'error', '-i', join(pasta, arquivo), '-vf', filtro, '-f', 'rawvideo', '-'], { maxBuffer: 2 ** 28 });
  const quadros = bruto.length / (altura * 2);
  return Array.from({ length: quadros }, (_, q) => Array.from({ length: altura }, (_, y) => bruto.readUInt16LE((q * altura + y) * 2)));
}

/** Quantas linhas a imagem andou entre dois quadros; 0 quando parada ou sem certeza. */
function deslocamento(a, b) {
  const erro = (d) => {
    let soma = 0;
    for (let y = ALCANCE; y < a.length - ALCANCE; y++) soma += Math.abs(b[y + d] - a[y]);
    return soma;
  };
  let melhor = 0;
  let menor = erro(0) * 0.8; // só conta se andar explicar bem melhor que ficar parado
  for (let d = -ALCANCE; d <= ALCANCE; d++) {
    const e = erro(d);
    if (e < menor) { menor = e; melhor = d; }
  }
  return melhor;
}

function idasEVoltas(quadros) {
  const passos = quadros.slice(1).map((q, i) => deslocamento(quadros[i], q)).filter(Boolean);
  return passos.slice(1).filter((p, i) => p * passos[i] < 0).length;
}

const videos = MODELOS.flatMap((m, i) => [
  [`colunas.mp4 (${m})`, 'colunas.mp4', `390:760:${390 * i}:0`, 760],
  [`linhas.mp4 (${m})`, 'linhas.mp4', `780:192:0:${192 * i}`, 192],
  [`${m}-larga.mp4`, `${m}-larga.mp4`, '', 1000],
  [`${m}-alta.mp4`, `${m}-alta.mp4`, '', 1170],
]);
for (const [nome, ...video] of videos) {
  const vezes = idasEVoltas(perfis(...video));
  if (vezes > LIMITE) process.exitCode = 1;
  console.log(`${vezes > LIMITE ? 'TREME' : 'ok   '} ${String(vezes).padStart(3)}  ${nome}`);
}
