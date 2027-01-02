import content from '@/content/clinicas.json';
import modelos from '@/content/modelos.json';
import profile from '@/data/profile.json';
import site from '@/content/site.json';
import { Inline, Rich, Title } from '@/components/nucleo/Text';
import { ModelFonts, ModelStrip } from './Modelos';

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;
const home = '/pt';
const { chapters, steps, faq, about, nav } = content;
const last = chapters.length - 1;

/** Side index in page order: 3D chapters, the solid blocks, then contact. */
const INDEX = [
  ...chapters.slice(0, last).map(({ id, index }) => ({ id, label: index })),
  { id: 'modelos', label: modelos.onClinics.index },
  { id: 'como-comeca', label: steps.index },
  { id: 'duvidas', label: faq.index },
  { id: 'quem-faz', label: about.index },
  { id: chapters[last].id, label: chapters[last].index },
];
const number = (id: string) => String(INDEX.findIndex((e) => e.id === id) + 1).padStart(2, '0');

/** WhatsApp link with the opening message already typed. */
export const whatsappHref = `${site.links.whatsapp}?text=${encodeURIComponent(content.cta.message)}`;

export function ClHeader() {
  return (
    <>
      <a className="skip mono" href="#content">{nav.skip}</a>
      <header className="top">
        <a className="logo" href={home}>{site.brand.name}</a>
        <nav className="mono" aria-label={nav.label}>
          <a className="hide-sm" href={home}>{nav.work}</a>
          <a href={whatsappHref} {...ext}>{nav.whatsapp}</a>
        </nav>
      </header>
      <nav className="index" aria-label={nav.index}>
        <ol>
          {INDEX.map((entry) => (
            <li key={entry.id} className="mono" data-index-item={entry.id}>
              <a href={`#${entry.id}`}>{number(entry.id)} {entry.label}</a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="progress" aria-hidden="true"><i data-progress /></div>
    </>
  );
}

/** A screen of text over the 3D scene. The first and last ones carry the WhatsApp button. */
export function ClChapter({ i }: { i: number }) {
  const c = chapters[i];
  return (
    <section className="ch" id={c.id} data-chapter data-reveal aria-labelledby={`${c.id}-t`}>
      <div className="copy">
        <div className="lbl mono"><b>{number(c.id)}</b><span>{c.label}</span></div>
        <Title lines={c.title} as={i === 0 ? 'h1' : 'h2'} id={`${c.id}-t`} />
        <div className="body"><Rich text={c.body} /></div>
        {(i === 0 || i === last) && (
          <p className="links mono">
            <a className="p" href={whatsappHref} {...ext}>{content.cta.label}</a>
          </p>
        )}
        {c.note && <p className="cl-note">{c.note}</p>}
      </div>
      {i === 0 && <div className="scrollhint mono" aria-hidden="true"><i />{nav.scroll}</div>}
    </section>
  );
}

interface BlockProps {
  id: string;
  title: string;
  children: React.ReactNode;
}

function Block({ id, title, children }: BlockProps) {
  return (
    <section className="block" id={id} aria-labelledby={`${id}-t`} data-reveal>
      <div className="lbl mono"><b>{number(id)}</b></div>
      <h2 className="sec" id={`${id}-t`}><Inline text={title} /></h2>
      {children}
    </section>
  );
}

/** The five site models, edge to edge, with the way into their own page. */
export function ClModels() {
  const { title, text, link } = modelos.onClinics;
  return (
    <section className="cl-models" id="modelos" aria-labelledby="modelos-t">
      <div className="block" data-reveal>
        <div className="lbl mono"><b>{number('modelos')}</b></div>
        <h2 className="sec" id="modelos-t"><Inline text={title} /></h2>
        <p className="lead">{text}</p>
        <p className="links mono"><a href="/clinicas/modelos">{link}</a></p>
      </div>
      <ModelFonts />
      <ModelStrip />
    </section>
  );
}

export function ClSteps() {
  return (
    <Block id="como-comeca" title={steps.title}>
      <ol className="rows">
        {steps.items.map((item, i) => (
          <li key={item.title}>
            <div className="still">
              <span className="n">{item.title}</span>
              <span className="d">{item.text}</span>
              <span className="m mono" aria-hidden="true">{i + 1}/{steps.items.length}</span>
            </div>
          </li>
        ))}
      </ol>
    </Block>
  );
}

export function ClFaq() {
  return (
    <Block id="duvidas" title={faq.title}>
      <ul className="cl-faq">
        {faq.items.map((item) => (
          <li key={item.question}>
            <details>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          </li>
        ))}
      </ul>
    </Block>
  );
}

interface QuoteProps {
  author: string;
  text: string;
}

/** The excerpt lives in clinicas.json; who said it and the LinkedIn link come from the profile. */
function Quote({ author, text }: QuoteProps) {
  const source = profile.recommendations.find((r) => r.author === author);
  return (
    <figure className="q big-q">
      <blockquote><p>{text}</p></blockquote>
      <figcaption>
        <b>{source ? <a href={source.linkedin} {...ext}>{author}</a> : author}</b>
        {source?.relation && <span>{source.relation.pt}</span>}
      </figcaption>
    </figure>
  );
}

export function ClAbout() {
  return (
    <Block id="quem-faz" title={about.title}>
      <p className="lead">{about.text}</p>
      <p className="links mono"><a href={home}>{nav.work}</a></p>
      <h3 className="sub mono">{about.quotesLabel}</h3>
      <div className="quotes">
        {about.quotes.map((quote) => <Quote key={quote.author} {...quote} />)}
      </div>
    </Block>
  );
}

export function ClFooter() {
  return (
    <footer className="foot mono">
      <span>{content.footer}</span>
      <a href={home}>{nav.work}</a>
      <a href="#top" aria-label={nav.top}>↑</a>
    </footer>
  );
}
