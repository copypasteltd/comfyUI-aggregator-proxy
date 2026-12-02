import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate, Outlet, useLocation } from "react-router-dom";
import { MANAGED_STUDIO } from "@/constant/studio";
import StudioLayout from "@/layouts/studio-layout";
import { s, useStudioTranslation } from "@/i18n/studio";
import StudioRouteBoundary from "@/components/studio-route-boundary";
import { studioRouteLabel } from "@/lib/studio-route-label";

const UserLayout = lazy(() => import("@/layouts/user-layout"));
const CanvasPage = lazy(() => import("@/pages/canvas"));
const CanvasProjectPage = lazy(() => import("@/pages/canvas/project"));
const AssetsPage = lazy(() => import("@/pages/assets"));
const ConfigPage = lazy(() => import("@/pages/config"));
const HomePage = lazy(() => import("@/pages/home"));
const ImagePage = lazy(() => import("@/pages/image"));
const PromptsPage = lazy(() => import("@/pages/prompts"));
const VideoPage = lazy(() => import("@/pages/video"));
const NotFound = lazy(() => import("@/pages/not-found"));
const ConnectionPage = lazy(() => import("@/pages/studio/settings"));
const ModelsPage = lazy(() => import("@/pages/studio/models"));
const TasksPage = lazy(() => import("@/pages/studio/tasks"));
const StudioAssetsPage = lazy(() => import("@/pages/studio/assets"));
const StudioStoragePage = lazy(() => import("@/pages/studio/storage"));
const StudioTaskAccessPage = lazy(() => import("@/pages/studio/task-access"));
const StudioExamplesPage = lazy(() => import("@/pages/studio/examples"));
const DeskPage = lazy(() => import("@/pages/studio/desk"));

function RoutesLayout() {
    useStudioTranslation();
    const location = useLocation();
    const content = <Suspense fallback={<div className="studio-route-loading" role="status">{s("正在打开{{page}}…", { page: studioRouteLabel(location.pathname, location.search) })}</div>}><Outlet /></Suspense>;
    return MANAGED_STUDIO ? <StudioLayout><StudioRouteBoundary resetKey={location.pathname + location.search}>{content}</StudioRouteBoundary></StudioLayout> : <Suspense fallback={null}><UserLayout>{content}</UserLayout></Suspense>;
}

export const router = createBrowserRouter([
    { element: <RoutesLayout />, children: [
        { path: "/", element: MANAGED_STUDIO ? <Navigate to="/desk" replace /> : <HomePage /> },
        { path: "/desk", element: MANAGED_STUDIO ? <DeskPage /> : <Navigate to="/canvas" replace /> },
        { path: "/canvas", element: <CanvasPage /> },
        { path: "/canvas/:id", element: <CanvasProjectPage /> },
        { path: "/config", element: MANAGED_STUDIO ? <ConnectionPage /> : <ConfigPage /> },
        { path: "/models", element: <ModelsPage /> },
        { path: "/library", element: MANAGED_STUDIO ? <StudioExamplesPage /> : <Navigate to="/canvas" replace /> },
        { path: "/tasks", element: <TasksPage /> },
        { path: "/storage", element: MANAGED_STUDIO ? <StudioStoragePage /> : <Navigate to="/config" replace /> },
        { path: "/task-access", element: MANAGED_STUDIO ? <StudioTaskAccessPage /> : <Navigate to="/config" replace /> },
        { path: "/image", element: MANAGED_STUDIO ? <Navigate to="/models" replace /> : <ImagePage /> },
        { path: "/video", element: MANAGED_STUDIO ? <Navigate to="/models" replace /> : <VideoPage /> },
        { path: "/assets", element: MANAGED_STUDIO ? <StudioAssetsPage /> : <AssetsPage /> },
        { path: "/prompts", element: MANAGED_STUDIO ? <Navigate to="/models" replace /> : <PromptsPage /> },
        { path: "*", element: <NotFound /> },
    ] },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, "") || "/" });
