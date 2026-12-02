/** Compatibility entry: public, local and CI acceptance use one canonical runner. */
import { existsSync } from 'node:fs';
const canonical = [new URL('../../infinite-canvas/web/scripts/studio-reference-smoke.mjs', import.meta.url), new URL('../../../web/scripts/studio-reference-smoke.mjs', import.meta.url)].find(url => existsSync(url));
if (!canonical) throw new Error('The independent canvas checkout is required');
await import(canonical.href);
