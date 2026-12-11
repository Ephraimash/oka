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
    <aside className="ms-rail [width:224px] [min-width:224px] [background:var(--ms-surface)] [border-right:1px_solid_var(--ms-border)] [display:flex] [flex-direction:column] [padding:18px_12px_16px] [position:sticky] [top:0] [height:100vh] [z-index:40] min-[900px]:max-[1200px]:[width:72px] min-[900px]:max-[1200px]:[min-width:72px] min-[900px]:max-[1200px]:[padding:18px_8px_16px] max-[860px]:[position:fixed] max-[860px]:[top:auto] max-[860px]:[bottom:0] max-[860px]:[left:0] max-[860px]:[right:0] max-[860px]:[width:100%] max-[860px]:[min-width:100%] max-[860px]:[height:64px] max-[860px]:[flex-direction:row] max-[860px]:[padding:0_8px] max-[860px]:[border-right:none] max-[860px]:[border-top:1px_solid_var(--ms-border)] max-[860px]:[justify-content:space-around]" aria-label="Sidebar navigation">
      {/* Drag strip above logo */}
      <div className="ms-rail__drag-strip [width:100%] [height:8px] [flex-shrink:0] max-[860px]:[display:none]" data-tauri-drag-region />

      <div className="ms-rail__brand [display:flex] [align-items:center] [justify-content:flex-start] [width:100%] [padding:0_12px] [gap:10px] [margin-bottom:30px] [pointer-events:none] min-[900px]:max-[1200px]:[justify-content:center] min-[900px]:max-[1200px]:[padding:0] max-[860px]:[display:none]">
        <div className="ms-rail__logo [width:36px] [height:36px] [border-radius:11px] [background:var(--ms-primary)] [color:#ffffff] [display:grid] [place-items:center]">
          <Icon name="video" size={18} />
        </div>
        <span className="ms-rail__brand-text [font-size:16px] [font-weight:700] [letter-spacing:-0.03em] [color:var(--ms-text-main)] min-[900px]:max-[1200px]:[display:none]">Oka</span>
      </div>

      <nav className="ms-rail__nav [display:flex] [flex-direction:column] [align-items:stretch] [gap:4px] [width:100%] min-[900px]:max-[1200px]:[align-items:center] max-[860px]:[flex-direction:row] max-[860px]:[justify-content:flex-start] max-[860px]:[gap:2px] max-[860px]:[overflow-x:auto] max-[860px]:[scrollbar-width:none] max-[860px]:[&::-webkit-scrollbar]:[display:none]" aria-label="Main sections">
        {navItems.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`ms-navbtn ${isActive ? "is-active" : ""} [position:relative] [width:100%] [min-height:44px] [display:flex] [flex-direction:row] [align-items:center] [justify-content:flex-start] [gap:12px] [border:none] [background:transparent] [color:var(--ms-text-muted)] [border-radius:var(--ms-radius-md)] [cursor:pointer] [-webkit-app-region:no-drag] [transition:background-color_0.14s_ease,_color_0.14s_ease] [padding:0_12px] [text-align:left] [&:hover]:[background:var(--ms-surface-hover)] [&:hover]:[color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&.is-active]:[background:var(--ms-primary-soft)] [&.is-active]:[color:var(--ms-primary-text)] [&.is-active::before]:[content:''] [&.is-active::before]:[position:absolute] [&.is-active::before]:[left:0] [&.is-active::before]:[top:10px] [&.is-active::before]:[bottom:10px] [&.is-active::before]:[width:3px] [&.is-active::before]:[border-radius:0_3px_3px_0] [&.is-active::before]:[background:var(--ms-primary)] min-[900px]:max-[1200px]:[justify-content:center] min-[900px]:max-[1200px]:[gap:0] min-[900px]:max-[1200px]:[padding:0] max-[860px]:[width:64px] max-[860px]:[min-width:64px] max-[860px]:[flex:0_0_64px] max-[860px]:[height:100%] max-[860px]:[min-height:0] max-[860px]:[flex-direction:column] max-[860px]:[justify-content:center] max-[860px]:[gap:4px] max-[860px]:[padding:0_4px] max-[860px]:[border-radius:0] max-[860px]:[text-align:center] max-[860px]:[&.is-active::before]:[display:none] [.ms-segmented-control_button&]:[background:var(--ms-surface)] [.ms-segmented-control_button&]:[border-color:var(--ms-border)] [.ms-segmented-control_button&]:[color:var(--ms-text-main)] [.ms-segmented-control_button&]:[font-weight:600]`}
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? "page" : undefined}
              title={item.label}
            >
              <span className="ms-navbtn__iconwrap [position:relative] [display:grid] [place-items:center] [width:20px]">
                <Icon name={item.icon} size={22} />
                {item.badge && (
                  <span className="ms-navbtn__badge [position:absolute] [top:-4px] [right:-8px] [min-width:18px] [height:18px] [padding:0_5px] [background:var(--ms-danger)] [color:#ffffff] [font-size:var(--ms-text-xs)] [font-weight:600] [line-height:18px] [text-align:center] [border-radius:999px]">{item.badge}</span>
                )}
              </span>
              <span className="ms-navbtn__label [font-size:var(--ms-text-sm)] [font-weight:500] [letter-spacing:normal] [.ms-navbtn.is-active_&]:[font-weight:600] [.ms-navbtn.is-active_&]:[color:var(--ms-primary-text)] min-[900px]:max-[1200px]:[position:absolute] min-[900px]:max-[1200px]:[width:1px] min-[900px]:max-[1200px]:[height:1px] min-[900px]:max-[1200px]:[overflow:hidden] min-[900px]:max-[1200px]:[clip:rect(0,_0,_0,_0)] min-[900px]:max-[1200px]:[white-space:nowrap] max-[860px]:[font-size:10px] max-[860px]:[white-space:nowrap]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Drag strip between nav and avatar */}
      <div
        className="ms-rail__drag-strip ms-rail__drag-strip--flex [width:100%] [height:8px] [flex-shrink:0] max-[860px]:[display:none] [flex:1]"
        data-tauri-drag-region
      />

      <div className="ms-rail__footer [width:100%] [display:flex] [justify-content:flex-start] [padding:12px_8px_0] [border-top:1px_solid_var(--ms-border)] min-[900px]:max-[1200px]:[justify-content:center] min-[900px]:max-[1200px]:[padding-right:0] min-[900px]:max-[1200px]:[padding-left:0] max-[860px]:[display:none]">
        <div className="ms-profile-card [display:flex] [flex-direction:column] [align-items:center] [gap:4px]">
          <div className="ms-avatar-wrap [position:relative] [width:40px] [height:40px] [display:grid] [place-items:center]">
            <span className="ms-avatar ms-avatar--sidebar [width:40px] [height:40px] [border-radius:50%] [background:var(--ms-primary-soft)] [color:var(--ms-primary-text)] [font-size:var(--ms-text-xs)] [font-weight:600] [display:grid] [place-items:center] [color:#ffffff] [font-size:0.82rem] [font-weight:700]">AJ</span>
            <span className="ms-presence is-online [.ms-avatar-wrap_>_&]:[position:absolute] [.ms-avatar-wrap_>_&]:[right:0] [.ms-avatar-wrap_>_&]:[bottom:0] [.ms-avatar-wrap_>_&]:[width:10px] [.ms-avatar-wrap_>_&]:[height:10px] [.ms-avatar-wrap_>_&]:[border-radius:50%] [.ms-avatar-wrap_>_&]:[border:2px_solid_var(--ms-surface)] [&.is-online]:[background:var(--ms-emerald)] [&.is-offline]:[background:var(--ms-text-subtle)] [position:absolute] [bottom:0] [right:0] [width:12px] [height:12px] [border-radius:50%] [border:2px_solid_var(--ms-surface)]" title="Online" />
          </div>
        </div>
      </div>
    </aside>
  );
}
