import type { Metadata } from 'next';
import content from '@/content/modelos.json';
import site from '@/content/site.json';
import { ClFooter } from '@/components/clinicas/ClSections';
import { ModelBand, ModelFonts, ModelsCta, ModelsHeader, ModelsHero } from '@/components/clinicas/Modelos';

const { title, description } = content.meta;
const path = '/clinicas/modelos';

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: path },
  openGraph: { type: 'website', url: path, title, description, siteName: site.brand.name, locale: 'pt_BR' },
  twitter: { card: 'summary_large_image', title, description },
};

function ModelosPage() {
  return (
    <>
      <ModelFonts />
      <ModelsHeader />
      <main id="content">
        <ModelsHero />
        {content.models.map((model) => <ModelBand key={model.id} model={model} />)}
        <ModelsCta />
      </main>
      <ClFooter />
    </>
  );
}

export { ModelosPage as default };
