import { notFound } from 'next/navigation';

/** Any unknown path under a locale renders the Núcleo 404 instead of the bare default. */
export default function CatchAll() {
  notFound();
}
