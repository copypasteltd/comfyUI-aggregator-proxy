# Lime Creator Desk · Infinite Canvas

All pages share the first-view sidebar and workspace: inspiration, canvas, models, tasks, assets, examples and media/writing/appearance/backup settings use one light/dark design. See the [integration record](docs/studio/48-全站工作区一体化修复.md).

162.2 is live. 349 unit checks, desktop/mobile-width layout checks in three languages and both themes, and all 109 public release files passed verification.

[Source-layout alignment](docs/studio/47-原仓库布局样式对齐.md) · [中文](README.md) · [Open desk](http://43.165.167.179:39445/studio/) · [Iteration, usage and evidence](docs/studio/46-20261201迭代实现与交付.md)

[20261201 iteration requirements and development constraints](docs/studio/20261201迭代文档.md): implementation follows all 22 numbered work packages. See [document46](docs/studio/46-20261201迭代实现与交付.md) for behavior, measured tradeoffs and delivery evidence.

An independent Web adaptation of the existing open-source infinite-canvas. A customizable inspiration homepage connects editorial content, styles, planning, insights and the original media canvas. The entire frontend shares the dsh-media-desk sidebar, workspace and host design, including the canvas editor and all media modules. Light/dark themes and Chinese, English and Russian remain available. Media generation continues through the existing ComfyUI Aggregator API, defaulting to `https://gen.sub2share.xyz`.

```text
Capture ideas / source links / local originals
                    ↓
Manual editing ←→ User-configured writing AI → Review and apply
                    ↓
Script / article / cover / illustrations / storyboard
                    ↓
Existing media API → original task journal → linked canvas / originals
                    ↓
Local schedule → manual / CSV metrics → insights and writing rules
```

| Workspace | Behavior |
| --- | --- |
| Inspiration | Notes, quotes, source links and image/video/audio/GLB files; scattered canvas/feed, search, tags, keyword matches and pins; customize title, description and scatter/feed mode |
| Content | Recover unblurred text drafts and review same-field conflicts; five-stage board/list; editable script/article, cover text/prompt, illustrations, storyboard/voiceover/duration, platform, writing language and style; undo, duplicate and export |
| Writing AI | Configure an OpenAI-compatible URL, model and separate Key in the frontend; draft, revise, extract style, review metrics and ask the assistant; operation-specific response validation and complete field-by-field review before applying, with source revision protection; explicit connection testing; manual editing works without configuration |
| Media canvas | Preserve the initial text snapshot, explicitly review canvas updates and create separate asset versions; restore unsent generation forms without submitting; generate cover/illustration/storyboard stills through original text-to-image models; use the existing canvas for published image/reference/video/audio/3D workflows, complete presets and exact declared input slots |
| Schedule | Calendar, time, platform and next publication; drag or explicit selection; a local plan, without automatic social posting |
| Insights | Manual/CSV metrics, platform/date filters, trend, details and account profiles; preview CSV imports and replacements; separate daily increments, cumulative snapshots and unknown basis; review scoped proposals before adding rules |
| Styles | 15 localized presets, custom styles, writing samples and enabled rules; edit, copy, extract and export |
| Existing pages | Model usage, original tasks, saved assets, 13 example types and canvas projects remain available; six mobile navigation items and full-width drawers |

## Getting started

1. Capture and edit ideas immediately without a Key. Customize your homepage and organize stages in Content.
2. For writing AI, open **Settings → Writing AI settings**. Enter your provider origin, prefixed `/v1` base or full `/chat/completions` URL, exact model name and writing Key. The browser calls it directly, so the provider must allow this page's origin. An HTTPS page needs a browser-accessible HTTPS writing endpoint.
3. The writing Key stays in page memory by default; re-enter it after a reload. Saving it locally requires an explicit checkbox. Saving settings makes no request. Generate/revise explicitly, review every proposed plan field, including removed illustrations/shots, then Apply suggestion. A connection test discloses its fixed message and possible charge before sending. Writing and media connections never share Keys.
4. Before media generation, enter the original media API origin and business Key on [Connection](http://43.165.167.179:39445/studio/config). Read available models, annotations and presets on [Models](http://43.165.167.179:39445/studio/models). Do not enter the canvas port, Admin path or ComfyUI 8188.
5. Open a card for the original left-chat/right-bento studio. Its top-right Detailed editing gear provides extra fields and media actions. Enter cover, illustration or shot prompts, choose Generate visuals, select the original model and complete preset, then confirm submission. Send to canvas for free editing. Canvas changes require preview and explicit selection, preserving manual edits. New media versions require an explicit new task and quota use. Existing linked tasks retain their original body and idempotency key; unknown submissions are reconciled before continuing. Stopping browser waiting does not cancel a remote job.
6. Use existing canvas forms for video, audio, reference editing and 3D. Follow actual media/text slots and presets; supply valid voice references, transcripts or four views where required.
7. Plan publication locally and enter/import metrics to review results. Account details and source links are records; the app does not claim to have scraped platforms or published posts.

## Storage and credentials

Desk data, projects and assets primarily live in **this browser**, without cloud sync. Full desk backup includes layout, content, styles, rules, metrics, accounts and captured originals, excluding API Keys. Import verifies every file/hash, previews counts and layout effects, then requires confirmation to add fresh-ID copies with optional homepage layout. Undo remains available. ZIP runs in an owned background Worker with progress and stop controls. Export linked canvases and generated originals separately as canvas ZIPs. A content package never claims to contain outputs not yet downloaded.

Text drafts are preserved separately on this device and compared with current saved text before committing. Unsent generation drafts are isolated by service, Key fingerprint and project; recovery contains no Key and never submits automatically. If browser storage fails, keep the page open and copy the text.

Captured originals show byte size, SHA and references. Detaching a file never physically deletes it; unreferenced files remain available for undo and full backups, without a new automatic expiry. Sending captures to a canvas keeps their bytes and creates independent originals in the existing controlled store. Original jobs, bodies and keys remain in journal v5; databases are never cleared or downgraded. Cloud outputs normally expire eight hours after completion, according to metadata; local copies have independent retention. Export before changing domain, port or browser profile.

An explicit writing call sends the selected content, samples and enabled rules to the chosen provider, plus user metrics for insights. It does not automatically send local media bytes or media credentials. Business fetches use `credentials: omit`, without an Admin session. No DSH host, direct ComfyUI connection, arbitrary plugin/Agent, canvas backend or second generation queue is introduced.

## Pages and demo

| Inspiration | Models |
| --- | --- |
| ![Inspiration](docs/studio/media/studio-1622/desktop-home-light.png) | ![Models](docs/studio/media/studio-1622/workspace-models-1280-light.png) |

| Canvas in the shared workspace | Unified settings |
| --- | --- |
| ![Canvas](docs/studio/media/studio-1622/workspace-editor-1280-light.png) | ![Settings](docs/studio/media/studio-1622/workspace-config-tab-writing-1280-light.png) |

| Mobile dark theme | Russian mobile view |
| --- | --- |
| ![Mobile models](docs/studio/media/studio-1622/workspace-models-390-dark.png) | ![Russian](docs/studio/media/studio-1622/mobile-home-ru-RU-dark.png) |

![Actual-page screenshot tour](docs/studio/media/studio-1622/workspace-tour.gif)

[Recorded UI workflow](docs/studio/media/studio-1622/delivery-demo.mp4) · [Interactive recording GIF](docs/studio/media/studio-1622/delivery-demo.gif) · [Implementation and verification](docs/studio/48-全站工作区一体化修复.md). Screenshots and recording use synthetic API replies and test media. Physical devices, real writing providers and GPU runs are separate from this frontend verification.

## Native development and deployment

From the independent `infinite-canvas` checkout, using native Node/npm:

```powershell
Set-Location web
npm ci
$env:VITE_BASE='/studio/'
$env:VITE_STUDIO_MODE='managed'
$env:VITE_AGGREGATOR_ORIGIN='https://gen.sub2share.xyz'
npm run dev
```

Open `http://localhost:3000/studio/`. Run `npm test`, `npm run messages:check`, `npm run typecheck` and `npm run build` for production validation; deploy only `web/dist/`. Never put Keys into a build. Local Docker, WSL and virtual machines are prohibited. The user manages domain reverse proxying for the existing high HTTP port. Static updates do not change or restart the API, Workers, Admin or service configuration.

[Document46](docs/studio/46-20261201迭代实现与交付.md) describes the current implementation and evidence; [document45](docs/studio/45-自媒体灵感中心融合需求与实现.md) retains the initial desk integration, [document21](docs/studio/21-独立画布部署与使用.md) covers exact original endpoints and deployment, and [progress](docs/studio/10-开发进度与交付记录.md) retains history. Real iOS/Android, Safari, user-selected text providers and all-model/10–20-device capacity remain separate validation; synthetic browser checks do not establish them.

Credit [infinite-canvas](https://github.com/basketikun/infinite-canvas) and [dsh-media-desk](https://github.com/woniuniuniu/dsh-media-desk), retaining the canvas, desk and host-theme MIT notices. Frozen revisions and adapted modules are documented in documents45 and47. Updates include release notes and affected screenshots/recordings on the authorized `feat/independent-canvas` remote branch, without pushing upstream, main or API branches.

Native browser checks are available through `npm run smoke -- --browser=chromium` or `--browser=firefox` after installing the matching Playwright browsers. Portable arguments and the performance command are documented in [document46](docs/studio/46-20261201迭代实现与交付.md). Windows CI declares Node22/24; remote CI results are distinct from locally observed Node22 checks.
