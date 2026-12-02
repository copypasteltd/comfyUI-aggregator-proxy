import StudioFilters, { activeFilter } from "@/components/studio-filters";
import { useStudioViewState } from "@/hooks/use-studio-view-state";
import { taskChangeAffects } from "@/services/studio-task-events";
import { s, useStudioTranslation, studioLocale } from "@/i18n/studio";
import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { Alert, App, Button, Checkbox, Drawer, Empty, Input, Modal, Pagination, Popconfirm, Select, Tag } from "antd";
import { Box, Download, Image as ImageIcon, Music2, Pencil, RefreshCw, Trash2, Video } from "lucide-react";
import { saveAs } from "file-saver";
import { localResultIndex, type LocalResult } from "@/services/aggregator-journal";
import { deleteUnreferencedResult } from "@/services/studio-documents";
import { flushStudioDocuments } from "@/services/studio-persistence";
import { getStudioResult, mediaExtension, releaseStudioMedia, studioMediaUrl } from "@/services/studio-media";
import { subscribeStudioTasks } from "@/services/aggregator-engine";
import { canvasStorageKeys } from "@/lib/canvas/canvas-transfer";
import { useStudioStore } from "@/stores/use-studio-store";
import { useCanvasStore } from "@/stores/canvas/use-canvas-store";
import { useAssetStore } from "@/stores/use-asset-store";
import { StudioModel3dPreview } from "@/components/studio-model3d-preview";
import { acquireDeskPreview } from "@/services/desk-preview";
import { createZip } from "@/lib/zip";
import { libraryPageSize, pageItems, safeFilename, searchIncludes } from "@/lib/studio-library";
import { useStudioLibraryStore } from "@/stores/use-studio-library-store";

type Entry = Omit<LocalResult, "blob">;
let previews = Promise.resolve();
function AssetCover({ entry, open }: { entry: Entry; open: () => void }) {
    useStudioTranslation();
    const [url, setUrl] = useState("");
    const image = entry.metadata.media_type.startsWith("image/"), video = entry.metadata.media_type.startsWith("video/");
    useEffect(() => {
        if (!image && !video) return;
        let active = true, preview: ReturnType<typeof acquireDeskPreview> | undefined;
        previews = previews.catch(() => {}).then(async () => {
            if (!active) return;
            const result = await getStudioResult(entry.id); if (!result || !active) return;
            preview = acquireDeskPreview({ id: result.id, name: result.metadata.id, mime: result.metadata.media_type, bytes: result.metadata.bytes, sha256: result.metadata.sha256, blob: result.blob }, 384);
            const value = await preview.url; if (active) setUrl(value);
        }).catch(() => {});
        return () => { active = false; preview?.release(); };
    }, [entry.id, image, video]);
    const Icon = entry.metadata.media_type === "model/gltf-binary" ? Box : video ? Video : image ? ImageIcon : Music2;
    return <div className="studio-asset-cover"><button type="button" aria-label={s("预览{{p0}}", {p0: entry.metadata.id})} onClick={open}>{url ? <img src={url} alt={s(image ? "已保存作品缩略图" : "视频封面")} loading="lazy" /> : <Icon size={42} />}</button></div>;
}

export default function StudioAssetsPage() {
    useStudioTranslation();
    const { message } = App.useApp();
    const client = useStudioStore((state) => state.client);
    const identity = useStudioStore((state) => state.client || state.localIdentity);
    const library = useStudioLibraryStore();
    const projects = useCanvasStore((state) => state.projects);
    const [project, setProject] = useStudioViewState("project", "all");
    const references = useMemo(() => projects.map((item) => ({ id: item.id, keys: canvasStorageKeys(item) })), [projects]);
    const [entries, setEntries] = useState<Entry[]>([]), [error, setError] = useState("");
    const [preview, setPreview] = useState<{ entry: Entry; url: string }>();
    const [search, setSearch] = useStudioViewState("search", ""), [kind, setKind] = useStudioViewState("kind", "all"), [period, setPeriod] = useStudioViewState("period", "all"), [page, setPage] = useStudioViewState("page", 1);
    const [selected, setSelected] = useState<string[]>([]), [busy, setBusy] = useState(false);
    const [renaming, setRenaming] = useState<Entry>(), [name, setName] = useState("");
    const [comparison, setComparison] = useState<{ entry: Entry; url: string }[]>([]);
    const label = (entry: Entry) => library.data.assetNames[entry.id] || entry.metadata.id;
    const load = useCallback(async () => {
        try { const values = await localResultIndex(); const state = useStudioStore.getState(); if ((state.client || state.localIdentity) === identity) { setEntries(values.filter((item) => item.version === 1 && item.identity.fingerprint === identity?.fingerprint && item.identity.origin === identity?.origin).sort((a, b) => b.savedAt - a.savedAt)); setError(""); } }
        catch (reason) { setError(reason instanceof Error ? reason.message : s("素材目录读取失败")); }
    }, [identity]);
    useEffect(() => { setPreview(undefined); setSelected([]); setComparison([]); void load(); const off = subscribeStudioTasks(change => { if (taskChangeAffects(change, "results")) void load(); }); return () => { off(); releaseStudioMedia(); }; }, [load]);
    const filtered = useMemo(() => entries.filter((item) => (project === "all" || (project === "unused" ? references.every((entry) => !entry.keys.has(item.id)) : references.find((entry) => entry.id === project)?.keys.has(item.id))) && (kind === "all" || (kind === "model" ? item.metadata.media_type === "model/gltf-binary" : item.metadata.media_type.startsWith(kind + "/"))) && (period === "all" || item.savedAt >= Date.now() - Number(period) * 86400000) && searchIncludes(search, label(item), item.metadata.id, item.jobId, item.metadata.media_type)), [entries, kind, period, search, project, references, library.data.assetNames]);
    const visible = pageItems(filtered, page), picked = entries.filter((item) => selected.includes(item.id));
    const action = async (work: () => Promise<void>) => { if (busy) return; setBusy(true); try { setError(""); await work(); } catch (reason) { message.error(s(reason instanceof Error ? reason.message : s("操作未完成"))); } finally { setBusy(false); } };
    const open = (entry: Entry) => void action(async () => { const url = await studioMediaUrl(entry.id); if (!url) throw new Error(s("本机原件无法读取，请核对当前连接")); setPreview({ entry, url }); });
    const closeComparison = () => { for (const item of comparison) URL.revokeObjectURL(item.url); setComparison([]); };
    useEffect(() => () => { for (const item of comparison) URL.revokeObjectURL(item.url); }, [comparison]);
    return <main className="studio-page"><div className="studio-page-heading"><span className="li-lab">{s("本机素材库")}</span><h1>{s("留住每一次创作")}</h1><p>{s("这里是已校验并存入当前浏览器的原件。云端到期不会主动删除本机副本，重要作品请另存或导出。")}</p></div>
        {!identity ? <section className="studio-card studio-empty"><Empty description={s("填写原服务地址与 API Key，打开对应本机素材")} /><NavLink to="/config" className="studio-primary-link">{s("连接服务")}</NavLink></section> : <>
            {!client && <Alert type="info" showIcon title={s("本机素材可离线查看")} description={s("已保存原件可以预览和另存；生成及云端操作需要重新连接服务。")} />}
            <StudioFilters active={[
...activeFilter('search', s('搜索素材') + ': ' + search, Boolean(search), () => { setSearch(''); setPage(1); }),
...activeFilter('project', project === 'unused' ? s('未被画布引用') : projects.find(item => item.id === project)?.title || project, project !== 'all', () => { setProject('all'); setPage(1); }),
...activeFilter('kind', s(({ image: '图片', video: '视频', audio: '音频', model: '3D 模型' } as Record<string,string>)[kind]), kind !== 'all', () => { setKind('all'); setPage(1); }),
...activeFilter('period', s(({ '1': '最近一天', '7': '最近一周', '30': '最近一个月' } as Record<string,string>)[period]), period !== 'all', () => { setPeriod('all'); setPage(1); })
]} count={[search, project !== "all", kind !== "all", period !== "all"].filter(Boolean).length} reset={() => { setSearch(""); setProject("all"); setKind("all"); setPeriod("all"); setPage(1); }}><Input.Search aria-label={s("搜索素材")} placeholder={s("搜索作品名称、任务或文件编号")} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} allowClear /><Select aria-label={s("引用画布")} value={project} onChange={(value) => { setProject(value); setPage(1); }} options={[{ value: "all", label: s("全部画布引用") }, { value: "unused", label: s("未被画布引用") }, ...projects.map((item) => ({ value: item.id, label: item.title }))]} /><Select aria-label={s("素材类型")} value={kind} onChange={(value) => { setKind(value); setPage(1); }} options={[{ value: "all", label: s("全部类型") }, { value: "image", label: s("图片") }, { value: "video", label: s("视频") }, { value: "audio", label: s("音频") }, { value: "model", label: s("3D 模型") }]} /><Select aria-label={s("素材时间")} value={period} onChange={(value) => { setPeriod(value); setPage(1); }} options={[{ value: "all", label: s("全部时间") }, { value: "1", label: s("最近一天") }, { value: "7", label: s("最近一周") }, { value: "30", label: s("最近一个月") }]} /><Button icon={<RefreshCw size={16} />} onClick={() => void load()}>{s("刷新目录")}</Button></StudioFilters>
            <div className="studio-actions"><Checkbox aria-label={s("选择本页素材")} checked={visible.length > 0 && visible.every((item) => selected.includes(item.id))} onChange={(event) => setSelected((values) => event.target.checked ? [...new Set([...values, ...visible.map((item) => item.id)])] : values.filter((id) => !visible.some((item) => item.id === id)))}>{s("选择本页")}</Checkbox><Tag>{filtered.length} {s("个原件 · 已选")}{picked.length} {s("个 /")}{(picked.reduce((sum, item) => sum + item.metadata.bytes, 0) / 1024 / 1024).toFixed(1)} MiB</Tag><NavLink to="/storage" className="studio-inline-link">{s("存储空间")}</NavLink>
                <Popconfirm title={s("打包所选本机原件？")} description={s("将读取所选完整文件并在浏览器打包，请确认设备有足够内存。")} disabled={!picked.length || busy} onConfirm={() => action(async () => {
                    const files = [];
                    for (const item of picked) { const result = await getStudioResult(item.id); if (!result) throw new Error(s("连接或原件已变化，未导出不完整包")); files.push({ name: `${safeFilename(label(item))}-${item.metadata.id}.${mediaExtension(result.metadata.media_type)}`, data: result.blob }); }
                    const zip = await createZip(files); if ((useStudioStore.getState().client || useStudioStore.getState().localIdentity) !== identity) throw new Error(s("连接已变化，未导出其他身份的原件"));
                    saveAs(zip, s("我的创作原件.zip"));
                })}><Button icon={<Download size={15} />} disabled={!picked.length || busy} loading={busy}>{s("打包所选原件")}</Button></Popconfirm>
                <Button disabled={busy || picked.length !== 2 || picked.some((item) => !item.metadata.media_type.startsWith("image/"))} onClick={() => void action(async () => { const next: { entry: Entry; url: string }[] = []; try { for (const item of picked) { const result = await getStudioResult(item.id); if (!result) throw new Error(s("对比原件不可读")); next.push({ entry: item, url: URL.createObjectURL(result.blob) }); } if ((useStudioStore.getState().client || useStudioStore.getState().localIdentity) !== identity) throw new Error(s("连接已变化，请重新选择原件")); closeComparison(); setComparison(next); } catch (error) { next.forEach((item) => URL.revokeObjectURL(item.url)); throw error; } })}>{s("对比两张图片")}</Button>
            </div>
            {(error || library.error) && <Alert type="error" showIcon title={error || library.error} />}
            <div className="studio-model-grid" style={{ marginTop: 24 }}>{visible.map((entry) => <article key={entry.id} className="studio-card studio-model-card">
                <div className="studio-filter-heading"><Checkbox checked={selected.includes(entry.id)} aria-label={s("选择{{p0}}", {p0: label(entry)})} onChange={(event) => setSelected((values) => event.target.checked ? [...values, entry.id] : values.filter((id) => id !== entry.id))} /><Button type="text" aria-label={s("重命名{{p0}}", {p0: label(entry)})} icon={<Pencil size={16} />} onClick={() => { setRenaming(entry); setName(label(entry)); }} /></div>
                <AssetCover entry={entry} open={() => open(entry)} /><h2 style={{ overflowWrap: "anywhere" }}>{label(entry)}</h2><code>{entry.metadata.id}</code><p>{entry.metadata.media_type} · {(entry.metadata.bytes / 1024 / 1024).toFixed(2)} MiB<br />{s("本机保存：")}{new Date(entry.savedAt).toLocaleString(studioLocale())}<br />{s("云端")}{entry.metadata.expires_at * 1000 > Date.now() ? s("保留至 {{p0}}", {p0: new Date(entry.metadata.expires_at * 1000).toLocaleString()}) : s("已到保留期限")} {s("· 本机独立保留")}</p>
                <div className="studio-actions"><Button onClick={() => open(entry)}>{s("预览")}</Button><Button icon={<Download size={14} />} disabled={busy} onClick={() => void action(async () => { const result = await getStudioResult(entry.id); if (!result) throw new Error(s("请使用原连接读取本机原件")); saveAs(result.blob, `${safeFilename(label(entry))}.${mediaExtension(result.metadata.media_type)}`); })}>{s("另存原件")}</Button>
                    <Popconfirm title={s("删除此浏览器的原件？")} description={s("仍被画布或素材引用的原件会保留。")} onConfirm={() => action(async () => {
                        await flushStudioDocuments(); const used = canvasStorageKeys({ projects: useCanvasStore.getState().projects, assets: useAssetStore.getState().assets });
                        if (used.has(entry.id)) throw new Error(s("该原件仍被画布或素材引用，请先移除引用"));
                        if (!client || useStudioStore.getState().client !== client) throw new Error(s("连接已变化，请重新载入素材目录"));
                        await deleteUnreferencedResult(entry.id, { profileId: useStudioStore.getState().activeProfileId!, origin: client.origin, fingerprint: client.fingerprint }); releaseStudioMedia(entry.id); setSelected((values) => values.filter((id) => id !== entry.id)); await load();
                    })}><Button aria-label={s("删除本机原件")} disabled={!client || busy} icon={<Trash2 size={14} />} /></Popconfirm>
                </div></article>)}</div>
            <div className="studio-pagination"><Pagination current={Math.min(page, Math.max(1, Math.ceil(filtered.length / libraryPageSize)))} pageSize={libraryPageSize} total={filtered.length} onChange={setPage} showSizeChanger={false} hideOnSinglePage /></div>
            {!filtered.length && <Empty description={entries.length ? s("没有匹配筛选的素材") : s("在任务卡中载入产物后，会在这里保留本机原件")} />}
        </>}
        <Modal title={s("作品名称")} open={Boolean(renaming)} onCancel={() => setRenaming(undefined)} onOk={() => { if (renaming) void library.nameAsset(renaming.id, name).then(() => setRenaming(undefined)); }}><Input aria-label={s("作品名称")} value={name} onChange={(event) => setName(event.target.value)} placeholder={s("输入便于查找的名称")} /><p className="studio-note">{s("仅修改本机显示名称，原任务和文件内容保留。")}</p></Modal>
        <Drawer open={Boolean(preview)} title={preview ? label(preview.entry) : s("本机原件预览")} onClose={() => { if (preview) releaseStudioMedia(preview.entry.id); setPreview(undefined); }} size="large">
            {preview && <><p>{preview.entry.metadata.media_type} {s("· 已存本机")}</p>{preview.entry.metadata.media_type.startsWith("image/") ? <img src={preview.url} alt={label(preview.entry)} style={{ width: "100%", objectFit: "contain" }} /> : preview.entry.metadata.media_type === "model/gltf-binary" ? <StudioModel3dPreview storageKey={preview.entry.id} name={label(preview.entry)} bytes={preview.entry.metadata.bytes} /> : preview.entry.metadata.media_type.startsWith("video/") ? <video src={preview.url} controls playsInline preload="metadata" style={{ width: "100%" }} /> : <audio src={preview.url} controls preload="metadata" style={{ width: "100%" }} />}<p className="studio-note">{s("若浏览器不能解码此格式，请另存原件，在支持该格式的程序中打开。")}</p></>}
        </Drawer>
        <Drawer title={s("两张图片对比")} open={comparison.length === 2} onClose={closeComparison} size="large"><div className="studio-compare">{comparison.map((item) => <figure key={item.entry.id}><img src={item.url} alt={label(item.entry)} /><figcaption>{label(item.entry)}</figcaption></figure>)}</div></Drawer>
    </main>;
}
