import { useStudioViewState } from "@/hooks/use-studio-view-state";
import { s, useStudioTranslation } from "@/i18n/studio";
import { newManagedMediaKey } from "@/services/studio-local-media";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { App, Button, Empty, Input, Pagination, Select } from "antd";
import { BookOpen, Download, FileUp, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

import { readZip } from "@/lib/zip";
import { setMediaBlob } from "@/services/file-storage";
import { setImageBlob } from "@/services/image-storage";
import { CanvasDeleteProjectsDialog } from "@/components/canvas/canvas-delete-projects-dialog";
import { CanvasProjectCard } from "@/components/canvas/canvas-project-card";
import type { CanvasExportFile } from "@/types/canvas-export";
import { useCanvasStore } from "@/stores/canvas/use-canvas-store";
import { useCanvasUiStore } from "@/stores/canvas/use-canvas-ui-store";
import { exportCanvasProjects } from "@/lib/canvas/canvas-export";
import { hasAgentUrlBootstrap } from "@/lib/agent/agent-url-bootstrap";
import { nanoid } from "nanoid";
import { MANAGED_STUDIO } from "@/constant/studio";
import { importedCanvasSnapshot, validateCanvasArchive } from "@/lib/canvas/canvas-transfer";
import { blobHash } from "@/services/api/aggregator/client";
import { flushStudioDocuments } from "@/services/studio-persistence";
import { useStudioLibraryStore } from "@/stores/use-studio-library-store";
import { libraryPageSize, pageItems, searchIncludes } from "@/lib/studio-library";

export default function CanvasPage() {
    useStudioTranslation();
    const { message } = App.useApp();
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const inputRef = useRef<HTMLInputElement>(null);
    const importing = useRef(false);
    const [importBusy, setImportBusy] = useState(false);
    const autoOpenRef = useRef(false);
    const hydrated = useCanvasStore((state) => state.hydrated);
    const projects = useCanvasStore((state) => state.projects);
    const library = useStudioLibraryStore();
    const [search, setSearch] = useStudioViewState("search", ""), [archive, setArchive] = useStudioViewState("archive", "active"), [sort, setSort] = useStudioViewState("sort", "updated"), [page, setPage] = useStudioViewState("page", 1);
    const listed = useMemo(() => projects.filter((project) => (!MANAGED_STUDIO || archive === "all" || Boolean(library.data.projects[project.id]?.archived) === (archive === "archived")) && searchIncludes(search, project.title)).sort((a, b) => Number(Boolean(library.data.projects[b.id]?.pinned)) - Number(Boolean(library.data.projects[a.id]?.pinned)) || (sort === "name" ? a.title.localeCompare(b.title) : b.updatedAt.localeCompare(a.updatedAt))), [projects, search, archive, sort, library.data.projects]);
    const createProject = useCanvasStore((state) => state.createProject);
    const importProject = useCanvasStore((state) => state.importProject);
    const importProjects = useCanvasStore((state) => state.importProjects);
    const selectedIds = useCanvasUiStore((state) => state.selectedProjectIds);
    const setDeleteIds = useCanvasUiStore((state) => state.setDeleteProjectIds);

    const mode = searchParams.get("mode");
    const agentMode = mode === "new" || mode === "recent" || mode === "choose";
    const agentQuery = agentMode ? `?${searchParams.toString()}` : "";
    const enterProject = (id: string) => {
        const agentHash = hasAgentUrlBootstrap(window.location.hash) ? window.location.hash : "";
        navigate(`/canvas/${id}${agentQuery}${agentHash}`, { replace: Boolean(agentHash) });
    };
    const createAndEnter = () => enterProject(createProject(t("canvas.defaultTitle", { count: projects.length + 1 })));
    const importCanvas = async (file?: File) => {
        if (!file || importing.current || !hydrated) return;
        importing.current = true;
        setImportBusy(true);
        try {
            const zip = await readZip(file);
            const projectFile = zip.get("projects.json");
            if (!projectFile) throw new Error("missing projects.json");
            const data = JSON.parse(await projectFile.text()) as CanvasExportFile;
            if (MANAGED_STUDIO) {
                await flushStudioDocuments();
                validateCanvasArchive(data);
                // Check all archive bytes before writing any project or replacing a storage key.
                const prepared = await Promise.all(data.projects.map(async (item) => {
                    const keys = new Map<string, string>();
                    const files = await Promise.all(item.files.map(async (file) => {
                        const blob = zip.get(file.path);
                        if (!blob || blob.size !== file.bytes) throw new Error(s("备份文件缺失或长度不符"));
                        const typed = blob.slice(0, blob.size, file.mimeType);
                        if (file.sha256 && await blobHash(typed) !== file.sha256) throw new Error(s("备份文件摘要不符，尚未导入项目"));
                        const key = newManagedMediaKey(file.mimeType.startsWith("image/") ? "image" : "media");
                        keys.set(file.storageKey, key);
                        return { key, blob: typed };
                    }));
                    return { project: importedCanvasSnapshot(item.project, keys), files };
                }));
                for (const item of prepared) {
                    for (const file of item.files) await (file.key.startsWith("image:") ? setImageBlob(file.key, file.blob) : setMediaBlob(file.key, file.blob));
                }
                // Publish the entire archive only after every new file has committed.
                // A later-file failure must not leave earlier projects imported.
                importProjects(prepared.map((item) => item.project));
                await flushStudioDocuments();
                message.success(s("已导入离线画布和本机原件，任务不会因导入而重新提交"));
                return;
            }
            await Promise.all(
                data.projects.flatMap((project) =>
                    project.files.map(async (item) => {
                        const blob = zip.get(item.path);
                        if (!blob) return;
                        const typedBlob = blob.type ? blob : blob.slice(0, blob.size, item.mimeType);
                        await (item.storageKey.startsWith("image:") ? setImageBlob(item.storageKey, typedBlob) : setMediaBlob(item.storageKey, typedBlob));
                    }),
                ),
            );
            data.projects.forEach((item) => importProject(item.project));
            message.success(t("canvas.imported", { count: data.projects.length }));
        } catch (error) {
            message.error(error instanceof DOMException && error.name === "QuotaExceededError" ? s("本机存储空间不足，画布未加入项目列表。原有项目已保留，请先备份并释放空间后重试。") : error instanceof Error ? error.message : t("canvas.importFailed"));
        } finally {
            importing.current = false;
            setImportBusy(false);
            if (inputRef.current) inputRef.current.value = "";
        }
    };

    useEffect(() => {
        if (!hydrated || autoOpenRef.current || (mode !== "new" && mode !== "recent")) return;
        autoOpenRef.current = true;
        enterProject(mode === "new" ? createProject(t("canvas.defaultTitle", { count: projects.length + 1 })) : projects[0]?.id || createProject(t("canvas.defaultTitle", { count: projects.length + 1 })));
    }, [createProject, hydrated, mode, projects, t]);

    if (hydrated && (mode === "new" || mode === "recent")) return <main className="flex h-full items-center justify-center bg-background text-sm text-stone-500">{t("canvas.opening")}</main>;

    return (
        <main className="studio-projects-page h-full overflow-auto bg-background text-stone-950 dark:text-stone-100">
            <div className="studio-page studio-projects-content flex w-full flex-col gap-6">
                <header className="studio-page-heading flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-xs text-stone-500">{t("canvas.library")}</p>
                        <h1 className="mt-3 text-3xl font-semibold">{t("canvas.title")}</h1>
                    </div>
                    <div className="flex items-center gap-2">
                        {MANAGED_STUDIO && <Button icon={<BookOpen className="size-4" />} onClick={() => navigate("/library")}>{s("预设案例")}</Button>}
                        {selectedIds.length ? (
                            <>
                                <Button disabled={!hydrated} icon={<Download className="size-4" />} onClick={() => void exportCanvasProjects(projects.filter((project) => selectedIds.includes(project.id)), `${t("canvas.title")}-${selectedIds.length}`).catch((error) => message.error(error instanceof Error ? error.message : s("备份未完成")))}>
                                    {t("canvas.exportSelected")}
                                </Button>
                                <Button disabled={!hydrated} onClick={() => setDeleteIds(selectedIds)}>
                                    {t("canvas.deleteSelected")}
                                </Button>
                            </>
                        ) : null}
                        {projects.length ? (
                            <Button disabled={!hydrated} onClick={() => setDeleteIds(projects.map((project) => project.id))}>
                                {t("canvas.deleteAll")}
                            </Button>
                        ) : null}
                        <Button disabled={!hydrated || importBusy} loading={importBusy} icon={<FileUp className="size-4" />} onClick={() => inputRef.current?.click()}>
                            {t("canvas.import")}
                        </Button>
                        <Button disabled={!hydrated} type="primary" icon={<Plus className="size-4" />} onClick={createAndEnter}>
                            {t("canvas.create")}
                        </Button>
                    </div>
                </header>

                {MANAGED_STUDIO && <><div className="studio-controls"><Input.Search aria-label={s("搜索画布")} placeholder={s("搜索画布名称")} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} allowClear /><Select aria-label={s("画布归档筛选")} value={archive} onChange={(value) => { setArchive(value); setPage(1); }} options={[{ value: "active", label: s("正在创作") }, { value: "archived", label: s("已归档") }, { value: "all", label: s("全部画布") }]} /><Select aria-label={s("画布排序")} value={sort} onChange={setSort} options={[{ value: "updated", label: s("最近修改优先") }, { value: "name", label: s("按名称排序") }]} /></div><p className="studio-note">{s("找到")}{listed.length} {s("个画布。置顶和归档仅整理本机列表，项目与原件继续保留。")}</p>{library.error && <p role="alert">{library.error}</p>}</>}
                {!hydrated ? (
                    <section className="flex min-h-[360px] items-center justify-center border-y border-stone-200 text-sm text-stone-500 dark:border-stone-800">{t("canvas.loading")}</section>
                ) : projects.length ? (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {(MANAGED_STUDIO ? pageItems(listed, page) : projects).map((project) => (
                            <CanvasProjectCard key={project.id} project={project} />
                        ))}
                    </div>
                ) : (
                    <section className="flex min-h-[360px] flex-col items-center justify-center border-y border-stone-200 text-center dark:border-stone-800">
                        <h2 className="text-xl font-medium">{t("canvas.empty")}</h2>
                        <p className="mt-3 text-sm text-stone-500">{t("canvas.emptyDescription")}</p>
                        <Button type="primary" className="mt-6" icon={<Plus className="size-4" />} onClick={createAndEnter}>
                            {t("canvas.create")}
                        </Button>
                    </section>
                )}
                {MANAGED_STUDIO && hydrated && projects.length > 0 && <>{!listed.length && <Empty description={s("没有匹配的画布，请调整搜索或归档筛选")} />}<div className="studio-pagination"><Pagination current={Math.min(page, Math.max(1, Math.ceil(listed.length / libraryPageSize)))} pageSize={libraryPageSize} total={listed.length} onChange={setPage} showSizeChanger={false} hideOnSinglePage /></div></>}
            </div>

            <input ref={inputRef} type="file" accept="application/zip,.zip" className="hidden" onChange={(event) => void importCanvas(event.target.files?.[0])} />
            <CanvasDeleteProjectsDialog />
        </main>
    );
}
