"""
Baseline experiment: AV1 at 500 kbps, 15 fps.

  A: 1080p15 -> AV1 500k                       (native baseline)
  B: 540p15  -> AV1 500k -> bicubic upscale    (does low-res + dumb upscale already win?)
  C: 540p15  -> AV1 500k -> neural upscale     (optional, needs --sr-cmd)

Reference = the source clip scaled to 1080p and 15 fps (lossless FFV1).
NOTE: because the reference is already 15 fps, VMAF here does NOT measure judder.

Requirements (Windows 11):
  - ffmpeg + ffprobe on PATH, built with libvmaf and libsvtav1
    (the "full" build from gyan.dev has both). Check:
        ffmpeg -filters | findstr libvmaf
        ffmpeg -encoders | findstr svtav1
  - Python 3.9+, no extra pip packages needed.

Usage:
  python run_baseline.py --source clip.mp4 --start 60 --dur 10 --workdir out
  python run_baseline.py --source clip.mp4 --sr-cmd "realesrgan-ncnn-vulkan.exe -i {inp} -o {out} -n realesrgan-x4plus -s 2"
"""
import argparse, csv, json, os, subprocess, sys, time, shutil


def run(cmd, cwd=None):
    print(">>", " ".join(cmd) if isinstance(cmd, list) else cmd)
    r = subprocess.run(cmd, cwd=cwd, shell=isinstance(cmd, str),
                       capture_output=True, text=True)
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
        sys.exit("This ffmpeg build has no libvmaf. Use the gyan.dev 'full' build.")
    if "libsvtav1" not in encoders:
        sys.exit("This ffmpeg build has no libsvtav1. Use the gyan.dev 'full' build.")


def make_reference(src, start, dur, out):
    run(["ffmpeg", "-y", "-ss", str(start), "-i", src, "-t", str(dur), "-an",
         "-vf", "scale=1920:1080:flags=lanczos,fps=15,format=yuv420p",
         "-c:v", "ffv1", out])


def encode_av1(inp, out, kbps, size=None, preset=6):
    vf = "format=yuv420p" if size is None else f"scale={size}:flags=lanczos,format=yuv420p"
    # Rate-control flags are a first attempt; we verify the real bitrate afterwards.
    run(["ffmpeg", "-y", "-i", inp, "-an", "-vf", vf,
         "-c:v", "libsvtav1", "-preset", str(preset),
        "-b:v", f"{kbps}k", "-svtav1-params", "rc=1",
         "-g", "30", out])


def actual_kbps(path, dur):
    return os.path.getsize(path) * 8 / dur / 1000


def upscale_bicubic(inp, out):
    run(["ffmpeg", "-y", "-i", inp, "-vf",
         "scale=1920:1080:flags=bicubic,format=yuv420p", "-c:v", "ffv1", out])


def upscale_neural(inp, out, sr_cmd, work):
    fin, fout = os.path.join(work, "sr_in"), os.path.join(work, "sr_out")
    for d in (fin, fout):
        shutil.rmtree(d, ignore_errors=True)
        os.makedirs(d)
    run(["ffmpeg", "-y", "-i", inp, os.path.join(fin, "%04d.png")])
    t0 = time.time()
    run(sr_cmd.format(inp=fin, out=fout))
    n = len(os.listdir(fin))
    print(f"SR took {time.time()-t0:.0f}s for {n} frames")
    run(["ffmpeg", "-y", "-framerate", "15", "-i", os.path.join(fout, "%04d.png"),
         "-vf", "scale=1920:1080:flags=lanczos,format=yuv420p",
         "-c:v", "ffv1", out])


def vmaf(distorted, reference, tag, work):
    log = f"vmaf_{tag}.json"  # relative path; run with cwd=work (avoids Windows path escaping)
    graph = ("[0:v]setpts=PTS-STARTPTS[d];[1:v]setpts=PTS-STARTPTS[r];"
             f"[d][r]libvmaf=log_fmt=json:log_path={log}:n_threads=4:"
             "feature=name=psnr|name=float_ssim")
    run(["ffmpeg", "-y", "-i", os.path.basename(distorted),
         "-i", os.path.basename(reference),
         "-lavfi", graph, "-f", "null", "-"], cwd=work)
    with open(os.path.join(work, log)) as f:
        pm = json.load(f)["pooled_metrics"]
    return {"vmaf": pm["vmaf"]["mean"],
            "psnr_y": pm.get("psnr_y", {}).get("mean"),
            "ssim": pm.get("float_ssim", {}).get("mean")}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True)
    ap.add_argument("--start", type=float, default=0)
    ap.add_argument("--dur", type=float, default=10)
    ap.add_argument("--kbps", type=int, default=500)
    ap.add_argument("--workdir", default="out")
    ap.add_argument("--sr-cmd", default=None,
                    help="Neural SR command template using {inp} and {out} folders")
    a = ap.parse_args()

    check_tools()
    w = os.path.abspath(a.workdir)
    os.makedirs(w, exist_ok=True)
    p = lambda n: os.path.join(w, n)

    make_reference(a.source, a.start, a.dur, p("ref.mkv"))

    results = []

    # A: native 1080p
    encode_av1(p("ref.mkv"), p("A.mkv"), a.kbps)
    results.append(("A_av1_1080p", actual_kbps(p("A.mkv"), a.dur),
                    vmaf(p("A.mkv"), p("ref.mkv"), "A", w)))

    # B: 540p + bicubic
    encode_av1(p("ref.mkv"), p("B_540.mkv"), a.kbps, size="960:540")
    upscale_bicubic(p("B_540.mkv"), p("B_up.mkv"))
    results.append(("B_av1_540p_bicubic", actual_kbps(p("B_540.mkv"), a.dur),
                    vmaf(p("B_up.mkv"), p("ref.mkv"), "B", w)))

    # C: 540p + neural (optional)
    if a.sr_cmd:
        upscale_neural(p("B_540.mkv"), p("C_up.mkv"), a.sr_cmd, w)
        results.append(("C_av1_540p_neural", actual_kbps(p("B_540.mkv"), a.dur),
                        vmaf(p("C_up.mkv"), p("ref.mkv"), "C", w)))

    with open(p("results.csv"), "w", newline="") as f:
        cw = csv.writer(f)
        cw.writerow(["config", "actual_kbps", "vmaf", "psnr_y", "ssim"])
        for name, kb, m in results:
            cw.writerow([name, round(kb, 1), round(m["vmaf"], 2),
                         round(m["psnr_y"], 2) if m["psnr_y"] else "",
                         round(m["ssim"], 4) if m["ssim"] else ""])

    print("\n=== RESULTS ===")
    for name, kb, m in results:
        flag = "  <-- bitrate off target" if abs(kb - a.kbps) > 0.1 * a.kbps else ""
        print(f"{name:24s} {kb:7.1f} kbps  VMAF {m['vmaf']:.2f}  "
              f"PSNR-Y {m['psnr_y']:.2f}  SSIM {m['ssim']:.4f}{flag}")
    print(f"\nSaved {p('results.csv')}. Now WATCH the clips (A.mkv, B_up.mkv, C_up.mkv) "
          "and pause on a few frames; don't trust the numbers alone.")


if __name__ == "__main__":
    main()