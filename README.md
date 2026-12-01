# ComfyUI 创作画布

[English](README.en.md) · [使用与部署](docs/studio/21-独立画布部署与使用.md) · [当前范围与限制](docs/studio/37-交付范围纠正与核心适配现状.md) · [文档索引](docs/studio/README.md) · [更新记录](docs/studio/23-独立画布更新记录.md)

基于 [basketikun/infinite-canvas](https://github.com/basketikun/infinite-canvas) 二次开发的独立 Web 创作画布。复用原有拖拽、缩放、节点、连线和项目管理，适配现有 ComfyUI 聚合 API 的模型、参考输入、异步任务与产物。浏览器直接调用原 API，无须新增生成后端、队列或 GPU 代理。

当前创作版 **158.1**：完善手机/平板Web与青柠明暗，增加模型组合筛选/能力对照、目录更新确认、上传停止与原键恢复、批次分页和任务分组。默认业务API为 **`https://gen.sub2share.xyz`**；已有连接、日志v5、项目和原件保留。当前方案、实测与交付见[交付复核](docs/studio/43-交付复核与剩余升级闭环.md)，移动操作基线见[文档42](docs/studio/42-系统升级与移动端适配.md)。

| 画布 | 原业务 API | 管理后台 |
| --- | --- | --- |
| [打开创作画布](http://43.165.167.179:39445/studio/) | `https://gen.sub2share.xyz` | [原 Admin](https://gen.sub2share.xyz/admin/) |

后续[系统复查](docs/studio/44-158版复查与系统优化建议.md)发现目录刷新顺序及多标签收藏两处条件问题，已列入待修；另有资源/体验优化候选。该复查未更改158.1产品。

## 方案与能力

```mermaid
flowchart LR
    W[已有无限画布 + 前端适配] -->|业务Key / 既有v1接口| A[原聚合API]
    A --> G[原队列 / Worker / ComfyUI]
    A -->|状态与鉴权内容| W
    W --> L[浏览器本机项目 / 素材 / 任务记录]
```

| 能力 | 使用逻辑 |
| --- | --- |
| 模型发现 | 读取当前Key的模型说明、Schema、完整preset和参考槽位；不按模型名称猜参数 |
| 生图与参考创作 | 文生图、单图编辑、多参考图按已发布模型适配；画布素材可按声明类型填入旧参考槽或命名素材槽 |
| 视频 | 文生、首帧和多参考按各自Workflow声明调用；不把缺少参考的请求降级为其他模式 |
| 音频与3D | 音频是ComfyUI Workflow产物；支持GLB结果卡、按需预览和原件保存，不把音频默认当TTS |
| 异步任务 | 上传参考 → 显式提交 → 查询原job → 载入/另存；刷新恢复原记录，不盲目新建替代任务 |
| 项目与素材 | 继续使用原画布编辑/项目能力，保留本机保存、ZIP/任务清单和已有引用保护 |
| 青柠与案例 | 全面复用04·青柠；浅色/深色切换持久保存；13 类可编辑案例在确认前不会生成 |

手机浏览器使用底部五项导航。画布单指拖空白平移、双指缩放；点击节点后可拖动、拉角点缩放或连接，文本有独立编辑弹层。表单按模型显示参考素材/台词/转写/歌词/曲谱，手机使用全宽抽屉。明暗色调沿用「04·青柠」。

任务页支持状态、模型、画布和日期筛选及分组，批次概览分页；成功任务可“复用参数到新草稿”，仍需明确提交。模型可收藏、组合筛选、跨分页勾选对照并按最近创作排序；本机素材可命名、比较两张图片、多选导出完整原件；项目可搜索、置顶与可逆归档。13 类案例中，参考声音和四视图需要自行提供有效原件，不会用示意图或空转写代替。

所有业务请求使用Bearer Key与`credentials: omit`，不借用Admin会话。画布只调用现有`/v1/`，不修改原转发、调度、Worker、数据库或Admin；管理仍到原后台完成。可选助手、云同步、新格式及容量工程不自动纳入本轮适配。

## 如何使用

1. 打开[连接页](http://43.165.167.179:39445/studio/config)，填写**原API地址**和管理员提供的业务API Key。不要填画布端口、Admin路径或ComfyUI8188。Key默认只在当前页面内存使用，可在可信浏览器选择记住。
2. 查看[模型与用法](http://43.165.167.179:39445/studio/models)，选择当前Key获准的模型和完整规格。尺寸/秒数来自已发布preset，不能任意混搭；模型可见不等于设备空闲或额度充足。
3. 新建/打开画布，或到[案例库](http://43.165.167.179:39445/studio/library)打开可编辑示例。案例可先不带Key浏览，打开不会上传或创建生成任务。
4. 选中图片后点“新建创作”，核对提示词、模型、规格和参考图顺序/角色，明确点击“提交1项生成任务”。视频、音频、GLB也可作为公布的命名输入；按槽位选择素材，不对未声明prompt的模型强加提示词；专用台词/歌词等按文本槽填写，续拍须核对父任务。
5. 在节点/任务页查询原任务，可继续编辑或离开后恢复；取消须等服务端确认。成功后点“载入产物”，鉴权下载校验后回填画布，再播放、继续创作或另存原件。
6. 保存项目，重要内容另存原件或导出含原件的作品ZIP；任务JSON用于原任务核对，不代替作品备份。业务Key权限由原Admin配置。

目录刷新若改变发布，须明确核对；规格重排保留原完整值，撤回规格需重选。上传可停止，服务结果未知时再次明确提交只复用原记录和原幂等键，不冒充撤销。

云端产物通常完成后**八小时到期**，以API元数据为准；已下载本机副本单独保留。项目与素材主要保存在当前浏览器，不是云同步。更换域名、端口或浏览器配置文件时先导出/导入，核对新副本后再处理旧数据。保留当前日志v5，不清空或降级数据库。

具体接口映射、保存/恢复和部署说明见[使用文档](docs/studio/21-独立画布部署与使用.md)；[参考创作说明](docs/studio/35-画布参考创作与生成表单.md)展示输入到结果的流程。

## 命名工作流输入

兼容usage 1.0/1.1。`input_slots`决定素材角色、类型、MIME和大小；图片、视频、音频、GLB按实际槽位选择，上传类型与原幂等键一起保存。`text_slots`显示台词、转写、歌词、曲谱等专用字段，须显式填写。续拍只传原Key可读且成功、兼容、未到期的父任务ID。服务器负责最终媒体校验及准入。[本轮实现与验收状态](docs/studio/38-现有API新版输入适配与整轮验收.md)。

## 页面与演示

| 模型对照 · 浅色 | 模型对照 · 深色 |
| --- | --- |
| ![模型对照浅色](docs/studio/media/studio-158/phone-model-comparison.png) | ![模型对照深色](docs/studio/media/studio-158/phone-model-comparison-dark.png) |

![本轮流程演示](docs/studio/media/studio-158/delivery-demo.gif)

[完整MP4与来源](docs/studio/43-交付复核与剩余升级闭环.md)。390px原生浏览器视口、合成API和任务；非真机或新GPU生成。以下保留157.1触摸与历史输入示例。

| 手机 · 浅色 | 手机 · 深色 |
| --- | --- |
| ![手机模型浅色](docs/studio/media/studio-157/mobile-models-light.png) | ![手机模型深色](docs/studio/media/studio-157/mobile-models-dark.png) |

![移动画布触摸操作](docs/studio/media/studio-157/mobile-canvas.png)

![移动端演示](docs/studio/media/studio-157/mobile-demo.gif)

[157.1页面录像 MP4](docs/studio/media/studio-157/mobile-demo.mp4) · [完整实测矩阵](docs/studio/42-系统升级与移动端适配.md)。演示使用模拟 API 和输入，触摸由浏览器模拟，不是 GPU 生成或真机 Safari 录像。

以下保留历史适配与明暗案例演示。

| 命名图片输入 · 浅色 | 命名图片输入 · 深色 |
| --- | --- |
| ![浅色命名输入](docs/studio/media/studio-154/synthetic-chromium-2026-11-05T22-06-19-914Z/named-edit-light.png) | ![深色命名输入](docs/studio/media/studio-154/synthetic-chromium-2026-11-05T22-06-19-914Z/named-edit-dark.png) |

![新版输入与回填演示](docs/studio/media/studio-154/named-inputs.gif)

[完整页面MP4](docs/studio/media/studio-154/named-inputs.mp4) · 演示使用合成API和素材，不代表GPU生成。


| 浅色 | 深色 |
| --- | --- |
| ![浅色案例页](docs/studio/media/studio-151/gallery-public-chromium-2026-10-30T20-57-06-617Z/examples-light-desktop.png) | ![深色案例页](docs/studio/media/studio-151/gallery-public-chromium-2026-10-30T20-57-06-617Z/examples-dark-desktop.png) |

[历史明暗主题与可编辑案例GIF](docs/studio/media/studio-151/themes-and-examples-public.gif)

[完整MP4](docs/studio/media/studio-151/themes-and-examples-public.mp4) · [主题/案例细节、3D与390px对比](docs/studio/36-明暗主题与预设创作案例.md) · [历史真实媒体图集](docs/studio/media/studio-131/README.md)。主题/案例演示使用合成API，不代表GPU生成。历史真实图集记录八类API调用与浏览器取件，当前版本没有重新全量生成；历史双参考准备失败保留，恢复后的成功记录见文档39。

## 本地开发与静态部署

在独立`infinite-canvas` Git仓库根目录执行，使用原生Node/npm（已验证Node22.14.0/npm10.9.2）：

```powershell
Set-Location web
npm ci
$env:VITE_BASE='/studio/'
$env:VITE_STUDIO_MODE='managed'
$env:VITE_AGGREGATOR_ORIGIN='https://gen.sub2share.xyz'
npm run dev
```

打开`http://localhost:3000/studio/`。生产构建保留这些环境变量，执行`npm test`、`npm run typecheck`和`npm run build`，只部署`web/dist/`。API默认值只含公开地址，不含Key；省略时仍使用默认HTTPS地址，用户可在连接页修改。

`managed`表示使用既有聚合API并禁用上游任意脚本/插件/本地Agent，仍是独立静态部署。用户禁止本地Docker、WSL和虚拟机。沿用高位HTTP端口，域名反代由用户处理；不增加HTTPS门槛，不修改原API任意源CORS。静态更新只切画布目录，保留数据与旧页面资源，不重启原API。详细操作及兼容恢复限制见[部署文档](docs/studio/21-独立画布部署与使用.md)。

## 已验证的历史真实生成

| 文生图 | 命名素材参考编辑 |
| --- | --- |
| ![真实文生图](docs/studio/media/studio-155/text-image.png) | ![真实参考编辑](docs/studio/media/studio-155/named-edit.png) |

![真实视频取件与刷新](docs/studio/media/studio-155/video-recovery.gif)

[首帧视频原件](docs/studio/media/studio-155/video-first-frame.mp4) · [双参考视频原件](docs/studio/media/studio-155/video-two-references.mp4) · [Workflow音乐原件](docs/studio/media/studio-155/named-music.flac) · [完整生成页面MP4](docs/studio/media/studio-155/image-audio-generation.mp4) · [生成页面GIF](docs/studio/media/studio-155/image-audio-generation.gif)。视频取件演示使用原成功任务，不再提交生成；记录及准确范围见[文档39](docs/studio/39-设备恢复与真实生成补充验收.md)。

## 当前验证与限制

- 158.1最终源码通过314项原生Node单元、类型检查和生产构建；生产依赖复查零告警。
- 最终构建Firefox本地与Chromium公网各144项移动页面/表单组合通过，覆盖320～1440px、横竖屏和青柠明暗；Chromium原生触摸模拟验证平移、缩放、节点编辑/连线。1000任务/16原件的正文、原键与SHA保持。
- 新增流程Chromium11组、Firefox10组，每引擎2次合成任务；100/1000/5000条记录和64MiB分块原件实测见文档43。23组/12次创作回归绑定同轮较早构建，差异与复用范围已记录。本轮无新GPU任务。
- 独立静态158.1的126个声明文件、深链与MIME通过公网校验；原API/Worker/配置未改，服务未重启，日志v5保留。158.0兼容恢复包已准备，未实际回退。[交付证据、截图与51.56秒录像](docs/studio/43-交付复核与剩余升级闭环.md)。
- 实际Safari、Android/iOS真机、系统软键盘和全模型/10～20台容量未验。大文件仍使用Blob和浏览器内存；实测不等于任意大小恒定内存承诺。人工使用确认与工程交付分开。

[核心清单及具体问题](docs/studio/37-交付范围纠正与核心适配现状.md) · [当前进度](docs/studio/10-开发进度与交付记录.md) · [历史交付明细](docs/studio/history/10-历史交付与46项评估.md)。后续只处理明确需求与实际缺陷，相关说明同步到授权远端`feat/independent-canvas`；不推上游、不修改main或原API分支。

保留原作者与[MIT许可](LICENSE)。04·青柠参考样式/字体及来源声明随静态包保留。

默认HTTPS地址沿用156.1，历史调整见[文档40](docs/studio/40-默认HTTPS接口地址.md)；当前验证见文档43。

[升级前评估快照（实施见文档42）](docs/studio/41-画布系统升级评估.md)。
