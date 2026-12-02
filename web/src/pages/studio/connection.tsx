import { s, useStudioTranslation, studioLocale } from "@/i18n/studio";
import { Alert, App, Button, Checkbox, Input, Popconfirm, Select, Tag } from "antd";
import { saveAs } from "file-saver";
import { ArrowRight, KeyRound, Link2, LogOut, RefreshCw } from "lucide-react";
import { useStudioStore } from "@/stores/use-studio-store";
import { NavLink } from "react-router-dom";
import { normalizeOrigin } from "@/services/api/aggregator/client";
import { connectionReport, diagnosticStageLabels } from "@/lib/studio-diagnostics";
import { useStudioSettingsDrafts, updateSettingsDraft, clearSettingsDraft, type MediaSettings } from "@/stores/use-studio-settings-drafts";
import StudioConnectionStatus from "@/components/studio-connection-status";

export default function MediaConnectionPanel() {
    useStudioTranslation();
    const state = useStudioStore();
    const { message } = App.useApp();
    const active = state.profiles.find((profile) => profile.id === state.activeProfileId);
    const defaultOrigin = import.meta.env.VITE_AGGREGATOR_ORIGIN?.trim() || "https://gen.sub2share.xyz";
    const draft = useStudioSettingsDrafts(value => value.media);
    const base: MediaSettings = { origin: active?.origin || defaultOrigin, name: active?.name || "", key: "", remember: false, selected: active?.id };
    const { origin, name, key, remember, selected } = draft?.value || base;
    const change = (patch: Partial<MediaSettings>) => updateSettingsDraft("media", { ...(draft?.value || base), ...patch }, base);
    const editConnection = async (remove = false) => {
        if (!selected) return;
        try {
            if (remove) { await state.removeProfile(selected); clearSettingsDraft("media"); }
            else { await state.renameProfile(selected, name); clearSettingsDraft("media"); updateSettingsDraft("media", { origin, name, key, remember, selected }, { ...base, name }); }
            message.success(remove ? s("已移除连接配置，项目、任务及原件仍保留；原 Key 可重新打开本机副本") : s("连接名称已保存"));
        } catch { message.error(s(s("连接配置尚未保存，请重试"))); }
    };
    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        try { await state.connect(origin, key, remember, name, selected); clearSettingsDraft("media"); }
        catch { /* The shared error is rendered below without logging credentials. */ }
    };
    return <main className="studio-page studio-connection-page">
        <div className="studio-page-heading"><span className="li-lab">{s("我的生成服务")}</span><h1>{s("连接创作能力")}</h1><p>{s("使用管理员分配的业务 API Key，读取你有权调用的模型、工作流说明和输出规格。")}</p></div>
        <div className="studio-connection-grid">
            <form onSubmit={submit} className="studio-card studio-form">
                <h2><Link2 size={20} /> {s("服务连接")}</h2>
                {draft && <Alert type="info" title={s("设置尚未保存；切换页面仍保留在本次会话中。")} action={<Button disabled={state.loading} onClick={() => clearSettingsDraft("media")}>{s("放弃未保存更改")}</Button>} />}
                {state.profiles.length > 0 && <label>{s("已保存的连接")}<Select disabled={state.loading} aria-label={s("已保存的连接")} value={selected} allowClear placeholder={s("新建连接")} options={state.profiles.map((profile) => ({ value: profile.id, label: `${profile.name} · ${profile.fingerprint.slice(0, 8)}` }))} onChange={(id) => {
                    const profile = state.profiles.find((item) => item.id === id);
                    change({ selected: id, origin: profile?.origin || defaultOrigin, name: profile?.name || "", key: "", remember: false });
                }} /></label>}
                <label>{s("连接名称")}<Input disabled={state.loading || !state.hydrated} value={name} onChange={(event) => change({ name: event.target.value })} placeholder={s("例如：我的 ComfyUI 服务")} autoComplete="off" /></label>
                {selected && <div className="studio-actions"><Button disabled={state.loading} onClick={() => void editConnection()}>{s("保存名称")}</Button><Popconfirm title={s("移除此连接配置？")} description={s("删除保存的 Key 并退出此连接，保留本机作品与任务。")} onConfirm={() => editConnection(true)}><Button disabled={state.loading} danger>{s("移除连接")}</Button></Popconfirm></div>}
                <label>{s("服务地址")}<Input disabled={state.loading || !state.hydrated} required value={origin} onChange={(event) => change({ origin: event.target.value })} placeholder="https://gen.sub2share.xyz" inputMode="url" autoComplete="url" /></label>
                <p className="studio-note">{s("填写原 API 服务地址，可与本画布的访问地址不同。画布直接调用该服务，不提供请求转发。")}</p>
                {window.location.protocol === "https:" && /^http:\/\//i.test(origin) && <Alert type="warning" showIcon title={s("此地址使用 HTTP")} description={s("当前 HTTPS 页面可能无法连接。请填写该服务已有的 HTTPS 地址；旧任务仍归属原连接，不会自动迁移。")} />}
                <label>{s("业务 API Key")}<Input.Password disabled={state.loading || !state.hydrated} required value={key} onChange={(event) => change({ key: event.target.value })} placeholder={s("输入管理员提供的 API Key")} autoComplete="off" /></label>
                <Checkbox disabled={state.loading} checked={remember} onChange={(event) => change({ remember: event.target.checked })}>{s("在此浏览器保存 API Key（仅限可信设备）")}</Checkbox>
                <p className="studio-note">{s("默认仅在当前页面内存中使用。勾选后，Key 会保存在此浏览器的本地数据库；退出连接会移除当前连接保存的 Key。")}</p>
                {state.error && <Alert title={s("连接未完成")} description={s(state.error)} type="error" showIcon />}
                <Button htmlType="submit" type="primary" size="large" loading={state.loading} icon={<ArrowRight size={17} />}>{s("连接并读取模型")}</Button>
            </form>
            <section className="studio-card studio-connection-summary">
                <StudioConnectionStatus linked={false} />
                <div className="studio-service-icon"><KeyRound size={30} /></div><h2>{state.client ? s("媒体服务") : s("让创作回到画布上")}</h2>
                {state.client ? <><p className="studio-break">{state.client.origin}</p><div className="studio-metric"><b className="li-d">{state.catalog?.models.length || 0}</b><span>{s("当前授权的已发布模型")}</span></div><p>{s("目录表示当前授权能力；任务能否开始执行仍取决于队列、设备和额度。")}</p>
                    {!state.catalog?.releaseGuard && <Alert title={s("此服务当前仅可查看模型")} description={s("该 API 未声明提交所需的发布校验能力。请使用已支持此能力的原服务；画布不会修改 API。")} type="warning" showIcon />}
                    <div className="studio-actions"><Button icon={<RefreshCw size={15} />} loading={state.loading} onClick={() => void state.refreshCatalog()}>{s("刷新目录")}</Button><Button icon={<LogOut size={15} />} onClick={() => void state.disconnect().catch(() => {})}>{s("退出连接")}</Button><a className="studio-inline-link" href={`${state.client.origin}/admin/`} target="_blank" rel="noopener noreferrer">{s("打开管理后台")}</a></div>
                    <div className="studio-actions"><Tag>{s("目录协议：")}{[...new Set(state.catalog?.models.map((model) => model.usage.schema_version))].join(" / ")}</Tag><Tag>{s("原提交查询：")}{state.catalog?.submissionLookup ? s("支持") : s("未声明")}</Tag></div>
                    <p>{s("授权范围：")}{state.catalog?.policy.scopes.join("、") || s("目录未声明")}{s("。每个模型的发布版本及说明可在模型详情查看。")}</p>
                </> : state.localIdentity ? <><Alert type="info" showIcon title={s("本机原件已可读取")} description={s("服务暂未连接。可以查看对应 Key 已保存的本机原件，生成和云端操作需连接成功。")} /><div className="studio-actions"><NavLink to="/assets" className="studio-inline-link">{s("查看本机原件")}</NavLink><Button icon={<LogOut size={15} />} onClick={() => void state.disconnect().catch(() => {})}>{s("退出连接")}</Button></div></> : <p>{s("图片、视频、音频和 3D 使用同一套任务与素材流程。选择模型、添加参考、提交后即可继续整理画布。")}</p>}
                <div className="studio-scope-note">{s("业务 Key 用于生成和内容访问。渠道、Workflow、队列与 Key 的管理仍由 Admin 完成。")}</div>
                {state.catalogCheckedAt && <p>{s("目录核对：")}{new Date(state.catalogCheckedAt).toLocaleString(studioLocale())}</p>}
                {state.diagnostic && <p role="status">{diagnosticStageLabels[state.diagnostic.stage]}{s("检查未完成")}{state.diagnostic.status ? ` · HTTP ${state.diagnostic.status}` : ""}{state.diagnostic.code ? ` · ${state.diagnostic.code}` : ""}{s("。请保留诊断信息核对。")}</p>}
                <Button onClick={() => {
                    let safeOrigin: string | undefined;
                    try { safeOrigin = normalizeOrigin(state.client?.origin || origin); } catch { /* Raw invalid addresses may contain credentials. */ }
                    const report = connectionReport({ origin: safeOrigin, catalog: state.catalog, checkedAt: state.catalogCheckedAt, diagnostic: state.diagnostic }, { protocol: location.protocol, userAgent: navigator.userAgent, online: navigator.onLine });
                    saveAs(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }), s("画布连接诊断.json"));
                }}>{s("导出不含 Key 的诊断信息")}</Button>
                <NavLink to="/storage" className="studio-inline-link">{s("查看本机存储空间")}</NavLink>
                <NavLink to="/task-access" className="studio-inline-link">{s("换Key后接管已知任务")}</NavLink>
            </section>
        </div>
    </main>;
}
