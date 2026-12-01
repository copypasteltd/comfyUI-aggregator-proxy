import { useEffect, useRef, useState } from "react";
import { Alert, App, Button, Checkbox, Drawer, Input, Popconfirm, Select, Tag } from "antd";
import { Settings2, Sparkles, Square } from "lucide-react";
import { nanoid } from "nanoid";
import { useStudioTranslation } from "@/i18n/studio";
import { useDeskWriterStore } from "@/stores/use-desk-writer-store";
import { flushDeskWrites, useDeskStore } from "@/stores/use-desk-store";
import { callDeskWriter, writingRequest, type WriterResult, type WriterTask } from "@/services/api/desk-writer";
import { deskPresetStyles } from "@/lib/desk-presets";
import { deskPlanReview } from "@/lib/desk-review";
import { deskMetricRows, type DeskMetricScope, emptyDesk } from "@/lib/desk";
import type { DeskPlan } from "@/services/desk-types";
import { useDeskRoute, useDeskUi, useDeskFocusReturn } from "./use-desk-ui";

export function WriterSettings() {
    const { s } = useStudioTranslation(), open = useDeskUi((state) => state.settings), store = useDeskWriterStore(), { message } = App.useApp();
    useDeskFocusReturn(open);
    const [url, setUrl] = useState(""), [model, setModel] = useState(""), [key, setKey] = useState(""), [remember, setRemember] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
    const probe = useRef<AbortController | undefined>(undefined);
    useEffect(() => () => probe.current?.abort(), []);
    useEffect(() => { if (!open) probe.current?.abort(); }, [open]);
    const test = async () => {
        if (probe.current) return;
        const active = new AbortController(); probe.current = active; setBusy(true); setError("");
        try { await callDeskWriter({ url, model, key }, writingRequest("assist", "en-US", undefined, emptyDesk(), "Reply with a short connection confirmation, no rules."), active.signal); message.success(s("文字连接测试通过，尚未保存设置")); }
        catch (reason) { setError(active.signal.aborted ? "已停止，原内容保留" : reason instanceof Error ? reason.message : "文字 AI 请求失败"); }
        finally { probe.current = undefined; setBusy(false); }
    };
    useEffect(() => { void store.hydrate(); }, [store.hydrate]);
    useEffect(() => { if (open && store.hydrated) { setUrl(store.url); setModel(store.model); setKey(store.key); setRemember(store.remember); setError(""); } }, [open, store.hydrated]);
    return <Drawer getContainer={() => document.querySelector(".md-root") as HTMLElement || document.body} className="desk-drawer" title={s("文字 AI 设置")} open={open} onClose={() => useDeskUi.setState({ settings: false })}>
        <form className="studio-form" onSubmit={(event) => { event.preventDefault(); setBusy(true); void store.save({ url, model, key, remember }).then(() => { message.success(s("操作已保存")); useDeskUi.setState({ settings: false }); }).catch((reason) => setError(reason.message)).finally(() => setBusy(false)); }}>
            <p>{s("文字模型单独配置，不会复用媒体 Key。")}</p>
            <label>{s("文字 API 地址")}<Input aria-label={s("文字 API 地址")} value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com/v1" required /></label>
            <label>{s("文字模型")}<Input aria-label={s("文字模型")} value={model} onChange={(event) => setModel(event.target.value)} required /></label>
            <label>{s("文字 API Key")}<Input.Password aria-label={s("文字 API Key")} autoComplete="off" value={key} onChange={(event) => setKey(event.target.value)} required /></label>
            <Checkbox checked={remember} onChange={(event) => setRemember(event.target.checked)}>{s("仅在可信设备保存 Key")}</Checkbox>
            {(error || store.error) && <Alert type="error" title={s(error || store.error)} />}
            <p className="studio-note">{s("保存设置不会发送请求。测试会向填写的文字地址发送一条固定确认消息，可能计费，不包含你的作品。")}</p>
            <div className="studio-actions"><Button type="primary" htmlType="submit" disabled={busy}>{s("保存")}</Button><Popconfirm title={s("测试文字连接？")} description={s("发送固定确认消息，可能计费。不会生成或修改作品。")} onConfirm={() => void test()}><Button disabled={busy || !url || !model || !key}>{s("测试连接")}</Button></Popconfirm>{busy && <Button onClick={() => probe.current?.abort()}>{s("停止")}</Button>}<Button disabled={busy} onClick={() => void store.clear().then(() => { setKey(""); setUrl(""); setModel(""); }).catch((reason) => setError(reason.message))}>{s("移除文字连接")}</Button></div>
        </form>
    </Drawer>;
}

export function DeskAssistant() {
    const { s, locale } = useStudioTranslation(), route = useDeskRoute(), data = useDeskStore((state) => state.data), writer = useDeskWriterStore();
    const open = useDeskUi((state) => state.assistant), assistantTask = useDeskUi((state) => state.assistantTask), assistantPrompt = useDeskUi((state) => state.assistantPrompt), idea = data.ideas.find((item) => item.id === route.ideaId);
    useDeskFocusReturn(open);
    const [instruction, setInstruction] = useState(""), [task, setTask] = useState<WriterTask>("produce"), [busy, setBusy] = useState(false), [error, setError] = useState("");
    const [result, setResult] = useState<{ value: WriterResult; ideaId?: string; updatedAt?: string; task: WriterTask; model: string; revision: number; metrics: string; before?: DeskPlan; instruction: string; metricScope?: DeskMetricScope }>();
    const controller = useRef<AbortController | undefined>(undefined);
    useEffect(() => { if (open) { setTask(assistantTask); setInstruction(assistantPrompt); } }, [open, assistantTask, assistantPrompt]);
    useEffect(() => { void writer.hydrate(); return () => controller.current?.abort(); }, [writer.hydrate]);
    useEffect(() => () => controller.current?.abort(), [route.ideaId]);
    const run = async () => {
        if (controller.current) return;
        if (!writer.url || !writer.key || !writer.model) { useDeskUi.setState({ settings: true }); return; }
        const active = new AbortController(); controller.current = active; setBusy(true); setError(""); setResult(undefined);
        try {
            await flushDeskWrites();
            const current = useDeskStore.getState().data, selected = current.ideas.find((item) => item.id === route.ideaId);
            if (["produce", "revise"].includes(task) && !selected) throw new Error("请选择内容");
            const metricScope = task === "insights" ? useDeskUi.getState().metricScope : undefined;
            const style = [...current.styles, ...deskPresetStyles(locale)].find((item) => item.id === selected?.styleId);
            const value = await callDeskWriter(writer, writingRequest(task, selected?.language || locale, selected, current, instruction, style, metricScope), active.signal);
            active.signal.throwIfAborted();
            setResult({ value, ideaId: selected?.id, updatedAt: selected?.updatedAt, task, model: writer.model, revision: current.revision, metrics: JSON.stringify(deskMetricRows(current.metrics, metricScope)), metricScope, instruction, before: selected?.plan && structuredClone(selected.plan) });
        } catch (reason) { setError(active.signal.aborted ? "已停止，原内容保留" : reason instanceof Error ? reason.message : "文字 AI 请求失败"); }
        finally { if (controller.current === active) controller.current = undefined; setBusy(false); }
    };
    const apply = async () => {
        if (!result) return;
        try {
            await flushDeskWrites();
            await useDeskStore.getState().update((current) => {
                if (result.task === "insights" && JSON.stringify(deskMetricRows(current.metrics, result.metricScope)) !== result.metrics) throw new Error("统计数据已变化，请保留建议并重新复盘");
                const selected = current.ideas.find((item) => item.id === result.ideaId);
                if (result.value.plan || result.value.style && selected) {
                    if (!selected || selected.updatedAt !== result.updatedAt) throw new Error("原内容已修改，请保留建议并重新核对");
                    if (result.value.plan) { selected.plan = structuredClone(result.value.plan); selected.title = result.value.plan.title || selected.title; selected.status = "draft"; selected.aiReview = { model: result.model, task: result.task, sourceRevision: result.revision, sourceUpdatedAt: result.updatedAt || "", appliedAt: new Date().toISOString() }; } selected.updatedAt = new Date().toISOString();
                }
                if (result.value.style) { const id = nanoid(); current.styles.push({ id, ...result.value.style, references: result.instruction }); if (selected) selected.styleId = id; }
                for (const text of result.value.rules || []) current.rules.push({ id: nanoid(), text, enabled: true, source: "AI: " + result.model + " · revision " + result.revision });
                return current;
            });
            setResult(undefined); setError("");
        } catch (reason) { setError(reason instanceof Error ? reason.message : "本机保存失败"); }
    };
    const labels: Record<WriterTask, string> = { produce: "智能成稿", revise: "对话改稿", style: "提炼风格", insights: "复盘建议", assist: "创作助理" };
    return <Drawer getContainer={() => document.querySelector(".md-root") as HTMLElement || document.body} className="desk-drawer desk-assistant" title={<span><Sparkles size={17} /> {s("创作助理")}</span>} open={open} size="large" onClose={() => { controller.current?.abort(); useDeskUi.setState({ assistant: false }); }}>
        <div className="studio-form">
            <div className="studio-actions"><Tag>{idea?.title || s("灵感中心")}</Tag><Button icon={<Settings2 size={15} />} onClick={() => useDeskUi.setState({ settings: true })}>{s("文字 AI 设置")}</Button></div>
            {!writer.key && <Alert type="info" title={s("文字 AI 尚未配置")} description={s("配置后可生成脚本、修改内容、提炼风格和复盘。")} />}
            <label>{s("创作助理")}<Select aria-label={s("创作助理")} value={task} disabled={busy} onChange={setTask} options={Object.entries(labels).map(([value, label]) => ({ value, label: s(label) }))} /></label>
            <label>{s("你的要求")}<Input.TextArea aria-label={s("你的要求")} value={instruction} onChange={(event) => setInstruction(event.target.value)} placeholder={s("例如：把开场写得更直接")} autoSize={{ minRows: 4 }} disabled={busy} /></label>
            <div className="studio-actions"><Button type="primary" icon={<Sparkles size={15} />} loading={busy} onClick={() => void run()}>{s(labels[task])}</Button>{busy && <Button icon={<Square size={14} />} onClick={() => controller.current?.abort()}>{s("停止")}</Button>}</div>
            {error && <Alert type="warning" title={s(error)} />}
            {result && <section className="desk-ai-result"><span className="li-lab">{s("结果待确认")}</span><p>{result.value.reply}</p>
                <p className="studio-note">{s("建议依据版本：{{revision}}", { revision: result.revision })} · {result.model}</p>{result.task === "insights" && <p>{s("复盘范围：{{platform}} · {{from}} — {{to}} · {{basis}}", { platform: result.metricScope?.platform === "all" ? s("全部平台") : result.metricScope?.platform || s("全部平台"), from: result.metricScope?.from || s("全部时间"), to: result.metricScope?.to || s("全部时间"), basis: result.metricScope ? s(({ daily: "当日增量", cumulative: "累计快照", unknown: "口径未知" })[result.metricScope.basis]) : s("全部") })}</p>}
                {result.value.plan && <><Alert type="info" title={s("应用后更新标题与完整创作计划，状态改为草稿；可撤销。")} />{deskPlanReview(result.before, result.value.plan).map(row => <details key={row.key} open={row.changed} className="desk-review-field"><summary>{row.label.match(/^(配图|分镜) \d+$/) ? s(row.label.split(" ")[0]) + " " + row.label.split(" ")[1] : s(row.label)} · {s(row.changed ? "已修改" : "未修改")}</summary><div className="desk-review-columns"><section><strong>{s("原内容")}</strong><p>{row.key.endsWith(":presence") ? s(row.before) || "—" : row.before || "—"}</p></section><section><strong>{s("建议内容")}</strong><p>{row.key.endsWith(":presence") ? s(row.after) || "—" : row.after || "—"}</p></section></div></details>)}</>}
                {result.value.style && <><p>{s("将新增风格并关联当前内容，可撤销。")}</p><h3>{result.value.style.name}</h3><p>{result.value.style.summary}</p><p>{result.value.style.instruction}</p><p>{s("参考正文")}: {result.instruction}</p></>}
                {Boolean(result.value.rules?.length) && <p>{s("将新增并启用以下写作规则，可撤销。")}</p>}{result.value.rules?.map((rule, index) => <p key={index}>{rule}</p>)}
                {result.task === "insights" && JSON.stringify(deskMetricRows(data.metrics, result.metricScope)) !== result.metrics && <Alert type="warning" title={s("统计数据已变化，请保留建议并重新复盘")} />}
                <div className="studio-actions">{(result.value.plan || result.value.style || result.value.rules?.length) ? <Button type="primary" onClick={() => void apply()}>{s("应用建议")}</Button> : null}<Button onClick={() => setResult(undefined)}>{s("保留原内容")}</Button></div>
            </section>}
        </div>
    </Drawer>;
}
