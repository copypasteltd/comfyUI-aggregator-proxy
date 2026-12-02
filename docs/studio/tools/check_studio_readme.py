"""Check published README coverage and tracked evidence without changing the app.

Run from a normal canvas checkout with --verify-remote after pushing.
--report writes an optional documentation receipt; its HEAD is the audit baseline,
not a promise that later documentation commits have already been pushed.
"""
import argparse
import hashlib
import json
import re
import struct
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import unquote


def repository():
    for folder in Path(__file__).resolve().parents:
        for candidate in [folder, folder / 'infinite-canvas']:
            if (candidate / 'web/package.json').is_file() and (candidate / '.git').exists():
                return candidate
    raise RuntimeError('Run from a canvas Git checkout')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify-remote', action='store_true')
    parser.add_argument('--report', help='Optional receipt path relative to this checkout')
    args = parser.parse_args()
    repo = repository()
    docs = repo / 'docs/studio'

    def git(*parts):
        return subprocess.check_output(['git', *parts], cwd=repo)

    def digest(raw):
        return hashlib.sha256(raw).hexdigest()

    tracked = set(filter(None, git('ls-files', '-z').decode('utf-8').split('\0')))
    branch = git('branch', '--show-current').decode().strip()
    assert branch == 'feat/independent-canvas', 'Select the independent canvas branch'
    remotes = git('remote').decode().split()
    allowed = {'git@github.com:copypasteltd/comfyUI-aggregator-proxy.git',
               'https://github.com/copypasteltd/comfyUI-aggregator-proxy.git',
               'https://github.com/copypasteltd/comfyUI-aggregator-proxy'}
    remote = next((name for name in ['delivery', 'origin'] if name in remotes and
                   git('remote', 'get-url', '--push', name).decode().strip() in allowed), None)
    assert remote, 'The user repository remote was not found'
    required = ['web/package.json', 'web/package-lock.json', 'web/vite.config.ts', 'web/tsconfig.json',
                'web/scripts/test.mjs', 'web/scripts/studio-smoke.mjs', 'LICENSE', 'VERSION',
                'README.md', 'README.en.md', 'CHANGELOG.studio.md']
    assert all(name in tracked and (repo / name).is_file() for name in required)
    assert not any(re.search(r'(^|/)(?:\.local|node_modules)(?:/|$)', name) for name in tracked)
    assert not any(re.search(r'(^|/)\.env(?!\.example$)', name) for name in tracked)
    assert not git('ls-files', '--others', '--exclude-standard'), 'Stage all intended public files before auditing'

    def evidence(name):
        return json.loads((docs / 'research/studio-implementation' / name).read_text(encoding='utf-8'))

    delivery = evidence('independent-delivery-1681.json')
    gallery = evidence('readme-gallery-1681.json')
    media = evidence('media-1681.json')
    assert all(item['passed'] for item in [delivery, gallery, media])
    assert delivery['source_revision'] == gallery['source_revision']
    assert delivery['source_sha256'] == gallery['source_sha256'] == media['source_sha256']
    assert not git('diff', delivery['source_revision'], '--', 'web/src', 'web/public', 'web/tests',
                   'web/package.json', 'web/package-lock.json', 'web/vite.config.ts')

    def public_file(record):
        relative = record['file']
        assert relative.startswith('docs/'), relative
        path = (docs / relative.removeprefix('docs/')).resolve()
        assert path.is_relative_to(docs.resolve()) and path.is_file()
        assert path.relative_to(repo).as_posix() in tracked, 'Referenced media must be committed'
        raw = path.read_bytes()
        assert len(raw) == record['bytes'] and digest(raw) == record['sha256'], relative
        return path, raw

    screenshot_files = set()
    for row in gallery['screenshots']:
        path, raw = public_file(row)
        assert raw[:8] == b'\x89PNG\r\n\x1a\n'
        assert struct.unpack('>II', raw[16:24]) == (row['width'], row['height'])
        screenshot_files.add(path.relative_to(repo).as_posix())
    assert len(screenshot_files) == 70 and len(gallery['screenshots']) == 70
    for row in media['files']:
        public_file(row)
    public_file(gallery['tour'])
    for row in delivery['evidence'].values():
        path = docs / row['file'].removeprefix('docs/')
        assert path.relative_to(repo).as_posix() in tracked and digest(path.read_bytes()) == row['sha256']

    files = [repo / 'README.md', repo / 'README.en.md', repo / 'CHANGELOG.studio.md',
             repo / 'docs/README.md', *sorted(docs.glob('*.md'))]
    hashes = {}
    link_count = 0
    for file in files:
        assert file.relative_to(repo).as_posix() in tracked
        text = file.read_text(encoding='utf-8')
        hashes[file.relative_to(repo).as_posix()] = digest(text.encode('utf-8'))
        for target in re.findall(r'!?\[[^\]\n]*\]\(([^)\n]+)\)', text):
            if re.match(r'^(?:https?:|mailto:|#)', target):
                continue
            name = unquote(target.strip('<>').split('#')[0].split('?')[0])
            actual = (file.parent / name).resolve()
            assert actual.is_relative_to(repo) and actual.exists(), (file.name, target)
            if actual.is_file():
                assert actual.relative_to(repo).as_posix() in tracked, (file.name, target)
            link_count += 1
        if file.parent == repo and file.name in ['README.md', 'README.en.md']:
            refs = {(file.parent / unquote(value)).resolve().relative_to(repo).as_posix()
                    for value in re.findall(r'!\[[^\]]*\]\(([^)]+\.png)\)', text)}
            assert refs == screenshot_files, 'Both READMEs must include the complete current gallery'
            assert 'git clone --single-branch --branch feat/independent-canvas' in text
            assert all(command in text for command in ['npm ci', 'npm run dev', 'npm run build', 'npm run smoke'])
            assert '39445' in text and 'https://gen.sub2share.xyz' in text
            assert not re.search(r'367项|64张当前|64 current-release|43\.165\.168\.179', text)
    assert '412项单元' in (docs / '61-当前系统使用手册与完整截图.md').read_text(encoding='utf-8')
    assert 'canvas-20261203.168.1' in (docs / '21-独立画布部署与使用.md').read_text(encoding='utf-8')

    head = git('rev-parse', 'HEAD').decode().strip()
    remote_head = None
    if args.verify_remote:
        assert not git('status', '--porcelain=v1'), 'Commit all public changes before final synchronization check'
        remote_head = git('ls-remote', remote, 'refs/heads/' + branch).decode().split()[0]
        assert remote_head == head, 'Local HEAD and published canvas branch differ'

    value = {'passed': True, 'at': datetime.now(timezone.utc).isoformat(), 'release_id': delivery['release_id'],
             'audit_baseline_head': head, 'remote_head': remote_head, 'remote_checked': args.verify_remote,
             'branch': branch, 'documents': len(files), 'local_links_checked': link_count,
             'tracked_files': len(tracked), 'tracked_web_sources': sum(name.startswith('web/src/') for name in tracked),
             'current_screenshots_per_readme': 70, 'curated_media_files_checked': len(media['files']),
             'text_sha256_normalized_lf': hashes, 'application_source_unchanged': True,
             'build_or_browser_rerun': False, 'private_runtime_files_published': False,
             'scope': 'Current working text, Git tracked paths, existing release receipts and media hashes. Optional remote verification requires a clean committed checkout. Existing application acceptance is reused, not rerun.'}
    if args.report:
        target = (repo / args.report).resolve()
        assert target.is_relative_to((docs / 'research/studio-implementation').resolve())
        target.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({key: value[key] for key in ['passed', 'audit_baseline_head', 'remote_head', 'remote_checked',
          'documents', 'local_links_checked', 'tracked_files', 'current_screenshots_per_readme',
          'curated_media_files_checked', 'application_source_unchanged']}))


if __name__ == '__main__':
    main()
