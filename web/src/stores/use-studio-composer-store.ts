import { create } from "zustand";
import { nanoid } from "nanoid";
import type { CanvasNodeData, Position } from "@/types/canvas";
import type { JobRequest, TaskType } from "@/services/api/aggregator/types";

export type ComposerDraft = { id: string; position: Position; sourceIds: string[]; prompt: string; preferredModel?: string; media?: string; taskType?: TaskType; request?: JobRequest; exampleId?: string; texts?: Record<string, string> };
export const useStudioComposerStore = create<{
    draft?: ComposerDraft;
    open: (options: { position: Position; sources?: CanvasNodeData[]; prompt?: string; preferredModel?: string; media?: string; taskType?: TaskType; request?: JobRequest; exampleId?: string; texts?: Record<string, string> }) => void;
    close: () => void;
}>(() => ({
    open: (options) => useStudioComposerStore.setState({ draft: { id: `studio-task-${nanoid()}`, position: options.position, sourceIds: (options.sources || []).map((node) => node.id), prompt: options.prompt || "", preferredModel: options.preferredModel, media: options.media, taskType: options.taskType, request: options.request, exampleId: options.exampleId, texts: options.texts } }),
    close: () => useStudioComposerStore.setState({ draft: undefined }),
}));
