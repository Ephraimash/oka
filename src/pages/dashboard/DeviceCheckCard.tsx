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
      className={`ms-device-card ${status ? "is-ready" : checking ? "is-testing" : ""}`}
    >
      <div className="ms-device-card__icon-box">
        <Icon name={icon} size={20} />
      </div>

      <div className="ms-device-card__content">
        <div className="ms-device-card__title-row">
          <span className="ms-device-card__title">{name}</span>
          <span className={`ms-device-card__chip ${status ? "is-ready" : ""}`}>
            {status
              ? "Operational"
              : checking
                ? "Testing Signal…"
                : "Pending Check"}
          </span>
        </div>
        <span className="ms-device-card__desc">{description}</span>

        {isAudio && (
          <div className="ms-audio-meter">
            {Array.from({ length: 8 }, (_, index) => (
              <span
                key={index}
                className={`ms-audio-bar ${checking || status ? "is-active" : ""}`}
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
          <Icon name="check-circle" size={20} className="ms-text-emerald" />
        ) : checking ? (
          <span className="ms-spinner ms-spinner--sm" />
        ) : (
          <span className="ms-device-card__dot" />
        )}
      </div>
    </div>
  );
}
