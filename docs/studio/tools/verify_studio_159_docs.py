"""Read-only checks for current creator-desk documentation, media and secret exclusions."""
import hashlib
import json
import re
import subprocess
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[2]
REPO = ROOT / 'infinite-canvas'
DOCS = ['README.md', '10-开发进度与交付记录.md', '23-独立画布更新记录.md', '44-158版复查与系统优化建议.md', '45-自媒体灵感中心融合需求与实现.md']
files = [ROOT / name for name in ['README.md', 'README.en.md']]
files += [ROOT / 'docs' / name for name in DOCS]
files += [REPO / name for name in ['README.md', 'README.en.md', 'CHANGELOG.studio.md', 'docs/index.md', 'docs/content/docs/progress/todo.mdx', 'docs/content/docs/progress/pending-test.mdx']]
files += [REPO / 'docs/studio' / name for name in DOCS]
files += [REPO / 'docs/content/docs/progress' / name for name in ['todo.zh-CN.mdx', 'pending-test.zh-CN.mdx']]
links, missing = 0, []
for file in files:
    source = file.read_text(encoding='utf-8')
    for target in re.findall(r'!?\[[^\]]*\]\(([^)]+)\)', source):
        if target.startswith(('http:', 'https:', '#', 'mailto:', 'app:')):
            continue
        target = unquote(target.strip('<>').split('#')[0])
        if not target:
            continue
        links += 1
        if target.startswith('/docs/'):
            page = REPO / 'docs/content/docs' / target.removeprefix('/docs/')
            if page.with_suffix('.mdx').exists() or page.with_suffix('.md').exists():
                continue
        if not (file.parent / target).resolve().exists():
            missing.append({'file': file.relative_to(ROOT).as_posix(), 'target': target})

secrets = set()
private_files = ['.local/studio-ops/connection.json', '.local/studio-ops/canvas-154-connection.json', '.local/studio-recovery-155/admin-connection.json']
def secret_fields(value):
    if isinstance(value, dict):
        for key, item in value.items():
            if re.search(r'password|api.?key|token|secret', key, re.I) and isinstance(item, str) and len(item) >= 8:
                secrets.add(item.encode())
            else:
                secret_fields(item)
    elif isinstance(value, list):
        for item in value:
            secret_fields(item)
for name in private_files:
    file = ROOT / name
    if file.exists():
        secret_fields(json.loads(file.read_text(encoding='utf-8')))
names = subprocess.check_output(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=REPO).decode().split('\0')
exposed = []
for name in filter(None, names):
    data = (REPO / name).read_bytes()
    if any(secret in data for secret in secrets) or re.search(rb'sk-gen_[A-Za-z0-9_.-]{30,}', data):
        exposed.append(name)
media = json.loads((ROOT / 'docs/research/studio-implementation/media-159.json').read_text(encoding='utf-8'))
for item in media['files']:
    file = ROOT / item['file']
    assert file.stat().st_size == item['bytes'] and hashlib.sha256(file.read_bytes()).hexdigest() == item['sha256']
    mirror = REPO / 'docs/studio' / Path(item['file']).relative_to('docs')
    assert mirror.read_bytes() == file.read_bytes()
result = {'passed': not missing and not exposed, 'local_links_checked': links, 'missing': missing, 'files_scanned_for_known_secret_values': len(list(filter(None, names))), 'exposed_files': exposed, 'media_files_verified': len(media['files']), 'private_credentials_printed': False, 'scope': 'Current docs/README local links, exact media bytes and known private credential exclusions; not a complete historical security audit.'}
target = ROOT / 'docs/research/studio-implementation/document-review-159.json'
target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps(result, ensure_ascii=False))
raise SystemExit(0 if result['passed'] else 1)
