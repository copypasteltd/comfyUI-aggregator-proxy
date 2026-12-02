// The source views use the existing local document and media API. No DSH RPC/host.
import { useSyncExternalStore } from 'react';
import { nanoid } from 'nanoid';
import { saveAs } from 'file-saver';
import { useDeskStore, flushDeskWrites } from '@/stores/use-desk-store';
import { useDeskWriterStore } from '@/stores/use-desk-writer-store';
import { useStudioStore } from '@/stores/use-studio-store';
import { studioLocale } from '@/i18n/studio';
import { applyDeskViewOperations } from '@/services/desk-reference';
import { blobHash } from '@/services/api/aggregator/client';
import { normalizeInputFile, inputKind } from '@/services/api/aggregator/inputs';
import { callDeskWriter, writingRequest } from '@/services/api/desk-writer';
import { deskMetricRows, deskInsights, safeDeskUrl, newDeskIdea } from '@/lib/desk';
import { deskPresetStyles } from '@/lib/desk-presets';
import { exportDeskContent } from '@/services/desk-backup';
import { journalGet, localResultIndex } from '@/services/aggregator-journal';
import { subscribeStudioTasks } from '@/services/aggregator-engine';
import { acquireDeskPreview } from '@/services/desk-preview';
import { useDeskUi } from '../use-desk-ui';
import { STYLE_PRESETS as DSH_PRESETS, presetText } from './presets.js';
import { PRESET_RU } from './preset-ru.js';
import { t, subscribeLang } from './i18n.js';

let snapshot = { state: null, error: '', canUndo: false, view: 'home', mode: 'scatter', focusId: null, sheetOrigin: null, dockOpen: true, studioDock: false, chatQuote: null, query: '', kindFilter: 'all', related: null, live: {}, settings: null, settingsOpen: false, modelPickOpen: false, thinking: false, toast: null, capture: null, dialog: null, model: null, modelOk: null, modelError: null, proposal: null, format: 'script', activeStyleId: '', metricScope: { platform: 'all', from: '', to: '', basis: 'daily' } };
const listeners = new Set(), previews = new Map(), assetPreviews = new Map();
const taskRecords = new Map(); let resultRecords = [], assetRead = 0;
let cleanups = [], writerController, epoch = 0;
let previewActive = false, visiblePreviews = new Set();
function releasePreviews() {
    assetRead++;
    for (const value of [...previews.values(), ...assetPreviews.values()]) value.release?.();
    previews.clear(); assetPreviews.clear();
}
export function setDeskVisiblePreviews(ids, active = true) {
    const next = new Set(ids), changed = previewActive !== active || next.size !== visiblePreviews.size || [...next].some(id => !visiblePreviews.has(id));
    if (!changed) return;
    previewActive = active; visiblePreviews = next;
    if (!active) releasePreviews();
    syncPreviews(); sync(); void syncAssets().catch(report);
}
const emit = () => { for (const listener of listeners) listener(); };
export const getDesk = () => snapshot;
export const useDesk = selector => useSyncExternalStore(listener => { listeners.add(listener); return () => listeners.delete(listener); }, () => selector(snapshot));
export function setDesk(patch) {
    const change = typeof patch === 'function' ? patch(snapshot) : patch;
    if (change.dialog) change.dialog = { ...change.dialog, sourceRevision: useDeskStore.getState().data.revision };
    if (Object.hasOwn(change, 'focusId') && change.focusId !== snapshot.focusId) writerController?.abort();
    snapshot = { ...snapshot, ...change }; emit();
    if (Object.hasOwn(change, 'focusId')) { syncPreviews(); void syncAssets().catch(report); }
    if (change.view !== undefined || change.focusId !== undefined) {
        const params = new URLSearchParams(location.search); params.set('view', snapshot.view === 'style' ? 'styles' : snapshot.view);
        if (snapshot.focusId) params.set('idea', snapshot.focusId); else params.delete('idea');
        const query = params.toString(), next = location.pathname + (query ? '?' + query : '');
        if (next !== location.pathname + location.search) { history.pushState(null, '', next); dispatchEvent(new PopStateEvent('popstate')); }
    }
    if (change.mode && useDeskStore.getState().hydrated) void useDeskStore.getState().update(data => { data.home.view = change.mode; return data; }, false).catch(report);
}
export function toast(text, { undo = false, error = false } = {}) { setDesk({ toast: { text, undo, error, key: Date.now() } }); }
export const report = reason => toast(t(reason?.message || String(reason)), { error: true });
const defaultStyles = () => {
    const defaults = DSH_PRESETS.map(original => { const style = { ...original, ...(studioLocale() === 'ru-RU' ? PRESET_RU[original.id] : studioLocale() === 'en-US' ? presetText(original.id, 'en') : {}) }; return { id: 'dsh:' + style.id, name: style.name, summary: style.summary, instruction: [style.summary, style.tone, style.sentences, style.opening, style.structure, ...style.words, ...style.avoid.map(word => 'Avoid: ' + word)].join('\n'), references: '', builtin: true, presentation: { ...style } }; });
    const data = useDeskStore.getState().data, used = new Set(data.ideas.map(idea => idea.styleId));
    return [...defaults, ...deskPresetStyles(studioLocale()).filter(style => used.has(style.id) && !data.styles.some(item => item.id === style.id))];
};
function projectStyles(data) {
    const defaults = defaultStyles();
    return [...defaults.map(style => data.styles.find(item => item.id === style.id && !item.builtin) || style), ...data.styles.filter(style => !defaults.some(item => item.id === style.id))].map(style => ({ ...style.presentation, ...style, preset: Boolean(style.builtin), category: style.presentation?.category || '观点认知', tone: style.presentation?.tone || style.instruction, samples: style.presentation?.samples || (style.references ? [style.references] : []) }));
}
function projectItem(idea, data) {
    const file = data.files[idea.fileIds[0]], preview = file && previews.get(file.id), url = preview?.value;
    const kind = idea.kind === 'link' ? 'web' : idea.kind === 'media' ? file?.mime.startsWith('video/') ? 'video' : file?.mime.startsWith('image/') ? 'image' : 'note' : idea.kind;
    const asset = target => { const link = idea.tasks.filter(link => link.target === target).at(-1), client = useStudioStore.getState().client; return link?.origin === client?.origin && link?.fingerprint === client?.fingerprint ? assetPreviews.get(link?.intentId) : undefined; };
    const media = file && (url || preview?.original) ? { src: preview.original || url, poster: file.mime.startsWith('video/') ? url : undefined, w: 4, h: 3 } : undefined;
    return { ...idea, kind, pos: idea.position, source: file?.name || (idea.url ? new URL(idea.url).hostname : ''), media, production: idea.plan ? { title: idea.plan.title, article: idea.plan.body, format: idea.plan.format, coverText: idea.plan.coverText, coverPrompt: idea.plan.coverPrompt, status: 'done', stage: 'done', withImages: true, cover: { prompt: idea.plan.coverPrompt, ...asset('cover') }, images: idea.plan.images.map((image, index) => ({ ...image, target: 'image:' + image.id, ...asset('image:' + image.id), no: index + 1 })), shots: idea.plan.shots.map((shot, index) => ({ ...shot, target: 'shot:' + shot.id, no: index + 1, ...asset('shot:' + shot.id) })) } : null };
}
function sync() {
    const store = useDeskStore.getState(), writer = useDeskWriterStore.getState(), media = useStudioStore.getState();
    if (!store.hydrated) { setDesk({ error: store.error }); return; }
    const data = store.data, activeStyleId = data.ideas.find(idea => idea.id === snapshot.focusId)?.styleId || snapshot.activeStyleId;
    snapshot = { ...snapshot, activeStyleId, error: '', canUndo: store.canUndo, mode: data.home.view, model: writer.model || null, modelOk: writer.key ? true : null, settings: { imageReady: Boolean(media.client && media.catalog?.releaseGuard), shotCount: 6, generateImages: false }, state: { home: data.home, items: data.ideas.map(idea => projectItem(idea, data)), styles: projectStyles(data), skills: data.rules.map(rule => ({ ...rule, name: rule.text, rule: rule.source, status: rule.enabled ? 'active' : 'proposed' })), accounts: data.accounts, metrics: data.metrics, activeStyleId, draftFormat: snapshot.format, chat: snapshot.state?.chat || [] } }; emit();
}
function syncPreviews() {
    const data = useDeskStore.getState().data, files = data.files, current = epoch, shown = new Set(data.ideas.filter(idea => previewActive && (snapshot.focusId ? idea.id === snapshot.focusId : visiblePreviews.has(idea.id))).map(idea => idea.fileIds[0]));
    for (const [id, preview] of previews) if (!shown.has(id) || !files[id] || preview.sha256 !== files[id].sha256) { preview.release(); previews.delete(id); }
    for (const file of Object.values(files)) if (shown.has(file.id) && !previews.has(file.id) && /^(image|video)\//.test(file.mime)) {
        const preview = acquireDeskPreview(file), original = file.mime.startsWith('video/') ? URL.createObjectURL(file.blob) : undefined, entry = { ...preview, original, release: () => { preview.release(); if (original) URL.revokeObjectURL(original); }, sha256: file.sha256, value: '' }; previews.set(file.id, entry);
        void preview.url.then(url => { if (epoch === current && previews.get(file.id) === entry) { entry.value = url; sync(); } }).catch(() => {});
    }
}
async function syncAssets(change) {
    const read = ++assetRead;
    const current = epoch, data = useDeskStore.getState().data, client = useStudioStore.getState().client;
    const ids = [...new Set(data.ideas.filter(idea => previewActive && idea.id === snapshot.focusId).flatMap(idea => idea.tasks).filter(link => link.origin === client?.origin && link.fingerprint === client?.fingerprint).map(link => link.intentId))];
    if (!ids.length) { for (const preview of assetPreviews.values()) preview.release?.(); assetPreviews.clear(); taskRecords.clear(); sync(); return; }
    const changed = change && !change.full && !change.results ? ids.filter(id => change.intents?.includes(id)) : ids;
    const tasks = await Promise.all(changed.map(id => journalGet('intents', id)));
    const results = !change || change.full || change.results ? await localResultIndex() : resultRecords;
    if (current !== epoch || read !== assetRead || useStudioStore.getState().client !== client) return;
    for (const [id, preview] of assetPreviews) if (!ids.includes(id)) { preview.release?.(); assetPreviews.delete(id); taskRecords.delete(id); }
    tasks.forEach(task => { if (task) taskRecords.set(task.id, task); }); resultRecords = results;
    for (const idea of data.ideas) for (const link of idea.tasks) {
        if (!ids.includes(link.intentId)) continue;
        if (client?.fingerprint !== link.fingerprint || client.origin !== link.origin) continue;
        const task = taskRecords.get(link.intentId), result = results.find(item => item.intentId === link.intentId && item.identity.origin === link.origin && item.identity.fingerprint === link.fingerprint && item.metadata.media_type?.startsWith('image/'));
        const previous = assetPreviews.get(link.intentId);
        if (result && previous?.sha256 !== result.metadata.sha256) {
            const original = await journalGet('results', result.id);
            if (current !== epoch || read !== assetRead || useStudioStore.getState().client !== client || !original) return;
            previous?.release?.();
            const preview = acquireDeskPreview({ id: result.id, name: 'generated', sha256: result.metadata.sha256, mime: result.metadata.media_type, bytes: original.blob.size, blob: original.blob });
            const entry = { ...preview, sha256: result.metadata.sha256, status: 'idle', src: '' }; assetPreviews.set(link.intentId, entry);
            void preview.url.then(src => { if (current === epoch && assetPreviews.get(link.intentId) === entry) { entry.src = src; entry.status = 'done'; sync(); } }).catch(() => {});
        } else if (!result) assetPreviews.set(link.intentId, { status: task?.job?.status === 'failed' ? 'failed' : ['queued', 'running'].includes(task?.job?.status) ? 'running' : 'idle', error: task?.error });
    }
    sync();
}
export async function loadDesk() { await Promise.all([useDeskStore.getState().hydrate(), useDeskWriterStore.getState().hydrate()]); syncPreviews(); sync(); }
export async function retryDesk() { try { await useDeskStore.getState().reload(); await loadDesk(); } catch (reason) { report(reason); } }
export function readDeskRoute() { const params = new URLSearchParams(location.search), candidate = params.get('view') || 'home', view = candidate === 'styles' ? 'style' : candidate, focusId = params.get('idea') || null, changedFocus = focusId !== snapshot.focusId; if (changedFocus) writerController?.abort(); if (view !== snapshot.view || changedFocus) { snapshot = { ...snapshot, view, focusId }; if (changedFocus && focusId && useDeskStore.getState().hydrated) openItem(focusId); else emit(); syncPreviews(); void syncAssets().catch(report); } }
export function mountDesk() {
    epoch++;
    const route = readDeskRoute, current = epoch;
    route(); window.addEventListener('popstate', route);
    let identity = useStudioStore.getState().client;
    cleanups = [() => window.removeEventListener('popstate', route), useDeskStore.subscribe(() => { syncPreviews(); sync(); }), useDeskWriterStore.subscribe(sync), useStudioStore.subscribe(state => { sync(); if (state.client !== identity) { identity = state.client; for (const value of assetPreviews.values()) value.release?.(); assetPreviews.clear(); taskRecords.clear(); resultRecords = []; void syncAssets().catch(report); } }), subscribeStudioTasks(change => { if (!change || change.full || change.intents?.length || change.results?.length) void syncAssets(change).catch(report); }), subscribeLang(sync)];
    void loadDesk().then(() => { if (current !== epoch) return; if (snapshot.focusId) openItem(snapshot.focusId); return syncAssets(); }).catch(report);
    return () => { epoch++; writerController?.abort(); cleanups.forEach(off => off()); cleanups = []; previewActive = false; visiblePreviews.clear(); releasePreviews(); useDeskUi.setState({ details: false, assistant: false, media: false, mediaTarget: undefined, settings: false, customize: false }); };
}
export async function dispatchOps(operations, { undoable = true, silent = false, label } = {}) {
    try {
        const changes = operations.filter(operation => operation.op !== 'set_format');
        if (changes.length) await useDeskStore.getState().update(data => applyDeskViewOperations(data, changes, { language: studioLocale(), styleId: snapshot.activeStyleId, focusId: snapshot.focusId, format: snapshot.format }, defaultStyles()), undoable);
        for (const operation of operations) {
            if (operation.op === 'set_format') snapshot.format = operation.format === 'article' ? 'article' : 'script';
            if (operation.op === 'set_style') {
                snapshot.activeStyleId = operation.id || '';
            }
        }
        sync(); if (!silent) toast(label || t('操作已保存'), { undo: undoable }); return { state: snapshot.state };
    } catch (reason) { report(reason); return null; }
}
export async function undo() { try { await flushDeskWrites(); await useDeskStore.getState().undo(); } catch (reason) { report(reason); } }
export function openItem(id, origin = null) { const idea = useDeskStore.getState().data.ideas.find(row => row.id === id); setDesk({ focusId: id, sheetOrigin: origin, format: idea?.plan?.format || snapshot.format, activeStyleId: idea?.styleId || snapshot.activeStyleId, studioDock: true }); sync(); }
export async function closeItem() { try { await flushDeskWrites(); setDesk({ focusId: null, sheetOrigin: null, studioDock: false, chatQuote: null }); } catch (reason) { report(reason); } }
export async function captureUrl(url) { try { const clean = safeDeskUrl(url); if (!clean) return; const response = await dispatchOps([{ op: 'add_item', kind: 'web', title: new URL(clean).hostname, url: clean }]); return response?.state.items[0].id; } catch (reason) { report(reason); } }
export async function captureFiles(files) {
    try {
        const originals = {}, ideas = [];
        for (const file of files) { const normalized = await normalizeInputFile(file), kind = inputKind(normalized.type); if (!kind) throw new Error('文件类型不支持'); const id = nanoid(), idea = newDeskIdea(file.name, studioLocale()); originals[id] = { id, name: file.name, mime: normalized.type, bytes: normalized.size, sha256: await blobHash(normalized), blob: normalized }; idea.kind = 'media'; idea.fileIds = [id]; ideas.push(idea); }
        await useDeskStore.getState().update(data => { Object.assign(data.files, originals); data.ideas.unshift(...ideas); return data; }); return true;
    } catch (reason) { report(reason); return false; }
}
function chatMessage(text, role = 'assistant') { const message = { id: nanoid(), itemId: snapshot.focusId, role, text }; snapshot = { ...snapshot, state: { ...snapshot.state, chat: [...snapshot.state.chat, message] } }; emit(); }
export async function requestWriting(task, instruction = '', id = snapshot.focusId, options = {}) {
    if (writerController) return;
    const writer = useDeskWriterStore.getState();
    if (!writer.key || !writer.url || !writer.model) { setDesk({ settingsOpen: true }); return; }
    const active = new AbortController(); writerController = active; setDesk({ thinking: true, proposal: null });
    try {
        await flushDeskWrites(); const data = useDeskStore.getState().data, idea = data.ideas.find(row => row.id === id), styles = [...data.styles, ...defaultStyles()], style = styles.find(row => row.id === (idea?.styleId || snapshot.activeStyleId));
        const scope = task === 'insights' ? snapshot.metricScope : undefined;
        const context = idea && ['produce', 'revise'].includes(task) ? { ...idea, plan: { ...(idea.plan || { title: idea.title, body: idea.body, coverText: '', coverPrompt: '', images: [], shots: [] }), format: snapshot.format } } : idea;
        const result = await callDeskWriter(writer, writingRequest(task, idea?.language || studioLocale(), context, data, instruction, style, scope), active.signal);
        active.signal.throwIfAborted();
        setDesk({ proposal: { result, task, ideaId: idea?.id, source: idea && JSON.stringify(idea), revision: data.revision, metrics: JSON.stringify(deskMetricRows(data.metrics, scope)), metricScope: scope, model: writer.model, instruction, before: idea?.plan && structuredClone(idea.plan), withImages: Boolean(options.withImages) } });
        chatMessage(result.reply);
    } catch (reason) { chatMessage(active.signal.aborted ? t('已停止，原内容保留') : t(reason.message)); }
    finally { if (writerController === active) writerController = undefined; setDesk({ thinking: false }); }
}
export async function applyProposal() {
    const proposal = snapshot.proposal; if (!proposal) return;
    try {
        await flushDeskWrites();
        await useDeskStore.getState().update(data => {
            const idea = data.ideas.find(row => row.id === proposal.ideaId), { result } = proposal;
            if (proposal.ideaId && (!idea || JSON.stringify(idea) !== proposal.source)) throw new Error('原内容已修改，请保留建议并重新核对');
            if (proposal.task === 'insights' && JSON.stringify(deskMetricRows(data.metrics, proposal.metricScope)) !== proposal.metrics) throw new Error('统计数据已变化，请保留建议并重新复盘');
            if (result.plan) { if (!idea) throw new Error('请选择内容'); idea.plan = structuredClone(result.plan); idea.title = result.plan.title || idea.title; idea.status = 'draft'; idea.aiReview = { model: proposal.model, task: proposal.task, sourceRevision: proposal.revision, sourceUpdatedAt: idea.updatedAt, appliedAt: new Date().toISOString() }; idea.updatedAt = new Date().toISOString(); }
            if (result.style) { const id = nanoid(); data.styles.push({ id, ...result.style, references: proposal.instruction }); if (idea) { idea.styleId = id; idea.updatedAt = new Date().toISOString(); } }
            for (const text of result.rules || []) data.rules.push({ id: nanoid(), text, enabled: true, source: 'AI: ' + proposal.model + ' · revision ' + proposal.revision });
            return data;
        });
        setDesk({ proposal: null }); toast(t('操作已保存'), { undo: true });
        if (proposal.withImages && proposal.result.plan) useDeskUi.setState({ media: true, mediaTarget: undefined });
    } catch (reason) { report(reason); }
}
export const runProduce = (id, options = {}) => requestWriting('produce', '', id, options);
export const cancelProduce = () => writerController?.abort();
export function sendChat(text) { chatMessage(text, 'user'); return requestWriting(snapshot.focusId ? useDeskStore.getState().data.ideas.find(row => row.id === snapshot.focusId)?.plan ? 'revise' : 'produce' : 'assist', text); }
export function clearChat() { snapshot = { ...snapshot, state: { ...snapshot.state, chat: snapshot.state.chat.filter(message => (message.itemId || null) !== (snapshot.focusId || null)) } }; emit(); }
export function regenAsset(id, target) { openItem(id); useDeskUi.setState({ media: true, mediaTarget: target }); }
export const watchProduction = () => () => {};
export async function saveProduced(id) { await flushDeskWrites(); const data = useDeskStore.getState().data, idea = data.ideas.find(row => row.id === id); if (!idea) return; saveAs(await exportDeskContent(data, idea), 'content-package.zip'); }
export const revealSaved = () => toast(t('内容包已下载，请在浏览器下载列表中查看'));
export const learnSkills = () => requestWriting('insights');
export async function extractStyle({ text }) { if (!text) { toast(t('请粘贴参考正文；本页不会自动抓取链接'), { error: true }); return false; } await requestWriting('style', text); return Boolean(snapshot.proposal); }
export const exportSkills = () => saveAs(new Blob([useDeskStore.getState().data.rules.filter(rule => rule.enabled).map(rule => '- ' + rule.text).join('\n')], { type: 'text/markdown;charset=utf-8' }), 'writing-rules.md');
export async function fetchInsights() {
    const data = useDeskStore.getState().data, scope = snapshot.metricScope, rows = deskMetricRows(data.metrics, scope), stats = deskInsights(rows, scope.basis);
    const included = rows.filter(row => (row.basis || 'unknown') === scope.basis), selected = scope.basis === 'cumulative' ? [...included.reduce((map, row) => { const key = JSON.stringify([row.ideaId, row.platform]), previous = map.get(key); if (!previous || previous.date < row.date) map.set(key, row); return map; }, new Map()).values()] : scope.basis === 'daily' ? included : [];
    const aggregate = values => values.reduce((total, row) => ({ views: total.views + row.views, likes: total.likes + row.likes, saves: total.saves + row.saves, engaged: total.engaged + row.likes + row.comments + row.shares + row.saves }), { views: 0, likes: 0, saves: 0, engaged: 0 });
    const platforms = [...new Set(selected.map(row => row.platform))].map(platform => ({ platform, ...aggregate(selected.filter(row => row.platform === platform)) }));
    const daily = [...new Set(selected.map(row => row.date))].sort().map(date => ({ date, ...aggregate(selected.filter(row => row.date === date)) }));
    const top = data.ideas.map(idea => ({ id: idea.id, title: idea.plan?.title || idea.title, platform: idea.platform, ...aggregate(selected.filter(row => row.ideaId === idea.id)) })).filter(row => row.views || row.engaged).sort((a, b) => b.views - a.views || b.engaged - a.engaged);
    return { ...aggregate(selected), views: stats.views, engaged: stats.interactions, engagementRate: stats.rate, unknown: stats.unknown, published: data.ideas.filter(idea => idea.status === 'published').length, platforms, daily, top, followers: data.accounts.reduce((sum, account) => sum + account.followers, 0), hasSample: false, imported: false };
}
