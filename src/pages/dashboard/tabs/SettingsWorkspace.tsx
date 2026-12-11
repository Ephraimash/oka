import { useEffect, useState } from "react";

type Appearance = "light" | "dark" | "system";
interface Preferences {
  appearance: Appearance;
  timeZone: string;
  language: string;
  cameraOn: boolean;
  microphoneOn: boolean;
  cameraId: string;
  microphoneId: string;
}

const SETTINGS_KEY = "oka-preferences";
const defaultPreferences: Preferences = {
  appearance: "light",
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  language: "en",
  cameraOn: true,
  microphoneOn: true,
  cameraId: "",
  microphoneId: "",
};
const timeZones = [
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Asia/Tokyo",
];

function readPreferences(): Preferences {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    const preferences: unknown = stored ? JSON.parse(stored) : {};
    if (typeof preferences === "object" && preferences !== null) {
      return { ...defaultPreferences, ...preferences };
    }
  } catch (error) {
    console.error("Could not read appearance settings:", error);
  }
  return defaultPreferences;
}

export default function SettingsWorkspace() {
  const [preferences, setPreferences] = useState<Preferences>(readPreferences);
  const { appearance, timeZone } = preferences;
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(preferences));
      const activeAppearance =
        appearance === "system"
          ? window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light"
          : appearance;
      document.documentElement.dataset.appearance = activeAppearance;
      document.documentElement.lang = preferences.language;
    } catch (error) {
      console.error("Could not save appearance settings:", error);
    }
  }, [appearance, timeZone, preferences]);

  useEffect(() => {
    if (appearance !== "system") return;
    const preference = window.matchMedia("(prefers-color-scheme: dark)");
    const applyPreference = () => {
      document.documentElement.dataset.appearance = preference.matches
        ? "dark"
        : "light";
    };
    applyPreference();
    preference.addEventListener("change", applyPreference);
    return () => preference.removeEventListener("change", applyPreference);
  }, [appearance]);

  useEffect(() => {
    let active = true;
    navigator.mediaDevices
      ?.enumerateDevices()
      .then((items) => {
        if (active) setDevices(items);
      })
      .catch((error: unknown) => {
        console.error("Could not list available audio/video devices:", error);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <div className="wk--set [width:100%] [max-width:760px] [display:flex] [flex-direction:column] [justify-content:center] [align-items:center]">
        <article className="wk__card wk__settings [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [background:var(--ms-surface)] [box-shadow:var(--ms-shadow-sm)] [padding:clamp(18px,_2.2vw,_26px)] [&_select]:[min-width:170px] [&_select]:[height:38px] [&_select]:[padding:0_10px] [&_select]:[border:1px_solid_var(--ms-border-strong)] [&_select]:[border-radius:var(--ms-radius-sm)] [&_select]:[background:var(--ms-surface)] [&_select]:[color:var(--ms-text-main)] [&_select]:[font:inherit] [&_select:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&_select:focus-visible]:[outline-offset:2px] [width:100%] [max-width:800px] [padding:6px_22px] [&_label]:[display:flex] [&_label]:[justify-content:space-between] [&_label]:[align-items:center] [&_label]:[gap:20px] [&_label]:[padding:18px_0] [&_label]:[border-bottom:1px_solid_var(--ms-border)] [&_label:last-child]:[border-bottom:0] [&_label_span]:[display:grid] [&_label_span]:[gap:4px] [&_label_small]:[color:var(--ms-text-muted)] max-[680px]:[&_label]:[align-items:flex-start] max-[680px]:[&_label]:[flex-direction:column] max-[680px]:[&_select]:[width:100%] [&_label]:[min-height:76px] [&_label_strong]:[color:var(--ms-text-main)]">
          <label>
            <span>
              <strong>Appearance</strong>
              <small>Choose the surface you prefer.</small>
            </span>
            <select
              value={appearance}
              onChange={(event) =>
                setPreferences((current) => ({
                  ...current,
                  appearance: event.target.value as Appearance,
                }))
              }
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
          </label>
          <label>
            <span>
              <strong>Time zone</strong>
              <small>Used for your home-screen clock and date.</small>
            </span>
            <select
              value={timeZone}
              onChange={(event) =>
                setPreferences((current) => ({
                  ...current,
                  timeZone: event.target.value,
                }))
              }
            >
              {Array.from(new Set([timeZone, ...timeZones])).map((zone) => (
                <option key={zone} value={zone}>
                  {zone.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>
              <strong>Language</strong>
              <small>
                Saved as a preference; interface translations are coming soon.
              </small>
            </span>
            <select
              value={preferences.language}
              onChange={(event) =>
                setPreferences((current) => ({
                  ...current,
                  language: event.target.value,
                }))
              }
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="es">Español</option>
            </select>
          </label>
          <label>
            <span>
              <strong>Default camera</strong>
              <small>Choose the camera used for new meetings.</small>
            </span>
            <select
              value={preferences.cameraId}
              onChange={(event) =>
                setPreferences((current) => ({
                  ...current,
                  cameraId: event.target.value,
                }))
              }
            >
              <option value="">System default</option>
              {devices
                .filter((device) => device.kind === "videoinput")
                .map((device, index) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label || `Camera ${index + 1}`}
                  </option>
                ))}
            </select>
          </label>
          <label>
            <span>
              <strong>Default microphone</strong>
              <small>Choose the microphone used for new meetings.</small>
            </span>
            <select
              value={preferences.microphoneId}
              onChange={(event) =>
                setPreferences((current) => ({
                  ...current,
                  microphoneId: event.target.value,
                }))
              }
            >
              <option value="">System default</option>
              {devices
                .filter((device) => device.kind === "audioinput")
                .map((device, index) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label || `Microphone ${index + 1}`}
                  </option>
                ))}
            </select>
          </label>
          <label>
            <span>
              <strong>Camera at start</strong>
              <small>Set whether to join with video.</small>
            </span>
            <select
              value={preferences.cameraOn ? "on" : "off"}
              onChange={(event) =>
                setPreferences((current) => ({
                  ...current,
                  cameraOn: event.target.value === "on",
                }))
              }
            >
              <option value="on">Camera on</option>
              <option value="off">Camera off</option>
            </select>
          </label>
          <label>
            <span>
              <strong>Microphone at start</strong>
              <small>Set whether to join unmuted.</small>
            </span>
            <select
              value={preferences.microphoneOn ? "on" : "off"}
              onChange={(event) =>
                setPreferences((current) => ({
                  ...current,
                  microphoneOn: event.target.value === "on",
                }))
              }
            >
              <option value="on">Microphone on</option>
              <option value="off">Start muted</option>
            </select>
          </label>
        </article>
      </div>
    </>
  );
}
