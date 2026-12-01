import React from 'react';
import { nanoid } from 'nanoid';
import { useDeskStore } from '@/stores/use-desk-store';
import { safeDeskUrl } from '@/lib/desk';
import { Dialog } from './ui.jsx';
import { t } from './i18n.js';

export function ConnectDialog({ onClose }) {
    const [name, setName] = React.useState(''), [platform, setPlatform] = React.useState('YouTube'), [url, setUrl] = React.useState(''), [error, setError] = React.useState('');
    return <Dialog title={t('账号资料')} onClose={onClose} width={480}><form className="md-form" onSubmit={event => { event.preventDefault(); void useDeskStore.getState().update(data => { data.accounts.push({ id: nanoid(), name, platform, url: safeDeskUrl(url), followers: 0, notes: '' }); return data; }).then(onClose).catch(reason => setError(reason.message)); }}><p className="md-muted">{t('账号资料由你填写，不会自动登录或抓取平台。')}</p>{[['账号名称', name, setName], ['平台', platform, setPlatform], ['账号链接', url, setUrl]].map(([label, value, update]) => <label className="md-field" key={label}><span>{t(label)}</span><input required={label !== '账号链接'} value={value} onChange={event => update(event.target.value)} /></label>)}<p>{t('复盘数据可通过 CSV 导入；风格提炼请粘贴参考正文。')}</p>{error && <p role="alert">{t(error)}</p>}<div className="md-form-foot"><button className="md-btn is-primary" type="submit">{t('保存')}</button></div></form></Dialog>;
}
