# Design System B · Estúdio 3D (base: lusion.co)

Extraído dos estilos computados do site ao vivo em 03/12/2026. Adaptado para o portfólio do Pablo.

## Essência
Fundo lavanda quase branco, tipografia enorme e leve, um azul elétrico como única cor. Uma cena 3D em WebGL dentro de um cartão arredondado escuro, uma fita azul grossa que se desenha pela página conforme o scroll e marcações "+" de grade nas bordas. Muito movimento, mas tudo com a mesma curva de easing.

## Cores
| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#F0F1FA` | fundo da página |
| `--surface` | `#FFFFFF` | pílulas, botões claros |
| `--surface-2` | `#E4E6EF` | botões secundários |
| `--ink` | `#000000` | texto |
| `--ink-inverse` | `#FFFFFF` | texto sobre escuro |
| `--night` | `#121416` | cartão da cena 3D |
| `--slate` | `#2B2E3A` | botão primário ("Let's talk") |
| `--blue` | `#1A2FFB` | fita, destaques |
| `--blue-deep` | `#0016EC` | duotone de imagens |
| `--blue-soft` | `#5A5CFF` aprox. | fundo de cartões duotone |

## Tipografia
- Família: **Aeonik** 400/500 (substituto livre: **Geist** ou **Onest**).
- Escala (base 14.4, razões 1.25 / 1.5 / 2): 14.4 · 16 · 18 · 21.6 · 43.2 · 108 · 115.2 · 144px.
- Letter-spacing negativo proporcional: **−0.02em** nos títulos (ex.: −2.304px em 115.2px).
- Títulos em peso 400 (leveza vem do tamanho, não do negrito). Rótulos em CAIXA ALTA 14.4px.

## Forma e grid
- Raios: **15px** cartões e cena · **100px** pílulas · 100% botões circulares · 3px detalhes.
- Grade de 4 colunas marcada por "+" nos cruzamentos (12px, linha 1.5px).
- Margem lateral ~72px no desktop. Nav flutuante fixa à direita.

## Componentes
- **Pílula de nav**: altura 44, raio 100, `--surface-2`, texto 14.4 caixa alta + dois pontos "••".
- **Botão primário**: `--slate`, texto branco, ponto branco à direita.
- **Botão-ponto** ("● OUR APPROACH"): branco, sombra suave, ponto preto à esquerda.
- **Cena 3D**: cartão `--night` raio 15 ocupando a largura, objetos em azul/preto/branco brilhantes.
- **Cartão duotone**: imagem convertida para azul monocromático.
- **Título dividido**: "PLAY ▶ REEL" com botão no meio da palavra.

## Movimento
- Curvas da casa: `cubic-bezier(0.4, 0, 0.1, 1)` (geral) e `cubic-bezier(0.35, 0, 0, 1)` (entradas longas).
- Durações: 0.2s (cor/hover) · 0.3s · 0.4s (padrão) · 0.6s (entradas).
- Scroll suave virtual (o scroll nativo é interceptado).
- **Fita azul** (stroke ~28px, pontas arredondadas) desenhada por `stroke-dashoffset` ligado ao scroll.
- Títulos revelados linha a linha, deslizando de baixo e com leve inclinação.
- Cena 3D reage ao mouse (objetos se afastam do cursor).
- `prefers-reduced-motion`: fita já desenhada, cena estática.

## No portfólio do Pablo
Hero com cena 3D de "peças de componente" (blocos do SOMA) que reagem ao cursor · fita azul ligando SOMA → Morphix → Animações → Trajetória · cartões duotone com prints dos apps · "VER ▶ REEL" para um vídeo de microinterações.
