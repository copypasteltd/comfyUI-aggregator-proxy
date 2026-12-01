import type { ViewportTransform } from "@/types/canvas";

export type DeskLanguage = "zh-CN" | "en-US" | "ru-RU";
export const deskStatuses = ["idea", "outline", "draft", "ready", "published"] as const;
export type DeskStatus = typeof deskStatuses[number];
export type DeskFile = { id: string; name: string; mime: string; bytes: number; sha256: string; blob: Blob };
export type DeskShot = { id: string; visual: string; voice: string; seconds: number; prompt: string };
export type DeskIllustration = { id: string; caption: string; prompt: string };
export type DeskPlan = { title: string; format: "script" | "article"; body: string; coverText: string; coverPrompt: string; images: DeskIllustration[]; shots: DeskShot[] };
export type DeskTaskLink = { target: string; intentId: string; origin: string; fingerprint: string; variantId?: string; prompt?: string; createdAt?: string };
export type DeskCanvasSnapshot = { projectId: string; createdAt: string; sourceUpdatedAt: string; nodes: { id: string; role: string; title: string; content: string }[] };
export type DeskIdea = {
    id: string; title: string; body: string; kind: "note" | "quote" | "link" | "media";
    url: string; tags: string[]; fileIds: string[]; status: DeskStatus; platform: string;
    styleId: string; language: DeskLanguage; pinned: boolean; createdAt: string; updatedAt: string;
    scheduledAt?: string; publishedAt?: string; position?: { x: number; y: number };
    plan?: DeskPlan; projectId?: string; tasks: DeskTaskLink[];
    aiReview?: { model: string; task: string; sourceRevision: number; sourceUpdatedAt: string; appliedAt: string };
    canvasSnapshot?: DeskCanvasSnapshot;
};
export type DeskStyle = { id: string; name: string; summary: string; instruction: string; references: string; builtin?: boolean; presentation?: { icon?: string; category?: string; tone?: string; sentences?: string; opening?: string; structure?: string; words?: string[]; avoid?: string[]; samples?: string[] } };
export type DeskRule = { id: string; text: string; enabled: boolean; source: string };
export type DeskMetric = { id: string; ideaId: string; platform: string; date: string; basis?: "daily" | "cumulative" | "unknown"; views: number; likes: number; comments: number; shares: number; saves: number };
export type DeskAccount = { id: string; name: string; platform: string; url: string; followers: number; notes: string };
export const deskSections = ["capture", "ideas", "canvases", "schedule", "summary"] as const;
export type DeskSection = typeof deskSections[number];
export type DeskDocument = {
    version: 1; revision: number; ideas: DeskIdea[]; files: Record<string, DeskFile>;
    styles: DeskStyle[]; rules: DeskRule[]; metrics: DeskMetric[]; accounts: DeskAccount[];
    home: { title: string; subtitle: string; view: "scatter" | "feed"; sections: DeskSection[]; hidden: DeskSection[]; viewport: ViewportTransform };
};
