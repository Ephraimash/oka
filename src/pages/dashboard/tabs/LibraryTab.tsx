import { Fragment, useMemo, useState } from "react";
import { Icon } from "../../../components/svgIcons";
import { initialAssets } from "../../../types/homePage.data";

interface LibraryTabProps {
  query: string;
}

export default function LibraryTab({ query }: LibraryTabProps) {
  const [activeAssetFilter, setActiveAssetFilter] = useState<
    "all" | "recording" | "transcript" | "file"
  >("all");
  const [expandedTranscript, setExpandedTranscript] = useState<string | null>(
    null,
  );
  const filteredAssets = useMemo(() => {
    const search = query.trim().toLowerCase();
    return initialAssets.filter(
      (asset) =>
        (activeAssetFilter === "all" || asset.type === activeAssetFilter) &&
        (!search || asset.name.toLowerCase().includes(search)),
    );
  }, [query, activeAssetFilter]);

  return (
    <div className="ms-library [display:flex] [flex-direction:column] [min-height:100%] max-[860px]:[min-height:calc(100vh_-_226px)] [min-width:0]">
      <section className="ms-card [background:var(--ms-surface)] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [box-shadow:var(--ms-shadow-sm)] [padding:18px] [height:fit-content] [transition:box-shadow_0.2s_ease] [&:hover]:[box-shadow:var(--ms-shadow-sm)] [.ms-library_>_&]:[flex:1] [.ms-library_>_&]:[display:flex] [.ms-library_>_&]:[flex-direction:column] [.ms-library_>_&]:[overflow:hidden] [.ms-library_>_&]:[min-height:360px] [.ms-library_>_&]:[width:100%] max-[860px]:[.ms-library_>_&]:[flex:initial] max-[860px]:[.ms-library_>_&]:[min-height:min(320px,_calc(100vh_-_250px))]">
        <div className="ms-card__header [display:flex] [align-items:flex-start] [justify-content:space-between] [flex-wrap:wrap] [gap:16px] [margin-bottom:22px]">
          <div>
            <h2 className="ms-card__title [margin:0] [font-size:1.12rem] [font-weight:700] [letter-spacing:-0.025em] [color:var(--ms-text-main)]">Cloud Recordings & Transcripts</h2>
            <span className="ms-card__caption [display:block] [font-size:0.82rem] [color:var(--ms-text-muted)] [margin-top:2px] [line-height:1.55]">
              2.8 GB used of 10.0 GB encrypted cloud storage
            </span>
          </div>

          <div className="ms-card__actions [display:flex] [align-items:center] [gap:10px] [flex-wrap:wrap] [min-width:0]">
            <div
              className="ms-segmented-control [display:inline-flex] [max-width:100%] [flex-wrap:wrap] [padding:3px] [background:var(--ms-surface-alt)] [border-radius:var(--ms-radius-sm)] [border:1px_solid_var(--ms-border)] [&_button]:[height:26px] [&_button]:[padding:0_12px] [&_button]:[border:1px_solid_transparent] [&_button]:[background:transparent] [&_button]:[color:var(--ms-text-muted)] [&_button]:[font-family:inherit] [&_button]:[font-size:var(--ms-text-sm)] [&_button]:[font-weight:500] [&_button]:[border-radius:calc(var(--ms-radius-sm)_-_2px)] [&_button]:[cursor:pointer] [&_button]:[display:inline-flex] [&_button]:[align-items:center] [&_button]:[gap:6px] [&_button:hover]:[color:var(--ms-text-main)] [&_button:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&_button:focus-visible]:[outline-offset:1px]"
              role="group"
              aria-label="Asset filter"
            >
              <button
                type="button"
                className={activeAssetFilter === "all" ? "is-active [.ms-segmented-control_button&]:[background:var(--ms-surface)] [.ms-segmented-control_button&]:[border-color:var(--ms-border)] [.ms-segmented-control_button&]:[color:var(--ms-text-main)] [.ms-segmented-control_button&]:[font-weight:600]" : ""}
                aria-pressed={activeAssetFilter === "all"}
                onClick={() => setActiveAssetFilter("all")}
              >
                All
              </button>
              <button
                type="button"
                className={activeAssetFilter === "recording" ? "is-active [.ms-segmented-control_button&]:[background:var(--ms-surface)] [.ms-segmented-control_button&]:[border-color:var(--ms-border)] [.ms-segmented-control_button&]:[color:var(--ms-text-main)] [.ms-segmented-control_button&]:[font-weight:600]" : ""}
                aria-pressed={activeAssetFilter === "recording"}
                onClick={() => setActiveAssetFilter("recording")}
              >
                Recordings
              </button>
              <button
                type="button"
                className={
                  activeAssetFilter === "transcript" ? "is-active [.ms-segmented-control_button&]:[background:var(--ms-surface)] [.ms-segmented-control_button&]:[border-color:var(--ms-border)] [.ms-segmented-control_button&]:[color:var(--ms-text-main)] [.ms-segmented-control_button&]:[font-weight:600]" : ""
                }
                aria-pressed={activeAssetFilter === "transcript"}
                onClick={() => setActiveAssetFilter("transcript")}
              >
                Transcripts
              </button>
              <button
                type="button"
                className={activeAssetFilter === "file" ? "is-active [.ms-segmented-control_button&]:[background:var(--ms-surface)] [.ms-segmented-control_button&]:[border-color:var(--ms-border)] [.ms-segmented-control_button&]:[color:var(--ms-text-main)] [.ms-segmented-control_button&]:[font-weight:600]" : ""}
                aria-pressed={activeAssetFilter === "file"}
                onClick={() => setActiveAssetFilter("file")}
              >
                Files
              </button>
            </div>
          </div>
        </div>

        {/* Cloud Storage Progress Bar */}
        <div className="ms-storage-bar-wrap [margin:0_0_20px] [padding:16px] [background:var(--ms-surface-alt)] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-md)]">
          <div className="ms-storage-bar [height:8px] [background:var(--ms-border-subtle)] [border-radius:999px] [overflow:hidden]">
            <div className="ms-storage-bar__fill [height:100%] [background:linear-gradient(90deg,_var(--ms-primary),_var(--ms-emerald))] [border-radius:999px]" style={{ width: "28%" }} />
          </div>
          <div className="ms-storage-bar__meta [display:flex] [align-items:center] [justify-content:space-between] [flex-wrap:wrap] [gap:12px] [margin-top:10px] [font-size:0.78rem] [color:var(--ms-text-muted)] [font-variant-numeric:tabular-nums]">
            <span>Recordings (2.1 GB)</span>
            <span>Transcripts (82 MB)</span>
            <span>Shared Attachments (618 MB)</span>
            <strong className="ms-storage-bar__avail [color:var(--ms-text-main)]">7.2 GB Available</strong>
          </div>
        </div>

        <div className="ms-card__body [flex:1_1_auto] [min-height:0] [padding:2px] [overflow-y:auto] [overscroll-behavior:contain] [scroll-behavior:smooth] [scroll-padding-block:8px] [scrollbar-width:thin] [scrollbar-color:var(--ms-border-strong)_transparent]">
          {filteredAssets.length === 0 ? (
            <div className="ms-empty-state [display:flex] [flex-direction:column] [align-items:center] [justify-content:center] [gap:10px] [padding:48px_24px] [color:var(--ms-text-muted)] [text-align:center]">
              <Icon name="folder" size={36} />
              <p className="ms-empty-state__title [margin:12px_0_4px] [font-size:var(--ms-text-base)] [font-weight:600] [color:var(--ms-text-main)]">No files found</p>
              <p className="ms-empty-state__subtitle [margin:0] [font-size:var(--ms-text-sm)] [font-weight:500] [color:var(--ms-text-muted)] [max-width:320px]">
                Your cloud recordings and shared notes will appear here.
              </p>
            </div>
          ) : (
            <div className="ms-table-container [overflow-x:auto]">
              <table className="ms-table [width:100%] [border-collapse:collapse] [text-align:left] [&_th]:[position:sticky] [&_th]:[top:0] [&_th]:[z-index:1] [&_th]:[background:var(--ms-surface)] [&_th]:[padding:12px_16px] [&_th]:[font-size:0.75rem] [&_th]:[font-weight:700] [&_th]:[text-transform:uppercase] [&_th]:[letter-spacing:0.04em] [&_th]:[color:var(--ms-text-muted)] [&_th]:[border-bottom:1px_solid_var(--ms-border)] [&_td]:[padding:14px_16px] [&_td]:[border-bottom:1px_solid_var(--ms-border-subtle)] [&_td]:[font-size:0.88rem] [&_td]:[padding-inline:14px] [&_th]:[padding-inline:14px]">
                <thead>
                  <tr>
                    <th>Asset Name</th>
                    <th>Details</th>
                    <th>Recorded / Uploaded</th>
                    <th>File Size</th>
                    <th className="ms-table__right [text-align:right]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets.map((asset) => (
                    <Fragment key={asset.id}>
                    <tr className="ms-table-row [&:hover_td]:[background:var(--ms-surface-alt)]">
                      <td>
                        <div className="ms-file-cell [display:flex] [align-items:center] [gap:14px]">
                          <div
                            className={`ms-file-badge ms-file-badge--${asset.type} [width:38px] [height:38px] [border-radius:var(--ms-radius-sm)] [display:grid] [place-items:center] [flex-shrink:0]`}
                          >
                            <Icon
                              name={
                                asset.type === "recording"
                                  ? "file-video"
                                  : asset.type === "transcript"
                                    ? "file-text"
                                    : "folder"
                              }
                              size={17}
                            />
                          </div>
                          <div>
                            <span className="ms-file-cell__title [display:block] [font-weight:600] [color:var(--ms-text-main)]">
                              {asset.name}
                            </span>
                            <span className="ms-file-cell__type-tag [display:inline-block] [font-size:0.68rem] [font-weight:700] [text-transform:uppercase] [letter-spacing:0.03em] [color:var(--ms-text-muted)]">
                              {asset.type}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="ms-table-muted [color:var(--ms-text-muted)] [font-size:0.84rem]">{asset.detail}</span>
                      </td>
                      <td>
                        <span className="ms-table-muted [color:var(--ms-text-muted)] [font-size:0.84rem]">{asset.date}</span>
                      </td>
                      <td>
                        <span className="ms-file-size-chip [display:inline-block] [padding:2px_8px] [background:var(--ms-neutral-soft)] [border-radius:6px] [font-size:0.78rem] [font-weight:600] [color:var(--ms-text-main)]">{asset.size}</span>
                      </td>
                      <td className="ms-table__right [text-align:right]">
                        <div className="ms-table-actions">
                          {asset.type === "recording" && (
                            <button
                              type="button"
                              className="ms-btn ms-btn--ghost ms-btn--xs [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:transparent] [color:var(--ms-primary-text)] [border-color:transparent] [&:hover:not(:disabled)]:[background:var(--ms-primary-soft)] [height:28px] [padding:0_10px]"
                              aria-expanded={expandedTranscript === asset.id}
                              onClick={() =>
                                setExpandedTranscript((current) =>
                                  current === asset.id ? null : asset.id,
                                )
                              }
                            >
                              <Icon name="file-text" size={14} />
                              <span>{expandedTranscript === asset.id ? "Hide transcript" : "Transcript"}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="ms-btn ms-btn--ghost ms-btn--xs [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:transparent] [color:var(--ms-primary-text)] [border-color:transparent] [&:hover:not(:disabled)]:[background:var(--ms-primary-soft)] [height:28px] [padding:0_10px]"
                            title={`Download ${asset.name}`}
                          >
                            <Icon name="download" size={14} />
                            <span>Download</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedTranscript === asset.id &&
                      asset.type === "recording" && (
                        <tr className="ms-transcript-row [&_td]:[padding:18px_22px] [&_td]:[background:var(--ms-surface-alt)] [&_strong]:[color:var(--ms-primary-text)] [&_strong]:[font-size:0.78rem] [&_p]:[max-width:760px] [&_p]:[margin:8px_0_4px] [&_p]:[color:var(--ms-text-main)] [&_p]:[line-height:1.55] [&_small]:[color:var(--ms-text-subtle)] [&_small]:[font-size:0.72rem]">
                          <td colSpan={5}>
                            <strong>Transcript preview</strong>
                            <p>
                              “Let’s align on the next milestone, keep the
                              scope focused, and share a short update before
                              our next check-in.”
                            </p>
                            <small>
                              Example transcript preview · saved with this
                              recording
                            </small>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
