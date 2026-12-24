import { getCollection, type CollectionEntry } from 'astro:content';
import { BASE } from '../../site.config.mjs';

export type Doc = CollectionEntry<'docs'>;

export const SECTIONS = [
  { key: 'guide', label: 'Start here' },
  { key: 'reference', label: 'Reference' },
  { key: 'releases', label: 'Release notes' },
  { key: 'internals', label: 'Internals' },
  { key: 'fabricated-fml', label: 'Twin project' },
] as const;

export const href = (path = '') => `${BASE}/${path ? path.replace(/^\/|\/$/g, '') + '/' : ''}`;

export async function navigation() {
  const docs = await getCollection('docs');
  const groups = SECTIONS.map((s) => ({
    ...s,
    pages: docs.filter((d) => d.data.section === s.key).sort((a, b) => a.data.order - b.data.order),
  }));
  return { groups, flat: groups.flatMap((g) => g.pages) };
}
