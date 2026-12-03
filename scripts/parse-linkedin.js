#!/usr/bin/env node
/**
 * parse-linkedin.js
 * Imports the LinkedIn data export (.zip, "Get a copy of your data") into data/profile.json.
 *
 * Input (first match wins):
 *   node scripts/parse-linkedin.js path/to/export.zip
 *   node scripts/parse-linkedin.js path/to/unzipped-folder
 *   (no argument) → first .zip in uploads/linkedin/, else ./linkedin_data/
 *
 * Files read (only these; contact data like emails/phones is never opened):
 *   Profile.csv                   headline, summary
 *   Positions.csv                 experience
 *   Projects.csv                  projects
 *   Education.csv                 education
 *   Recommendations_Received.csv  recommendations (only VISIBLE ones)
 *   Skills.csv                    skills
 *   Languages.csv                 languages
 *
 * Merge rules (so curated/translated text is never lost):
 *   - Entries are matched by a stable key (company+title, project title, school, author).
 *   - Matched entries keep their text; dates and the "current" flag are refreshed.
 *   - New entries are added with the LinkedIn text in PT and EN (run enhance-profile-ai.js to translate).
 *   - The summary only replaces `about.pt` when it changed on LinkedIn since the last import.
 *   - Nothing is deleted. Pass --replace to rebuild every imported list from the export.
 *
 * No external dependencies. Zip files are extracted with the system `unzip`.
 */

'use strict';

const fs   = require('fs');
const os   = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT         = path.resolve(__dirname, '..');
const PROFILE_PATH = path.join(ROOT, 'data', 'profile.json');
const UPLOAD_DIR   = path.join(ROOT, 'uploads', 'linkedin');
const DEFAULT_DIR  = path.join(ROOT, 'linkedin_data');

const args    = process.argv.slice(2);
const REPLACE = args.includes('--replace');
const inputArg = args.find((a) => !a.startsWith('--'));

// ─── CSV (RFC 4180, quoted fields may contain commas and newlines) ────────────

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }

  // Some exports (e.g. Connections.csv) start with a "Notes:" preamble ending in a blank line.
  let start = 0;
  if (/^notes:?/i.test(rows[0]?.[0] ?? '')) {
    const blank = rows.findIndex((r) => r.length === 1 && !r[0].trim());
    if (blank < 0) return [];
    start = blank + 1;
  }
  if (!rows[start]) return [];
  const headers = rows[start].map((h) => h.trim());
  return rows.slice(start + 1)
    .filter((r) => r.some((c) => c.trim()))
    .map((r) => Object.fromEntries(headers.map((h, i) => [h, (r[i] ?? '').trim()])));
}

function findFile(dir, name) {
  // Exports sometimes nest files in a subfolder; search two levels.
  const direct = path.join(dir, name);
  if (fs.existsSync(direct)) return direct;
  for (const sub of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!sub.isDirectory()) continue;
    const p = path.join(dir, sub.name, name);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function readCsv(dir, name) {
  const file = findFile(dir, name);
  if (!file) { console.warn(`⚠  ${name} não encontrado, pulando`); return null; }
  return parseCsv(fs.readFileSync(file, 'utf-8'));
}

// ─── Input resolution ─────────────────────────────────────────────────────────

function resolveInput() {
  let input = inputArg && path.resolve(inputArg);
  if (!input && fs.existsSync(UPLOAD_DIR)) {
    const zip = fs.readdirSync(UPLOAD_DIR).find((f) => f.toLowerCase().endsWith('.zip'));
    if (zip) input = path.join(UPLOAD_DIR, zip);
  }
  if (!input) input = DEFAULT_DIR;
  if (!fs.existsSync(input)) {
    console.error(`❌  Export não encontrado: ${path.relative(ROOT, input)}`);
    console.error('    Passe o .zip do LinkedIn como argumento ou coloque-o em uploads/linkedin/.');
    process.exit(1);
  }
  if (fs.statSync(input).isDirectory()) return { dir: input, label: path.relative(ROOT, input) };

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'linkedin-'));
  const wanted = ['Profile.csv', 'Positions.csv', 'Projects.csv', 'Education.csv',
    'Recommendations_Received.csv', 'Skills.csv', 'Languages.csv'];
  try {
    // Extract only the files we use (plus any nested copies of them).
    execFileSync('unzip', ['-o', '-q', input, ...wanted, ...wanted.map((w) => `*/${w}`), '-d', tmp], { stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (err) {
    // unzip exits 11 when some patterns match nothing; anything else is a real failure.
    if (err.status !== 11) { console.error('❌  Falha ao extrair o .zip (o comando `unzip` está instalado?)'); process.exit(1); }
  }
  return { dir: tmp, label: path.relative(ROOT, input), cleanup: () => fs.rmSync(tmp, { recursive: true, force: true }) };
}

// ─── Dates ────────────────────────────────────────────────────────────────────

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PT = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "Jan 2025" | "2025" | "2025-01-15" → "2025-01" | "2025" | "" */
function isoMonth(s) {
  const v = (s ?? '').trim();
  let m = v.match(/^([A-Za-z]{3})[a-z]*\s+(\d{4})$/);
  if (m) { const i = MONTHS.indexOf(m[1]); return i < 0 ? m[2] : `${m[2]}-${String(i + 1).padStart(2, '0')}`; }
  m = v.match(/^(\d{4})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}`;
  m = v.match(/^(\d{4})$/) || v.match(/(\d{4})$/);
  return m ? m[1] : '';
}

function label(iso, lang) {
  if (!iso) return '';
  const [y, mo] = iso.split('-');
  if (!mo) return y;
  const i = Number(mo) - 1;
  return lang === 'pt' ? `${PT[i]} de ${y}` : `${EN[i]} ${y}`;
}

function period(start, end) {
  const s = isoMonth(start), e = isoMonth(end);
  if (!s && !e) return { pt: '', en: '' };
  return {
    pt: `${label(s, 'pt')} — ${e ? label(e, 'pt') : 'Atual'}`,
    en: `${label(s, 'en')} — ${e ? label(e, 'en') : 'Present'}`,
  };
}

const same = (text) => ({ pt: text, en: text });
const norm = (s) => (s ?? '').toString().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const hash = (s) => crypto.createHash('sha256').update(s ?? '').digest('hex').slice(0, 16);

/** Keeps existing entries (and their text), refreshes `refresh` fields, appends new ones. */
function merge(existing = [], incoming, keyOf, refresh) {
  if (REPLACE) return { list: incoming, added: incoming.length };
  const out = existing.map((e) => ({ ...e }));
  const index = new Map(out.map((e, i) => [keyOf(e), i]));
  let added = 0;
  for (const item of incoming) {
    const k = keyOf(item);
    if (index.has(k)) { const e = out[index.get(k)]; refresh.forEach((f) => { if (item[f] !== undefined) e[f] = item[f]; }); }
    else { out.push(item); index.set(k, out.length - 1); added++; }
  }
  return { list: out, added };
}

/** Start month of an entry; older entries only have the PT period label ("julho de 2025 — Atual"). */
function startOf(e) {
  if (e.startedOn) return e.startedOn;
  const m = (e.period?.pt ?? '').match(/^([a-zç]+) de (\d{4})/i) || (e.period?.pt ?? '').match(/^()(\d{4})/);
  if (!m) return '';
  const i = PT.indexOf(m[1].toLowerCase());
  return i < 0 ? m[2] : `${m[2]}-${String(i + 1).padStart(2, '0')}`;
}
const byStartDesc = (a, b) => startOf(b).localeCompare(startOf(a));

// ─── Main ─────────────────────────────────────────────────────────────────────

function main() {
  const { dir, label: source, cleanup } = resolveInput();
  const existing = JSON.parse(fs.readFileSync(PROFILE_PATH, 'utf-8'));
  const profile  = { ...existing };
  const report   = [];
  const sources  = { ...(existing.sources ?? {}) };
  const prev     = sources.linkedinExport ?? {};

  try {
    // Profile.csv: headline + summary
    const p = readCsv(dir, 'Profile.csv')?.[0];
    if (p) {
      const headline = p['Headline'] ?? '';
      if (headline) {
        profile.headline = { pt: headline, en: existing.headline?.en && existing.headline.pt === headline ? existing.headline.en : headline };
        report.push('headline');
      }
      const summary = p['Summary'] ?? '';
      const summaryHash = hash(summary);
      // First import only records the hash: the current about text is treated as curated.
      if (summary && prev.summaryHash && prev.summaryHash !== summaryHash) {
        profile.about = { pt: summary, en: existing.about?.en ?? summary };
        report.push('about (resumo mudou no LinkedIn)');
      } else if (summary && !existing.about) {
        profile.about = same(summary);
        report.push('about');
      }
      prev.summaryHash = summaryHash;
    }

    // Positions.csv → experience
    const positions = readCsv(dir, 'Positions.csv');
    if (positions) {
      const incoming = positions
        .filter((r) => r['Company Name'])
        .map((r) => {
          const title = r['Title'] ?? '';
          const company = r['Company Name'];
          const desc = r['Description'] || '';
          return {
            title: same(title),
            company,
            period: period(r['Started On'], r['Finished On']),
            description: same(desc),
            current: !r['Finished On'],
            startedOn: isoMonth(r['Started On']),
            finishedOn: isoMonth(r['Finished On']) || null,
          };
        });
      // Existing entries have no startedOn yet: match on company + title (PT or EN).
      const keyOf = (e) => `${norm(e.company)}|${norm(e.title?.pt ?? e.title)}`;
      const altKey = new Map((existing.experience ?? []).map((e) => [`${norm(e.company)}|${norm(e.title?.en)}`, keyOf(e)]));
      const { list, added } = merge(existing.experience, incoming, (e) => altKey.get(keyOf(e)) ?? keyOf(e), ['period', 'current', 'startedOn', 'finishedOn']);
      profile.experience = list.sort((a, b) => (b.current - a.current) || byStartDesc(a, b));
      report.push(`experiência: ${incoming.length} no LinkedIn, ${added} nova(s)`);
    }

    // Projects.csv
    const projects = readCsv(dir, 'Projects.csv');
    if (projects) {
      const incoming = projects.filter((r) => r['Title']).map((r) => ({
        name: r['Title'],
        linkedinTitle: r['Title'],
        description: same(r['Description'] ?? ''),
        url: r['Url'] || null,
        period: period(r['Started On'], r['Finished On']),
        startedOn: isoMonth(r['Started On']),
        finishedOn: isoMonth(r['Finished On']) || null,
      }));
      // Curated entries may use a short name; linkedinTitle keeps the link to the LinkedIn project.
      const { list, added } = merge(existing.projects, incoming, (e) => norm(e.linkedinTitle ?? e.name), ['period', 'startedOn', 'finishedOn']);
      profile.projects = list.sort(byStartDesc);
      report.push(`projetos: ${incoming.length} no LinkedIn, ${added} novo(s)`);
    }

    // Education.csv
    const education = readCsv(dir, 'Education.csv');
    if (education) {
      const incoming = education.filter((r) => r['School Name']).map((r) => ({
        school: r['School Name'],
        degree: same(r['Degree Name'] ?? ''),
        notes: same(r['Notes'] ?? ''),
        period: period(r['Start Date'], r['End Date']),
        startedOn: isoMonth(r['Start Date']),
        finishedOn: isoMonth(r['End Date']) || null,
      }));
      const { list, added } = merge(existing.education, incoming, (e) => norm(e.school), ['period', 'startedOn', 'finishedOn']);
      profile.education = list.sort(byStartDesc);
      report.push(`formação: ${incoming.length} no LinkedIn, ${added} nova(s)`);
    }

    // Recommendations_Received.csv (public on the profile; hidden ones are skipped)
    const recs = readCsv(dir, 'Recommendations_Received.csv');
    if (recs) {
      const incoming = recs
        .filter((r) => r['Text'] && (!r['Status'] || r['Status'].toUpperCase() === 'VISIBLE'))
        .map((r) => ({
          author: `${r['First Name'] ?? ''} ${r['Last Name'] ?? ''}`.trim(),
          role: r['Job Title'] ?? '',
          company: r['Company'] ?? '',
          text: r['Text'],
          date: (r['Creation Date'] ?? '').split(/[ ,]/)[0],
          featured: true,
        }));
      const { list, added } = merge(existing.recommendations, incoming, (e) => norm(e.author), ['role', 'company', 'text', 'date']);
      profile.recommendations = list;
      report.push(`recomendações: ${incoming.length} visíveis, ${added} nova(s)`);
    }

    // Skills.csv → union, keeping the curated order first
    const skills = readCsv(dir, 'Skills.csv');
    if (skills) {
      const names = skills.map((r) => r['Name']).filter(Boolean);
      const hidden = new Set((existing.skillsHidden ?? []).map(norm));
      const current = REPLACE ? [] : (existing.skills ?? []);
      const seen = new Set(current.map(norm));
      const extra = names.filter((n) => !seen.has(norm(n)) && !hidden.has(norm(n)));
      profile.skills = [...current, ...extra];
      report.push(`skills: ${names.length} no LinkedIn, ${extra.length} nova(s)`);
    }

    // Languages.csv
    const langs = readCsv(dir, 'Languages.csv');
    if (langs) {
      profile.languages = langs.filter((r) => r['Name']).map((r) => ({ name: r['Name'], proficiency: r['Proficiency'] ?? '' }));
      report.push(`idiomas: ${profile.languages.length}`);
    }

    sources.linkedinExport = { ...prev, importedAt: new Date().toISOString().slice(0, 10) };
    profile.sources = sources;
  } finally {
    cleanup?.();
  }

  fs.writeFileSync(PROFILE_PATH, JSON.stringify(profile, null, 2) + '\n', 'utf-8');
  console.log(`✅  data/profile.json atualizado a partir de ${source}${REPLACE ? ' (--replace)' : ''}`);
  report.forEach((r) => console.log(`    · ${r}`));
}

main();
