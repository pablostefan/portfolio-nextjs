# Design System · Cromo (escolhido em 03/12/2026)

Base: protótipo `cinematico/3-cromo.html` + `chrome.js`. Referências: Crema Lab (reel "sites cinematográficos"), Latente e Veyl Nacre (Awwwards).

## Essência
Editorial e calmo. Um único protagonista: uma gota de metal líquido em 3D (Three.js) que reage ao scroll e ao mouse. Fundo de papel quente, serifa grande com itálico expressivo, quase nenhuma cor além do cromo. O site é bonito primeiro; o trabalho do Pablo aparece como conteúdo e em detalhes escondidos (easter eggs).

## Cores
| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#EFEAE2` | fundo (papel quente) |
| `--ink` | `#161412` | texto, botão primário |
| `--muted` | `#6E665C` | corpo secundário, rótulos |
| `--line` | `#CFC7BB` | bordas, régua de progresso |
| `--shadow` | `rgba(0,0,0,.14)` | sombra de contato da gota |
| Cromo | metal 1, rugosidade .06, iridescência .35 | a gota |
| Gêmea | `#161412`, metal .9, rugosidade .25 | segunda versão (capítulo de comparação) |

### Temas claro e escuro (decidido em 03/12/2026)
O original é o tema **claro**; a variação **Noite** é o tema **escuro**. Protótipo: `cinematico/3t-cromo-temas.html`.

| Token | Claro | Escuro |
|---|---|---|
| `--bg` | `#EFEAE2` | `#0E0D0C` |
| `--ink` | `#161412` | `#EFE6D8` |
| `--muted` | `#6E665C` | `#9C9284` |
| `--line` | `#CFC7BB` | `#2E2A26` |
| `--accent` | — | `#E9D3A5` |
| Gota | cromo `#ffffff`, rugosidade .06, iridescência .35 | metal champanhe `#E9D3A5`, rugosidade .10, iridescência .15 |
| Gêmea | `#161412` | `#6A6E75` |
| Sombra de contato | .14 | .55 |
| Luz | ambiente 1.0 | ambiente .75 + luz de recorte quente `#FFB46B` à esquerda e fria `#7AA2FF` à direita |

- Botão de tema no topo (interruptor + rótulo mono CLARO/ESCURO), atributo `data-theme` no `<html>`.
- Primeira visita segue `prefers-color-scheme`; a escolha fica salva (`localStorage`, chave `cromo-theme`).
- A troca interpola fundo, metal, sombra e luzes em ~1s (lerp .08 por quadro), nunca corta seco.

## Tipografia
- Display: **Instrument Serif** 400, normal + *itálico* para a palavra de destaque. Tamanho `clamp(64px, 10vw, 176px)`, entrelinha .86, tracking −.035em.
- Corpo: **Inter Tight** 400/500, 18px, entrelinha 1.55.
- Rótulos: **JetBrains Mono** 11px, caixa alta, tracking .08em.
- Logo: "Pablo Stefan" em Instrument Serif itálico 24px.

## Layout
- Capítulos de 100vh; texto alterna esquerda/direita, e a gota vai para o lado oposto.
- Índice lateral fixo à esquerda (01–05, traço que cresce no ativo) e régua de progresso fina à direita.
- Coluna de texto até 640px / 48vw. No celular: gota no topo, texto embaixo com degradê do fundo.

## Componentes
- Botões: retângulo reto, borda 1px `--line`; primário preenchido `--ink`.
- Números grandes (stats) em display 34px com rótulo mono.
- Grão de ruído sutil (opacidade .06) sobre a página inteira.

## Movimento
- Curva da casa: `cubic-bezier(.65, 0, .15, 1)`; títulos revelam linha a linha (sobe 108% + rotação 3°, 1.1s, atraso de .08s por linha).
- Gota: líquida no início (ruído senoidal), vira celular (superelipsoide) no capítulo 2, ondula no 3, divide em duas no 4, volta a ser gota no contato. Scroll suavizado (lerp .06), parallax de mouse.
- `prefers-reduced-motion`: gota parada, textos sem transição.

## Conteúdo e easter eggs
Capítulos: Feito para fluir · A forma segue o sistema (SOMA) · 650+ ondas (animações) · Duas versões, uma verdade (Morphix) · Vamos conversar.
Easter eggs possíveis: gota reage a clique como gota d'água; console com mensagem para devs; capítulo escondido via Konami.
