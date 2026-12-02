"""Package browser-verified frontend bytes and MIT notice without any API files."""
import hashlib
import io
import json
import re
import subprocess
import sys
import tarfile
from datetime import UTC, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'infinite-canvas'
RELEASE = 'canvas-20261030.138.1'
PRIVATE = ROOT / '.local/independent-canvas-package'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def source_digest():
    web = SOURCE / 'web'
    files = ['package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts', 'index.html', 'maintenance.html', '../VERSION', '../CHANGELOG.md']
    for directory in ('src', 'tests', 'public', 'scripts'):
        files.extend(file.relative_to(web).as_posix() for file in (web / directory).rglob('*') if file.is_file())
    value = hashlib.sha256()
    for name in sorted(files):
        value.update(name.encode())
        value.update(b'\0')
        value.update((web / name).read_bytes())
    return value.hexdigest()


def main():
    arguments = sys.argv[1:]
    release = RELEASE
    if arguments[:1] == ['--release']:
        release, arguments = arguments[1], arguments[2:]
    composer_path = None
    iteration_reports = {}
    for flag, name in [('--pointer-report', 'pointer'), ('--performance-report', 'performance')]:
        if flag in arguments:
            index = arguments.index(flag)
            path = (ROOT / arguments[index + 1]).resolve()
            assert path.is_relative_to((ROOT / 'docs/research/studio-implementation').resolve())
            iteration_reports[name] = (path, json.loads(path.read_text(encoding='utf-8')))
            arguments = arguments[:index] + arguments[index + 2:]
    if '--composer-report' in arguments:
        index = arguments.index('--composer-report')
        composer_path = (ROOT / arguments[index + 1]).resolve()
        arguments = arguments[:index] + arguments[index + 2:]
    assert re.fullmatch(r'canvas-\d{8}\.\d+\.\d+', release)
    suffix = ''.join(release.split('.')[1:])
    private = PRIVATE if release == RELEASE else PRIVATE / release
    assert len(arguments) in {3, 4, 5, 6, 7}
    if release in {'canvas-20261030.141.1', 'canvas-20261030.142.1'}:
        assert len(arguments) == 4, 'Archive UI failure/recovery evidence required'
    if release == 'canvas-20261030.143.1':
        assert len(arguments) == 5, 'Archive and historical-reference deletion evidence required'
    if release == 'canvas-20261030.144.1':
        assert len(arguments) == 5, 'Archive and local media/animation evidence required'
    if release in {'canvas-20261030.145.1', 'canvas-20261030.146.1'}:
        assert len(arguments) == 6, 'Archive, cleanup UI and native protocol evidence required'
    if release == 'canvas-20261031.149.1':
        assert len(arguments) == 7, 'Archive, cleanup, native protocol and three-engine media actions evidence required'
    if release == 'canvas-20261031.150.1':
        assert len(arguments) == 3 and composer_path, 'Frozen native catalog and composer main-flow evidence required'
    build_path, browser_path, boundary_path = [ROOT / value for value in arguments[:3]]
    build, browser, boundary = [json.loads(value.read_text(encoding='utf-8')) for value in (build_path, browser_path, boundary_path)]
    assert all(value['passed'] for value in (build, browser, boundary))
    assert all(browser['cleanup'].values()) and browser['static_bytes_unchanged']
    if release in {'canvas-20261031.151.1', 'canvas-20261031.151.2', 'canvas-20261031.152.1', 'canvas-20261031.153.1'}:
        assert len(arguments) == 3 and composer_path is None
        assert not browser['public_static_site'] and not browser.get('resource_close_errors')
        assert browser['build_report'] == build_path.relative_to(ROOT).as_posix()
        assert browser['source_sha256'] == build['source_after']
        assert len(browser['submissions']) == 8 and not browser['errors'] and not browser['page_errors']
    if release == 'canvas-20261106.154.1':
        assert len(arguments) == 3 and composer_path is None
        assert not browser['public_static_site'] and not browser['real_business_api'] and not browser.get('resource_close_errors')
        assert browser['build_report'] == build_path.relative_to(ROOT).as_posix() and browser['source_sha256'] == build['source_after']
        assert len(browser['submissions']) == 12 and {row['kind'] for row in browser['uploads']} == {'image', 'video', 'audio', 'model'}
        assert not browser['errors'] and not browser['page_errors']
    if release == 'canvas-20261201.158.1':
        assert len(arguments) == 3 and composer_path is None
        assert browser['build_report'] == build_path.relative_to(ROOT).as_posix() and browser['source_sha256'] == build['source_after']
        assert len(browser['submissions']) == browser['api']['created_jobs'] == 2
        assert [row['count'] for row in browser['performance']] == [100, 1000, 5000]
        assert browser['streaming']['bytes'] == 64 * 1024 * 1024
        assert not browser['api']['assertion_failures'] and not browser['page_errors'] and not browser['forbidden_requests'] and not browser.get('resource_close_errors')
    if release == 'canvas-20261201.159.1':
        assert len(arguments) == 3 and composer_path is None
        assert browser['build_report'] == build_path.relative_to(ROOT).as_posix() and browser['source_sha256'] == build['source_after']
        assert browser['browser_engine'] == 'chromium' and len(browser['checks']) >= 10
        assert len(browser['layout_checks']) == 288 and all(row['passed'] for row in browser['layout_checks'])
        assert browser['api']['created_jobs'] == len(browser['submissions']) == 5
        assert browser['writing']['real_llm_posts'] == browser['api']['real_gpu_posts'] == 0
        assert not browser['api']['assertion_failures'] and not browser['page_errors'] and not browser['forbidden_requests']
    if release == 'canvas-20261202.160.1':
        assert len(arguments) == 3 and composer_path is None and set(iteration_reports) == {'pointer', 'performance'}
        assert browser['build_report'] == build_path.relative_to(ROOT).as_posix() and browser['source_sha256'] == build['source_after']
        assert browser['browser_engine'] == 'chromium' and len(browser['checks']) >= 17
        assert len(browser['layout_checks']) == 288 and all(row['passed'] for row in browser['layout_checks'])
        assert browser['api']['created_jobs'] == len(browser['submissions']) == 6
        assert browser['writing']['real_llm_posts'] == browser['api']['real_gpu_posts'] == 0
        assert not browser['api']['assertion_failures'] and not browser['page_errors'] and not browser['forbidden_requests']
        pointer = iteration_reports['pointer'][1]
        assert pointer['passed'] and all(pointer['cleanup'].values()) and not pointer.get('resource_close_errors')
        assert pointer['browser_engine'] == 'firefox' and pointer['pointer_mode'] == 'verified_visible_native_coordinates'
        assert pointer['select_pointer_checks'] and pointer['source_sha256'] == build['source_after']
        assert pointer['static_artifact_sha256'] == build['static_artifact_sha256']
        performance = iteration_reports['performance'][1]
        assert performance['passed'] and all(performance['cleanup'].values()) and not performance.get('resource_close_errors')
        for name, source in [('client', 'services/api/aggregator/client.ts'), ('zip', 'lib/zip.ts'), ('store', 'stores/use-desk-store.ts')]:
            assert performance['sources']['after:' + name] == digest((SOURCE / 'web/src' / source).read_bytes())
        assert all(performance['downloads'][name]['bytes'] == 64 * 1024 * 1024 for name in ['before', 'after'])
        assert performance['downloads']['before']['sha256'] == performance['downloads']['after']['sha256']
        assert performance['zip']['before']['original_sha256'] == performance['zip']['after']['original_sha256']
    if release == 'canvas-20261202.161.1':
        assert len(arguments) == 3 and composer_path is None and set(iteration_reports) == {'pointer'}
        assert browser['build_report'] == build_path.relative_to(ROOT).as_posix() and browser['source_sha256'] == build['source_after']
        assert browser['browser_engine'] == 'chromium' and len(browser['checks']) >= 12
        assert len(browser['layout_checks']) == 120 and len(browser['source_style_comparisons']) == 2
        assert browser['source_style_css_sha256'] == '9f615ea00cfe45a2c33c4459575fd52977f420f2dd100c844cda6a694f5c769d'
        assert all(row['matched'] for row in browser['source_style_comparisons'])
        for checked in [browser, iteration_reports['pointer'][1]]:
            assert checked['passed'] and all(checked['cleanup'].values()) and not checked.get('resource_close_errors')
            assert checked['source_sha256'] == build['source_after'] and checked['static_artifact_sha256'] == build['static_artifact_sha256']
            assert checked['api']['created_jobs'] == len(checked['submissions']) == 5
            assert checked['writing']['real_llm_posts'] == checked['api']['real_gpu_posts'] == 0
            assert not checked['api']['assertion_failures'] and not checked['page_errors'] and not checked['forbidden_requests']
        assert iteration_reports['pointer'][1]['browser_engine'] == 'firefox'
    if release in {'canvas-20261202.162.1', 'canvas-20261202.162.2', 'canvas-20261202.163.1', 'canvas-20261202.164.1', 'canvas-20261202.165.1', 'canvas-20261202.166.1', 'canvas-20261203.167.1', 'canvas-20261203.168.1'}:
        assert len(arguments) == 3 and composer_path is None and set(iteration_reports) == {'pointer'}
        assert browser['build_report'] == build_path.relative_to(ROOT).as_posix()
        assert browser['browser_engine'] == 'chromium' and len(browser['layout_checks']) == 120 and len(browser['workspace_checks']) == 288
        assert len(browser['maintenance_checks']) == 24
        assert len(browser['source_style_comparisons']) == 2 and all(row['matched'] for row in browser['source_style_comparisons'])
        assert browser['source_style_css_sha256'] == '9f615ea00cfe45a2c33c4459575fd52977f420f2dd100c844cda6a694f5c769d'
        for checked in [browser, iteration_reports['pointer'][1]]:
            assert checked['passed'] and all(checked['cleanup'].values()) and not checked.get('resource_close_errors')
            assert checked['source_sha256'] == build['source_after'] and checked['static_artifact_sha256'] == build['static_artifact_sha256']
            assert checked['api']['created_jobs'] == len(checked['submissions']) == 5
            assert checked['writing']['real_llm_posts'] == checked['api']['real_gpu_posts'] == 0
            assert not checked['api']['assertion_failures'] and not checked['page_errors'] and not checked['forbidden_requests']
        assert iteration_reports['pointer'][1]['browser_engine'] == 'firefox' and len(iteration_reports['pointer'][1]['workspace_checks']) == 144 and len(iteration_reports['pointer'][1]['maintenance_checks']) == 12
    if release == 'canvas-20261202.163.1':
        for checked in [browser, iteration_reports['pointer'][1]]:
            assert checked['release'] == '163.1' and len(checked['checks']) >= 25
            assert checked['review_163']['additional_generation_submissions'] == 0
            assert checked['review_163']['previews']['retained_after_leaving'] == 0
    if release in {'canvas-20261202.164.1', 'canvas-20261202.165.1', 'canvas-20261202.166.1', 'canvas-20261203.167.1', 'canvas-20261203.168.1'}:
        for checked in [browser, iteration_reports['pointer'][1]]:
            assert checked['release'] == release.split('.', 1)[1] and len(checked['checks']) >= 32
            assert checked['review_163']['additional_generation_submissions'] == checked['review_164']['additional_generation_submissions'] == 0
            assert checked['review_163']['previews']['retained_after_leaving'] == 0
            assert checked['review_164']['delayed_save']['newer_draft'] == 'newer-B-164'
            assert checked['review_164']['table']['mounted_rows'] == 12
            assert checked['review_164']['table']['mode_sort_page_retained']
            assert len(checked['info_alert_contrast']) == 2 and all(row['ratio'] >= 4.5 for row in checked['info_alert_contrast'])
    if release in {'canvas-20261202.165.1', 'canvas-20261202.166.1', 'canvas-20261203.167.1', 'canvas-20261203.168.1'}:
        for checked in [browser, iteration_reports['pointer'][1]]:
            review = checked['review_165']
            assert review['additional_generation_submissions'] == review['real_gpu_posts'] == 0
            assert all(review['connection_merge'].values()) and all(review['table_keyboard'].values())
            assert review['transfer']['keyboard_focus_retained'] and review['transfer']['manual_history_retained_after_ms'] >= 5000
            assert review['filters']['full_value_retained'] and review['filters']['compact_height'] <= 52
            assert review['native_history']['synthetic_added'] == 5000 and review['native_history']['mounted_task_cards'] == 12
            assert all(review['examples'].values())
    if release in {'canvas-20261202.166.1', 'canvas-20261203.167.1', 'canvas-20261203.168.1'}:
        for checked in [browser, iteration_reports['pointer'][1]]:
            review = checked['review_166']
            assert all(review['readonly_identity'].values()) and all(review['preparation'].values())
            assert abs(review['media_layout']['button_movement_px']) <= 1 and review['media_layout']['reserved_height'] > 0
            assert review['touch']['minimum_touch_height'] >= 44 and review['touch']['native_copy_outside_visual_button']
            assert review['matching']['current_models_visible'] == 4 and review['matching']['disconnected_explanation']
            assert review['matching']['initialization_blocks_edit_and_submit'] and review['matching']['closed_form_stays_closed_after_result']
            assert review['additional_generation_submissions'] == review['real_gpu_posts'] == 0
    if release in {'canvas-20261203.167.1', 'canvas-20261203.168.1'}:
        for checked in [browser, iteration_reports['pointer'][1]]:
            review = checked['review_167']
            assert all(review['key_scope'].values()) and all(review['cancellation'].values()) and all(review['matching'].values())
            assert len(review['localization']) == 2 and all(all(value for name, value in row.items() if name != 'locale') for row in review['localization'])
            assert review['additional_generation_submissions'] == review['real_gpu_posts'] == 0
    if release == 'canvas-20261203.168.1':
        for checked in [browser, iteration_reports['pointer'][1]]:
            review = checked['review_168']
            assert all(review['key_removal'].values()) and all(review['catalog'].values()) and all(review['selection'].values())
            assert all(review['presets'].values()) and all(review['retry'].values())
            assert review['additional_generation_submissions'] == review['real_gpu_posts'] == 0
    assert build['source_before'] == build['source_after'] == build['copied_source_after'] == source_digest()
    clean = json.loads((ROOT / build['clean_install_reused']['file']).read_text(encoding='utf-8')) if build.get('clean_install_reused') else build
    assert any(stage['name'] == 'clean-install' and stage['exit_code'] == 0 for stage in clean['stages'])
    dist = ROOT / clean['private_logs'] / 'repository/web/dist'
    assert dist.resolve().is_relative_to((ROOT / '.local').resolve())
    subprocess.run(['git', 'diff', '--exit-code', '--', 'web', 'VERSION', 'CHANGELOG.md'], cwd=SOURCE, check=True, stdout=subprocess.DEVNULL)
    revision = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=SOURCE, text=True).strip()
    contents = {}
    for name, expected in build['static_artifact_sha256'].items():
        data = (dist / name).read_bytes()
        assert digest(data) == expected
        contents['studio/' + name] = data
    contents['studio/licenses/infinite-canvas-MIT.txt'] = (SOURCE / 'LICENSE').read_bytes()
    manifest = {'format_version': 1, 'release_id': release, 'at': datetime.now(UTC).isoformat(),
                'source_revision': revision, 'source_sha256': build['source_after'],
                'build_report': build_path.relative_to(ROOT).as_posix(), 'build_report_sha256': digest(build_path.read_bytes()),
                'browser_report': browser_path.relative_to(ROOT).as_posix(), 'browser_report_sha256': digest(browser_path.read_bytes()),
                'api_boundary_report': boundary_path.relative_to(ROOT).as_posix(), 'api_boundary_report_sha256': digest(boundary_path.read_bytes()),
                'api_modified': False, 'api_origin': build['build_environment']['aggregator_origin'] or 'https://gen.sub2share.xyz', 'mode': 'managed', 'base': '/studio/',
                'application_backend': False, 'virtualization_used': False,
                'files': [{'path': name, 'bytes': len(data), 'sha256': digest(data)} for name, data in sorted(contents.items())]}
    for name, (path, receipt) in iteration_reports.items():
        assert receipt['passed']
        manifest[name + '_report'] = path.relative_to(ROOT).as_posix()
        manifest[name + '_report_sha256'] = digest(path.read_bytes())
    from studio_release_guard import CONTRACT
    contract = json.loads((SOURCE / 'web/src/services/studio-storage-contract.json').read_text(encoding='utf-8'))
    assert contract == CONTRACT
    manifest['storage_contract'] = contract
    if composer_path:
        assert composer_path.is_relative_to((ROOT / 'docs/research/studio-implementation').resolve())
        composer = json.loads(composer_path.read_text(encoding='utf-8'))
        assert composer['passed'] and not composer['baseline_reproduction'] and not composer['public_static_site']
        assert all(composer['cleanup'].values()) and composer['static_bytes_unchanged'] and len(composer['submissions']) == 12
        assert (ROOT / composer['build_report']).resolve() == build_path.resolve()
        assert composer['server_errors'] == composer['page_errors'] == composer['forbidden_requests'] == []
        manifest.update({'composer_report': composer_path.relative_to(ROOT).as_posix(), 'composer_report_sha256': digest(composer_path.read_bytes()), 'unchanged_storage_regression_not_rerun': True})
    if len(arguments) >= 4:
        extra_path = (ROOT / arguments[3]).resolve()
        assert extra_path.is_relative_to((ROOT / 'docs/research/studio-implementation').resolve())
        extra = json.loads(extra_path.read_text(encoding='utf-8'))
        assert extra['passed'] and all(extra['cleanup'].values()) and extra['static_bytes_unchanged']
        assert (ROOT / extra['build_report']).resolve() == build_path.resolve()
        manifest.update({'archive_report': extra_path.relative_to(ROOT).as_posix(), 'archive_report_sha256': digest(extra_path.read_bytes())})
    if len(arguments) >= 5:
        reference_path = (ROOT / arguments[4]).resolve()
        assert reference_path.is_relative_to((ROOT / 'docs/research/studio-implementation').resolve())
        reference = json.loads(reference_path.read_text(encoding='utf-8'))
        assert reference['passed'] and all(reference['cleanup'].values()) and reference['static_bytes_unchanged']
        assert reference['actual_api_requests'] == reference['generation_posts'] == 0
        assert (ROOT / reference['build_report']).resolve() == build_path.resolve()
        if release in {'canvas-20261030.145.1', 'canvas-20261030.146.1', 'canvas-20261031.149.1'}:
            assert reference['public_static_site'] is False and len(reference['checks']) >= 10
            assert reference['unexpected_requests'] == reference['page_errors'] == []
            manifest.update({'managed_cleanup_report': reference_path.relative_to(ROOT).as_posix(), 'managed_cleanup_report_sha256': digest(reference_path.read_bytes())})
        elif release == 'canvas-20261030.144.1':
            assert reference['public_static_site'] is False and len(reference['checks']) >= 14
            assert reference['native_inventory']['row_and_version_snapshots_identical']
            assert reference['native_inventory']['calls'] == {'blob': 0, 'writes': 0, 'fetch': 0}
            manifest.update({'media_tools_report': reference_path.relative_to(ROOT).as_posix(), 'media_tools_report_sha256': digest(reference_path.read_bytes())})
        else:
            manifest.update({'reference_deletion_report': reference_path.relative_to(ROOT).as_posix(), 'reference_deletion_report_sha256': digest(reference_path.read_bytes())})
    if len(arguments) >= 6:
        protocol_path = (ROOT / arguments[5]).resolve()
        assert protocol_path.is_relative_to((ROOT / 'docs/research/studio-implementation').resolve())
        protocol = json.loads(protocol_path.read_text(encoding='utf-8'))
        assert protocol['passed'] and all(protocol['cleanup'].values()) and len(protocol['checks']) >= 18
        assert protocol['api_requests'] == protocol['page_errors'] == []
        assert protocol['source_revision'] == revision
        manifest.update({'managed_cleanup_protocol_report': protocol_path.relative_to(ROOT).as_posix(), 'managed_cleanup_protocol_report_sha256': digest(protocol_path.read_bytes())})
    if len(arguments) == 7:
        media_path = (ROOT / arguments[6]).resolve()
        assert media_path.is_relative_to((ROOT / 'docs/research/studio-implementation').resolve())
        media = json.loads(media_path.read_text(encoding='utf-8'))
        assert media['passed'] and media['source_sha256'] == build['source_after']
        assert media['engines'] == ['chromium', 'firefox', 'webkit']
        assert media['functional_groups_passed'] >= 36 and not media['Windows_WebKit_playback_accepted']
        manifest.update({'media_actions_report': media_path.relative_to(ROOT).as_posix(), 'media_actions_report_sha256': digest(media_path.read_bytes())})
    contents['canvas-deployment.json'] = (json.dumps(manifest, indent=2) + '\n').encode()
    private.mkdir(parents=True, exist_ok=True)
    archive = private / (release + '.tar.gz')
    assert not archive.exists()
    with tarfile.open(archive, 'w:gz') as target:
        for name, data in sorted(contents.items()):
            info = tarfile.TarInfo(name)
            info.size, info.mode = len(data), 0o644
            target.addfile(info, io.BytesIO(data))
    result = {'passed': True, 'release_id': release, 'archive_sha256': digest(archive.read_bytes()), 'archive_bytes': archive.stat().st_size,
              'source_revision': revision, 'source_sha256': build['source_after'], 'static_files': len(contents) - 1,
              'original_browser_verified_files': len(build['static_artifact_sha256']), 'additional_mit_notice': True, 'api_files': 0, 'api_modified': False}
    with (private / 'package.json').open('x', encoding='utf-8') as output:
        output.write(json.dumps(result, indent=2) + '\n')
    with (ROOT / f'docs/research/studio-implementation/independent-package-{suffix}.json').open('x', encoding='utf-8') as output:
        output.write(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result))


if __name__ == '__main__':
    main()
