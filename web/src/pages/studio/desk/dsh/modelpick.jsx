import React from 'react';
import { setDesk, useDesk } from './desk.js';
import { Icon } from './ui.jsx';
import { t } from './i18n.js';
export function ModelButton() {
    const model = useDesk(state => state.model);
    return <button type="button" className="md-open-dock md-model-button" title={t('文字 AI 设置')} onClick={() => setDesk({ settingsOpen: true, settingsTab: 'writing' })}><Icon name="spark" size={13} />{model || t('助手模型')}</button>;
}
export const ModelPicker = () => null;
