import { nanoid } from "nanoid";
import { assertDesk } from "@/lib/desk";
import { createZip, readZip } from "@/lib/zip";
import { blobHash } from "./api/aggregator/client";
import type { DeskDocument, DeskIdea } from "./desk-types";

function publicLink(value: string) { if (!value) return ""; const url = new URL(value); url.username = ""; url.password = ""; url.search = ""; url.hash = ""; return url.href; }
export async function exportDeskBackup(data: DeskDocument): Promise<Blob> {
    assertDesk(data);
    const files: { name: string; data: BlobPart }[] = [], descriptors: Record<string, unknown> = {};
    const paths = new Set<string>();
    for (const [id, file] of Object.entries(data.files)) {
        if (await blobHash(file.blob) !== file.sha256) throw new Error("原件校验失败，未导出残缺备份");
        const path = "files/" + file.sha256;
        descriptors[id] = { id, name: file.name, mime: file.mime, bytes: file.bytes, sha256: file.sha256, path };
        if (!paths.has(path)) { paths.add(path); files.push({ name: path, data: file.blob }); }
    }
    const safe = { ...data, files: descriptors, ideas: data.ideas.map((idea) => ({ ...idea, url: publicLink(idea.url) })), accounts: data.accounts.map((account) => ({ ...account, url: publicLink(account.url) })) };
    files.push({ name: "desk.json", data: JSON.stringify({ format: "comfy-studio-desk", version: 1, data: safe }, null, 2) });
    return createZip(files);
}
export async function readDeskBackup(file: Blob): Promise<DeskDocument> {
    const zip = await readZip(file), manifest = zip.get("desk.json");
    if (!manifest) throw new Error("备份缺少 desk.json");
    const parsed = JSON.parse(await manifest.text());
    if (parsed.format !== "comfy-studio-desk" || parsed.version !== 1 || !parsed.data?.files || typeof parsed.data.files !== "object") throw new Error("工作台备份格式无法识别");
    const data = parsed.data as DeskDocument, files: DeskDocument["files"] = Object.create(null);
    for (const [id, descriptor] of Object.entries(data.files)) {
        const info = descriptor as typeof descriptor & { path: string };
        if (!/^[a-f0-9]{64}$/.test(info.sha256) || info.path !== "files/" + info.sha256 || typeof info.mime !== "string") throw new Error("备份原件清单无效");
        const original = zip.get(info.path);
        if (!original || original.size !== info.bytes || await blobHash(original) !== info.sha256) throw new Error("备份原件缺失或摘要不符，尚未导入");
        files[id] = { id, name: info.name, mime: info.mime, bytes: info.bytes, sha256: info.sha256, blob: original.slice(0, original.size, info.mime) };
    }
    const result = { ...data, files }; assertDesk(result); return result;
}
export function mergeDeskBackup(current: DeskDocument, source: DeskDocument, options: { applyLayout: boolean } = { applyLayout: true }): DeskDocument {
    assertDesk(source);
    const ids = new Map<string, string>();
    for (const id of [...source.ideas.map((item) => item.id), ...Object.keys(source.files), ...source.styles.map((item) => item.id)]) ids.set(id, nanoid());
    const remap = (id: string) => ids.get(id) || id;
    return { ...current, home: options.applyLayout ? structuredClone(source.home) : current.home,
        files: { ...current.files, ...Object.fromEntries(Object.entries(source.files).map(([id, file]) => [remap(id), { ...file, id: remap(id) }])) },
        ideas: [...source.ideas.map((idea) => ({ ...idea, id: remap(idea.id), fileIds: idea.fileIds.map(remap), styleId: remap(idea.styleId) })), ...current.ideas],
        styles: [...current.styles, ...source.styles.map((style) => ({ ...style, id: remap(style.id) }))],
        rules: [...current.rules, ...source.rules.map((rule) => ({ ...rule, id: nanoid() }))],
        accounts: [...current.accounts, ...source.accounts.map((account) => ({ ...account, id: nanoid() }))],
        metrics: [...current.metrics, ...source.metrics.map((metric) => ({ ...metric, ideaId: remap(metric.ideaId), id: JSON.stringify([remap(metric.ideaId), metric.platform, metric.date]) }))],
    };
}
export async function exportDeskContent(data: DeskDocument, idea: DeskIdea): Promise<Blob> {
    const plan = idea.plan;
    const markdown = `# ${plan?.title || idea.title}\n\n${plan?.body || idea.body}\n\n${plan ? "## Cover\n\n" + plan.coverText + "\n\n" + plan.coverPrompt + "\n\n## Storyboard\n\n" + plan.shots.map((shot, index) => `### ${index + 1}\n${shot.visual}\n\n${shot.voice}\n\n${shot.seconds}s\n\n${shot.prompt}`).join("\n\n") : ""}`;
    const files: { name: string; data: BlobPart }[] = [{ name: "content.md", data: markdown }, { name: "content.json", data: JSON.stringify({ ...idea, url: publicLink(idea.url) }, null, 2) }];
    for (const [index, id] of idea.fileIds.entries()) {
        const file = data.files[id]; if (!file || await blobHash(file.blob) !== file.sha256) throw new Error("原件不可读取，未导出残缺内容包");
        files.push({ name: `originals/${index + 1}-${file.sha256}`, data: file.blob });
    }
    // Generated outputs belong to the linked canvas and its existing original export.
    files.push({ name: "linked-canvas.txt", data: idea.projectId || "" });
    return createZip(files);
}
