import type { CSSProperties } from 'react';
import content from '@/content/modelos.json';
import site from '@/content/site.json';
import { Inline, Rich, Title } from '@/components/nucleo/Text';
import { FilmPlayer } from './FilmPlayer';
import './modelos.css';

const { models, nav, hero, cta } = content;
type Model = (typeof models)[number];

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;
const clinics = '/clinicas';
const files = '/clinicas/modelos';
const siteHref = (id: string) => `${files}/${id}/site`;
const whatsappHref = `${site.links.whatsapp}?text=${encodeURIComponent(cta.message)}`;
const look = ({ id, color, ink }: Model) => ({ '--m': color, '--mi': ink, '--mf': `modelo-${id}` }) as CSSProperties;

/** Each name is set in its own site's typeface, cut down to the letters of that name. */
const faces = models
  .map(({ id }) => `@font-face{font-family:modelo-${id};src:url(${files}/letras/${id}.woff2) format('woff2');font-display:swap}`)
  .join('');

export function ModelFonts() {
  return <style dangerouslySetInnerHTML={{ __html: faces }} />;
}

interface FilmProps {
  name: string;
  width: number;
  height: number;
  className: string;
  eager?: boolean;
}

/** A still picture with the silent film over it; the film only shows once it is really playing. */
function Film({ name, width, height, className, eager }: FilmProps) {
  const src = `${files}/previas/${name}`;
  return (
    <span className={`film ${className}`} style={{ aspectRatio: `${width} / ${height}` }} aria-hidden="true">
      <img src={`${src}.webp`} alt="" width={width} height={height} loading={eager ? 'eager' : 'lazy'} />
      <video data-film src={`${src}.mp4`} muted loop playsInline preload="none" tabIndex={-1} />
    </span>
  );
}

/** The five sites side by side in one film: columns on wide screens, rows on upright ones. */
export function ModelStrip({ eager }: { eager?: boolean }) {
  return (
    <>
      <div className="strip">
        <Film name="colunas" width={1950} height={760} className="strip-wide" eager={eager} />
        <Film name="linhas" width={780} height={960} className="strip-tall" eager={eager} />
        <ul>
          {models.map((model) => (
            <li key={model.id} style={look(model)}>
              <a href={siteHref(model.id)}>
                <span className="strip-name"><b>{model.name}</b> <span>{model.kind}</span></span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <FilmPlayer pause={nav.pause} play={nav.play} />
    </>
  );
}

export function ModelsHeader() {
  return (
    <>
      <a className="skip mono" href="#content">Pular para o conteúdo</a>
      <header className="top still">
        <a className="logo" href="/pt">{site.brand.name}</a>
        <nav className="mono" aria-label={nav.label}>
          <a href={clinics}>{nav.clinics}</a>
          <a className="hide-sm" href={whatsappHref} {...ext}>WhatsApp</a>
        </nav>
      </header>
    </>
  );
}

export function ModelsHero() {
  return (
    <section className="mod-hero" aria-labelledby="modelos-t">
      <div className="mod-intro">
        <Title lines={hero.title} as="h1" id="modelos-t" />
        <div className="body"><Rich text={hero.body} /></div>
      </div>
      <ModelStrip eager />
    </section>
  );
}

/** One site on a band of its own colour: the computer and the phone version, moving. */
export function ModelBand({ model }: { model: Model }) {
  const { id, name, kind, text } = model;
  return (
    <section className="mod" id={id} style={look(model)} aria-labelledby={`${id}-t`}>
      <div className="mod-films">
        <Film name={`${id}-larga`} width={1600} height={1000} className="mod-wide" />
        <Film name={`${id}-alta`} width={584} height={1170} className="mod-tall" />
      </div>
      <div className="mod-text">
        <h2 id={`${id}-t`}>{name}</h2>
        <div>
          <p className="mono">{kind}</p>
          <p>{text}</p>
          <a className="mod-open mono" href={siteHref(id)} aria-label={`${content.open}: ${name}`}>{content.open}</a>
        </div>
      </div>
    </section>
  );
}

export function ModelsCta() {
  return (
    <section className="mod-cta" aria-labelledby="conversar-t">
      <h2 className="sec" id="conversar-t"><Inline text={cta.title} /></h2>
      <p className="lead">{cta.text}</p>
      <p className="links mono">
        <a className="p" href={whatsappHref} {...ext}>{cta.label}</a>
        <a href={clinics}>{cta.more}</a>
      </p>
    </section>
  );
}
