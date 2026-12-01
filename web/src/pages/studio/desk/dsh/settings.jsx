import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDeskWriterStore } from '@/stores/use-desk-writer-store';
import { changeAppLocale } from '@/i18n';
import { studioLocale } from '@/i18n/studio';
import { useThemeStore } from '@/stores/use-theme-store';
import { callDeskWriter, writingRequest } from '@/services/api/desk-writer';
import { emptyDesk } from '@/lib/desk';
import { DeskDataTools } from '../extensions';
import { Dialog } from './ui.jsx';
import { setDesk, toast, useDesk } from './desk.js';
import { t, useLang } from './i18n.js';

export function SettingsContent({ activeTab, onClose, inline = false }) {
    useLang();
    const open = true, desired = activeTab, writer = useDeskWriterStore(), theme = useThemeStore(), navigate = useNavigate();
    const [tab, setTab] = React.useState('writing'), [form, setForm] = React.useState({ url: '', model: '', key: '', remember: false }), [error, setError] = React.useState(''), [busy, setBusy] = React.useState(false), [confirmTest, setConfirmTest] = React.useState(false);
    const controller = React.useRef(null);
    React.useEffect(() => { if (open) { setTab(desired || 'writing'); setForm({ url: writer.url, model: writer.model, key: writer.key, remember: writer.remember }); setError(''); setConfirmTest(false); } }, [open, desired]);
    React.useEffect(() => () => controller.current?.abort(), []);
    React.useEffect(() => { if (!open) controller.current?.abort(); }, [open]);
    if (!open) return null;
    const close = onClose, change = (name, value) => setForm(previous => ({ ...previous, [name]: value }));
    const save = async event => { event.preventDefault(); if (busy) return; setBusy(true); try { await writer.save(form); close(); toast(t('操作已保存')); } catch (reason) { setError(reason.message); } finally { setBusy(false); } };
    const test = async () => { if (controller.current) return; const active = new AbortController(); controller.current = active; setBusy(true); setError(''); try { await callDeskWriter(form, writingRequest('assist', 'en-US', undefined, emptyDesk(), 'Reply with a short connection confirmation, no rules.'), active.signal); toast(t('文字连接测试通过，尚未保存设置')); setConfirmTest(false); } catch (reason) { setError(active.signal.aborted ? t('已停止，原内容保留') : reason.message); } finally { controller.current = null; setBusy(false); } };
    return <>
        {!inline &&
        <div className="md-capture-tabs" role="tablist">{[['writing', '文字 AI 设置'], ['media', '媒体服务'], ['appearance', '外观'], ['data', '数据与备份']].map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={tab === value} className={tab === value ? 'is-on' : ''} onClick={() => setTab(value)}>{t(label)}</button>)}</div>}
        {tab === 'writing' && <form className="md-form" onSubmit={save}><p className="md-muted">{t('文字模型单独配置，不会复用媒体 Key。')}</p>{[['url', '文字 API 地址', 'url'], ['model', '文字模型', 'text'], ['key', '文字 API Key', 'password']].map(([name, label, type]) => <label className="md-field" key={name}><span>{t(label)}</span><input type={type} autoComplete="off" value={form[name]} required aria-label={t(label)} onChange={event => change(name, event.target.value)} placeholder={name === 'url' ? 'https://example.com/v1' : undefined} /></label>)}
            <label className="md-check"><input type="checkbox" checked={form.remember} onChange={event => change('remember', event.target.checked)} />{t('仅在可信设备保存 Key')}</label><p className="md-muted">{t('保存设置不会发送请求。测试会向填写的文字地址发送一条固定确认消息，可能计费，不包含你的作品。')}</p>
            {(error || writer.error) && <p role="alert" className="md-form-error">{t(error || writer.error)}</p>}
            {confirmTest && <div className="md-reference-review"><p>{t('发送固定确认消息，可能计费。不会生成或修改作品。')}</p><button type="button" className="md-btn" onClick={() => setConfirmTest(false)}>{t('取消')}</button><button type="button" disabled={busy} className="md-btn is-primary" onClick={() => void test()}>{t('确认测试连接')}</button></div>}
            <div className="md-form-foot"><button className="md-btn" type="button" disabled={busy} onClick={() => void writer.clear().then(() => setForm({ url: '', model: '', key: '', remember: false })).catch(reason => setError(reason.message))}>{t('移除文字连接')}</button><span className="md-grow" />{busy ? <button className="md-btn" type="button" onClick={() => controller.current?.abort()}>{t('停止')}</button> : <button type="button" className="md-btn" disabled={!form.url || !form.key || !form.model} onClick={() => setConfirmTest(true)}>{t('测试连接')}</button>}<button className="md-btn is-primary" type="submit" disabled={busy}>{t('保存')}</button></div>
        </form>}
        {tab === 'media' && <div className="md-form"><p>{t('媒体生成继续使用原有聚合 API，默认地址为 https://gen.sub2share.xyz。')}</p><button className="md-btn is-primary" type="button" onClick={() => navigate('/config')}>{t('连接服务')}</button><button className="md-btn" type="button" onClick={() => navigate('/models')}>{t('查看当前模型')}</button><p className="md-muted">{t('文字和媒体连接独立；生成请求提交前会明确确认。')}</p></div>}
        {tab === 'appearance' && <div className="md-form"><label className="md-field"><span>{t('界面语言')}</span><select aria-label={t('界面语言')} value={studioLocale()} onChange={event => void changeAppLocale(event.target.value)}><option value="zh-CN">中文</option><option value="en-US">English</option><option value="ru-RU">Русский</option></select></label><div className="md-field"><span>{t('主题')}</span><div className="md-presets"><button type="button" className={theme.theme === 'light' ? 'is-on' : ''} onClick={() => theme.setTheme('light')}>{t('浅色')}</button><button type="button" className={theme.theme === 'dark' ? 'is-on' : ''} onClick={() => theme.setTheme('dark')}>{t('深色')}</button></div></div></div>}
        {tab === 'data' && <DeskDataTools close={close} />}
    </>;
}

export function SettingsDialog() {
    useLang();
    const open = useDesk(state => state.settingsOpen), tab = useDesk(state => state.settingsTab);
    if (!open) return null;
    const close = () => setDesk({ settingsOpen: false });
    return <Dialog title={t('设置')} onClose={close} width={520}><SettingsContent activeTab={tab} onClose={close} /></Dialog>;
}
