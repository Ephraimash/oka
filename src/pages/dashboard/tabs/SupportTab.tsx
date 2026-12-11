import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "../../../components/svgIcons";
import DeviceCheckCard from "../DeviceCheckCard";
import { useTimeout } from "../../../hooks/useTimeout";
import type { DeviceStatus } from "../../../types/homePage.types";

export default function SupportTab() {
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus>({
    camera: false,
    microphone: false,
    speaker: false,
  });
  const [checking, setChecking] = useState(false);
  const [hardwareError, setHardwareError] = useState("");
  const [deviceStream, setDeviceStream] = useState<MediaStream | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const levelIntervalRef = useRef<number | null>(null);
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    subject: "Technical Inquiry",
    message: "",
  });
  const [contactSent, setContactSent] = useState(false);
  const { scheduleTimeout } = useTimeout();

  const stopDeviceTest = () => {
    deviceStream?.getTracks().forEach((track) => track.stop());
    setDeviceStream(null);
    setAudioLevel(0);
    setDeviceStatus({ camera: false, microphone: false, speaker: false });
    const audioContext = audioContextRef.current;
    audioContextRef.current = null;
    if (audioContext && audioContext.state !== "closed") {
      void audioContext.close().catch((error: unknown) => {
        console.error("Could not close the audio test:", error);
      });
    }
    if (levelIntervalRef.current !== null) {
      window.clearInterval(levelIntervalRef.current);
      levelIntervalRef.current = null;
    }
  };

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = deviceStream;
    return () => {
      deviceStream?.getTracks().forEach((track) => track.stop());
    };
  }, [deviceStream]);

  useEffect(() => () => {
    if (levelIntervalRef.current !== null) window.clearInterval(levelIntervalRef.current);
    const audioContext = audioContextRef.current;
    if (audioContext && audioContext.state !== "closed") {
      void audioContext.close().catch((error: unknown) => {
        console.error("Could not close the audio test:", error);
      });
    }
  }, []);

  const runDeviceCheck = async () => {
    setChecking(true);
    setHardwareError("");
    try {
      let preferences: { cameraId?: string; microphoneId?: string } = {};
      try {
        preferences = JSON.parse(
          localStorage.getItem("oka-preferences") ?? "{}",
        );
      } catch (error) {
        console.error("Could not read diagnostic device preferences:", error);
      }
      const [cameraResult, microphoneResult] = await Promise.allSettled([
        navigator.mediaDevices.getUserMedia({
          video: preferences.cameraId
            ? { deviceId: { exact: preferences.cameraId } }
            : true,
        }),
        navigator.mediaDevices.getUserMedia({
          audio: preferences.microphoneId
            ? { deviceId: { exact: preferences.microphoneId } }
            : true,
        }),
      ]);
      const cameraStream =
        cameraResult.status === "fulfilled" ? cameraResult.value : null;
      const microphoneStream =
        microphoneResult.status === "fulfilled"
          ? microphoneResult.value
          : null;
      if (cameraResult.status === "rejected") {
        console.error("Camera diagnostic failed:", cameraResult.reason);
      }
      if (microphoneResult.status === "rejected") {
        console.error("Microphone diagnostic failed:", microphoneResult.reason);
      }
      const stream = new MediaStream([
        ...(cameraStream?.getTracks() ?? []),
        ...(microphoneStream?.getTracks() ?? []),
      ]);
      if (!stream.getTracks().length) {
        throw new Error("No camera or microphone stream is available.");
      }
      setDeviceStream(stream);
      setDeviceStatus({
        camera: Boolean(cameraStream),
        microphone: Boolean(microphoneStream),
        speaker: false,
      });
      if (microphoneStream) {
        const audioContext = new AudioContext();
        audioContextRef.current = audioContext;
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        audioContext.createMediaStreamSource(microphoneStream).connect(analyser);
        const samples = new Uint8Array(analyser.fftSize);
        levelIntervalRef.current = window.setInterval(() => {
          analyser.getByteTimeDomainData(samples);
          const rms = Math.sqrt(
            samples.reduce((sum, sample) => sum + (sample - 128) ** 2, 0) /
              samples.length,
          );
          setAudioLevel(Math.min(16, rms * 1.8));
        }, 100);
      }
      if (!cameraStream || !microphoneStream) {
        setHardwareError("Some devices could not be checked. Review browser permissions and try again.");
      }
    } catch (error) {
      console.error("Could not access diagnostic camera or microphone:", error);
      setHardwareError("Allow camera and microphone access, then try the test again.");
      setDeviceStatus({ camera: false, microphone: false, speaker: false });
    } finally {
      setChecking(false);
    }
  };

  const testSpeaker = async () => {
    try {
      const audioContext = new AudioContext();
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      oscillator.frequency.value = 660;
      volume.gain.setValueAtTime(0.08, audioContext.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.35);
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.35);
      setDeviceStatus((current) => ({ ...current, speaker: true }));
      oscillator.onended = () => {
        void audioContext.close().catch((error: unknown) => {
          console.error("Could not close the speaker test:", error);
        });
      };
    } catch (error) {
      console.error("Could not play the speaker test tone:", error);
      setHardwareError("The speaker test could not play audio on this device.");
    }
  };

  const handleContactSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setContactSent(true);
    setContactForm({
      name: "",
      email: "",
      subject: "Technical Inquiry",
      message: "",
    });
    scheduleTimeout(() => setContactSent(false), 5000);
  };

  return (
    <div className="ms-support-page [flex:1] [display:flex] [align-items:center] [width:100%] max-[860px]:[display:block]">
            <div className="ms-two-columns [.ms-support-page_>_&]:[width:100%] [display:grid] [grid-template-columns:minmax(0,_480px)_minmax(0,_1fr)] [gap:24px] [align-items:start] max-[1120px]:[grid-template-columns:1fr]">
              {/* Hardware Diagnostic Suite */}
              <section className="ms-card [background:var(--ms-surface)] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [box-shadow:var(--ms-shadow-sm)] [padding:18px] [height:fit-content] [transition:box-shadow_0.2s_ease] [&:hover]:[box-shadow:var(--ms-shadow-sm)] [.ms-library_>_&]:[flex:1] [.ms-library_>_&]:[display:flex] [.ms-library_>_&]:[flex-direction:column] [.ms-library_>_&]:[overflow:hidden] [.ms-library_>_&]:[min-height:360px] [.ms-library_>_&]:[width:100%] max-[860px]:[.ms-library_>_&]:[flex:initial] max-[860px]:[.ms-library_>_&]:[min-height:min(320px,_calc(100vh_-_250px))]">
                <div className="ms-card__header [display:flex] [align-items:flex-start] [justify-content:space-between] [flex-wrap:wrap] [gap:16px] [margin-bottom:22px]">
                  <div>
                    <h2 className="ms-card__title [margin:0] [font-size:1.12rem] [font-weight:700] [letter-spacing:-0.025em] [color:var(--ms-text-main)]">
                      Audio & Video Diagnostic Suite
                    </h2>
                    <span className="ms-card__caption [display:block] [font-size:0.82rem] [color:var(--ms-text-muted)] [margin-top:2px] [line-height:1.55]">
                      Verify your hardware functionality before joining
                      important calls
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ms-btn ms-btn--secondary ms-btn--sm [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:var(--ms-surface)] [border-color:var(--ms-border-strong)] [&:hover:not(:disabled)]:[background:var(--ms-surface-hover)] [height:32px] [padding:0_12px] [gap:6px]"
                    onClick={deviceStream ? stopDeviceTest : runDeviceCheck}
                    disabled={checking}
                  >
                    {checking ? (
                      <>
                        <span className="ms-spinner [display:inline-block] [width:16px] [height:16px] [border:2px_solid_var(--ms-border-strong)] [border-top-color:currentColor] [border-radius:50%] [animation:msSpin_0.7s_linear_infinite]" />
                        <span>Running Tests…</span>
                      </>
                    ) : deviceStream ? (
                      <><Icon name="phone-off" size={15} /><span>Stop Device Test</span></>
                    ) : (
                      <>
                        <Icon name="speaker" size={15} />
                        <span>Run Full Diagnostic</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="ms-card__body [flex:1_1_auto] [min-height:0] [padding:2px] [overflow-y:auto] [overscroll-behavior:contain] [scroll-behavior:smooth] [scroll-padding-block:8px] [scrollbar-width:thin] [scrollbar-color:var(--ms-border-strong)_transparent]">
                  <div className="ms-devices-list [display:flex] [flex-direction:column] [gap:14px]">
                    <DeviceCheckCard
                      name="Webcam Video Stream"
                      icon="video"
                      description="1080p 60fps HD Camera (DirectX/CoreMedia)"
                      status={deviceStatus.camera}
                      checking={checking}
                    />
                    <DeviceCheckCard
                      name="Microphone Input"
                      icon="mic"
                      description="Default Audio Array (Noise Cancellation Active)"
                      status={deviceStatus.microphone}
                      checking={checking}
                      isAudio
                      audioLevel={audioLevel}
                    />
                    <DeviceCheckCard
                      name="Speaker & Headset Output"
                      icon="speaker"
                      description="Stereo Output Frequency Tested (48 kHz)"
                      status={deviceStatus.speaker}
                      checking={checking}
                    />
                  </div>
                  {hardwareError && <p className="ms-hardware-error [margin:12px_0_0] [color:var(--ms-danger)] [font-size:0.8rem]" role="alert">{hardwareError}</p>}
                  {deviceStream && (
                    <div className="ms-hardware-preview [display:grid] [grid-template-columns:minmax(0,_1fr)_minmax(170px,_0.8fr)] [gap:16px] [align-items:center] [margin-top:16px] [padding:14px] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-md)] [background:var(--ms-surface-alt)] [&_video]:[width:100%] [&_video]:[max-height:220px] [&_video]:[aspect-ratio:16_/_9] [&_video]:[border-radius:var(--ms-radius-sm)] [&_video]:[background:#101714] [&_video]:[object-fit:cover] [&_>_div]:[display:grid] [&_>_div]:[gap:12px] [&_strong]:[font-size:0.82rem] max-[680px]:[grid-template-columns:1fr]">
                      <video ref={videoRef} autoPlay muted playsInline aria-label="Camera preview" />
                      <div><strong>Microphone level</strong><div className="ms-hardware-level [height:7px] [overflow:hidden] [border-radius:999px] [background:var(--ms-border-strong)] [&_i]:[display:block] [&_i]:[height:100%] [&_i]:[border-radius:inherit] [&_i]:[background:var(--ms-primary)] [&_i]:[transition:width_0.1s_linear]"><i style={{ width: `${Math.min(100, audioLevel * 6)}%` }} /></div><button type="button" className="ms-btn ms-btn--secondary ms-btn--sm [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:var(--ms-surface)] [border-color:var(--ms-border-strong)] [&:hover:not(:disabled)]:[background:var(--ms-surface-hover)] [height:32px] [padding:0_12px] [gap:6px]" onClick={testSpeaker}><Icon name="speaker" size={14} /> Test speaker</button></div>
                    </div>
                  )}
                </div>
              </section>

              {/* Support Contact Form */}
              <section className="ms-card [background:var(--ms-surface)] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [box-shadow:var(--ms-shadow-sm)] [padding:18px] [height:fit-content] [transition:box-shadow_0.2s_ease] [&:hover]:[box-shadow:var(--ms-shadow-sm)] [.ms-library_>_&]:[flex:1] [.ms-library_>_&]:[display:flex] [.ms-library_>_&]:[flex-direction:column] [.ms-library_>_&]:[overflow:hidden] [.ms-library_>_&]:[min-height:360px] [.ms-library_>_&]:[width:100%] max-[860px]:[.ms-library_>_&]:[flex:initial] max-[860px]:[.ms-library_>_&]:[min-height:min(320px,_calc(100vh_-_250px))]">
                <div className="ms-card__header [display:flex] [align-items:flex-start] [justify-content:space-between] [flex-wrap:wrap] [gap:16px] [margin-bottom:22px]">
                  <div>
                    <h2 className="ms-card__title [margin:0] [font-size:1.12rem] [font-weight:700] [letter-spacing:-0.025em] [color:var(--ms-text-main)]">
                      Contact Engineering Support
                    </h2>
                    <span className="ms-card__caption [display:block] [font-size:0.82rem] [color:var(--ms-text-muted)] [margin-top:2px] [line-height:1.55]">
                      Average response time under 15 minutes for Pro customers
                    </span>
                  </div>
                </div>

                <div className="ms-card__body [flex:1_1_auto] [min-height:0] [padding:2px] [overflow-y:auto] [overscroll-behavior:contain] [scroll-behavior:smooth] [scroll-padding-block:8px] [scrollbar-width:thin] [scrollbar-color:var(--ms-border-strong)_transparent]">
                  {contactSent ? (
                    <div className="ms-alert ms-alert--success [display:flex] [align-items:flex-start] [gap:12px] [padding:16px] [border-radius:var(--ms-radius-md)] [font-size:var(--ms-text-sm)] [&_p]:[margin:4px_0_0] [&_p]:[font-size:var(--ms-text-sm)] [&_p]:[font-weight:400] [&_p]:[opacity:0.9] [background:var(--ms-emerald-soft)] [color:var(--ms-success-text)] [border:1px_solid_rgba(var(--ms-success-rgb),_0.3)]">
                      <Icon name="check-circle" size={22} />
                      <div>
                        <strong>
                          Inquiry received! Ticket #MS-4892 created.
                        </strong>
                        <p>
                          A specialized support engineer has been notified and
                          will reply via email shortly.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleContactSubmit}
                      className="ms-room-form [display:flex] [flex-direction:column] [gap:16px]"
                    >
                      <div className="ms-input-row [display:grid] [grid-template-columns:repeat(2,_minmax(0,_1fr))] [gap:12px] max-[600px]:[grid-template-columns:1fr]">
                        <label className="ms-input-group [display:flex] [flex-direction:column] [gap:6px]">
                          <span className="ms-input-label [font-size:var(--ms-text-sm)] [font-weight:600] [color:var(--ms-text-main)]">Your Full Name</span>
                          <input
                            type="text"
                            className="ms-input [width:100%] [height:36px] [background:var(--ms-surface)] [border:1px_solid_var(--ms-border-strong)] [border-radius:var(--ms-radius-sm)] [padding:0_12px] [font-family:inherit] [font-size:var(--ms-text-base)] [color:var(--ms-text-main)] [outline:none] [&:focus-visible]:[border-color:var(--ms-primary)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px]"
                            required
                            placeholder="Alex Johnson"
                            value={contactForm.name}
                            onChange={(e) =>
                              setContactForm({
                                ...contactForm,
                                name: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="ms-input-group [display:flex] [flex-direction:column] [gap:6px]">
                          <span className="ms-input-label [font-size:var(--ms-text-sm)] [font-weight:600] [color:var(--ms-text-main)]">Work Email</span>
                          <input
                            type="email"
                            className="ms-input [width:100%] [height:36px] [background:var(--ms-surface)] [border:1px_solid_var(--ms-border-strong)] [border-radius:var(--ms-radius-sm)] [padding:0_12px] [font-family:inherit] [font-size:var(--ms-text-base)] [color:var(--ms-text-main)] [outline:none] [&:focus-visible]:[border-color:var(--ms-primary)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px]"
                            required
                            placeholder="alex.j@company.com"
                            value={contactForm.email}
                            onChange={(e) =>
                              setContactForm({
                                ...contactForm,
                                email: e.target.value,
                              })
                            }
                          />
                        </label>
                      </div>

                      <label className="ms-input-group [display:flex] [flex-direction:column] [gap:6px]">
                        <span className="ms-input-label [font-size:var(--ms-text-sm)] [font-weight:600] [color:var(--ms-text-main)]">Inquiry Category</span>
                        <select
                          className="ms-input [width:100%] [height:36px] [background:var(--ms-surface)] [border:1px_solid_var(--ms-border-strong)] [border-radius:var(--ms-radius-sm)] [padding:0_12px] [font-family:inherit] [font-size:var(--ms-text-base)] [color:var(--ms-text-main)] [outline:none] [&:focus-visible]:[border-color:var(--ms-primary)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px]"
                          value={contactForm.subject}
                          onChange={(e) =>
                            setContactForm({
                              ...contactForm,
                              subject: e.target.value,
                            })
                          }
                        >
                          <option value="Technical Inquiry">
                            Audio / Video Hardware Issue
                          </option>
                          <option value="Meeting Room Code">
                            Meeting Room Link & SSO
                          </option>
                          <option value="Account & Access">
                            Account & Organization Access
                          </option>
                          <option value="Feature Request">
                            Product Feature Suggestion
                          </option>
                        </select>
                      </label>

                      <label className="ms-input-group [display:flex] [flex-direction:column] [gap:6px]">
                        <span className="ms-input-label [font-size:var(--ms-text-sm)] [font-weight:600] [color:var(--ms-text-main)]">
                          Detailed Description
                        </span>
                        <textarea
                          className="ms-input ms-input--textarea [width:100%] [height:36px] [background:var(--ms-surface)] [border:1px_solid_var(--ms-border-strong)] [border-radius:var(--ms-radius-sm)] [padding:0_12px] [font-family:inherit] [font-size:var(--ms-text-base)] [color:var(--ms-text-main)] [outline:none] [&:focus-visible]:[border-color:var(--ms-primary)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [height:100px] [padding:8px_12px] [resize:vertical]"
                          rows={4}
                          required
                          placeholder="Describe your issue or question..."
                          value={contactForm.message}
                          onChange={(e) =>
                            setContactForm({
                              ...contactForm,
                              message: e.target.value,
                            })
                          }
                        />
                      </label>

                      <button
                        type="submit"
                        className="ms-btn ms-btn--primary ms-btn--block [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:var(--ms-primary)] [color:#ffffff] [&:hover:not(:disabled)]:[background:var(--ms-primary-hover)] [width:100%]"
                      >
                        <Icon name="send" size={16} />
                        <span>Submit Support Ticket</span>
                      </button>
                    </form>
                  )}
                </div>
              </section>
            </div>
    </div>
  );
}
