---
name: vercel
description: Use para ver deploys, logs de build ou logs de execução deste portfólio na Vercel.
---

# Vercel neste projeto

- Projeto: `prj_jJoCbELqSXsRSgyVfjixdgsp8sY5`; time: `team_QCAOX5p29lCXIgYhjOw5kDbm`.
- O deploy de produção é automático no push para `main` (`.github/workflows/deploy.yml`).
- Só leia. Deploy manual, rollback, domínios e variáveis de ambiente só com pedido do Pablo.
- Nunca imprima, grave ou commite token nem valores de variáveis (`.env*` e `.vercel` ficam fora do git).

## No computador (CLI com o seu login)

Primeira vez: `npm i -g vercel`, `vercel login`, `vercel link`.

```bash
vercel ls                  # deploys recentes
vercel inspect <url> --logs  # log de build
vercel logs <url>          # logs de execução
```

## Na nuvem (API, ambiente "Portfólio")

A chave fica no ambiente como network secret de `api.vercel.com`; o proxy a anexa.
Não mande o cabeçalho `Authorization` e não peça a chave. Se vier 401/403 ou o host
for bloqueado, a thread não está no ambiente "Portfólio": avise o Pablo.

```bash
T=team_QCAOX5p29lCXIgYhjOw5kDbm
P=prj_jJoCbELqSXsRSgyVfjixdgsp8sY5
# deploys recentes
curl -s "https://api.vercel.com/v7/deployments?projectId=$P&teamId=$T&limit=5"
# log de build de um deploy (id dpl_...)
curl -s "https://api.vercel.com/v3/deployments/<id>/events?teamId=$T&limit=200"
# logs de execução ao vivo (fica aberto; limite o tempo)
curl -s --max-time 20 "https://api.vercel.com/v1/projects/$P/deployments/<id>/runtime-logs?teamId=$T"
```

Filtre a resposta antes de mostrar (ex.: `jq '.deployments[] | {uid,state,url,created}'`).
