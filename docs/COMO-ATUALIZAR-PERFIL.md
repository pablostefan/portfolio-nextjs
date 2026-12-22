# Como Atualizar o Perfil e Certificações

Guia prático para atualizar os dados do site a partir de PDFs do LinkedIn e certificados.

---

## Visão Geral

O site usa **GitHub Actions** para processar PDFs automaticamente. O fluxo é:

```
Upload de PDF → merge na main → Action roda script → PR com o JSON atualizado → você aprova o CI e faz o merge → deploy automático
```

Existem **dois pipelines independentes**:

| Pipeline | Pasta de upload | Script | JSON gerado | Workflow |
|----------|----------------|--------|-------------|----------|
| **Perfil LinkedIn** | `uploads/linkedin/` | `parse-linkedin-pdf.js` + `enhance-profile-ai.js` | `data/profile.json` | `update-profile-pdf.yml` |
| **Certificações** | `uploads/certs/` | `parse-cert-pdfs.js` | `data/certifications.json` | `update-certifications.yml` |

---

## 1. Atualizar Perfil (LinkedIn PDF)

### Passo a passo

1. **Exportar PDF do LinkedIn**
   - Abra seu perfil no LinkedIn
   - Clique em `Mais` → `Salvar como PDF`
   - Salve o arquivo (qualquer nome `.pdf`)

2. **Colocar o PDF na pasta certa**
   ```bash
   cp ~/Downloads/Profile.pdf uploads/linkedin/
   ```

3. **Levar o PDF para a main** (por PR, se a main exigir PR)
   ```bash
   git add uploads/linkedin/
   git switch -c upload/linkedin
   git commit -m "chore: upload LinkedIn PDF for profile update"
   git push -u origin upload/linkedin   # abra o PR e faça o merge
   ```

4. **O que acontece automaticamente:**
   - GitHub Action detecta o PDF em `uploads/linkedin/`
   - `parse-linkedin-pdf.js` extrai: resumo (about), experiências, skills
   - `enhance-profile-ai.js` melhora o texto PT e gera tradução EN com IA (GPT-4o)
   - `data/profile.json` é atualizado
   - A Action abre um PR `bot/profile-pdf-…` que atualiza o JSON e **apaga** o PDF
   - No PR, clique em **Approve workflows to run**, espere o CI e faça o merge
   - O merge dispara o `deploy.yml`

5. **Verificar resultado**
   - Veja o diff no PR aberto pela Action
   - Acesse o site para confirmar as mudanças

### Opção: pular a IA

Caso queira apenas o parse bruto (sem melhoria de texto), use o workflow manualmente:

- Vá em **Actions** → **Update Profile from LinkedIn PDF** → **Run workflow**
- Marque a checkbox `skip_ai = true`

### Opção: rodar localmente

```bash
# Apenas parse (sem IA)
npm run update-profile:pdf

# Parse + IA (precisa de GITHUB_TOKEN ou OPENAI_API_KEY)
GITHUB_TOKEN=ghp_xxx npm run update-profile

# Apenas IA (assumindo que parse já rodou)
GITHUB_TOKEN=ghp_xxx npm run update-profile:ai
```

### O que o parser extrai do PDF

| Campo | Origem no PDF | Destino no JSON |
|-------|--------------|----------------|
| Resumo/About | Seção "Summary" | `about.pt` / `about.en` |
| Experiências | Seção "Experience" | `experience[]` com título, empresa, período, descrição |
| Skills | Seção "Skills" (top 10) | `skills[]` |

> **Merge inteligente:** o parser preserva traduções EN que já existem no `profile.json`. Só sobrescreve campos que vieram do PDF.

---

## 2. Adicionar Certificações (PDFs)

### Passo a passo

1. **Obter os PDFs dos certificados**
   - Certiport (Apple): baixe pelo portal [verify.certiport.com](https://verify.certiport.com)
   - XP Educação: baixe pelo portal da XP
   - Outros: qualquer PDF de certificado funciona (modo genérico)

2. **Colocar os PDFs na pasta certa**
   ```bash
   cp ~/Downloads/certificado_*.pdf uploads/certs/
   cp ~/Downloads/"App Development with Swift.pdf" uploads/certs/
   ```

3. **Levar o PDF para a main** (por PR, se a main exigir PR)
   ```bash
   git add uploads/certs/
   git switch -c upload/certs
   git commit -m "chore: upload certification PDFs"
   git push -u origin upload/certs   # abra o PR e faça o merge
   ```

4. **O que acontece automaticamente:**
   - GitHub Action detecta PDFs em `uploads/certs/`
   - `parse-cert-pdfs.js` detecta o formato de cada PDF automaticamente
   - `data/certifications.json` é atualizado (merge com existentes)
   - A Action abre um PR `bot/certifications-…` que atualiza o JSON e **apaga** os PDFs
   - No PR, clique em **Approve workflows to run**, espere o CI e faça o merge
   - O merge dispara o deploy na Vercel

> Para a Action abrir PRs, ligue **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests**.

### Opção: rodar localmente

```bash
npm run update-certs
```

### Formatos de certificado suportados

| Formato | Como detecta | O que extrai |
|---------|-------------|-------------|
| **Certiport** (Apple) | URL `verify.certiport.com` ou código `XXXX-XXXX` | Nome, credential ID, data de emissão |
| **XP Educação** | Texto "xp educa" ou nome do arquivo `certificado_` | Nome do curso, data de conclusão |
| **Genérico** | Fallback | Usa o nome do arquivo como nome do certificado |

### Merge de certificados

- Certificados existentes são **preservados** se não houver PDF novo
- Match por `credentialId` ou `id` (slug do nome do arquivo)
- URLs do **Credly** são preservadas (nunca sobrescritas pelo parser)
- Ordenação: válidos primeiro (por data desc), expirados por último

> **Dica:** para adicionar a URL do badge Credly a um certificado, edite `data/certifications.json` manualmente e adicione o campo `credentialUrl` com o link do Credly. O parser preservará esse valor.

---

## 3. Export completo do LinkedIn (.zip): projetos, formação, recomendações

O PDF do perfil não traz projetos, formação nem recomendações. O export de dados traz.

1. No LinkedIn: **Configurações** → **Privacidade de dados** → **Obter uma cópia dos seus dados**. Escolha os itens que quiser (Perfil, Cargos, Projetos, Formação, Recomendações, Competências, Idiomas) ou o arquivo completo. O link chega por e-mail.
2. Rode localmente, apontando para o `.zip` baixado:
   ```bash
   npm run update-profile:linkedin -- ~/Downloads/Basic_LinkedInDataExport.zip
   GITHUB_TOKEN=ghp_xxx npm run update-profile:linkedin:ai   # traduz para EN só o que é novo
   ```
3. Confira o diff de `data/profile.json` e faça commit **só desse arquivo**.

> ⚠️ **Nunca faça commit do `.zip`.** Ele tem e-mails, telefone, mensagens e conexões, e este repositório é público: o que entra no histórico do git fica lá para sempre. O `.gitignore` já ignora `*.zip` e `linkedin_data/`.

**Alternativa remota:** **Actions** → **Update Profile from LinkedIn Export** → **Run workflow**, colando uma URL direta e temporária do `.zip`. O arquivo só existe dentro do runner e não é commitado. Apague o link depois.

### O que o import lê

| Arquivo do export | Vai para |
|---|---|
| `Profile.csv` | `headline`; `about` só quando o resumo mudou no LinkedIn desde o último import |
| `Positions.csv` | `experience` |
| `Projects.csv` | `projects` |
| `Education.csv` | `education` |
| `Recommendations_Received.csv` | `recommendations` (só as visíveis no perfil) |
| `Skills.csv` | `skills` (acrescenta as novas no fim) |
| `Languages.csv` | `languages` |

Nenhum outro arquivo do export é aberto (e-mails, telefones, mensagens e conexões ficam de fora).

### Regras de merge

- Texto que você já editou ou traduziu **nunca é sobrescrito**. Itens existentes só têm datas e "atual" atualizados.
- Itens novos entram com o texto do LinkedIn em PT e EN iguais; `--only-new` da IA traduz só esses.
- Nada é apagado. Para refazer tudo a partir do LinkedIn: `npm run update-profile:linkedin -- export.zip --replace`.
- Para esconder uma recomendação, mude `"featured": false`. Para esconder uma skill, adicione o nome em `"skillsHidden"`.

---

## 4. Textos e configurações do site (`content/site.json`)

Tudo que não é dado de carreira fica em `content/site.json`: títulos e textos de cada capítulo (PT/EN), links de contato, cores e materiais dos temas claro e escuro, e as fontes de dados (usuário do GitHub, topic `portfolio`, repositórios em destaque, usuário do Medium).

- Em títulos, cada item da lista é uma linha e `*palavra*` vira itálico.
- Mudou um texto? Edite o JSON e faça commit. Não precisa mexer em componente.

As páginas leem tudo por uma função só, `getSiteContent(locale)` em `lib/content.ts`, que junta:

| Fonte | Como atualiza |
|---|---|
| `content/site.json` | manual (textos, links, tema) |
| `data/profile.json` | export do LinkedIn (seção 3) ou PDF (seção 1) |
| GitHub | automático, repositórios listados em `sources.githubFeatured` (ou, se vazio, com o topic `portfolio`) |
| Credly | automático, a partir de `data/certifications.json` |
| Medium | automático, RSS `medium.com/feed/@pablo.stefan` (últimos 3 posts) |

Se GitHub, Credly ou Medium estiverem fora do ar, a página continua funcionando com listas vazias.

---

## 5. Variáveis de Ambiente Necessárias

### No GitHub (Secrets do repositório)

| Secret | Onde configurar | Para quê |
|--------|----------------|----------|
| `GITHUB_TOKEN` | Automático (Actions) | GitHub Models API (IA) — já vem grátis |
| `VERCEL_TOKEN` | Settings → Secrets → Actions | Deploy na Vercel |

### Local (`.env.local` ou variáveis de shell)

| Variável | Para quê |
|----------|----------|
| `GITHUB_TOKEN` | Rodar `enhance-profile-ai.js` localmente via GitHub Models |
| `OPENAI_API_KEY` | Alternativa: usar OpenAI direto em vez de GitHub Models |

> O script de IA tenta `OPENAI_API_KEY` primeiro. Se não encontrar, usa `GITHUB_TOKEN` com GitHub Models (grátis com Copilot).

---

## 6. Estrutura dos Arquivos de Dados

### `data/profile.json`

```jsonc
{
  "about": {
    "pt": "Texto de apresentação em português...",
    "en": "Presentation text in English..."
  },
  "experience": [
    {
      "title": { "pt": "Título PT", "en": "Title EN" },
      "company": "Nome da Empresa",
      "period": { "pt": "julho de 2025 — Atual", "en": "July 2025 — Present" },
      "description": { "pt": "Descrição...", "en": "Description..." },
      "current": true
    }
  ],
  "skills": ["Flutter", "Dart", "TypeScript", "..."],
  "medium": "https://medium.com/@pablo.stefan"
}
```

### `data/certifications.json`

```jsonc
{
  "certifications": [
    {
      "id": "app-development-with-swift-certified-user",
      "name": "App Development with Swift — Certified User",
      "issuer": "Certiport",
      "issueDate": "2025-01",
      "expiryDate": null,
      "credentialId": "Cw3V-DwzA",
      "credentialUrl": "https://verify.certiport.com"
    }
  ]
}
```

---

## 7. Troubleshooting

| Problema | Causa | Solução |
|----------|-------|---------|
| Action não disparou | PDF não está em `uploads/linkedin/` ou `uploads/certs/` | Verificar o path exato no commit |
| Profile não mudou | PDF não tem seção "Summary" ou "Experience" legível | Verificar o output da Action nos logs |
| IA não rodou | `skip_ai` marcado ou GITHUB_TOKEN sem permissão `models:read` | Verificar permissions do workflow |
| Certificado duplicado | Mesmo `credentialId` já existe | Normal — o parser faz merge e atualiza |
| Deploy não aconteceu | O PR aberto pela Action ainda não recebeu merge | Fazer o merge do PR |
| Action falhou ao abrir o PR | Permissão de criar PR desligada | Settings → Actions → General → Allow GitHub Actions to create and approve pull requests |
| Texto em EN ficou igual ao PT | IA falhou silenciosamente | Rodar `npm run update-profile:ai` manualmente com token válido |

---

## Resumo Rápido (Cheat Sheet)

```bash
# === ATUALIZAR PERFIL ===
cp ~/Downloads/Profile.pdf uploads/linkedin/
git add uploads/linkedin/ && git commit -m "chore: upload LinkedIn PDF" && git push

# === ADICIONAR CERTIFICADOS ===
cp ~/Downloads/*.pdf uploads/certs/
git add uploads/certs/ && git commit -m "chore: upload cert PDFs" && git push

# === RODAR LOCALMENTE ===
npm run update-profile:pdf          # só parse
npm run update-profile              # parse + IA
npm run update-certs                # certificados
```

---

*Última atualização: Abril 2026*
