import type { Metadata } from 'next';
import content from '@/content/clinicas.json';
import site from '@/content/site.json';
import { ScrollShell } from '@/components/nucleo/ScrollShell';
import { ClAbout, ClChapter, ClFaq, ClFooter, ClHeader, ClModels, ClSteps } from '@/components/clinicas/ClSections';
import { ClStage } from '@/components/clinicas/scene/ClStage';

const { title, description } = content.meta;
const path = '/clinicas';

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: path },
  openGraph: { type: 'website', url: path, title, description, siteName: site.brand.name, locale: 'pt_BR' },
  twitter: { card: 'summary_large_image', title, description },
};

const { scene } = site.theme;

function ClinicasPage() {
  const last = content.chapters.length - 1;
  return (
    <>
      <div className="grain" aria-hidden="true" />
      <ClStage config={scene} states={content.scene} />
      <ScrollShell />
      <ClHeader />
      <main id="content" className="cl">
        {content.chapters.slice(0, last).map((c, i) => <ClChapter key={c.id} i={i} />)}
        <div className="solid" data-solid>
          <ClModels />
          <ClSteps />
          <ClFaq />
          <ClAbout />
        </div>
        <ClChapter i={last} />
      </main>
      <ClFooter />
    </>
  );
}

export { ClinicasPage as default };
