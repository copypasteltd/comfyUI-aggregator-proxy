# Creator Desk · Infinite Canvas

[中文](README.md) · [Open workspace](http://43.165.167.179:39445/studio/desk) · [Complete manual and screenshot index](docs/studio/61-当前系统使用手册与完整截图.md)

An independent Web adaptation of **infinite-canvas**, using the **dsh-media-desk** inspiration, content, schedule, insights and style interfaces. Canvas, models, tasks, assets, examples and settings share one sidebar and workspace. Chinese, English, Russian and light/dark themes are available.

**The deployed application is 168.1.** Items 01–05 are complete; physical phones (06) and a real writing provider (07) remain resource-dependent. 412 unit checks, translations, types and build pass, with 1080 layouts and 119 verified public files. See the [implementation record](docs/studio/60-连接退出反馈与目录容错优化.md).

**Canvas branch: [feat/independent-canvas](https://github.com/copypasteltd/comfyUI-aggregator-proxy/tree/feat/independent-canvas).** The default `main` retains the original API project. Clone the branch below for the canvas. The deployed application remains 168.1; documentation-only commits do not renumber or redeploy it.

[Architecture](#architecture-and-boundaries) · [Getting started](#getting-started) · [Full gallery](#complete-current-system-screenshots) · [Clone and deploy](#native-development-and-static-deployment) · [Troubleshooting](#troubleshooting) · [Git delivery](#git-delivery-and-release-provenance)

## Preview

| Inspiration | Canvas editor |
| --- | --- |
| ![Inspiration](docs/studio/media/readme-1681/01-inspiration-desktop.png) | ![Canvas](docs/studio/media/readme-1681/07-canvas-editor-desktop.png) |

| Model catalog | Writing AI settings |
| --- | --- |
| ![Models](docs/studio/media/readme-1681/08-models-desktop.png) | ![Writing settings](docs/studio/media/readme-1681/13-writing-settings-desktop.png) |

## Architecture and boundaries

```mermaid
flowchart TD
    U[User browser] --> W[Shared creative workspace]
    W --> D[Ideas, content, schedule, insights and styles]
    W --> C[Canvas, models, tasks, assets and examples]
    D -->|Optional user configuration| T[OpenAI-compatible writing service]
    C -->|Business Key and existing /v1/ endpoints| M[ComfyUI Aggregator media API]
    M --> J[Asynchronous image, video, audio and 3D jobs]
    J -->|Query, download and verify| L[Local copies in this browser]
    D --> L
    C --> L
```

- **Canvas origin:** currently `http://43.165.167.179:39445/studio/`. This is an independent static frontend; the operator manages its domain and reverse proxy.
- **Media origin:** defaults to `https://gen.sub2share.xyz`. The browser calls the existing service directly. Channels, Workflows, device queues and business Keys remain managed through the original Admin.
- **Writing AI:** users configure a separate compatible origin, model and Key. Saving settings sends no model request. Drafting, revision, style extraction and insights run only after explicit action; returned suggestions require review before application.
- **Local data:** work, projects and downloaded originals primarily live in this browser. Account cloud sync, automatic cross-device sync and automatic social publication are not current features.
- **Media capabilities:** image generation, reference editing, video, audio and GLB/3D outputs follow the current Key's published models, slots, complete presets and permissions. Audio is also a ComfyUI Workflow output; lyrics, dialogue and reference-voice requirements come from the model contract.

Configuration drafts remain in the current session when navigating between modules, and clear after saving or discarding. Keys follow the existing local-persistence policy only after explicit opt-in and save.

## Workspace and behavior

| Module | Current behavior | Route |
| --- | --- | --- |
| Inspiration | Capture notes, quotes, links and local originals; scatter/feed modes, pinning, search, tags and homepage customization | `desk?view=home` |
| Content | Five stages; script/article, cover, illustrations, shots, narration and durations; drafts, conflict review, undo and content packages | `desk?view=content` |
| Schedule | Calendar, platform, time and publication plans, with drag and explicit selection | `desk?view=schedule` |
| Insights | Manual/CSV metrics, import preview, platform/date scope and daily/cumulative/unknown basis | `desk?view=insights` |
| Styles | 15 localized presets, custom styles, samples, enabled rules, copies and export | `desk?view=styles` |
| Canvas | Projects, import/export, archive and pins; existing pan, zoom, nodes, connections and media composition | `canvas`, `canvas/:id` |
| Models | Authorized catalog, Workflow notes, input roles, legal presets, parameters, request examples and comparison | `models` |
| Tasks | This browser's submissions for the current connection, progress, queries, reconciliation, outputs and canvas links | `tasks` |
| Assets | Downloaded originals, previews, selection, ZIP export and reference protection | `assets` |
| Examples | 13 creative directions and 4 reusable historical samples; open editable descriptions/references and match the current catalog | `library` |
| Settings and maintenance | Media, writing, language/theme, backups, storage, known-task access and safe cleanup | `config`, `storage`, `task-access`, `maintenance.html` |

All modules share the first-view sidebar and header. Canvas tools use the shared workspace header. Mobile Web keeps the sidebar and responsive panels.

## Getting started

1. **Capture and edit first.** No Key is needed for manual inspiration and writing. Settings → Data and backups includes homepage customization, captured originals and backups.
2. **Connect media.** In Settings → Media service, enter the original service origin and business API Key. The default is `https://gen.sub2share.xyz`; do not enter the canvas port, `/admin` or ComfyUI on port 8188.
3. **Choose available capabilities.** Read Models or open an Example. Dimensions, duration, reference roles, lyrics/dialogue and other fields follow the published Schema and presets, not guesses from model names.
4. **Submit explicitly.** Use New creation in the canvas header or a content-editor media action. References are verified/uploaded first. The request, identity, publication digest and idempotency key are committed before the first submission.
5. **Continue asynchronously.** Keep editing and use Tasks for queries and results. Unknown submissions are reconciled first; known jobs retain their original IDs. Stopping browser waiting does not cancel a remote job.
6. **Keep outputs.** Downloaded originals can be used in Assets and canvases. Cloud expiration follows service metadata, normally eight hours after completion in the current design; local copies have independent retention. Export important work.
7. **Optionally configure writing.** Settings → Writing AI accepts a service origin, prefixed `/v1` or full `/chat/completions` URL, model and separate Key. The provider must allow browser cross-origin calls. Tests disclose their fixed message and possible charge. Review returned text, illustrations and shots before applying.
8. **Organize and review.** Plan dates and enter/import metrics. Updating a linked canvas snapshot requires preview and explicit selection; creating a new media version also requires explicit action.

## Media API contract

The canvas calls the existing business API. The business Key controls available models and operations. The original Admin manages channels, Workflows, devices, queues and Keys; its session does not replace a business Key.

| Endpoint | Behavior |
| --- | --- |
| `GET /v1/access-policy`, `/v1/models`, `/v1/capabilities` | Read permissions, model notes, Schema, input slots, complete presets and release digests; the model details include actual request examples |
| `POST /v1/assets` | Upload required references after an explicit generation action, retaining their order, roles and returned asset IDs |
| `POST /v1/jobs` | Submit an asynchronous request after validation and local commitment of its original body, identity, idempotency key and release digest |
| `GET /v1/jobs/{id}`, `POST /v1/jobs/lookup`, `POST /v1/jobs/{id}/cancel` | Query the original job, reconcile unknown submissions first, and await service confirmation of cancellation |
| `GET /v1/content/{id}`, `GET /v1/content/{id}/download` | Read metadata and download with authentication, checking MIME, byte length and digest before canvas use |

Names, dimensions, duration and named inputs come from the current catalog. Reference editing, multi-reference video, Workflow audio and 3D use this same asynchronous contract. Fixed example parameters do not override the current published model. See [API and deployment manual 21](docs/studio/21-独立画布部署与使用.md).

## Storage, Keys and backups

| Content | Location and policy |
| --- | --- |
| Desk, projects and local task records | This browser's local database, retaining original identities, requests, idempotency keys and the complete v5 contract |
| Media/writing Keys | Memory-only by default; local persistence requires explicit opt-in and Keys stay out of work backups |
| Full desk backup | Layout, content, styles, rules, metrics, account records and captures; import verifies files then adds fresh-ID copies with optional homepage layout |
| Canvas ZIP | Export linked canvases and their complete originals separately; a content package does not stand in for undownloaded outputs |
| Cleanup | Detaching a reference does not delete a file. Safe cleanup checks references and editor occupancy; unknown states and legacy originals remain protected |
| A new domain, port or browser | A separate browser origin/store; export before switching, then import there |

An explicit writing call sends selected content, samples and enabled rules, plus the chosen metrics for insights. Business requests use `credentials: omit`, without an Admin session. Save failures, conflicts, missing originals and unverified submissions stay visible; clearing a database is not a recovery step.

## Complete current-system screenshots

**70 current-release screenshots:** 47 fresh captures and 23 functional screenshots from the same 168.1 build. See the [complete index](docs/studio/61-当前系统使用手册与完整截图.md).

These are actual 168.1 interfaces, with deployed page bytes verified. Models, text and tasks use isolated example data. `.example` origins are documentation fixtures, not service addresses to enter. Your Key's live catalog determines model count and permissions. Mobile images use a 390×844 browser viewport; actual iPhone/Android devices are currently unavailable and are not claimed as accepted.

<details>
<summary>All 18 desktop views</summary>

| Inspiration | Content board |
| --- | --- |
| ![Inspiration](docs/studio/media/readme-1681/01-inspiration-desktop.png) | ![Content board](docs/studio/media/readme-1681/02-content-desktop.png) |

| Schedule | Insights |
| --- | --- |
| ![Schedule](docs/studio/media/readme-1681/03-schedule-desktop.png) | ![Insights](docs/studio/media/readme-1681/04-insights-desktop.png) |

| Styles and rules | Canvas projects |
| --- | --- |
| ![Styles and rules](docs/studio/media/readme-1681/05-styles-desktop.png) | ![Canvas projects](docs/studio/media/readme-1681/06-canvases-desktop.png) |

| Canvas editor | Model catalog |
| --- | --- |
| ![Canvas editor](docs/studio/media/readme-1681/07-canvas-editor-desktop.png) | ![Model catalog](docs/studio/media/readme-1681/08-models-desktop.png) |

| Task history | Assets and originals |
| --- | --- |
| ![Task history](docs/studio/media/readme-1681/09-tasks-desktop.png) | ![Assets and originals](docs/studio/media/readme-1681/10-assets-desktop.png) |

| Examples | Media connection |
| --- | --- |
| ![Examples](docs/studio/media/readme-1681/11-examples-desktop.png) | ![Media connection](docs/studio/media/readme-1681/12-media-settings-desktop.png) |

| Writing AI settings | Appearance and language |
| --- | --- |
| ![Writing AI settings](docs/studio/media/readme-1681/13-writing-settings-desktop.png) | ![Appearance and language](docs/studio/media/readme-1681/14-appearance-desktop.png) |

| Data and backups | Local storage |
| --- | --- |
| ![Data and backups](docs/studio/media/readme-1681/15-data-backups-desktop.png) | ![Local storage](docs/studio/media/readme-1681/16-storage-desktop.png) |

| Known-task access | Safe cleanup |
| --- | --- |
| ![Known-task access](docs/studio/media/readme-1681/17-task-access-desktop.png) | ![Safe cleanup](docs/studio/media/readme-1681/18-maintenance-desktop.png) |

</details>

<details>
<summary>All 18 mobile-width dark views</summary>

| Inspiration | Content board |
| --- | --- |
| ![Inspiration](docs/studio/media/readme-1681/01-inspiration-mobile-dark.png) | ![Content board](docs/studio/media/readme-1681/02-content-mobile-dark.png) |

| Schedule | Insights |
| --- | --- |
| ![Schedule](docs/studio/media/readme-1681/03-schedule-mobile-dark.png) | ![Insights](docs/studio/media/readme-1681/04-insights-mobile-dark.png) |

| Styles and rules | Canvas projects |
| --- | --- |
| ![Styles and rules](docs/studio/media/readme-1681/05-styles-mobile-dark.png) | ![Canvas projects](docs/studio/media/readme-1681/06-canvases-mobile-dark.png) |

| Canvas editor | Model catalog |
| --- | --- |
| ![Canvas editor](docs/studio/media/readme-1681/07-canvas-editor-mobile-dark.png) | ![Model catalog](docs/studio/media/readme-1681/08-models-mobile-dark.png) |

| Task history | Assets and originals |
| --- | --- |
| ![Task history](docs/studio/media/readme-1681/09-tasks-mobile-dark.png) | ![Assets and originals](docs/studio/media/readme-1681/10-assets-mobile-dark.png) |

| Examples | Media connection |
| --- | --- |
| ![Examples](docs/studio/media/readme-1681/11-examples-mobile-dark.png) | ![Media connection](docs/studio/media/readme-1681/12-media-settings-mobile-dark.png) |

| Writing AI settings | Appearance and language |
| --- | --- |
| ![Writing AI settings](docs/studio/media/readme-1681/13-writing-settings-mobile-dark.png) | ![Appearance and language](docs/studio/media/readme-1681/14-appearance-mobile-dark.png) |

| Data and backups | Local storage |
| --- | --- |
| ![Data and backups](docs/studio/media/readme-1681/15-data-backups-mobile-dark.png) | ![Local storage](docs/studio/media/readme-1681/16-storage-mobile-dark.png) |

| Known-task access | Safe cleanup |
| --- | --- |
| ![Known-task access](docs/studio/media/readme-1681/17-task-access-mobile-dark.png) | ![Safe cleanup](docs/studio/media/readme-1681/18-maintenance-mobile-dark.png) |

</details>

<details>
<summary>Editing, generation, model details and settings</summary>

| Content studio: chat and draft | Media generation form, before submission |
| --- | --- |
| ![Content studio: chat and draft](docs/studio/media/readme-1681/20-content-studio.png) | ![Media generation form, before submission](docs/studio/media/readme-1681/21-generation-form.png) |

| Model inputs, presets and usage | Model comparison |
| --- | --- |
| ![Model inputs, presets and usage](docs/studio/media/readme-1681/22-model-usage.png) | ![Model comparison](docs/studio/media/readme-1681/23-model-comparison.png) |

| Quick settings | Writing AI proposal review, same-release synthetic response |
| --- | --- |
| ![Quick settings](docs/studio/media/readme-1681/24-quick-settings.png) | ![Writing AI proposal review, same-release synthetic response](docs/studio/media/readme-1681/27-ai-review.png) |

</details>

<details>
<summary>English and Russian mobile views</summary>

| English | Русский |
| --- | --- |
| ![English](docs/studio/media/readme-1681/25-english-mobile.png) | ![Русский](docs/studio/media/readme-1681/26-russian-mobile.png) |

</details>

### GIF and recording

![Video, audio and 3D interaction demos](docs/studio/media/readme-1681/28-media-showcase.png)


![Actual workflow samples](docs/studio/media/readme-1681/29-real-workflows.png)

![Content table and thumbnails](docs/studio/media/readme-1681/30-content-table.png)

![Mobile filter summary](docs/studio/media/readme-1681/31-mobile-filter-summary.png)

<details>
<summary>Connections, transfers, filters and examples</summary>

![Connection conflict and draft](docs/studio/media/readme-1681/32-connection-conflict-retains-draft.png)

![Manual transfer history](docs/studio/media/readme-1681/33-manual-transfer-history-retained.png)

![Long mobile filter](docs/studio/media/readme-1681/34-compact-mobile-filter-summary.png)

![5000 synthetic task records](docs/studio/media/readme-1681/35-native-large-task-history.png)

![Historical input and reuse](docs/studio/media/readme-1681/36-historical-inputs-and-reuse.png)

</details>

<details>
<summary>Read-only access, preparation and matching</summary>

![Local read-only access](docs/studio/media/readme-1681/37-readonly-identity-retained.png)

![Stable image layout](docs/studio/media/readme-1681/38-stable-historical-gallery.png)

![Sample preparation and stop](docs/studio/media/readme-1681/39-preparing-example-with-stop.png)

![Mobile sample controls](docs/studio/media/readme-1681/40-mobile-case-touch-controls.png)

![Current model matching and differences](docs/studio/media/readme-1681/41-current-case-matching.png)

</details>

<details>
<summary>Cancellation, localized cases and input matching</summary>

![Identity-scoped exit](docs/studio/media/readme-1681/42-identity-exit-scoped-key.png)

![Continue after cancellation](docs/studio/media/readme-1681/43-connection-abort-unlocked.png)

![English case and fields](docs/studio/media/readme-1681/44-localized-case-en-US.png)

![Russian case and fields](docs/studio/media/readme-1681/45-localized-case-ru-RU.png)

![Schema-compatible fallback](docs/studio/media/readme-1681/46-case-input-candidate-fallback.png)

![Editable unmatched case](docs/studio/media/readme-1681/47-case-input-requirements-explained.png)

</details>

<details>
<summary>Exit feedback, catalog isolation and retry</summary>

![Saved-Key removal retry](docs/studio/media/readme-1681/48-key-removal-failure-retry.png)

![Editing selection retained](docs/studio/media/readme-1681/49-connection-selection-retained.png)

![Unavailable model isolated](docs/studio/media/readme-1681/50-unavailable-model-isolated.png)

![Legal preset fallback](docs/studio/media/readme-1681/51-legal-preset-fallback.png)

![Form validation retry](docs/studio/media/readme-1681/52-case-form-validation-retry.png)

![Case card retry](docs/studio/media/readme-1681/53-case-card-validation-retry.png)

</details>

![Current workspace screenshot tour](docs/studio/media/readme-1681/current-workspace-tour.gif)

[Recorded 168.1 workflow MP4](docs/studio/media/studio-1681/delivery-demo.mp4) · [Recording GIF](docs/studio/media/studio-1681/delivery-demo.gif) · [Screenshot provenance and hashes](docs/studio/research/studio-implementation/readme-gallery-1681.json). The embedded tour is composed of screenshots; the recording uses synthetic API replies and does not establish real LLM/GPU acceptance.

## Fixes and acceptance limits

Items 01–05 are complete: failed saved-Key removal is explicit and retryable for the original identity, retaining other connections and work; unavailable models are isolated without blocking settings or complete models; A completing its connection retains the newer editing choice of B; examples check each authorized full preset and skip invalid combinations; case cards and forms retry validation in place with existing input retained.

Physical phones (06) and a real writing provider (07) remain unavailable. Responsive viewports and synthetic APIs do not replace actual device or provider acceptance. The original API and storage contracts are retained. See [document 60](docs/studio/60-连接退出反馈与目录容错优化.md).

## Native development and static deployment

### Clone the canvas branch

Use native Git, Node.js and npm. The 168.1 delivery was tested with Node.js **22.14.0** and npm **10.9.2**; `web/package-lock.json` is authoritative. Clone the canvas branch:

```powershell
git clone --single-branch --branch feat/independent-canvas https://github.com/copypasteltd/comfyUI-aggregator-proxy.git
Set-Location comfyUI-aggregator-proxy
```

If you are already in this project's `infinite-canvas/` checkout, start below. `web/` contains this product. Retained upstream Agent, proxy, plugin and optional documentation-site directories are not startup dependencies of the independent canvas.

### Run and build locally

```powershell
Set-Location web
npm ci
$env:VITE_BASE='/studio/'
$env:VITE_STUDIO_MODE='managed'
$env:VITE_AGGREGATOR_ORIGIN='https://gen.sub2share.xyz'
npm run dev
```

Open `http://localhost:3000/studio/`. Stop the development server, then check and build from the same `web/` directory and terminal with those environment variables retained. Set all three again when using a new terminal:

```powershell
npm test
npm run messages:check
npm run typecheck
npm run build
```

For a local build preview, run `npm run start -- --port 39445` and open `http://localhost:39445/studio/`. This previews the build; the existing production static service remains separate.

| Build setting | Meaning |
| --- | --- |
| `VITE_BASE=/studio/` | Asset and application-route prefix; the deployment mount must match |
| `VITE_STUDIO_MODE=managed` | Independent media workspace, without the upstream Agent or proxy |
| `VITE_AGGREGATOR_ORIGIN=https://gen.sub2share.xyz` | Default media origin for new connections; unset or blank uses the same default, without migrating saved connections |

These are public build values, not a place for real Keys. Publish only `web/dist/` into the static root's `studio/` directory. Serve `/studio/index.html`, `/studio/maintenance.html` and the built resources. Application deep links fall back to `/studio/index.html`; `/studio/assets` is the Assets page, whereas `/studio/assets/*.js` contains actual build files. Missing scripts must not return HTML. See the [Nginx sample](docs/studio/deployment/nginx.conf) and [deployment manual 21](docs/studio/21-独立画布部署与使用.md). The static server does not provide `/v1` or `/admin`.

The existing service uses high HTTP port 39445; the operator manages its domain and reverse proxy. Static updates leave the original API, Workers and Admin intact, retain browser originals and pending jobs, and never clear or downgrade browser databases as recovery. Local Docker, WSL and VMs are prohibited.

### Native browser checks

Install native browsers matching the project's `playwright-core`, then run from `web/`:

```powershell
node node_modules/playwright-core/cli.js install chromium firefox
npm run smoke -- --browser=chromium --output=.local/acceptance-chromium
npm run smoke -- --browser=firefox --output=.local/acceptance-firefox
```

These use owned browser sessions and synthetic APIs, closing their pages, browsers and temporary services afterward and leaving user tabs untouched. They do not establish actual GPU, writing-provider or physical-phone acceptance. The [168.1 receipt](docs/studio/research/studio-implementation/independent-delivery-1681.json) records completed checks; [document 60](docs/studio/60-连接退出反馈与目录容错优化.md) defines their scope.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| The clone shows the original API README | Use `feat/independent-canvas`; the default `main` retains the original API |
| Connection failure, 401 or unavailable model | Check the media origin, business-Key permissions and per-model reason. The canvas port, Admin URL and ComfyUI URL are separate services |
| Writing AI cannot connect | Check its configured compatible URL, model, separate Key and browser cross-origin support; manual editing remains available |
| Submission outcome is unknown | Reconcile through the original connection, querying known job IDs. Do not blindly change the Key, model or idempotency key and resubmit |
| Exit reports that a saved Key remains | The session is disconnected but local deletion failed. Retry removal for the original identity, retaining other connections and work |
| Work is missing after a domain change | Browser storage is origin-specific. Export from the old address and import at the new one; retain the old database |
| Deep-link refresh returns 404 or a script returns HTML | Check the `/studio/` mount, SPA fallback and real asset routes, distinguishing the Assets page from build files |
| Video, audio or GLB cannot preview | Download and retain the original, checking its format and browser support. Preview failure does not mean the original was deleted |

## Git delivery and release provenance

- **User repository:** `copypasteltd/comfyUI-aggregator-proxy`, with all canvas changes on `feat/independent-canvas`: source, lockfile, tests, bilingual READMEs, documents, screenshots and MP4/GIF demonstrations. No changes are pushed to the `basketikun` upstream.
- **Application and documentation revisions:** the 168.1 application is frozen at [`8c2d5d5`](https://github.com/copypasteltd/comfyUI-aggregator-proxy/commit/8c2d5d5de3fd6bb36b89bb221f2c404f91c089a9). The [delivery receipt](docs/studio/research/studio-implementation/independent-delivery-1681.json) records exact digests and static-file acceptance. Later README and verification-script corrections are separate commits, not an application rebuild.
- **Public and private files:** `.local/`, dependencies, build caches, real Keys, customer media and raw private logs are excluded. Public screenshots and redacted evidence are tracked. Historical research keeps fixed provenance links; private runtime files are not copied into the repository.
- **Future updates:** product changes also update both READMEs, `CHANGELOG.studio.md` and affected screenshots/demos. Documentation-only corrections reuse explicitly versioned evidence. [Audit 62](docs/studio/62-README与Git交付完整性复核.md) defines this review. From the repository root, run `python docs/studio/tools/check_studio_readme.py --verify-remote` to check documents, Git coverage and media digests.

## Documentation, directories and licenses

| Location/document | Purpose |
| --- | --- |
| `web/` | Current Web source and static build |
| `docs/studio/` | Project documents, screenshots, demos and public receipts |
| [Git and README audit62](docs/studio/62-README与Git交付完整性复核.md) | Branch, file completeness, bilingual docs and media digests |
| [Manual and complete gallery 61](docs/studio/61-当前系统使用手册与完整截图.md) | Current design, all screenshots, behavior and known issues |
| [Shared-workspace delivery 48](docs/studio/48-全站工作区一体化修复.md) | Exact 162.2 implementation, build and public acceptance |
| [Iteration constraints](docs/studio/20261201迭代文档.md) / [implementation 46](docs/studio/46-20261201迭代实现与交付.md) | Scope, editorial flows and implementation background |
| [API/deployment 21](docs/studio/21-独立画布部署与使用.md) / [progress 10](docs/studio/10-开发进度与交付记录.md) | Existing endpoints and release history |
| [Release notes](CHANGELOG.studio.md) | Independent canvas changes |

Credit [infinite-canvas](https://github.com/basketikun/infinite-canvas), [dsh-media-desk](https://github.com/woniuniuniu/dsh-media-desk) and the host theme, retaining their authors and MIT notices. Frozen sources are documented in documents 45 and 47. The authorized branch is `feat/independent-canvas`; documentation and screenshots sync there, without changing upstream, main or API branches.
