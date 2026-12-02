import { s } from "@/i18n/studio";
import type { AccessPolicy, AssetKind, Catalog, CatalogModel, JsonObject, TaskType } from "@/services/api/aggregator/types";
import { buildComposerRequest, firstAllowedPreset } from "@/services/api/aggregator/composer";
import { composerSlots } from "@/services/api/aggregator/inputs";
import { presetParameters, presetPolicyReason, schemaProperties, validateJob } from "@/services/api/aggregator/capabilities";
import { validateModelSchema } from "@/services/api/aggregator/schema-rpc";

export type StudioExample = { id: string; title: string; description: string; taskType: TaskType; references: number; prompt: string; steps: string; manualInputs?: boolean; kinds?: AssetKind[]; texts?: Record<string, string>; historicalModel?: string; parameters?: JsonObject; files?: string[] };
export const workflowExamples: StudioExample[] = [
    { id: "verified-image", title: "真实案例：机器人摄影", description: "历史图片工作流的完整描述与参数。", taskType: "text_to_image", references: 0, prompt: "A single friendly small ivory ceramic toy robot with orange circular ears, full body centered, isolated on a plain pale gray background, studio product photograph, simple geometric shape, clean soft lighting, no text, no logo", parameters: { n: 1, size: "1024x1024", quality: "standard" }, historicalModel: "comfy-3080-image-lustify-krea2", steps: "历史参数用于参考；实际模型与规格按当前授权目录选择。" },
    { id: "verified-video", title: "真实案例：机器人短镜头", description: "历史视频工作流的完整描述与参数。", taskType: "text_to_video", references: 0, prompt: "A friendly ivory ceramic toy robot with orange ears on a plain studio background, gentle natural motion, fixed camera, soft light, no text, no logo.", parameters: { quality: "standard", size: "512x288", seconds: 1.625, n: 1, seed: 7313101 }, historicalModel: "comfy-5070-video-h3", steps: "历史参数用于参考；实际模型与规格按当前授权目录选择。" },
    { id: "verified-audio", title: "真实案例：温暖器乐", description: "历史音乐工作流的完整描述与参数。", taskType: "text_to_audio", references: 0, prompt: "Instrumental gentle ambient chamber music, warm acoustic strings and soft piano melody, calm welcoming studio atmosphere, natural dynamics, no vocals.", parameters: { quality: "standard", seconds: 30, n: 1, seed: 7313101 }, historicalModel: "comfy-3080-music-yue2", steps: "历史参数用于参考；实际模型与规格按当前授权目录选择。" },
    { id: "verified-3d", title: "真实案例：机器人转 3D", description: "使用历史验收中的机器人源图片创建三维草稿。", taskType: "image_to_3d", references: 1, prompt: "", parameters: { quality: "standard", n: 1, seed: 7313101 }, files: ["workflow-examples/image.png"], historicalModel: "comfy-3080-3d-trellis2", steps: "历史参数用于参考；实际模型与规格按当前授权目录选择。" },
];
export const studioExamples: StudioExample[] = [
    { id: "product-photo", title: "产品摄影", description: "从一段描述开始，设计干净的产品展示图。", taskType: "text_to_image", references: 0, prompt: "一台青柠绿色的圆润小机器人，白色无缝背景，柔和的摄影棚光线，正面三分之四视角，主体完整，产品摄影，无文字，无水印。", steps: "修改创作描述，选择服务公布的图像规格，再创建任务。" },
    { id: "product-edit", title: "换一个场景", description: "沿用一张物体图，尝试新的环境和光线。", taskType: "image_to_image", references: 1, prompt: "保留参考图中机器人的形状和颜色，将背景换成干净的浅灰色展台与柔和侧光，保持主体完整清晰，无文字。", steps: "示例图片可替换；源图片按模型公布的输入槽位绑定。" },
    { id: "reference-style", title: "双图创作", description: "用两张参考图组织主体与配色方向。", taskType: "references_to_image", references: 2, prompt: "参考第一张图的机器人主体，结合第二张图的造型与配色，创作一张统一风格的产品概念图，干净背景，主体完整。", steps: "先核对表单中的参考角色与顺序，再修改描述；角色遵循服务说明。" },
    { id: "video-scene", title: "让场景动起来", description: "用文字描述一段短镜头的主体和运动。", taskType: "text_to_video", references: 0, prompt: "柔和摄影棚中，一台青柠绿色小机器人缓慢转向镜头，镜头轻轻推进，光线稳定，动作自然，无文字。", steps: "尺寸、帧率和时长使用模型公布的完整规格组合。" },
    { id: "video-first-frame", title: "首帧动画", description: "以一张图片为起点，设计后续镜头运动。", taskType: "references_to_video", references: 1, prompt: "以参考图作为镜头起点，机器人轻轻转头，镜头缓慢推进，保持主体外观与背景稳定，动作柔和。", steps: "需要明确公布一个参考槽位的首帧模型，不用多参考模型替代。" },
    { id: "video-references", title: "双参考视频", description: "组织两张有序参考图，探索一段动态创作。", taskType: "references_to_video", references: 2, prompt: "结合两张参考图，展示小机器人在柔和光线下缓慢转动，镜头平稳，保持主体一致，动作自然。", steps: "根据公布的角色核对两张图片。当前设备是否能完成生成以实际任务结果为准。" },
    { id: "workflow-audio", title: "创作一段配乐", description: "通过已发布的 ComfyUI 音频工作流生成声音。", taskType: "text_to_audio", references: 0, prompt: "轻快、温暖的电子器乐配乐，柔和的合成器与轻打击乐，适合小机器人产品展示，无人声。", steps: "这是 Workflow 音频创作；可填写字段与时长遵循当前模型说明。" },
    { id: "object-3d", title: "物体转 3D", description: "从单张清晰物体图开始，获取三维模型文件。", taskType: "image_to_3d", references: 1, prompt: "", steps: "可替换示例物体图。仅提交模型需要的源图片，完成后保存 GLB 并按需预览。" },
    { id: "music-lyrics", title: "风格与歌词配乐", description: "分开填写音乐风格与歌词，保持各字段含义清晰。", taskType: "text_to_audio", references: 0, prompt: "", texts: { style: "温暖的木吉他与轻打击乐，明亮、舒缓的流行器乐编配。", lyrics: "[Verse]\n微光落在窗台上\n新的旅程正启航\n[Chorus]\n一步一步向远方\n把今天写成希望" }, steps: "风格、歌词及长度由模型说明约束；清空歌词是否等同纯音乐，以当前工作流说明为准。" },
    { id: "music-score", title: "ABC 谱面配乐", description: "用结构化乐谱与风格描述组织音乐。", taskType: "text_to_audio", references: 0, prompt: "", texts: { style: "明亮温暖的木吉他器乐，旋律清晰，轻打击乐，无人声。", abc: "X:1\nT:Morning Walk\nM:4/4\nL:1/8\nK:C\nC2 E2 G2 E2 | D2 F2 A2 F2 | E2 G2 c2 G2 | F2 E2 D2 C2 |", lyrics: "" }, steps: "示例仅演示 ABC 文本格式；在服务支持该字段时可选择谱面工作流，最终音频以任务结果为准。" },
    { id: "voice-reference", title: "单人参考音频", description: "上传有权使用的声音样本及准确转写，再填写目标对白。", taskType: "text_to_audio", references: 0, kinds: ["audio"], manualInputs: true, prompt: "", texts: { dialogue: "你好，欢迎来到今天的创作分享。", speaker_1_transcript: "" }, steps: "需要你上传一份参考音频，并逐字填写该音频的转写。空转写不会替你推测，也不会自动提交。" },
    { id: "voice-dialogue", title: "双人参考对话", description: "分别绑定两份参考声音与转写，创作双人对话。", taskType: "text_to_audio", references: 0, kinds: ["audio", "audio"], manualInputs: true, prompt: "", texts: { dialogue: "[S1]今天我们聊聊新的创作计划。\n[S2]好啊，我们从一个简单的想法开始。", s1_text: "", s2_text: "" }, steps: "对白中的说话人标记以模型说明为准。先上传两份参考音频，再按各自槽位填写真实转写。" },
    { id: "object-multiview", title: "四视图转 3D", description: "用同一物体的正、背、左、右视图生成三维模型。", taskType: "image_to_3d", references: 4, manualInputs: true, prompt: "", steps: "请准备同一物体的四个真实视图，按前/后/左/右角色绑定。现有机器人示意图不构成四视图，案例不会自动填入。" },
    ...workflowExamples,
];

export async function exampleDefaults(example: StudioExample, model: CatalogModel, policy: AccessPolicy, selectedPreset?: number) {
    const requested = example.parameters || {}, first = firstAllowedPreset(model, policy);
    const allowed = schemaProperties(model.usage, "parameters");
    const exact = model.usage.presets.findIndex(preset => !presetPolicyReason(model, preset, policy) && Object.entries(preset).filter(([name]) => name in allowed).every(([name, value]) => requested[name] === value));
    const presetIndex = selectedPreset ?? (example.parameters && exact >= 0 ? exact : first), fixed = model.usage.presets[presetIndex] || {}, parameters: JsonObject = {}, changedParameters: string[] = [];
    for (const [name, value] of Object.entries(requested)) {
        if (name === "n") continue;
        if (!(name in allowed) || name in fixed && value !== fixed[name]) { changedParameters.push(name); continue; }
        if (name in fixed) continue;
        const candidate = { ...parameters, [name]: value };
        const checked = await validateModelSchema(model.usage.request_schema, { ...model.usage.example_request, model: model.id, task_type: model.task_type, parameters: { ...presetParameters(model.usage, fixed), ...candidate } });
        if (checked.valid) parameters[name] = value; else changedParameters.push(name);
    }
    return { presetIndex, parameters, changedParameters, usesCurrentSpecification: Boolean(example.parameters && (exact < 0 || presetIndex !== exact || changedParameters.length)) };
}

export function exampleMatchReason(example: StudioExample, catalog: Catalog) {
    const models = catalog.models.filter(model => model.task_type === example.taskType);
    if (!models.length) return "当前目录未发布此类模型";
    const available = models.filter(model => !model.unavailable_reason);
    if (!available.length) return "同类模型当前不可用，请查看模型说明";
    if (!available.some(model => firstAllowedPreset(model, catalog.policy) >= 0)) return "当前 Key 未授权可用规格";
    return "现有模型的参考或专用输入要求与案例不同";
}

function exampleCandidates(example: Pick<StudioExample, "taskType" | "references" | "kinds" | "texts">, catalog: Catalog): CatalogModel[] {
    return catalog.models.filter((model) => model.task_type === example.taskType && !model.unavailable_reason
        && firstAllowedPreset(model, catalog.policy) >= 0
        && !model.usage.context?.required
        && !model.usage.text_slots?.some((slot) => slot.required && !(slot.name in (example.texts || {})))
        && Object.keys(example.texts || {}).every((name) => model.usage.text_slots?.some((slot) => slot.name === name))
        && (example.kinds ? composerSlots(model.usage).map((slot) => slot.kind).sort().join(",") === [...example.kinds].sort().join(",") : !composerSlots(model.usage).some((slot) => slot.required && (slot.path === "input.mask" || slot.kind !== "image")))
        && composerSlots(model.usage).filter((slot) => slot.kind === "image" && slot.path !== "input.mask").length === example.references);
}

export function exampleModel(example: Pick<StudioExample, "taskType" | "references" | "kinds" | "texts">, catalog: Catalog): CatalogModel | undefined { return exampleCandidates(example, catalog)[0]; }

export type ExampleMatch = { model?: CatalogModel; defaults?: Awaited<ReturnType<typeof exampleDefaults>>; reason?: string; issues?: string[] };
export async function resolveExample(example: StudioExample, catalog: Catalog): Promise<ExampleMatch> {
    const candidates = exampleCandidates(example, catalog);
    if (!candidates.length) return { reason: exampleMatchReason(example, catalog) };
    const prepare = async (model: CatalogModel) => {
        const defaults = await exampleDefaults(example, model, catalog.policy), texts = { ...example.texts };
        // Missing personal originals/transcripts remain empty in the actual
        // editor. Only this read-only schema check uses published placeholders.
        if (example.manualInputs) for (const slot of model.usage.text_slots || []) {
            const published = (model.usage.example_request.input.texts as JsonObject | undefined)?.[slot.name];
            if (slot.required && !texts[slot.name] && typeof published === "string") texts[slot.name] = published;
        }
        const input = example.prompt && "prompt" in schemaProperties(model.usage, "input") ? { prompt: example.prompt } : {};
        const references = Object.fromEntries(composerSlots(model.usage).map((slot, index) => [slot.path, { assetId: `asset_example_preflight_${index}` }]));
        let rejected: { model: CatalogModel; defaults: typeof defaults; issues: string[] } | undefined;
        const indexes = [defaults.presetIndex, ...model.usage.presets.map((_, index) => index).filter(index => index !== defaults.presetIndex)];
        for (const index of indexes) {
            if (index < 0 || presetPolicyReason(model, model.usage.presets[index], catalog.policy)) continue;
            const current = index === defaults.presetIndex ? defaults : await exampleDefaults(example, model, catalog.policy, index);
            let request;
            try { request = buildComposerRequest(model, index, { input, parameters: current.parameters, references, texts }); }
            catch (error) { rejected ||= { model, defaults: current, issues: [error instanceof Error ? error.message : "案例输入不符合当前模型约束，请查看模型说明"] }; continue; }
            const issues = await validateJob(model, request);
            if (!issues.length) return { model, defaults: current, issues };
            rejected ||= { model, defaults: current, issues };
        }
        return rejected!;
    };
    const preferred = candidates.find(model => model.id === example.historicalModel);
    const historical = preferred && await prepare(preferred);
    if (historical && !historical.issues.length && !historical.defaults.usesCurrentSpecification) return historical;
    let issues: string[] | undefined;
    for (const model of candidates) {
        const match = model === preferred ? historical! : await prepare(model);
        if (!match.issues.length) return match;
        issues ||= match.issues;
    }
    return { reason: "案例输入不符合当前模型约束，请查看模型说明", issues };
}

export function localizeStudioExample(example: StudioExample): StudioExample { return { ...example, title: s(example.title), description: s(example.description), steps: s(example.steps), prompt: example.historicalModel ? example.prompt : s(example.prompt), texts: example.texts && Object.fromEntries(Object.entries(example.texts).map(([key, value]) => [key, s(value)])) }; }
export function localizedStudioExamples(): StudioExample[] { return studioExamples.map(localizeStudioExample); }
