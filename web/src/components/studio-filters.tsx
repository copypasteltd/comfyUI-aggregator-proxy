import { Children, useId, useState, type ReactNode } from "react";
import { Button, Tag } from "antd";
import { SlidersHorizontal } from "lucide-react";
import { s, useStudioTranslation } from "@/i18n/studio";

export type StudioFilterChip = { id: string; label: string; remove: () => void };
export function activeFilter(id: string, label: string, active: boolean, remove: () => void): StudioFilterChip[] { return active ? [{ id, label, remove }] : []; }
export default function StudioFilters({ children, count, reset, active = [] }: { children: ReactNode; count: number; reset: () => void; active?: StudioFilterChip[] }) {
    useStudioTranslation();
    const [expanded, setExpanded] = useState(false), [fullSummary, setFullSummary] = useState(false);
    const id = useId(), controls = Children.toArray(children);
    return <section className="studio-filter-panel" aria-label={s("筛选与排序")} data-expanded={expanded}>
        <div className="studio-filter-panel-actions"><Button className="studio-filter-toggle" aria-expanded={expanded} aria-controls={id} icon={<SlidersHorizontal size={15} />} onClick={() => setExpanded(!expanded)}>{s("筛选与排序")}{count ? ` · ${count}` : ""}</Button>{count > 0 && <Button type="text" onClick={reset}>{s("重置筛选")}</Button>}</div>
        {active.length > 0 && <><div className="studio-filter-summary" data-full={fullSummary} aria-label={s("当前筛选")}>{active.map(chip => <Tag key={chip.id}><span title={chip.label}>{chip.label}</span><button type="button" aria-label={s("移除此筛选：{{label}}", { label: chip.label })} onClick={chip.remove}>×</button></Tag>)}</div><Button className="studio-filter-summary-toggle" type="text" aria-expanded={fullSummary} onClick={() => setFullSummary(!fullSummary)}>{s(fullSummary ? "收起筛选摘要" : "查看完整筛选条件")}</Button></>}
        <div className="studio-controls">{controls.slice(0, 2)}<div id={id} className="studio-advanced-filters">{controls.slice(2)}</div></div>
    </section>;
}
