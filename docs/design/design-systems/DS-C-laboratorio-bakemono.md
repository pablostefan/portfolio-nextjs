# Design System C · Laboratório (base: bakemono.space)

Extraído dos estilos computados do site ao vivo em 03/12/2026. Adaptado para o portfólio do Pablo.

## Essência
Preto absoluto com grão, uma coluna estreita central e componentes vivos dentro de molduras finas. O título é uma frase só, com a primeira parte clara e o resto em cinza. Um único acento rosa-vermelho. O movimento é físico, com molas de verdade.

## Cores
| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#000000` | fundo |
| `--panel` | `#0A0A0A` a `#171717` | interior das molduras |
| `--line` | `#262626` | bordas 1px das molduras |
| `--ink` | `#D4D4D4` | texto principal |
| `--muted` | `#737373` | resto do título, rótulos |
| `--muted-2` | `#525252` | texto terciário |
| `--accent` | `#F43F5E` | logo, ponto final, barra de progresso |
| `--accent-80` | `rgba(244,63,94,.8)` | preenchimentos |

## Tipografia
- Corpo e títulos: **Manrope** 400 (600 para ênfase).
- Logo/display: **Gelegar** (substituto livre: **Unbounded** ou **Syne** 700).
- Rótulos: **Geist Mono**, 12px, CAIXA ALTA, letter-spacing 0.6px.
- Escala: 12 · 16 · 18 · 20 · 64px. Título de 64px com entrelinha 1.1.

## Forma e grid
- Coluna central de 640px. Molduras de largura total da coluna, borda 1px `--line`, raio 0.
- Barra superior de cada moldura com rótulo "↗ NOME" alinhado à direita.
- Linhas horizontais repetidas (scanlines) como separador entre molduras e rodapé.
- Grão de ruído sobre o fundo inteiro.

## Componentes
- **Moldura de demo**: barra de título, área de 300px de altura com o componente vivo, legenda opcional.
- **Componentes vivos**: player de música, abas fluidas, switch, sheet, etc.
- **Rodapé**: "EST. 1993" à esquerda, "CRAFTING..." à direita, mono 12px.
- **Nav**: X / GITHUB / MAIL em mono separados por barra.

## Movimento
- **Mola oficial** em CSS puro:
  `--spring-easing: linear(0, 0.01, 0.03, 0.14, 0.28 7%, 0.72, 0.94 17%, 1.02, 1.08, 1.12, 1.15, 1.16 26% 28%, 1.15, 1.13 33%, 1.05 40%, 1.02, 0.99, 0.98, 0.97 54% 57%, 1 70% 100%)`
- Durações da mola: 0.5s · 0.7s · 1s · 1.5s.
- Molduras entram com fade + subida curta ao entrar na tela; o conteúdo interno começa desfocado e foca.
- Glow vermelho difuso atrás do logo.
- `prefers-reduced-motion`: troca a mola por fade de 0.2s.

## No portfólio do Pablo
Título "Arquiteto mobile construindo os componentes e as animações que rodam em 650+ pontos do app da XP." · molduras: Controles SOMA · Bottom sheet Caju · Gráficos · Morphix (diff arrastável) · Semântica/acessibilidade · lista de experiência em mono.
