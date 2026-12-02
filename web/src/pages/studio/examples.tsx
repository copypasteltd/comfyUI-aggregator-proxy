import { s, useStudioTranslation, studioLocale } from "@/i18n/studio";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Alert, Button, Tag } from "antd";
import { AudioLines, Box, Clapperboard, Image, ArrowUpRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { nanoid } from "nanoid";
import { exampleModel, localizedStudioExamples, workflowExamples, type StudioExample } from "@/lib/studio-examples";
import { useCopyText } from "@/hooks/use-copy-text";
import { describePreset, taskLabels } from "@/services/api/aggregator/capabilities";
import { firstAllowedPreset } from "@/services/api/aggregator/composer";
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

function WorkflowActions({ id, openExample, disabled }: { id: string; openExample: (example: StudioExample) => Promise<void>; disabled: boolean }) {
    const example = workflowExamples.find(example => example.id === id)!, copyText = useCopyText();
    const reference = { historical_model: example.historicalModel, input: example.references ? { source_image: { file: example.files![0] } } : { prompt: example.prompt }, parameters: example.parameters };
    return <><details className="studio-workflow-inputs"><summary>{s("查看完整历史输入与参数")}</summary><pre>{JSON.stringify(reference, null, 2)}</pre></details><div className="studio-actions">{example.prompt && <Button onClick={() => copyText(example.prompt)}>{s("复制描述")}</Button>}<Button onClick={() => copyText(JSON.stringify(reference, null, 2))}>{s("复制历史参数")}</Button><Button disabled={disabled} onClick={() => void openExample(example)}>{s("用此案例创建画布")}</Button></div></>;
}
function WorkflowGallery({ openExample, disabled }: { openExample: (example: StudioExample) => Promise<void>; disabled: boolean }) {
    const [open, setOpen] = useState(false);
    const url = (file: string) => `${import.meta.env.BASE_URL}workflow-examples/${file}`;
    return <details className="studio-demo-gallery studio-card studio-workflow-gallery" onToggle={event => setOpen(event.currentTarget.open)}>
        <summary>{s("真实工作流案例 · 图片、视频、音频与 3D")}</summary>
        <p className="studio-note">{s("项目自有机器人验收素材，生成于 2026-10-29；用于理解输入和输出。当前可用模型及规格以实时目录为准，打开预览不会发起生成。")}</p>
        {open && <div className="studio-demo-grid">
            <figure><img loading="lazy" src={url("image.png")} alt={s("真实生成的白色机器人")} /><figcaption><b>{s("文生图")}</b><code>comfy-3080-image-lustify-krea2</code><p>{s("输入：机器人产品摄影描述；输出：1024×1024 PNG。")}</p></figcaption><WorkflowActions id="verified-image" openExample={openExample} disabled={disabled} /></figure>
            <figure><video controls playsInline preload="none" src={url("text-video.mp4")} aria-label={s("真实工作流视频案例")} /><figcaption><b>{s("文生视频")}</b><code>comfy-5070-video-h3</code><p>{s("输入：机器人动作描述；输出：512×288 MP4，1.625 秒。")}</p></figcaption><WorkflowActions id="verified-video" openExample={openExample} disabled={disabled} /></figure>
            <figure><audio controls preload="none" src={url("audio.flac")} aria-label={s("真实工作流音乐案例")} /><figcaption><b>{s("Workflow 音乐")}</b><code>comfy-3080-music-yue2</code><p>{s("输入：音乐工作流描述；输出：48 kHz 双声道 FLAC，约 30 秒。")}</p></figcaption><WorkflowActions id="verified-audio" openExample={openExample} disabled={disabled} /></figure>
            <figure><img loading="lazy" src={url("image.png")} alt={s("图片转 3D 的输入参考")} /><DemoModel url={url("mesh-preview.glb")} label={s("加载 3D 案例预览（6.1 MiB）")} /><figcaption><b>{s("图片转 3D")}</b><code>comfy-3080-3d-trellis2</code><p>{s("输入：上方机器人图片；输出：GLB 网格。这里展示简化预览，并非 73.4 MiB 原始文件；不含纹理。")}</p></figcaption><WorkflowActions id="verified-3d" openExample={openExample} disabled={disabled} /></figure>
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
    const catalog = useStudioStore((state) => state.catalog);
    const hydrated = useCanvasStore((state) => state.hydrated);
    const [busy, setBusy] = useState<string>(), [error, setError] = useState("");
    const opening = useRef(false);
    const open = async (example: StudioExample) => {
        if (!hydrated || opening.current) return;
        opening.current = true; setBusy(example.id); setError("");
        try {
            await flushStudioDocuments();
            const originals = await Promise.all((example.manualInputs ? [] : example.files || sampleFiles.slice(0, example.references).map(name => `examples/${name}`)).map(async (name) => {
                const response = await fetch(`${import.meta.env.BASE_URL}${name}`, { credentials: "omit" });
                if (!response.ok || response.headers.get("content-type")?.split(";")[0] !== "image/png") throw new Error(s("示例图片未能读取，请刷新页面后重试"));
                const blob = await response.blob(), bitmap = await createImageBitmap(blob);
                try { return { blob, width: bitmap.width, height: bitmap.height }; }
                finally { bitmap.close(); }
            }));
            const nodes: CanvasNodeData[] = [];
            for (const [index, original] of originals.entries()) {
                const key = newManagedMediaKey("image");
                await setImageBlob(key, original.blob);
                nodes.push({ id: nanoid(), type: CanvasNodeType.Image, title: index ? s("参考 B · 机器人造型") : s("参考 A · 机器人主体"), position: { x: 0, y: index * 420 }, width: 250, height: 250 * original.height / original.width, metadata: { storageKey: key, mimeType: "image/png", bytes: original.blob.size, naturalWidth: original.width, naturalHeight: original.height, status: "success", studioExampleId: example.id } });
            }
            nodes.push({ id: nanoid(), type: CanvasNodeType.Text, title: s("创作描述"), position: { x: example.references ? 320 : 0, y: 0 }, width: 350, height: 300, metadata: { content: example.prompt || example.steps, status: "success", studioExampleId: example.id } });
            const id = useCanvasStore.getState().importProject({ title: s("{{p0}} · 案例", {p0: example.title}), nodes, connections: [], viewport: { x: 40, y: 40, k: 0.8 }, backgroundMode: "dots" });
            await flushStudioDocuments();
            navigate(`/canvas/${id}?example=${encodeURIComponent(example.id)}`);
        } catch (reason) { setError(reason instanceof Error ? reason.message : s("案例尚未打开，请重试")); }
        finally { opening.current = false; setBusy(undefined); }
    };
    return <main className="studio-page studio-examples">
        <header className="studio-page-heading"><span className="li-lab">{s("开始创作")}</span><h1>{s("从一个案例开始")}</h1><p>{s("选择创作方向，打开带有描述和参考素材的独立画布。你可以自由修改；确认表单并点击“创建任务”后，才会调用生成服务。")}</p></header>
        {error && <Alert role="alert" type="error" showIcon title={s("案例尚未打开")} description={s(error)} />}
        <p className="studio-note">{s("示例图片用于演示输入，不是本次生成效果。模型、规格和参考角色来自当前连接；未连接时也可打开案例画布。")}</p>
        <WorkflowGallery openExample={open} disabled={!hydrated || Boolean(busy)} /><DemoGallery />
        <section className="studio-examples-grid" aria-label={s("预设案例")}>
            {localizedStudioExamples().filter(example => !example.historicalModel).map((example) => {
                const model = catalog && exampleModel(example, catalog);
                const Icon = example.taskType === "text_to_audio" ? AudioLines : example.taskType === "image_to_3d" ? Box : example.taskType.includes("video") ? Clapperboard : Image;
                return <article key={example.id} className="studio-card studio-example-card" data-example-id={example.id}>
                    <div className="studio-example-cover" aria-label={s("案例示意")}>
                        {example.references && !example.manualInputs ? sampleFiles.slice(0, example.references).map((file, index) => <img key={file} src={sampleUrl(file)} alt={s("示例参考 {{p0}}", {p0: index ? "B" : "A"})} loading="lazy" />) : <Icon size={56} strokeWidth={1.2} />}
                        <Tag>{s(taskLabels[example.taskType])}</Tag>
                    </div>
                    <h2>{example.title}</h2><p>{example.description}</p>{example.manualInputs && <Tag>{s("需要上传你的参考素材")}</Tag>}<small>{example.steps}</small>
                    <div className="studio-example-availability" role="status">{model && catalog ? <><b>{model.usage.display_name}</b><span>{describePreset(model.usage.presets[firstAllowedPreset(model, catalog.policy)])}</span></> : catalog ? s("当前 Key 未发现匹配模型，仍可打开并编辑画布。") : s("连接服务后，自动匹配已授权模型与合法规格。")}</div>
                    <Button aria-label={s("打开{{p0}}案例", {p0: example.title})} icon={<ArrowUpRight size={16} />} disabled={!hydrated || Boolean(busy)} loading={busy === example.id} onClick={() => void open(example)}>{s("打开案例")}</Button>
                </article>;
            })}
        </section>
    </main>;
}
