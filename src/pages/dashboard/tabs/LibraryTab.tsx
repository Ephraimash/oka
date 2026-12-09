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
    <div className="ms-library">
      <section className="ms-card">
        <div className="ms-card__header">
          <div>
            <h2 className="ms-card__title">Cloud Recordings & Transcripts</h2>
            <span className="ms-card__caption">
              2.8 GB used of 10.0 GB encrypted cloud storage
            </span>
          </div>

          <div className="ms-card__actions">
            <div
              className="ms-segmented-control"
              role="group"
              aria-label="Asset filter"
            >
              <button
                type="button"
                className={activeAssetFilter === "all" ? "is-active" : ""}
                aria-pressed={activeAssetFilter === "all"}
                onClick={() => setActiveAssetFilter("all")}
              >
                All
              </button>
              <button
                type="button"
                className={activeAssetFilter === "recording" ? "is-active" : ""}
                aria-pressed={activeAssetFilter === "recording"}
                onClick={() => setActiveAssetFilter("recording")}
              >
                Recordings
              </button>
              <button
                type="button"
                className={
                  activeAssetFilter === "transcript" ? "is-active" : ""
                }
                aria-pressed={activeAssetFilter === "transcript"}
                onClick={() => setActiveAssetFilter("transcript")}
              >
                Transcripts
              </button>
              <button
                type="button"
                className={activeAssetFilter === "file" ? "is-active" : ""}
                aria-pressed={activeAssetFilter === "file"}
                onClick={() => setActiveAssetFilter("file")}
              >
                Files
              </button>
            </div>
          </div>
        </div>

        {/* Cloud Storage Progress Bar */}
        <div className="ms-storage-bar-wrap">
          <div className="ms-storage-bar">
            <div className="ms-storage-bar__fill" style={{ width: "28%" }} />
          </div>
          <div className="ms-storage-bar__meta">
            <span>Recordings (2.1 GB)</span>
            <span>Transcripts (82 MB)</span>
            <span>Shared Attachments (618 MB)</span>
            <strong className="ms-storage-bar__avail">7.2 GB Available</strong>
          </div>
        </div>

        <div className="ms-card__body">
          {filteredAssets.length === 0 ? (
            <div className="ms-empty-state">
              <Icon name="folder" size={36} />
              <p className="ms-empty-state__title">No files found</p>
              <p className="ms-empty-state__subtitle">
                Your cloud recordings and shared notes will appear here.
              </p>
            </div>
          ) : (
            <div className="ms-table-container">
              <table className="ms-table">
                <thead>
                  <tr>
                    <th>Asset Name</th>
                    <th>Details</th>
                    <th>Recorded / Uploaded</th>
                    <th>File Size</th>
                    <th className="ms-table__right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets.map((asset) => (
                    <Fragment key={asset.id}>
                    <tr className="ms-table-row">
                      <td>
                        <div className="ms-file-cell">
                          <div
                            className={`ms-file-badge ms-file-badge--${asset.type}`}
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
                            <span className="ms-file-cell__title">
                              {asset.name}
                            </span>
                            <span className="ms-file-cell__type-tag">
                              {asset.type}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="ms-table-muted">{asset.detail}</span>
                      </td>
                      <td>
                        <span className="ms-table-muted">{asset.date}</span>
                      </td>
                      <td>
                        <span className="ms-file-size-chip">{asset.size}</span>
                      </td>
                      <td className="ms-table__right">
                        <div className="ms-table-actions">
                          {asset.type === "recording" && (
                            <button
                              type="button"
                              className="ms-btn ms-btn--ghost ms-btn--xs"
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
                            className="ms-btn ms-btn--ghost ms-btn--xs"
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
                        <tr className="ms-transcript-row">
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
