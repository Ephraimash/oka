//import { PAGE_META } from "../../../types/homePage.data";
import type { NavId } from "../../../types/homePage.types";

interface PageHeaderProps {
  activeNav: NavId;
  query: string;
  onResetQuery: () => void;
}

export default function PageHeader({ query, onResetQuery }: PageHeaderProps) {
  return (
    <div className="ms-pageheader [display:flex] [align-items:flex-start] [justify-content:space-between] [flex-wrap:wrap] [gap:16px] [margin-bottom:24px] [&:empty]:[display:none]">
      {query.trim() && (
        <div className="ms-filter-badge [display:inline-flex] [align-items:center] [gap:8px] [background:var(--ms-primary-soft)] [color:var(--ms-primary-text)] [border:1px_solid_rgba(var(--ms-primary-rgb),_0.2)] [padding:6px_14px] [border-radius:999px] [font-size:0.82rem]">
          Filtering by <strong>"{query}"</strong>
          <button
            type="button"
            onClick={onResetQuery}
            className="ms-filter-badge__clear [border:none] [background:transparent] [color:var(--ms-primary-text)] [font-weight:700] [cursor:pointer] [text-decoration:underline] [padding:0]"
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
}
