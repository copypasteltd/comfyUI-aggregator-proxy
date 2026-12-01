import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, App, Button, Checkbox, Drawer, Empty, InputNumber, Modal, Popconfirm, Select, Tag } from "antd";
import { ArrowUpRight, Copy, Download, Plus, Sparkles } from "lucide-react";
import { nanoid } from "nanoid";
import { saveAs } from "file-saver";
import { useStudioTranslation } from "@/i18n/studio";
import { deskStatusNames, deskStatuses, safeDeskUrl } from "@/lib/desk";
import { deskPresetStyles } from "@/lib/desk-presets";
import { exportDeskContent } from "@/services/desk-backup";
import { applyDeskCanvasUpdate, previewDeskCanvasUpdate, deskMediaTargets, deskToCanvas, generateDeskMedia } from "@/services/desk-media";
import { journalList, type Intent } from "@/services/aggregator-journal";
import { jobStatusLabels, subscribeStudioTasks } from "@/services/aggregator-engine";
import { describePreset } from "@/services/api/aggregator/capabilities";
import { firstAllowedPreset } from "@/services/api/aggregator/composer";
import { presetIndexFor, samePublishedModel } from "@/lib/studio-catalog";
import { flushDeskWrites, useDeskStore } from "@/stores/use-desk-store";
import { useStudioStore } from "@/stores/use-studio-store";
import type { CatalogModel, Preset } from "@/services/api/aggregator/types";
import type { DeskIdea, DeskPlan } from "@/services/desk-types";
import { DeskFilePreview, DeskText, DeskTextScope } from "./fields";
import { changeDeskIdea, updateDesk } from "./actions";
import { useDeskRoute, useDeskUi, useDeskFocusReturn } from "./use-desk-ui";

const blankPlan = (idea: DeskIdea): DeskPlan => ({ title: idea.title, body: idea.body, format: "script", coverText: "", coverPrompt: "", images: [], shots: [] });
export function DeskEditor({ onClose }: { onClose?: () => void } = {}) {
    const { s, locale } = useStudioTranslation(), route = useDeskRoute(), data = useDeskStore((state) => state.data), idea = data.ideas.find((item) => item.id === route.ideaId), navigate = useNavigate(), { message } = App.useApp();
    useDeskFocusReturn(Boolean(route.ideaId));
    const [busy, setBusy] = useState(false), active = useRef(false);
    const [preview, setPreview] = useState<Awaited<ReturnType<typeof previewDeskCanvasUpdate>>>(), [updates, setUpdates] = useState<string[]>([]);
    const plan = idea?.plan || (idea ? blankPlan(idea) : undefined), styles = [...data.styles, ...deskPresetStyles(locale)];
    const changePlan = (change: (value: DeskPlan) => void) => { if (idea) void changeDeskIdea(idea.id, (current) => { const next = current.plan || blankPlan(current); change(next); current.plan = next; if (current.status === "idea") current.status = "draft"; }); };
    const openCanvas = async () => {
        if (!idea || active.current) return; active.current = true; setBusy(true);
        try { const id = await deskToCanvas(idea.id); navigate("/canvas/" + id); }
        catch (error) { message.error(s(error instanceof Error ? error.message : "本机保存失败")); }
        finally { active.current = false; setBusy(false); }
    };
    return <DeskTextScope.Provider key={idea?.id} value={"idea:" + (idea?.id || "")}><Drawer getContainer={() => document.querySelector(".md-root") as HTMLElement || document.body} className="desk-drawer desk-editor" size="large" title={idea?.title || s("内容")} open={Boolean(route.ideaId)} onClose={() => void flushDeskWrites().then(onClose || route.closeIdea).catch((error) => message.error(s(error.message)))} extra={<Button icon={<Sparkles size={15} />} onClick={() => useDeskUi.setState({ assistant: true, assistantTask: idea?.plan ? "revise" : "produce" })}>{s(idea?.plan ? "对话改稿" : "智能成稿")}</Button>}>
        {!idea || !plan ? <Empty description={s("请选择内容")} /> : <div className="studio-form">
            <p className="studio-note">{s("只有待发布内容出现在排期中；已发布日期保留。取消排期可返回草稿。")}</p><div className="desk-editor-meta"><label>{s("状态")}<Select aria-label={s("内容状态")} value={idea.status} onChange={(status) => void changeDeskIdea(idea.id, (item) => { item.status = status; if (status === "published") item.publishedAt = new Date().toISOString(); })} options={deskStatuses.map((value) => ({ value, label: s(deskStatusNames[value]) }))} /></label><label>{s("创作语言")}<Select aria-label={s("创作语言")} value={idea.language} onChange={(language) => void changeDeskIdea(idea.id, (item) => { item.language = language; })} options={[{ value: "zh-CN", label: "简体中文" }, { value: "en-US", label: "English" }, { value: "ru-RU", label: "Русский" }]} /></label></div>
            <DeskText fieldId="title" label="标题" value={idea.title} onCommit={(value) => void changeDeskIdea(idea.id, (item) => { item.title = value; })} />
            <DeskText fieldId="body" label="想法" value={idea.body} onCommit={(value) => void changeDeskIdea(idea.id, (item) => { item.body = value; })} multiline />
            <DeskText fieldId="url" label="来源链接" value={idea.url} onCommit={(value) => { try { const url = safeDeskUrl(value); void changeDeskIdea(idea.id, (item) => { item.url = url; }); } catch (error) { message.warning(s((error as Error).message)); } }} />
            {idea.url && <a href={idea.url} target="_blank" rel="noopener noreferrer">{s("打开来源链接")}</a>}
            <DeskText fieldId="platform" label="平台" value={idea.platform} onCommit={(value) => void changeDeskIdea(idea.id, (item) => { item.platform = value; })} />
            <label>{s("风格")}<Select aria-label={s("内容风格")} allowClear value={idea.styleId || undefined} onChange={(styleId) => void changeDeskIdea(idea.id, (item) => { item.styleId = styleId || ""; })} options={styles.map((style) => ({ value: style.id, label: style.name }))} /></label>
            <DeskText fieldId="tags" label="标签" value={idea.tags.join(", ")} onCommit={(value) => void changeDeskIdea(idea.id, (item) => { item.tags = [...new Set(value.split(/[,，]/).map((text) => text.trim()).filter(Boolean))]; })} />
            <label>{s("引用捕捉原件")}<Select mode="multiple" aria-label={s("引用捕捉原件")} value={idea.fileIds} onChange={(fileIds) => void changeDeskIdea(idea.id, item => { item.fileIds = fileIds; })} options={Object.values(data.files).map(file => ({ value: file.id, label: file.name }))} /></label><p className="studio-note">{s("移除引用不会删除原件；完整文件可在捕捉原件中管理。")}</p><div className="desk-original-previews">{idea.fileIds.map((id) => <figure key={id}><DeskFilePreview file={data.files[id]} /><figcaption>{data.files[id]?.name}</figcaption><Button onClick={() => { const file = data.files[id]; if (file) saveAs(file.blob, file.name); }}>{s("另存原件")}</Button></figure>)}</div>
            <div className="desk-section-heading"><h2>{s("正文")}</h2><Select aria-label={s("正文类型")} value={plan.format} onChange={(format) => changePlan((next) => { next.format = format; })} options={[{ value: "script", label: s("脚本") }, { value: "article", label: s("文章") }]} /></div>
            <DeskText fieldId="plan.title" label="正文标题" value={plan.title} onCommit={(value) => changePlan((next) => { next.title = value; })} /><DeskText fieldId="plan.body" label="正文" value={plan.body} onCommit={(value) => changePlan((next) => { next.body = value; })} multiline />
            <DeskText fieldId="plan.coverText" label="封面文字" value={plan.coverText} onCommit={(value) => changePlan((next) => { next.coverText = value; })} /><DeskText fieldId="plan.coverPrompt" label="封面描述" value={plan.coverPrompt} onCommit={(value) => changePlan((next) => { next.coverPrompt = value; })} multiline />
            <div className="desk-section-heading"><h2>{s("配图")}</h2><Button icon={<Plus size={14} />} onClick={() => changePlan((next) => { next.images.push({ id: nanoid(), caption: "", prompt: "" }); })}>{s("添加配图")}</Button></div>
            {plan.images.map((image) => <fieldset className="desk-plan-card" key={image.id}><DeskText fieldId={"plan.images:" + image.id + ":caption"} label="配图说明" value={image.caption} onCommit={(value) => changePlan((next) => { next.images.find((item) => item.id === image.id)!.caption = value; })} /><DeskText fieldId={"plan.images:" + image.id + ":prompt"} label="配图描述" value={image.prompt} onCommit={(value) => changePlan((next) => { next.images.find((item) => item.id === image.id)!.prompt = value; })} multiline /><Button onClick={() => changePlan((next) => { next.images = next.images.filter((item) => item.id !== image.id); })}>{s("删除")}</Button></fieldset>)}
            <div className="desk-section-heading"><h2>{s("分镜")}</h2><Button icon={<Plus size={14} />} onClick={() => changePlan((next) => { next.shots.push({ id: nanoid(), visual: "", voice: "", prompt: "", seconds: 5 }); })}>{s("添加分镜")}</Button></div>
            {plan.shots.map((shot, index) => <fieldset className="desk-plan-card" key={shot.id}><legend>{s("分镜")} {index + 1}</legend><DeskText fieldId={"plan.shots:" + shot.id + ":visual"} label="画面" value={shot.visual} onCommit={(value) => changePlan((next) => { next.shots.find((item) => item.id === shot.id)!.visual = value; })} multiline /><DeskText fieldId={"plan.shots:" + shot.id + ":voice"} label="旁白" value={shot.voice} onCommit={(value) => changePlan((next) => { next.shots.find((item) => item.id === shot.id)!.voice = value; })} multiline /><DeskText fieldId={"plan.shots:" + shot.id + ":prompt"} label="分镜描述" value={shot.prompt} onCommit={(value) => changePlan((next) => { next.shots.find((item) => item.id === shot.id)!.prompt = value; })} multiline /><label>{s("时长（秒）")}<InputNumber aria-label={s("时长（秒）")} min={0.01} value={shot.seconds} onChange={(value) => { if (value && value > 0) changePlan((next) => { next.shots.find((item) => item.id === shot.id)!.seconds = value; }); }} /></label><Button onClick={() => changePlan((next) => { next.shots = next.shots.filter((item) => item.id !== shot.id); })}>{s("删除")}</Button></fieldset>)}
            <div className="studio-actions"><Button type="primary" icon={<Sparkles size={15} />} onClick={() => void flushDeskWrites().then(() => useDeskUi.setState({ media: true })).catch((error) => message.error(s(error.message)))}>{s("生成素材")}</Button><Button icon={<ArrowUpRight size={15} />} loading={busy} onClick={() => void openCanvas()}>{s(idea.projectId ? "在画布继续" : "送到画布")}</Button><Button icon={<Copy size={14} />} onClick={() => void navigator.clipboard.writeText(plan.body).then(() => message.success(s("已复制"))).catch(() => message.warning(s("复制失败，请手工选择正文")))}>{s("复制正文")}</Button><Button icon={<Download size={14} />} onClick={() => void flushDeskWrites().then(async () => { const current = useDeskStore.getState().data; saveAs(await exportDeskContent(current, current.ideas.find((item) => item.id === idea.id)!), "content-package.zip"); }).catch((error) => message.error(s(error.message)))}>{s("导出内容包")}</Button></div>
            {idea.projectId && <><p className="studio-note">{s("画布保留首次复制的快照；后续编辑不会自动覆盖画布。")}</p><Button onClick={() => void previewDeskCanvasUpdate(idea.id).then(value => { setPreview(value); setUpdates(value.changes.filter(item => !item.conflict).map(item => item.role)); }).catch(reason => message.warning(s(reason.message)))}>{s("预览画布更新")}</Button></>}
            <Modal title={s("预览画布更新")} open={Boolean(preview)} onCancel={() => setPreview(undefined)} okText={s("更新选中节点")} onOk={() => { if (preview) void applyDeskCanvasUpdate(preview, updates).then(() => setPreview(undefined)).catch(reason => message.warning(s(reason.message))); }}><p>{s("只更新选中且未被人工修改的关联文字节点，原任务与原件保持原记录。")}</p>{!preview?.changes.length && <p>{s("没有需要更新的节点")}</p>}{preview?.changes.map(change => <section key={change.role}><Checkbox checked={updates.includes(change.role)} disabled={change.conflict} onChange={event => setUpdates(values => event.target.checked ? [...values, change.role] : values.filter(value => value !== change.role))}>{change.title} · {s(change.conflict ? "人工修改已保留" : change.remove ? "删除关联文字节点" : change.add ? "新增文字节点" : "更新文字节点")}</Checkbox><p>{s("当前内容")}: {change.current || "—"}</p><p>{s("建议内容")}: {change.after || "—"}</p></section>)}</Modal>
            {idea.projectId && <p className="studio-note">{s("生成原件在关联画布和素材页读取，内容包不冒充已包含未下载的生成原件。")}</p>}
            <div className="studio-actions"><Button onClick={() => void updateDesk((current) => { const now = new Date().toISOString(); current.ideas.unshift({ ...structuredClone(idea), id: nanoid(), tasks: [], projectId: undefined, status: "idea", createdAt: now, updatedAt: now, scheduledAt: undefined, publishedAt: undefined, canvasSnapshot: undefined }); return current; })}>{s("复制为新灵感")}</Button><Popconfirm title={s("删除这条灵感？")} description={s("可用撤销恢复，原画布和任务保留。")} onConfirm={() => void updateDesk((current) => ({ ...current, ideas: current.ideas.filter((item) => item.id !== idea.id) })).then(route.closeIdea)}><Button danger>{s("删除")}</Button></Popconfirm></div>
        </div>}
    </Drawer></DeskTextScope.Provider>;
}

export function DeskMediaDialog() {
    const { s } = useStudioTranslation(), open = useDeskUi((state) => state.media), route = useDeskRoute(), idea = useDeskStore((state) => state.data.ideas.find((item) => item.id === route.ideaId)), catalog = useStudioStore((state) => state.catalog), client = useStudioStore((state) => state.client), { message } = App.useApp(), navigate = useNavigate();
    const [modelId, setModelId] = useState(""), [selected, setSelected] = useState<string[]>([]), [preset, setPreset] = useState<Preset>(), [confirmed, setConfirmed] = useState<CatalogModel>(), [busy, setBusy] = useState(false), [error, setError] = useState(""), [tasks, setTasks] = useState<Intent[]>([]);
    useDeskFocusReturn(open);
    const [variantId, setVariantId] = useState<string>();
    const [visibleReady, setVisibleReady] = useState(false);
    const mediaTarget = useDeskUi(state => state.mediaTarget);
    const controller = useRef<AbortController | undefined>(undefined), models = catalog?.models.filter((item) => item.task_type === "text_to_image" && !item.unavailable_reason) || [], model = models.find((item) => item.id === modelId), presetIndex = model ? presetIndexFor(model, preset) : -1;
    const targets = idea ? deskMediaTargets(idea) : [], changed = !samePublishedModel(confirmed, model);
    useEffect(() => {
        if (!open) return;
        const exactTarget = mediaTarget?.match(/^(image|shot):(\d+)$/);
        const targetId = exactTarget ? (exactTarget[1] === "image" ? "image:" + idea?.plan?.images[Number(exactTarget[2])]?.id : "shot:" + idea?.plan?.shots[Number(exactTarget[2])]?.id) : mediaTarget;
        setSelected(targetId ? targets.filter(item => item.id === targetId).map(item => item.id) : targets.map((item) => item.id)); setError(""); setVariantId(targetId && idea?.tasks.some(item => item.target === targetId) ? nanoid() : undefined);
        const first = models.find((item) => firstAllowedPreset(item, catalog!.policy) >= 0); setModelId(first?.id || ""); setConfirmed(first); setPreset(first && catalog ? first.usage.presets[firstAllowedPreset(first, catalog.policy)] : undefined);
    }, [open]);
    useEffect(() => {
        if (!open) return;
        const load = () => void journalList("intents").then(setTasks).catch(() => {}); load(); const off = subscribeStudioTasks(load);
        return () => { off(); controller.current?.abort(); };
    }, [open]);
    const run = async () => {
        if (!idea || !model || controller.current || changed) return;
        const active = new AbortController(); controller.current = active; setBusy(true); setError("");
        try { const projectId = await generateDeskMedia(idea.id, model, presetIndex, selected, active.signal, variantId); message.success(s("原任务已保存，可到画布或任务页继续")); useDeskUi.setState({ media: false, mediaTarget: undefined, details: false }); navigate("/canvas/" + projectId); }
        catch (error) { setError(active.signal.aborted ? "已停止，已保存的原请求保留" : error instanceof Error ? error.message : "生成提交未确认"); }
        finally { controller.current = undefined; setBusy(false); }
    };
    return <Modal getContainer={() => document.querySelector(".md-root") as HTMLElement || document.body} className="desk-media-dialog" style={{ top: 16, paddingBottom: 0 }} styles={{ container: { display: "flex", flexDirection: "column", maxHeight: "calc(var(--studio-viewport-height, 100dvh) - 32px)" }, body: { minHeight: 0, overflowY: "auto" }, header: { flexShrink: 0 }, footer: { flexShrink: 0 } }} title={s("生成素材")} open={open} afterOpenChange={setVisibleReady} onCancel={() => { controller.current?.abort(); useDeskUi.setState({ media: false, mediaTarget: undefined }); }} footer={<div className="studio-actions">{busy ? <Button onClick={() => controller.current?.abort()}>{s("停止")}</Button> : <Button onClick={() => useDeskUi.setState({ media: false, mediaTarget: undefined })}>{s("取消")}</Button>}<Button type="primary" loading={busy} disabled={!visibleReady || !client || !catalog?.releaseGuard || !model || presetIndex < 0 || !selected.length || changed} onClick={() => void run()}>{s("提交 {{count}} 项素材任务", { count: selected.length })}</Button></div>}>
        <div className="studio-form">{!client && <Alert type="info" title={s("请先连接媒体服务")} action={<Button onClick={() => navigate("/config")}>{s("连接服务")}</Button>} />}
            <p>{s("只为尚无原任务的素材新建生成；已有任务复用原请求，只读核对未知结果。")}</p>{variantId && <Alert type="warning" title={s("将为选中素材新建独立任务并占用额度；旧版本和未知提交均保留。")} action={<Button onClick={() => setVariantId(undefined)}>{s("返回原任务")}</Button>} />}
            <label>{s("生成模型")}<Select aria-label={s("素材生成模型")} value={modelId || undefined} disabled={busy} onChange={(id) => { const item = models.find((row) => row.id === id); setModelId(id); setConfirmed(item); setPreset(item && catalog ? item.usage.presets[firstAllowedPreset(item, catalog.policy)] : undefined); }} options={models.map((item) => ({ value: item.id, label: item.usage.display_name, disabled: !catalog || firstAllowedPreset(item, catalog.policy) < 0 }))} /></label>
            <label>{s("完整规格")}<Select aria-label={s("素材完整规格")} value={presetIndex >= 0 ? presetIndex : undefined} disabled={busy} onChange={(index) => setPreset(model?.usage.presets[index])} options={model?.usage.presets.map((value, index) => ({ value: index, label: s(describePreset(value)) }))} /></label>
            {changed && model && <Alert type="warning" title={s("这个模型已更新，请核对后继续")} action={<Button disabled={busy} onClick={() => setConfirmed(model)}>{s("确认使用当前模型")}</Button>} />}
            {!targets.length && <Empty description={s("先填写封面、配图或分镜描述")} />}
            {targets.map((target) => { const links = idea?.tasks.filter((item) => item.target === target.id) || [], link = links.at(-1), task = tasks.find((item) => item.id === link?.intentId); return <div className="desk-media-target" key={target.id}><Checkbox disabled={busy || Boolean(variantId)} checked={selected.includes(target.id)} onChange={(event) => setSelected((items) => event.target.checked ? [...items, target.id] : items.filter((id) => id !== target.id))}>{target.title || target.id}</Checkbox><p>{target.prompt}</p>{link && <Tag>{s("版本 {{count}}", { count: links.length })} · {task?.job ? s(jobStatusLabels[task.job.status] || task.job.status) : s("原任务待核对")}</Tag>}{links.length > 0 && <details><summary>{s("历史版本")}</summary>{links.map((version, index) => <section key={version.intentId}><strong>{s("版本 {{count}}", { count: index + 1 })}</strong><p>{version.prompt || s("原描述见已保存请求")}</p><code>{tasks.find(item => item.id === version.intentId)?.job?.id || version.intentId}</code><p>{s(jobStatusLabels[tasks.find(item => item.id === version.intentId)?.job?.status || ""] || "原任务待核对")}</p></section>)}</details>}{link && !busy && <Button onClick={() => { setSelected([target.id]); setVariantId(nanoid()); }}>{s("为此素材创建新版本")}</Button>}</div>; })}
            {error && <Alert type="warning" title={s(error)} />}
        </div>
    </Modal>;
}
