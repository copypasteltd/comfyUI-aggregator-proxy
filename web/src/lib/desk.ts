import { nanoid } from "nanoid";
import Papa from "papaparse";
import { deskSections, deskStatuses, type DeskDocument, type DeskIdea, type DeskLanguage, type DeskMetric, type DeskPlan } from "@/services/desk-types";
export { deskStatuses } from "@/services/desk-types";

export const deskPlatforms = ["小红书", "抖音", "B站", "公众号", "视频号", "TikTok", "Instagram", "YouTube", "X"];
export const deskStatusNames = { idea: "灵感", outline: "大纲", draft: "草稿", ready: "待发布", published: "已发布" };
export const deskSectionNames = { capture: "快速记录", ideas: "灵感", canvases: "最近画布", schedule: "下一条发布", summary: "灵感统计" };
export function emptyDesk(): DeskDocument {
    return { version: 1, revision: 0, ideas: [], files: {}, styles: [], rules: [], metrics: [], accounts: [], home: { title: "", subtitle: "", view: "scatter", sections: [...deskSections], hidden: [], viewport: { x: 380, y: 220, k: 0.8 } } };
}
const record = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === "object" && !Array.isArray(value));
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === "string");
export function safeDeskUrl(value: string): string {
    if (!value.trim()) return "";
    let url: URL; try { url = new URL(value); } catch { throw new Error("请填写有效的链接"); }
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) throw new Error("请填写有效的链接");
    return url.href;
}
export function newDeskIdea(title: string, language: DeskLanguage, body = ""): DeskIdea {
    const now = new Date().toISOString();
    return { id: nanoid(), title: title.trim(), body, kind: "note", url: "", tags: [], fileIds: [], status: "idea", platform: "", styleId: "", language, pinned: false, createdAt: now, updatedAt: now, tasks: [] };
}
export function assertDesk(value: unknown): asserts value is DeskDocument {
    if (!record(value) || value.version !== 1 || !Number.isSafeInteger(value.revision) || Number(value.revision) < 0 || !record(value.home) || !record(value.files) || ![value.ideas, value.styles, value.rules, value.metrics, value.accounts].every(Array.isArray)) throw new Error("工作台格式无法识别，原数据已保留");
    const data = value as unknown as DeskDocument;
    if (![data.home.title, data.home.subtitle].every((item) => typeof item === "string") || !["scatter", "feed"].includes(data.home.view) || !strings(data.home.sections) || !strings(data.home.hidden) || data.home.sections.length !== deskSections.length || new Set(data.home.sections).size !== deskSections.length || [...data.home.sections, ...data.home.hidden].some((item) => !deskSections.includes(item)) || !data.home.viewport || ![data.home.viewport.x, data.home.viewport.y, data.home.viewport.k].every(Number.isFinite) || data.home.viewport.k <= 0) throw new Error("首页布局无法识别，原数据已保留");
    const ids = new Set<string>();
    for (const rows of [data.styles, data.rules, data.metrics, data.accounts]) if (rows.some((row) => !row || typeof row.id !== "string" || !row.id) || new Set(rows.map((row) => row.id)).size !== rows.length) throw new Error("工作台格式无法识别，原数据已保留");
    for (const item of data.ideas) {
        if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id) || ![item.title, item.body, item.url, item.platform, item.styleId].every((field) => typeof field === "string") || !strings(item.tags) || !strings(item.fileIds) || !deskStatuses.includes(item.status) || !["note", "quote", "link", "media"].includes(item.kind) || !["zh-CN", "en-US", "ru-RU"].includes(item.language) || typeof item.pinned !== "boolean" || ![item.createdAt, item.updatedAt].every((date) => Number.isFinite(Date.parse(date))) || !Array.isArray(item.tasks)) throw new Error("灵感记录无法识别，原数据已保留");
        safeDeskUrl(item.url); ids.add(item.id);
        if ([item.scheduledAt, item.publishedAt].some((date) => date !== undefined && !Number.isFinite(Date.parse(date))) || item.position && ![item.position.x, item.position.y].every(Number.isFinite)) throw new Error("灵感日期或位置无效");
        if (item.plan) assertDeskPlan(item.plan);
        if (item.projectId !== undefined && typeof item.projectId !== "string") throw new Error("工作台任务关联无法识别");
        if (item.fileIds.some((id) => !data.files[id])) throw new Error("工作台参考原件缺失，已保留原数据");
        if (item.tasks.some((task) => !task || ![task.target, task.intentId, task.origin, task.fingerprint].every((field) => typeof field === "string"))) throw new Error("工作台任务关联无法识别");
        if (item.tasks.some(task => task.variantId !== undefined && (typeof task.variantId !== "string" || !task.variantId) || task.prompt !== undefined && typeof task.prompt !== "string" || task.createdAt !== undefined && !Number.isFinite(Date.parse(task.createdAt)))) throw new Error("工作台任务关联无法识别");
        if (item.canvasSnapshot) {
            const snapshot = item.canvasSnapshot;
            if (snapshot.projectId !== item.projectId || !Array.isArray(snapshot.nodes) || ![snapshot.createdAt, snapshot.sourceUpdatedAt].every(value => typeof value === "string" && Number.isFinite(Date.parse(value))) || snapshot.nodes.some(node => !node || ![node.id, node.role, node.title, node.content].every(value => typeof value === "string")) || new Set(snapshot.nodes.map(node => node.id)).size !== snapshot.nodes.length || new Set(snapshot.nodes.map(node => node.role)).size !== snapshot.nodes.length) throw new Error("画布快照无法识别，原内容保留");
        }
        if (item.aiReview && (![item.aiReview.model, item.aiReview.task, item.aiReview.sourceUpdatedAt, item.aiReview.appliedAt].every(value => typeof value === "string") || !Number.isSafeInteger(item.aiReview.sourceRevision) || item.aiReview.sourceRevision < 0 || !Number.isFinite(Date.parse(item.aiReview.appliedAt)))) throw new Error("AI 审核来源无法识别，原内容保留");
    }
    for (const [id, file] of Object.entries(data.files)) if (!id || !file || file.id !== id || !(file.blob instanceof Blob) || !Number.isSafeInteger(file.bytes) || file.bytes <= 0 || file.blob.size !== file.bytes || file.blob.type !== file.mime || !/^[a-f0-9]{64}$/.test(file.sha256) || typeof file.name !== "string") throw new Error("工作台原件无法识别，已保留原数据");
    for (const style of data.styles) {
        if (!style || ![style.id, style.name, style.summary, style.instruction, style.references].every((item) => typeof item === "string")) throw new Error("风格记录无法识别");
        if (style.presentation !== undefined && (!record(style.presentation) || ["icon", "category", "tone", "sentences", "opening", "structure"].some(key => style.presentation![key as "tone"] !== undefined && typeof style.presentation![key as "tone"] !== "string") || ["words", "avoid", "samples"].some(key => style.presentation![key as "words"] !== undefined && !strings(style.presentation![key as "words"])))) throw new Error("风格记录无法识别");
    }
    for (const rule of data.rules) if (!rule || ![rule.id, rule.text, rule.source].every((item) => typeof item === "string") || typeof rule.enabled !== "boolean") throw new Error("规则记录无法识别");
    for (const metric of data.metrics) assertMetric(metric);
    for (const account of data.accounts) if (!account || ![account.id, account.name, account.platform, account.url, account.notes].every((item) => typeof item === "string") || !Number.isFinite(account.followers) || account.followers < 0) throw new Error("账号记录无法识别"); else safeDeskUrl(account.url);
}
export function assertDeskPlan(value: unknown): asserts value is DeskPlan {
    if (!record(value) || ![value.title, value.body, value.coverText, value.coverPrompt].every((item) => typeof item === "string") || !["script", "article"].includes(String(value.format)) || !Array.isArray(value.images) || !Array.isArray(value.shots)) throw new Error("模型返回内容无法解析，原内容保留");
    if (value.images.some((item) => !record(item) || ![item.id, item.caption, item.prompt].every((field) => typeof field === "string")) || value.shots.some((item) => !record(item) || ![item.id, item.visual, item.voice, item.prompt].every((field) => typeof field === "string") || !Number.isFinite(item.seconds) || Number(item.seconds) <= 0)) throw new Error("分镜或配图结构无效，原内容保留");
    for (const rows of [value.images, value.shots]) if (rows.some((item) => !item.id) || new Set(rows.map((item) => item.id)).size !== rows.length) throw new Error("分镜或配图结构无效，原内容保留");
}
export function assertMetric(value: unknown): asserts value is DeskMetric {
    if (!record(value) || ![value.id, value.ideaId, value.platform, value.date].every((item) => typeof item === "string" && item.trim()) || !/^\d{4}-\d{2}-\d{2}$/.test(String(value.date)) || !Number.isFinite(Date.parse(String(value.date))) || new Date(String(value.date)).toISOString().slice(0, 10) !== value.date || [value.views, value.likes, value.comments, value.shares, value.saves].some((item) => !Number.isSafeInteger(item) || Number(item) < 0)) throw new Error("统计记录无效，请核对日期及非负整数");
    if (value.basis !== undefined && !["daily", "cumulative", "unknown"].includes(String(value.basis))) throw new Error("统计口径无法识别，请使用 daily、cumulative 或 unknown");
}
export function readDeskCsv(source: string, ideas: DeskIdea[]): DeskMetric[] {
    const parsed = Papa.parse<Record<string, string>>(source, { header: true, skipEmptyLines: true });
    const columns = ["idea_id", "date", "platform", "views", "likes", "comments", "shares", "saves"];
    if (parsed.errors.length || !columns.every((name) => parsed.meta.fields?.includes(name))) throw new Error("CSV 列或引号格式不符，请使用模板");
    const seen = new Set<string>();
    return parsed.data.map((row) => {
        if (!ideas.some((idea) => idea.id === row.idea_id) || !row.platform) throw new Error("CSV 中有未知内容编号或空平台");
        const item: DeskMetric = { id: JSON.stringify([row.idea_id, row.platform, row.date]), ideaId: row.idea_id, platform: row.platform, date: row.date, views: Number(row.views), likes: Number(row.likes), comments: Number(row.comments), shares: Number(row.shares), saves: Number(row.saves) };
        if (row.basis?.trim()) item.basis = row.basis.trim() as DeskMetric["basis"];
        if (["views", "likes", "comments", "shares", "saves"].some((name) => !row[name]?.trim()) || seen.has(item.id)) throw new Error("CSV 有空数值或重复的内容/平台/日期记录");
        assertMetric(item); seen.add(item.id); return item;
    });
}
export function deskCsvTemplate(ideaId = "content-id") {
    const today = new Date();
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    return Papa.unparse([{ idea_id: ideaId, date, platform: "YouTube", basis: "daily", views: 0, likes: 0, comments: 0, shares: 0, saves: 0 }]);
}
export function deskInsights(metrics: DeskMetric[], basis: NonNullable<DeskMetric["basis"]> = "daily") {
    const compatible = metrics.filter(item => (item.basis || "unknown") === basis);
    // Snapshots from different dates must not be added together for one content/platform.
    const latest = new Map<string, DeskMetric>();
    for (const item of compatible) { const key = JSON.stringify([item.ideaId, item.platform]); if (!latest.has(key) || latest.get(key)!.date < item.date) latest.set(key, item); }
    const values = basis === "cumulative" ? [...latest.values()] : compatible;
    const views = values.reduce((sum, item) => sum + item.views, 0), interactions = values.reduce((sum, item) => sum + item.likes + item.comments + item.shares + item.saves, 0);
    const daily = new Map<string, number>();
    if (basis === "daily") for (const item of compatible) daily.set(item.date, (daily.get(item.date) || 0) + item.views);
    return { views: basis === "unknown" || !values.length ? null : views, interactions: basis === "unknown" || !values.length ? null : interactions, rate: basis !== "unknown" && views > 0 ? interactions / views : null, unknown: metrics.filter(item => !item.basis || item.basis === "unknown").length, count: values.length, daily: [...daily].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, value })) };
}
export type DeskMetricScope = { platform: string; from: string; to: string; basis: NonNullable<DeskMetric["basis"]> };
export function deskMetricRows(metrics: DeskMetric[], scope?: DeskMetricScope) { return scope ? metrics.filter(item => (scope.platform === "all" || item.platform === scope.platform) && (!scope.from || item.date >= scope.from) && (!scope.to || item.date <= scope.to) && (item.basis || "unknown") === scope.basis) : metrics; }
// Inspired by dsh-media-desk/client/related.js (MIT); Cyrillic is included here.
export function relatedDeskIdeas(ideas: DeskIdea[], query: string): string[] {
    const words = [...new Set(query.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [])];
    const terms = words.flatMap((word) => /[\p{Script=Han}]/u.test(word) ? [word, ...Array.from({ length: Math.max(0, word.length - 1) }, (_, i) => word.slice(i, i + 2))] : [word]);
    return ideas.map((idea) => ({ id: idea.id, score: terms.reduce((sum, term) => sum + (idea.title.toLowerCase().includes(term) ? 3 : idea.tags.join(" ").toLowerCase().includes(term) ? 2 : idea.body.toLowerCase().includes(term) ? 1 : 0), 0) })).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).map((item) => item.id);
}
