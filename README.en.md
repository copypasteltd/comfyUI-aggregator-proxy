# Creator Desk · Infinite Canvas

[中文](README.md) · [Open workspace](http://43.165.167.179:39445/studio/desk) · [Complete manual and screenshot index](docs/studio/57-当前系统使用手册与完整截图.md)

An independent Web adaptation of **infinite-canvas**, using the **dsh-media-desk** inspiration, content, schedule, insights and style interfaces. Canvas, models, tasks, assets, examples and settings share one sidebar and workspace. Chinese, English, Russian and light/dark themes are available.

**The deployed application is 166.1.** Items 01–06 are implemented and verified. Physical phones (07) and an actual configured writing provider (08) remain resource-dependent. 375 unit checks, translations, types and build pass, with 1080 layout checks and 119 verified public files. See the [implementation record](docs/studio/56-本机只读身份与案例准备优化.md).

## Preview

| Inspiration | Canvas editor |
| --- | --- |
| ![Inspiration](docs/studio/media/readme-1661/01-inspiration-desktop.png) | ![Canvas](docs/studio/media/readme-1661/07-canvas-editor-desktop.png) |

| Model catalog | Writing AI settings |
| --- | --- |
| ![Models](docs/studio/media/readme-1661/08-models-desktop.png) | ![Writing settings](docs/studio/media/readme-1661/13-writing-settings-desktop.png) |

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

**58 current-release screenshots:** 47 fresh captures and 11 functional screenshots from the same 166.1 build. See the [complete index](docs/studio/57-当前系统使用手册与完整截图.md).

These are actual 166.1 interfaces, with deployed page bytes verified. Models, text and tasks use isolated example data. `.example` origins are documentation fixtures, not service addresses to enter. Your Key's live catalog determines model count and permissions. Mobile images use a 390×844 browser viewport; actual iPhone/Android devices are currently unavailable and are not claimed as accepted.

<details>
<summary>All 18 desktop views</summary>

| Inspiration | Content board |
| --- | --- |
| ![Inspiration](docs/studio/media/readme-1661/01-inspiration-desktop.png) | ![Content board](docs/studio/media/readme-1661/02-content-desktop.png) |

| Schedule | Insights |
| --- | --- |
| ![Schedule](docs/studio/media/readme-1661/03-schedule-desktop.png) | ![Insights](docs/studio/media/readme-1661/04-insights-desktop.png) |

| Styles and rules | Canvas projects |
| --- | --- |
| ![Styles and rules](docs/studio/media/readme-1661/05-styles-desktop.png) | ![Canvas projects](docs/studio/media/readme-1661/06-canvases-desktop.png) |

| Canvas editor | Model catalog |
| --- | --- |
| ![Canvas editor](docs/studio/media/readme-1661/07-canvas-editor-desktop.png) | ![Model catalog](docs/studio/media/readme-1661/08-models-desktop.png) |

| Task history | Assets and originals |
| --- | --- |
| ![Task history](docs/studio/media/readme-1661/09-tasks-desktop.png) | ![Assets and originals](docs/studio/media/readme-1661/10-assets-desktop.png) |

| Examples | Media connection |
| --- | --- |
| ![Examples](docs/studio/media/readme-1661/11-examples-desktop.png) | ![Media connection](docs/studio/media/readme-1661/12-media-settings-desktop.png) |

| Writing AI settings | Appearance and language |
| --- | --- |
| ![Writing AI settings](docs/studio/media/readme-1661/13-writing-settings-desktop.png) | ![Appearance and language](docs/studio/media/readme-1661/14-appearance-desktop.png) |

| Data and backups | Local storage |
| --- | --- |
| ![Data and backups](docs/studio/media/readme-1661/15-data-backups-desktop.png) | ![Local storage](docs/studio/media/readme-1661/16-storage-desktop.png) |

| Known-task access | Safe cleanup |
| --- | --- |
| ![Known-task access](docs/studio/media/readme-1661/17-task-access-desktop.png) | ![Safe cleanup](docs/studio/media/readme-1661/18-maintenance-desktop.png) |

</details>

<details>
<summary>All 18 mobile-width dark views</summary>

| Inspiration | Content board |
| --- | --- |
| ![Inspiration](docs/studio/media/readme-1661/01-inspiration-mobile-dark.png) | ![Content board](docs/studio/media/readme-1661/02-content-mobile-dark.png) |

| Schedule | Insights |
| --- | --- |
| ![Schedule](docs/studio/media/readme-1661/03-schedule-mobile-dark.png) | ![Insights](docs/studio/media/readme-1661/04-insights-mobile-dark.png) |

| Styles and rules | Canvas projects |
| --- | --- |
| ![Styles and rules](docs/studio/media/readme-1661/05-styles-mobile-dark.png) | ![Canvas projects](docs/studio/media/readme-1661/06-canvases-mobile-dark.png) |

| Canvas editor | Model catalog |
| --- | --- |
| ![Canvas editor](docs/studio/media/readme-1661/07-canvas-editor-mobile-dark.png) | ![Model catalog](docs/studio/media/readme-1661/08-models-mobile-dark.png) |

| Task history | Assets and originals |
| --- | --- |
| ![Task history](docs/studio/media/readme-1661/09-tasks-mobile-dark.png) | ![Assets and originals](docs/studio/media/readme-1661/10-assets-mobile-dark.png) |

| Examples | Media connection |
| --- | --- |
| ![Examples](docs/studio/media/readme-1661/11-examples-mobile-dark.png) | ![Media connection](docs/studio/media/readme-1661/12-media-settings-mobile-dark.png) |

| Writing AI settings | Appearance and language |
| --- | --- |
| ![Writing AI settings](docs/studio/media/readme-1661/13-writing-settings-mobile-dark.png) | ![Appearance and language](docs/studio/media/readme-1661/14-appearance-mobile-dark.png) |

| Data and backups | Local storage |
| --- | --- |
| ![Data and backups](docs/studio/media/readme-1661/15-data-backups-mobile-dark.png) | ![Local storage](docs/studio/media/readme-1661/16-storage-mobile-dark.png) |

| Known-task access | Safe cleanup |
| --- | --- |
| ![Known-task access](docs/studio/media/readme-1661/17-task-access-mobile-dark.png) | ![Safe cleanup](docs/studio/media/readme-1661/18-maintenance-mobile-dark.png) |

</details>

<details>
<summary>Editing, generation, model details and settings</summary>

| Content studio: chat and draft | Media generation form, before submission |
| --- | --- |
| ![Content studio: chat and draft](docs/studio/media/readme-1661/20-content-studio.png) | ![Media generation form, before submission](docs/studio/media/readme-1661/21-generation-form.png) |

| Model inputs, presets and usage | Model comparison |
| --- | --- |
| ![Model inputs, presets and usage](docs/studio/media/readme-1661/22-model-usage.png) | ![Model comparison](docs/studio/media/readme-1661/23-model-comparison.png) |

| Quick settings | Writing AI proposal review, same-release synthetic response |
| --- | --- |
| ![Quick settings](docs/studio/media/readme-1661/24-quick-settings.png) | ![Writing AI proposal review, same-release synthetic response](docs/studio/media/readme-1661/27-ai-review.png) |

</details>

<details>
<summary>English and Russian mobile views</summary>

| English | Русский |
| --- | --- |
| ![English](docs/studio/media/readme-1661/25-english-mobile.png) | ![Русский](docs/studio/media/readme-1661/26-russian-mobile.png) |

</details>

### GIF and recording

![Video, audio and 3D interaction demos](docs/studio/media/readme-1661/28-media-showcase.png)


![Actual workflow samples](docs/studio/media/readme-1661/29-real-workflows.png)

![Content table and thumbnails](docs/studio/media/readme-1661/30-content-table.png)

![Mobile filter summary](docs/studio/media/readme-1661/31-mobile-filter-summary.png)

<details>
<summary>166.1 · 连接、传输、筛选与案例 / Connections, transfers, filters and examples</summary>

![连接冲突与草稿 / Connection conflict and draft](docs/studio/media/readme-1661/32-connection-conflict-retains-draft.png)

![手动传输记录 / Manual transfer history](docs/studio/media/readme-1661/33-manual-transfer-history-retained.png)

![手机长筛选 / Long mobile filter](docs/studio/media/readme-1661/34-compact-mobile-filter-summary.png)

![5000条合成任务历史 / 5000 synthetic task records](docs/studio/media/readme-1661/35-native-large-task-history.png)

![历史输入与案例复用 / Historical input and reuse](docs/studio/media/readme-1661/36-historical-inputs-and-reuse.png)

</details>

<details>
<summary>166.1 · 本机只读、案例准备与匹配 / Read-only access, preparation and matching</summary>

![本机只读身份 / Local read-only access](docs/studio/media/readme-1661/37-readonly-identity-retained.png)

![稳定的图片布局 / Stable image layout](docs/studio/media/readme-1661/38-stable-historical-gallery.png)

![案例准备与停止 / Sample preparation and stop](docs/studio/media/readme-1661/39-preparing-example-with-stop.png)

![手机案例触控 / Mobile sample controls](docs/studio/media/readme-1661/40-mobile-case-touch-controls.png)

![当前模型匹配与差异 / Current model matching and differences](docs/studio/media/readme-1661/41-current-case-matching.png)

</details>

![Current workspace screenshot tour](docs/studio/media/readme-1661/current-workspace-tour.gif)

[Recorded 166.1 workflow MP4](docs/studio/media/studio-1661/delivery-demo.mp4) · [Recording GIF](docs/studio/media/studio-1661/delivery-demo.gif) · [Screenshot provenance and hashes](docs/studio/research/studio-implementation/readme-gallery-1661.json). The embedded tour is composed of screenshots; the recording uses synthetic API replies and does not establish real LLM/GPU acceptance.

## Fixes and acceptance limits

Read-only access is checked against its own connection profile, so renaming another profile no longer clears it. Sample preparation shows progress and a stop control; leaving prevents later file responses from creating a project or redirecting, including route transitions before the old component unmounts. Historical parameters are checked against the current schema. Unsupported, out-of-range or incorrectly typed values are not inherited; differences are listed and original values remain copyable. Output-only audio descriptions no longer cause false request-specification warnings. Historical images reserve their layout space. Mobile and touch actions retain their visual style with transparent targets of at least 44px. Samples show current matching models, specifications, differences and explanations when disconnected or unmatched.

Physical phones (07) and an actual configured writing provider (08) remain unavailable. Responsive layouts, synthetic APIs and historical GPU samples do not replace them. Already committed projects and originals remain saved; stopping preparation never blindly deletes across stores. See [document 56](docs/studio/56-本机只读身份与案例准备优化.md).

## Native development and static deployment

From this checkout, using native Node/npm:

```powershell
Set-Location web
npm ci
$env:VITE_BASE='/studio/'
$env:VITE_STUDIO_MODE='managed'
$env:VITE_AGGREGATOR_ORIGIN='https://gen.sub2share.xyz'
npm run dev
```

Open `http://localhost:3000/studio/`. Production checks:

```powershell
npm test
npm run messages:check
npm run typecheck
npm run build
```

Deploy only `web/dist/` and never put Keys in a build. The hosted design uses the static frontend and external media API; retained upstream directories do not mean those services are deployed. Local Docker, WSL and VMs are prohibited. The operator configures the domain/reverse proxy for the existing high HTTP port. Static publication leaves the original API, Workers and Admin intact.

With matching native browsers installed, run `npm run smoke -- --browser=chromium` or `--browser=firefox`. Exact tests, publication, recovery and boundaries are in [release 48](docs/studio/48-全站工作区一体化修复.md) and [deployment 21](docs/studio/21-独立画布部署与使用.md).

## Documentation, directories and licenses

| Location/document | Purpose |
| --- | --- |
| `web/` | Current Web source and static build |
| `docs/studio/` | Project documents, screenshots, demos and public receipts |
| [Manual and complete gallery 57](docs/studio/57-当前系统使用手册与完整截图.md) | Current design, all screenshots, behavior and known issues |
| [Shared-workspace delivery 48](docs/studio/48-全站工作区一体化修复.md) | Exact162.2 implementation, build and public acceptance |
| [Iteration constraints](docs/studio/20261201迭代文档.md) / [implementation 46](docs/studio/46-20261201迭代实现与交付.md) | Scope, editorial flows and implementation background |
| [API/deployment 21](docs/studio/21-独立画布部署与使用.md) / [progress 10](docs/studio/10-开发进度与交付记录.md) | Existing endpoints and release history |
| [Release notes](CHANGELOG.studio.md) | Independent canvas changes |

Credit [infinite-canvas](https://github.com/basketikun/infinite-canvas), [dsh-media-desk](https://github.com/woniuniuniu/dsh-media-desk) and the host theme, retaining their authors and MIT notices. Frozen sources are documented in documents 45 and 47. The authorized branch is `feat/independent-canvas`; documentation and screenshots sync there, without changing upstream, main or API branches.
