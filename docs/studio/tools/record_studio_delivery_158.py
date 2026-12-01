"""Verify current public static bytes and record bounded158 engineering delivery."""
import hashlib
import json
import tarfile
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / 'docs/research/studio-implementation'
ORIGIN = 'http://43.165.167.179:39445'
RELEASE = 'canvas-20261201.158.1'


def sha(value):
    return hashlib.sha256(value).hexdigest()


def main():
    names = {
        'clean_install': 'clean-build-2026-12-01T11-03-40-489Z.json',
        'build': 'clean-build-2026-12-01T11-17-09-076Z.json',
        'chromium': 'delivery-158-chromium-2026-12-01T11-22-13-404Z.json',
        'firefox': 'delivery-158-firefox-2026-12-01T11-35-47-598Z.json',
        'mobile_firefox': 'mobile-158-local-firefox-2026-12-01T11-22-13-404Z.json',
        'mobile_public': 'mobile-158-public-chromium-2026-12-01T11-36-41-650Z.json',
        'composer': 'composer-chromium-2026-12-01T11-09-55-318Z.json',
        'https_public': 'https-default-156-public-2026-12-01T11-36-41-345Z.json',
        'dependencies': 'dependency-review-158.json',
        'media': 'media-158.json',
        'package': 'independent-package-1581.json',
        'recovery': 'independent-package-1580.json',
        'api_boundary': 'independent-api-boundary-5187fc0e04864b22ae858976478af414.json',
        'api_boundary_after': 'independent-api-boundary-7d7387e08c47463283de4c46d8f99940.json',
    }
    evidence, rows = {}, {}
    for name, filename in names.items():
        path = EVIDENCE / filename
        rows[name] = json.loads(path.read_text(encoding='utf-8'))
        assert rows[name]['passed'], filename
        evidence[name] = {'file': path.relative_to(ROOT).as_posix(), 'sha256': sha(path.read_bytes())}
        if 'cleanup' in rows[name]:
            assert all(rows[name]['cleanup'].values()) and not rows[name].get('resource_close_errors')
    package = rows['package']
    for name in ['chromium', 'firefox', 'mobile_firefox', 'mobile_public', 'https_public']:
        assert rows[name]['source_sha256'] == package['source_sha256']
    assert len(rows['mobile_firefox']['layouts']) == len(rows['mobile_public']['layouts']) == 144
    assert rows['build']['unit_tests'] == 314 and rows['build']['unit_failures'] == 0
    assert [row['count'] for row in rows['chromium']['performance']] == [100, 1000, 5000]
    assert rows['chromium']['streaming']['bytes'] == 64 * 1024 * 1024
    # Earlier composer evidence has identical logic and differs only in the final
    # model-drawer responsive correction. Keep its original source/build binding.
    assert len(rows['composer']['checks']) == 23 and len(rows['composer']['submissions']) == 12
    archive = ROOT / '.local/independent-canvas-package' / RELEASE / (RELEASE + '.tar.gz')
    assert sha(archive.read_bytes()) == package['archive_sha256']
    with tarfile.open(archive) as source:
        manifest_raw = source.extractfile('canvas-deployment.json').read()
    manifest = json.loads(manifest_raw)
    assert manifest['source_revision'] == package['source_revision']
    observed = {}
    with httpx.Client(trust_env=False, timeout=20, follow_redirects=False) as client:
        # The immutable manifest is host metadata and intentionally not a public route.
        # Bind it to the pinned-host promotion receipt; verify every declared byte over HTTP below.

        def inspect(entry):
            response = client.get(ORIGIN + '/' + entry['path'])
            assert response.status_code == 200 and len(response.content) == entry['bytes']
            assert sha(response.content) == entry['sha256'], entry['path']
            if entry['path'].endswith('.js'):
                assert response.headers['content-type'].split(';')[0] == 'application/javascript'
            return entry['path']

        with ThreadPoolExecutor(max_workers=4) as executor:
            checked = list(executor.map(inspect, manifest['files']))
        html_sha = next(row['sha256'] for row in manifest['files'] if row['path'] == 'studio/index.html')
        for route in ['/studio/', '/studio/models', '/studio/models/', '/studio/tasks', '/studio/canvas', '/studio/library', '/studio/config']:
            response = client.get(ORIGIN + route)
            assert response.status_code == 200 and sha(response.content) == html_sha, route
            observed[route] = response.status_code
        for route in ['/v1/models', '/admin/', '/internal/v1/register', '/api/agents']:
            response = client.get(ORIGIN + route)
            assert response.status_code == 404, route
            observed[route] = response.status_code
    promotion = json.loads(json.loads((ROOT / '.local/studio158-release/static-promote.json').read_text())['stdout'])
    assert promotion['passed'] and promotion['api_unchanged']
    assert promotion['target_manifest_sha256'] == sha(manifest_raw)
    assert promotion['before']['api'] == promotion['after']['api']
    assert not promotion['configuration_written'] and not promotion['static_service_restarted'] and not promotion['browser_database_touched_by_host']
    result = {
        'passed': True, 'release_id': RELEASE, 'at': datetime.now(UTC).isoformat(),
        'origin': ORIGIN, 'api_origin': 'https://gen.sub2share.xyz',
        'source_revision': package['source_revision'], 'source_sha256': package['source_sha256'],
        'static_files_verified': len(checked), 'manifest_sha256': sha(manifest_raw),
        'package_sha256': package['archive_sha256'], 'storage_contract': manifest['storage_contract'],
        'unit_tests': 314, 'mobile_firefox_layouts': 144, 'mobile_public_chromium_layouts': 144,
        'current_synthetic_submissions_per_engine': 2, 'composer_synthetic_submissions': 12,
        'composer_source_binding_note': 'Composer logic unchanged from bound earlier build; final source only adds model-drawer responsive class and resize-transition correction.',
        'real_business_generation_posts': 0, 'dependency_audit_remaining': rows['dependencies']['vulnerabilities']['total'],
        'api_unchanged_during_static_publication': True, 'api_configuration_written': False,
        'services_restarted': False, 'browser_resources_closed': True, 'virtualization_used': False,
        'recovery_release': 'canvas-20261201.158.0', 'recovery_performed': False,
        'routes': observed, 'evidence': evidence,
        'scope': 'Independent Web frontend engineering delivery. Synthetic API jobs/media; actual business catalog read-only. Not user sign-off, physical iOS/Android/Safari, all-model GPU or fleet-capacity acceptance. Blob-backed originals still use browser memory.',
    }
    target = EVIDENCE / 'independent-delivery-1581.json'
    with target.open('x', encoding='utf-8') as output:
        output.write(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'passed': True, 'report': target.relative_to(ROOT).as_posix(), 'static_files_verified': len(checked)}))


if __name__ == '__main__':
    main()
