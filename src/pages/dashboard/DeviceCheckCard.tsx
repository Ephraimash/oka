import { Icon } from "../../components/svgIcons";
import type { IconName } from "../../components/svgIcons";

interface DeviceCheckCardProps {
  name: string;
  icon: IconName;
  description: string;
  status: boolean;
  checking: boolean;
  isAudio?: boolean;
  audioLevel?: number;
}

export default function DeviceCheckCard({
  name,
  icon,
  description,
  status,
  checking,
  isAudio,
  audioLevel = 0,
}: DeviceCheckCardProps) {
  return (
    <div
      className={`ms-device-card ${status ? "is-ready" : checking ? "is-testing" : ""} [display:flex] [align-items:center] [gap:16px] [padding:16px_20px] [background:var(--ms-surface)] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-md)] [transition:background-color_0.2s_ease,_border-color_0.2s_ease] [&.is-ready]:[border-color:rgba(var(--ms-success-rgb),_0.4)] [&.is-ready]:[background:var(--ms-emerald-soft)] [&.is-testing]:[border-color:rgba(var(--ms-primary-rgb),_0.4)] [&.is-testing]:[background:var(--ms-primary-soft)]`}
    >
      <div className="ms-device-card__icon-box [width:44px] [height:44px] [border-radius:var(--ms-radius-sm)] [background:var(--ms-surface-alt)] [color:var(--ms-text-muted)] [display:grid] [place-items:center] [flex-shrink:0] [.ms-device-card.is-ready_&]:[background:var(--ms-surface)] [.ms-device-card.is-ready_&]:[color:var(--ms-emerald)]">
        <Icon name={icon} size={20} />
      </div>

      <div className="ms-device-card__content [flex:1]">
        <div className="ms-device-card__title-row [display:flex] [align-items:center] [gap:10px]">
          <span className="ms-device-card__title [font-weight:700] [font-size:0.95rem] [color:var(--ms-text-main)]">{name}</span>
          <span className={`ms-device-card__chip ${status ? "is-ready" : ""} [font-size:0.72rem] [font-weight:700] [color:var(--ms-text-muted)] [background:var(--ms-surface-hover)] [padding:1px_8px] [border-radius:999px] [&.is-ready]:[background:var(--ms-emerald-soft)] [&.is-ready]:[color:var(--ms-success-text)]`}>
            {status
              ? "Operational"
              : checking
                ? "Testing Signal…"
                : "Pending Check"}
          </span>
        </div>
        <span className="ms-device-card__desc [display:block] [font-size:0.78rem] [color:var(--ms-text-muted)] [margin-top:2px]">{description}</span>

        {isAudio && (
          <div className="ms-audio-meter [display:flex] [align-items:flex-end] [gap:3px] [height:16px] [margin-top:8px]">
            {Array.from({ length: 8 }, (_, index) => (
              <span
                key={index}
                className={`ms-audio-bar ${checking || status ? "is-active" : ""} [width:4px] [height:4px] [background:var(--ms-meter-track)] [border-radius:2px] [transition:height_0.15s_ease] [&.is-active]:[background:var(--ms-primary)] [.ms-segmented-control_button&]:[background:var(--ms-surface)] [.ms-segmented-control_button&]:[border-color:var(--ms-border)] [.ms-segmented-control_button&]:[color:var(--ms-text-main)] [.ms-segmented-control_button&]:[font-weight:600]`}
                style={{
                  height: `${Math.max(4, audioLevel * (0.65 + index * 0.05))}px`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      <div className="ms-device-card__indicator">
        {status ? (
          <Icon name="check-circle" size={20} className="ms-text-emerald [color:var(--ms-emerald)]" />
        ) : checking ? (
          <span className="ms-spinner ms-spinner--sm [display:inline-block] [width:16px] [height:16px] [border:2px_solid_var(--ms-border-strong)] [border-top-color:currentColor] [border-radius:50%] [animation:msSpin_0.7s_linear_infinite] [width:14px] [height:14px] [border-width:2px] [color:var(--ms-primary-text)]" />
        ) : (
          <span className="ms-device-card__dot [width:10px] [height:10px] [border-radius:50%] [background:var(--ms-meter-track)]" />
        )}
      </div>
    </div>
  );
}
