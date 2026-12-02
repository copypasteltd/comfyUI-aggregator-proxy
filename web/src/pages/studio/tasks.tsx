import StudioFilters, { activeFilter } from "@/components/studio-filters";
import { useStudioViewState } from "@/hooks/use-studio-view-state";
import { s, useStudioTranslation, studioLocale } from "@/i18n/studio";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { taskListRefresh } from "@/lib/studio-task-refresh";
import { NavLink, useNavigate } from "react-router-dom";
import { Alert, App, Button, Empty, Input, Pagination, Popconfirm, Select, Tag } from "antd";
import { Download, ExternalLink, RefreshCw, Square } from "lucide-react";
import { saveAs } from "file-saver";
import { useStudioStore } from "@/stores/use-studio-store";
import { cancelIntent, jobStatusLabels, localTasks, lookupIntent, refreshIntent, saveRemoteResult, saveResult, submitIntent, submitPreparedBatch, subscribeStudioTasks } from "@/services/aggregator-engine";
import { batchKey, batchSummary } from "@/services/aggregator-batch";
import type { Intent } from "@/services/aggregator-journal";
import { terminalStatuses, type ContentMetadata, type RemoteJob } from "@/services/api/aggregator/types";
import { taskLabels } from "@/services/api/aggregator/capabilities";
import TaskBackup from "./task-backup";
import { libraryPageSize, pageItems, searchIncludes, taskDescription, taskModel } from "@/lib/studio-library";
import { useCanvasStore } from "@/stores/canvas/use-canvas-store";

export default function TasksPage() {
    useStudioTranslation();
    const { message } = App.useApp();
    const client = useStudioStore((state) => state.client);
    // Previously saved profiles were committed only after a successful catalog
    // check. Reading their journal is already allowed by task-backup; it does
    // not unlock media or establish a remote connection.
    const identity = useStudioStore(state => state.client || state.localIdentity || state.profiles.find(profile => profile.id === state.activeProfileId));
    const releaseGuard = useStudioStore((state) => state.catalog?.releaseGuard);
    const navigate = useNavigate();
    const projects = useCanvasStore((state) => state.projects);
    const [search, setSearch] = useStudioViewState("search", ""), [status, setStatus] = useStudioViewState("status", "all"), [model, setModel] = useStudioViewState("model", "all"), [project, setProject] = useStudioViewState("project", "all"), [period, setPeriod] = useStudioViewState("period", "all"), [page, setPage] = useStudioViewState("page", 1);
    const [groupBy, setGroupBy] = useStudioViewState("groupBy", "none");
    const [tasks, setTasks] = useState<Intent[]>([]);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState<string[]>([]);
    const refresh = useRef<ReturnType<typeof taskListRefresh<Intent>> | undefined>(undefined);
    const load = () => refresh.current?.request();
    useEffect(() => {
        setTasks([]); setError("");
        if (!identity) return;
        const current = taskListRefresh(ids => localTasks(identity, ids), rows => { setTasks(rows); setError(""); }, reason => setError(reason instanceof Error ? reason.message : s("任务读取失败")));
        refresh.current = current; void current.request();
        const unsubscribe = subscribeStudioTasks(change => void current.request(change));
        return () => { unsubscribe(); current.close(); if (refresh.current === current) refresh.current = undefined; };
    }, [identity]);
    const action = async (id: string, work: () => Promise<unknown>) => {
        setBusy((ids) => [...ids, id]);
        try { await work(); }
        catch (reason) { message.error(s(reason instanceof Error ? reason.message : s("操作未完成"))); }
        finally { setBusy((ids) => ids.filter((item) => item !== id)); await load(); }
    };
    const filtered = useMemo(() => tasks.filter((intent) => (status === "all" || (intent.job?.status || intent.stage) === status) && (model === "all" || taskModel(intent) === model) && (project === "all" || intent.projectId === project) && (period === "all" || intent.createdAt >= Date.now() - Number(period) * 86400000) && searchIncludes(search, taskDescription(intent.body), taskModel(intent), intent.job?.id, intent.id)), [tasks, search, status, model, project, period]);
    const groupLabel = (intent: Intent) => groupBy === "model" ? taskModel(intent) : groupBy === "project" ? projects.find((item) => item.id === intent.projectId)?.title || s("未关联画布") : s(jobStatusLabels[intent.job?.status || intent.stage]) || intent.stage;
    const ordered = groupBy === "none" ? filtered : [...filtered].sort((a, b) => groupLabel(a).localeCompare(groupLabel(b)));
    const visible = pageItems(ordered, page);
    const changeFilter = (setter: (value: string) => void) => (value: string) => { setter(value); setPage(1); };
    return <main className="studio-page"><div className="studio-page-heading"><span className="li-lab">{s("我的任务")}</span><h1>{s("创作继续，任务也在继续")}</h1><p>{s("这里保留当前服务与 API Key 的本机提交记录。刷新或重新打开页面后，使用原连接核对任务；浏览器查询中止不代表设备停止。")}</p></div>
        <TaskBackup />
        {!identity ? <section className="studio-card studio-empty"><Empty description={s("连接原服务和 API Key，查看此浏览器的任务")} /><NavLink to="/config" className="studio-primary-link">{s("连接服务")}</NavLink></section> : <>
            <div className="studio-actions"><Button icon={<RefreshCw size={16} />} onClick={() => void load()}>{s("刷新本机记录")}</Button><NavLink to="/task-access" className="studio-inline-link">{s("换Key后接管已知任务")}</NavLink></div>
            {error && <Alert title={s(error)} type="error" showIcon />}
            {!client && <Alert type="info" showIcon title={s("本机任务记录仍保留")} description={s("这里只显示本机最后记录的状态。查询、取消和取件需要恢复原连接，不会自动补发任务。")} />}
            {client && <BatchOverview tasks={tasks} />}
            <StudioFilters active={[
...activeFilter('search', s('搜索任务') + ': ' + search, Boolean(search), () => { setSearch(''); setPage(1); }),
...activeFilter('status', s(jobStatusLabels[status]) || ({ prepared: s('未发送'), unknown: s('原提交待核对') } as Record<string,string>)[status] || status, status !== 'all', () => { setStatus('all'); setPage(1); }),
...activeFilter('model', model, model !== 'all', () => { setModel('all'); setPage(1); }),
...activeFilter('project', projects.find(item => item.id === project)?.title || project, project !== 'all', () => { setProject('all'); setPage(1); }),
...activeFilter('period', s(({ '1': '最近一天', '7': '最近一周', '30': '最近一个月' } as Record<string,string>)[period]), period !== 'all', () => { setPeriod('all'); setPage(1); }),
...activeFilter('group', s(({ status: '按状态分组', model: '按模型分组', project: '按画布分组' } as Record<string,string>)[groupBy]), groupBy !== 'none', () => { setGroupBy('none'); setPage(1); })
]} count={[search, status !== "all", model !== "all", project !== "all", period !== "all", groupBy !== "none"].filter(Boolean).length} reset={() => { setSearch(""); setStatus("all"); setModel("all"); setProject("all"); setPeriod("all"); setGroupBy("none"); setPage(1); }}><Input.Search aria-label={s("搜索任务")} value={search} onChange={(event) => changeFilter(setSearch)(event.target.value)} placeholder={s("搜索任务编号、模型或创作内容")} allowClear /><Select aria-label={s("任务状态")} value={status} onChange={changeFilter(setStatus)} options={[{ value: "all", label: s("全部状态") }, ...[...new Set(tasks.map((item) => item.job?.status || item.stage))].map((value) => ({ value, label: s(jobStatusLabels[value]) || ({ prepared: s("未发送"), unknown: s("原提交待核对") } as Record<string, string>)[value] || value }))]} /><Select aria-label={s("筛选模型")} showSearch value={model} onChange={changeFilter(setModel)} options={[{ value: "all", label: s("全部模型") }, ...[...new Set(tasks.map(taskModel))].map((value) => ({ value, label: value }))]} /><Select aria-label={s("筛选画布")} value={project} onChange={changeFilter(setProject)} options={[{ value: "all", label: s("全部画布") }, ...projects.map((item) => ({ value: item.id, label: item.title }))]} /><Select aria-label={s("任务分组")} value={groupBy} onChange={changeFilter(setGroupBy)} options={[{ value: "none", label: s("按时间展示") }, { value: "status", label: s("按状态分组") }, { value: "model", label: s("按模型分组") }, { value: "project", label: s("按画布分组") }]} /><Select aria-label={s("任务时间")} value={period} onChange={changeFilter(setPeriod)} options={[{ value: "all", label: s("全部时间") }, { value: "1", label: s("最近一天") }, { value: "7", label: s("最近一周") }, { value: "30", label: s("最近一个月") }]} /></StudioFilters>
            <p className="studio-note">{s("找到")}{filtered.length} {s("项本机任务 / 共")}{tasks.length} {s("项。筛选不会删除或重新提交任务。")}</p>
            <div className="studio-task-list">{visible.map((intent, index) => {
                const request = JSON.parse(intent.body);
                const confirmed = !intent.recovered || intent.recoveryVerified === true;
                const terminal = intent.job && terminalStatuses.has(intent.job.status);
                return <Fragment key={intent.id}>{groupBy !== "none" && (index === 0 || groupLabel(visible[index - 1]) !== groupLabel(intent)) && <h2 className="studio-task-group">{groupLabel(intent)}</h2>}<article className="studio-card studio-task-card"><div className="studio-task-heading"><div><span className="li-lab">{s(taskLabels[request.task_type]) || request.task_type}{intent.batch ? s(" · 批次第 {{p0}}/{{p1}} 项", {p0: intent.batch.index + 1, p1: intent.batch.total}) : ""}</span><h2>{request.model}</h2></div><Tag>{!confirmed ? s("备份记录待核对") : intent.job ? s(jobStatusLabels[intent.job.status]) || intent.job.status : intent.stage === "prepared" ? s("已保存，待提交") : s("提交结果待核对")}</Tag></div><code>{intent.job?.id || intent.id}</code><p className="studio-task-summary">{taskDescription(intent.body)}</p><p className="studio-note">{new Date(intent.createdAt).toLocaleString(studioLocale())} · {projects.find((item) => item.id === intent.projectId)?.title || s("未关联本机画布")}</p>
                    {intent.recovered && <p className="studio-note">{s("来自任务清单。")}{intent.job ? confirmed ? s("已核对原任务，云端文件仍按原到期时间保留。") : s("请先查询原任务，再读取产物或请求取消；备份中的状态尚未确认。") : s("尚无任务 ID，请只读核对原提交。未查到时仍保留原记录，不会补发生成。")}</p>}
                    {intent.error && <Alert title={s("操作未确认")} description={intent.error} type="warning" showIcon />}
                    {intent.job?.error && <Alert title={s("任务执行失败{{p0}}", {p0: intent.job.error.code ? ` · ${intent.job.error.code}` : ""})} description={intent.job.error.message || s("请保留原任务编号并联系服务管理员核对")} type="error" showIcon />}
                    <div className="studio-actions">{client && (intent.job ? <Button loading={busy.includes(intent.id)} icon={<RefreshCw size={15} />} onClick={() => void action(intent.id, () => refreshIntent(intent.id))}>{s("查询原任务")}</Button> : !intent.recovered && intent.stage === "prepared" ? <Button disabled={!releaseGuard} title={!releaseGuard ? s("服务未声明发布校验，原请求仍未发送") : undefined} loading={busy.includes(intent.id)} onClick={() => void action(intent.id, () => submitIntent(intent.id))}>{s("提交已保存请求")}</Button> : <Button loading={busy.includes(intent.id)} onClick={() => void action(intent.id, () => lookupIntent(intent.id))}>{s("只读核对原提交")}</Button>)}
                        {intent.projectId && !intent.recovered && <NavLink className="studio-inline-link" to={`/canvas/${intent.projectId}`}><ExternalLink size={14} /> {s("返回画布")}</NavLink>}
                        {client && intent.job?.status === "succeeded" && <Button onClick={() => { const target = projects.find((item) => item.id === intent.projectId)?.id || useCanvasStore.getState().createProject(s("{{p0}} · 再创作", {p0: request.model})); navigate(`/canvas/${target}?reuse=${encodeURIComponent(intent.id)}`); }}>{s("复用参数到新草稿")}</Button>}
                        {client && confirmed && intent.job && !terminal && <Popconfirm title={s("请求取消这项远端任务？")} description={s("以服务端确认的终态为准。")} onConfirm={() => action(intent.id, () => cancelIntent(intent.id))}><Button icon={<Square size={13} />} loading={busy.includes(intent.id)}>{s("请求取消")}</Button></Popconfirm>}
                        {client && confirmed && intent.job?.status === "succeeded" && intent.job.artifacts?.map((artifact) => <Button key={artifact.id} icon={<Download size={15} />} loading={busy.includes(intent.id)} onClick={() => void action(intent.id, async () => {
                            const result = await saveResult(intent.id, artifact.id);
                            const extensions: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm", "audio/wav": "wav", "audio/flac": "flac", "audio/mpeg": "mp3", "audio/ogg": "ogg", "model/gltf-binary": "glb" };
                            saveAs(result.blob, `${artifact.id}.${extensions[result.metadata.media_type] || "bin"}`);
                        })}>{s("校验并保存文件")}</Button>)}
                    </div>{intent.cancelRequested && !terminal && <p className="studio-note">{s("已请求取消，等待服务端确认。")}</p>}
                </article></Fragment>;
            })}</div><div className="studio-pagination"><Pagination current={Math.min(page, Math.max(1, Math.ceil(filtered.length / libraryPageSize)))} pageSize={libraryPageSize} total={filtered.length} onChange={setPage} showSizeChanger={false} hideOnSinglePage /></div>{!filtered.length && <Empty description={tasks.length ? s("没有匹配筛选的任务") : s("此浏览器尚无该连接的画布任务")} />}{client && <ServerHistory />}
        </>}
    </main>;
}

function BatchOverview({ tasks }: { tasks: Intent[] }) {
    useStudioTranslation();
    const { message } = App.useApp();
    const [busy, setBusy] = useState<string[]>([]);
    const [page, setPage] = useState(1);
    const releaseGuard = useStudioStore((state) => state.catalog?.releaseGuard);
    const groups = new Map<string, Intent[]>();
    for (const task of tasks) if (task.batch) { const key = batchKey(task); groups.set(key, [...(groups.get(key) || []), task]); }
    if (!groups.size) return null;
    const labels = { prepared: s("未发送"), unknown: s("结果未知"), active: s("进行中"), succeeded: s("已完成"), failed: s("失败"), cancelled: s("已取消"), expired: s("已过期"), unverified: s("备份待核对") };
    return <section aria-label={s("批次概览")} className="studio-task-list"><h2>{s("批次概览 ·")}{groups.size} {s("批")}</h2>{pageItems([...groups], page).map(([key, items]) => {
        const first = items[0];
        let counts: ReturnType<typeof batchSummary>;
        try { counts = batchSummary(items); }
        catch { return <Alert key={key} type="error" showIcon title={s("批次关联需要核对")} description={s("原记录已保留，未提交批次；请先导出任务清单并逐项核对。")} />; }
        return <article key={key} className="studio-card studio-task-card" aria-label={s("批次 {{p0}}", {p0: first.batch!.id})}><span className="li-lab">{s("批次")}</span><h2>{JSON.parse(first.body).model} · {first.batch!.total} {s("项创作")}</h2><p>{s("已保留")}{items.length}/{first.batch!.total} {s("项记录，各项结果独立保存。")}</p>
            <div className="studio-actions">{Object.entries(counts).filter(([, count]) => count > 0).map(([name, count]) => <Tag key={name}>{labels[name as keyof typeof labels]} {count}</Tag>)}</div>
            {items.length !== first.batch!.total && <p className="studio-note">{s("批次记录不完整，请结合原任务历史核对；不会自动补建缺少的成员。")}</p>}
            {counts.prepared > 0 && <div className="studio-actions"><Button disabled={!releaseGuard} title={!releaseGuard ? s("服务未声明发布校验，原请求仍未发送") : undefined} loading={busy.includes(key)} onClick={() => void (async () => {
                setBusy((values) => [...values, key]);
                try { const count = await submitPreparedBatch(first.batch!.id, first.projectId, first.identity); message.success(s("本次已确认 {{p0}} 项，其他原记录保留", {p0: count})); }
                catch (error) { message.warning(s(error instanceof Error ? error.message : s("批次提交已暂停，原记录保留"))); }
                finally { setBusy((values) => values.filter((value) => value !== key)); }
            })()}>{s("继续提交未发送项（")}{counts.prepared}）</Button></div>}
            <p className="studio-note">{s("未知项请在下方只读核对；继续提交会跳过已发送、终态及备份恢复记录。")}</p>
        </article>;
    })}<div className="studio-pagination"><Pagination aria-label={s("批次分页")} current={Math.min(page, Math.max(1, Math.ceil(groups.size / libraryPageSize)))} total={groups.size} pageSize={libraryPageSize} onChange={setPage} hideOnSinglePage showSizeChanger={false} /></div></section>;
}

function ServerHistory() {
    useStudioTranslation();
    const client = useStudioStore((state) => state.client);
    const [jobs, setJobs] = useState<RemoteJob[]>([]);
    const [cursor, setCursor] = useState<string | null>(null);
    const [loaded, setLoaded] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [metadata, setMetadata] = useState<Record<string, ContentMetadata>>({});
    useEffect(() => { setJobs([]); setCursor(null); setLoaded(false); setMetadata({}); setError(""); }, [client]);
    const action = async (work: () => Promise<void>) => {
        if (busy || !client) return;
        setBusy(true); setError("");
        try { await work(); } catch (reason) { setError(reason instanceof Error ? reason.message : s("服务端历史读取失败")); }
        finally { setBusy(false); }
    };
    const load = async (next?: string) => {
        if (!client) return;
        const { data: page } = await client.jobs(next);
        if (!Array.isArray(page.data) || page.has_more !== (page.next_cursor !== null) || page.data.some((job) => !/^job_[a-f0-9]{32}$/.test(job.id))) throw new Error(s("服务端任务分页格式不受支持"));
        if (useStudioStore.getState().client !== client) return;
        setJobs((old) => [...new Map([...(next ? old : []), ...page.data].map((job) => [job.id, job])).values()]);
        setCursor(page.next_cursor); setLoaded(true);
    };
    return <section style={{ marginTop: 48 }}><span className="li-lab">{s("服务端历史")}</span><h2>{s("读取原服务的任务")}</h2><p className="studio-note">{s("换浏览器后也可查询当前 Key 有权访问的历史。这里仅查询已有任务；没有本机日志时不会补发生成。全局和分渠道队列请使用管理后台。")}</p>
        <Button loading={busy} onClick={() => void action(() => load())}>{s("读取服务端历史")}</Button>
        {error && <Alert title={s(error)} type="warning" showIcon style={{ marginTop: 16 }} />}
        {loaded && !jobs.length && <Empty description={s("该 Key 暂无服务端任务")} />}
        <div className="studio-task-list">{jobs.map((job) => <article key={job.id} className="studio-card studio-task-card"><div className="studio-task-heading"><h3>{job.model}</h3><Tag>{s(jobStatusLabels[job.status]) || job.status}</Tag></div><code>{job.id}</code><p>{s(taskLabels[job.task_type])} · {new Date(job.created_at * 1000).toLocaleString(studioLocale())}</p><Button loading={busy} onClick={() => void action(async () => {
            const { data: current } = await client!.job(job.id);
            if (useStudioStore.getState().client === client) setJobs((values) => values.map((value) => value.id === current.id ? current : value));
        })}>{s("查询任务与产物")}</Button>
            {job.artifacts?.map((artifact) => <div key={artifact.id} style={{ marginTop: 16 }}><Button loading={busy} onClick={() => void action(async () => {
                const value = await client!.metadata(artifact.id);
                if (useStudioStore.getState().client === client) setMetadata((old) => ({ ...old, [artifact.id]: value }));
            })}>{s("查看产物信息")}</Button>{metadata[artifact.id] && <><p>{metadata[artifact.id].media_type} · {(metadata[artifact.id].bytes / 1024 / 1024).toFixed(2)} {s("MiB · 云端保留至")}{new Date(metadata[artifact.id].expires_at * 1000).toLocaleString(studioLocale())}</p><Popconfirm title={s("校验并载入这个原件？")} description={s("会下载上述完整文件，占用浏览器内存与本机存储。完成后可在素材页另存。")} onConfirm={() => action(async () => { await saveRemoteResult(job.id, artifact.id); })}><Button loading={busy}>{s("校验并载入本机")}</Button></Popconfirm></>}</div>)}
            {job.error && <Alert type="error" showIcon title={job.error.code || s("任务执行失败")} description={job.error.message} />}
        </article>)}</div>{cursor && <Button loading={busy} onClick={() => void action(() => load(cursor))}>{s("读取下一页")}</Button>}
    </section>;
}
