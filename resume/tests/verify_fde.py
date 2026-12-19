"""Check the real FDE PDFs and production website after both builds."""
from pathlib import Path
import re
import unicodedata
import unittest

from pypdf import PdfReader
import yaml

ROOT = Path(__file__).resolve().parents[2]


def load(name):
    return yaml.safe_load((ROOT / name).read_text(encoding='utf-8'))


def normalize(value):
    return re.sub(r'\s+', '', unicodedata.normalize('NFKC', value))


def read_pdf(path):
    doc = PdfReader(path)
    text = '\n'.join(page.extract_text() for page in doc.pages)
    links = {a.get_object()['/A']['/URI'] for page in doc.pages for a in page.get('/Annots', [])
             if '/URI' in a.get_object().get('/A', {})}
    return len(doc.pages), text, links


class FdeBuild(unittest.TestCase):
    def test_public_and_private_outputs(self):
        variant = load('content/variants/fde.yaml')
        profile = load('content/profile.yaml')
        header = profile['miscellaneous']['text']
        public = ROOT / 'resume/output/fde.pdf'
        website = ROOT / 'portfolio/public/fde/resume.pdf'
        self.assertEqual(website.read_bytes(), public.read_bytes())
        pages, text, links = read_pdf(public)
        self.assertEqual(pages, 1)
        self.assertIn(header, text)
        self.assertIn(profile['links']['linkedin']['url'], links)
        self.assertNotIn(load('content/portfolio.yaml')['site']['url'].rstrip('/') + '/fde/', links)
        lines = text.splitlines()
        self.assertEqual(lines[0], profile['name'])
        self.assertEqual(normalize(lines[1]), normalize(profile['email'] + '|' + profile['phone']))
        self.assertEqual(normalize(lines[2]), normalize(profile['address'] + '|' + header))
        self.assertEqual(lines[3].strip(), profile['links']['linkedin']['text'])
        self.assertEqual([line for line in lines if line in ('Skills', 'Experience', 'Projects', 'Education')],
                         ['Skills', 'Experience', 'Projects', 'Education'])

        for entry in load('content/education.yaml'):
            if not (entry.get('endDate') or entry.get('gpa')):
                self.assertTrue(any(entry['degree'] in line and entry['institution'] in line for line in lines))

        # Verify whole bullets, skill groups and project descriptions in reading order.
        expected = [group['label'] + ' | '.join(group['items']) for group in variant['skillGroups']]
        blocks = []
        for job in load('content/experience.yaml'):
            blocks.extend(b['runs'] for b in variant['experience'][job['company']]['bullets'])
        self.assertEqual(text.count('•'), len(blocks))
        projects = {p['name']: p for p in load('content/projects.yaml')}
        for name in variant['projects']:
            project = projects[name]
            blocks.append([{'text': variant.get('projectTitles', {}).get(name, name)}])
            for link in project.get('links', []):
                self.assertIn(link['url'], links)
            blocks.append(variant.get('projectDescriptions', {}).get(name, project['description']))
        for runs in blocks:
            expected.append(''.join(r['text'] for r in runs))
            for run in runs:
                if 'url' in run:
                    self.assertIn(run['url'], links)
        tail = normalize(text)
        for line in expected:
            _, found, tail = tail.partition(normalize(line))
            self.assertTrue(found, line)

        config = ROOT / 'resume/private/fde.yaml'
        if not config.exists():
            return
        personal = load(config)['header']
        pages, local, local_links = read_pdf(ROOT / 'resume/private/fde.pdf')
        self.assertEqual(pages, 1)
        self.assertEqual(local_links, links)
        self.assertIn(personal, local)
        self.assertEqual(normalize(local.replace(personal, header, 1)), normalize(text))
        for folder in ('resume/output', 'portfolio/public', 'portfolio/.next/server/app', 'portfolio/.next/static'):
            for path in (ROOT / folder).rglob('*'):
                if not path.is_file():
                    continue
                if path.suffix == '.pdf':
                    content = read_pdf(path)[1]
                elif path.suffix in ('.html', '.js', '.json', '.rsc', '.tex', '.txt'):
                    content = path.read_text(encoding='utf-8', errors='ignore')
                else:
                    continue
                self.assertNotIn(normalize(personal), normalize(content), str(path))


if __name__ == '__main__':
    unittest.main()
