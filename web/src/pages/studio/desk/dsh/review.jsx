import React from 'react';
import { deskPlanReview } from '@/lib/desk-review';
import { applyProposal, setDesk, useDesk } from './desk.js';
import { t } from './i18n.js';

export function ProposalReview({ itemId }) {
    const proposal = useDesk(state => state.proposal);
    if (!proposal || (proposal.ideaId || null) !== (itemId || null)) return null;
    const { result } = proposal;
    return <section className="md-reference-review" aria-label={t('结果待确认')}>
        <header><b>{t('结果待确认')}</b><small>{proposal.model} · {t('建议依据版本：{{revision}}', { revision: proposal.revision })}</small></header>
        {result.plan && <><p>{t('应用后更新标题与完整创作计划，状态改为草稿；可撤销。')}</p>{deskPlanReview(proposal.before, result.plan).map(row => <details key={row.key} open={row.changed} className="desk-review-field"><summary>{t(row.label)} · {t(row.changed ? '已修改' : '未修改')}</summary><div className="desk-review-columns"><div><b>{t('原内容')}</b><p>{row.before || '—'}</p></div><div><b>{t('建议内容')}</b><p>{row.after || '—'}</p></div></div></details>)}</>}
        {result.style && <><b>{result.style.name}</b><p>{result.style.summary}</p><p>{result.style.instruction}</p><details><summary>{t('参考正文')}</summary><p>{proposal.instruction}</p></details></>}
        {result.rules?.map((rule, index) => <p key={index}>{rule}</p>)}
        <footer>{(result.plan || result.style || result.rules?.length) ? <button className="md-btn is-primary" type="button" onClick={() => void applyProposal()}>{t('应用建议')}</button> : null}<button className="md-btn" type="button" onClick={() => setDesk({ proposal: null })}>{t('保留原内容')}</button></footer>
    </section>;
}
