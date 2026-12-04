import { useEffect, useRef, useState } from "react";
import { Icon } from "./svgIcons";

interface InNotesProps {
  roomId: string;
  notes: string;
  onChange: (value: string) => void;
  onClose: () => void;
}

// Minimal typings for the Web Speech API (not in lib.dom for all TS versions)
type SpeechRecognitionAlternative = { transcript: string; confidence: number };
type SpeechRecognitionResult = {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternative;
  length: number;
};
type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResult;
  };
};
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export default function InNotes({
  roomId,
  notes,
  onChange,
  onClose,
}: InNotesProps) {
  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const notesRef = useRef(notes);

  // Keep a ref in sync so the recognition callback always sees the latest notes
  // without needing to restart recognition on every keystroke.
  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const appendTranscript = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const base = notesRef.current.trimEnd();
    const next = base ? `${base}\n${trimmed}` : trimmed;
    notesRef.current = next;
    onChange(next);
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
  };

  const startListening = () => {
    setError(null);

    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError("Speech recognition isn't supported in this browser.");
      return;
    }

    const recognition = new Ctor();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let interimText = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const alt = result[0];
        if (result.isFinal) {
          finalText += alt.transcript;
        } else {
          interimText += alt.transcript;
        }
      }
      if (finalText) {
        appendTranscript(finalText);
      }
      setInterim(interimText);
    };

    recognition.onerror = (event) => {
      // "no-speech" and "aborted" are normal, don't surface them
      if (event.error === "no-speech" || event.error === "aborted") return;
      setError(`Transcription error: ${event.error}`);
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterim("");
      // Chrome sometimes auto-ends; restart if the user still wants it on
      if (recognitionRef.current === recognition && isListening) {
        try {
          recognition.start();
        } catch {
          /* ignore */
        }
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const toggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <aside className="call-notes" aria-label="Private meeting notes">
      <header>
        <strong>Quick notes</strong>
        <button type="button" onClick={onClose} aria-label="Close notes">
          ×
        </button>
      </header>

      <textarea
        autoFocus
        aria-label={`Notes for ${roomId}`}
        placeholder="Capture decisions and next steps… (or use the mic to transcribe)"
        value={notes}
        onChange={(event) => onChange(event.target.value)}
      />

      {interim && <div className="notes-interim">{interim}</div>}
      {error && <div className="notes-error">{error}</div>}

      <div className="notes-footer">
        <button
          type="button"
          className={`notes-mic-btn ${isListening ? "listening" : ""}`}
          onClick={toggleMic}
          aria-label={
            isListening ? "Stop transcription" : "Start transcription"
          }
          aria-pressed={isListening}
          title={isListening ? "Stop transcription" : "Transcribe with mic"}
        >
          <Icon name={isListening ? "mic-off" : "mic"} size={16} />
        </button>
        <small>Saved on this device · only visible to you</small>
      </div>
    </aside>
  );
}
