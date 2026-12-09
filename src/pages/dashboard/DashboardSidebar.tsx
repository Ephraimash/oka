import { Icon } from "../../components/svgIcons";
import { navItems } from "../../types/homePage.data";
import type { NavId } from "../../types/homePage.types";

interface DashboardSidebarProps {
  activeNav: NavId;
  onNavigate: (id: NavId) => void;
}

export default function DashboardSidebar({
  activeNav,
  onNavigate,
}: DashboardSidebarProps) {
  return (
    <aside className="ms-rail" aria-label="Sidebar navigation">
      {/* Drag strip above logo */}
      <div className="ms-rail__drag-strip" data-tauri-drag-region />

      <div className="ms-rail__brand">
        <div className="ms-rail__logo">
          <Icon name="video" size={18} />
        </div>
        <span className="ms-rail__brand-text">Oka</span>
      </div>

      <nav className="ms-rail__nav" aria-label="Main sections">
        {navItems.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`ms-navbtn ${isActive ? "is-active" : ""}`}
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? "page" : undefined}
              title={item.label}
            >
              <span className="ms-navbtn__iconwrap">
                <Icon name={item.icon} size={22} />
                {item.badge && (
                  <span className="ms-navbtn__badge">{item.badge}</span>
                )}
              </span>
              <span className="ms-navbtn__label">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Drag strip between nav and avatar */}
      <div
        className="ms-rail__drag-strip ms-rail__drag-strip--flex"
        data-tauri-drag-region
      />

      <div className="ms-rail__footer">
        <div className="ms-profile-card">
          <div className="ms-avatar-wrap">
            <span className="ms-avatar ms-avatar--sidebar">AJ</span>
            <span className="ms-presence is-online" title="Online" />
          </div>
        </div>
      </div>
    </aside>
  );
}
