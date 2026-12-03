# Design System A · Geométrico (base: rauno.me)

Extraído dos estilos computados do site ao vivo em 03/12/2026. Adaptado para o portfólio do Pablo.

## Essência
Cartazes brancos sobre papel cinza claro. Uma forma primária gigante (círculo, quadrado ou triângulo) por quadro, tipografia grotesca grande e solta, nada de sombra, nada de raio. O movimento é o scroll vertical virando navegação horizontal entre quadros.

## Cores
| Token | Valor | Uso |
|---|---|---|
| `--paper` | `#EDEDED` | fundo da página |
| `--frame` | `#FFFFFF` | quadros/cartazes |
| `--ink` | `#000000` | texto principal |
| `--ink-soft` | `#171717` | texto secundário forte |
| `--muted` | `#6F6F6F` | legendas, rótulos |
| `--rule` | `#8F8F8F` | traços do minimapa, bordas 1px |
| `--yellow` | `#FFFF02` (alto contraste `#FFEF00`) | forma principal do hero |
| `--orange` | `#FF6100` / `#FF4D00` | segunda forma |
| `--red` | `rgb(244,40,0)` | alerta, destaque raro |
| `--blue` | `rgb(5,111,247)` | links, terceira forma |
| `--green` | `rgb(0,175,63)` | status |
| `--neon1` / `--neon2` | `rgb(209,255,0)` / `rgb(0,243,255)` | acentos pontuais |

Regra: no máximo uma cor primária por quadro, sempre como forma chapada.

## Tipografia
- Família: grotesca neutra (original: fonte própria "dd"; substituto livre: **Inter Tight**), pesos **400 e 500 apenas**.
- Mono: **JetBrains Mono 400** para rótulos e contadores.
- Escala: 16 (corpo) · 32 · 75 · 85 (títulos de quadro) · 720px (letra-cartaz gigante, recortada pelo quadro).
- Entrelinha justa (~1.05) nos títulos, recuo alternado de linha ("escada") no texto do hero.

## Forma e grid
- Quadro: 854×512 (16:10 aprox.), raio 0, sem sombra.
- Gap entre quadros 24px. Rótulo do quadro em 13px acima, cor `--muted`.
- Raios existem só em controles: 12px (cartões pequenos), 9999px (pílulas/círculos).
- Bordas: 1px sólida `--rule`.

## Componentes
- **Minimapa de ticks**: linha de traços verticais 2×16px; o atual vira um retângulo vazado 30×16 com borda 1.5px.
- **Quadro-cartaz**: fundo branco, letra gigante recortada + forma geométrica + texto curto.
- **Contador** `01 / 06` em mono no rodapé.
- **Foco**: anel 2px sólido.

## Movimento
- Scroll vertical controla trilho horizontal com suavização (lerp ~0.09 por frame).
- Formas fazem parallax e rotação proporcional à distância do centro.
- Entradas: `opacity` 0 → 1, `0.35s ease-in-out`, atraso 0.8s (sequência de quadros).
- Hover: `background/border 0.2s ease-in-out 0.2s`.
- Animação de trajetória com `offset-path` (elemento segue uma linha).
- `prefers-reduced-motion`: trilho sem suavização, formas paradas.

## No portfólio do Pablo
Cada capítulo vira um quadro: Hero (círculo amarelo) · SOMA (S + quadrado azul) · Morphix (M + triângulo laranja) · 650 animações (grade de pontos) · Trajetória · Contato.
