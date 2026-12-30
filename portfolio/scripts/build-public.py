"""Build public resumes on Vercel's Linux x86-64 builder before Next.js runs."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import file_digest
import os
from pathlib import Path
import subprocess
import venv
import tarfile
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / 'portfolio/.next/cache/resume'
TINY = 'https://github.com/rstudio/tinytex-releases/releases/download/v2026.02/TinyTeX-1-v2026.02.tar.gz'
ARCHIVE = 'https://ftp.math.utah.edu/pub/tex/historic/systems/texlive/2025/tlnet-final/archive/'
# TinyTeX-1 and the matching TeX Live 2025 packages required by muratcan_cv.cls.
ARCHIVES = {
    ARCHIVE + 'comment.tar.xz': 'ff8eab162f89e0f5a1b6d3969d266d5a99f170a7b3b07fcb220ffdbac6912693',
    ARCHIVE + 'fontawesome5.tar.xz': '1af05661507967ed1eb952187fa1bcd59f1d7e23d9aa8e4362bfde27570c1143',
    ARCHIVE + 'lipsum.tar.xz': '288fc3c0a716249f54d833a5bae0cf461fe06d53ff772d41d0244b9b1eb0b809',
    ARCHIVE + 'mfirstuc.tar.xz': '851a8780992709834de30d4d1753965a51670680fa85d0ac789a5b3d9bad3684',
    ARCHIVE + 'noto.tar.xz': 'eec1e4a35bddb8362f61265a0282d5047d2be93ee80aadd0bff3c508ef534fcd',
    ARCHIVE + 'pgf.tar.xz': '845efd98fcf700c803a2ed68f9c6779080ed4d00a1d74c53877e8480447e7e74',
    TINY: 'b56079da87a6d26a18fe8f4a751fde7a5f3596c93260bc1dd3663f7590aef44c',
    ARCHIVE + 'titlesec.tar.xz': '5af4e3f6c2f677a65de1b81c9c3707d0117de56d4d596fbcb4734f6ceb3908ac',
}


def fetch(url):
    digest = ARCHIVES[url]
    path = CACHE / digest
    if not path.exists():
        subprocess.run(['curl', '--fail', '--silent', '--show-error', '--location',
                        '--retry', '2', '--max-time', '120', '--output', path, url], check=True)
    with path.open('rb') as stream:
        if file_digest(stream, 'sha256').hexdigest() != digest:
            path.unlink()
            raise ValueError(f'Unexpected checksum for {url}')
    return path


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as tmp, ThreadPoolExecutor(max_workers=5) as pool:
        work = Path(tmp)
        archives = pool.map(fetch, ARCHIVES)
        venv.create(work / 'venv', with_pip=True)
        python = work / 'venv/bin/python'
        subprocess.run([python, '-m', 'pip', 'install', '--quiet',
                        '-r', ROOT / 'resume/requirements.txt'], check=True)
        for archive in archives:
            with tarfile.open(archive) as package:
                package.extractall(work, filter='data')
        env = dict(os.environ, TEXMFHOME=str(work),
                   PATH=str(work / '.TinyTeX/bin/x86_64-linux') + os.pathsep + os.environ['PATH'])
        subprocess.run([python, ROOT / 'resume/scripts/build_resume.py', '--public-only'],
                       env=env, check=True)


if __name__ == '__main__':
    main()
