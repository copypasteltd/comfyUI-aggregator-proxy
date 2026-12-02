import { nanoid } from "nanoid";
import { GatewayError, blobHash, freezeRequest } from "./api/aggregator/client";
import { presetPolicyReason, validateJob } from "./api/aggregator/capabilities";
import { terminalStatuses, type ApiResult, type CatalogModel, type JobRequest, type RemoteJob } from "./api/aggregator/types";
import { journalGet, journalList, journalPut, prepareIntents, updateIntent, updateUpload, type IdentityRef, type InputUpload, type Intent, type LocalResult } from "./aggregator-journal";
import { MAX_GENERATION_COUNT } from "@/constant/generation";
import { assertBatchMembers } from "./aggregator-batch";
import { assertLocalResult } from "./studio-result-ownership";
import { flushStudioDocuments } from "./studio-persistence";
import { useStudioStore } from "@/stores/use-studio-store";
import { receiveStudioContent, trackStudioUpload } from "./studio-transfer";
import { samePublishedModel } from "@/lib/studio-catalog";
import { canReadTask, sameTaskIdentity, submissionHash, taskAccessReason } from "./studio-task-access";
import { composerSlots, inputKind, normalizeInputFile, validateSlotOriginal, type ComposerSlot } from "./api/aggregator/inputs";
import { mergeTaskChanges, taskChange, type TaskChange } from "./studio-task-events";

const inFlight = new Map<string, Promise<Intent>>();
const controllers = new Map<string, AbortController>();
const listeners = new Set<(change: TaskChange) => void>();
let channel: BroadcastChannel | undefined;
let queued: TaskChange | undefined, broadcast: TaskChange | undefined;
function queueChange(change: TaskChange, local = false) {
    const scheduled = Boolean(queued); queued = queued ? mergeTaskChanges(queued, change) : change;
    if (local) broadcast = broadcast ? mergeTaskChanges(broadcast, change) : change;
    if (scheduled) return;
    queueMicrotask(() => { const current = queued!, remote = broadcast; queued = broadcast = undefined; listeners.forEach(listener => listener(current)); if (remote) channel?.postMessage(remote); });
}
const changed = (change?: Omit<TaskChange, "version">) => queueChange(taskChange(change ? { ...change, version: 1 } : undefined), true);
export const notifyStudioTasksChanged = changed;

export function subscribeStudioTasks(listener: (change: TaskChange) => void) {
    listeners.add(listener);
    if (!channel && globalThis.BroadcastChannel) {
        channel = new BroadcastChannel("comfy-studio-journal");
        channel.onmessage = event => queueChange(taskChange(event.data));
    }
    return () => { listeners.delete(listener); if (!listeners.size) { channel?.close(); channel = undefined; } };
}

function connection(identity?: IdentityRef) {
    const state = useStudioStore.getState();
    if (!state.client || !state.activeProfileId) throw new Error("请先连接生成服务");
    const reference = { profileId: state.activeProfileId, origin: state.client.origin, fingerprint: state.client.fingerprint };
    if (identity && (identity.fingerprint !== reference.fingerprint || identity.origin !== reference.origin)) throw new Error("请使用原服务及原 API Key 恢复这项任务");
    return { client: state.client, identity: reference, catalog: state.catalog };
}

function knownTaskConnection(intent: Intent) {
    const current = connection();
    if (!intent.job || !canReadTask(intent, current.identity)) throw new Error("请使用原连接，或先在接管页核对这项已知任务");
    return current;
}

export async function validateReferenceOriginal(file: Blob, model: CatalogModel, slot?: ComposerSlot): Promise<void> {
    const target = slot || composerSlots(model.usage).find((item) => item.kind === "image");
    if (!target) throw new Error("当前模型没有可用的素材输入槽");
    await validateSlotOriginal(file, target);
}

export async function stageUpload(file: File, model: CatalogModel, slot?: ComposerSlot, signal?: AbortSignal): Promise<InputUpload> {
    const { identity } = connection();
    file = normalizeInputFile(file);
    signal?.throwIfAborted(); await validateReferenceOriginal(file, model, slot); signal?.throwIfAborted();
    const hash = await blobHash(file, { signal });
    signal?.throwIfAborted();
    const record: InputUpload = { version: 1, id: nanoid(), identity, name: file.name, blob: file, kind: slot?.kind || "image", sha256: hash, idempotencyKey: `studio-upload-${nanoid()}`, createdAt: Date.now() };
    await journalPut("uploads", record);
    return record;
}

export async function uploadReference(id: string, signal?: AbortSignal): Promise<InputUpload> {
    const record = await journalGet("uploads", id);
    if (!record || record.version !== 1) throw new Error("找不到原上传记录，未发起新上传");
    const { client } = connection(record.identity);
    return trackStudioUpload(client, record, signal, async (activeSignal, publish) => {
        try {
            const hash = await blobHash(record.blob, { signal: activeSignal, onProgress: (bytes) => publish({ stage: "preparing", bytes }) });
            if ((record.kind || "image") !== inputKind(record.blob.type) || hash !== record.sha256) throw new Error("原素材类型或内容已变化，请保留原上传记录并重新选择素材");
            activeSignal.throwIfAborted();
            if (record.asset) {
                if (record.asset.expires_at * 1000 <= Date.now()) throw new Error("参考素材已过期，请明确选择新的素材再创建任务");
                return record;
            }
            publish({ stage: "upload", bytes: undefined });
            const asset = await client.upload(record.blob, record.name, record.idempotencyKey, record.sha256, activeSignal, record.kind || "image");
            publish({ stage: "confirm", bytes: asset.bytes });
            // A confirmed receipt is preserved even if stopping overlaps its atomic local commit.
            publish({ stage: "saving" });
            const result = await updateUpload(record, (current) => current.asset ? current : { ...current, asset, error: undefined });
            changed({ uploads: [record.id] }); return result;
        } catch (error) {
            const message = activeSignal.aborted ? "本次上传已停止，服务端结果尚未确认。再次明确提交会复用原上传记录及原幂等键，不会撤销已收到的文件。" : error instanceof Error ? error.message : "上传结果未知";
            await updateUpload(record, (current) => current.asset ? current : { ...current, error: message });
            changed({ uploads: [record.id] }); throw error;
        }
    });
}

export async function createIntent(projectId: string, nodeId: string, model: CatalogModel, request: JobRequest, canvas?: Intent["canvas"]): Promise<Intent> {
    return (await createIntentBatch(projectId, model, request, [{ nodeId, canvas }]))[0];
}

export async function createIntentBatch(projectId: string, model: CatalogModel, request: JobRequest, nodes: { nodeId: string; canvas?: Intent["canvas"] }[], batchId?: string): Promise<Intent[]> {
    if (!Number.isSafeInteger(nodes.length) || nodes.length < 1 || nodes.length > MAX_GENERATION_COUNT || new Set(nodes.map((node) => node.nodeId)).size !== nodes.length || nodes.some((node) => !node.nodeId)) throw new Error("请使用画布支持的任务数量及独立节点");
    if (nodes.length > 1 && (!batchId || !/^[A-Za-z0-9_-]+$/.test(batchId))) throw new Error("批次标识无效，未创建任务");
    const { identity, catalog } = connection();
    if (!catalog?.releaseGuard) throw new Error("服务尚未支持画布发布版本校验，已阻止创建任务");
    if (!samePublishedModel(model, catalog.models.find((item) => item.id === model.id))) throw new Error("模型目录已变化，请保留草稿并核对当前发布后再提交");
    const errors = await validateJob(model, request);
    if (errors.length) throw new Error(errors.join("；"));
    const restricted = presetPolicyReason(model, request.parameters as Record<string, string | number | boolean>, catalog.policy);
    if (restricted) throw new Error(restricted);
    await flushStudioDocuments();
    const current = connection(identity);
    if (!current.catalog?.releaseGuard || !samePublishedModel(model, current.catalog.models.find((item) => item.id === model.id))) throw new Error("模型目录已变化，请保留草稿并核对当前发布后再提交");
    const intents: Intent[] = nodes.map(({ nodeId, canvas }, index) => {
        const id = nanoid();
        return { version: 1, id, identity, projectId, nodeId, body: freezeRequest({ ...request, client_request_id: id }), idempotencyKey: `studio-job-${id}`, releaseDigest: model.release.digest, stage: "prepared", activeNodeKey: `${identity.fingerprint}:${projectId}:${nodeId}`, output: { mediaTypes: model.usage.output.media_types, maxBytes: model.usage.output.max_bytes }, createdAt: Date.now(), updatedAt: Date.now(), canvas, ...(nodes.length > 1 ? { batch: { id: batchId!, index, total: nodes.length } } : {}) };
    });
    const saved = await prepareIntents(intents);
    changed({ intents: saved.map(item => item.id) }); return saved;
}

export async function submitPreparedBatch(batchId: string, projectId: string, identity: IdentityRef): Promise<number> {
    connection(identity);
    const tasks = (await localTasks()).filter((intent) => intent.batch?.id === batchId && intent.projectId === projectId);
    if (!tasks.length) throw new Error("找不到当前连接的原批次");
    assertBatchMembers(tasks);
    let confirmed = 0;
    for (const task of tasks.sort((a, b) => a.batch!.index - b.batch!.index)) {
        const current = await journalGet("intents", task.id);
        if (!current || current.job || current.stage !== "prepared" || current.recovered) continue;
        try {
            const result = await submitIntent(current.id);
            if (!result.job) throw new Error("原提交结果仍未知，请单独只读核对");
            confirmed++;
        } catch (error) {
            throw new Error(`批次提交已暂停；已受理项保留，未发送项可稍后继续。${error instanceof Error ? error.message : "原提交结果待核对"}`);
        }
    }
    return confirmed;
}

function nextJobState(intent: Intent, result: ApiResult<RemoteJob>): Intent {
        const request = JSON.parse(intent.body) as JobRequest;
        if (result.data.model !== request.model || result.data.task_type !== request.task_type || intent.job && intent.job.id !== result.data.id) throw new Error("任务归属与原提交不符");
        const confirmed = !intent.recovered || intent.recoveryVerified === true;
        if (confirmed && intent.job && intent.job.updated_revision > result.data.updated_revision) return intent;
        if (confirmed && intent.job && (intent.job.updated_revision === result.data.updated_revision && intent.job.status !== result.data.status || terminalStatuses.has(intent.job.status) && intent.job.status !== result.data.status)) throw new Error("任务状态与已确认终态或版本冲突，原记录已保留");
        const pollIntervalMs = result.retryAt ? Math.max(0, result.retryAt - Date.now()) : intent.pollIntervalMs;
        return { ...intent, job: result.data, ...(intent.recovered ? { recoveryVerified: true } : {}), stage: terminalStatuses.has(result.data.status) ? "terminal" : "accepted", updatedAt: Date.now(), error: undefined, pollPaused: false, pollIntervalMs, retryAt: result.retryAt || (pollIntervalMs ? Date.now() + pollIntervalMs : undefined) };
}

async function applyJob(id: string, result: ApiResult<RemoteJob>): Promise<Intent> {
    const updated = await updateIntent(id, (intent) => nextJobState(intent, result));
    changed({ intents: [updated.id], revisions: { [updated.id]: updated.job?.updated_revision || 0 } }); return updated;
}

export async function taskAccessCandidates(): Promise<Intent[]> {
    const { identity } = connection();
    return (await journalList("intents")).filter((intent) => intent.version === 1 && intent.identity?.origin === identity.origin && !sameTaskIdentity(intent.identity, identity)).sort((a, b) => b.createdAt - a.createdAt);
}

export async function associateKnownTask(original: Intent, signal?: AbortSignal): Promise<Intent> {
    const { client, identity } = connection();
    const reason = taskAccessReason(original, identity);
    if (reason) throw new Error(reason);
    const snapshot = submissionHash(original), jobId = original.job!.id;
    const response = await client.job(jobId, signal);
    const updated = await updateIntent(original.id, (current) => {
        if (signal?.aborted || useStudioStore.getState().client !== client || submissionHash(current) !== snapshot || current.job?.id !== jobId || taskAccessReason(current, identity)) throw new Error("连接或原任务已变化，请重新确认接管");
        const next = nextJobState(current, response);
        return { ...next, readAccess: [...(current.readAccess || []).filter((item) => !sameTaskIdentity(item.identity, identity)), { version: 1, identity, jobId, submissionSha256: snapshot, verifiedAt: Date.now() }] };
    });
    changed({ intents: [updated.id], revisions: { [updated.id]: updated.job?.updated_revision || 0 } }); return updated;
}

export async function removeTaskAccess(original: Intent): Promise<void> {
    const { client, identity } = connection();
    const snapshot = submissionHash(original);
    await updateIntent(original.id, (current) => {
        if (useStudioStore.getState().client !== client || submissionHash(current) !== snapshot || taskAccessReason(current, identity)) throw new Error("连接或原任务已变化，请重新确认解除");
        return { ...current, readAccess: (current.readAccess || []).filter((item) => !sameTaskIdentity(item.identity, identity)) };
    });
    changed({ intents: [original.id] });
}

function singleFlight(id: string, run: (signal: AbortSignal) => Promise<Intent>, external?: AbortSignal): Promise<Intent> {
    const running = inFlight.get(id);
    if (running) return running;
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (external?.aborted) abort(); else external?.addEventListener("abort", abort, { once: true });
    controllers.set(id, controller);
    const promise = run(controller.signal).finally(() => { inFlight.delete(id); controllers.delete(id); external?.removeEventListener("abort", abort); });
    inFlight.set(id, promise); return promise;
}

export function stopLocalWait(id: string) { controllers.get(id)?.abort(); }

async function reconcileSubmission(id: string, signal: AbortSignal): Promise<Intent> {
    const intent = await journalGet("intents", id);
    if (!intent) throw new Error("找不到原提交记录，无法只读核对");
    const { client, catalog } = connection(intent.identity);
    if (intent.job) return intent;
    if (!catalog?.submissionLookup) throw new Error("原服务未提供只读核对能力；原记录已保留，请通过原任务记录确认，不要补发生成");
    try {
        const result = await client.lookupSubmission(intent.body, intent.idempotencyKey, intent.releaseDigest, signal);
        if (result.data.outcome === "found") return await applyJob(id, { ...result, data: result.data.job });
        const unchanged = await updateIntent(id, (value) => value.job ? value : ({ ...value, error: "本次未查到已提交记录；这不能证明任务从未执行，请保留原记录并稍后只读核对。", pollPaused: true, retryAt: undefined, updatedAt: Date.now() }));
        changed({ intents: [id] }); return unchanged;
    } catch (error) {
        await updateIntent(id, (value) => value.job ? value : ({ ...value, error: error instanceof Error ? error.message : "原提交暂时无法核对", pollPaused: true, retryAt: undefined, updatedAt: Date.now() }));
        changed({ intents: [id] }); throw error;
    }
}

export function lookupIntent(id: string, signal?: AbortSignal): Promise<Intent> {
    return singleFlight(id, (activeSignal) => reconcileSubmission(id, activeSignal), signal);
}

export function submitIntent(id: string, signal?: AbortSignal): Promise<Intent> {
    return singleFlight(id, async (activeSignal) => {
        const existing = await journalGet("intents", id);
        if (!existing) throw new Error("任务日志未持久化，已阻止提交");
        const { client } = connection(existing.identity);
        if (existing.job) return existing;
        if (existing.recovered) throw new Error("此记录来自备份且尚无任务ID；已阻止补发生成，请选择只读核对原提交");
        if (existing.stage !== "prepared") return reconcileSubmission(id, activeSignal);
        activeSignal.throwIfAborted();
        if (!connection(existing.identity).catalog?.releaseGuard) throw new Error("服务当前未声明发布校验，原请求仍未发送；恢复该能力后可继续提交");
        // The immutable body and key were committed before this state and before POST.
        // Claim the first send inside the IDB write transaction, including across tabs.
        let claimed = false;
        const intent = await updateIntent(id, (value) => {
            if (value.stage !== "prepared" || value.job || value.recovered) return value;
            claimed = true;
            return { ...value, stage: "submitting", updatedAt: Date.now(), error: undefined };
        });
        if (!claimed) return reconcileSubmission(id, activeSignal);
        changed({ intents: [id] });
        try {
            activeSignal.throwIfAborted();
            const current = connection(existing.identity);
            if (current.client !== client || !current.catalog?.releaseGuard) throw new Error("连接或发布校验声明已变化，原请求尚未发送");
        } catch (error) {
            await updateIntent(id, (value) => value.job || value.stage !== "submitting" ? value : { ...value, stage: "prepared", updatedAt: Date.now() });
            changed({ intents: [id] }); throw error;
        }
        try { return await applyJob(id, await client.createJob(intent.body, intent.idempotencyKey, intent.releaseDigest, activeSignal)); }
        catch (error) {
            await updateIntent(id, (value) => ({ ...value, stage: value.job ? value.stage : "unknown", error: error instanceof Error ? error.message : "提交结果未知，请核对原提交", retryAt: error instanceof GatewayError ? error.retryAt : undefined, updatedAt: Date.now() }));
            changed({ intents: [id] }); throw error;
        }
    }, signal);
}

export function refreshIntent(id: string, signal?: AbortSignal): Promise<Intent> {
    return singleFlight(id, async (activeSignal) => {
        const intent = await journalGet("intents", id);
        if (!intent?.job) throw new Error("尚未确认任务编号，请先核对原提交");
        const { client } = knownTaskConnection(intent);
        try { return await applyJob(id, await client.job(intent.job.id, activeSignal)); }
        catch (error) {
            if (activeSignal.aborted) throw error;
            const retryAt = error instanceof GatewayError && [429, 503].includes(error.status) ? error.retryAt : undefined;
            await updateIntent(id, (value) => ({ ...value, error: error instanceof Error ? error.message : "查询暂不可用", retryAt, pollPaused: !retryAt }));
            changed({ intents: [id] }); throw error;
        }
    }, signal);
}

export const jobStatusLabels: Record<string, string> = {
    admission_pending: "等待准入", queued: "排队中", leased: "已分配设备", preparing: "准备中", submitting: "提交至设备", running: "生成中", collecting: "收集产物", uploading: "上传产物", verifying: "校验产物", reconciling: "核对设备状态", retry_wait: "等待内部恢复", cancel_requested: "等待取消确认", succeeded: "已完成", failed: "失败", cancelled: "已取消", expired: "已过期",
};

export async function cancelIntent(id: string, signal?: AbortSignal): Promise<Intent> {
    const intent = await journalGet("intents", id);
    if (intent?.recovered && !intent.recoveryVerified) throw new Error("请先查询原任务，确认备份中的状态和产物");
    if (!intent?.job) throw new Error("提交归属尚未确认，不能将浏览器中止当成远端取消；请先核对原提交");
    const { client } = knownTaskConnection(intent);
    await updateIntent(id, (value) => ({ ...value, cancelRequested: true, updatedAt: Date.now() }));
    changed({ intents: [id] });
    return applyJob(id, await client.cancel(intent.job.id, signal));
}

export async function saveResult(intentId: string, contentId: string, signal?: AbortSignal): Promise<LocalResult> {
    const intent = await journalGet("intents", intentId);
    if (intent?.recovered && !intent.recoveryVerified) throw new Error("请先查询原任务，确认备份中的状态和产物");
    if (!intent?.job?.artifacts?.some((artifact) => artifact.id === contentId)) throw new Error("产物不属于这项任务，请先刷新任务详情");
    const { client, identity } = knownTaskConnection(intent);
    const id = `studio:${identity.fingerprint}:${contentId}`;
    const existing = await journalGet("results", id);
    if (existing) {
        assertLocalResult(existing, identity, contentId, intent.job!.id);
        if (!intent.output.mediaTypes.includes(existing.metadata.media_type) || existing.metadata.bytes > intent.output.maxBytes) throw new Error("本机产物超过原模型公布范围");
        return existing;
    }
    const metadata = await client.metadata(contentId, signal);
    if (!intent.output.mediaTypes.includes(metadata.media_type) || metadata.bytes > intent.output.maxBytes) throw new Error("产物的媒体类型或大小超过原模型公布范围，未载入浏览器");
    return receiveStudioContent(client, metadata, signal, async (blob) => {
        const result: LocalResult = { version: 1, id, identity, intentId, jobId: intent.job!.id, metadata, blob, savedAt: Date.now() };
        if (useStudioStore.getState().client !== client) throw new Error("连接已变化，未载入其他身份的产物");
        await journalPut("results", result);
        changed({ intents: [intentId], results: [id] }); return result;
    });
}

export async function localTasks(readIdentity?: Pick<IdentityRef, "origin" | "fingerprint">, changedIds?: string[]): Promise<Intent[]> {
    const identity = readIdentity || connection().identity;
    const records = changedIds ? (await Promise.all([...new Set(changedIds)].map(id => journalGet("intents", id)))).filter((value): value is Intent => Boolean(value)) : await journalList("intents");
    const values = records.filter((intent) => canReadTask(intent, identity));
    for (const intent of values) {
        try { const request = JSON.parse(intent.body); if (!request || typeof request.model !== "string" || typeof request.task_type !== "string" || !request.input) throw new Error(); }
        catch { throw new Error("部分任务日志损坏，原记录已保留；请从服务端历史查询已知任务"); }
    }
    return values.sort((a, b) => b.createdAt - a.createdAt);
}

// Server history is authoritative and may predate this browser's submission journal.
// Reading an existing job never constructs a generation intent or sends a generation POST.
export async function saveRemoteResult(jobId: string, contentId: string, signal?: AbortSignal): Promise<LocalResult> {
    const { client, identity } = connection();
    const { data: job } = await client.job(jobId, signal);
    if (job.status !== "succeeded" || !job.artifacts?.some((artifact) => artifact.id === contentId)) throw new Error("此产物不属于已完成的原任务");
    const id = `studio:${identity.fingerprint}:${contentId}`;
    const existing = await journalGet("results", id);
    if (existing) { assertLocalResult(existing, identity, contentId, jobId); return existing; }
    const metadata = await client.metadata(contentId, signal);
    return receiveStudioContent(client, metadata, signal, async (blob) => {
        if (useStudioStore.getState().client !== client) throw new Error("连接已变化，未保存其他身份的产物");
        const result: LocalResult = { version: 1, id, identity, intentId: `remote:${job.id}`, jobId: job.id, metadata, blob, savedAt: Date.now() };
        await journalPut("results", result);
        changed({ results: [id] }); return result;
    });
}
