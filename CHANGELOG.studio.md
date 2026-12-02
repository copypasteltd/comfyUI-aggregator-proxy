# 独立画布更新记录 / Independent canvas release notes

## 168.1 · 退出反馈与目录容错 / Exit feedback and catalog recovery

2026-12-03文档补充 / Documentation follow-up: 中英README补齐正确分支克隆、构建变量、业务接口、静态路由、排错和Git追溯；部署手册与当前统计同步，历史回链修正；70张截图及MP4/GIF摘要复核。Both READMEs now cover branch cloning, build settings, API behavior, static routes, troubleshooting and Git provenance; current guides and links are corrected. Reuses the published 168.1 evidence without rebuilding or redeploying. See [audit 62](docs/studio/62-README与Git交付完整性复核.md).


本轮01–05完成：退出后若保存的Key删除失败，明确说明刷新可能自动连接并允许按原身份重试，其他连接及作品保留；异常模型独立显示原因，不阻断设置及完整模型；异步A连接成功不重置后来选择的B；案例逐项检查授权完整规格并跳过不合法组合；案例卡片和表单提供就地校验重试，保留已有输入。 412项单元、1080组布局、119个公网文件通过；文档60/61、70张截图与MP4/GIF同步更新，06/07待资源。

Items 01–05 are complete: failed saved-Key removal is explicit and retryable for the original identity, retaining other connections and work; unavailable models are isolated without blocking settings or complete models; A completing its connection retains the newer editing choice of B; examples check each authorized full preset and skip invalid combinations; case cards and forms retry validation in place with existing input retained.

## 167.1 · 连接取消与案例匹配 / Connection cancellation and case matching

本轮01–05完成：退出连接精确处理当前身份保存的Key；首次目录连接可取消，网络及本机Schema等待停止后表单即可继续；自有音频/高级字段及案例文本完整三语，创建时保留文本快照，切换语言或恢复草稿不覆盖用户改稿；案例按实际输入Schema匹配，非法候选跳过并解释约束；当前授权且输入与规格完整匹配时优先历史模型。 402项单元、1080组布局、119个公网文件通过。06/07待资源；文档58/59、64张截图及MP4/GIF同步更新。

Items 01–05 are complete: disconnect forgets only the exact current identity; stopping an initial catalog connection releases network and local-schema waits; audio and advanced fields and preset text support all three languages, with creation-time text retained through locale changes and draft restore; case matching validates actual input and skips incompatible candidates; a currently authorized historical model takes priority when its input and full specification match.

## 166.1 · 本机只读与案例准备 / Read-only access and sample preparation

本机只读身份按自己的连接记录核对，其他连接的名称更新不会使其退出。案例准备提供加载提示和停止入口；离开页面时停止未完成操作，导航切换期间也不会在文件返回后强制跳回。历史参数通过当前Schema检查，越界、类型错误或不支持的值不会自动继承，未沿用字段明确显示，原始值仍可复制；音频输出说明不再误报为请求规格变化。历史图片预留显示区域，加载前后按钮保持稳定。手机和触摸操作扩展透明点击范围至至少44px，保留视觉尺寸。案例提前展示当前匹配模型、规格与差异，未连接或未匹配时说明原因。 375项单元、1080组布局和119个公网文件通过。07/08待资源。双语说明、文档56/57及58张当前截图更新。

Read-only access is checked against its own connection profile, so renaming another profile no longer clears it. Sample preparation shows progress and a stop control; leaving prevents later file responses from creating a project or redirecting, including route transitions before the old component unmounts. Historical parameters are checked against the current schema. Unsupported, out-of-range or incorrectly typed values are not inherited; differences are listed and original values remain copyable. Output-only audio descriptions no longer cause false request-specification warnings. Historical images reserve their layout space. Mobile and touch actions retain their visual style with transparent targets of at least 44px. Samples show current matching models, specifications, differences and explanations when disconnected or unmatched. 375 unit checks, 1080 layouts and 119 public files pass. Physical phones and an actual writing provider remain pending. See documents56/57 and 58 current screenshots.

## 165.1 · 连接并发与任务交互 / Connection concurrency and task interaction

多标签连接配置按最新记录原子合并，同一连接的名称冲突须核对，保留本页输入与Key；列表同步不会自动切换正在使用的服务。连接列表标明正在使用及未保存草稿，可分别查看或放弃。任务刷新收尾不再遗漏通知，冻结正文的摘要复用解析结果、单条变动增量排序。手动展开的已完成传输记录及交互中的焦点保持，自动成功提示沿用原规则。内容表格标题可用Enter和Space打开；手机长筛选紧凑显示并可展开完整值。4个真实历史案例可查看及复制完整输入、参数，复用现有画布与生成表单；实际模型与规格取自当前目录，3D使用历史原始机器人源图片。复制和打开均不创建生成任务。 367项单元、1080组布局及119个公网文件通过。09/10仍待资源。文档54、手册55及53张当前截图已更新。

Connection saves merge atomically against the latest record. Conflicting names require review while retaining this tab’s inputs and Key; list synchronization never switches its active service. Connection options show active use and unsaved drafts, with individual review/discard controls. Final task notifications are no longer stranded; immutable-body summaries are cached and changed records are ordered incrementally. Manually opened transfer history and interaction focus stay available. Table titles support Enter and Space; long mobile filters expand to the complete original value. Four historical samples expose complete input/parameters and reuse the existing canvas and generation form with the current authorized model and preset. The 3D sample uses its original robot input image. Copying and opening never create a generation job. 367 unit checks, 1080 layouts and 119 public files pass. Physical phones and an actual configured writing provider remain pending. See documents 54/55 and 53 current screenshots.

## 164.1 · 草稿、内容与列表 / Drafts, content and lists

保存按提交修订号完成，旧操作不再覆盖新草稿；服务连接各自保留内存草稿。首页、内容看板和表格共享可见范围缩略图，表格每页12条并记住显示方式、排序及页码；任务页只刷新变动的任务。手机筛选有可移除摘要，模型卡片精简显示但保留完整原文详情。信息提示在明暗两种主题下使用清晰的文字与底色。普通成功通知5秒关闭，全部成功的传输5秒收起；错误、停止和撤销提示继续保留。案例增加项目自有的历史机器人真实图片、视频、音乐与明确标注的3D网格简化预览，打开不会新建任务。 353项单元及1080组布局通过，119个公网文件一致。11/12继续待资源；完整记录52与48张当前截图53已更新。

Saves complete against the submitted draft revision, preserving later edits. Each connection keeps an isolated session draft. Home, board and table share visible thumbnails; tables paginate by 12 and retain mode, sort and page. Task events refresh only changed task IDs. Mobile filters have removable summaries, and compact model cards retain full source descriptions in details. Information notices use readable text and backgrounds in both themes. Success notices dismiss after 5 seconds; successful transfer lists collapse after 5 seconds. Errors, stops and undo controls remain visible. Project-owned historical robot image, video, music and explicitly labeled simplified 3D mesh samples load without creating jobs. 353 unit checks and 1080 layouts pass; all 119 public files match. Physical devices and an actual configured writing provider remain pending. See documents 52/53.

## 163.1 · 工作区交互与资源 / Workspace interaction and resources

已发布01–13项：关闭跳转弹窗、会话配置草稿、列表位置恢复、三语模块标题、手机折叠筛选与键盘分栏、统一通知、最近连接状态、预览释放、路由恢复、只读本机任务、合成媒体展示及旧样式清理。349项检查及原生/公网回归通过；真机设备暂缺。完整记录见文档50，当前45张截图见手册51。

Published review items 01–13: dialog navigation, session settings drafts, list restoration, localized route titles, compact mobile filters and keyboard tabs, coordinated feedback, last-checked connection status, preview release, route recovery, read-only local tasks, synthetic media demos and unused-style cleanup. 349 unit checks and native/public regressions pass; physical devices remain unavailable. See documents 50/51 for exact scope and 45 current screenshots.

## 文档更新 · 当前162.2 / Documentation for current162.2

- [文档] 系统整理中英README、架构与操作、接口/数据边界、已知问题及完整截图索引。
- [截图] 43张当前界面补拍、1张同版AI审核图，覆盖18种页面的桌面/手机深色和主要操作；新增截图导览GIF，复用既有操作录屏。
- [状态] 仅文档与媒体更新，应用保持162.2；未把暂停的优化工作写成已交付，不重新构建或发布应用。
- [入口] [当前手册与完整截图49](docs/studio/49-当前系统使用手册与完整截图.md)。

## 162.2 — 全站工作区一体化

- [修复] 取消灵感页与媒体页的双布局，所有模块共用首屏侧栏、顶栏和 DSH 明暗令牌。
- [调整] 画布工具并入共享顶栏，设置集中媒体、文字、外观和数据备份；表单与弹层统一。
- [修复] 独立安全清理页复用完整侧栏；发行包对所有新版本强制带上完整存储声明。
- 验收与交付见 [文档48](docs/studio/48-全站工作区一体化修复.md)。

## 161.1 · 原仓库布局样式对齐 / Upstream layouts and styles

已发布到原 HTTP 39445 端口，135 个文件及深链/MIME核对通过；本机 Chromium15组流程/120组布局、Firefox14组流程/60组布局、公网 Chromium14组流程/120组布局通过。源码2263ae2；完整回执见文档47。

Published on the existing HTTP port with 135 files and deep links/MIME verified. Local Chromium passes 15 flows/120 layouts, Firefox 14/60, and public Chromium 14/120. Frozen source2263ae2; exact receipts in document47.

[修复] 工作台直接复用 dsh-media-desk 五视图、完整 CSS 及官方宿主明暗令牌，恢复散落／信息流、悬浮工具栏、左侧对话和右侧 Bento；保留三语、本机草稿、明确审核、原件备份及原媒体任务保护。来源和本轮实际验收／发布状态见[文档47](docs/studio/47-原仓库布局样式对齐.md)。

Directly reuse the pinned dsh-media-desk views, full CSS and official host theme tokens. Restore the scatter/feed wall, floating controls and left-chat/right-bento studio while retaining three languages, local drafts, explicit review, originals, backups and immutable media tasks. Source and actual acceptance/publication status: [document47](docs/studio/47-原仓库布局样式对齐.md).

## 160.1 · 可恢复创作与资源优化 / Recoverable creation and resource improvements

已发布到原HTTP高位端口，143个公网文件及深链/MIME核对通过；Chromium本地/公网各19组流程、288组布局，Firefox19组流程、16组布局通过。源码提交`21a617b`；兼容恢复160.0已准备、未使用。

Published on the existing high HTTP port: all 143 public files, deep links and MIME types verified. Local/public Chromium each pass 19 workflows and 288 layouts; Firefox passes 19 workflows and 16 layouts. Frozen source `21a617b`; compatible recovery160.0 prepared but not used.

按20261201规划完成22项工作包：未失焦/跨页文字草稿、生成表单恢复、文字AI分动作合同与完整审核、画布快照更新/单素材版本、原件引用管理、备份及CSV预览、日增量/累计/未知指标口径、后台ZIP与进度、共享派生预览、紧凑撤销、定向任务通知、列表分页、汇总托盘、焦点恢复、三语与首页引导、按需加载和原生验证入口。修复CSV替换数量与翻译组件选项同名导致数字消失。保留原媒体API、不可变请求、原件及日志v5；没有新增后端或物理回收。343项单元、原生浏览器/性能、公网静态文件、截图与MP4/GIF的准确结果及限制见[文档46](docs/studio/46-20261201迭代实现与交付.md)。真实文字供应商、实际手机及原API容量仍单独验收。

Implement the 22 numbered iteration packages: recoverable field/generation drafts, action-specific writing contracts and complete review, explicit canvas snapshot updates and asset versions, captured-original references, verified backup/CSV previews, explicit metric basis, Worker ZIP/progress, shared previews, compact undo, targeted task notifications, paginated lists, transfer summary, focus return, three languages/onboarding, lazy loading and portable native checks. Fix missing CSV replacement counts caused by a translation-option name collision. Preserve existing API behavior, immutable requests, originals and journal v5, without a new backend or physical cleanup. See [document46](docs/studio/46-20261201迭代实现与交付.md) for actual 343-unit/browser/performance/public-static evidence, screenshots, MP4/GIF and limits. Real writing providers, physical devices and original API fleet capacity remain separate acceptance.

## 20261201 · 迭代规划（仅文档） / Iteration plan (documentation only)

整理159.1已交付基线、22个优化工作包和3个独立验证专项，明确优先级、依据、依赖、验收、批次及16条开发约束；条件扩展与原API协同单列。规划不触发产品开发/构建/部署，产品仍159.1。见[20261201迭代文档](docs/studio/20261201迭代文档.md)。

Consolidate the 159.1 baseline, 22 optimization packages and 3 validation tracks, with priorities, evidence, dependencies, acceptance, batches and development constraints. Keep conditional extensions and original API coordination separate. Documentation only; no new product build or deployment. See the [iteration plan](docs/studio/20261201迭代文档.md).

## 159.1 · 灵感与自媒体工作台 / Inspiration and creator desk

[新增] 基于dsh-media-desk的编辑工作流与MIT来源，提供可自定义灵感首页、内容看板、脚本/封面/配图/分镜、排期、手工/CSV复盘、15个风格与规则；文字AI由用户在前端独立配置，默认内存Key，支持明确记住和移除，结果审核后应用。[调整] 现有画布/模型/任务/素材/案例与新工作台统一中英俄和青柠明暗、移动Web布局。[修复] 目录刷新旧响应覆盖新目录、多标签收藏丢更新，以及灵感卡片按钮被平移手势接管。原媒体API、Worker、Admin及日志v5不变；媒体适配复用原冻结请求与幂等键。验证、数据边界和发布状态见[文档45](docs/studio/45-自媒体灵感中心融合需求与实现.md)。

Add a customizable inspiration homepage, complete editorial workflow, schedule, manual/CSV insights, 15 localized styles and writing rules, adapting the MIT-licensed dsh-media-desk experience. Users configure a separate writing API URL/model/Key in the frontend; memory-only by default, explicit remember/remove, and reviewed results. Unify the managed interface in Chinese/English/Russian and both Lime themes across mobile Web. Fix stale catalog responses, cross-tab preference loss and captured card controls. Preserve existing API/Worker/Admin and v5 originals/immutable requests. See [document45](docs/studio/45-自媒体灵感中心融合需求与实现.md).

## 158.1后续复查 / Follow-up review (documentation only)

原生隔离复现目录刷新乱序覆盖及多标签收藏丢更新；记录12项分级评估，只有两项已复现问题进入TODO。产品仍158.1，无产品代码/API/部署修改，无新GPU任务。详见[文档44](docs/studio/44-158版复查与系统优化建议.md)。

Native isolated probes reproduce stale catalog refresh ordering and cross-tab favorite overwrites. Document12 assessed directions, with only the two confirmed defects in TODO. Keep application158.1 and its original evidence unchanged; no new GPU generation or API/deployment change. See [review44](docs/studio/44-158版复查与系统优化建议.md).

## 158.1 · 模型对照、上传恢复与交付复核 / Comparison, upload recovery and delivery review

[新增] 模型用途/输入/完整规格组合筛选和多模型对照；任务按状态、模型或画布分组，全部批次概览分页。[修复] 目录更新保留草稿完整规格并要求明确核对新发布；首次发送旧待提交请求再次检查发布校验声明。[调整] 参考上传区分本机校验、在途等待、服务确认和本机保存，支持停止并复用原记录/幂等键恢复；诊断保留状态码/请求编号，不导出原始错误正文。补齐手机抽屉尺寸切换和传输停止入口，保持青柠明暗和日志v5。详见[文档43](docs/studio/43-交付复核与剩余升级闭环.md)。

Add combined model filters, explicit capability comparisons, grouped tasks and paginated batch overviews. Preserve the full draft preset across catalog changes and require explicit release acknowledgement. Guard the first send of saved requests; retain original upload records and idempotency keys on cancellation. Expose honest transfer stages and secret-free failure diagnostics, with responsive mobile drawers. Journal v5, original media and existing API behavior remain intact. Evidence and deployment status: [document43](docs/studio/43-交付复核与剩余升级闭环.md).

## 157.1 · 系统升级与移动 Web / System and mobile Web upgrade

修复音频任务摘要与服务端错误展示；完善任务筛选/参数复用、模型收藏、素材预览/命名/比较/原件ZIP、项目置顶/归档、13类输入案例、取件进度及连接诊断。补齐手机和平板导航、全宽表单、明暗主题、安全区及触摸画布编辑，修正节点弹层事件被画布接管的问题。保留日志v5和现有原件；原API及Worker不改。验证、截图和录像见[文档42](docs/studio/42-系统升级与移动端适配.md)。

Add mobile/tablet Web navigation, touch canvas editing, responsive forms and both Lime themes. Fix prompt-less audio/error display; add task filters/explicit parameter reuse, model favorites, local media organization/comparison/original ZIP, project archives, 13 input examples, transfer stages and connection diagnostics. Preserve journal v5 and originals; leave the original API/Worker unchanged. See [document42](docs/studio/42-系统升级与移动端适配.md) for bounded validation and recordings.

## 历史评估 · 2026-12-01 / Upgrade assessment (not implemented)

只读核对156.1线上页面、45模型/八案例及上游1.0；复现任务页音频摘要和错误详情展示问题，整理18个升级评估主题。仅更新评估文档，不改产品、部署或原API。详见[文档41](docs/studio/41-画布系统升级评估.md)。

Reviewed the live 156.1 canvas, 45 models/eight examples and upstream 1.0. Reproduced task-page summary/error display issues and documented 18 upgrade candidates. Assessment only; no application, deployment or API changes. See [document 41](docs/studio/41-画布系统升级评估.md).

## 156.1 · HTTPS 默认接口 / HTTPS default endpoint

默认 API 调整为 `https://gen.sub2share.xyz`，构建未配置地址时同样使用该 HTTPS 默认值。已保存的连接和任务身份保留；不修改原 API 转发、Worker、反代或 CORS。验证结果见[文档40](docs/studio/40-默认HTTPS接口地址.md)。

Default the business API to `https://gen.sub2share.xyz`, including builds without an explicit origin. Preserve saved connections and task identities; leave the API forwarding service and proxy configuration unchanged. See [document 40](docs/studio/40-默认HTTPS接口地址.md) for validation.

## 证据155 · 设备恢复与五类真实生成 / Device recovery and five real-generation modes

3080 经授权完成一次普通重启，现有 Worker 通过原检查点和系统开机计数下降安全关闭旧未知执行；不是旧任务生成成功。原 Admin 已重新验证并恢复 3080 的39个、5070的3个既有已批准绑定，未发布未批准草稿。文生图、命名素材参考编辑、Workflow音乐、首帧视频、双参考视频五项真实调用均成功；页面实际回填、日志v5原件长度/MIME/SHA、原任务取件及刷新复查通过。修正验收脚本对loading按钮名称的误判，Chromium和Firefox各12次完整原件检查通过。截图、完整所选页MP4/GIF及原始媒体见[文档39](docs/studio/39-设备恢复与真实生成补充验收.md)。

Five selected real modes now pass generation, rendered-canvas delivery and committed-original checks after the authorised 3080 recovery and existing Admin verification. Earlier expired/failed jobs remain unchanged. Browser artifact recovery reuses original job IDs and makes no new generation request. Chromium and Firefox each pass 12 stronger artifact checks. Static application 154.1, its v5 storage contract and the original API/Worker sources and deployment configuration remain unchanged; this is operational recovery, verification and documentation, not a new application release. These results do not establish execution of all 45 models or fleet capacity.

## 154.1 · 适配现有API的新版输入 / Published named-input adaptation

修复34个usage1.1模型被旧画布拒绝的问题；45模型/50规格映射通过。按实际槽位支持图片、视频、音频和GLB，显式文本、父任务核对、模型说明与案例匹配同步更新。279单元、类型、生产构建及Chromium明暗12次命名表单/八类旧案例回归通过；页面、MP4、GIF和失败回执见[文档38](docs/studio/38-现有API新版输入适配与整轮验收.md)。只发布独立静态154.1及兼容恢复包，不改API、Worker、调度或服务配置。真实生图原任务排队后到期，未取得本轮新GPU产物；未把合成验证写成真实生成成功。

Release 154.1 adapts the existing API's usage 1.1 named media/text and compatible-parent contract, preserving legacy inputs. All 45 models/50 presets, 279 units, type checking, build, named-input UI and legacy examples pass their stated checks. Screens, MP4/GIF and failed receipts remain linked in document 38. Only independent static files are published; original API/Workers/scheduling remain unchanged. The original real image job expired after queuing without output, so fresh GPU generation is not accepted.

## 文档修正 · 收敛为既有画布的 API 适配

纠正历史46项矩阵被当作46项未开发功能的问题。以[核心清单与具体限制](docs/studio/37-交付范围纠正与核心适配现状.md)为当前依据：复用已有画布，区分已实现适配、真实问题、可选加固和原API依赖。两份AGENTS取消全项自动开发/每轮全表要求；双语README、待办/待测试、进度/边界/使用和文档索引重整，旧清单与失败归档保留。

应用源码、存储和静态153.1不变；没有新增构建、部署、GPU任务或API改动。公开画布/案例与API健康HTTP检查通过，模型列表无Key返回401。本次没有有效业务Key环境配置，不声明当前全模型已重新验证。近期双参考视频准备失败、WebKit诊断失败及Safari未验继续披露。核对范围见[本次记录](docs/studio/research/studio-implementation/scope-repair-review.json)。

Scope correction: adapt the existing open-source canvas rather than treating 46 historical assessment rows as unfinished features. Core implementation, concrete issues, optional hardening and original-API dependencies now have separate status. Bilingual README, TODO/pending tests, development constraints and current docs are synchronized; earlier evidence remains archived. Application 153.1 and API application sources are unchanged. Concurrent API documentation/evidence updates are preserved separately in the review. Public HTTP was checked; no build, deployment, new Key or GPU job was performed, and no all-model execution claim is made.

下方为各次交付的原时点记录。“完整Web签收HOLD/全部46项”保留其历史含义，不再用作当前核心开发量或自动启动新工程的依据。

<!-- independent151:start -->
## 153.1 I-173～I-180 · Web静态153.1

[明暗主题与案例](docs/studio/36-明暗主题与预设创作案例.md)：继续二次开发原开源画布，提供持久化明暗切换、严格CSP启动和八类可编辑案例。218单元、类型与生产构建通过；完整通过的本机/公网页面检查共69组、43截图，Firefox本机通过。所有案例生成检查使用独立合成API，每轮8次明确提交，不属于真实GPU生成；公网Firefox本轮未重新验收。仅发布独立静态153.1及精确复用151.2应用的153.0兼容恢复包。原API及全部服务/配置不改；既有真实视频准备失败和完整Web签收HOLD保留。

| 编号 | 本轮已实现 | 验证与边界 |
| --- | --- | --- |
| I-173 | 持久化明暗主题 | 页首按钮、键盘操作、刷新恢复及未知偏好回到浅色 |
| I-174 | 青柠组件和画布主题统一 | 节点、网格、工具栏、表单、选择器活动选中态、抽屉、弹窗及GLB预览 |
| I-175 | 严格CSP下的主题启动 | 同源外置启动文件；实际页面检查主题和文本对比度 |
| I-176 | 八类可编辑案例入口 | 画布列表和主导航均可进入；包含两张明确标注的示例输入 |
| I-177 | 按当前发布与权限匹配 | 匹配任务类型、参考数量及合法完整规格；缺失时明确提示 |
| I-178 | 保存案例并继续创作 | 用户确认前不上传/提交；重开只采用标记的原输入，排除生成图 |
| I-179 | 冻结构建与独立静态发布 | 218单元、类型和生产构建；当前静态和保留资源逐项核对 |
| I-180 | 双语说明和完整演示 | 截图、完整MP4/GIF、失败证据、资源关闭及全部46项同步 |
<!-- independent151:end -->

<!-- independent150:start -->
## canvas-20261031.150.1 · 画布参考创作 / pending-test

- [新增] 画布选图自动填参考槽位，统一选择与实际缩略图，结果连接实际使用的来源。
- [修复] 当前Key合法规格选择、无规格模型禁用和目录晚到初始化；刷新不覆盖已初始化草稿。
- [调整] 整份Schema和全部原件先预检，再上传；明确重试复用原上传身份，角色和数组顺序保持发布契约。
- [验证] 207单元/类型/构建、11双源及Chromium本机/公网与Firefox本机69组，15截图与完整所选页MP4/GIF；Firefox公网未完成。合成接口结果不替代GPU。
- [交付] 150.1静态与兼容150.0，全部资源/路由核对；原API/配置及全部服务PID不变。一次真实视频返回 `preparation_transport_failure`，未生成结果，测试Key已禁用；完整Web验收HOLD。

Canvas150.1 binds selected originals to published reference slots, shows previews, chooses an allowed complete preset, initializes a draft once after catalog restoration, validates all inputs before the first upload, and links actual sources. 69 groups passed on local/public Chromium and local Firefox; public Firefox remains unaccepted after two incomplete runs. The one real video request was accepted but failed during original-service preparation; GPU output is not accepted. Only independent static files were promoted; compatible recovery is prepared, original API/services unchanged. Full Web acceptance remains HOLD.
<!-- independent150:end -->


<!-- independent149:start -->
## canvas-20261031.149.1 · Web原件下载与播放失败处理 / pending-test

- [修复] 普通WebM及批次JPEG/WebP下载使用本机原件MIME/字节；缺少存储原件明确拒绝，不回退残留URL。
- [新增] 原生video/audio失败提示和原件下载，真实替换后按新来源判断；图层操作栏同步当前节点，下载不打开编辑面板。
- [验证] 三引擎本机/公网36+36组、78次下载、18截图；203单元/类型/构建、18协议、11双源、12守卫及ZIP/清理回归。
- [交付] 独立静态149.1与兼容149.0，全部新旧资源/路由核对；双语、文档34、两MP4两GIF和失败留证更新。原API/全部服务/配置不变。
- [待验] Windows WebKit解码/Cookie、实际Safari、完整播放/声音/后台、键盘触控、配额/故障及全部46项；完整Web签收HOLD。

Web149.1 preserves original media formats, refuses missing keyed bytes, and handles native playback errors without failing a completed task. Real replacement and layer action selection are verified. Three engines passed 72 local/public groups with 78 actual downloads. Compatible recovery is prepared; only independent static files changed. Windows WebKit decoding/Cookie isolation, actual Safari and full Web acceptance remain HOLD.
<!-- independent149:end -->


## 证据148 · 混合媒体跨浏览器/跨源站备份恢复，产品仍146.1 / pending-test

- [验证] Firefox→Chromium→Windows WebKit→Firefox的实际ZIP下载/文件输入、刷新、再次导出共34组通过；九节点/五连线/八原件、重复参考、新键和GLB下载字节一致，任务不重提。
- [待验] Windows WebKit四音视频均code=4，解码未通过；原件经最终Firefox再次载入正常。播放器失败说明、普通WebM另存命名及更多格式继续完善，不宣称Safari支持。
- [文档] 文档33、双语README、全部46项、12通过截图与完整所选页两MP4/两GIF同步，三次测试夹具/定位/水合失败保留并关闭全部自有浏览器。
- [边界] 仅Web、合成小文件、无业务Key或GPU请求；复用146.1冻结203单元回执，不冒充重新构建。原API/静态配置、指针及服务PID不变，无部署或重启。

Evidence148 validates actual mixed-media ZIP hand-offs across three native engines and fresh public/LAN origins,34 checks in four stages. Eight original lengths/MIME/SHA, nine nodes, five edges, references, reload and GLB downloads match; tasks are not replayed. Windows WebKit cannot decode the four audio/video fixtures, while final Firefox reloads them. Playback, general WebM save naming and actual Safari remain pending. Bilingual document33, screenshots and two complete selected page MP4/GIF recordings preserve the limitations and early fixture/script failures. No product/API change or deployment; full Web acceptance stays HOLD.

## 证据147 · Web浏览器验收补充，产品仍146.1 / pending-test

- [验证] Firefox新增38组、Windows WebKit本机功能27组通过；包括真实文件输入/下载、ZIP原件/引用/刷新、双页保护及390px视口。
- [修正] 测试样片IDAT CRC损坏已替换为校验通过的RGB PNG；原生SDK/revision匹配、持久测试profile和无用启动页生命周期整理，产品源码不改。
- [待验] Windows WebKit携带Cookie的问题由不加载产品代码的最小fetch复现；Chromium/Firefox omit与include正对照正常。WebKit目录总回执失败并保留，不宣称实际Safari支持。
- [文档] 文档32、双语README、全部46项、截图及完整所选页两MP4/两GIF同步。原API与静态服务/指针/配置不变，无部署、重启、业务Key或生成请求。

Evidence147 keeps the frozen146.1 application. Firefox adds38 passed groups, Windows WebKit27 local-original/project groups; WebKit Cookie isolation remains unaccepted and reproduces without product code. Matching native browsers, valid PNG fixtures, screenshots and two complete selected page MP4/GIF recordings are documented. No new product release, rebuild, deployment, API/config/service change or GPU work. Full Web acceptance remains HOLD.

## canvas-20261030.146.1 · Web端独立交付 / pending-test

- [调整] 需求、开发约束和全部46项仅按Web应用执行；原生客户端与应用商店不在范围，原API仍只读。
- [修复] 本机清理页只接受最新读取结果，两个页面释放后的旧快照不再覆盖新状态；无新增计时器、重试或限制。
- [新增] 完整存储契约、摘要绑定与兼容恢复146.0，原子切换前拒绝不兼容目标；恢复包精确复用145.1应用并保留新旧资源。
- [交付] 实际公网Web回退/恢复8项、203单元/类型/构建、18原生、12发布守卫、清理/ZIP回归及114当前/688旧资源、15路由通过。截图、完整所选页面MP4/GIF、双语README和文档31同步；旧失败/跨引擎中止保留，完整Web验收HOLD。

Web-only146.1 keeps the latest cleanup snapshot authoritative and binds the complete storage contract to verified static releases. Compatible recovery146.0 reuses145.1 application bytes and retains new/old lazy assets. Eight actual public rollback/restore checks preserve saved projects, originals and frozen tasks; v4-only targets are refused. Current evidence covers Chromium; interrupted Firefox/WebKit checks are not counted.114 current/688 retained files and15 routes passed, with no original API/config/service changes or new GPU jobs. Bilingual docs31, screenshots and complete selected page MP4/GIF recordings accompany this release. Full Web manual/fault acceptance remains HOLD/pending-test.

## canvas-20261030.145.1 · 已独立部署 / pending-test

- [新增] 新上传/ZIP导入普通原件与文档同库保存，独立不可覆盖的新键；旧原件保留并可读取。
- [新增] 独立本机安全清理入口，文档先保存、原生连接占用保护、原件备份与显式逐项/整批清理；实际删除同事务复核全部引用，未知状态保留。
- [调整] 日志升级v5，保留原文档/原件/上传/原任务正文及幂等键/预算；旧v4调用被阻止，不降级或回退仅支持v4的144.1。
- [交付] 203单元/类型/构建、18原生协议、10本机+10公网清理、14本机+14公网ZIP、11双源及14媒体回归；114当前/598旧资源与15路由、双语文档30/README、截图和完整解码MP4/GIF。原API及服务/配置不改；无业务Key/GPU任务，完整签收HOLD。

145.1 adds explicit cleanup for newly controlled local originals in the document database. Native connection liveness protects active editors; every delete rechecks all references and registrations in one transaction. Old raw originals and previews stay retained. Downloads preserve bytes. Journal v5 retains existing data and fences v4 callers; do not roll back an upgraded client to v4-only144.1. 203 units/type/build,18 protocol groups,10 local+10 public cleanup groups,14 local+14 public ZIP groups,11 dual-origin and14 media regression groups passed. Original API/services/config remain unchanged; no business Key/GPU task. Full acceptance remains HOLD.

## canvas-20261030.144.1 · 已独立部署 / pending-test

- [新增] 存储页只读普通原件引用清单、缺件/未知记录提示及JSON下载；不读取原件正文、不写库、不发业务请求，无引用不等于可删除。
- [新增] GLB内嵌动画片段选择、播放/暂停与起点复位，默认暂停；隐藏停止/返回恢复，关闭/离开/上下文丢失释放帧和三维资源。
- [设计] 普通跨库安全回收的受控同库原件/占用、旧版屏障和迁移验收契约，未升级DB或启用普通文件清理。
- [交付] 197单元/类型/构建、11双源、14ZIP、14本机+14公网媒体专项，109当前/510旧资源及14路由；文档29、双语README、截图和完整解码MP4/GIF。原API与服务/配置不改，无实际Key/GPU任务；完整签收HOLD。

144.1 adds a read-only local-original inventory with reference categories, missing-original diagnosis and JSON download. It reads no Blob bodies, writes no database records and makes no business requests. Unconfirmed files remain retained. Embedded GLB clips now have explicit selection, play/pause and reset; hidden pages stop frame updates and disposal releases animation/WebGL resources. Safe ordinary-media cleanup remains a documented future contract.197 units/typecheck/build,11 dual-origin groups,14 ZIP groups,14 native plus14 public media-tool groups and109 current/510 retained files with14 routes passed. Screenshots and the full MP4/GIF decode. Original API/services/config remain unchanged; no actual Key/GPU job was created. Full acceptance remains HOLD.

## canvas-20261030.143.1 · 已独立部署 / pending-test

- [修复] 本机原件删除与保存统一识别历史references，覆盖画布、素材及可恢复回收站；普通提示词不猜作文件。
- [修复] 精确旧引用索引由完整正文补齐，原生事务递增修订；未知索引拒绝覆盖，正文、原件和任务保留。
- [验证] 保存/删除双向竞争、升级中止、实际前版函数与双页一次升级通过；有引用删除拒绝，无引用明确删除可用。
- [交付] 188单元/类型/构建、11双源、14ZIP、15本机+15公网保护、107当前/425旧资源与14路由；文档28、双语README、截图及完整解码MP4/GIF。原API和所有服务/配置不变，无实际Key/GPU任务，完整签收HOLD。

143.1 protects historical reference-only originals during local deletion and document saves, including saved assets and recoverable deleted projects. Only an exact recognized old index is rebuilt from unchanged document bytes, with an atomic revision increment. Save/delete races, transaction abort, actual previous-release functions and two-page initialization are verified.188 units, typecheck/build,11 dual-origin groups,14 ZIP groups and15 local plus15 public reference-protection groups passed. All107 current/425 retained resources and14 routes were verified. Screenshots and a fully decoded MP4/GIF are included. The original API, services and configuration remain unchanged; no actual Key/GPU task was created. Full acceptance remains HOLD.

## canvas-20261030.142.1 · 已独立部署 / pending-test

- [修复] ZIP统一收集节点原件及references中的明确本机键；仅历史引用的原件不再遗漏，清单去重但引用顺序/重复项保留。
- [修复] 导入同步重映射本机参考键，提示词原文不变；参考未声明/缺失/摘要不符时整包拒绝，原件不可读则拒绝导出残缺ZIP。
- [验证] 既有双页版本冲突不覆盖先保存内容、不盲目重试；未保存分支实际导出后原件/参考/SHA完整。DBv4/ZIPv3不变，不改普通媒体清理。
- [验证] 184单元/类型/构建、11双源、14本机+14公网原生组及12类坏档通过；107当前/340旧资源、14路由和原API只读边界逐项核对。
- [交付] 独立静态142.1、文档27、双语README、截图及两MP4两GIF完整解码；无Key/GPU任务，发布仅只读健康/CORS。原API和全部服务/配置不变，无重启，完整签收HOLD。

142.1 includes originals referenced only by explicit local reference lists, validates their completeness, and remaps their keys while preserving reference order, duplicates and prompt literals. Missing originals prevent a partial ZIP download. Actual stale-page import cannot overwrite the winning document; its unsaved project remains exportable with complete originals and references.184 units/typecheck/build,11 dual-origin groups and14 local+14 public native groups passed, including12 malformed archives. All107 current/340 retained files and14 routes were checked. Two MP4s and two GIFs fully decode. No business Key or GPU job was created; original API/services/config remain unchanged. Full acceptance remains HOLD.

## canvas-20261030.141.1 · 已独立部署 / pending-test

- [修复] 作品ZIP先整包预检并写完全部新原件，再一次加入完整项目列表；第二原件配额失败不留下部分项目。
- [修复] 文档事务失败保留旧已提交文档并显示整批未保存；明确重试后完整保存，不重新导入/生成；暂存孤儿文件保留待安全回收。
- [修复] 清除旧blob地址后，从新本机键恢复顶层图片和仅有嵌套变体的主图，显示和刷新通过。
- [修复] 拒绝畸形元数据、重复标识/文件路径与原型字段，核对原件长度/SHA；导出过滤Cookie/鉴权头/会话及URL片段凭证，不改提示词原文。
- [验证] 182单元/类型/冻结构建、11双源、10本机与10公网原生组通过；107当前/255旧资源、14路由和原API只读边界逐项核对。先前失败回执保留。
- [交付] 只发布独立画布静态文件，不改API/Worker/调度/数据库/Admin；全部服务与配置不变。双语说明、文档26、截图及完整解码MP4/GIF同步。未创建业务Key或GPU任务；发布仅读健康/CORS，390px非真机，完整签收HOLD。

141.1 validates the entire archive and stages all originals under new local keys before adding the whole project batch. File-write failure adds no project; document abort keeps the whole unsaved batch visible for explicit retry. Imported top-level and nested-primary images now hydrate from local originals after refresh. Malformed archives are rejected and structured cookies, authorization headers, session tokens and URL-fragment credentials are removed from exports without editing prompt text. All182 unit tests, typecheck/build,11 dual-origin groups and10 local plus10 public native-IDB groups passed. The independent static release verifies107 current/255 retained files and14 routes. No API, service configuration, service PID, business Key or GPU request changed. Earlier failures remain visible; physical-phone/full-fault/fleet acceptance remains HOLD.

## evidence-20261030.140 · 静态版本仍139.2 / pending-test

- [验证] 14组原生HTTP/IndexedDB专项通过，覆盖4状态×9查询故障、取消晚到、终态冲突、停止本页等待和跨页服务端预算；零生成POST。
- [验证] 6组冻结139.2页面专项通过：429按提示等待、503无提示暂停、双页恢复及模拟隐藏/离线后查询原ID成功，390px无横向溢出；非真机后台验收。
- [验证] 两项真实GPU批次各受理一次，第二项响应丢失后只读核对找回原ID；取消响应丢失后原ID确认cancelled，第一项继续执行。
- [交付] 第一项1,458秒成功，720×1080 PNG、720,638字节、SHA与8小时到期通过；3项实际UI另存/载入/刷新、4项真实任务JSON恢复通过，两MP4两GIF完整解码，样片去元数据，临时Key禁用401。
- [取证] 本机Chromium中文持久profile下载PNG原生崩溃有最小复现；使用已核验为同一目录的既有ASCII联接完成复查，失败保留，不作为产品/API修复。
- [复查] 原Key只允许standard，实际页面禁用draft正确；旧脚本和原记录保留、不补发，修正验证脚本后按授权720×1080 standard另建批次。
- [边界] 产品源码、静态版本和线上服务均未改动/重建/部署/重启；原API源码、配置、发布指针与服务PID只读核对相同。

Evidence140 adds14 native fault groups and6 frozen-UI polling groups without changing or redeploying139.2. Exactly two actual GPU members ended succeeded/cancelled, recovering original IDs after lost responses. The first took1,458 seconds and produced a720,638-byte720×1080 PNG with verified SHA and eight-hour expiry. Four actual backup and three original-delivery UI checks passed; two MP4s/two GIFs fully decode. The temporary Key is disabled with401. Existing policy is preserved. Windows native-browser profile-path download failures and their minimal diagnosis remain visible; the same profile worked through a verified existing ASCII junction. Physical-phone/background/fleet acceptance remains HOLD.

## canvas-20261030.139.2 · 已独立部署 / pending-test

- [修复] 原API暂不可用时，使用已记住或当前输入的原Key读取已校验本机原件；离线读取不创建远端客户端，错误Key/源站、退出及身份切换继续隔离。
- [修复] 画布、素材库与GLB预览使用同一本机身份；离线可预览/另存，远端生成和云端操作仍需原API鉴权成功。
- [修复] 独立静态服务为素材库深链增加两条精确SPA规则，避免与assets构建目录重名返回404；只重载画布自身配置，原API保持原样。
- [验证] 179单元/类型/生产构建、11组双源和10组离线身份专项通过；107当前文件及170旧哈希资源逐项公网验证，14条静态路由通过。
- [验证] 一项真实720×1080图片编辑完成；上传与生成响应丢失恢复同一素材/任务，损坏与截短下载拒绝。139.2真实离线恢复7项通过，原件长度/SHA相同，复查零生成POST。
- [交付] 双语README、真实桌面/390px图集、离线恢复MP4/GIF和完整46项待办同步；公开PNG移除元数据，原件私有核验；验收Key已禁用并确认401，自建浏览器已关闭。

The independently deployed139.2 restores verified local originals using their original Key while the API is unavailable, without granting remote access. Ten native identity cases and seven actual saved-GPU-image UI checks passed. The static-only assets-route collision was fixed. All107 current files and170 retained old assets were verified; only the canvas configuration was reloaded. One actual image-edit job was recovered after lost responses; corrupt/truncated downloads were rejected. The temporary Key is disabled. Earlier failed runs remain visible; full acceptance is still HOLD.

## canvas-20261030.139.1 · 已独立部署 / pending-test

- [修复] 画布缺少发布校验或只读核对能力时，提示保留原记录并使用原API已支持的能力，不再引导为画布升级中转服务。
- [验证] 真实上传/生成响应丢失只创建一项任务；139.1独立静态107文件与85项旧哈希资源已公网核验，原API和静态服务均未重启；离线刷新问题在139.2修复。

Missing-capability messages preserve the original request and explain existing API usage without directing a backend upgrade. A real138.1 browser test recovered the same uploaded asset and exactly one original GPU job after lost responses.139.1 static delivery passed; the image succeeded, and the offline-refresh defect discovered there was subsequently fixed and checked in139.2.

## canvas-20261030.138.1 · pending-test

- [修复] 将画布源站和原API地址分开；未配置默认API时不再猜测画布源站，清空/新建连接也沿用显式API默认值。
- [新增] 独立39445静态入口、发布目录、systemd单元与逐文件摘要；直接调用原39443API，不增加转发服务。
- [调整] 原API两个工作区冻结为只读，未部署的138后端候选已撤回，不改原API/Worker/协议/调度/数据库/Admin。
- [新增] 179单元/类型/构建、11组合成双源和2组实际目录浏览器证据、107文件公网校验、桌面/390px截图及MP4/GIF。
- [新增] 双语使用文档、跨源本机数据迁移说明、23项架构边界和完整F-01～F-46跟踪；只读验收Key已禁用，自有临时资源已清理。

The independent canvas now separates its own origin from the original API, is served on39445, and sends business requests directly to the unchanged API on39443. An undeployed backend candidate was withdrawn. Validation covers static delivery and actual catalog access, with synthetic media tours clearly labeled; no new GPU generation or physical-phone acceptance is claimed. Full acceptance remains HOLD. The original upstream version and changelog remain separate from this deployment identifier.
