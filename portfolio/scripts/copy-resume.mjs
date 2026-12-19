import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

// Keep the homepage download in sync with the selected public resume.
const config = parse(readFileSync(new URL('../../content/portfolio.yaml', import.meta.url), 'utf8'));
const homepage = config.site.resumeVariant ?? 'cv';
if (!['cv', 'fde', 'swe'].includes(homepage)) throw new Error('Unknown homepage resume variant');

for (const [file, folder] of [[homepage, ''], ['fde', 'fde/'], ['swe', 'swe/']]) {
  const source = new URL('../../resume/output/' + file + '.pdf', import.meta.url);
  const target = new URL('../public/' + folder, import.meta.url);
  try {
    if (!readFileSync(source).subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new Error('Invalid PDF');
    mkdirSync(target, { recursive: true });
    copyFileSync(source, new URL('resume.pdf', target));
  } catch (error) {
    throw new Error('Rebuild ' + file + '.pdf with .venv/bin/python resume/scripts/build_resume.py', { cause: error });
  }
}
