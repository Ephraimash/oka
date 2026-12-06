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
  const [isAudioRecording, setIsAudioRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioExtension, setAudioExtension] = useState("webm");
  const [audioError, setAudioError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const notesRef = useRef(notes);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const isMountedRef = useRef(true);

  // Keep a ref in sync so the recognition callback always sees the latest notes
  // without needing to restart recognition on every keystroke.
  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!audioUrl) return;
    return () => URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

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

  const startAudioRecording = async () => {
    setAudioError(null);
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setAudioError("Audio recording isn't supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isMountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      audioStreamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
      ].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const recordingType = recorder.mimeType || "audio/webm";
        const recording = new Blob(audioChunksRef.current, {
          type: recordingType,
        });
        if (recording.size === 0) {
          setAudioError("No audio was captured. Try recording again.");
        } else {
          setAudioExtension(recordingType.includes("ogg") ? "ogg" : "webm");
          setAudioUrl(URL.createObjectURL(recording));
        }
        audioStreamRef.current?.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsAudioRecording(false);
      };
      recorder.onerror = () => {
        setAudioError("Audio recording failed. Try again.");
        audioStreamRef.current?.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsAudioRecording(false);
      };

      setAudioUrl(null);
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsAudioRecording(true);
    } catch (recordingError) {
      if (!isMountedRef.current) return;
      console.error("Could not start audio recording:", recordingError);
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
      setAudioError(
        recordingError instanceof DOMException &&
          recordingError.name === "NotAllowedError"
          ? "Microphone access was denied. Allow microphone access and try again."
          : "Could not start audio recording. Check your microphone and try again.",
      );
    }
  };

  const stopAudioRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    recorder.stop();
  };

  const audioFilename = `oka-${roomId.replace(/[^a-z0-9-_]/gi, "-") || "meeting"}.${audioExtension}`;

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
          disabled={isAudioRecording}
          aria-label={
            isListening ? "Stop dictation" : "Dictate speech"
          }
          aria-pressed={isListening}
          title={isListening ? "Stop dictation" : "Dictate speech into notes"}
        >
          <Icon name={isListening ? "mic-off" : "mic"} size={16} />
          <span>{isListening ? "Stop" : "Dictate"}</span>
        </button>
        <small>Saved on this device · only visible to you</small>
      </div>

      <section className="notes-audio" aria-label="Audio recording">
        <div className="notes-audio__header">
          <div className="notes-audio__copy">
            <strong>Audio recording</strong>
            <small>Record a clip to play back or download.</small>
          </div>
          {isAudioRecording ? (
            <button
              type="button"
              className="notes-audio__button is-recording"
              onClick={stopAudioRecording}
            >
              <Icon name="mic-off" size={15} />
              Stop
            </button>
          ) : (
            <button
              type="button"
              className="notes-audio__button"
              onClick={startAudioRecording}
              disabled={isListening}
            >
              <Icon name="mic" size={15} />
              Record
            </button>
          )}
        </div>
        {audioUrl && (
          <div className="notes-audio__playback">
            <audio controls src={audioUrl} aria-label="Recorded audio playback" />
            <a href={audioUrl} download={audioFilename}>
              Download
            </a>
          </div>
        )}
        {audioError && (
          <small className="notes-audio__error" role="alert">
            {audioError}
          </small>
        )}
      </section>
    </aside>
  );
}
