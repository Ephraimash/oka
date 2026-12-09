"""
Bitrate sweep: AV1 at full resolution vs AV1 at half resolution + bicubic upscale.

For each target bitrate:
  A: source-resolution -> AV1                    -> VMAF vs reference
  B: half-resolution   -> AV1 -> bicubic upscale -> VMAF vs reference

Reference = the source clip at its own resolution, decimated to 15 fps, lossless (FFV1).
Works with any source resolution (landscape or portrait); it does not force 16:9.
The reference is already 15 fps, so VMAF here does NOT measure judder.

Usage (quote paths that contain spaces):
  python run_sweep.py --source "C:\\path\\clip.mp4" --start 120 --dur 8 --workdir out

Requirements: ffmpeg + ffprobe on PATH with libvmaf and libsvtav1 (gyan.dev full build).
"""
import argparse, csv, json, os, shutil, subprocess, sys


def run(cmd, cwd=None, capture=True):
    print(">>", " ".join(cmd))
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr[-3000:])
        sys.exit(f"Command failed with code {r.returncode}")
    return r


def check_tools():
    for tool in ("ffmpeg", "ffprobe"):
        if shutil.which(tool) is None:
            sys.exit(f"{tool} not found on PATH.")
    filters = subprocess.run(["ffmpeg", "-hide_banner", "-filters"],
                             capture_output=True, text=True).stdout
    encoders = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"],
                              capture_output=True, text=True).stdout
    if "libvmaf" not in filters:
        sys.exit("No libvmaf in this ffmpeg build.")
    if "libsvtav1" not in encoders:
        sys.exit("No libsvtav1 in this ffmpeg build.")


def probe(src):
    r = run(["ffprobe", "-v", "error", "-select_streams", "v:0",
             "-show_entries", "stream=width,height,bit_rate,r_frame_rate",
             "-of", "json", src])
    s = json.loads(r.stdout)["streams"][0]
    return int(s["width"]), int(s["height"]), s.get("bit_rate"), s.get("r_frame_rate")


def source_duration(src):
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=nw=1:nk=1", src])
    return float(r.stdout.strip())


def check_reference(path, dur):
    # A real lossless clip is many MB; a few KB means ffmpeg wrote an empty file.
    size = os.path.getsize(path)
    if size < 500_000:
        sys.exit(f"Reference clip is only {size} bytes: it is empty or broken. "
                 "Check --start/--dur against the source length, and make sure "
                 "the workdir is NOT inside a OneDrive-synced folder.")


def even(n):
    return int(n) // 2 * 2


def make_reference(src, start, dur, w, h, out):
    run(["ffmpeg", "-y", "-ss", str(start), "-i", src, "-t", str(dur), "-an",
         "-vf", f"scale={w}:{h}:flags=lanczos,fps=15,format=yuv420p",
         "-c:v", "ffv1", out])


def encode_av1(inp, out, kbps, size=None, preset=6):
    vf = "format=yuv420p" if size is None else f"scale={size[0]}:{size[1]}:flags=lanczos,format=yuv420p"
    run(["ffmpeg", "-y", "-i", inp, "-an", "-vf", vf,
         "-c:v", "libsvtav1", "-preset", str(preset),
         "-b:v", f"{kbps}k", "-svtav1-params", "rc=1", "-g", "30", out])


def upscale_bicubic(inp, out, w, h):
    run(["ffmpeg", "-y", "-i", inp, "-vf",
         f"scale={w}:{h}:flags=bicubic,format=yuv420p", "-c:v", "ffv1", out])


def actual_kbps(path, dur):
    return os.path.getsize(path) * 8 / dur / 1000


def vmaf(distorted, reference, tag, work):
    log = f"vmaf_{tag}.json"  # relative path, cwd=work (avoids Windows path escaping)
    graph = ("[0:v]setpts=PTS-STARTPTS[d];[1:v]setpts=PTS-STARTPTS[r];"
             f"[d][r]libvmaf=log_fmt=json:log_path={log}:n_threads=4:"
             "feature=name=psnr|name=float_ssim")
    run(["ffmpeg", "-y", "-i", os.path.basename(distorted),
         "-i", os.path.basename(reference), "-lavfi", graph, "-f", "null", "-"], cwd=work)
    with open(os.path.join(work, log)) as f:
        pm = json.load(f)["pooled_metrics"]
    return (pm["vmaf"]["mean"],
            pm.get("psnr_y", {}).get("mean"),
            pm.get("float_ssim", {}).get("mean"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True)
    ap.add_argument("--start", type=float, default=0)
    ap.add_argument("--dur", type=float, default=8)
    ap.add_argument("--bitrates", type=int, nargs="+", default=[100, 200, 300, 500])
    ap.add_argument("--workdir", default="out")
    a = ap.parse_args()

    check_tools()
    W, H, br, fr = probe(a.source)
    W, H = even(W), even(H)
    print(f"\nSource: {W}x{H}, bitrate={br}, fps={fr}")
    if min(W, H) < 1080:
        print("WARNING: short side < 1080. This is not a true 1080p source; "
              "results will look easier than real 1080p content.")
    if br and int(br) < 3_000_000:
        print("WARNING: source bitrate < 3 Mbps. It is already heavily compressed "
              "and will make AV1 look better than it should.")

    total = source_duration(a.source)
    print(f"Source length: {total:.1f} s")
    if a.start + a.dur > total:
        sys.exit(f"--start {a.start} + --dur {a.dur} runs past the end of the "
                 f"{total:.1f} s source. Choose an earlier --start or a shorter --dur.")

    hw, hh = even(W // 2), even(H // 2)
    w = os.path.abspath(a.workdir)
    os.makedirs(w, exist_ok=True)
    p = lambda n: os.path.join(w, n)

    make_reference(a.source, a.start, a.dur, W, H, p("ref.mkv"))
    check_reference(p("ref.mkv"), a.dur)

    rows = []
    for k in a.bitrates:
        encode_av1(p("ref.mkv"), p(f"A_{k}.mkv"), k)
        kb = actual_kbps(p(f"A_{k}.mkv"), a.dur)
        v, ps, ss = vmaf(p(f"A_{k}.mkv"), p("ref.mkv"), f"A_{k}", w)
        rows.append(("A_full_res", k, kb, v, ps, ss))

        encode_av1(p("ref.mkv"), p(f"B_{k}_low.mkv"), k, size=(hw, hh))
        upscale_bicubic(p(f"B_{k}_low.mkv"), p(f"B_{k}_up.mkv"), W, H)
        kb = actual_kbps(p(f"B_{k}_low.mkv"), a.dur)
        v, ps, ss = vmaf(p(f"B_{k}_up.mkv"), p("ref.mkv"), f"B_{k}", w)
        rows.append(("B_half_res_bicubic", k, kb, v, ps, ss))

    with open(p("sweep_results.csv"), "w", newline="") as f:
        cw = csv.writer(f)
        cw.writerow(["config", "target_kbps", "actual_kbps", "vmaf", "psnr_y", "ssim"])
        for cfg, k, kb, v, ps, ss in rows:
            cw.writerow([cfg, k, round(kb, 1), round(v, 2),
                         round(ps, 2) if ps else "", round(ss, 4) if ss else ""])

    print("\n=== RESULTS (compare configs by ACTUAL kbps, not target) ===")
    print(f"{'config':22s} {'target':>6s} {'actual':>7s} {'VMAF':>6s} {'PSNR':>6s} {'SSIM':>7s}")
    for cfg, k, kb, v, ps, ss in rows:
        print(f"{cfg:22s} {k:6d} {kb:7.1f} {v:6.2f} {ps or 0:6.2f} {ss or 0:7.4f}")
    print(f"\nSaved {p('sweep_results.csv')}. Watch A_*.mkv vs B_*_up.mkv and pause on frames.")


if __name__ == "__main__":
    main()