import { useMemo, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Alert, Button, Checkbox, Drawer, Empty, Input, Pagination, Select, Tag } from "antd";
import { ArrowUpRight, Box, Image, Music2, RefreshCw, Star, Video } from "lucide-react";
import { describePreset, taskLabels } from "@/services/api/aggregator/capabilities";
import { firstAllowedPreset } from "@/services/api/aggregator/composer";
import type { CatalogModel } from "@/services/api/aggregator/types";
import { assetKindLabels, composerSlots, modelInputSummary } from "@/services/api/aggregator/inputs";
import { useStudioStore } from "@/stores/use-studio-store";
import { useCanvasStore } from "@/stores/canvas/use-canvas-store";
import { modelPreferenceKey, useStudioLibraryStore } from "@/stores/use-studio-library-store";
import { libraryPageSize, pageItems, searchIncludes } from "@/lib/studio-library";

export default function ModelsPage() {
    const navigate = useNavigate();
    const { client, catalog, loading, error, refreshCatalog } = useStudioStore();
    const [search, setSearch] = useState("");
    const [type, setType] = useState("all");
    const [detail, setDetail] = useState<CatalogModel | null>(null);
    const [kind, setKind] = useState("all"), [favoritesOnly, setFavoritesOnly] = useState(false), [sort, setSort] = useState("default"), [page, setPage] = useState(1);
    const library = useStudioLibraryStore();
    const preference = (id: string) => client ? modelPreferenceKey(client, id) : id;
    const models = useMemo(() => (catalog?.models || []).filter((model) => (type === "all" || model.task_type === type)
        && (!favoritesOnly || library.data.favorites[preference(model.id)])
        && (kind === "all" || (kind === "none" ? model.usage && composerSlots(model.usage).length === 0 : model.usage && composerSlots(model.usage).some((slot) => slot.kind === kind)))
        && searchIncludes(search, model.id, model.usage?.display_name, model.usage?.description, model.usage?.tags?.join(" "), model.usage?.presets?.map(describePreset).join(" ")))
        .sort((a, b) => sort === "recent" ? (library.data.recent[preference(b.id)] || 0) - (library.data.recent[preference(a.id)] || 0) : sort === "name" ? (a.usage?.display_name || a.id).localeCompare(b.usage?.display_name || b.id) : 0), [catalog, search, type, kind, favoritesOnly, sort, library.data, client]);
    return <main className="studio-page">
        <div className="studio-page-heading"><span className="li-lab">MODELS & WORKFLOWS</span><h1>找到这次创作的模型</h1><p>规格、素材角色和使用说明来自服务当前发布。选择完整规格组合，保留每个工作流的能力。</p></div>
        {!client ? <section className="studio-card studio-empty"><Empty description="先连接服务，再查看你有权调用的模型" /><NavLink className="studio-primary-link" to="/config">连接服务 <ArrowUpRight size={17} /></NavLink></section> : <>
            <div className="studio-controls"><Input.Search aria-label="搜索模型" placeholder="搜索名称、用途、尺寸或规格" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} allowClear /><Select aria-label="任务类型" value={type} onChange={(value) => { setType(value); setPage(1); }} options={[{ label: "全部类型", value: "all" }, ...Object.entries(taskLabels).map(([value, label]) => ({ value, label }))]} /><Select aria-label="模型参考类型" value={kind} onChange={(value) => { setKind(value); setPage(1); }} options={[{ value: "all", label: "全部参考要求" }, { value: "none", label: "不需媒体参考" }, ...Object.entries(assetKindLabels).map(([value, label]) => ({ value, label: `支持${label}参考` }))]} /><Select aria-label="模型排序" value={sort} onChange={setSort} options={[{ value: "default", label: "服务目录顺序" }, { value: "recent", label: "最近创作优先" }, { value: "name", label: "按名称排序" }]} /><Checkbox checked={favoritesOnly} onChange={(event) => { setFavoritesOnly(event.target.checked); setPage(1); }}>只看收藏</Checkbox><Button icon={<RefreshCw size={16} />} loading={loading} onClick={() => void refreshCatalog()}>刷新</Button></div>
            {error && <Alert title={error} type="error" showIcon />}
            {library.error && <Alert title={library.error} type="warning" showIcon />}
            <p className="studio-note">找到 {models.length} 个模型 · 收藏和最近创作保存在当前浏览器、当前连接下。</p>
            <div className="studio-model-grid">{pageItems(models, page).map((model) => {
                const Icon = model.task_type === "image_to_3d" ? Box : model.task_type.includes("audio") ? Music2 : model.task_type.includes("video") ? Video : Image;
                return <article className="studio-card studio-model-card" key={model.id}>
                    <div className="studio-card-title"><span className="studio-note">{taskLabels[model.task_type]}</span><Button type="text" aria-label={`收藏${model.usage?.display_name || model.id}`} aria-pressed={Boolean(library.data.favorites[preference(model.id)])} icon={<Star size={18} fill={library.data.favorites[preference(model.id)] ? "currentColor" : "none"} />} onClick={() => void library.toggleModel(preference(model.id))} /></div>
                    <button className="studio-card-open" onClick={() => setDetail(model)}>
                    <div className="studio-model-type"><Icon size={22} /><span>{taskLabels[model.task_type] || model.task_type}</span><ArrowUpRight size={17} /></div><h2>{model.usage?.display_name || model.id}</h2><code>{model.id}</code><p>{model.usage?.description || model.unavailable_reason}</p>
                    <div className="studio-model-presets">{model.usage?.presets?.slice(0, 3).map((preset, index) => <span key={index}>{describePreset(preset)}</span>)}</div>
                    {model.unavailable_reason ? <span className="studio-model-warning">{model.unavailable_reason}</span> : <span className="studio-model-meta">{modelInputSummary(model.usage)}<i /> 完成后保留 {model.usage.output_retention_seconds / 3600} 小时</span>}
                    </button>
                </article>;
            })}</div>
            <div className="studio-pagination"><Pagination current={Math.min(page, Math.max(1, Math.ceil(models.length / libraryPageSize)))} pageSize={libraryPageSize} total={models.length} onChange={setPage} showSizeChanger={false} hideOnSinglePage /></div>
            {!models.length && <Empty description="当前筛选下没有可发现的模型" />}
        </>}
        <Drawer open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.usage?.display_name || detail?.id} size="large">
            {detail && <div className="studio-model-detail"><code>{detail.id}</code><p><Tag>发布版本 {detail.release.version}</Tag><Tag>目录协议 {detail.usage?.schema_version}</Tag></p>{detail.unavailable_reason && <Alert title={detail.unavailable_reason} type="warning" showIcon />}<p>{detail.usage?.description}</p>
                {detail.usage && <><Button type="primary" disabled={Boolean(detail.unavailable_reason) || !catalog?.releaseGuard || firstAllowedPreset(detail, catalog.policy) < 0} onClick={() => { const id = useCanvasStore.getState().createProject(detail.usage.display_name); navigate(`/canvas/${id}?model=${encodeURIComponent(detail.id)}`); }}>用此模型新建画布</Button>{catalog && firstAllowedPreset(detail, catalog.policy) < 0 && <p role="status">当前 Key 没有可用规格，请选择其他模型或联系管理员调整权限。</p>}<h3>可用规格</h3>{detail.usage.presets.map((preset, index) => <Tag key={index}>{describePreset(preset)}</Tag>)}<h3>输入要求</h3>{composerSlots(detail.usage).map((slot) => <p key={slot.path}><b>{slot.required ? "必填" : "可选"} · {slot.label} · {assetKindLabels[slot.kind]}</b><br />{slot.description}<br />{slot.mimeTypes.join("、")} · 最大 {(slot.maxBytes / 1024 / 1024).toLocaleString()} MiB{slot.weightSupported ? "（支持权重）" : ""}</p>)}{detail.usage.text_slots?.map((slot) => <p key={slot.name}><b>{slot.required ? "必填" : "可选"} · {slot.label}</b><br />{slot.description}<br />最多 {slot.max_length.toLocaleString()} 字符</p>)}{detail.usage.context && <p><b>{detail.usage.context.required ? "需要兼容父任务" : "续拍上下文"}</b><br />{detail.usage.context.produces ? "成功后产出上下文；" : ""}仅原 Key 可用，保留 {detail.usage.context.retention_seconds / 3600} 小时。</p>}{detail.usage.output.audio_policy && <p><b>声音策略</b><br />{detail.usage.output.audio_policy.description}</p>}<h3>参数说明</h3>{detail.usage.parameter_details.map((parameter) => <p key={parameter.path}><b>{parameter.path}</b><br />{parameter.description}</p>)}<h3>使用说明</h3><ul>{detail.usage.notes.map((note) => <li key={note}>{note}</li>)}</ul><p>{detail.usage.availability_note}</p><h3>调用示例</h3><pre>{JSON.stringify(detail.usage.example_request, null, 2)}</pre></>}
            </div>}
        </Drawer>
    </main>;
}
