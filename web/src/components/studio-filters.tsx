import { Children, useId, useState, type ReactNode } from "react";
import { Button } from "antd";
import { SlidersHorizontal } from "lucide-react";
import { s, useStudioTranslation } from "@/i18n/studio";

export default function StudioFilters({ children, count, reset }: { children: ReactNode; count: number; reset: () => void }) {
    useStudioTranslation();
    const [expanded, setExpanded] = useState(false);
    const id = useId(), controls = Children.toArray(children);
    return <section className="studio-filter-panel" aria-label={s("筛选与排序")} data-expanded={expanded}>
        <div className="studio-filter-panel-actions"><Button className="studio-filter-toggle" aria-expanded={expanded} aria-controls={id} icon={<SlidersHorizontal size={15} />} onClick={() => setExpanded(!expanded)}>{s("筛选与排序")}{count ? ` · ${count}` : ""}</Button>{count > 0 && <Button type="text" onClick={reset}>{s("重置筛选")}</Button>}</div>
        <div className="studio-controls">{controls.slice(0, 2)}<div id={id} className="studio-advanced-filters">{controls.slice(2)}</div></div>
    </section>;
}
