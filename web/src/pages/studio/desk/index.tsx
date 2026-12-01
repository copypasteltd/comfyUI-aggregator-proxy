import { lazy, memo, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, App, Button, Checkbox, Drawer, Empty, Input, Modal, Pagination, Select, Tag } from "antd";
import { ArrowDown, ArrowUp, BookOpen, CalendarDays, Check, Download, Grip, Lightbulb, List, Plus, Search, Settings2, Sparkles, Star, Undo2, Upload } from "lucide-react";
import { nanoid } from "nanoid";
import { saveAs } from "file-saver";
import { InfiniteCanvas } from "@/components/canvas/infinite-canvas";
import { useStudioTranslation, formatStudioDate } from "@/i18n/studio";
import { deskSectionNames, deskStatusNames, emptyDesk, newDeskIdea, relatedDeskIdeas, safeDeskUrl } from "@/lib/desk";
import { flushDeskWrites, useDeskStore } from "@/stores/use-desk-store";
import { useCanvasStore } from "@/stores/canvas/use-canvas-store";
import { exportDeskBackup, mergeDeskBackup, readDeskBackup } from "@/services/desk-backup";
import { inputKind, normalizeInputFile } from "@/services/api/aggregator/inputs";
import { blobHash } from "@/services/api/aggregator/client";
import type { DeskDocument, DeskFile, DeskIdea, DeskSection } from "@/services/desk-types";
const DeskAssistant = lazy(() => import("./assistant").then(module => ({ default: module.DeskAssistant })));
const WriterSettings = lazy(() => import("./assistant").then(module => ({ default: module.WriterSettings })));
const DeskInsights = lazy(() => import("./planning").then(module => ({ default: module.DeskInsights })));
const DeskSchedule = lazy(() => import("./planning").then(module => ({ default: module.DeskSchedule })));
const DeskStyles = lazy(() => import("./planning").then(module => ({ default: module.DeskStyles })));
const DeskEditor = lazy(() => import("./idea-editor").then(module => ({ default: module.DeskEditor })));
const DeskMediaDialog = lazy(() => import("./idea-editor").then(module => ({ default: module.DeskMediaDialog })));
import { DeskText, DeskFilePreview } from "./fields";
import { updateDesk } from "./actions";
import { DeskOriginals } from "./originals";
import { libraryPageSize, pageItems } from "@/lib/studio-library";
import { deskViews, useDeskRoute, useDeskUi, useDeskFocusReturn } from "./use-desk-ui";
import "./desk.css";


const IdeaCard = memo(function IdeaCard({ idea, scatter = false, index = 0, scale = 1 }: { idea: DeskIdea; scatter?: boolean; index?: number; scale?: number }) {
    const { s } = useStudioTranslation(), route = useDeskRoute(), file = useDeskStore((state) => state.data.files[idea.fileIds[0]]);
    const angle = index * 2.39996, radius = 100 + Math.sqrt(index + 1) * 160;
    const original = idea.position || { x: Math.round(Math.cos(angle) * radius), y: Math.round(Math.sin(angle) * radius) };
    const [position, setPosition] = useState(original), drag = useRef<{ x: number; y: number; initial: typeof original } | undefined>(undefined);
    useEffect(() => setPosition(original), [idea.position?.x, idea.position?.y, index]);
    return <article className={`desk-idea-card desk-kind-${idea.kind}${idea.pinned ? " is-pinned" : ""}`} data-desk-idea={idea.id} data-node-id={scatter ? "desk:" + idea.id : undefined} style={scatter ? { position: "absolute", left: position.x, top: position.y, width: 250 } : undefined}>
        <div className="desk-card-heading"><Tag>{s(deskStatusNames[idea.status])}</Tag><div className="studio-actions">
            {scatter && <button type="button" className="desk-icon-button desk-drag" aria-label={s("移动灵感")} onPointerDown={(event) => { event.stopPropagation(); event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY, initial: position }; }} onPointerMove={(event) => { if (!drag.current) return; event.stopPropagation(); setPosition({ x: drag.current.initial.x + (event.clientX - drag.current.x) / scale, y: drag.current.initial.y + (event.clientY - drag.current.y) / scale }); }} onPointerUp={(event) => { if (!drag.current) return; event.stopPropagation(); drag.current = undefined; void updateDesk((current) => { const item = current.ideas.find((row) => row.id === idea.id); if (item) item.position = position; return current; }); }} onPointerCancel={() => { drag.current = undefined; setPosition(original); }} onKeyDown={(event) => { const move: Record<string, [number, number]> = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }; if (move[event.key]) { event.preventDefault(); const delta = move[event.key]; void updateDesk((current) => { const item = current.ideas.find((row) => row.id === idea.id); if (item) item.position = { x: position.x + delta[0], y: position.y + delta[1] }; return current; }); } }}><Grip size={16} /></button>}
            <button type="button" className="desk-icon-button" aria-label={s(idea.pinned ? "取消置顶" : "置顶")} aria-pressed={idea.pinned} onClick={() => void updateDesk((current) => { const item = current.ideas.find((row) => row.id === idea.id); if (item) item.pinned = !item.pinned; return current; })}><Star size={16} fill={idea.pinned ? "currentColor" : "none"} /></button></div></div>
        <button type="button" className="desk-card-open" onClick={() => route.openIdea(idea.id)}><DeskFilePreview file={file} /><h3>{idea.plan?.title || idea.title}</h3><p>{idea.body || idea.plan?.body}</p><div className="desk-tags">{idea.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div><small>{formatStudioDate(idea.updatedAt, { dateStyle: "medium" })}{idea.platform ? " · " + idea.platform : ""}</small></button>
    </article>;
});

function DeskIdeas() {
    const { s } = useStudioTranslation(), data = useDeskStore((state) => state.data), [query, setQuery] = useState(""), ref = useRef<HTMLDivElement>(null);
    const [viewport, setViewport] = useState(data.home.viewport), latest = useRef(viewport), [page, setPage] = useState(1);
    const deferred = useDeferredValue(query);
    const ideas = useMemo(() => { const ranking = new Map((deferred.trim() ? relatedDeskIdeas(data.ideas, deferred) : []).map((id, index) => [id, index])); return data.ideas.filter(idea => !deferred.trim() || ranking.has(idea.id)).sort((a, b) => Number(b.pinned) - Number(a.pinned) || (deferred.trim() ? ranking.get(a.id)! - ranking.get(b.id)! : b.createdAt.localeCompare(a.createdAt))); }, [data.ideas, deferred]);
    useEffect(() => setPage(1), [deferred]);
    const saveView = () => { if (latest.current !== data.home.viewport) void updateDesk((current) => ({ ...current, home: { ...current.home, viewport: latest.current } }), false); };
    useEffect(() => { setViewport(data.home.viewport); latest.current = data.home.viewport; }, [data.home.viewport]);
    return <section className="desk-ideas"><div className="desk-section-heading"><h2>{s("灵感")} <span>{data.ideas.length}</span></h2><div className="studio-actions"><Input prefix={<Search size={15} />} aria-label={s("搜索灵感、标签或正文")} placeholder={s("搜索灵感、标签或正文")} value={query} onChange={(event) => setQuery(event.target.value)} allowClear /><Button aria-pressed={data.home.view === "scatter"} onClick={() => void updateDesk((current) => ({ ...current, home: { ...current.home, view: current.home.view === "scatter" ? "feed" : "scatter" } }))}>{s(data.home.view === "scatter" ? "信息流" : "散落视图")}</Button></div></div>
        {query && <p className="studio-note">{s("相关灵感")} · {s("按关键词关联")}</p>}
        {!ideas.length ? <div className="desk-empty"><Lightbulb size={34} /><Empty description={s(query ? "没有匹配内容" : "开始记录你的第一个灵感")} /><Button type="primary" onClick={() => useDeskUi.setState({ capture: true })}>{s("新建灵感")}</Button></div> : data.home.view === "feed" ? <div><div className="desk-card-grid">{pageItems(ideas, page).map((idea) => <IdeaCard key={idea.id} idea={idea} />)}</div><Pagination current={Math.min(page, Math.max(1, Math.ceil(ideas.length / libraryPageSize)))} total={ideas.length} pageSize={libraryPageSize} showSizeChanger={false} hideOnSinglePage onChange={setPage} /></div> : <div className="desk-scatter" onWheel={() => requestAnimationFrame(saveView)} onPointerUpCapture={() => requestAnimationFrame(saveView)} onBlur={saveView}><InfiniteCanvas containerRef={ref} viewport={viewport} tool="select" backgroundMode="dots" onViewportChange={(next) => { latest.current = next; setViewport(next); }}>{ideas.map((idea, index) => <IdeaCard key={idea.id} idea={idea} scatter index={index} scale={viewport.k} />)}</InfiniteCanvas><Button className="desk-scatter-reset" onClick={() => { const next = emptyDesk().home.viewport; latest.current = next; setViewport(next); void updateDesk((current) => ({ ...current, home: { ...current.home, viewport: next } }), false); }}>{s("重置视图")}</Button></div>}
    </section>;
}

function DeskCapture({ compact = false }: { compact?: boolean }) {
    const { s, locale } = useStudioTranslation(), { message } = App.useApp(), [body, setBody] = useState(""), [title, setTitle] = useState(""), [kind, setKind] = useState<DeskIdea["kind"]>("note"), [url, setUrl] = useState(""), [tags, setTags] = useState(""), [files, setFiles] = useState<File[]>([]), [busy, setBusy] = useState(false);
    const controller = useRef<AbortController | undefined>(undefined);
    useEffect(() => () => controller.current?.abort(), []);
    const save = async () => {
        if (controller.current) return;
        const active = new AbortController(); controller.current = active; setBusy(true);
        try {
            const link = safeDeskUrl(url), text = title.trim() || body.trim().split(/\r?\n/)[0] || (link ? new URL(link).hostname : files[0]?.name);
            if (!text) throw new Error("输入不能为空");
            const idea = newDeskIdea(text, locale, body), originals: Record<string, DeskFile> = {};
            idea.kind = files.length ? "media" : kind; idea.url = link; idea.tags = [...new Set(tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean))];
            for (const original of files) { const file = normalizeInputFile(original); if (!inputKind(file.type) || !file.size) throw new Error("不支持的素材类型"); active.signal.throwIfAborted(); const id = nanoid(), sha256 = await blobHash(file, { signal: active.signal }); originals[id] = { id, name: file.name, blob: file, mime: file.type, bytes: file.size, sha256 }; idea.fileIds.push(id); }
            active.signal.throwIfAborted();
            await useDeskStore.getState().update((current) => ({ ...current, ideas: [idea, ...current.ideas], files: { ...current.files, ...originals } }));
            setBody(""); setTitle(""); setUrl(""); setTags(""); setFiles([]); useDeskUi.setState({ capture: false }); message.success(s("操作已保存"));
        } catch (error) { message.error(s(active.signal.aborted ? "已停止，原内容保留" : error instanceof Error ? error.message : "本机保存失败")); }
        finally { controller.current = undefined; setBusy(false); }
    };
    return <form className={`desk-capture${compact ? " is-compact" : ""}`} onSubmit={(event) => { event.preventDefault(); void save(); }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); setFiles((current) => [...current, ...event.dataTransfer.files]); }}>
        {!compact && <><label>{s("标题")}<Input aria-label={s("灵感标题")} value={title} onChange={(event) => setTitle(event.target.value)} disabled={busy} /></label><Select aria-label={s("灵感类型")} value={kind} disabled={busy} onChange={setKind} options={[{ value: "note", label: s("笔记") }, { value: "quote", label: s("金句") }, { value: "link", label: s("链接") }]} /></>}
        <Input.TextArea aria-label={s("记下一个灵感…")} placeholder={s("记下一个灵感…")} value={body} onChange={(event) => setBody(event.target.value)} autoSize={{ minRows: compact ? 2 : 4 }} disabled={busy} />
        {!compact && <><label>{s("来源链接")}<Input aria-label={s("来源链接")} type="url" value={url} onChange={(event) => setUrl(event.target.value)} disabled={busy} placeholder="https://" /></label><label>{s("标签")}<Input aria-label={s("标签")} value={tags} onChange={(event) => setTags(event.target.value)} placeholder={s("用逗号分隔")} disabled={busy} /></label></>}
        <div className="desk-capture-footer"><label className="desk-file-action"><Upload size={16} /> {s("本机文件")}<input type="file" multiple disabled={busy} accept="image/*,video/*,audio/*,.glb" onChange={(event) => { setFiles([...event.target.files || []]); event.target.value = ""; }} /></label><span>{files.map((file) => file.name).join(" · ")}</span><Button type="primary" htmlType="submit" icon={<Plus size={16} />} loading={busy}>{s("记下灵感")}</Button>{busy && <Button onClick={() => controller.current?.abort()}>{s("停止")}</Button>}</div>
    </form>;
}

function CustomizeHome() {
    const { s } = useStudioTranslation(), home = useDeskStore((state) => state.data.home), open = useDeskUi((state) => state.customize);
    useDeskFocusReturn(open);
    const move = (index: number, delta: number) => void updateDesk((current) => { const sections = [...current.home.sections]; [sections[index], sections[index + delta]] = [sections[index + delta], sections[index]]; current.home.sections = sections; return current; });
    return <Drawer className="desk-drawer" title={s("自定义首页")} open={open} onClose={() => useDeskUi.setState({ customize: false })}><div className="studio-form"><DeskText scopeId="home" fieldId="title" label="首页标题" value={home.title} onCommit={(title) => void updateDesk((current) => ({ ...current, home: { ...current.home, title } }))} /><DeskText scopeId="home" fieldId="subtitle" label="首页简介" value={home.subtitle} onCommit={(subtitle) => void updateDesk((current) => ({ ...current, home: { ...current.home, subtitle } }))} multiline /><h3>{s("显示区块")}</h3>{home.sections.map((key, index) => <div className="desk-layout-row" key={key}><Checkbox checked={!home.hidden.includes(key)} onChange={(event) => void updateDesk((current) => ({ ...current, home: { ...current.home, hidden: event.target.checked ? current.home.hidden.filter((item) => item !== key) : [...new Set([...current.home.hidden, key])] } }))}>{s(deskSectionNames[key])}</Checkbox><Button aria-label={s("向上移动")} disabled={index === 0} icon={<ArrowUp size={15} />} onClick={() => move(index, -1)} /><Button aria-label={s("向下移动")} disabled={index === home.sections.length - 1} icon={<ArrowDown size={15} />} onClick={() => move(index, 1)} /></div>)}<Button onClick={() => void updateDesk((current) => ({ ...current, home: emptyDesk().home }))}>{s("重置布局")}</Button></div></Drawer>;
}

export default function DeskPage() {
    const { s } = useStudioTranslation(), store = useDeskStore(), route = useDeskRoute(), navigate = useNavigate(), projects = useCanvasStore((state) => state.projects), { message } = App.useApp();
    const capture = useDeskUi((state) => state.capture), assistant = useDeskUi(state => state.assistant), settings = useDeskUi(state => state.settings), media = useDeskUi(state => state.media), busy = useRef(false);
    const [originalsOpen, setOriginalsOpen] = useState(false), [backupPreview, setBackupPreview] = useState<DeskDocument>(), [applyLayout, setApplyLayout] = useState(true);
    useEffect(() => { void store.hydrate(); }, [store.hydrate]);
    const scheduled = store.data.ideas.filter((idea) => idea.scheduledAt && idea.status === "ready").sort((a, b) => a.scheduledAt!.localeCompare(b.scheduledAt!));
    const names = { home: "灵感中心", content: "内容", schedule: "排期", insights: "复盘", styles: "风格" };
    const sections: Record<DeskSection, React.ReactNode> = {
        capture: <DeskCapture compact />,
        ideas: <DeskIdeas />,
        canvases: <section className="studio-card"><div className="desk-section-heading"><h2>{s("最近画布")}</h2><Button onClick={() => navigate("/canvas")}>{s("查看全部")}</Button></div><div className="desk-recent-projects">{projects.slice(0, 4).map((project) => <button key={project.id} onClick={() => navigate("/canvas/" + project.id)}><BookOpen size={20} /><strong>{project.title}</strong><small>{formatStudioDate(project.updatedAt, { dateStyle: "medium" })}</small></button>)}</div></section>,
        schedule: <section className="studio-card desk-next"><CalendarDays size={24} /><h2>{s("下一条发布")}</h2>{scheduled[0] ? <button className="desk-text-button" onClick={() => route.openIdea(scheduled[0].id)}><strong>{scheduled[0].title}</strong><p>{formatStudioDate(scheduled[0].scheduledAt!)} · {scheduled[0].platform}</p></button> : <p>{s("暂无排期")}</p>}<Button onClick={() => route.setView("schedule")}>{s("安排发布")}</Button></section>,
        summary: <section className="desk-metrics">{(["idea", "draft", "ready", "published"] as const).map((status) => <div key={status}><span>{s(deskStatusNames[status])}</span><strong>{store.data.ideas.filter((idea) => idea.status === status).length}</strong></div>)}</section>,
    };
    if (!store.hydrated) return <main className="studio-page"><h1>{s("灵感中心")}</h1>{store.error ? <Alert type="error" title={s(store.error)} action={<Button onClick={() => void store.reload().catch(() => {})}>{s("重试读取")}</Button>} /> : <p role="status">{s("本机工作台正在读取…")}</p>}</main>;
    return <main className="desk-page"><header className="desk-heading"><div><span className="li-lab">{s("灵感中心")}</span><h1>{store.data.home.title || s("让每个想法，都有下一步。")}</h1><p>{store.data.home.subtitle || s("记录、创作、安排，再从结果里找到新灵感。")}</p></div><div className="studio-actions"><Button aria-label={s("撤销上一步")} disabled={!store.canUndo} icon={<Undo2 size={17} />} onClick={() => void store.undo().catch((error) => message.warning(s(error.message)))} /><Button icon={<Settings2 size={17} />} onClick={() => useDeskUi.setState({ customize: true })}>{s("自定义首页")}</Button><Button type="primary" icon={<Plus size={16} />} onClick={() => useDeskUi.setState({ capture: true })}>{s("新建灵感")}</Button></div></header>
        <div className="desk-workspaces"><nav aria-label={s("自媒体工作区")}>{deskViews.map((view) => <button type="button" key={view} className={view === route.view ? "active" : ""} aria-current={view === route.view ? "page" : undefined} onClick={() => route.setView(view)}>{s(names[view])}</button>)}</nav><Button icon={<Sparkles size={16} />} onClick={() => useDeskUi.setState({ assistant: true, assistantTask: route.ideaId ? "produce" : "assist" })}>{s("创作助理")}</Button></div>
        <section className="desk-quick-guide"><details><summary>{s("从灵感到作品")}</summary><ol><li>{s("先记录或手工编辑，无需 Key。")}</li><li>{s("文字 AI 设置用于成稿；连接服务用于媒体生成，两把 Key 独立。")}</li><li>{s("先审核创作计划，再送到画布或明确生成素材。示例输入不会自动生成。")}</li><li>{s("工作台和画布分别导出备份；云端期限不影响本机原件。")}</li></ol><Button onClick={() => navigate("/library")}>{s("浏览创作案例")}</Button><Button onClick={() => useDeskUi.setState({ settings: true })}>{s("文字 AI 设置")}</Button></details></section>{store.error && <Alert type="error" title={s("本机保存失败")} description={s(store.error)} showIcon />}
        <Suspense fallback={<p role="status">{s("正在打开工作区…")}</p>}>{route.view === "home" ? <div className="desk-home-sections">{store.data.home.sections.filter((key) => !store.data.home.hidden.includes(key)).map((key) => <div className={`desk-section desk-section-${key}`} key={key}>{sections[key]}</div>)}</div> : route.view === "content" ? <DeskContent /> : route.view === "schedule" ? <DeskSchedule /> : route.view === "insights" ? <DeskInsights /> : <DeskStyles />}</Suspense>
        <div className="desk-backup-bar"><Button onClick={() => setOriginalsOpen(true)}>{s("捕捉原件")}</Button><span>{s("只保存在当前浏览器")} · <a href={import.meta.env.BASE_URL + "licenses/dsh-media-desk-MIT.txt"} target="_blank" rel="noopener noreferrer">dsh-media-desk · MIT</a></span><Button icon={<Download size={15} />} onClick={() => { if (busy.current) return; busy.current = true; void flushDeskWrites().then(() => exportDeskBackup(useDeskStore.getState().data)).then((blob) => saveAs(blob, "creative-desk.zip")).catch((error) => message.error(s(error.message))).finally(() => { busy.current = false; }); }}>{s("导出完整备份")}</Button><label className="desk-file-action">{s("导入备份")}<input type="file" accept=".zip,application/zip" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (!file || busy.current) return; busy.current = true; void readDeskBackup(file).then((source) => { setBackupPreview(source); setApplyLayout(true); }).catch((error) => message.error(s(error.message))).finally(() => { busy.current = false; }); }} /></label></div><p className="studio-note desk-backup-note">{s("备份包含工作台和捕捉原件，不包含 API Key。关联画布请另行导出画布 ZIP。")}{s("备份链接会移除查询参数和片段，正文原文保留。")}</p>
        <DeskOriginals open={originalsOpen} close={() => setOriginalsOpen(false)} /><Modal title={s("核对工作台备份")} open={Boolean(backupPreview)} onCancel={() => setBackupPreview(undefined)} okText={s("新增副本")} onOk={() => { if (backupPreview) void store.update(current => mergeDeskBackup(current, backupPreview, { applyLayout })).then(() => setBackupPreview(undefined)).catch(reason => message.error(s(reason.message))); }}><p>{s("完整结构和全部原件已通过校验，确认后新增副本，不覆盖已有作品。")}</p><p>{s("内容 {{ideas}} · 原件 {{files}} · 规则 {{rules}} · 指标 {{metrics}}", { ideas: backupPreview?.ideas.length || 0, files: Object.keys(backupPreview?.files || {}).length, rules: backupPreview?.rules.length || 0, metrics: backupPreview?.metrics.length || 0 })}</p><Checkbox checked={applyLayout} onChange={event => setApplyLayout(event.target.checked)}>{s("同时应用备份中的首页布局")}</Checkbox><p>{s("备份包含工作台和捕捉原件，不包含 API Key。关联画布请另行导出画布 ZIP。")}</p><p>{s("原任务关联仅供核对，不会自动上传或补发生成。")}</p></Modal><Modal title={s("新建灵感")} open={capture} footer={null} destroyOnHidden onCancel={() => useDeskUi.setState({ capture: false })}><DeskCapture /></Modal><CustomizeHome /><Suspense fallback={<p role="status">{s("正在打开工作区…")}</p>}>{route.ideaId && <DeskEditor />}{media && <DeskMediaDialog />}{assistant && <DeskAssistant />}{settings && <WriterSettings />}</Suspense>
    </main>;
}

function DeskContent() {
    const { s } = useStudioTranslation(), data = useDeskStore((state) => state.data), [mode, setMode] = useState("board"), [query, setQuery] = useState("");
    const deferred = useDeferredValue(query), [page, setPage] = useState(1), [pages, setPages] = useState<Record<string, number>>({});
    const ideas = useMemo(() => data.ideas.filter(idea => `${idea.title} ${idea.body} ${idea.plan?.body || ""}`.toLowerCase().includes(deferred.toLowerCase())), [data.ideas, deferred]);
    useEffect(() => { setPage(1); setPages({}); }, [deferred]);
    return <section><div className="studio-controls"><Input aria-label={s("搜索内容")} placeholder={s("搜索内容")} value={query} onChange={(event) => setQuery(event.target.value)} /><Button icon={<List size={15} />} onClick={() => setMode(mode === "board" ? "list" : "board")}>{s(mode === "board" ? "内容列表" : "内容看板")}</Button></div>{mode === "list" ? <div><div className="desk-card-grid">{pageItems(ideas, page).map(idea => <IdeaCard key={idea.id} idea={idea} />)}</div><Pagination current={Math.min(page, Math.max(1, Math.ceil(ideas.length / libraryPageSize)))} total={ideas.length} pageSize={libraryPageSize} hideOnSinglePage showSizeChanger={false} onChange={setPage} /></div> : <div className="desk-kanban">{(["idea", "outline", "draft", "ready", "published"] as const).map((status) => <section key={status} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { const id = event.dataTransfer.getData("text/desk-idea"); if (ideas.some((idea) => idea.id === id)) void updateDesk((current) => { const item = current.ideas.find((idea) => idea.id === id); if (item) { item.status = status; item.updatedAt = new Date().toISOString(); } return current; }); }}><h2>{s(deskStatusNames[status])} <span>{ideas.filter((idea) => idea.status === status).length}</span></h2>{pageItems(ideas.filter(idea => idea.status === status), pages[status] || 1).map((idea) => <div key={idea.id} draggable onDragStart={(event) => event.dataTransfer.setData("text/desk-idea", idea.id)}><IdeaCard idea={idea} /></div>)}<Pagination simple current={Math.min(pages[status] || 1, Math.max(1, Math.ceil(ideas.filter(idea => idea.status === status).length / libraryPageSize)))} total={ideas.filter(idea => idea.status === status).length} pageSize={libraryPageSize} hideOnSinglePage showSizeChanger={false} onChange={value => setPages(current => ({ ...current, [status]: value }))} /></section>)}</div>}</section>;
}
