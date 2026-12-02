import equal from "fast-deep-equal";
import { presetPolicyReason, taskLabels } from "@/services/api/aggregator/capabilities";
import { composerSlots, modelInputSummary } from "@/services/api/aggregator/inputs";
import type { Catalog, CatalogModel, Preset } from "@/services/api/aggregator/types";

export type CatalogChanges = { added: string[]; removed: string[]; updated: string[]; policyChanged: boolean; contractChanged: boolean; observedAt: number };
export function catalogChanges(before: Catalog, after: Catalog): CatalogChanges | null {
    const previous = new Map(before.models.map((model) => [model.id, model]));
    const current = new Map(after.models.map((model) => [model.id, model]));
    const result = {
        added: after.models.filter((model) => !previous.has(model.id)).map((model) => model.id),
        removed: before.models.filter((model) => !current.has(model.id)).map((model) => model.id),
        updated: after.models.filter((model) => { const old = previous.get(model.id); return old && (!equal(old.release, model.release) || !equal(old.usage, model.usage) || old.unavailable_reason !== model.unavailable_reason); }).map((model) => model.id),
        policyChanged: !equal(before.policy, after.policy),
        contractChanged: before.releaseGuard !== after.releaseGuard || before.submissionLookup !== after.submissionLookup,
        observedAt: Date.now(),
    };
    return result.added.length || result.removed.length || result.updated.length || result.policyChanged || result.contractChanged ? result : null;
}

export function presetIndexFor(model: CatalogModel, preset: Preset | undefined): number {
    return preset ? model.usage.presets.findIndex((value) => equal(value, preset)) : -1;
}
export function samePublishedModel(before: CatalogModel | undefined, after: CatalogModel | undefined): boolean {
    return Boolean(before && after && before.id === after.id && !after.unavailable_reason && equal(before.release, after.release) && equal(before.usage, after.usage));
}

export type ModelFilters = { type: string; kind: string; tag: string; preset: string; input: string };
export function matchesModel(model: CatalogModel, filters: ModelFilters): boolean {
    const usage = model.unavailable_reason ? undefined : model.usage, slots = usage ? composerSlots(usage) : [];
    return (filters.type === "all" || model.task_type === filters.type)
        && (filters.kind === "all" || (filters.kind === "none" ? slots.every((slot) => !slot.required) : slots.some((slot) => slot.kind === filters.kind)))
        && (filters.tag === "all" || Boolean(usage?.tags.includes(filters.tag)))
        && (filters.preset === "all" || Boolean(usage?.presets.some((preset) => equal(preset, JSON.parse(filters.preset)))))
        && (filters.input === "all" || (filters.input === "texts" ? usage?.text_slots?.some((slot) => slot.required) : filters.input === "context" ? usage?.context?.required : slots.some((slot) => slot.required)) === true);
}

export function modelComparison(models: CatalogModel[], policy: Catalog["policy"]): { label: string; values: string[] }[] {
    return [
        { label: "用途", values: models.map((model) => taskLabels[model.task_type]) },
        { label: "输入要求", values: models.map((model) => model.usage ? modelInputSummary(model.usage) : "目录说明不可用") },
        { label: "授权规格", values: models.map((model) => model.usage?.presets.filter((preset) => !presetPolicyReason(model, preset, policy)).map((preset) => Object.entries(preset).map(([key, value]) => `${key}=${value}`).join(" · ")).join("\n") || "当前 Key 无可用规格") },
        { label: "参考角色", values: models.map((model) => model.usage ? composerSlots(model.usage).map((slot) => `${slot.required ? "必填" : "选填"} ${slot.label} (${slot.kind})\n${slot.description}`).join("\n") || "不需要媒体参考" : "目录未声明") },
        { label: "专用文本", values: models.map((model) => model.usage?.text_slots?.map((slot) => `${slot.required ? "必填" : "选填"} ${slot.label}\n${slot.description}`).join("\n") || "无专用文本槽") },
        { label: "输出与保留", values: models.map((model) => model.usage ? `${model.usage.output.media_types.join("、")}\n保留 ${model.usage.output_retention_seconds / 3600} 小时` : "目录未声明") },
        { label: "发布", values: models.map((model) => `版本 ${model.release.version}\n${model.release.digest}`) },
        { label: "说明", values: models.map((model) => model.unavailable_reason || model.usage?.description || "目录未声明") },
    ];
}
