# Infinite Canvas Documentation Index

当前163.1：[优化与交付50](studio/50-工作区交互与资源优化.md) · [完整使用手册与截图51](studio/51-当前系统使用手册与完整截图.md)。上一轮01–13已实现，14真机设备暂缺。

当前全站结构/样式约束及162.2交付：[文档48](studio/48-全站工作区一体化修复.md)。所有模块复用首屏侧栏，不再保留媒体页独立青柠布局。

## Independent ComfyUI canvas

- [161.1 upstream visual alignment](studio/47-原仓库布局样式对齐.md): direct reuse of the five reference views, unchanged CSS, official host tokens and bounded visual/function evidence.
- [160.1 iteration implementation and delivery](studio/46-20261201迭代实现与交付.md): numbered implementation, editing/generation drafts, full AI review, canvas snapshots/versions, metrics basis, background ZIP, measured performance and native evidence.

- [20261201 iteration plan and development constraints](studio/20261201迭代文档.md): 22 optimization packages, 3 validation tracks, existing baseline, acceptance, dependencies, batches and API boundaries. Original planning remains the constraint register; the user has authorized implementation, tracked in document46.

- [159.1 creator desk](studio/45-自媒体灵感中心融合需求与实现.md): customizable inspiration, editorial workflows, user-configured writing AI, three languages, Lime themes and bounded Web evidence.

- [Follow-up158.1 optimization review](studio/44-158版复查与系统优化建议.md): two reproduced state-consistency defects, optimization candidates and validation boundaries. Historical assessment;159.1 implementation and current evidence are in document45.

- [158.1 current engineering delivery](studio/43-交付复核与剩余升级闭环.md): model comparison, upload recovery, catalog acknowledgement and mobile cross-browser evidence. Business API defaults to `https://gen.sub2share.xyz`.

- [Current independent documentation](studio/README.md): static canvas39445 directly calls the existing API, defaulting to https://gen.sub2share.xyz. API repositories and running services are read-only; no forwarding changes.
- [Current core scope and specific limits](studio/37-交付范围纠正与核心适配现状.md) · [Deployment and usage](studio/21-独立画布部署与使用.md) · [Boundaries](studio/20-独立画布与既有API融合最终边界.md) · [Current progress](studio/10-开发进度与交付记录.md). The historical46-row assessment is not a development backlog or a mandatory all-item release gate.
- [139.2 actual GPU-response recovery and offline originals](studio/24-真实故障恢复与离线素材验收.md): one real image-edit job, seven actual saved-image UI checks, retained failures and MP4/GIF; physical phones and fleet acceptance remain pending.
- [Independent update notes](../CHANGELOG.studio.md). Upstream optional Agent/backend/Docker guides below are not part of the managed deployment; local Docker/WSL/virtual machines are prohibited.

## Overview

- [Quick Start](/docs/overview/quick-start)
- [Features](/docs/overview/features)
- [Deploy on Render](/docs/overview/render)
- [Docker Deployment](/docs/overview/docker)
- [Third-party Prompt Sources](/docs/overview/third-party-prompt-repositories)

## Canvas Guide

- [Canvas Node Guide](/docs/canvas/canvas-node-manual)
- [Canvas Shortcuts](/docs/canvas/canvas-shortcuts)

## Development and Data

- [Local Development](/docs/development/local-development)
- [Canvas Data Structure](/docs/development/canvas-data-structure)
- [How the Local Codex Connection Works](/docs/development/local-codex-canvas)

## Business

- [Open-source License](/docs/business/license)
- [Business Cooperation](/docs/business/business)

## Support and Security

- [Report a Vulnerability](/docs/support/security)
- [Sponsor the Project](/docs/support/sponsor)

## Project Progress

- [Changelog](../CHANGELOG.md)
- [Pending Tests](/docs/progress/pending-test)
- [TODO](/docs/progress/todo)

## Notes

- Managed canvas projects and My Assets primarily live in the current browser origin. Local ZIP/task exports are available; cloud sync/WebDAV is not part of the managed integration. Upstream standalone guides do not authorize adding another media backend. The user separately authorized frontend writing-AI configuration in document45.
- The business Key stays in page memory by default and can optionally be remembered in a trusted browser. Managed business requests go directly to the configured existing Aggregator API using credentials: omit.
