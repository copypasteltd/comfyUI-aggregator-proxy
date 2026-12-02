import { mutateAppState, readAppState } from "./studio-app-state";
import type { JsonObject, ModelUsage, Preset } from "./api/aggregator/types";
import type { ComposerDraft } from "@/stores/use-studio-composer-store";

export type ComposerFormDraft = { version: 1; origin: string; fingerprint: string; projectId: string; draft: ComposerDraft; modelId: string; releaseDigest?: string; modelUsage?: ModelUsage; preset?: Preset; count: number; input: JsonObject; parameters: JsonObject; texts: Record<string, string>; parentId: string; choices: Record<string, string | undefined>; weights: Record<string, number | undefined>; canvasSources: Record<string, string>; updatedAt: string };
const writes = new Map<string, Promise<unknown>>();
export const composerDraftKey = (origin: string, fingerprint: string, projectId: string) => "comfy-studio:composer-draft-v1:" + JSON.stringify([origin, fingerprint, projectId]);
export function isComposerDraft(value: unknown, identity: { origin: string; fingerprint: string }, projectId: string): value is ComposerFormDraft {
    if (!value || typeof value !== "object") return false;
    const item = value as ComposerFormDraft;
    return item.version === 1 && item.origin === identity.origin && item.fingerprint === identity.fingerprint && item.projectId === projectId && typeof item.draft?.id === "string" && Boolean(item.draft.id) && typeof item.draft.prompt === "string" && (item.draft.texts === undefined || Boolean(item.draft.texts && typeof item.draft.texts === "object" && !Array.isArray(item.draft.texts) && Object.values(item.draft.texts).every(value => typeof value === "string"))) && Boolean(item.draft.position && [item.draft.position.x, item.draft.position.y].every(Number.isFinite)) && Array.isArray(item.draft.sourceIds) && item.draft.sourceIds.every(value => typeof value === "string") && typeof item.modelId === "string" && typeof item.parentId === "string" && Number.isFinite(Date.parse(item.updatedAt)) && [item.input, item.parameters, item.texts, item.choices, item.weights, item.canvasSources].every(value => value && typeof value === "object" && !Array.isArray(value)) && Object.values(item.texts).every(value => typeof value === "string") && Object.values(item.canvasSources).every(value => typeof value === "string") && Object.values(item.choices).every(value => value === undefined || typeof value === "string") && Object.values(item.weights).every(value => value === undefined || typeof value === "number" && Number.isFinite(value)) && Number.isSafeInteger(item.count) && item.count > 0;
}
export async function readComposerDraft(identity: { origin: string; fingerprint: string }, projectId: string) {
    const value = await readAppState(composerDraftKey(identity.origin, identity.fingerprint, projectId));
    if (value === null) return undefined;
    if (!isComposerDraft(value, identity, projectId)) throw new Error("生成草稿格式或身份无法核对，原记录保留");
    return value;
}
export function writeComposerDraft(key: string, value: ComposerFormDraft | null) {
    const [origin, fingerprint, projectId] = JSON.parse(key.slice("comfy-studio:composer-draft-v1:".length)) as string[];
    const writing = (writes.get(key) || Promise.resolve()).catch(() => {}).then(() => mutateAppState(key, current => {
        if (current !== undefined && current !== null && !isComposerDraft(current, { origin, fingerprint }, projectId)) throw new Error("生成草稿格式或身份无法核对，原记录保留");
        if (value !== null && !isComposerDraft(value, { origin, fingerprint }, projectId)) throw new Error("生成草稿格式或身份无法核对，原记录保留");
        return value;
    }));
    writes.set(key, writing); void writing.finally(() => { if (writes.get(key) === writing) writes.delete(key); }).catch(() => {}); return writing;
}
