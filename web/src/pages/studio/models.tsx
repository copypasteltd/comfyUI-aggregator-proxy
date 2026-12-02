import StudioFilters, { activeFilter } from "@/components/studio-filters";
import { useStudioViewState } from "@/hooks/use-studio-view-state";
import { s, useStudioTranslation, studioLocale } from "@/i18n/studio";
import { useEffect, useMemo, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Alert, Button, Checkbox, Drawer, Empty, Input, Pagination, Select, Tag } from "antd";
import { ArrowUpRight, Box, Image, Music2, RefreshCw, Star, Video } from "lucide-react";
import { describePreset, taskLabels } from "@/services/api/aggregator/capabilities";
import { firstAllowedPreset } from "@/services/api/aggregator/composer";
import { assetKindLabels, composerSlots, modelInputSummary } from "@/services/api/aggregator/inputs";
import { useStudioStore } from "@/stores/use-studio-store";
import { useCanvasStore } from "@/stores/canvas/use-canvas-store";
import { modelPreferenceKey, useStudioLibraryStore } from "@/stores/use-studio-library-store";
import { libraryPageSize, pageItems, searchIncludes } from "@/lib/studio-library";
import { matchesModel, modelComparison } from "@/lib/studio-catalog";

export default function ModelsPage() {
    useStudioTranslation();
    const navigate = useNavigate();
    const { client, catalog, loading, error, refreshCatalog } = useStudioStore();
    const [search, setSearch] = useStudioViewState("search", "");
    const [type, setType] = useStudioViewState("type", "all");
    const [detailId, setDetailId] = useState<string>();
    const detail = catalog?.models.find((model) => model.id === detailId);
    const [kind, setKind] = useStudioViewState("kind", "all"), [favoritesOnly, setFavoritesOnly] = useStudioViewState("favoritesOnly", false), [sort, setSort] = useStudioViewState("sort", "default"), [page, setPage] = useStudioViewState("page", 1);
    const [tag, setTag] = useStudioViewState("tag", "all"), [preset, setPreset] = useStudioViewState("preset", "all"), [input, setInput] = useStudioViewState("input", "all");
    const [compareIds, setCompareIds] = useState<string[]>([]), [comparison, setComparison] = useState(false);
    useEffect(() => { setCompareIds([]); setComparison(false); setDetailId(undefined); }, [client?.fingerprint]);
    const available = (catalog?.models || []).filter(model => !model.unavailable_reason);
    const compared = available.filter((model) => compareIds.includes(model.id));
    const tags = [...new Set(available.flatMap((model) => model.usage.tags || []))].sort();
    const presets = [...new Map(available.flatMap((model) => model.usage.presets.map((value) => [JSON.stringify(value), describePreset(value)] as const))).entries()];
    const library = useStudioLibraryStore();
    const preference = (id: string) => client ? modelPreferenceKey(client, id) : id;
    const models = useMemo(() => (catalog?.models || []).filter((model) => matchesModel(model, { type, kind, tag, preset, input })
        && (!favoritesOnly || library.data.favorites[preference(model.id)])
        && (model.unavailable_reason ? searchIncludes(search, model.id, model.unavailable_reason) : searchIncludes(search, model.id, model.usage.display_name, model.usage.description, model.usage.tags?.join(" "), model.usage.presets.map(describePreset).join(" "))))
        .sort((a, b) => sort === "recent" ? (library.data.recent[preference(b.id)] || 0) - (library.data.recent[preference(a.id)] || 0) : sort === "name" ? (a.unavailable_reason ? a.id : a.usage.display_name || a.id).localeCompare(b.unavailable_reason ? b.id : b.usage.display_name || b.id) : 0), [catalog, search, type, kind, tag, preset, input, favoritesOnly, sort, library.data, client]);
    return <main className="studio-page">
        <div className="studio-page-heading"><span className="li-lab">{s("模型与工作流")}</span><h1>{s("找到这次创作的模型")}</h1><p>{s("规格、素材角色和使用说明来自服务当前发布。选择完整规格组合，保留每个工作流的能力。")}</p></div>
        {!client ? <section className="studio-card studio-empty"><Empty description={s("先连接服务，再查看你有权调用的模型")} /><NavLink className="studio-primary-link" to="/config">{s("连接服务")}<ArrowUpRight size={17} /></NavLink></section> : <>
            <StudioFilters active={[
...activeFilter('search', s('搜索模型') + ': ' + search, Boolean(search), () => { setSearch(''); setPage(1); }),
...activeFilter('type', s(taskLabels[type]) || type, type !== 'all', () => { setType('all'); setPage(1); }),
...activeFilter('kind', s('模型参考类型') + ': ' + (s((assetKindLabels as Record<string, string>)[kind]) || s('不需媒体参考')), kind !== 'all', () => { setKind('all'); setPage(1); }),
...activeFilter('tag', tag, tag !== 'all', () => { setTag('all'); setPage(1); }),
...activeFilter('preset', presets.find(([value]) => value === preset)?.[1] || preset, preset !== 'all', () => { setPreset('all'); setPage(1); }),
...activeFilter('input', s(({ texts: '需要专用文本', context: '需要父任务', media: '需要媒体参考' } as Record<string, string>)[input]), input !== 'all', () => { setInput('all'); setPage(1); }),
...activeFilter('sort', s(sort === 'recent' ? '最近创作优先' : '按名称排序'), sort !== 'default', () => setSort('default')),
...activeFilter('favorites', s('只看收藏'), favoritesOnly, () => { setFavoritesOnly(false); setPage(1); })
]} count={[search, type !== "all", kind !== "all", favoritesOnly, sort !== "default", tag !== "all", preset !== "all", input !== "all"].filter(Boolean).length} reset={() => { setSearch(""); setType("all"); setKind("all"); setFavoritesOnly(false); setSort("default"); setTag("all"); setPreset("all"); setInput("all"); setPage(1); }}><Input.Search aria-label={s("搜索模型")} placeholder={s("搜索名称、用途、尺寸或规格")} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} allowClear /><Select aria-label={s("任务类型")} value={type} onChange={(value) => { setType(value); setPage(1); }} options={[{ label: s("全部类型"), value: "all" }, ...Object.entries(taskLabels).map(([value, label]) => ({ value, label: s(label) }))]} /><Select aria-label={s("模型参考类型")} value={kind} onChange={(value) => { setKind(value); setPage(1); }} options={[{ value: "all", label: s("全部参考要求") }, { value: "none", label: s("不需媒体参考") }, ...Object.entries(assetKindLabels).map(([value, label]) => ({ value, label: s("支持{{p0}}参考", {p0: s(label)}) }))]} /><Select aria-label={s("用途标签")} showSearch value={tag} onChange={(value) => { setTag(value); setPage(1); }} options={[{ value: "all", label: s("全部用途标签") }, ...tags.map((value) => ({ value, label: value }))]} /><Select aria-label={s("筛选完整规格")} value={preset} onChange={(value) => { setPreset(value); setPage(1); }} options={[{ value: "all", label: s("全部完整规格") }, ...presets.map(([value, label]) => ({ value, label }))]} /><Select aria-label={s("专用输入要求")} value={input} onChange={(value) => { setInput(value); setPage(1); }} options={[{ value: "all", label: s("全部输入要求") }, { value: "texts", label: s("需要专用文本") }, { value: "context", label: s("需要父任务") }, { value: "media", label: s("需要媒体参考") }]} /><Select aria-label={s("模型排序")} value={sort} onChange={setSort} options={[{ value: "default", label: s("服务目录顺序") }, { value: "recent", label: s("最近创作优先") }, { value: "name", label: s("按名称排序") }]} /><Checkbox checked={favoritesOnly} onChange={(event) => { setFavoritesOnly(event.target.checked); setPage(1); }}>{s("只看收藏")}</Checkbox><Button icon={<RefreshCw size={16} />} loading={loading} onClick={() => void refreshCatalog()}>{s("刷新")}</Button></StudioFilters>
            {error && <Alert title={s(error)} type="error" showIcon />}
            {library.error && <Alert title={library.error} type="warning" showIcon />}
            <p className="studio-note">{s("找到")}{models.length} {s("个模型 · 收藏和最近创作保存在当前浏览器、当前连接下。")}</p>
            <div className="studio-actions"><Button disabled={compared.length < 2} onClick={() => setComparison(true)}>{s("对比所选模型（")}{compared.length}）</Button>{compareIds.length > 0 && <Button onClick={() => setCompareIds([])}>{s("清除模型选择")}</Button>}<span className="studio-note">{s("可跨分页选择；对照来自当前目录，不代表设备空闲。")}</span></div><div className="studio-model-grid">{pageItems(models, page).map((model) => {
                const Icon = model.task_type === "image_to_3d" ? Box : model.task_type.includes("audio") ? Music2 : model.task_type.includes("video") ? Video : Image;
                const usage = model.unavailable_reason ? undefined : model.usage;
                return <article className="studio-card studio-model-card" key={model.id}>
                    <div className="studio-card-title"><Checkbox aria-label={s("加入对比{{p0}}", {p0: model.id})} disabled={Boolean(model.unavailable_reason)} checked={compareIds.includes(model.id)} onChange={(event) => setCompareIds((values) => event.target.checked ? [...values, model.id] : values.filter((id) => id !== model.id))}>{s("对比")}</Checkbox><span className="studio-note">{s(taskLabels[model.task_type])}</span><Button type="text" aria-label={s("收藏{{p0}}", {p0: usage?.display_name || model.id})} aria-pressed={Boolean(library.data.favorites[preference(model.id)])} icon={<Star size={18} fill={library.data.favorites[preference(model.id)] ? "currentColor" : "none"} />} onClick={() => void library.toggleModel(preference(model.id))} /></div>
                    <button className="studio-card-open" onClick={() => setDetailId(model.id)}>
                    <div className="studio-model-type"><Icon size={22} /><span>{s(taskLabels[model.task_type]) || model.task_type}</span><ArrowUpRight size={17} /></div><h2>{usage?.display_name || model.id}</h2><code>{model.id}</code><p className="studio-model-description">{usage?.description || s(model.unavailable_reason || "")}</p><span className="studio-note">{s("查看完整说明与输入要求")}</span>
                    <div className="studio-model-presets">{usage?.presets.slice(0, 3).map((preset, index) => <span key={index}>{describePreset(preset)}</span>)}</div>
                    {model.unavailable_reason ? <span className="studio-model-warning">{model.unavailable_reason}</span> : <span className="studio-model-meta">{modelInputSummary(model.usage)}<i /> {s("完成后保留")}{model.usage.output_retention_seconds / 3600} {s("小时")}</span>}
                    </button>
                </article>;
            })}</div>
            <div className="studio-pagination"><Pagination current={Math.min(page, Math.max(1, Math.ceil(models.length / libraryPageSize)))} pageSize={libraryPageSize} total={models.length} onChange={setPage} showSizeChanger={false} hideOnSinglePage /></div>
            {!models.length && <Empty description={s("当前筛选下没有可发现的模型")} />}
        </>}
        <Drawer className="studio-model-drawer" open={Boolean(detailId)} onClose={() => setDetailId(undefined)} title={detail && !detail.unavailable_reason ? detail.usage.display_name : detail?.id} size="large">
            {detailId && !detail && <Alert type="warning" title={s("此模型已移出当前目录")} description={s("请关闭详情并重新选择当前有权查看的模型。")} />}
            {detail && <div className="studio-model-detail"><code>{detail.id}</code><p><Tag>{s("发布版本")}{detail.release?.version}</Tag>{!detail.unavailable_reason && <Tag>{s("目录协议")}{detail.usage.schema_version}</Tag>}</p>{detail.unavailable_reason && <Alert title={s(detail.unavailable_reason)} type="warning" showIcon />}
                {!detail.unavailable_reason && detail.usage && <><p>{detail.usage.description}</p><Button type="primary" disabled={!catalog?.releaseGuard || firstAllowedPreset(detail, catalog.policy) < 0} onClick={() => { const id = useCanvasStore.getState().createProject(detail.usage.display_name); navigate(`/canvas/${id}?model=${encodeURIComponent(detail.id)}`); }}>{s("用此模型新建画布")}</Button>{catalog && firstAllowedPreset(detail, catalog.policy) < 0 && <p role="status">{s("当前 Key 没有可用规格，请选择其他模型或联系管理员调整权限。")}</p>}<h3>{s("可用规格")}</h3>{detail.usage.presets.map((preset, index) => <Tag key={index}>{describePreset(preset)}</Tag>)}<h3>{s("输入要求")}</h3>{composerSlots(detail.usage).map((slot) => <p key={slot.path}><b>{slot.required ? s("必填") : s("可选")} · {slot.label} · {s(assetKindLabels[slot.kind])}</b><br />{slot.description}<br />{slot.mimeTypes.join("、")} {s("· 最大")}{(slot.maxBytes / 1024 / 1024).toLocaleString(studioLocale())} MiB{slot.weightSupported ? s("（支持权重）") : ""}</p>)}{detail.usage.text_slots?.map((slot) => <p key={slot.name}><b>{slot.required ? s("必填") : s("可选")} · {slot.label}</b><br />{slot.description}<br />{s("最多")}{slot.max_length.toLocaleString(studioLocale())} {s("字符")}</p>)}{detail.usage.context && <p><b>{detail.usage.context.required ? s("需要兼容父任务") : s("续拍上下文")}</b><br />{detail.usage.context.produces ? s("成功后产出上下文；") : ""}{s("仅原 Key 可用，保留")}{detail.usage.context.retention_seconds / 3600} {s("小时。")}</p>}{detail.usage.output.audio_policy && <p><b>{s("声音策略")}</b><br />{detail.usage.output.audio_policy.description}</p>}<h3>{s("参数说明")}</h3>{detail.usage.parameter_details.map((parameter) => <p key={parameter.path}><b>{parameter.path}</b><br />{parameter.description}</p>)}<h3>{s("使用说明")}</h3><ul>{detail.usage.notes.map((note) => <li key={note}>{note}</li>)}</ul><p>{detail.usage.availability_note}</p><h3>{s("调用示例")}</h3><pre>{JSON.stringify(detail.usage.example_request, null, 2)}</pre></>}
            </div>}
        </Drawer>
        <Drawer className="studio-model-drawer" title={s("模型能力对照")} open={comparison} onClose={() => setComparison(false)} size="large">
            <p className="studio-note">{s("表格可横向滑动。规格、必填角色和输出来自当前 Key 的同一份实时目录。")}</p>
            {catalog && <div className="studio-model-comparison" tabIndex={0} role="region" aria-label={s("模型能力对照表")}><table><thead><tr><th>{s("比较项目")}</th>{compared.map((model) => <th key={model.id}>{model.usage?.display_name || model.id}<br /><code>{model.id}</code></th>)}</tr></thead><tbody>{modelComparison(compared, catalog.policy).map((row) => <tr key={row.label}><th>{row.label}</th>{row.values.map((value, index) => <td key={compared[index].id}>{value}</td>)}</tr>)}</tbody></table></div>}
        </Drawer>
    </main>;
}
