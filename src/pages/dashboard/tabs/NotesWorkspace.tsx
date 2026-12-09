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
      <section className="wk_container">
        <header className="wk__heading">
          <div>
            <span className="wk__eyebrow">A PLACE TO THINK</span>
            <h1>Keep the thread.</h1>
            <p>Your notes save automatically on this device.</p>
          </div>
          <label className="wk__select-label">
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

        <article className="wk__card wk__notes-card">
          <div className="wk__note-meta">
            <Icon name="file-text" size={17} />
            <span>Private to you</span>
            <span
              className={`wk__save-state${saveStatus === "error" ? " is-error" : ""}`}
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
              className="ms-btn ms-btn--primary ms-btn--sm wk__save-button"
              onClick={saveNotes}
            >
              Save notes
            </button>
          </div>

          {/* Audio to text */}
          <div className={`wk__dictation is-${recordState}`}>
            {recordState === "idle" ? (
              <>
                <button
                  type="button"
                  className="wk__rec-btn"
                  onClick={startRecording}
                  disabled={!supportsSpeech || !noteTitle}
                >
                  <span className="wk__rec-btn-icon">
                    <RecIcon name="mic" />
                  </span>
                  Record
                </button>
                <span className="wk__rec-hint">
                  {supportsSpeech
                    ? "Speak and your words are added to this note."
                    : "Audio to text isn't supported in this browser."}
                </span>
              </>
            ) : (
              <>
                <span className="wk__rec-status" role="status">
                  <i className="wk__rec-dot" aria-hidden="true" />
                  {recordState === "paused" ? "Paused" : "Recording"}
                  <time className="wk__rec-time">{formatClock(elapsed)}</time>
                </span>

                <div className="wk__rec-controls">
                  {recordState === "recording" ? (
                    <button
                      type="button"
                      className="wk__rec-control"
                      onClick={pauseRecording}
                    >
                      <RecIcon name="pause" />
                      Pause
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="wk__rec-control"
                      onClick={resumeRecording}
                    >
                      <RecIcon name="play" />
                      Resume
                    </button>
                  )}
                  <button
                    type="button"
                    className="wk__rec-control wk__rec-control--stop"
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
            <p className="wk__rec-interim" aria-hidden="true">
              {interim}
            </p>
          )}
          {micError && (
            <p className="wk__rec-error" role="alert">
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

          <div className="wk__notes-footer">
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
