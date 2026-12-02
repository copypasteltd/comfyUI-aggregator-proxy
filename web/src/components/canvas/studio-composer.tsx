import { taskChangeAffects } from "@/services/studio-task-events";
import { s, useStudioTranslation, studioLocale } from "@/i18n/studio";
import equal from "fast-deep-equal";
import { useEffect, useRef, useState } from "react";
import { NavLink, useSearchParams } from "react-router-dom";
import { Alert, App, Button, Drawer, Input, InputNumber, Select, Switch } from "antd";
import { Sparkles, Upload } from "lucide-react";
import { useStudioStore } from "@/stores/use-studio-store";
import { useStudioComposerStore } from "@/stores/use-studio-composer-store";
import { createIntentBatch, stageUpload, submitIntent, submitPreparedBatch, uploadReference, subscribeStudioTasks, validateReferenceOriginal } from "@/services/aggregator-engine";
import { MAX_GENERATION_COUNT } from "@/constant/generation";
import { journalGet, journalList, type InputUpload } from "@/services/aggregator-journal";
import { describePreset, presetPolicyReason, schemaProperties, taskLabels, validateJob } from "@/services/api/aggregator/capabilities";
import { buildComposerRequest, firstAllowedPreset, suggestComposerModel, type ReferenceChoice } from "@/services/api/aggregator/composer";
import { assetKindLabels, composerSlots, contextReason, inputKind, slotAccepts, structuredInputFields, type ComposerSlot } from "@/services/api/aggregator/inputs";
import type { CatalogModel, JsonObject, Preset, RemoteJob } from "@/services/api/aggregator/types";
import { CanvasNodeType, type CanvasNodeData } from "@/types/canvas";
import { getImageBlob } from "@/services/image-storage";
import { getMediaBlob } from "@/services/file-storage";
import StudioReferencePreview from "./studio-reference-preview";
import { exampleModel, exampleDefaults, resolveExample, localizeStudioExample, studioExamples } from "@/lib/studio-examples";
import { canReadTask } from "@/services/studio-task-access";
import { modelPreferenceKey, useStudioLibraryStore } from "@/stores/use-studio-library-store";
import { presetIndexFor, samePublishedModel } from "@/lib/studio-catalog";
import { composerDraftKey, readComposerDraft, writeComposerDraft, type ComposerFormDraft } from "@/services/composer-drafts";

const fieldLabels: Record<string, string> = { prompt: "创作描述", negative_prompt: "避免出现的内容", seed: "随机种子", strength: "变换强度", fps: "帧率", steps: "采样步数", cfg: "引导强度", guidance: "引导强度", seconds: "时长（秒）", width: "宽度（像素）", height: "高度（像素）", denoise: "重绘强度" };
const textLabels: Record<string, string> = { style: "音乐风格", lyrics: "歌词", abc: "ABC 乐谱", dialogue: "目标对白", s1_text: "说话人 1 的参考转写", s2_text: "说话人 2 的参考转写", speaker_1_transcript: "说话人 1 的参考转写", speaker_2_transcript: "说话人 2 的参考转写" };
function field(name: string, schema: JsonObject, value: unknown, change: (value: unknown) => void, disabled: boolean) {
    const label = s(fieldLabels[name]) || name;
    if (Array.isArray(schema.enum)) return <Select aria-label={label} disabled={disabled} allowClear value={value} onChange={change} options={schema.enum.map((item) => ({ value: item, label: String(item) }))} />;
    if (schema.type === "number" || schema.type === "integer") return <InputNumber aria-label={label} disabled={disabled} value={typeof value === "number" ? value : null} min={schema.minimum as number | undefined} max={schema.maximum as number | undefined} step={schema.type === "integer" ? 1 : typeof schema.multipleOf === "number" ? schema.multipleOf : undefined} precision={schema.type === "integer" ? 0 : undefined} onChange={(number) => change(number ?? undefined)} placeholder={s("留空使用服务默认值")} style={{ width: "100%" }} />;
    if (schema.type === "boolean") return <Switch aria-label={label} disabled={disabled} checked={value === true} onChange={change} />;
    return <Input.TextArea aria-label={label} disabled={disabled} value={String(value || "")} onChange={(event) => change(event.target.value)} maxLength={schema.maxLength as number | undefined} autoSize={{ minRows: name === "prompt" ? 4 : 2 }} />;
}

export default function StudioComposer({ projectId, nodes }: { projectId: string; nodes: CanvasNodeData[] }) {
    useStudioTranslation();
    const { message } = App.useApp();
    const draft = useStudioComposerStore((state) => state.draft);
    const close = useStudioComposerStore((state) => state.close);
    const client = useStudioStore((state) => state.client);
    const catalog = useStudioStore((state) => state.catalog);
    const [modelId, setModelId] = useState("");
    const [selectedPreset, setSelectedPreset] = useState<Preset>();
    const [confirmedModel, setConfirmedModel] = useState<CatalogModel>();
    const [count, setCount] = useState(1);
    const [input, setInput] = useState<JsonObject>({});
    const [parameters, setParameters] = useState<JsonObject>({});
    const [texts, setTexts] = useState<Record<string, string>>({});
    const [parentId, setParentId] = useState("");
    const [parent, setParent] = useState<RemoteJob>();
    const [parentOptions, setParentOptions] = useState<RemoteJob[]>([]);
    const [choices, setChoices] = useState<Record<string, string | undefined>>({});
    const [weights, setWeights] = useState<Record<string, number | undefined>>({});
    const [uploads, setUploads] = useState<InputUpload[]>([]);
    const [canvasSources, setCanvasSources] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const initializedDraft = useRef<string | undefined>(undefined);
    const operation = useRef<AbortController | undefined>(undefined);
    const [savedForm, setSavedForm] = useState<ComposerFormDraft>(), [formReady, setFormReady] = useState("");
    const [initializationAttempt, setInitializationAttempt] = useState(0);
    const restoring = useRef<ComposerFormDraft | undefined>(undefined), submittedDraft = useRef("");
    const formKey = client ? composerDraftKey(client.origin, client.fingerprint, projectId) : "";
    const currentFormKey = useRef(formKey); currentFormKey.current = formKey;
    const draftIdentity = useRef(formKey);
    useEffect(() => {
        let active = true; setSavedForm(undefined);
        if (client) void readComposerDraft(client, projectId).then(value => { if (active) setSavedForm(value); }).catch(reason => { if (active) setError(reason.message); });
        return () => { active = false; };
    }, [formKey]);
    useEffect(() => {
        if (!draft || formReady !== formKey + ":" + draft.id || !client || !formKey || submittedDraft.current === draft.id) return;
        const value: ComposerFormDraft = { version: 1, origin: client.origin, fingerprint: client.fingerprint, projectId, draft, modelId, releaseDigest: confirmedModel?.release.digest, modelUsage: confirmedModel?.usage, preset: selectedPreset, count, input, parameters, texts, parentId, choices, weights, canvasSources, updatedAt: new Date().toISOString() };
        void writeComposerDraft(formKey, value).then(() => { if (currentFormKey.current === formKey) setSavedForm(value); }).catch(() => { if (currentFormKey.current === formKey) setError(s("生成草稿尚未保存，请保留本页")); });
    }, [formKey, draft, formReady, modelId, confirmedModel, selectedPreset, count, input, parameters, texts, parentId, choices, weights, canvasSources]);
    useEffect(() => () => operation.current?.abort(), [client, projectId]);
    const [searchParams, setSearchParams] = useSearchParams();
    const reuse = searchParams.get("reuse");
    const reused = useRef("");
    useEffect(() => {
        if (!reuse || !client || reused.current === reuse) return;
        let active = true;
        void journalGet("intents", reuse).then((intent) => {
            if (!active) return;
            if (!intent || !canReadTask(intent, client) || intent.job?.status !== "succeeded") throw new Error(s("仅能从当前连接已知的成功任务复用参数"));
            reused.current = reuse;
            useStudioComposerStore.getState().open({ position: { x: 120, y: 120 }, sources: nodes.filter((node) => intent.canvas?.sourceIds.includes(node.id)), request: JSON.parse(intent.body), preferredModel: intent.job.model });
            const next = new URLSearchParams(searchParams); next.delete("reuse"); setSearchParams(next, { replace: true });
        }).catch((reason) => { if (active) message.warning(s(reason instanceof Error ? reason.message : s("原参数暂不可读"))); });
        return () => { active = false; };
    }, [reuse, client, nodes, searchParams, setSearchParams, message]);
    useEffect(() => () => close(), [projectId, close]);
    const models = catalog?.models || [];
    const model = models.find((item) => item.id === modelId && item.usage && !item.unavailable_reason);
    const presetIndex = model ? presetIndexFor(model, selectedPreset) : -1;
    const releaseChanged = Boolean(model && !samePublishedModel(confirmedModel, model));
    const sourceNodes = nodes.filter((node) => node.metadata?.storageKey && (node.type === CanvasNodeType.Image || node.type === CanvasNodeType.Video || node.type === CanvasNodeType.Audio || node.metadata.mimeType === "model/gltf-binary"));
    const selectedSources = draft?.sourceIds.map((id) => sourceNodes.find((node) => node.id === id)).filter((node): node is CanvasNodeData => Boolean(node)) || [];
    const nodeMatches = (slot: ComposerSlot, node: CanvasNodeData) => {
        const kind = inputKind(node.metadata?.mimeType || "") || (node.type === CanvasNodeType.Image ? "image" : node.type === CanvasNodeType.Video ? "video" : node.type === CanvasNodeType.Audio ? "audio" : undefined);
        return kind === slot.kind && (!node.metadata?.mimeType || slot.mimeTypes.includes(node.metadata.mimeType));
    };
    const initialChoices = (selected?: CatalogModel) => {
        const used = new Set<string>(), entries: [string, string][] = [];
        for (const slot of selected ? composerSlots(selected.usage).filter((slot) => slot.path !== "input.mask") : []) {
            const source = selectedSources.find((node) => !used.has(node.id) && nodeMatches(slot, node));
            if (source) { used.add(source.id); entries.push([slot.path, `canvas:${source.id}`]); }
        }
        return Object.fromEntries(entries);
    };
    useEffect(() => {
        let active = true;
        const initialize = async () => {
            if (!draft) { initializedDraft.current = undefined; draftIdentity.current = formKey; return; }
            if (draftIdentity.current !== formKey) { draftIdentity.current = formKey; setFormReady(""); close(); return; }
            if (initializedDraft.current === draft.id) return;
            if (!catalog) { setModelId(""); return; }
            const recovered = restoring.current;
            if (recovered?.draft.id === draft.id) {
                const current = models.find(item => item.id === recovered.modelId);
                setModelId(recovered.modelId); setSelectedPreset(recovered.preset); setConfirmedModel(current?.release.digest === recovered.releaseDigest && equal(current?.usage, recovered.modelUsage) ? current : undefined);
                setCount(recovered.count); setInput(recovered.input); setParameters(recovered.parameters); setTexts(recovered.texts); setParentId(recovered.parentId); setParent(undefined); setChoices(recovered.choices); setWeights(recovered.weights); setCanvasSources(recovered.canvasSources);
                setError(s("已恢复本机草稿，请核对当前模型、规格、参考原件和到期时间；尚未上传或生成"));
                initializedDraft.current = draft.id; restoring.current = undefined; setFormReady(formKey + ":" + draft.id); return;
            }
            const imageCount = selectedSources.filter((node) => node.type === CanvasNodeType.Image).length;
            const sourceExample = studioExamples.find((item) => item.id === draft.exampleId);
            const example = sourceExample && { ...localizeStudioExample(sourceExample), prompt: draft.prompt, texts: draft.texts || localizeStudioExample(sourceExample).texts };
            const matching = example && !draft.preferredModel ? await resolveExample(example, catalog) : undefined;
            const suggested = draft.preferredModel ? suggestComposerModel(models, catalog.policy, draft.preferredModel) : example ? matching?.model : draft.taskType ? exampleModel({ taskType: draft.taskType, references: imageCount }, catalog) : suggestComposerModel(models, catalog.policy, undefined, draft.media, imageCount);
            const previous = draft.request;
            const sample = matching?.defaults || (example && suggested ? await exampleDefaults(example, suggested, catalog.policy) : undefined);
            if (!active) return;
            const matched = previous && suggested ? suggested.usage.presets.findIndex((preset) => Object.entries(preset).filter(([name]) => name in schemaProperties(suggested.usage, "parameters")).every(([name, value]) => previous.parameters[name] === value)) : sample?.presetIndex ?? (suggested ? firstAllowedPreset(suggested, catalog.policy) : -1);
            const copiedInput = previous ? Object.fromEntries(Object.entries(previous.input).filter(([name]) => !structuredInputFields.includes(name))) : { prompt: draft.prompt };
            const fixed = suggested?.usage.presets[matched] || {};
            setModelId(suggested?.id || ""); setSelectedPreset(suggested?.usage.presets[matched]); setConfirmedModel(suggested); setCount(1); setInput(copiedInput); setParameters(previous ? Object.fromEntries(Object.entries(previous.parameters).filter(([name]) => name !== "n" && !(name in fixed))) : sample?.parameters || {}); setTexts(previous?.input.texts as Record<string, string> || draft.texts || example?.texts || {}); setParentId(""); setParent(undefined); setChoices(initialChoices(suggested)); setCanvasSources({}); setWeights({}); setError(matching?.reason ? s(matching.reason) + (matching.issues?.length ? " · " + matching.issues.join("；") : "") : previous && matched < 0 ? s("原任务的规格已不在当前目录，请重新选择合法规格") : sample?.usesCurrentSpecification ? s("历史规格与当前目录不同，已选当前可用规格，请核对后再提交。") + (sample.changedParameters.length ? " " + s("未沿用的历史参数：{{fields}}。原始值仍可在案例中查看。", { fields: sample.changedParameters.join(", ") }) : "") : "");
            initializedDraft.current = draft.id;
            setFormReady(formKey + ":" + draft.id);
        };
        void initialize().catch(reason => { if (active) setError(reason instanceof Error ? reason.message : s("案例参数暂时无法核对，请重试")); });
        return () => { active = false; };
    // Initialize once per explicit creation, after a restoring catalog becomes available.
    // A later catalog refresh must not replace the user's model, prompt or references.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [draft?.id, catalog, formKey, initializationAttempt]);
    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                const [records, tasks] = await Promise.all([journalList("uploads"), journalList("intents")]);
                if (active) {
                    setUploads(records.filter((item) => item.version === 1 && item.identity.fingerprint === client?.fingerprint && item.identity.origin === client?.origin));
                    setParentOptions(tasks.filter((item) => item.identity.fingerprint === client?.fingerprint && item.identity.origin === client?.origin && item.job?.status === "succeeded").map((item) => item.job!));
                }
            } catch (reason) { if (active) setError(reason instanceof Error ? reason.message : s("无法读取原素材记录")); }
        };
        void load(); const off = subscribeStudioTasks(change => { if (taskChangeAffects(change, "intents") || taskChangeAffects(change, "uploads")) void load(); });
        return () => { active = false; off(); };
    }, [client]);
    const act = async (work: (signal: AbortSignal) => Promise<void>) => {
        if (busy || operation.current) return;
        const controller = new AbortController(); operation.current = controller;
        setBusy(true); setError("");
        try { await work(controller.signal); }
        catch (reason) { setError(controller.signal.aborted || reason instanceof DOMException && reason.name === "AbortError" ? s("本次操作已停止，已有原件和记录保留。上传未确认时，再次明确提交会使用原记录与原幂等键。") : reason instanceof Error ? reason.message : s("操作未完成")); }
        finally { if (operation.current === controller) operation.current = undefined; setBusy(false); }
    };
    const chooseFile = (path: string, file: File) => act(async (signal) => {
        if (!model) throw new Error(s("请先选择模型"));
        const slot = composerSlots(model.usage).find((item) => item.path === path);
        if (!slot) throw new Error(s("当前模型的输入槽已变化，请重新选择"));
        const record = await stageUpload(file, model, slot, signal);
        setUploads((items) => [...items.filter((item) => item.id !== record.id), record]); setChoices((items) => ({ ...items, [path]: `upload:${record.id}` }));
    });
    const verifyParent = async (signal?: AbortSignal) => {
        if (!model || !client || !/^job_[a-f0-9]{32}$/.test(parentId.trim())) throw new Error(s("请填写有效的父任务编号"));
        const result = await client.job(parentId.trim(), signal);
        if (useStudioStore.getState().client?.fingerprint !== client.fingerprint) throw new Error(s("连接已切换，请重新核对父任务"));
        const reason = contextReason(model, result.data);
        if (reason) throw new Error(reason);
        setParent(result.data);
        return result.data.id;
    };
    const submit = () => act(async (signal) => {
        if (!model || !draft || !client) throw new Error(s("请先连接服务并选择模型"));
        if (formReady !== formKey + ":" + draft.id) throw new Error(s("正在核对当前案例参数…"));
        if (releaseChanged || presetIndex < 0) throw new Error(s("请核对当前模型发布及完整规格后再提交，填写内容已保留"));
        if (!Number.isSafeInteger(count) || count < 1 || count > MAX_GENERATION_COUNT) throw new Error(s("请选择画布支持的任务数量"));
        const restriction = catalog && presetPolicyReason(model, model.usage.presets[presetIndex], catalog.policy);
        if (restriction) throw new Error(restriction);
        const fingerprint = client.fingerprint;
        const assertConnection = () => {
            signal.throwIfAborted();
            const current = useStudioStore.getState();
            if (current.client !== client) throw new Error(s("连接已切换，请使用原连接继续"));
            if (!current.catalog?.releaseGuard || !samePublishedModel(model, current.catalog.models.find((item) => item.id === model.id))) throw new Error(s("服务目录已更新。草稿与已上传素材保留，请核对当前模型后再次明确提交"));
        };
        assertConnection();
        const allowed = schemaProperties(model.usage, "input");
        const values = Object.fromEntries(Object.entries(input).filter(([key]) => key in allowed && !structuredInputFields.includes(key)));
        const slots = composerSlots(model.usage);
        const acceptedParameters = Object.fromEntries(Object.entries(parameters).filter(([name]) => name in schemaProperties(model.usage, "parameters") && !(name in (selectedPreset || {}))));
        const acceptedTexts = Object.fromEntries(Object.entries(texts).filter(([name]) => model.usage.text_slots?.some((slot) => slot.name === name)));
        const parentJobId = model.usage.context?.required ? parentId.trim() : undefined;
        // Validate the full form before any remote upload. Temporary IDs are only
        // local bindings for the schema; createJob always receives real asset IDs.
        const previewReferences = Object.fromEntries(slots.filter((slot) => choices[slot.path]).map((slot, index) => [slot.path, { assetId: `asset_preflight_${index}`, weight: weights[slot.path] }]));
        const issues = await validateJob(model, buildComposerRequest(model, presetIndex, { input: values, parameters: acceptedParameters, references: previewReferences, texts: acceptedTexts, parentJobId }));
        if (issues.length) throw new Error(issues.join("；"));
        if (model.usage.context?.required) await verifyParent(signal);
        const staged: Record<string, InputUpload> = {};
        const sourceIds = new Set(draft.sourceIds.filter((id) => nodes.some((node) => node.id === id && node.type === CanvasNodeType.Text)));
        // Stage and verify every selected original before uploading the first one.
        for (const slot of slots) {
            assertConnection();
            const selected = choices[slot.path];
            if (!selected) continue;
            let record: InputUpload | undefined;
            if (selected.startsWith("canvas:")) {
                const source = sourceNodes.find((node) => node.id === selected.slice(7) && nodeMatches(slot, node));
                const blob = source?.metadata?.storageKey ? await (source.type === CanvasNodeType.Image ? getImageBlob(source.metadata.storageKey) : getMediaBlob(source.metadata.storageKey)) : null;
                if (!blob) throw new Error(s("所选画布素材的本机原件不可读取，请重新选择"));
                record = await stageUpload(new File([blob], source!.title || "reference", { type: blob.type }), model, slot, signal);
                sourceIds.add(source!.id);
                setCanvasSources((items) => ({ ...items, [record!.id]: source!.id }));
                setUploads((items) => [...items.filter((item) => item.id !== record!.id), record!]);
                setChoices((items) => ({ ...items, [slot.path]: `upload:${record!.id}` }));
            } else if (selected.startsWith("upload:")) {
                record = uploads.find((item) => item.id === selected.slice(7));
                if (record && canvasSources[record.id]) sourceIds.add(canvasSources[record.id]);
                if (record && !slotAccepts(slot, record.blob, record.kind || "image")) throw new Error(s("{{p0}}的素材类型或大小不符合当前槽位", {p0: slot.label}));
                if (record) await validateReferenceOriginal(record.blob, model, slot);
            }
            if (!record) throw new Error(s("找不到所选素材记录，请重新选择"));
            if (record.identity.fingerprint !== fingerprint || record.identity.origin !== client.origin) throw new Error(s("所选素材属于其他连接，请重新选择"));
            if (record.asset && record.asset.expires_at * 1000 <= Date.now()) throw new Error(s("所选素材已过期，请明确选择新的素材"));
            staged[slot.path] = record;
        }
        const references: Record<string, ReferenceChoice | undefined> = {};
        for (const slot of slots) {
            assertConnection();
            const record = staged[slot.path];
            if (!record) continue;
            const uploaded = await uploadReference(record.id, signal);
            if (!uploaded.asset) throw new Error(s("参考素材上传尚未确认"));
            references[slot.path] = { assetId: uploaded.asset.id, weight: weights[slot.path] };
        }
        assertConnection();
        const request = buildComposerRequest(model, presetIndex, { input: values, parameters: acceptedParameters, references, texts: acceptedTexts, parentJobId });
        const entries = Array.from({ length: count }, (_, index) => {
            const node: CanvasNodeData = { id: index ? `${draft.id}-${index}` : draft.id, type: "studio:task", title: model.usage.display_name + (count > 1 ? ` · ${index + 1}/${count}` : ""), position: { x: draft.position.x + index % 3 * 380, y: draft.position.y + Math.floor(index / 3) * 300 }, width: 340, height: 260, metadata: { model: model.id, prompt: String(request.input.prompt || ""), status: "loading" } };
            return { nodeId: node.id, canvas: { node, sourceIds: [...sourceIds] } };
        });
        const intents = await createIntentBatch(projectId, model, request, entries, draft.id);
        submittedDraft.current = draft.id;
        await writeComposerDraft(formKey, null); setSavedForm(undefined);
        if (signal.aborted) { close(); message.info(s(s("已停止发送。原请求已保存在任务页，尚未创建远端任务；后续可明确提交已保存请求。"))); return; }
        void useStudioLibraryStore.getState().usedModel(modelPreferenceKey(client, model.id));
        close();
        try { if (count > 1) await submitPreparedBatch(draft.id, projectId, intents[0].identity); else await submitIntent(intents[0].id); message.success(count > 1 ? s("批次已提交，可在任务页逐项查看") : s("任务已受理，可以离开画布，稍后继续查看")); }
        catch (reason) { message.warning(s(reason instanceof Error ? reason.message : s("提交结果待核对；原提交记录已保留"))); }
    });
    const inputProperties = model ? schemaProperties(model.usage, "input") : {};
    const parameterProperties = model ? schemaProperties(model.usage, "parameters") : {};
    const fixedFields = Object.keys(model?.usage.presets[presetIndex] || {});
    const preset = model?.usage.presets[presetIndex];
    const presetRestriction = model && preset && catalog ? presetPolicyReason(model, preset, catalog.policy) : undefined;
    const selectedCanvasIds = new Set(Object.values(choices).filter((value) => value?.startsWith("canvas:")).map((value) => value!.slice(7)));
    const unusedSources = selectedSources.filter((node) => !selectedCanvasIds.has(node.id) && !Object.values(choices).some((value) => value?.startsWith("upload:") && canvasSources[value.slice(7)] === node.id));
    const initializing = Boolean(draft && formReady !== formKey + ":" + draft.id);
    return <>{!draft && savedForm && savedForm.projectId === projectId && savedForm.origin === client?.origin && savedForm.fingerprint === client?.fingerprint && <Button className="studio-restore-draft" onClick={() => { restoring.current = savedForm; useStudioComposerStore.setState({ draft: savedForm.draft }); }}>{s("恢复生成草稿")}</Button>}<Drawer open={Boolean(draft)} onClose={() => !busy && close()} title={<span><Sparkles size={17} /> {s("新建创作")}</span>} size="large" extra={<Button disabled={busy} onClick={() => void useStudioStore.getState().refreshCatalog()}>{s("刷新模型目录")}</Button>} className="studio-composer" destroyOnHidden={false} footer={<div className="studio-actions">{busy ? <Button onClick={() => operation.current?.abort()}>{s("停止本次操作")}</Button> : <Button onClick={close}>{s("关闭")}</Button>}<Button type="primary" icon={<Sparkles size={16} />} loading={busy} disabled={initializing || !model || !preset || releaseChanged || Boolean(presetRestriction) || !catalog?.releaseGuard} onClick={() => void submit()}>{s("提交")}{count} {s("项生成任务")}</Button></div>}>
        {!client ? <Alert showIcon type="info" title={s("连接你的生成服务")} description={<NavLink to="/config" onClick={close}>{s("填写地址及业务 API Key 后开始创作")}</NavLink>} /> : initializing ? <div className="studio-form" role="status">{s("正在核对当前案例参数…")}{error && <Alert type="error" title={s("操作尚未完成")} description={<>{s(error)}<p>{s("可在此重试校验；如服务模型已更新，请刷新模型目录。已有输入仍保留。")}</p></>} action={<Button onClick={() => { setError(""); setInitializationAttempt(value => value + 1); }}>{s("重试案例校验")}</Button>} />}</div> : <div className="studio-form">
            {!catalog?.releaseGuard && <Alert showIcon type="warning" title={s("当前服务仅可查看模型")} description={s("该 API 未声明提交所需的发布校验能力，请连接已支持此能力的原服务。")} />}
            {error && <Alert type="error" showIcon title={s("操作尚未完成")} description={s(error)} />}
            {draft?.request && <Alert type="info" showIcon title={s("已复制为新草稿，尚未提交")} description={s("已复制原文字与参数。请核对当前规格、参考原件与父任务；旧上传编号不会直接重用。")} />}
            <label>{s("模型")}<Select aria-label={s("生成模型")} showSearch optionFilterProp="label" value={modelId || undefined} onChange={(id) => { const selected = models.find((item) => item.id === id); setModelId(id); setConfirmedModel(selected); setSelectedPreset(selected && catalog ? selected.usage.presets[firstAllowedPreset(selected, catalog.policy)] : undefined); setParameters({}); setTexts({}); setParentId(""); setParent(undefined); setChoices(initialChoices(selected)); setWeights({}); setError(""); }} disabled={busy} options={models.map((item) => { const blocked = !item.unavailable_reason && catalog && firstAllowedPreset(item, catalog.policy) < 0; return { value: item.id, disabled: Boolean(item.unavailable_reason || blocked), label: s("{{p0}} · {{p1}}{{p2}}", {p0: s(taskLabels[item.task_type]), p1: item.usage?.display_name || item.id, p2: blocked ? " · 当前 Key 无可用规格" : ""}) }; })} /></label>
            {!model && <Alert type="info" showIcon title={s("请选择可用模型")} description={s("当前创作类型没有已授权的可用规格时，可以选择其他模型，或返回模型页刷新目录。")} />}
            {model && <>
                {releaseChanged && <Alert type="warning" showIcon title={s("这个模型已更新，请核对后继续")} description={<><p>{s("填写的文字、参考和原规格已保留。请检查当前输入要求和完整规格；服务不再接受的旧字段不会发送。")}</p>{selectedPreset && <p>{s("原选择：")}{describePreset(selectedPreset)}{presetIndex < 0 ? s("（当前已不提供，请重新选择）") : ""}</p>}<Button disabled={busy} onClick={() => { setConfirmedModel(model); setParent(undefined); }}>{s("确认使用当前模型")}</Button></>} />}
                <p>{model.usage.description}</p>
                <label>{s("完整规格")}<Select aria-label={s("完整规格")} value={preset ? presetIndex : undefined} onChange={(index) => { setSelectedPreset(model.usage.presets[index]); setParameters({}); }} disabled={busy} options={model.usage.presets.map((preset, index) => { const restriction = catalog && presetPolicyReason(model, preset, catalog.policy); return { value: index, disabled: Boolean(restriction), label: `${describePreset(preset)}${restriction ? ` · ${restriction}` : ""}` }; })} /></label>
                {presetRestriction && <Alert type="warning" showIcon title={presetRestriction} description={s("请重新选择当前 Key 获准使用的规格。")} />}
                <label>{s("任务数量")}<InputNumber aria-label={s("任务数量")} value={count} min={1} max={MAX_GENERATION_COUNT} precision={0} disabled={busy} onChange={(value) => setCount(value ?? 1)} style={{ width: "100%" }} /></label>
                {count > 1 && <p className="studio-note">{s("将创建")}{count} {s("项独立任务，分别排队并占用额度；固定种子会重复使用。中途提交未确认时暂停，已受理项继续，未发送项可在任务页继续。")}</p>}
                {Object.entries(inputProperties).filter(([name]) => !structuredInputFields.includes(name)).map(([name, schema]) => <label key={name}>{s(fieldLabels[name]) || (typeof schema.title === "string" ? schema.title : name)}{field(name, schema, input[name], (value) => setInput((values) => ({ ...values, [name]: value })), busy)}{typeof schema.description === "string" && <span className="studio-field-description">{schema.description}</span>}</label>)}
                {(model.usage.text_slots || []).map((slot) => <label key={slot.name}>{s(textLabels[slot.name]) || slot.label}{slot.required ? s(" · 必填") : s(" · 可选")}<Input.TextArea aria-label={s(textLabels[slot.name]) || slot.label} data-studio-text={slot.name} disabled={busy} value={texts[slot.name] || ""} onChange={(event) => setTexts((values) => ({ ...values, [slot.name]: event.target.value }))} autoSize={{ minRows: 3 }} count={{ show: true, max: slot.max_length, strategy: (value) => Array.from(value).length }} /><span className="studio-note">{slot.description}</span></label>)}
                {model.usage.context?.required && <fieldset className="studio-reference-slot" disabled={busy}><legend>{s("续拍父任务 · 必填")}</legend><p>{s("选择原连接中已成功的任务，或填写任务编号。提交前会重新检查上下文是否兼容及到期。")}</p><Select aria-label={s("选择续拍父任务")} allowClear value={parentOptions.some((job) => job.id === parentId) ? parentId : undefined} placeholder={s("选择本机记录中的成功任务")} onChange={(value) => { setParentId(value || ""); setParent(undefined); }} options={parentOptions.filter((job) => !contextReason(model, job)).map((job) => ({ value: job.id, label: `${job.model} · ${job.id}` }))} /><Input aria-label={s("父任务编号")} value={parentId} onChange={(event) => { setParentId(event.target.value); setParent(undefined); }} placeholder="job_…" /><Button disabled={busy || !parentId} onClick={() => void act(async () => { await verifyParent(operation.current?.signal); })}>{s("核对父任务")}</Button>{parent?.id === parentId && <p role="status">{s("父任务兼容，上下文到期时间：")}{new Date(parent.context!.expires_at! * 1000).toLocaleString(studioLocale())}</p>}</fieldset>}
                {selectedSources.length > 0 && <p className="studio-note">{s("所选素材按类型和顺序填入槽位，请检查每项用途。")}{unusedSources.length > 0 && s("其中 {{p0}} 项未加入本次输入。", {p0: unusedSources.length})}</p>}
                {composerSlots(model.usage).map((slot) => {
                    const choice = choices[slot.path];
                    const record = choice?.startsWith("upload:") ? uploads.find((item) => item.id === choice.slice(7)) : undefined;
                    const canvasSource = choice?.startsWith("canvas:") ? sourceNodes.find((node) => node.id === choice.slice(7)) : undefined;
                    const label = slot.label;
                    return <fieldset key={slot.path} data-studio-slot={slot.path} disabled={busy} className="studio-reference-slot"><legend>{label}{slot.required ? s(" · 必填") : s(" · 可选")}</legend><p>{slot.description}</p><p className="studio-note">{s(assetKindLabels[slot.kind])} · {slot.mimeTypes.join("、")} {s("· 最大")}{(slot.maxBytes / 1024 / 1024).toLocaleString(studioLocale())} MiB</p>
                        <Select aria-label={s("{{p0}}选择", {p0: label})} showSearch optionFilterProp="label" allowClear placeholder={s("选择画布素材或已保存的素材")} value={choice} disabled={busy} onChange={(id) => setChoices((items) => ({ ...items, [slot.path]: id }))} options={[{ label: s("画布素材"), options: sourceNodes.filter((node) => nodeMatches(slot, node)).map((node) => ({ value: `canvas:${node.id}`, label: node.title })) }, { label: s("已保存素材"), options: uploads.filter((item) => slotAccepts(slot, item.blob, item.kind || "image")).map((item) => ({ value: `upload:${item.id}`, label: s("{{p0}} · {{p1}}", {p0: item.name, p1: item.asset ? item.asset.expires_at * 1000 > Date.now() ? "已上传" : "已过期" : item.error ? "待核对上传" : "已保存在本机"}), disabled: Boolean(item.asset && item.asset.expires_at * 1000 <= Date.now()) })) }]} style={{ width: "100%" }} />
                        {(canvasSource || record) && <div data-studio-reference-preview={slot.path}><StudioReferencePreview storageKey={canvasSource?.metadata?.storageKey} blob={record?.blob} name={canvasSource?.title || record!.name} identity={client.fingerprint} kind={slot.kind} /></div>}
                        <div className="studio-actions"><label className="studio-upload-button"><Upload size={15} /> {s("选择本机")}{s(assetKindLabels[slot.kind])}<input type="file" aria-label={s("上传{{p0}}", {p0: label})} accept={[...slot.mimeTypes, ...(slot.kind === "model" ? [".glb"] : [])].join(",")} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void chooseFile(slot.path, file); }} /></label></div>
                        {choice && !canvasSource && !record && <Alert type="warning" title={s("草稿参考原件不可读取，请重新选择")} />}
                        {record?.asset && record.asset.expires_at * 1000 <= Date.now() && <Alert type="warning" title={s("草稿参考已到期，请明确选择新原件")} />}
                        {record?.error && <p role="status">{record.error}{s("。再次明确提交会使用原上传记录和原幂等键，核实服务返回的回执。")}</p>}
                        {slot.weightSupported && <label>{s("权重")}<InputNumber value={weights[slot.path]} onChange={(value) => setWeights((items) => ({ ...items, [slot.path]: value ?? undefined }))} /></label>}
                    </fieldset>;
                })}
                <details className="studio-advanced"><summary>{s("高级参数与随机种子")}</summary><div>{Object.entries(parameterProperties).filter(([name]) => name !== "n" && !fixedFields.includes(name)).map(([name, schema]) => <label key={name}>{s(fieldLabels[name]) || (typeof schema.title === "string" ? schema.title : name)}{field(name, schema, parameters[name], (value) => setParameters((values) => ({ ...values, [name]: value })), busy)}<span className="studio-field-description">{model.usage.parameter_details.find((item) => item.path === `parameters.${name}`)?.description || (typeof schema.description === "string" ? schema.description : "")} {s("· 默认：")}{String(model.usage.defaults[name] ?? schema.default ?? s("按服务说明"))}{schema.minimum !== undefined ? s(" · 最小 {{p0}}", {p0: schema.minimum}) : ""}{schema.maximum !== undefined ? s(" · 最大 {{p0}}", {p0: schema.maximum}) : ""}</span></label>)}</div></details>
                <div className="studio-note">{model.usage.output.audio_policy && <p>{s("声音策略：")}{model.usage.output.audio_policy.description}</p>}{model.usage.context?.produces && <p>{s("此模型可产出续拍上下文，成功后可供兼容模型在")}{model.usage.context.retention_seconds / 3600} {s("小时内使用。")}</p>}{model.usage.notes.map((note) => <p key={note}>{note}</p>)}<p>{s("生成完成后的云端素材保留")}{model.usage.output_retention_seconds / 3600} {s("小时；存入本机的副本独立保留。每项使用相同输入与完整规格，结果独立保留。")}</p></div>
            </>}
        </div>}
    </Drawer></>;
}
