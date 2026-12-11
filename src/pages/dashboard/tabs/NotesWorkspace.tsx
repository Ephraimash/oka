import { useEffect, useRef, useState } from "react";
import { Icon } from "../../../components/svgIcons";

type SavedNotes = Record<string, string>;
const NOTES_KEY = "oka-meeting-notes";
const DEFAULT_NOTES: SavedNotes = {
  "Weekly planning": "",
  "Project notes": "",
};

function readNotes(): SavedNotes {
  try {
    const stored = localStorage.getItem(NOTES_KEY);
    if (!stored) return DEFAULT_NOTES;

    const notes = JSON.parse(stored);

    if (typeof notes === "object" && notes !== null && !Array.isArray(notes)) {
      return notes as SavedNotes;
    }
  } catch (error) {
    console.error("Could not read meeting notes:", error);
  }
  return DEFAULT_NOTES;
}

/* ---------- Speech recognition (minimal types) ----------
   TypeScript's DOM lib doesn't ship these, so we describe only what we use. */

interface SpeechAlternativeLite {
  transcript: string;
}
interface SpeechResultLite {
  isFinal: boolean;
  [index: number]: SpeechAlternativeLite;
}
interface SpeechEventLite {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechResultLite };
}
interface RecognizerLite {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechEventLite) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognizerCtor = new () => RecognizerLite;

const getRecognizerCtor = (): RecognizerCtor | null => {
  const w = window as unknown as {
    SpeechRecognition?: RecognizerCtor;
    webkitSpeechRecognition?: RecognizerCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const speechErrorMessage = (code: string): string => {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow it in your browser or app settings.";
    case "audio-capture":
      return "No microphone was found.";
    case "network":
      return "The speech service can't be reached. Check your connection.";
    default:
      return `Recording stopped (${code}).`;
  }
};

const formatClock = (seconds: number): string =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(
    seconds % 60,
  ).padStart(2, "0")}`;

type RecordState = "idle" | "recording" | "paused";

function RecIcon({ name }: { name: "mic" | "pause" | "play" | "stop" }) {
  const common = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    "aria-hidden": true,
  } as const;

  switch (name) {
    case "mic":
      return (
        <svg
          {...common}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0" />
          <path d="M12 18v3" />
        </svg>
      );
    case "pause":
      return (
        <svg {...common} fill="currentColor">
          <rect x="6" y="5" width="4" height="14" rx="1.2" />
          <rect x="14" y="5" width="4" height="14" rx="1.2" />
        </svg>
      );
    case "play":
      return (
        <svg {...common} fill="currentColor">
          <path d="M7 4.8v14.4a1 1 0 0 0 1.5.86l12-7.2a1 1 0 0 0 0-1.72l-12-7.2A1 1 0 0 0 7 4.8Z" />
        </svg>
      );
    case "stop":
      return (
        <svg {...common} fill="currentColor">
          <rect x="6" y="6" width="12" height="12" rx="2.2" />
        </svg>
      );
  }
}

export default function NotesWorkspace() {
  const initialNotes = readNotes();
  const [notes, setNotes] = useState<SavedNotes>(initialNotes);
  const [noteTitle, setNoteTitle] = useState(
    Object.keys(initialNotes)[0] ?? "",
  );
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">(
    "saved",
  );
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeNote = notes[noteTitle] ?? "";

  // Audio-to-text state
  const [recordState, setRecordState] = useState<RecordState>("idle");
  const [interim, setInterim] = useState("");
  const [micError, setMicError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [supportsSpeech] = useState(() => getRecognizerCtor() !== null);
  const recognizerRef = useRef<RecognizerLite | null>(null);
  // The ref mirrors state so async speech callbacks always see the latest value
  const recordStateRef = useRef<RecordState>("idle");

  // Debounced save: prevents localStorage jank on every keystroke
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      try {
        localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
        setSaveStatus("saved");
      } catch (error) {
        console.error("Could not save meeting notes:", error);
        setSaveStatus("error");
      }
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [notes]);

  const saveNotes = () => {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
      setSaveStatus("saved");
    } catch (error) {
      console.error("Could not save meeting notes:", error);
      setSaveStatus("error");
    }
  };

  // Auto-resize textarea to fit content
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [activeNote]);

  // Recording timer (ticks only while actively recording, not while paused)
  useEffect(() => {
    if (recordState !== "recording") return;
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recordState]);

  // Release the microphone if the tab/component goes away mid-recording
  useEffect(
    () => () => {
      recordStateRef.current = "idle";
      recognizerRef.current?.abort();
    },
    [],
  );

  const changeRecordState = (next: RecordState) => {
    recordStateRef.current = next;
    setRecordState(next);
  };

  const appendTranscript = (title: string, text: string) => {
    const clean = text.trim();
    if (!clean || !title) return;
    setSaveStatus("saving");
    setNotes((curr) => {
      const existing = curr[title] ?? "";
      const separator = existing && !/\s$/.test(existing) ? " " : "";
      return { ...curr, [title]: existing + separator + clean };
    });
  };

  const startRecognizer = (title: string) => {
    const Ctor = getRecognizerCtor();
    if (!Ctor) return;

    const recognizer = new Ctor();
    recognizer.continuous = true;
    recognizer.interimResults = true;
    recognizer.lang = navigator.language || "en-US";

    recognizer.onresult = (event) => {
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) appendTranscript(title, result[0].transcript);
        else interimText += result[0].transcript;
      }
      setInterim(interimText);
    };

    recognizer.onerror = (event) => {
      // "no-speech" just means a quiet moment; keep going
      if (event.error === "no-speech" || event.error === "aborted") return;
      setMicError(speechErrorMessage(event.error));
      changeRecordState("idle");
    };

    recognizer.onend = () => {
      setInterim("");
      // Browsers end continuous sessions after a pause in speech.
      // Restart while the user still wants to record.
      if (
        recognizerRef.current === recognizer &&
        recordStateRef.current === "recording"
      ) {
        try {
          recognizer.start();
        } catch {
          changeRecordState("idle");
        }
      }
    };

    recognizerRef.current = recognizer;
    try {
      recognizer.start();
    } catch (error) {
      console.error("Could not start recording:", error);
      setMicError("Could not start recording. Try again.");
      changeRecordState("idle");
    }
  };

  const startRecording = () => {
    setMicError("");
    setElapsed(0);
    changeRecordState("recording");
    startRecognizer(noteTitle);
  };

  const pauseRecording = () => {
    changeRecordState("paused");
    recognizerRef.current?.stop();
  };

  const resumeRecording = () => {
    setMicError("");
    changeRecordState("recording");
    startRecognizer(noteTitle);
  };

  const stopRecording = () => {
    if (recordStateRef.current === "idle") return;
    changeRecordState("idle");
    recognizerRef.current?.stop();
    setInterim("");
  };

  const titles = Object.keys(notes);

  return (
    <>
      <section className="wk_container [border:0] [width:min(100%,_1120px)] [margin:0_auto] [padding:0]">
        <header className="wk__heading [display:flex] [align-items:flex-end] [justify-content:space-between] [gap:24px] [margin-bottom:28px] [&_h1]:[margin:8px_0_6px] [&_h1]:[font-size:clamp(1.8rem,_3.2vw,_2.5rem)] [&_h1]:[letter-spacing:-0.04em] [&_h1]:[line-height:1.12] [&_p]:[margin:0] [&_p]:[color:var(--ms-text-muted)] max-[680px]:[align-items:flex-start] max-[680px]:[flex-direction:column] [&_p]:[line-height:1.55] [&_h1]:[max-width:22ch] [&_h1]:[color:var(--ms-text-main)] [&_h1]:[text-wrap:balance] [flex-wrap:wrap] [&_>_div]:[min-width:0] [&_h1]:[font-family:var(--ms-font-display)] [&_h1]:[font-weight:800] [&_p]:[font-size:0.88rem] max-[680px]:[gap:16px]">
          <div>
            <span className="wk__eyebrow [color:var(--ms-primary-text)] [font-size:0.7rem] [font-weight:700] [letter-spacing:0.12em]">A PLACE TO THINK</span>
            <h1>Keep the thread.</h1>
            <p>Your notes save automatically on this device.</p>
          </div>
          <label className="wk__select-label [display:grid] [gap:5px] [color:var(--ms-text-muted)] [font-size:0.78rem] [&_select]:[min-width:200px] [&_select]:[height:40px] [&_select]:[padding:0_36px_0_14px] [&_select]:[border:1px_solid_var(--ms-border-strong)] [&_select]:[border-radius:var(--ms-radius-md)] [&_select]:[background:var(--ms-surface)] [&_select]:[color:var(--ms-text-main)] [&_select]:[font:inherit] [&_select:focus-visible]:[outline:none] [&_select:focus-visible]:[outline-offset:2px] [&_select]:[background-color:var(--ms-surface)] [&_select]:[font-size:0.88rem] [&_select]:[font-weight:500] [&_select]:[cursor:pointer] [&_select]:[background-repeat:no-repeat] [&_select]:[background-position:right_12px_center] [&_select]:[transition:border-color_0.15s_ease,_box-shadow_0.15s_ease,_background-color_0.15s_ease] [&_select:hover]:[border-color:rgba(var(--ms-primary-rgb),_0.5)] [&_select:focus-visible]:[border-color:var(--ms-primary)] [&_select:focus-visible]:[box-shadow:0_0_0_3px_rgba(var(--ms-primary-rgb),_0.14)] [&_select:disabled]:[opacity:0.55] [&_select:disabled]:[cursor:not-allowed] max-[680px]:[width:100%] max-[680px]:[&_select]:[width:100%]">
            Meeting
            <select
              value={noteTitle}
              onChange={(e) => {
                // Stop first so a recording never lands in the wrong note
                stopRecording();
                setNoteTitle(e.target.value);
              }}
              disabled={titles.length === 0}
            >
              {titles.map((title) => (
                <option key={title}>{title}</option>
              ))}
            </select>
          </label>
        </header>

        <article className="wk__card wk__notes-card [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [background:var(--ms-surface)] [box-shadow:var(--ms-shadow-sm)] [padding:clamp(18px,_2.2vw,_26px)] [min-height:min(60vh,_580px)] [display:flex] [flex-direction:column] [&_textarea]:[flex:1] [&_textarea]:[height:280px] [&_textarea]:[width:100%] [&_textarea]:[margin:18px_0_14px] [&_textarea]:[padding:18px_20px] [&_textarea]:[resize:vertical] [&_textarea]:[border:1px_solid_var(--ms-border)] [&_textarea]:[border-radius:var(--ms-radius-md)] [&_textarea]:[background:var(--ms-surface-alt)] [&_textarea]:[color:var(--ms-text-main)] [&_textarea]:[font:inherit] [&_textarea]:[line-height:1.75] [&_textarea:focus-visible]:[outline:none] [&_textarea:focus-visible]:[outline-offset:2px] [&_textarea:focus-visible]:[border-color:var(--ms-primary)] max-[680px]:[min-height:0] max-[680px]:[&_textarea]:[min-height:220px] [padding:clamp(18px,_2.2vw,_28px)] [&_textarea]:[min-height:260px] [&_textarea]:[font-size:0.94rem] [&_textarea]:[overflow:hidden] [&_textarea]:[transition:border-color_0.15s_ease,_box-shadow_0.15s_ease,_background-color_0.15s_ease] [&_textarea::placeholder]:[color:var(--ms-text-subtle)] [&_textarea::placeholder]:[font-style:italic] [&_textarea:hover]:[border-color:var(--ms-border-strong)] [&_textarea:focus-visible]:[background:var(--ms-surface)] [&_textarea:focus-visible]:[box-shadow:0_0_0_3px_rgba(var(--ms-primary-rgb),_0.12)] max-[680px]:[padding:16px] max-[680px]:[&_textarea]:[padding:14px_16px]">
          <div className="wk__note-meta [display:flex] [align-items:center] [gap:10px] [color:var(--ms-text-muted)] [font-size:0.8rem] [flex-wrap:wrap] [padding-bottom:16px] [border-bottom:1px_solid_var(--ms-border-subtle)] [font-weight:500] [&_>_svg]:[color:var(--ms-primary-text)] [&_>_svg]:[flex-shrink:0]">
            <Icon name="file-text" size={17} />
            <span>Private to you</span>
            <span
              className={`wk__save-state${saveStatus === "error" ? " is-error" : ""} [margin-left:auto] [color:var(--ms-success-text)] [display:inline-flex] [align-items:center] [gap:6px] [padding:4px_10px] [border-radius:999px] [background:var(--ms-emerald-soft)] [font-size:0.74rem] [font-weight:600] [white-space:nowrap] [&::before]:[content:''] [&::before]:[width:6px] [&::before]:[height:6px] [&::before]:[border-radius:50%] [&::before]:[background:currentColor] [&.is-error]:[background:var(--ms-danger-soft)] [&.is-error]:[color:var(--ms-danger-text)] max-[680px]:[margin-left:0]`}
              role="status"
              aria-live="polite"
            >
              {saveStatus === "saving"
                ? "Saving…"
                : saveStatus === "error"
                  ? "Could not save"
                  : "Saved locally"}
            </span>
            <button
              type="button"
              className="ms-btn ms-btn--primary ms-btn--sm wk__save-button [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:var(--ms-primary)] [color:#ffffff] [&:hover:not(:disabled)]:[background:var(--ms-primary-hover)] [height:32px] [padding:0_12px] [gap:6px] [flex-shrink:0] max-[680px]:[margin-left:auto]"
              onClick={saveNotes}
            >
              Save notes
            </button>
          </div>

          {/* Audio to text */}
          <div className={`wk__dictation is-${recordState} [display:flex] [align-items:center] [flex-wrap:wrap] [gap:12px] [margin-top:16px] [padding:12px_14px] [border:1px_dashed_var(--ms-border-strong)] [border-radius:var(--ms-radius-md)] [background:var(--ms-surface-alt)] [transition:border-color_0.18s_ease,_background-color_0.18s_ease] [&.is-recording]:[border-style:solid] [&.is-recording]:[border-color:rgba(var(--ms-danger-rgb),_0.35)] [&.is-recording]:[background:color-mix(in_srgb,_var(--ms-danger-soft)_60%,_var(--ms-surface))] [&.is-paused]:[border-style:solid] [&.is-paused]:[border-color:rgba(var(--ms-warning-rgb),_0.35)] [&.is-paused]:[background:var(--ms-warning-soft)] max-[680px]:[padding:10px_12px]`}>
            {recordState === "idle" ? (
              <>
                <button
                  type="button"
                  className="wk__rec-btn [display:inline-flex] [align-items:center] [gap:8px] [height:38px] [padding:0_16px_0_12px] [border:0] [border-radius:999px] [background:var(--ms-primary)] [color:#fff] [font:inherit] [font-size:0.84rem] [font-weight:650] [cursor:pointer] [transition:background-color_0.15s_ease,_transform_0.15s_ease,_box-shadow_0.15s_ease] [box-shadow:var(--ms-shadow-sm)] [&:hover:not(:disabled)]:[background:var(--ms-primary-hover)] [&:hover:not(:disabled)]:[transform:translateY(-1px)] [&:hover:not(:disabled)]:[box-shadow:var(--ms-shadow-md)] [&:active:not(:disabled)]:[transform:none] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:3px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:disabled]:[box-shadow:none] motion-reduce:[&:hover:not(:disabled)]:[transform:none]"
                  onClick={startRecording}
                  disabled={!supportsSpeech || !noteTitle}
                >
                  <span className="wk__rec-btn-icon [display:grid] [place-items:center] [width:24px] [height:24px] [border-radius:50%] [background:rgba(255,_255,_255,_0.2)]">
                    <RecIcon name="mic" />
                  </span>
                  Record
                </button>
                <span className="wk__rec-hint [color:var(--ms-text-muted)] [font-size:0.78rem] [line-height:1.45]">
                  {supportsSpeech
                    ? "Speak and your words are added to this note."
                    : "Audio to text isn't supported in this browser."}
                </span>
              </>
            ) : (
              <>
                <span className="wk__rec-status [display:inline-flex] [align-items:center] [gap:8px] [padding:6px_12px] [border-radius:999px] [background:var(--ms-surface)] [border:1px_solid_var(--ms-border-strong)] [color:var(--ms-text-main)] [font-size:0.78rem] [font-weight:600] [font-variant-numeric:tabular-nums]" role="status">
                  <i className="wk__rec-dot [width:8px] [height:8px] [border-radius:50%] [background:var(--ms-danger)] [animation:wk-pulse_1.4s_ease-in-out_infinite] [.wk__dictation.is-paused_&]:[background:var(--ms-warning)] [.wk__dictation.is-paused_&]:[animation:none] motion-reduce:[animation:none]" aria-hidden="true" />
                  {recordState === "paused" ? "Paused" : "Recording"}
                  <time className="wk__rec-time [margin-left:4px] [padding-left:8px] [border-left:1px_solid_var(--ms-border)] [color:var(--ms-text-muted)] [font-weight:500]">{formatClock(elapsed)}</time>
                </span>

                <div className="wk__rec-controls [display:inline-flex] [align-items:center] [gap:8px] [margin-left:auto] max-[680px]:[width:100%] max-[680px]:[margin-left:0] max-[680px]:[justify-content:flex-end]">
                  {recordState === "recording" ? (
                    <button
                      type="button"
                      className="wk__rec-control [display:inline-flex] [align-items:center] [gap:6px] [height:34px] [padding:0_14px] [border:1px_solid_var(--ms-border-strong)] [border-radius:999px] [background:var(--ms-surface)] [color:var(--ms-text-main)] [font:inherit] [font-size:0.8rem] [font-weight:600] [cursor:pointer] [transition:background-color_0.15s_ease,_border-color_0.15s_ease,_color_0.15s_ease] [&:hover]:[border-color:var(--ms-primary)] [&:hover]:[color:var(--ms-primary-text)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:2px] max-[680px]:[flex:1] max-[680px]:[justify-content:center]"
                      onClick={pauseRecording}
                    >
                      <RecIcon name="pause" />
                      Pause
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="wk__rec-control [display:inline-flex] [align-items:center] [gap:6px] [height:34px] [padding:0_14px] [border:1px_solid_var(--ms-border-strong)] [border-radius:999px] [background:var(--ms-surface)] [color:var(--ms-text-main)] [font:inherit] [font-size:0.8rem] [font-weight:600] [cursor:pointer] [transition:background-color_0.15s_ease,_border-color_0.15s_ease,_color_0.15s_ease] [&:hover]:[border-color:var(--ms-primary)] [&:hover]:[color:var(--ms-primary-text)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:2px] max-[680px]:[flex:1] max-[680px]:[justify-content:center]"
                      onClick={resumeRecording}
                    >
                      <RecIcon name="play" />
                      Resume
                    </button>
                  )}
                  <button
                    type="button"
                    className="wk__rec-control wk__rec-control--stop [display:inline-flex] [align-items:center] [gap:6px] [height:34px] [padding:0_14px] [border:1px_solid_var(--ms-border-strong)] [border-radius:999px] [background:var(--ms-surface)] [color:var(--ms-text-main)] [font:inherit] [font-size:0.8rem] [font-weight:600] [cursor:pointer] [transition:background-color_0.15s_ease,_border-color_0.15s_ease,_color_0.15s_ease] [&:hover]:[border-color:var(--ms-primary)] [&:hover]:[color:var(--ms-primary-text)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:2px] max-[680px]:[flex:1] max-[680px]:[justify-content:center] [border-color:rgba(var(--ms-danger-rgb),_0.4)] [color:var(--ms-danger-text)] [&:hover]:[border-color:var(--ms-danger)] [&:hover]:[background:var(--ms-danger-soft)] [&:hover]:[color:var(--ms-danger-text)]"
                    onClick={stopRecording}
                  >
                    <RecIcon name="stop" />
                    Stop
                  </button>
                </div>
              </>
            )}
          </div>

          {interim && (
            <p className="wk__rec-interim [margin:10px_0_0] [padding:10px_14px] [border-left:3px_solid_var(--ms-primary)] [border-radius:0_var(--ms-radius-sm)_var(--ms-radius-sm)_0] [background:var(--ms-primary-soft)] [color:var(--ms-text-muted)] [font-size:0.82rem] [font-style:italic] [line-height:1.5]" aria-hidden="true">
              {interim}
            </p>
          )}
          {micError && (
            <p className="wk__rec-error [margin:10px_0_0] [padding:10px_14px] [border-left:3px_solid_var(--ms-danger)] [border-radius:0_var(--ms-radius-sm)_var(--ms-radius-sm)_0] [background:var(--ms-danger-soft)] [color:var(--ms-danger-text)] [font-size:0.8rem] [font-weight:500] [line-height:1.5]" role="alert">
              {micError}
            </p>
          )}

          <textarea
            ref={textareaRef}
            aria-label={`Notes for ${noteTitle}`}
            placeholder="Capture decisions, questions, and the next small step…"
            value={activeNote}
            onChange={(e) => {
              setSaveStatus("saving");
              setNotes((curr) => ({ ...curr, [noteTitle]: e.target.value }));
            }}
            rows={1}
          />

          <div className="wk__notes-footer [display:flex] [justify-content:space-between] [gap:16px] [color:var(--ms-text-subtle)] [font-size:0.74rem] [align-items:center] [padding-top:12px] [border-top:1px_solid_var(--ms-border-subtle)] [line-height:1.5] [&_span:last-child]:[white-space:nowrap] [&_span:last-child]:[font-variant-numeric:tabular-nums] max-[680px]:[flex-direction:column] max-[680px]:[align-items:flex-start] max-[680px]:[gap:4px]">
            <span>
              Notes stay on this device and aren't shared with meeting
              participants.
            </span>
            <span>{activeNote.length} characters</span>
          </div>
        </article>
      </section>
    </>
  );
}
