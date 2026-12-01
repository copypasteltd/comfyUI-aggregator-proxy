import React from 'react';
import { saveAs } from 'file-saver';
import { useNavigate } from 'react-router-dom';
import { useDeskStore, flushDeskWrites } from '@/stores/use-desk-store';
import { useDeskUi } from './use-desk-ui';
import { DeskEditor, DeskMediaDialog } from './idea-editor';
import { WriterSettings, DeskAssistant } from './assistant';
import { CustomizeHome } from './home-settings';
import { DeskOriginals } from './originals';
import { exportDeskBackup, readDeskBackup, mergeDeskBackup } from '@/services/desk-backup';
import { deskCsvTemplate, readDeskCsv, deskPlatforms } from '@/lib/desk';
import { Dialog } from './dsh/ui.jsx';
import { getDesk, setDesk, toast, useDesk } from './dsh/desk.js';
import { t } from './dsh/i18n.js';

export function DeskDataTools({ close }) {
    const file = React.useRef(null), navigate = useNavigate();
    const action = work => void work().catch(reason => toast(t(reason.message), { error: true }));
    return <div className="md-form"><p className="md-muted">{t('备份包含工作台和捕捉原件，不包含 API Key。关联画布请另行导出画布 ZIP。')}</p>
        <button className="md-btn" type="button" onClick={() => { close(); useDeskUi.setState({ customize: true }); }}>{t('自定义首页')}</button>
        <button className="md-btn" type="button" onClick={() => { close(); setDesk({ originalsOpen: true }); }}>{t('捕捉原件')}</button>
        <button className="md-btn" type="button" onClick={() => action(async () => { await flushDeskWrites(); saveAs(await exportDeskBackup(useDeskStore.getState().data), 'creative-desk.zip'); })}>{t('导出完整备份')}</button>
        <button className="md-btn" type="button" onClick={() => file.current?.click()}>{t('导入备份')}</button><input ref={file} hidden type="file" accept=".zip,application/zip" onChange={event => { const selected = event.target.files?.[0]; event.target.value = ''; if (selected) action(async () => { const backup = await readDeskBackup(selected); setDesk({ backupPreview: backup }); close(); }); }} />
        <button className="md-btn" type="button" onClick={() => navigate('/canvas')}>{t('最近画布')}</button><button className="md-btn" type="button" onClick={() => navigate('/library')}>{t('浏览创作案例')}</button>
        <p className="md-muted">{t('只保存在当前浏览器')}{t('移除引用不会删除原件；完整文件可在捕捉原件中管理。')}</p>
    </div>;
}
export function MetricControls() {
    const scope = useDesk(state => state.metricScope);
    const update = (field, value) => { setDesk({ metricScope: { ...scope, [field]: value } }); };
    return <div className="md-metric-controls"><label>{t('统计口径')}<select aria-label={t('统计口径')} value={scope.basis} onChange={event => update('basis', event.target.value)}><option value="daily">{t('当日增量')}</option><option value="cumulative">{t('累计快照')}</option><option value="unknown">{t('口径未知')}</option></select></label><label>{t('平台筛选')}<select aria-label={t('平台筛选')} value={scope.platform} onChange={event => update('platform', event.target.value)}><option value="all">{t('全部平台')}</option>{deskPlatforms.map(platform => <option key={platform}>{platform}</option>)}</select></label><label>{t('开始日期')}<input aria-label={t('开始日期')} type="date" value={scope.from} onChange={event => update('from', event.target.value)} /></label><label>{t('结束日期')}<input aria-label={t('结束日期')} type="date" value={scope.to} onChange={event => update('to', event.target.value)} /></label><button className="md-btn is-small" type="button" onClick={() => setDesk({ csvOpen: true })}>{t('导入 CSV')}</button><button className="md-btn is-small" type="button" onClick={() => saveAs(new Blob([deskCsvTemplate(useDeskStore.getState().data.ideas[0]?.id)], { type: 'text/csv;charset=utf-8' }), 'metrics-template.csv')}>{t('下载 CSV 模板')}</button></div>;
}
function CsvDialog() {
    const [text, setText] = React.useState(''), [preview, setPreview] = React.useState(), [error, setError] = React.useState('');
    return <Dialog title={t('核对 CSV 导入')} width={620} onClose={() => setDesk({ csvOpen: false })}><div className="md-form"><p>{t('basis 列使用 daily、cumulative、unknown；旧文件缺少该列时保留为未知口径。')}</p><label className="md-field"><span>{t('CSV 数据')}</span><textarea rows={7} value={text} onChange={event => { setText(event.target.value); setPreview(undefined); }} /></label><input type="file" accept=".csv,text/csv" aria-label={t('导入 CSV')} onChange={event => { const file = event.target.files?.[0]; if (file) void file.text().then(value => { setText(value); setPreview(undefined); }); }} />{error && <p role="alert">{t(error)}</p>}{preview && <p>{t('导入 {{count}} 条，替换 {{replace}} 条，口径未知 {{unknown}} 条', { count: preview.rows.length, replace: preview.rows.filter(row => preview.ids.includes(row.id)).length, unknown: preview.rows.filter(row => !row.basis || row.basis === 'unknown').length })}</p>}<div className="md-form-foot"><button type="button" className="md-btn" onClick={() => { try { const data = useDeskStore.getState().data, rows = readDeskCsv(text, data.ideas); setPreview({ rows, ids: data.metrics.map(row => row.id), baseline: JSON.stringify(data.metrics) }); setError(''); } catch (reason) { setError(reason.message); } }}>{t('预览导入')}</button><button className="md-btn is-primary" type="button" disabled={!preview} onClick={() => void useDeskStore.getState().update(data => { if (JSON.stringify(data.metrics) !== preview.baseline) throw new Error('统计数据已变化，请重新预览导入'); const rows = new Map(data.metrics.map(row => [row.id, row])); preview.rows.forEach(row => rows.set(row.id, row)); data.metrics = [...rows.values()]; return data; }).then(() => setDesk({ csvOpen: false })).catch(reason => setError(reason.message))}>{t('确认导入')}</button></div></div></Dialog>;
}
export function DeskExtensions() {
    const ui = useDeskUi(), originals = useDesk(state => state.originalsOpen), backup = useDesk(state => state.backupPreview), csv = useDesk(state => state.csvOpen), [layout, setLayout] = React.useState(true);
    return <><CustomizeHome /><DeskOriginals open={Boolean(originals)} close={() => setDesk({ originalsOpen: false })} />{ui.details && <DeskEditor onClose={() => useDeskUi.setState({ details: false })} />}{ui.media && <DeskMediaDialog />}{ui.settings && <WriterSettings />}{ui.assistant && <DeskAssistant />}{csv && <CsvDialog />}
        {backup && <Dialog title={t('核对工作台备份')} onClose={() => setDesk({ backupPreview: null })} width={560}><div className="md-form"><p>{t('完整结构和全部原件已通过校验，确认后新增副本，不覆盖已有作品。')}</p><p>{t('内容 {{ideas}} · 原件 {{files}} · 规则 {{rules}} · 指标 {{metrics}}', { ideas: backup.ideas.length, files: Object.keys(backup.files).length, rules: backup.rules.length, metrics: backup.metrics.length })}</p><label className="md-check"><input type="checkbox" checked={layout} onChange={event => setLayout(event.target.checked)} />{t('同时应用备份中的首页布局')}</label><p className="md-muted">{t('原任务关联仅供核对，不会自动上传或补发生成。')}</p><button type="button" className="md-btn is-primary" onClick={() => void flushDeskWrites().then(() => useDeskStore.getState().update(data => mergeDeskBackup(data, backup, { applyLayout: layout }))).then(() => setDesk({ backupPreview: null })).catch(reason => toast(t(reason.message), { error: true }))}>{t('新增副本')}</button></div></Dialog>}
    </>;
}
