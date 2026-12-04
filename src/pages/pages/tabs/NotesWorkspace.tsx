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
    //console.log(stored);
    if (!stored) return DEFAULT_NOTES;
    //console.log(DEFAULT_NOTES);

    const notes = JSON.parse(stored);

    if (typeof notes === "object" && notes !== null && !Array.isArray(notes)) {
      return notes as SavedNotes;
    }
  } catch (error) {
    console.error("Could not read meeting notes:", error);
  }
  return DEFAULT_NOTES;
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

  const titles = Object.keys(notes);

  return (
    <>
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
            onChange={(e) => setNoteTitle(e.target.value)}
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
    </>
  );
}
