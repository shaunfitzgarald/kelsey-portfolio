import type { FormationName } from '../content/profile';

const PICTURES: FormationName[] = ['mountain', 'renewals', 'revenue', 'tiers', 'bridge', 'calendar', 'tree'];

/**
 * Replies start with a tag such as [[tiers]]. While streaming, hold text back
 * until the tag is complete so it never flashes on screen.
 */
export function readPicture(raw: string): { picture: FormationName | null; text: string } {
  let picture: FormationName | null = null;
  const text = raw
    .replace(/\[\[\s*([a-z]+)\s*\]\]\s*/gi, (_, name: string) => {
      const found = PICTURES.find((p) => p === name.toLowerCase());
      picture ??= found ?? null;
      return '';
    })
    .replace(/\[(\[[^\]]*\]?)?$/, '')
    .replace(/\*\*/g, '')
    .trimStart();
  return { picture, text };
}
