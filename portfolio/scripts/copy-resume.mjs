import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';

// Explicit public allowlist. The master resume stays outside the site.
for (const [file, folder] of [['cv', ''], ['fde', 'fde/'], ['swe', 'swe/']]) {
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
