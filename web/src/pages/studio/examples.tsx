import { s, useStudioTranslation, studioLocale } from "@/i18n/studio";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Alert, Button, Tag } from "antd";
import { AudioLines, Box, Clapperboard, Image, ArrowUpRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { nanoid } from "nanoid";
import { resolveExample, localizedStudioExamples, workflowExamples, type ExampleMatch, type StudioExample } from "@/lib/studio-examples";
import type { Catalog } from "@/services/api/aggregator/types";
import { useCopyText } from "@/hooks/use-copy-text";
import { describePreset, taskLabels } from "@/services/api/aggregator/capabilities";
import { flushStudioDocuments } from "@/services/studio-persistence";
import { newManagedMediaKey } from "@/services/studio-local-media";
import { setImageBlob } from "@/services/image-storage";
import { useCanvasStore } from "@/stores/canvas/use-canvas-store";
import { useStudioStore } from "@/stores/use-studio-store";
import { CanvasNodeType, type CanvasNodeData } from "@/types/canvas";
import "./examples.css";

const sampleFiles = ["robot-subject.png", "robot-style.png"];
const sampleUrl = (name: string) => `${import.meta.env.BASE_URL}examples/${name}`;
const demoUrl = (name: string) => `${import.meta.env.BASE_URL}studio-demos/${name}`;
const DemoModelViewer = lazy(() => import("@/components/studio-model3d-viewer"));

function DemoModel({ url = demoUrl("geometry.glb"), label = s("查看 3D 示意") }: { url?: string; label?: string }) {
    const [load, setLoad] = useState(false), [data, setData] = useState<ArrayBuffer>(), [error, setError] = useState("");
    useEffect(() => {
        if (!load) return;
        const controller = new AbortController();
        void fetch(url, { credentials: "omit", signal: controller.signal }).then(async response => {
            if (!response.ok) throw new Error(s("示意文件暂时无法读取，请重试"));
            const bytes = await response.arrayBuffer(); controller.signal.throwIfAborted(); setData(bytes);
        }).catch(reason => { if (!controller.signal.aborted) { setError(reason.message); setLoad(false); } });
        return () => controller.abort();
    }, [load, url]);
    return <>{error && <p role="alert">{s(error)}</p>}{data ? <Suspense fallback={<p role="status">{s("正在解析三维原件…")}</p>}><DemoModelViewer data={data} /></Suspense> : <Button loading={load} onClick={() => { setError(""); setLoad(true); }}>{label}</Button>}</>;
}

function ExampleAvailability({ example }: { example: StudioExample }) {
    const catalog = useStudioStore(state => state.catalog);
    const [checked, setChecked] = useState<{ example: StudioExample; catalog: Catalog; match?: ExampleMatch; error?: string }>();
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let active = true; setChecked(undefined);
        if (catalog) void resolveExample(example, catalog).then(match => { if (active) setChecked({ example, catalog, match }); }).catch(() => { if (active) setChecked({ example, catalog, error: "案例参数暂时无法核对，请重试" }); });
        return () => { active = false; };
    }, [example, catalog, attempt]);
    const current = checked?.example === example && checked.catalog === catalog ? checked : undefined;
    const { model, defaults, reason, issues } = current?.match || {};
    return <div className="studio-example-availability" role="status" aria-busy={Boolean(catalog && !current)}>{!catalog ? s("连接服务后，自动匹配已授权模型与合法规格。") : !current ? s("正在核对当前案例参数…") : current.error ? <>{s(current.error)}<Button onClick={() => setAttempt(value => value + 1)}>{s("重试案例校验")}</Button></> : model && defaults ? <><b>{s("当前匹配模型：")}{model.usage.display_name}</b><span>{describePreset(model.usage.presets[defaults.presetIndex])}</span>{example.historicalModel && <span>{s(defaults.usesCurrentSpecification ? "使用当前规格，请核对历史差异" : "历史请求参数与当前规格一致")}</span>}{defaults.changedParameters.length > 0 && <span>{s("未沿用的历史参数：{{fields}}。原始值仍可在案例中查看。", { fields: defaults.changedParameters.join(", ") })}</span>}{!catalog.releaseGuard && <span>{s("当前服务仅支持查看，案例仍可编辑")}</span>}</> : <><b>{s(reason || "案例输入不符合当前模型约束，请查看模型说明")}</b>{issues?.length && <span>{issues.join("；")}</span>}<span>{s("仍可打开并编辑画布，连接匹配模型后再生成。")}</span></>}</div>;
}
function WorkflowActions({ id, openExample, disabled, busy }: { id: string; openExample: (example: StudioExample) => Promise<void>; disabled: boolean; busy?: string }) {
    const example = workflowExamples.find(example => example.id === id)!, copyText = useCopyText();
    const reference = { historical_model: example.historicalModel, input: example.references ? { source_image: { file: example.files![0] } } : { prompt: example.prompt }, parameters: example.parameters };
    return <><ExampleAvailability example={example} /><details className="studio-workflow-inputs"><summary>{s("查看完整历史输入与参数")}</summary><pre>{JSON.stringify(reference, null, 2)}</pre></details><div className="studio-actions">{example.prompt && <Button onClick={() => copyText(example.prompt)}>{s("复制描述")}</Button>}<Button onClick={() => copyText(JSON.stringify(reference, null, 2))}>{s("复制历史参数")}</Button><Button loading={busy === id} disabled={disabled} onClick={() => void openExample(example)}>{s("用此案例创建画布")}</Button></div></>;
}
function WorkflowGallery({ openExample, disabled, busy }: { openExample: (example: StudioExample) => Promise<void>; disabled: boolean; busy?: string }) {
    const [open, setOpen] = useState(false);
    const url = (file: string) => `${import.meta.env.BASE_URL}workflow-examples/${file}`;
    return <details className="studio-demo-gallery studio-card studio-workflow-gallery" onToggle={event => setOpen(event.currentTarget.open)}>
        <summary>{s("真实工作流案例 · 图片、视频、音频与 3D")}</summary>
        <p className="studio-note">{s("项目自有机器人验收素材，生成于 2026-10-29；用于理解输入和输出。当前可用模型及规格以实时目录为准，打开预览不会发起生成。")}</p>
        {open && <div className="studio-demo-grid">
            <figure><img loading="lazy" width={1024} height={1024} src={url("image.png")} alt={s("真实生成的白色机器人")} /><figcaption><b>{s("文生图")}</b><code>comfy-3080-image-lustify-krea2</code><p>{s("输入：机器人产品摄影描述；输出：1024×1024 PNG。")}</p></figcaption><WorkflowActions id="verified-image" openExample={openExample} disabled={disabled} busy={busy} /></figure>
            <figure><video controls playsInline preload="none" src={url("text-video.mp4")} aria-label={s("真实工作流视频案例")} /><figcaption><b>{s("文生视频")}</b><code>comfy-5070-video-h3</code><p>{s("输入：机器人动作描述；输出：512×288 MP4，1.625 秒。")}</p></figcaption><WorkflowActions id="verified-video" openExample={openExample} disabled={disabled} busy={busy} /></figure>
            <figure><audio controls preload="none" src={url("audio.flac")} aria-label={s("真实工作流音乐案例")} /><figcaption><b>{s("Workflow 音乐")}</b><code>comfy-3080-music-yue2</code><p>{s("输入：音乐工作流描述；输出：48 kHz 双声道 FLAC，约 30 秒。")}</p></figcaption><WorkflowActions id="verified-audio" openExample={openExample} disabled={disabled} busy={busy} /></figure>
            <figure><img loading="lazy" width={1024} height={1024} src={url("image.png")} alt={s("图片转 3D 的输入参考")} /><DemoModel url={url("mesh-preview.glb")} label={s("加载 3D 案例预览（6.1 MiB）")} /><figcaption><b>{s("图片转 3D")}</b><code>comfy-3080-3d-trellis2</code><p>{s("输入：上方机器人图片；输出：GLB 网格。这里展示简化预览，并非 73.4 MiB 原始文件；不含纹理。")}</p></figcaption><WorkflowActions id="verified-3d" openExample={openExample} disabled={disabled} busy={busy} /></figure>
        </div>}
    </details>;
}

function DemoGallery() {
    const [open, setOpen] = useState(false);
    return <details className="studio-demo-gallery studio-card" onToggle={event => setOpen(event.currentTarget.open)}>
        <summary>{s("视频、音频与 3D 交互示意")}</summary>
        <p className="studio-note">{s("以下文件在本地合成，仅演示播放、试听和旋转操作，不代表模型生成质量。打开案例后仍需选择当前授权模型、填写合法输入并确认提交。")}</p>
        {open && <div className="studio-demo-grid">
            <figure><video controls playsInline preload="none" poster={sampleUrl("robot-subject.png")} src={demoUrl("motion.mp4")} aria-label={s("视频交互示意")} /><figcaption>{s("视频：使用文字、首帧或多参考案例；具体输入和规格以当前模型说明为准。")}</figcaption></figure>
            <figure><audio controls preload="none" src={demoUrl("tones.wav")} aria-label={s("音频交互示意")} /><figcaption>{s("音频：打开音频案例后填写工作流要求的提示或文本；参考音频与转写需由你提供。")}</figcaption></figure>
            <figure><DemoModel /><figcaption>{s("3D：几何体 GLB 示意。图片转 3D 案例需提供图片；模型交付和浏览器预览能力分别说明。")}</figcaption></figure>
        </div>}
    </details>;
}

export default function StudioExamplesPage() {
    useStudioTranslation();
    const navigate = useNavigate();
    const hydrated = useCanvasStore((state) => state.hydrated);
    const [busy, setBusy] = useState<string>(), [error, setError] = useState("");
    const opening = useRef<AbortController | undefined>(undefined);
    useEffect(() => () => { const current = opening.current; opening.current = undefined; current?.abort(); }, []);
    const open = async (example: StudioExample) => {
        if (!hydrated || opening.current) return;
        const controller = new AbortController(), signal = controller.signal;
        const address = window.location.href, routeKey = window.history.state?.key;
        const checkCurrentPage = () => { if (window.location.href !== address || window.history.state?.key !== routeKey) controller.abort(); signal.throwIfAborted(); };
        opening.current = controller; setBusy(example.id); setError("");
        try {
            await flushStudioDocuments();
            checkCurrentPage();
            const originals = await Promise.all((example.manualInputs ? [] : example.files || sampleFiles.slice(0, example.references).map(name => `examples/${name}`)).map(async (name) => {
                const response = await fetch(`${import.meta.env.BASE_URL}${name}`, { credentials: "omit", signal });
                if (!response.ok || response.headers.get("content-type")?.split(";")[0] !== "image/png") throw new Error(s("示例图片未能读取，请刷新页面后重试"));
                const blob = await response.blob(), bitmap = await createImageBitmap(blob);
                try { checkCurrentPage(); return { blob, width: bitmap.width, height: bitmap.height }; }
                finally { bitmap.close(); }
            }));
            const nodes: CanvasNodeData[] = [];
            for (const [index, original] of originals.entries()) {
                checkCurrentPage();
                const key = newManagedMediaKey("image");
                await setImageBlob(key, original.blob);
                checkCurrentPage();
                nodes.push({ id: nanoid(), type: CanvasNodeType.Image, title: index ? s("参考 B · 机器人造型") : s("参考 A · 机器人主体"), position: { x: 0, y: index * 420 }, width: 250, height: 250 * original.height / original.width, metadata: { storageKey: key, mimeType: "image/png", bytes: original.blob.size, naturalWidth: original.width, naturalHeight: original.height, status: "success", studioExampleId: example.id } });
            }
            nodes.push({ id: nanoid(), type: CanvasNodeType.Text, title: s("创作描述"), position: { x: example.references ? 320 : 0, y: 0 }, width: 350, height: 300, metadata: { content: example.prompt || example.steps, status: "success", studioExampleId: example.id, ...(example.texts ? { studioExampleTexts: { ...example.texts } } : {}) } });
            checkCurrentPage();
            const id = useCanvasStore.getState().importProject({ title: s("{{p0}} · 案例", {p0: example.title}), nodes, connections: [], viewport: { x: 40, y: 40, k: 0.8 }, backgroundMode: "dots" });
            await flushStudioDocuments();
            checkCurrentPage();
            navigate(`/canvas/${id}?example=${encodeURIComponent(example.id)}`);
        } catch (reason) { if (opening.current === controller) setError(signal.aborted ? s("案例准备已停止，已保存内容保留；未发起生成。") : reason instanceof Error ? reason.message : s("案例尚未打开，请重试")); }
        finally { if (opening.current === controller) { opening.current = undefined; setBusy(undefined); } }
    };
    return <main className="studio-page studio-examples">
        <header className="studio-page-heading"><span className="li-lab">{s("开始创作")}</span><h1>{s("从一个案例开始")}</h1><p>{s("选择创作方向，打开带有描述和参考素材的独立画布。你可以自由修改；确认表单并点击“创建任务”后，才会调用生成服务。")}</p></header>
        {error && <Alert role="alert" type="error" showIcon title={s("案例尚未打开")} description={s(error)} />}
        {busy && <div className="studio-example-preparing studio-card" role="status"><span>{s("正在准备案例：{{name}}", { name: s(workflowExamples.find(example => example.id === busy)?.title || localizedStudioExamples().find(example => example.id === busy)?.title || "创作案例") })}</span><Button onClick={() => opening.current?.abort()}>{s("停止案例准备")}</Button></div>}
        <p className="studio-note">{s("示例图片用于演示输入，不是本次生成效果。模型、规格和参考角色来自当前连接；未连接时也可打开案例画布。")}</p>
        <WorkflowGallery openExample={open} disabled={!hydrated || Boolean(busy)} busy={busy} /><DemoGallery />
        <section className="studio-examples-grid" aria-label={s("预设案例")}>
            {localizedStudioExamples().filter(example => !example.historicalModel).map((example) => {
                const Icon = example.taskType === "text_to_audio" ? AudioLines : example.taskType === "image_to_3d" ? Box : example.taskType.includes("video") ? Clapperboard : Image;
                return <article key={example.id} className="studio-card studio-example-card" data-example-id={example.id}>
                    <div className="studio-example-cover" aria-label={s("案例示意")}>
                        {example.references && !example.manualInputs ? sampleFiles.slice(0, example.references).map((file, index) => <img key={file} src={sampleUrl(file)} alt={s("示例参考 {{p0}}", {p0: index ? "B" : "A"})} loading="lazy" />) : <Icon size={56} strokeWidth={1.2} />}
                        <Tag>{s(taskLabels[example.taskType])}</Tag>
                    </div>
                    <h2>{example.title}</h2><p>{example.description}</p>{example.manualInputs && <Tag>{s("需要上传你的参考素材")}</Tag>}<small>{example.steps}</small>
                    <ExampleAvailability example={example} />
                    <Button aria-label={s("打开{{p0}}案例", {p0: example.title})} icon={<ArrowUpRight size={16} />} disabled={!hydrated || Boolean(busy)} loading={busy === example.id} onClick={() => void open(example)}>{s("打开案例")}</Button>
                </article>;
            })}
        </section>
    </main>;
}
