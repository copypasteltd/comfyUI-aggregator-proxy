import { GatewayError } from "@/services/api/aggregator/client";
import type { Catalog } from "@/services/api/aggregator/types";
import { STUDIO_RELEASE } from "@/constant/studio-release";

export type ConnectionDiagnostic = { at: number; stage: "permission" | "catalog" | "connection"; path?: string; status?: number; code?: string; requestId?: string };
export function connectionDiagnostic(error: unknown): ConnectionDiagnostic {
    if (!(error instanceof GatewayError)) return { at: Date.now(), stage: error instanceof TypeError ? "connection" : "catalog" };
    const path = ["/v1/access-policy", "/v1/models", "/v1/capabilities"].includes(error.path || "") ? error.path : undefined;
    return { at: Date.now(), stage: [401, 403].includes(error.status) ? "permission" : "catalog", path, status: error.status, code: error.code, requestId: error.requestId };
}
export const diagnosticStageLabels = { permission: "权限", catalog: "目录", connection: "连接" };

export function connectionReport(options: { origin?: string; catalog: Catalog | null; checkedAt?: number; diagnostic?: ConnectionDiagnostic }, browser: { protocol: string; userAgent: string; online: boolean }) {
    return {
        canvas: STUDIO_RELEASE, observed_at: new Date().toISOString(), origin: options.origin,
        page_protocol: browser.protocol, browser: browser.userAgent, online: browser.online,
        catalog_checked_at: options.checkedAt, diagnostic: options.diagnostic,
        release_guard: options.catalog?.releaseGuard, submission_lookup: options.catalog?.submissionLookup,
        scopes: options.catalog?.policy.scopes,
        models: options.catalog?.models.map((model) => ({ id: model.id, usage: model.usage?.schema_version, release: model.release.version, digest: model.release.digest, unavailable: Boolean(model.unavailable_reason) })),
    };
}
