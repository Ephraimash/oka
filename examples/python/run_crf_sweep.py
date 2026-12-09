"""
CRF sweep: rate-distortion curves for
  A: AV1 at source resolution
  B: AV1 at half resolution + bicubic upscale

Instead of asking the encoder to hit a bitrate (which SVT-AV1 did not do reliably),
we encode at several quality levels (CRF), measure the ACTUAL bitrate and VMAF of each,
then interpolate each curve to compare A and B at the same bitrate (e.g. 500 kbps).

Keep this file in the same folder as run_sweep.py (it reuses its helpers).

Usage:
  python run_crf_sweep.py --source "C:\\path\\clip.mp4" --start 5 --dur 5 --workdir out_crf
  python run_crf_sweep.py --source clip.mp4 --crfs 36 44 52 60 --compare-at 200 300 500

Optional plot:  pip install matplotlib
"""
import argparse, csv, math, os, sys

from run_sweep import (run, check_tools, probe, source_duration, check_reference,
                       even, make_reference, upscale_bicubic, actual_kbps, vmaf)


def encode_crf(inp, out, crf, size=None, preset=6):
    vf = ("format=yuv420p" if size is None
          else f"scale={size[0]}:{size[1]}:flags=lanczos,format=yuv420p")
    run(["ffmpeg", "-y", "-i", inp, "-an", "-vf", vf,
         "-c:v", "libsvtav1", "-preset", str(preset),
         "-crf", str(crf), "-g", "30", out])


def interp_at(points, x):
    """Linear interpolation of VMAF in log(bitrate). points = [(kbps, vmaf), ...].
    Returns None if x is outside the measured range (no extrapolation)."""
    pts = sorted(points)
    for (k0, v0), (k1, v1) in zip(pts, pts[1:]):
        if k0 != k1 and k0 <= x <= k1:
            t = (math.log(x) - math.log(k0)) / (math.log(k1) - math.log(k0))
            return v0 + t * (v1 - v0)
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True)
    ap.add_argument("--start", type=float, default=0)
    ap.add_argument("--dur", type=float, default=5)
    ap.add_argument("--crfs", type=int, nargs="+", default=[34, 40, 46, 52, 58])
    ap.add_argument("--compare-at", type=int, nargs="+", default=[200, 300, 400, 500])
    ap.add_argument("--workdir", default="out_crf")
    a = ap.parse_args()

    check_tools()
    W, H, br, fr = probe(a.source)
    W, H = even(W), even(H)
    print(f"\nSource: {W}x{H}, bitrate={br}, fps={fr}")
    if min(W, H) < 1080:
        print("WARNING: short side < 1080; not a true 1080p source.")
    if br and int(br) < 3_000_000:
        print("WARNING: source bitrate < 3 Mbps; already heavily compressed.")
    total = source_duration(a.source)
    if a.start + a.dur > total:
        sys.exit(f"--start + --dur runs past the end of the {total:.1f} s source.")

    hw, hh = even(W // 2), even(H // 2)
    w = os.path.abspath(a.workdir)
    os.makedirs(w, exist_ok=True)
    p = lambda n: os.path.join(w, n)

    make_reference(a.source, a.start, a.dur, W, H, p("ref.mkv"))
    check_reference(p("ref.mkv"), a.dur)

    rows = []  # (config, crf, kbps, vmaf, psnr, ssim)
    for crf in a.crfs:
        encode_crf(p("ref.mkv"), p(f"A_crf{crf}.mkv"), crf)
        kb = actual_kbps(p(f"A_crf{crf}.mkv"), a.dur)
        v, ps, ss = vmaf(p(f"A_crf{crf}.mkv"), p("ref.mkv"), f"A_crf{crf}", w)
        rows.append(("A_full_res", crf, kb, v, ps, ss))

        encode_crf(p("ref.mkv"), p(f"B_crf{crf}_low.mkv"), crf, size=(hw, hh))
        upscale_bicubic(p(f"B_crf{crf}_low.mkv"), p(f"B_crf{crf}_up.mkv"), W, H)
        kb = actual_kbps(p(f"B_crf{crf}_low.mkv"), a.dur)
        v, ps, ss = vmaf(p(f"B_crf{crf}_up.mkv"), p("ref.mkv"), f"B_crf{crf}", w)
        rows.append(("B_half_res_bicubic", crf, kb, v, ps, ss))

    with open(p("crf_results.csv"), "w", newline="") as f:
        cw = csv.writer(f)
        cw.writerow(["config", "crf", "actual_kbps", "vmaf", "psnr_y", "ssim"])
        for cfg, crf, kb, v, ps, ss in rows:
            cw.writerow([cfg, crf, round(kb, 1), round(v, 2),
                         round(ps, 2) if ps else "", round(ss, 4) if ss else ""])

    print("\n=== MEASURED POINTS ===")
    print(f"{'config':20s} {'crf':>4s} {'kbps':>8s} {'VMAF':>6s}")
    for cfg, crf, kb, v, ps, ss in sorted(rows, key=lambda r: (r[0], r[2])):
        print(f"{cfg:20s} {crf:4d} {kb:8.1f} {v:6.2f}")

    curves = {}
    for cfg, crf, kb, v, ps, ss in rows:
        curves.setdefault(cfg, []).append((kb, v))

    print("\n=== INTERPOLATED VMAF AT EQUAL BITRATE ===")
    print(f"{'kbps':>6s} {'A full':>8s} {'B half':>8s} {'B - A':>7s}")
    for x in a.compare_at:
        va = interp_at(curves["A_full_res"], x)
        vb = interp_at(curves["B_half_res_bicubic"], x)
        fa = f"{va:8.2f}" if va is not None else "   n/a  "
        fb = f"{vb:8.2f}" if vb is not None else "   n/a  "
        fd = f"{vb - va:+7.2f}" if (va is not None and vb is not None) else "   n/a "
        print(f"{x:6d} {fa} {fb} {fd}")
    for cfg, pts in curves.items():
        ks = [k for k, _ in pts]
        print(f"{cfg}: measured range {min(ks):.0f}-{max(ks):.0f} kbps")
    print("n/a = target bitrate not bracketed by measured points. "
          "Widen --crfs (lower CRF = more bits) until both curves bracket it.")

    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        plt.figure(figsize=(7, 4.5))
        for cfg, pts in curves.items():
            pts = sorted(pts)
            plt.plot([k for k, _ in pts], [v for _, v in pts], marker="o", label=cfg)
        for x in a.compare_at:
            plt.axvline(x, color="gray", alpha=0.2)
        plt.xlabel("actual bitrate (kbps)")
        plt.ylabel("VMAF")
        plt.title("Rate-distortion: full-res vs half-res + bicubic")
        plt.legend()
        plt.grid(alpha=0.3)
        plt.tight_layout()
        plt.savefig(p("rd_curve.png"), dpi=150)
        print(f"\nPlot saved: {p('rd_curve.png')}")
    except ImportError:
        print("\n(matplotlib not installed; skipping plot. pip install matplotlib)")

    print(f"Saved {p('crf_results.csv')}. Watch the clips; do not trust numbers alone.")


if __name__ == "__main__":
    main()
