import { s } from "@/i18n/studio";

export function studioRouteLabel(pathname: string, search = "") {
    if (pathname === "/desk") {
        const labels: Record<string, string> = { home: s("灵感中心"), content: s("内容看板"), schedule: s("排期月历"), insights: s("复盘统计"), styles: s("风格与规则") };
        return labels[new URLSearchParams(search).get("view") || "home"] || s("灵感中心");
    }
    if (pathname.startsWith("/canvas/")) return s("画布编辑");
    if (pathname === "/config") {
        const tab = new URLSearchParams(search).get("tab");
        return s(tab === "writing" ? "文字 AI 设置" : tab === "appearance" ? "外观" : tab === "data" ? "数据与备份" : "媒体服务");
    }
    const labels: Record<string, string> = { "/desk": s("灵感中心"), "/canvas": s("画布"), "/models": s("模型"), "/tasks": s("任务"), "/assets": s("素材"), "/library": s("案例"), "/storage": s("本机存储"), "/task-access": s("接管已有任务") };
    return labels[pathname] || s("页面未找到");
}
