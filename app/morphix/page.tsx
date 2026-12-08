import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

/** /morphix picks the language from the browser, like / does for the portfolio. */
export default async function MorphixIndex() {
  const accept = (await headers()).get('accept-language') ?? '';
  redirect(/^\s*en/i.test(accept) ? '/morphix/en' : '/morphix/pt');
}
