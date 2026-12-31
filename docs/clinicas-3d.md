# /clinicas com cena 3D (31/12/2026)

**Objetivo:** mesmo nível visual do portfólio e texto voltado a conseguir conversa no WhatsApp.

**Capítulos e cena** (mesmo celular, uma peça vira a outra no scroll):
1. Mensagens sem resposta soltas no espaço.
2. Elas viram uma conversa respondida.
3. A conversa vira agenda: um horário livre é preenchido.
4. A agenda vira busca no Google com a clínica.
- Blocos sólidos: passos, perguntas, quem faz. Capítulo final: consulta confirmada e convite.

**Módulos**
- `components/nucleo/studio.ts` (novo): esconde renderer, luzes, tamanho de tela e descarte. Usado pelos dois motores.
- `components/nucleo/phone.ts` (novo): esconde a geometria e o enquadramento do celular. Idem.
- `components/clinicas/scene/` (novo): esconde como a história da clínica é encenada (`cards.ts` desenha, `dock.ts` diz quando a mensagem é bloco 3D ou plana na tela, `engine.ts` anima).
- `Stage.tsx` ganha um hook para montar qualquer motor. Sem dependência nova.
- Regra de negócio: não há; textos em `content/clinicas.json`. Tela e WebGL são o detalhe externo.

**Enquadramento no celular:** no primeiro capítulo o texto é o mais alto da página; `engine.ts` mede onde começa o rótulo e encolhe o aparelho até sobrar um respiro. Do segundo em diante ele volta ao tamanho normal.

**Restrições:** paleta atual; sem preço, "grátis", "antes e depois", depoimento ou número inventado; Safari sem entrada de texto animada.

**Pronto quando:** tsc, build, e2e, 8 telas sem sobreposição nem erro, portfólio igual ao de antes, revisão independente.
