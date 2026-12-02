# 创作工作台 · 无限画布

[English](README.en.md) · [打开工作台](http://43.165.167.179:39445/studio/desk) · [完整使用手册与截图索引](docs/studio/61-当前系统使用手册与完整截图.md)

在开源 **infinite-canvas** 上二次改造的独立 Web 创作工作台，复用 **dsh-media-desk** 的灵感、内容、排期、复盘和风格界面，将画布、模型、任务、素材、案例与设置融入同一侧栏和工作区。支持中文、English、Русский及明暗主题。

**当前线上版本为168.1。** 本轮01–05完成；06真实手机、07真实文字服务待资源。412项单元、三语、类型和构建通过，共1080组布局，119个公网文件核对一致。见[实现与验收](docs/studio/60-连接退出反馈与目录容错优化.md)。

## 页面预览

| 灵感中心 | 画布编辑 |
| --- | --- |
| ![灵感中心](docs/studio/media/readme-1681/01-inspiration-desktop.png) | ![画布编辑](docs/studio/media/readme-1681/07-canvas-editor-desktop.png) |

| 模型目录 | 文字 AI 设置 |
| --- | --- |
| ![模型目录](docs/studio/media/readme-1681/08-models-desktop.png) | ![文字AI设置](docs/studio/media/readme-1681/13-writing-settings-desktop.png) |

## 方案与边界

```mermaid
flowchart TD
    U[用户浏览器] --> W[统一创作工作区]
    W --> D[灵感·内容·排期·复盘·风格]
    W --> C[画布·模型·任务·素材·案例]
    D -->|可选：用户独立配置| T[OpenAI兼容文字服务]
    C -->|业务Key与既有 /v1/ 接口| M[ComfyUI聚合媒体API]
    M --> J[图片·视频·音频·3D异步任务]
    J -->|查询、下载、校验| L[当前浏览器的本机副本]
    D --> L
    C --> L
```

- **画布地址**：当前入口是 `http://43.165.167.179:39445/studio/`。这是独立静态前端，后续域名和反向代理由部署者配置。
- **媒体 API**：默认 `https://gen.sub2share.xyz`。浏览器直接调用原服务，不通过画布后端转发；渠道、Workflow、设备队列和业务 Key 的管理仍由原 Admin 完成。
- **文字 AI**：用户自行填写兼容服务地址、模型和独立 Key。保存配置不会自动调用；明确请求成稿、改稿、提炼或复盘时才发送内容，建议须审核后应用。
- **本机数据**：作品、项目和下载原件保存在当前浏览器。当前没有账户云同步、跨设备自动同步或社交平台自动发布。
- **媒体能力**：图片、参考图编辑、视频、音频和GLB/3D产物按当前 Key 的实时模型目录、输入槽、完整规格与权限提供。音频同样是ComfyUI工作流产物；具体歌词、台词、参考声音等要求以模型说明为准。

配置草稿默认只在当前会话保留；切换模块不丢失输入，保存或放弃后清除。只有明确勾选记住Key并保存才会沿用原本机配置规则。

## 工作区与使用逻辑

| 模块 | 当前能力 | 入口 |
| --- | --- | --- |
| 灵感首页 | 捕捉文字、金句、链接和本机素材；散落墙/信息流、置顶、搜索、标签与首页自定义 | `desk?view=home` |
| 内容 | 五阶段管理；脚本/文章、封面、配图、分镜、旁白和时长编辑；草稿、冲突核对、撤销与内容包 | `desk?view=content` |
| 排期 | 月历、平台、时间与发布计划；支持拖动和明确选择 | `desk?view=schedule` |
| 复盘 | 手工/CSV指标、导入预览、平台/日期范围及日增量/累计/未知口径 | `desk?view=insights` |
| 风格 | 15个三语预设、自定义风格、样文、启用规则、复制和导出 | `desk?view=styles` |
| 画布 | 项目创建、导入导出、归档、置顶；原有拖拽、缩放、节点、连线及素材编排 | `canvas`、`canvas/:id` |
| 模型 | 当前授权模型、工作流注释、输入角色、合法规格、参数说明、示例请求与对比 | `models` |
| 任务 | 当前连接在本浏览器的提交记录、进度、查询、对账、产物及返回画布 | `tasks` |
| 素材 | 已下载原件的查看、预览、选择、打包导出及引用保护 | `assets` |
| 案例 | 13类创作方向与4个可复用真实历史案例；打开带描述/参考资料的画布，按当前目录匹配模型 | `library` |
| 设置与维护 | 媒体连接、文字AI、语言/主题、数据备份、本机存储、已知任务接管和安全清理 | `config`、`storage`、`task-access`、`maintenance.html` |

以上模块共用当前首屏侧栏与顶栏。画布编辑工具位于同一工作区顶栏；手机网页继续使用侧栏和相应响应式面板。

## 开始使用

1. **先记录与编辑**：打开工作台，无需 Key 即可整理灵感和手工写作。进入“设置 → 数据与备份”可自定义首页、管理捕捉原件及备份。
2. **连接媒体服务**：在“设置 → 媒体服务”填写原服务源站和业务 API Key。默认源站是 `https://gen.sub2share.xyz`；不要填写画布端口、`/admin` 或 ComfyUI 的8188地址。
3. **选择可用能力**：在“模型”查看当前授权、输入要求和规格，或从“案例”打开画布。尺寸、时长、参考角色、歌词/台词及其他参数按发布的 Schema 填写，不按模型名称猜能力。
4. **明确提交**：在画布右上角“新建创作”或内容编辑中的媒体入口填写参数，确认后创建任务。参考素材先校验上传；正文、身份、模型发布摘要与幂等键会在首次提交前保存。
5. **异步继续工作**：提交后可继续编辑，从“任务”查询和获取结果。未知提交须先核对；已有任务按原ID恢复，停止本页等待不等于取消远端任务。
6. **保留产物**：下载结果后可在“素材”和画布使用本机副本。云端到期按服务元数据处理，当前方案通常为完成后8小时；本机副本独立保留，重要作品请导出备份。
7. **按需启用文字 AI**：在“设置 → 文字 AI 设置”填写服务源站、带前缀的 `/v1` 或完整 `/chat/completions` 地址、模型和文字Key。服务须允许浏览器跨源调用；文字Key与媒体Key分开。测试连接会先说明固定确认消息及可能计费，生成的正文、配图与分镜建议需逐项审核再应用。
8. **整理与复盘**：用排期管理计划，录入或导入指标后复盘。送到画布的快照后续更新需要预览与明确选择；新增素材版本也需要明确操作。

## 保存、Key与备份

| 内容 | 保存位置与规则 |
| --- | --- |
| 工作台、项目和本机任务 | 当前浏览器的本地数据库；任务保留原身份、请求和幂等键，完整v5契约不变 |
| 媒体/文字Key | 默认仅当前页面内存；明确选择记住才写入本机配置，不进入作品备份 |
| 工作台完整备份 | 包含首页、内容、风格、规则、指标、账号记录和捕捉原件；导入校验后加入新ID副本，可选择首页布局 |
| 画布ZIP | 另行导出关联画布及其完整原件；不能用工作台内容包代替尚未下载的媒体产物 |
| 原件清理 | 移除引用不直接删除文件；安全清理复核引用与编辑页占用，未知状态保留，旧原件不被猜测删除 |
| 换域名/端口/浏览器 | 浏览器将其视为另一份本机空间；切换前导出，再在新地址导入 |

文字服务仅在用户明确调用时收到所选正文、风格样文和启用规则；复盘另带所选指标范围。业务请求使用 `credentials: omit`，不借用 Admin 会话。保存失败、内容冲突、原件缺失与未核实提交会明确显示，不能通过清空数据库处理。

## 完整当前系统截图

共 **70张当前版本截图**：47张本轮补拍，23张来自同一168.1构建的功能回归。逐页路由见[完整截图索引](docs/studio/61-当前系统使用手册与完整截图.md)。

截图由当前168.1界面真实渲染，页面字节与线上版本核对一致。模型、文稿和任务使用独立演示数据，`.example`地址为测试服务示意，不能作为真实服务填写；模型数量及权限以你自己的实时目录为准。手机图为390×844浏览器窗口，实际iPhone/Android设备暂缺，不计作真机验收。

<details>
<summary>全部18种桌面页面</summary>

| 灵感首页 | 内容看板 |
| --- | --- |
| ![灵感首页](docs/studio/media/readme-1681/01-inspiration-desktop.png) | ![内容看板](docs/studio/media/readme-1681/02-content-desktop.png) |

| 排期月历 | 复盘统计 |
| --- | --- |
| ![排期月历](docs/studio/media/readme-1681/03-schedule-desktop.png) | ![复盘统计](docs/studio/media/readme-1681/04-insights-desktop.png) |

| 风格与规则 | 画布项目 |
| --- | --- |
| ![风格与规则](docs/studio/media/readme-1681/05-styles-desktop.png) | ![画布项目](docs/studio/media/readme-1681/06-canvases-desktop.png) |

| 画布编辑器 | 模型目录 |
| --- | --- |
| ![画布编辑器](docs/studio/media/readme-1681/07-canvas-editor-desktop.png) | ![模型目录](docs/studio/media/readme-1681/08-models-desktop.png) |

| 任务记录 | 素材与原件 |
| --- | --- |
| ![任务记录](docs/studio/media/readme-1681/09-tasks-desktop.png) | ![素材与原件](docs/studio/media/readme-1681/10-assets-desktop.png) |

| 创作案例 | 媒体服务设置 |
| --- | --- |
| ![创作案例](docs/studio/media/readme-1681/11-examples-desktop.png) | ![媒体服务设置](docs/studio/media/readme-1681/12-media-settings-desktop.png) |

| 文字 AI 设置 | 外观与语言 |
| --- | --- |
| ![文字 AI 设置](docs/studio/media/readme-1681/13-writing-settings-desktop.png) | ![外观与语言](docs/studio/media/readme-1681/14-appearance-desktop.png) |

| 数据与备份 | 本机存储 |
| --- | --- |
| ![数据与备份](docs/studio/media/readme-1681/15-data-backups-desktop.png) | ![本机存储](docs/studio/media/readme-1681/16-storage-desktop.png) |

| 已知任务接管 | 安全清理 |
| --- | --- |
| ![已知任务接管](docs/studio/media/readme-1681/17-task-access-desktop.png) | ![安全清理](docs/studio/media/readme-1681/18-maintenance-desktop.png) |

</details>

<details>
<summary>全部18种手机宽度深色页面</summary>

| 灵感首页 | 内容看板 |
| --- | --- |
| ![灵感首页](docs/studio/media/readme-1681/01-inspiration-mobile-dark.png) | ![内容看板](docs/studio/media/readme-1681/02-content-mobile-dark.png) |

| 排期月历 | 复盘统计 |
| --- | --- |
| ![排期月历](docs/studio/media/readme-1681/03-schedule-mobile-dark.png) | ![复盘统计](docs/studio/media/readme-1681/04-insights-mobile-dark.png) |

| 风格与规则 | 画布项目 |
| --- | --- |
| ![风格与规则](docs/studio/media/readme-1681/05-styles-mobile-dark.png) | ![画布项目](docs/studio/media/readme-1681/06-canvases-mobile-dark.png) |

| 画布编辑器 | 模型目录 |
| --- | --- |
| ![画布编辑器](docs/studio/media/readme-1681/07-canvas-editor-mobile-dark.png) | ![模型目录](docs/studio/media/readme-1681/08-models-mobile-dark.png) |

| 任务记录 | 素材与原件 |
| --- | --- |
| ![任务记录](docs/studio/media/readme-1681/09-tasks-mobile-dark.png) | ![素材与原件](docs/studio/media/readme-1681/10-assets-mobile-dark.png) |

| 创作案例 | 媒体服务设置 |
| --- | --- |
| ![创作案例](docs/studio/media/readme-1681/11-examples-mobile-dark.png) | ![媒体服务设置](docs/studio/media/readme-1681/12-media-settings-mobile-dark.png) |

| 文字 AI 设置 | 外观与语言 |
| --- | --- |
| ![文字 AI 设置](docs/studio/media/readme-1681/13-writing-settings-mobile-dark.png) | ![外观与语言](docs/studio/media/readme-1681/14-appearance-mobile-dark.png) |

| 数据与备份 | 本机存储 |
| --- | --- |
| ![数据与备份](docs/studio/media/readme-1681/15-data-backups-mobile-dark.png) | ![本机存储](docs/studio/media/readme-1681/16-storage-mobile-dark.png) |

| 已知任务接管 | 安全清理 |
| --- | --- |
| ![已知任务接管](docs/studio/media/readme-1681/17-task-access-mobile-dark.png) | ![安全清理](docs/studio/media/readme-1681/18-maintenance-mobile-dark.png) |

</details>

<details>
<summary>编辑、生成表单、模型详情与设置操作</summary>

| 内容编辑：左侧对话与右侧成稿 | 媒体生成表单（未提交） |
| --- | --- |
| ![内容编辑：左侧对话与右侧成稿](docs/studio/media/readme-1681/20-content-studio.png) | ![媒体生成表单（未提交）](docs/studio/media/readme-1681/21-generation-form.png) |

| 模型输入、规格与调用说明 | 模型能力对照 |
| --- | --- |
| ![模型输入、规格与调用说明](docs/studio/media/readme-1681/22-model-usage.png) | ![模型能力对照](docs/studio/media/readme-1681/23-model-comparison.png) |

| 快捷设置 | 文字 AI 建议审核（同版演示响应） |
| --- | --- |
| ![快捷设置](docs/studio/media/readme-1681/24-quick-settings.png) | ![文字 AI 建议审核（同版演示响应）](docs/studio/media/readme-1681/27-ai-review.png) |

</details>

<details>
<summary>English／Русский 手机宽度界面</summary>

| English | Русский |
| --- | --- |
| ![English](docs/studio/media/readme-1681/25-english-mobile.png) | ![Русский](docs/studio/media/readme-1681/26-russian-mobile.png) |

</details>

### GIF与操作录屏

![视频、音频和3D交互示意](docs/studio/media/readme-1681/28-media-showcase.png)


![真实工作流案例](docs/studio/media/readme-1681/29-real-workflows.png)

![内容表格与缩略图](docs/studio/media/readme-1681/30-content-table.png)

![手机筛选摘要](docs/studio/media/readme-1681/31-mobile-filter-summary.png)

<details>
<summary>168.1 · 连接、传输、筛选与案例 / Connections, transfers, filters and examples</summary>

![连接冲突与草稿 / Connection conflict and draft](docs/studio/media/readme-1681/32-connection-conflict-retains-draft.png)

![手动传输记录 / Manual transfer history](docs/studio/media/readme-1681/33-manual-transfer-history-retained.png)

![手机长筛选 / Long mobile filter](docs/studio/media/readme-1681/34-compact-mobile-filter-summary.png)

![5000条合成任务历史 / 5000 synthetic task records](docs/studio/media/readme-1681/35-native-large-task-history.png)

![历史输入与案例复用 / Historical input and reuse](docs/studio/media/readme-1681/36-historical-inputs-and-reuse.png)

</details>

<details>
<summary>168.1 · 本机只读、案例准备与匹配 / Read-only access, preparation and matching</summary>

![本机只读身份 / Local read-only access](docs/studio/media/readme-1681/37-readonly-identity-retained.png)

![稳定的图片布局 / Stable image layout](docs/studio/media/readme-1681/38-stable-historical-gallery.png)

![案例准备与停止 / Sample preparation and stop](docs/studio/media/readme-1681/39-preparing-example-with-stop.png)

![手机案例触控 / Mobile sample controls](docs/studio/media/readme-1681/40-mobile-case-touch-controls.png)

![当前模型匹配与差异 / Current model matching and differences](docs/studio/media/readme-1681/41-current-case-matching.png)

</details>

<details>
<summary>168.1 · 连接取消、三语案例与输入匹配 / Cancellation, localized cases and input matching</summary>

![退出只处理当前身份 / Identity-scoped exit](docs/studio/media/readme-1681/42-identity-exit-scoped-key.png)

![取消连接后继续编辑 / Continue after cancellation](docs/studio/media/readme-1681/43-connection-abort-unlocked.png)

![英文案例与字段 / English case and fields](docs/studio/media/readme-1681/44-localized-case-en-US.png)

![俄文案例与字段 / Russian case and fields](docs/studio/media/readme-1681/45-localized-case-ru-RU.png)

![输入约束与合法回退 / Schema-compatible fallback](docs/studio/media/readme-1681/46-case-input-candidate-fallback.png)

![无匹配时保留手工编辑 / Editable unmatched case](docs/studio/media/readme-1681/47-case-input-requirements-explained.png)

</details>

<details>
<summary>168.1 · 退出反馈、目录容错与就地重试 / Exit feedback, catalog isolation and retry</summary>

![删除Key失败的提示与重试 / Saved-Key removal retry](docs/studio/media/readme-1681/48-key-removal-failure-retry.png)

![编辑选择保留 / Editing selection retained](docs/studio/media/readme-1681/49-connection-selection-retained.png)

![异常模型独立说明 / Unavailable model isolated](docs/studio/media/readme-1681/50-unavailable-model-isolated.png)

![合法完整规格回退 / Legal preset fallback](docs/studio/media/readme-1681/51-legal-preset-fallback.png)

![表单校验重试 / Form validation retry](docs/studio/media/readme-1681/52-case-form-validation-retry.png)

![案例卡片重试 / Case card retry](docs/studio/media/readme-1681/53-case-card-validation-retry.png)

</details>

![当前工作区截图导览](docs/studio/media/readme-1681/current-workspace-tour.gif)

[168.1实际操作录屏 MP4](docs/studio/media/studio-1681/delivery-demo.mp4) · [操作录屏 GIF](docs/studio/media/studio-1681/delivery-demo.gif) · [本次截图来源与摘要](docs/studio/research/studio-implementation/readme-gallery-1681.json)。上方导览GIF由截图组成；录屏使用合成接口响应，不代表真实LLM或GPU生成验收。

## 本轮修复与验收边界

本轮01–05完成：退出后若保存的Key删除失败，明确说明刷新可能自动连接并允许按原身份重试，其他连接及作品保留；异常模型独立显示原因，不阻断设置及完整模型；异步A连接成功不重置后来选择的B；案例逐项检查授权完整规格并跳过不合法组合；案例卡片和表单提供就地校验重试，保留已有输入。

06真实手机、07真实文字服务仍待资源；响应式窗口和合成接口不代替实际设备或供应商签收。原API和既有存储合同保留。见[文档60](docs/studio/60-连接退出反馈与目录容错优化.md)。

## 原生开发与静态部署

在本仓库根目录，使用原生Node/npm：

```powershell
Set-Location web
npm ci
$env:VITE_BASE='/studio/'
$env:VITE_STUDIO_MODE='managed'
$env:VITE_AGGREGATOR_ORIGIN='https://gen.sub2share.xyz'
npm run dev
```

打开 `http://localhost:3000/studio/`。生产检查：

```powershell
npm test
npm run messages:check
npm run typecheck
npm run build
```

仅部署 `web/dist/`，不要把Key放进构建。当前托管方案使用独立静态网页和外部媒体API；仓库保留的上游其他目录不表示它们已经部署。禁止本地Docker、WSL或虚拟机。当前高位HTTP端口由部署者自行绑定域名/反代；静态发布不改原API、Worker或Admin。

匹配原生浏览器版本后可运行 `npm run smoke -- --browser=chromium` 或 `--browser=firefox`。测试、发布、恢复及源码边界见[交付48](docs/studio/48-全站工作区一体化修复.md)和[独立部署21](docs/studio/21-独立画布部署与使用.md)。

## 文档、目录与许可

| 位置/文档 | 用途 |
| --- | --- |
| `web/` | 当前Web源码与静态构建 |
| `docs/studio/` | 本项目文档、截图、演示和公开验收回执 |
| [使用手册与完整截图61](docs/studio/61-当前系统使用手册与完整截图.md) | 当前168.1方案、全部截图、操作说明与边界 |
| [全站统一交付48](docs/studio/48-全站工作区一体化修复.md) | 162.2准确实现、构建与公网验收 |
| [迭代约束](docs/studio/20261201迭代文档.md) / [使用与实现46](docs/studio/46-20261201迭代实现与交付.md) | 需求边界、内容流程与原有实现依据 |
| [API与部署21](docs/studio/21-独立画布部署与使用.md) / [进度10](docs/studio/10-开发进度与交付记录.md) | 既有接口及历史交付 |
| [更新说明](CHANGELOG.studio.md) | 独立画布的变更记录 |

原[无限画布](https://github.com/basketikun/infinite-canvas)、[dsh-media-desk](https://github.com/woniuniuniu/dsh-media-desk)及宿主主题保留作者和MIT许可，固定来源见文档45、47。当前功能分支为 `feat/independent-canvas`；文档与截图更新同步到用户授权仓库，不修改上游、main或原API分支。
