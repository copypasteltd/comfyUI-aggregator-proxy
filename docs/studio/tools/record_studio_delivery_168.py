"""Verify frozen public bytes and record the independent source-layout visual correction delivery."""
import argparse
import hashlib
import json
import tarfile
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / 'docs/research/studio-implementation'
RELEASE = 'canvas-20261203.168.1'
ORIGIN = 'http://43.165.167.179:39445'


def sha(value):
    return hashlib.sha256(value).hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('evidence_plan')
    args = parser.parse_args()
    plan_path = (ROOT / args.evidence_plan).resolve()
    assert plan_path.is_relative_to((ROOT / '.local').resolve())
    plan = json.loads(plan_path.read_text(encoding='utf-8'))
    rows, evidence = {}, {}
    for key, name in plan.items():
        path = (ROOT / name).resolve()
        assert path.is_relative_to(EVIDENCE.resolve())
        rows[key] = json.loads(path.read_text(encoding='utf-8'))
        if key == 'clean_install':
            assert any(stage['name'] == 'clean-install' and stage['exit_code'] == 0 for stage in rows[key]['stages']), name
        else:
            assert rows[key]['passed'], name
        if 'cleanup' in rows[key]:
            assert all(rows[key]['cleanup'].values())
        evidence[key] = {'file': path.relative_to(ROOT).as_posix(), 'sha256': sha(path.read_bytes())}
    package, build = rows['package'], rows['build']
    assert package['release_id'] == RELEASE and build['unit_failures'] == 0 and build['unit_tests'] >= 412
    for key in ['chromium', 'firefox', 'public_chromium']:
        item = rows[key]
        assert item['source_sha256'] == package['source_sha256'] == build['source_after']
        expected_layouts = 60 if key == 'firefox' else 120
        assert len(item['layout_checks']) == expected_layouts and len(item['checks']) >= 14
        assert len(item['workspace_checks']) == (144 if key == 'firefox' else 288)
        assert item['review_163']['additional_generation_submissions'] == 0
        assert item['review_163']['previews']['retained_after_leaving'] == 0
        assert item['review_164']['additional_generation_submissions'] == 0
        assert item['review_164']['table']['mounted_rows'] == 12 and item['review_164']['table']['mode_sort_page_retained']
        assert item['review_164']['delayed_save']['shared_pending']
        review=item['review_165']
        assert all(review['connection_merge'].values()) and all(review['table_keyboard'].values())
        assert review['transfer']['keyboard_focus_retained'] and review['transfer']['manual_history_retained_after_ms'] >= 5000
        assert review['filters']['full_value_retained'] and review['filters']['compact_height'] <= 52
        assert review['native_history']['synthetic_added'] == 5000 and review['native_history']['mounted_task_cards'] == 12
        assert all(review['examples'].values()) and review['additional_generation_submissions'] == review['real_gpu_posts'] == 0
        current=item['review_166']
        assert all(current['readonly_identity'].values()) and all(current['preparation'].values())
        assert abs(current['media_layout']['button_movement_px']) <= 1 and current['media_layout']['reserved_height'] > 0
        assert current['touch']['minimum_touch_height'] >= 44 and current['touch']['native_copy_outside_visual_button']
        assert current['matching']['current_models_visible'] == 4 and current['matching']['disconnected_explanation']
        assert current['matching']['initialization_blocks_edit_and_submit'] and current['matching']['closed_form_stays_closed_after_result']
        assert current['additional_generation_submissions'] == current['real_gpu_posts'] == 0
        latest=item['review_167']
        assert all(latest['key_scope'].values()) and all(latest['cancellation'].values()) and all(latest['matching'].values())
        assert len(latest['localization']) == 2
        assert all(all(value for name,value in row.items() if name != 'locale') for row in latest['localization'])
        assert latest['additional_generation_submissions'] == latest['real_gpu_posts'] == 0
        newest=item['review_168']
        assert all(newest['key_removal'].values()) and all(newest['catalog'].values()) and all(newest['selection'].values())
        assert all(newest['presets'].values()) and all(newest['retry'].values())
        assert newest['additional_generation_submissions'] == newest['real_gpu_posts'] == 0
        assert len(item['info_alert_contrast']) == 2 and all(row['ratio'] >= 4.5 for row in item['info_alert_contrast'])
        assert len(item['maintenance_checks']) == (12 if key == 'firefox' else 24)
        assert item['api']['created_jobs'] == len(item['submissions']) == 5
        assert item['writing']['real_llm_posts'] == item['api']['real_gpu_posts'] == 0
        assert not item['page_errors'] and not item['forbidden_requests']
    assert rows['task_performance']['passed'] and [row['synthetic_records'] for row in rows['task_performance']['results']] == [500, 2000, 5000]
    assert all(row['after']['json_parses'] < row['before']['json_parses'] for row in rows['task_performance']['results'])
    for name, file in [('refresh', 'studio-task-refresh.ts'), ('library', 'studio-library.ts')]:
        assert rows['task_performance']['source_sha256']['after'][name] == sha((ROOT / 'infinite-canvas/web/src/lib' / file).read_bytes())
    assert rows['public_chromium']['public_static_site']
    adjustments = rows['public_chromium'].get('verification_support_adjustments', [])
    assert len(adjustments) == 1 and adjustments[0]['file'] == 'studio-workspace-166-checks.mjs'
    assert adjustments[0]['original_assertion_unchanged'] and not adjustments[0]['product_or_frozen_build_modified']
    assert adjustments[0]['executed_sha256'] == sha((ROOT / 'infinite-canvas/web/scripts/studio-workspace-166-checks.mjs').read_bytes())
    verifier = ROOT / 'docs/tools/verify_studio_public_168.mjs'
    assert len(rows['chromium']['source_style_comparisons']) == 2 and all(row['matched'] for row in rows['chromium']['source_style_comparisons'])
    assert rows['chromium']['source_style_css_sha256'] == '9f615ea00cfe45a2c33c4459575fd52977f420f2dd100c844cda6a694f5c769d'
    assert rows['clean_install']['package_sha256'] == build['package_sha256'] and rows['clean_install']['lock_sha256'] == build['lock_sha256']
    archive = ROOT / '.local/independent-canvas-package' / RELEASE / (RELEASE + '.tar.gz')
    assert sha(archive.read_bytes()) == package['archive_sha256']
    with tarfile.open(archive) as source:
        raw = source.extractfile('canvas-deployment.json').read()
    manifest = json.loads(raw)
    assert manifest['source_revision'] == package['source_revision']
    promotion = json.loads(json.loads((ROOT / '.local/studio1681-release/static-promote.json').read_text())['stdout'])
    assert promotion['passed'] and promotion['api_unchanged'] and promotion['target_manifest_sha256'] == sha(raw)
    assert promotion['before']['api'] == promotion['after']['api']
    assert not promotion['configuration_written'] and not promotion['static_service_restarted'] and not promotion['browser_database_touched_by_host']
    routes = {}
    with httpx.Client(trust_env=False, timeout=20, follow_redirects=False) as client:
        def inspect(entry):
            response = client.get(ORIGIN + '/' + entry['path'])
            assert response.status_code == 200 and len(response.content) == entry['bytes'] and sha(response.content) == entry['sha256'], entry['path']
            if entry['path'].endswith('.js'):
                assert response.headers['content-type'].split(';')[0] == 'application/javascript'
            return entry['path']
        with ThreadPoolExecutor(max_workers=4) as executor:
            checked = list(executor.map(inspect, manifest['files']))
        html_sha = next(row['sha256'] for row in manifest['files'] if row['path'] == 'studio/index.html')
        for route in ['/studio/', '/studio/desk', '/studio/desk/', '/studio/desk?view=content', '/studio/desk?view=schedule', '/studio/desk?view=insights', '/studio/desk?view=styles', '/studio/canvas', '/studio/models', '/studio/models/', '/studio/tasks', '/studio/assets', '/studio/library', '/studio/config', '/studio/config?tab=writing', '/studio/config?tab=appearance', '/studio/config?tab=data', '/studio/storage', '/studio/task-access', '/studio/canvas/integration-route']:
            response = client.get(ORIGIN + route)
            assert response.status_code == 200 and sha(response.content) == html_sha, route
            routes[route] = 200
        for route in ['/v1/models', '/admin/', '/internal/v1/register', '/api/agents']:
            response = client.get(ORIGIN + route)
            assert response.status_code == 404, route
            routes[route] = 404
    result = {'passed': True, 'release_id': RELEASE, 'at': datetime.now(UTC).isoformat(), 'origin': ORIGIN,
              'api_origin': 'https://gen.sub2share.xyz', 'source_revision': package['source_revision'], 'source_sha256': package['source_sha256'],
              'manifest_sha256': sha(raw), 'package_sha256': package['archive_sha256'], 'static_files_verified': len(checked),
              'storage_contract': manifest['storage_contract'], 'unit_tests': build['unit_tests'], 'layout_checks': {name: len(rows[name]['layout_checks']) for name in ['chromium', 'firefox', 'public_chromium']},
              'workspace_checks': {name: len(rows[name]['workspace_checks']) for name in ['chromium', 'firefox', 'public_chromium']},
              'maintenance_checks': {name: len(rows[name]['maintenance_checks']) for name in ['chromium', 'firefox', 'public_chromium']},
              'historical_workflow_samples': json.loads((ROOT / 'infinite-canvas/web/public/workflow-examples/provenance.json').read_text(encoding='utf-8')), 'synthetic_jobs_per_engine': 5, 'real_llm_posts': 0, 'real_gpu_posts': 0, 'dependency_audit_remaining': rows['dependencies']['vulnerabilities']['total'],
              'api_unchanged_during_static_publication': True, 'configuration_written': False, 'services_restarted': False,
              'public_verification_adjustments': adjustments,
              'public_verifier': {'file': verifier.relative_to(ROOT).as_posix(), 'sha256': sha(verifier.read_bytes())},
              'browser_resources_closed': True, 'virtualization_used': False, 'recovery_release': 'canvas-20261203.168.0', 'recovery_performed': False,
              'routes': routes, 'evidence': evidence,
              'scope': 'Independent Web creator desk. Real native stores and public static files; synthetic writing/media API requests only. Workflow samples reuse authorized historical outputs, with the simplified mesh explicitly labeled. Not user sign-off, real configured LLM, all-model GPU/fleet or physical iOS/Android/Safari acceptance. Pinned upstream CSS and measured same-browser styles are checked; full pixel identity and physical mobile are not claimed. Original Blob/journal-v5 contracts are retained.'}
    target = EVIDENCE / 'independent-delivery-1681.json'
    with target.open('x', encoding='utf-8') as output:
        output.write(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'passed': True, 'report': target.relative_to(ROOT).as_posix(), 'static_files_verified': len(checked)}))


if __name__ == '__main__':
    main()
