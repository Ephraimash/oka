//import { PAGE_META } from "../../../types/homePage.data";
import type { NavId } from "../../../types/homePage.types";

interface PageHeaderProps {
  activeNav: NavId;
  query: string;
  onResetQuery: () => void;
}

export default function PageHeader({ query, onResetQuery }: PageHeaderProps) {
  return (
    <div className="ms-pageheader">
      {query.trim() && (
        <div className="ms-filter-badge">
          Filtering by <strong>"{query}"</strong>
          <button
            type="button"
            onClick={onResetQuery}
            className="ms-filter-badge__clear"
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
}
