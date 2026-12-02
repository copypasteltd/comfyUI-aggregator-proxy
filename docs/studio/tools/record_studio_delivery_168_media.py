"""Curate actual owned 168.1 screenshots/video after browser cleanup."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('browser_report')
parser.add_argument('--ffmpeg', default=os.environ.get('STUDIO_FFMPEG'))
parser.add_argument('--ffprobe', default=os.environ.get('STUDIO_FFPROBE'))
args = parser.parse_args()
report_path = (ROOT / args.browser_report).resolve()
assert report_path.is_relative_to((ROOT / 'docs/research/studio-implementation').resolve())
report = json.loads(report_path.read_text(encoding='utf-8'))
assert report['passed'] and all(report['cleanup'].values()) and not report.get('resource_close_errors')
assert report['api']['real_gpu_posts'] == report['writing']['real_llm_posts'] == 0
toolchain = ROOT.parent / '生图生视API封装/app/.local/toolchains/ffmpeg-8.1/bin'
ffmpeg = args.ffmpeg or shutil.which('ffmpeg') or str(toolchain / 'ffmpeg.exe')
ffprobe = args.ffprobe or shutil.which('ffprobe') or str(toolchain / 'ffprobe.exe')
source_video = (ROOT / report['private_video']).resolve()
assert source_video.is_relative_to((ROOT / '.local/studio168').resolve()) and source_video.is_file()
stage = ROOT / '.local/studio168/media-export'
target = ROOT / 'docs/media/studio-1681'
assert not stage.exists() and not target.exists()
stage.mkdir()
sha = lambda value: hashlib.sha256(value).hexdigest()
selected = ['desktop-home-light', 'desktop-content-light', 'desktop-schedule-light', 'desktop-insights-light', 'desktop-style-light', 'mobile-home-ru-RU-dark'] + [Path(row['file']).stem for row in report['screenshots'] if Path(row['file']).name.startswith(('workspace-','maintenance-','unsaved-','mobile-model-','connection-failure-','interactive-','local-tasks-','newer-draft-','content-board-','content-table-','mobile-active-','real-workflow-','connection-conflict-','manual-transfer-','compact-mobile-','native-large-','historical-inputs-','readonly-','stable-historical-','preparing-example-','mobile-case-','current-case-','identity-exit-','connection-abort-','localized-case-','case-input-','key-removal-','connection-selection-','unavailable-model-','legal-preset-','case-form-','case-card-'))]
for stem in selected:
    row = next(item for item in report['screenshots'] if Path(item['file']).name == stem + '.png')
    source = (ROOT / row['file']).resolve()
    assert source.is_relative_to((ROOT / '.local/studio168').resolve()) and sha(source.read_bytes()) == row['sha256']
    shutil.copyfile(source, stage / source.name)
editor = next(file for file in stage.glob('workspace-canvas-*-1280-light.png'))
shutil.copyfile(editor, stage / 'workspace-editor-1280-light.png')
tour = stage / 'workspace-tour.gif'
frames = stage.parent / 'workspace-tour.txt'
tour_files = ['desktop-home-light.png', 'workspace-models-1280-light.png', 'workspace-editor-1280-light.png', 'workspace-tasks-1280-light.png', 'workspace-assets-1280-light.png', 'workspace-library-1280-light.png', 'workspace-config-tab-writing-1280-light.png']
frames.write_text(''.join("file 'media-export/" + name + "'\nduration 2\n" for name in tour_files) + "file 'media-export/" + tour_files[-1] + "'\n", encoding='utf-8')
mp4, gif = stage / 'delivery-demo.mp4', stage / 'delivery-demo.gif'
video_meta=json.loads(subprocess.run([ffprobe,'-v','error','-show_format','-of','json',str(source_video)],capture_output=True,check=True).stdout)
start=max(0,float(video_meta['format']['duration'])-55)
commands = [
    [ffmpeg, '-v', 'error', '-n', '-ss', str(start), '-t', '55', '-i', str(source_video), '-an', '-vf', 'fps=15,scale=960:-2', '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-metadata', 'title=Comfy Studio 168.1 - owned synthetic API demonstration', str(mp4)],
    [ffmpeg, '-v', 'error', '-n', '-i', str(mp4), '-filter_complex', 'fps=6,scale=720:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3', '-loop', '0', str(gif)],
]
commands.append([ffmpeg, '-v', 'error', '-n', '-f', 'concat', '-safe', '0', '-i', str(frames), '-filter_complex', 'fps=6,scale=720:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3', '-loop', '0', str(tour)])
for command in commands:
    outcome = subprocess.run(command, capture_output=True)
    assert outcome.returncode == 0, 'Encoding failed; preserve staged output and inspect the private result'
clips = []
for file in [mp4, gif, tour]:
    decoded = subprocess.run([ffmpeg, '-v', 'error', '-i', str(file), '-f', 'null', 'NUL'], capture_output=True)
    assert decoded.returncode == 0 and file.stat().st_size
    probe = subprocess.run([ffprobe, '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(file)], capture_output=True, check=True)
    metadata = json.loads(probe.stdout)
    clips.append({'name': file.name, 'duration': float(metadata['format']['duration']), 'full_decode_passed': True})
assert stage.resolve().is_relative_to(ROOT.resolve()) and target.resolve().is_relative_to(ROOT.resolve())
stage.rename(target)
files = [{'file': file.relative_to(ROOT).as_posix(), 'bytes': file.stat().st_size, 'sha256': sha(file.read_bytes())} for file in sorted(target.iterdir())]
value = {'passed': True, 'source_sha256': report['source_sha256'], 'browser_report': report_path.relative_to(ROOT).as_posix(), 'browser_report_sha256': sha(report_path.read_bytes()), 'scope': 'Actual owned browser UI screenshots and a final 55-second excerpt of its page recording. Includes an additional screenshot-based page-tour GIF. Synthetic writing/media APIs only; not physical phones or real LLM/GPU generation.', 'files': files, 'clips': clips, 'video_source_sha256': sha(source_video.read_bytes()), 'owned_browsers_closed_before_encoding': True, 'real_llm_posts': 0, 'real_gpu_posts': 0}
receipt = ROOT / 'docs/research/studio-implementation/media-1681.json'
with receipt.open('x', encoding='utf-8') as output:
    output.write(json.dumps(value, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'passed': True, 'files': len(files), 'receipt': receipt.relative_to(ROOT).as_posix()}))
