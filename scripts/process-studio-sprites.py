#!/usr/bin/env python3
"""Studio sprite pipeline for SunnyRose Florist Custom Bouquet Studio.

Combines 7 verified studio/open-licensed botanical photographs with 6 supersampled
procedural studio botanical & silk-ribbon sprites (all output as transparent WebP),
performs pixel-aligned V-collar wrap cone splitting, outputs calibrated geometry
JSON, and renders a 3-background contact sheet for visual verification.
"""
from __future__ import annotations

import json
import math
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


ARTIFACT_DIR = Path(
    r"C:\Users\falah\.gemini\antigravity\brain\1b71fcbe-27a1-43b6-8988-63ed7cf0cf86"
)
CC0_DIR = ARTIFACT_DIR / "scratch" / "cc0-check"

PHOTO_SOURCES = {
    "wrap_base": ARTIFACT_DIR / "wrap_base_1798086472643.jpg",
    "flower_carnation": ARTIFACT_DIR / "flower_carnation_1798086486365.jpg",
    "flower_tulip": ARTIFACT_DIR / "flower_tulip_1798086468188.jpg",
    "flower_rose": CC0_DIR / "rose_ccbysa.png",
    "flower_sunflower": CC0_DIR / "sunflower_pd.png",
    "flower_aster": CC0_DIR / "daisy_ccbysa.png",
    "leaf_fern": CC0_DIR / "fern_cc0.webp",
}


# ---------------------------------------------------------------------------
# Color & Alpha Utilities
# ---------------------------------------------------------------------------
def hex_to_rgb(hex_str: str) -> tuple[float, float, float]:
    h = hex_str.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(ch * 2 for ch in h)
    return (float(int(h[0:2], 16)), float(int(h[2:4], 16)), float(int(h[4:6], 16)))


def add_micro_grain(img: Image.Image, strength: float = 4.2, seed: int = 42) -> Image.Image:
    """Apply subtle photographic sensor/petal micro-grain strictly inside opaque pixels."""
    arr = np.asarray(img, dtype=np.float32).copy()
    rng = np.random.default_rng(seed)
    noise = rng.normal(0.0, strength, size=arr.shape[:2]).astype(np.float32)
    mask = arr[:, :, 3] > 16
    for ch in range(3):
        arr[:, :, ch][mask] = np.clip(arr[:, :, ch][mask] + noise[mask], 0.0, 255.0)
    return Image.fromarray(arr.astype(np.uint8), mode="RGBA")


def estimate_border_color(rgb: np.ndarray, margin: int = 10) -> np.ndarray:
    top = rgb[:margin, :, :].reshape(-1, 3)
    bot = rgb[-margin:, :, :].reshape(-1, 3)
    left = rgb[:, :margin, :].reshape(-1, 3)
    right = rgb[:, -margin:, :].reshape(-1, 3)
    samples = np.concatenate([top, bot, left, right], axis=0)
    return np.median(samples, axis=0).astype(np.float32)


def bfs_edge_background(mask_candidate: np.ndarray) -> np.ndarray:
    h, w = mask_candidate.shape
    bg = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()

    def push(y: int, x: int) -> None:
        if mask_candidate[y, x] and not bg[y, x]:
            bg[y, x] = True
            q.append((y, x))

    for x in range(w):
        push(0, x)
        push(h - 1, x)
    for y in range(h):
        push(y, 0)
        push(y, w - 1)

    while q:
        y, x = q.popleft()
        if y > 0:
            push(y - 1, x)
        if y + 1 < h:
            push(y + 1, x)
        if x > 0:
            push(y, x - 1)
        if x + 1 < w:
            push(y, x + 1)
    return bg


def dilate_mask(mask: np.ndarray, radius: int) -> np.ndarray:
    im = Image.fromarray((mask.astype(np.uint8) * 255), mode="L")
    for _ in range(radius):
        im = im.filter(ImageFilter.MaxFilter(3))
    return np.asarray(im) > 127


def erode_mask(mask: np.ndarray, radius: int) -> np.ndarray:
    im = Image.fromarray((mask.astype(np.uint8) * 255), mode="L")
    for _ in range(radius):
        im = im.filter(ImageFilter.MinFilter(3))
    return np.asarray(im) > 127


def matte_white_background(
    img: Image.Image,
    hard_white_min: int = 232,
    hard_chroma_max: int = 24,
    soft_dist_lo: float = 16.0,
    soft_dist_hi: float = 64.0,
    remove_interior_white: bool = False,
) -> Image.Image:
    rgba = np.asarray(img.convert("RGBA"), dtype=np.float32)
    rgb = rgba[:, :, :3]
    bg_col = estimate_border_color(rgb)
    bg_ref = np.maximum(bg_col, np.array([245.0, 245.0, 245.0], dtype=np.float32)) if float(bg_col.min()) > 225 else bg_col

    c_min = rgb.min(axis=2)
    c_max = rgb.max(axis=2)
    chroma = c_max - c_min
    dist_bg = np.linalg.norm(rgb - bg_ref[None, None, :], axis=2)

    candidate_bg = ((c_min >= hard_white_min) & (chroma <= hard_chroma_max)) | (dist_bg <= soft_dist_lo + 4.0)
    bg_mask = bfs_edge_background(candidate_bg)

    if remove_interior_white:
        interior_white = (c_min >= 242) & (chroma <= 14) & (dist_bg <= 20.0) & (~bg_mask)
        bg_mask = bg_mask | interior_white

    fg_mask = ~bg_mask
    band = dilate_mask(bg_mask, 3) & fg_mask

    alpha = np.where(fg_mask, 1.0, 0.0).astype(np.float32)
    soft_a = np.clip((dist_bg - soft_dist_lo) / max(1.0, (soft_dist_hi - soft_dist_lo)), 0.0, 1.0)
    soft_a = np.where(chroma > 28.0, np.maximum(soft_a, 0.88), soft_a)
    alpha[band] = np.minimum(alpha[band], soft_a[band])

    alpha_img = Image.fromarray((np.clip(alpha, 0.0, 1.0) * 255.0).astype(np.uint8), mode="L")
    alpha_blur = np.asarray(alpha_img.filter(ImageFilter.GaussianBlur(radius=0.6)), dtype=np.float32) / 255.0
    edge_zone = dilate_mask(bg_mask, 2) & dilate_mask(fg_mask, 2)
    alpha[edge_zone] = np.where(alpha[edge_zone] < 0.98, np.minimum(alpha[edge_zone], alpha_blur[edge_zone]), alpha[edge_zone])
    alpha[alpha < 0.03] = 0.0

    out_rgb = rgb.copy()
    decontam = (alpha > 0.03) & (alpha < 0.98) & edge_zone
    if np.any(decontam):
        a_sub = np.maximum(alpha[decontam][:, None], 0.24)
        unmixed = (rgb[decontam] - bg_ref[None, :] * (1.0 - a_sub)) / a_sub
        out_rgb[decontam] = np.clip(unmixed, 0.0, 255.0)

    out_rgb[alpha == 0.0] = np.array([150.0, 145.0, 140.0], dtype=np.float32)
    out = np.dstack([
        np.clip(out_rgb, 0, 255).astype(np.uint8),
        np.clip(alpha * 255.0, 0, 255).astype(np.uint8),
    ])
    return Image.fromarray(out, mode="RGBA")


def clean_rgba_edge_fringe(img: Image.Image, trim_white_fringe: bool = True, erode_px: int = 1) -> Image.Image:
    """Clean 1px white/gray cutout halo on pre-extracted transparent Wikimedia PNGs."""
    arr = np.asarray(img.convert("RGBA"), dtype=np.float32)
    rgb = arr[:, :, :3]
    alpha = arr[:, :, 3] / 255.0

    # Zero very faint junk alpha speckles
    alpha[alpha < 0.08] = 0.0
    opaque = alpha > 0.5

    if erode_px > 0:
        inner = erode_mask(opaque, erode_px)
        edge_ring = opaque & (~inner)
    else:
        edge_ring = (alpha > 0.08) & (alpha < 0.95)

    if trim_white_fringe:
        c_min = rgb.min(axis=2)
        c_max = rgb.max(axis=2)
        chroma = c_max - c_min
        # Drop bright neutral fringe pixels hugging the cutout silhouette
        bright_fringe = edge_ring & (c_min > 208) & (chroma < 38)
        alpha[bright_fringe] = 0.0
        # Soften remaining outer edge pixels & pull bright edge RGB slightly inward
        rem_edge = (alpha > 0.08) & dilate_mask(alpha <= 0.08, 2)
        alpha[rem_edge] = np.minimum(alpha[rem_edge], 0.9)
        if np.any(rem_edge):
            lum = rgb[rem_edge].mean(axis=1, keepdims=True)
            bright_mask = lum > 195
            rgb_sub = rgb[rem_edge]
            # Unmix against assumed light white background
            unmixed = np.clip((rgb_sub - 255.0 * 0.22) / 0.78, 0.0, 255.0)
            rgb[rem_edge] = np.where(bright_mask, unmixed, rgb_sub)

    # Slight feather so edges read organically rather than razor-aliased
    a_im = Image.fromarray((np.clip(alpha, 0.0, 1.0) * 255.0).astype(np.uint8), mode="L")
    a_blur = np.asarray(a_im.filter(ImageFilter.GaussianBlur(radius=0.55)), dtype=np.float32) / 255.0
    outer_band = dilate_mask(alpha <= 0.08, 2) & dilate_mask(alpha > 0.08, 2)
    alpha[outer_band] = np.minimum(alpha[outer_band], a_blur[outer_band])
    alpha[alpha < 0.05] = 0.0

    # Fill RGB behind transparent pixels with median foreground color so downsampling has no white bleed
    fg_px = rgb[alpha > 0.7]
    fill_col = np.median(fg_px, axis=0) if len(fg_px) else np.array([128.0, 128.0, 128.0])
    rgb[alpha == 0.0] = fill_col

    out = np.dstack([
        np.clip(rgb, 0, 255).astype(np.uint8),
        np.clip(alpha * 255.0, 0, 255).astype(np.uint8),
    ])
    return Image.fromarray(out, mode="RGBA")


def matte_dark_background(
    img: Image.Image,
    bg_max_hard: int = 28,
    dist_lo: float = 10.0,
    dist_hi: float = 52.0,
) -> Image.Image:
    """Clean black-background matte tuned for the Rawpixel CC0 fern frond."""
    rgba = np.asarray(img.convert("RGBA"), dtype=np.float32)
    rgb = rgba[:, :, :3]
    bg_col = np.array([0.0, 0.0, 0.0], dtype=np.float32)
    # Check actual border brightness
    est = estimate_border_color(rgb, margin=12)
    if float(est.max()) < 22:
        bg_col = est

    c_max = rgb.max(axis=2)
    g_dom = rgb[:, :, 1] - np.maximum(rgb[:, :, 0] * 0.45, rgb[:, :, 2] * 0.9)
    dist_bg = np.linalg.norm(rgb - bg_col[None, None, :], axis=2)

    signal = np.maximum(dist_bg, g_dom * 1.45)
    alpha = np.clip((signal - dist_lo) / max(1.0, (dist_hi - dist_lo)), 0.0, 1.0)

    # Clear pure black background connected to edges + dark gaps between pinnae
    dark_mask = (c_max <= bg_max_hard) & (g_dom < 12)
    bg_conn = bfs_edge_background(dark_mask) | ((c_max <= 16) & (dist_bg <= 20))
    alpha[bg_conn] = 0.0
    alpha[alpha < 0.06] = 0.0
    # Boost solidly lit leaf interior to full opacity
    alpha[c_max >= 58] = np.maximum(alpha[c_max >= 58], 1.0)

    # Slight 1px edge unmixing against dark background to avoid dark border on cream paper
    edge_zone = (alpha > 0.06) & (alpha < 0.99)
    out_rgb = rgb.copy()
    if np.any(edge_zone):
        a_sub = np.maximum(alpha[edge_zone][:, None], 0.35)
        unmixed = (rgb[edge_zone] - bg_col[None, :] * (1.0 - a_sub)) / a_sub
        out_rgb[edge_zone] = np.clip(unmixed, 0.0, 255.0)
    # Also gently erode dark silhouette rim by shrinking alpha slightly at exact black boundary
    outer = dilate_mask(alpha == 0.0, 1) & (alpha > 0.0) & (c_max < 68)
    alpha[outer] *= 0.45
    alpha[alpha < 0.06] = 0.0

    # Fill transparent RGB with healthy fern green so bilinear resize never mixes black
    fg_px = out_rgb[alpha > 0.8]
    fill_col = np.median(fg_px, axis=0) if len(fg_px) else np.array([75.0, 108.0, 32.0])
    out_rgb[alpha == 0.0] = fill_col

    out = np.dstack([
        np.clip(out_rgb, 0, 255).astype(np.uint8),
        np.clip(alpha * 255.0, 0, 255).astype(np.uint8),
    ])
    return Image.fromarray(out, mode="RGBA")


def trim_and_fit(
    img: Image.Image,
    target_w: int,
    target_h: int,
    pad_frac: float = 0.05,
    anchor: str = "center",
) -> tuple[Image.Image, dict]:
    arr = np.asarray(img)
    alpha = arr[:, :, 3]
    ys, xs = np.where(alpha > 24)
    if len(xs) == 0:
        return img.resize((target_w, target_h), Image.Resampling.LANCZOS), {
            "width": target_w,
            "height": target_h,
            "left": 0,
            "top": 0,
            "right": target_w,
            "bottom": target_h,
        }

    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    crop = img.crop((x0, y0, x1, y1))
    cw, ch = crop.size

    usable_w = target_w * (1.0 - pad_frac * 2.0)
    usable_h = target_h * (1.0 - pad_frac * 2.0)
    scale = min(usable_w / cw, usable_h / ch)
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = crop.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    px = (target_w - nw) // 2
    if anchor == "bottom":
        py = target_h - nh - int(round(target_h * pad_frac * 0.55))
    else:
        py = (target_h - nh) // 2
    canvas.paste(resized, (px, py), resized)

    return canvas, {
        "width": target_w,
        "height": target_h,
        "left": px,
        "top": py,
        "right": px + nw,
        "bottom": py + nh,
    }


def detect_stem_and_head(img: Image.Image, kind: str) -> dict:
    arr = np.asarray(img)
    h, w, _ = arr.shape
    alpha = arr[:, :, 3] > 32
    ys, xs = np.where(alpha)
    if len(xs) == 0:
        return {"head": [w // 2, h // 2, w // 3], "stemBase": [w // 2, h - 10], "angle": 0.0}

    top, bot = int(ys.min()), int(ys.max())
    left, right = int(xs.min()), int(xs.max())

    if kind == "leaf":
        band_y0 = max(top, bot - max(10, int((bot - top) * 0.09)))
        _, bxs = np.where(alpha[band_y0 : bot + 1, :])
        stem_x = int(np.median(bxs)) if len(bxs) else (left + right) // 2
        stem_y = bot - 2
        can_y1 = top + int((bot - top) * 0.68)
        cys, cxs = np.where(alpha[top : can_y1 + 1, :])
        hx = int(np.mean(cxs)) if len(cxs) else w // 2
        hy = top + (int(np.mean(cys)) if len(cys) else (bot - top) // 3)
        hr = int(min(right - left, bot - top) * 0.42)
        dx = hx - stem_x
        dy = stem_y - hy
        return {
            "head": [hx, hy, hr],
            "stemBase": [stem_x, stem_y],
            "angle": round(math.degrees(math.atan2(dx, max(1.0, dy))), 1),
        }

    cx = (left + right) // 2
    cy = (top + bot) // 2
    hr = int(max(right - left, bot - top) * 0.5)
    return {
        "head": [cx, cy, hr],
        "stemBase": [cx, bot],
        "angle": 0.0,
    }


def split_wrap_cone(wrap_rgba: Image.Image) -> tuple[Image.Image, Image.Image, dict]:
    """Pixel-aligned split of empty Korean paper cone into back & front layers."""
    W, H = 560, 840
    back, bbox = trim_and_fit(wrap_rgba, W, H, pad_frac=0.045, anchor="center")
    arr = np.asarray(back, dtype=np.float32)
    alpha = arr[:, :, 3]

    top, bot, left, right = bbox["top"], bbox["bottom"], bbox["left"], bbox["right"]
    span_h = max(1, bot - top)

    # Pinched waist detection between 52% and 74% of cone height
    row_widths = []
    for y in range(top + int(span_h * 0.52), top + int(span_h * 0.74) + 1):
        xs = np.where(alpha[y, :] > 40)[0]
        if len(xs) > 10:
            row_widths.append((int(xs[-1] - xs[0]), y, int((xs[0] + xs[-1]) // 2)))
    if row_widths:
        row_widths.sort(key=lambda t: t[0])
        top5 = row_widths[: min(5, len(row_widths))]
        waist_y = int(round(sum(t[1] for t in top5) / len(top5)))
        waist_cx = int(round(sum(t[2] for t in top5) / len(top5)))
        min_width = top5[0][0]
    else:
        waist_cx, waist_y, min_width = W // 2, top + int(span_h * 0.65), 76

    # Opening width in upper 18%-38%
    open_left, open_right = W, 0
    for y in range(top + int(span_h * 0.18), top + int(span_h * 0.38) + 1):
        xs = np.where(alpha[y, :] > 40)[0]
        if len(xs) > 10:
            open_left = min(open_left, int(xs[0]))
            open_right = max(open_right, int(xs[-1]))
    if open_left >= open_right:
        open_left, open_right = left + 20, right - 20

    # V-collar front lip matched to the Korean wrap_base fold contour!
    # The front V-sheet dips cleanly at center ~43% down and rises at side wings ~29% down.
    rim_highest = top + int(span_h * 0.285)
    rim_lowest = top + int(span_h * 0.435)
    half_open = max(60.0, (open_right - open_left) * 0.5)
    center_x = (open_left + open_right) * 0.5

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t_norm = np.clip(np.abs(xx - center_x) / (half_open * 0.92), 0.0, 1.0)
    y_rim = rim_lowest - (rim_lowest - rim_highest) * (t_norm ** 1.38)

    feather = 6.5
    front_mask = np.clip((yy - (y_rim - feather * 0.4)) / feather, 0.0, 1.0)
    waist_lock = np.clip((yy - (waist_y - 44.0)) / 18.0, 0.0, 1.0)
    front_mask = np.maximum(front_mask, waist_lock)

    front_arr = arr.copy()
    front_arr[:, :, 3] = arr[:, :, 3] * front_mask
    # Tiny crisp paper rim depth along the V-collar edge
    rim_band = np.exp(-(((yy - y_rim) / 7.5) ** 2)) * (front_mask > 0.25)
    front_arr[:, :, :3] = np.clip(front_arr[:, :, :3] * (1.0 - 0.04 * rim_band[:, :, None]), 0, 255)
    front = Image.fromarray(front_arr.astype(np.uint8), mode="RGBA")

    geom = {
        "width": W,
        "height": H,
        "binding": [waist_cx, waist_y],
        "waistWidth": min_width,
        "openingLeft": open_left,
        "openingRight": open_right,
        "rimHighest": rim_highest,
        "rimLowest": rim_lowest,
        "top": top,
        "bottom": bot,
        "left": left,
        "right": right,
        "interior": [
            [open_left, rim_highest],
            [open_right, rim_highest],
            [waist_cx + max(20, min_width // 2), waist_y],
            [waist_cx - max(20, min_width // 2), waist_y],
        ],
    }
    return back, front, geom


# ---------------------------------------------------------------------------
# Supersampled Procedural Studio Sprites (2x resolution -> LANCZOS downsample)
# ---------------------------------------------------------------------------
def cubic_bezier(p0, p1, p2, p3, steps: int = 36) -> list[tuple[float, float]]:
    pts = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1.0 - t
        x = mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0]
        y = mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts


def quad_bezier(p0, p1, p2, steps: int = 24) -> list[tuple[float, float]]:
    pts = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1.0 - t
        x = mt**2 * p0[0] + 2 * mt * t * p1[0] + t**2 * p2[0]
        y = mt**2 * p0[1] + 2 * mt * t * p1[1] + t**2 * p2[1]
        pts.append((x, y))
    return pts


def clamp_rgb(r: float, g: float, b: float, a: int = 255) -> tuple[int, int, int, int]:
    return (
        int(max(0, min(255, round(r)))),
        int(max(0, min(255, round(g)))),
        int(max(0, min(255, round(b)))),
        int(max(0, min(255, a))),
    )


def apply_satin_shading(
    layer: Image.Image,
    base_rgb: tuple[float, float, float],
    mask_poly: list[tuple[float, float]],
    angle_rad: float = 0.0,
    sheen_pos: float = 0.42,
    sheen_width: float = 0.19,
    sheen_boost: float = 0.42,
    edge_dark: float = 0.24,
    fold_freq: float = 0.0,
    fold_amp: float = 0.0,
    center: tuple[float, float] | None = None,
    shadow_alpha: int = 0,
    shadow_offset: tuple[int, int] = (0, 8),
    shadow_blur: int = 12,
) -> None:
    """Paint a silk-satin shaded polygon with curved sheen, weave sheen, and edge darkening."""
    w, h = layer.size
    m = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(m)
    md.polygon(mask_poly, fill=255)
    m_arr = np.asarray(m, dtype=np.float32) / 255.0
    if not np.any(m_arr > 0):
        return

    ys, xs = np.where(m_arr > 0)
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1

    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    cx = (x0 + x1) * 0.5 if center is None else center[0]
    cy = (y0 + y1) * 0.5 if center is None else center[1]

    ca, sa = math.cos(angle_rad), math.sin(angle_rad)
    u = (xx - cx) * ca + (yy - cy) * sa
    v = -(xx - cx) * sa + (yy - cy) * ca

    u_min, u_max = float(u[m_arr[y0:y1, x0:x1] > 0].min()), float(u[m_arr[y0:y1, x0:x1] > 0].max())
    v_min, v_max = float(v[m_arr[y0:y1, x0:x1] > 0].min()), float(v[m_arr[y0:y1, x0:x1] > 0].max())
    un = (u - u_min) / max(1.0, (u_max - u_min))
    vn = (v - v_min) / max(1.0, (v_max - v_min))

    # Satin sheen curve + soft cylindrical edge darkening + subtle diagonal silk twill
    dist_sheen = (vn - sheen_pos) / max(0.05, sheen_width)
    sheen = np.exp(-(dist_sheen ** 2)) * sheen_boost
    secondary_sheen = np.exp(-(((vn - (1.0 - sheen_pos * 0.55)) / (sheen_width * 0.7)) ** 2)) * (sheen_boost * 0.35)
    cyl = 1.0 - edge_dark * ((2.0 * vn - 1.0) ** 2)
    end_ao = 1.0 - 0.16 * ((2.0 * un - 1.0) ** 4)
    folds = fold_amp * np.sin(un * fold_freq * math.pi + vn * 1.4) if fold_freq > 0 else 0.0
    twill = 0.018 * np.sin((xx + yy * 0.55) * 0.95)

    shade = np.clip(cyl * end_ao + folds + twill, 0.42, 1.18)
    spec = np.clip(sheen + secondary_sheen, 0.0, 0.72)

    br, bg, bb = base_rgb
    r = br * shade + (255.0 - br * 0.45) * spec * 0.52
    g = bg * shade + (255.0 - bg * 0.45) * spec * 0.52
    b = bb * shade + (255.0 - bb * 0.45) * spec * 0.50

    patch = np.zeros((y1 - y0, x1 - x0, 4), dtype=np.uint8)
    patch[:, :, 0] = np.clip(r, 0, 255).astype(np.uint8)
    patch[:, :, 1] = np.clip(g, 0, 255).astype(np.uint8)
    patch[:, :, 2] = np.clip(b, 0, 255).astype(np.uint8)
    patch[:, :, 3] = np.clip(m_arr[y0:y1, x0:x1] * 255.0, 0, 255).astype(np.uint8)

    if shadow_alpha > 0:
        sh = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        sm = m.filter(ImageFilter.GaussianBlur(radius=shadow_blur))
        s_arr = np.asarray(sm, dtype=np.float32) * (shadow_alpha / 255.0)
        sh_arr = np.zeros((h, w, 4), dtype=np.uint8)
        sh_arr[:, :, 0] = 34
        sh_arr[:, :, 1] = 42
        sh_arr[:, :, 2] = 30
        sh_arr[:, :, 3] = np.clip(s_arr, 0, 255).astype(np.uint8)
        sh_img = Image.fromarray(sh_arr, mode="RGBA")
        layer.alpha_composite(sh_img, dest=shadow_offset)

    part = Image.fromarray(patch, mode="RGBA")
    layer.alpha_composite(part, dest=(x0, y0))


def generate_ribbon_satin() -> Image.Image:
    """Render a soft, buttery sage-green silk satin bouquet ribbon bow (960 -> 480)."""
    S = 960
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sage = hex_to_rgb("#95a88b")
    sage_deep = hex_to_rgb("#65785d")
    sage_hi = hex_to_rgb("#aebfa5")
    cx, cy = S * 0.5, S * 0.255

    # 1. Flowing softly-draped satin tails with subtle gentle fold wave (zero harsh stripes)
    left_tail = (
        cubic_bezier((cx - 26, cy + 28), (cx - 88, cy + 160), (cx - 172, cy + 350), (cx - 268, cy + 540), 44)
        + [(cx - 224, cy + 516), (cx - 190, cy + 506)]
        + cubic_bezier((cx - 190, cy + 506), (cx - 110, cy + 332), (cx - 48, cy + 178), (cx + 8, cy + 34), 44)
    )
    apply_satin_shading(
        canvas, sage, left_tail, angle_rad=1.08, sheen_pos=0.44, sheen_width=0.34,
        sheen_boost=0.34, edge_dark=0.18, fold_freq=1.2, fold_amp=0.04,
        shadow_alpha=54, shadow_offset=(5, 10), shadow_blur=14
    )

    right_tail = (
        cubic_bezier((cx + 26, cy + 28), (cx + 84, cy + 172), (cx + 158, cy + 372), (cx + 246, cy + 558), 44)
        + [(cx + 206, cy + 530), (cx + 174, cy + 522)]
        + cubic_bezier((cx + 174, cy + 522), (cx + 100, cy + 348), (cx + 42, cy + 176), (cx - 8, cy + 34), 44)
    )
    apply_satin_shading(
        canvas, sage, right_tail, angle_rad=2.06, sheen_pos=0.56, sheen_width=0.34,
        sheen_boost=0.36, edge_dark=0.18, fold_freq=1.1, fold_amp=0.04,
        shadow_alpha=54, shadow_offset=(-4, 10), shadow_blur=14
    )

    # 2. Inner folded loop shadows (organic pillowy depth)
    for side in (-1, 1):
        inner = (
            cubic_bezier(
                (cx + side * 22, cy - 12),
                (cx + side * 120, cy - 110),
                (cx + side * 265, cy - 68),
                (cx + side * 266, cy + 38),
            )
            + cubic_bezier(
                (cx + side * 266, cy + 38),
                (cx + side * 262, cy + 114),
                (cx + side * 110, cy + 86),
                (cx + side * 20, cy + 28),
            )
        )
        apply_satin_shading(
            canvas, sage_deep, inner, angle_rad=(0.12 * side), sheen_pos=0.68,
            sheen_width=0.40, sheen_boost=0.14, edge_dark=0.22,
            shadow_alpha=56, shadow_offset=(0, 8), shadow_blur=15
        )

    # 3. Outer puffy rounded silk loops
    for side in (-1, 1):
        top_edge = cubic_bezier(
            (cx + side * 20, cy - 14),
            (cx + side * 112, cy - 116),
            (cx + side * 280, cy - 86),
            (cx + side * 282, cy + 12),
        )
        bot_edge = cubic_bezier(
            (cx + side * 282, cy + 12),
            (cx + side * 280, cy + 88),
            (cx + side * 136, cy + 60),
            (cx + side * 20, cy + 20),
        )
        apply_satin_shading(
            canvas, sage_hi if side == -1 else sage, top_edge + bot_edge,
            angle_rad=(0.12 * side), sheen_pos=0.38, sheen_width=0.34,
            sheen_boost=0.38, edge_dark=0.20, fold_freq=1.0, fold_amp=0.03,
            shadow_alpha=44, shadow_offset=(0, 7), shadow_blur=12
        )

        # Very delicate soft satin fold line
        d = ImageDraw.Draw(canvas)
        crease = cubic_bezier(
            (cx + side * 42, cy),
            (cx + side * 124, cy - 28),
            (cx + side * 212, cy - 14),
            (cx + side * 246, cy + 14),
        )
        d.line(crease, fill=clamp_rgb(*sage_deep, 52), width=5)

    # 4. Horizontal gathered waist wrap strap (wraps bouquet neck seamlessly)
    strap_poly = (
        cubic_bezier((cx - 108, cy - 20), (cx - 40, cy - 28), (cx + 40, cy - 28), (cx + 108, cy - 20))
        + cubic_bezier((cx + 108, cy - 20), (cx + 114, cy + 6), (cx + 112, cy + 24), (cx + 104, cy + 36))
        + cubic_bezier((cx + 104, cy + 36), (cx + 36, cy + 44), (cx - 36, cy + 44), (cx - 104, cy + 36))
        + cubic_bezier((cx - 104, cy + 36), (cx - 112, cy + 24), (cx - 114, cy + 6), (cx - 108, cy - 20))
    )
    apply_satin_shading(
        canvas, sage, strap_poly, angle_rad=0.0, sheen_pos=0.40, sheen_width=0.36,
        sheen_boost=0.30, edge_dark=0.22, fold_freq=2.0, fold_amp=0.04,
        shadow_alpha=48, shadow_offset=(0, 8), shadow_blur=10
    )

    # 5. Soft pleated center knot pillow
    knot_poly = (
        cubic_bezier((cx - 42, cy - 34), (cx - 12, cy - 48), (cx + 12, cy - 48), (cx + 42, cy - 34))
        + cubic_bezier((cx + 42, cy - 34), (cx + 52, cy - 4), (cx + 50, cy + 22), (cx + 40, cy + 44))
        + cubic_bezier((cx + 40, cy + 44), (cx + 12, cy + 52), (cx - 12, cy + 52), (cx - 40, cy + 44))
        + cubic_bezier((cx - 40, cy + 44), (cx - 50, cy + 22), (cx - 52, cy - 4), (cx - 42, cy - 34))
    )
    apply_satin_shading(
        canvas, sage_hi, knot_poly, angle_rad=0.05, sheen_pos=0.36, sheen_width=0.36,
        sheen_boost=0.40, edge_dark=0.22, fold_freq=1.8, fold_amp=0.04,
        shadow_alpha=68, shadow_offset=(0, 9), shadow_blur=13
    )

    # Very subtle silk micro-blur + micro-grain so it blends seamlessly with real wrap paper photo
    canvas = canvas.filter(ImageFilter.GaussianBlur(radius=0.55))
    canvas = add_micro_grain(canvas, strength=2.9, seed=101)
    out, _ = trim_and_fit(canvas, 480, 480, pad_frac=0.055, anchor="center")
    return out


def draw_petal_radial(
    layer: Image.Image,
    cx: float,
    cy: float,
    angle_rad: float,
    length: float,
    width: float,
    base_rgb: tuple[float, float, float],
    shade: float = 1.0,
    cup: float = 0.0,
    serrate: float = 0.0,
    tip_roundness: float = 1.0,
    shadow_alpha: int = 58,
) -> None:
    """Draw a natural rounded obovate/teardrop petal with base AO & soft translucent edge."""
    # Parametric closed petal loop: t in [0, 2*pi] starting at base (0,0), sweeping left -> rounded apex -> right -> base
    pts_local = []
    segs = 32
    for i in range(segs):
        ang = (i / segs) * math.tau
        # s = 0 at base, 1 at tip, 0 back at base
        s = (1.0 - math.cos(ang)) * 0.5
        # Width profile: narrow base, fullest around s = 0.68, smoothly rounded apex at s = 1.0
        half_w = math.sin(ang) * (width * 0.5) * (0.28 + 0.92 * (s ** (0.48 / max(0.4, tip_roundness))))
        if serrate > 0 and s > 0.55:
            half_w *= 1.0 + serrate * math.sin(ang * 10.0) * (s - 0.55)
        y = -s * length
        if cup > 0:
            # Slightly flatten apex tip like lush cupped ranunculus/hydrangea petals
            y += cup * (math.sin(ang) ** 2) * (s ** 2.4) * length * 0.08
        pts_local.append((half_w, y))

    ca, sa = math.cos(angle_rad), math.sin(angle_rad)
    pts = [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in pts_local]

    w, h = layer.size
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    x0 = max(0, int(math.floor(min(xs))) - 10)
    y0 = max(0, int(math.floor(min(ys))) - 10)
    x1 = min(w, int(math.ceil(max(xs))) + 10)
    y1 = min(h, int(math.ceil(max(ys))) + 10)
    if x1 <= x0 or y1 <= y0:
        return

    local_pts = [(p[0] - x0, p[1] - y0) for p in pts]
    m = Image.new("L", (x1 - x0, y1 - y0), 0)
    ImageDraw.Draw(m).polygon(local_pts, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(radius=0.5))
    m_arr = np.asarray(m, dtype=np.float32) / 255.0

    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    dx, dy = xx - cx, yy - cy
    proj_y = (dx * sa - dy * ca) / max(1.0, length)
    proj_x = (dx * ca + dy * sa) / max(1.0, width * 0.55)
    r = np.clip(proj_y, 0.0, 1.0)

    # Velvety shadow at base, luminous satin mid-body, delicate translucent ivory edge rim
    base_ao = 0.58 + 0.44 * (r ** 0.68)
    rim_hi = np.clip((r - 0.72) / 0.28, 0.0, 1.0) ** 1.45 * 0.26
    vein = 0.024 * np.cos(proj_x * 12.0) * (1.0 - 0.35 * r)
    cup_grad = 1.0 - 0.08 * np.clip(np.abs(proj_x), 0.0, 1.2) ** 2
    tone = np.clip((base_ao + vein) * cup_grad * shade, 0.38, 1.18)

    br, bg, bb = base_rgb
    cr = br * tone + (255.0 - br * 0.38) * rim_hi
    cg = bg * tone + (255.0 - bg * 0.38) * rim_hi
    cb = bb * tone + (255.0 - bb * 0.38) * rim_hi

    if shadow_alpha > 0:
        sm = m.filter(ImageFilter.GaussianBlur(radius=4.8))
        s_arr = np.asarray(sm, dtype=np.float32) * (shadow_alpha / 255.0)
        sh_patch = np.zeros((y1 - y0, x1 - x0, 4), dtype=np.uint8)
        sh_patch[:, :, 0] = 44
        sh_patch[:, :, 1] = 26
        sh_patch[:, :, 2] = 40
        sh_patch[:, :, 3] = np.clip(s_arr, 0, 255).astype(np.uint8)
        layer.alpha_composite(Image.fromarray(sh_patch, mode="RGBA"), dest=(x0, y0))

    patch = np.zeros((y1 - y0, x1 - x0, 4), dtype=np.uint8)
    patch[:, :, 0] = np.clip(cr, 0, 255).astype(np.uint8)
    patch[:, :, 1] = np.clip(cg, 0, 255).astype(np.uint8)
    patch[:, :, 2] = np.clip(cb, 0, 255).astype(np.uint8)
    patch[:, :, 3] = np.clip(m_arr * 255.0, 0, 255).astype(np.uint8)
    layer.alpha_composite(Image.fromarray(patch, mode="RGBA"), dest=(x0, y0))


def generate_ranunculus() -> Image.Image:
    """Render a soft lilac Persian ranunculus with ~64 tightly whorled rounded petals."""
    S = 768
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    cx = cy = S * 0.5
    rng = np.random.default_rng(202)
    base = hex_to_rgb("#c59ed6")
    deep = hex_to_rgb("#885f9d")
    soft = hex_to_rgb("#dac0e6")

    rings = [
        (14, 240, 178, 0.92, 0.04, 1.0, soft),
        (13, 206, 152, 0.97, 0.05, 1.0, base),
        (12, 170, 128, 1.00, 0.05, 0.9, base),
        (11, 134, 102, 1.02, 0.04, 0.8, base),
        (10, 98, 76, 0.96, 0.04, 0.7, base),
        (8, 66, 52, 0.88, 0.03, 0.6, deep),
        (6, 40, 32, 0.82, 0.02, 0.5, deep),
    ]
    for r_idx, (count, length, width, shade, serr, off_scale, col_base) in enumerate(rings):
        base_rot = r_idx * 0.57
        for i in range(count):
            ang = base_rot + (i / count) * math.tau + float(rng.uniform(-0.1, 0.1))
            j_len = length * float(rng.uniform(0.93, 1.07))
            j_wid = width * float(rng.uniform(0.93, 1.07))
            light = 1.0 + 0.11 * math.cos(ang + 2.35)
            px = cx + math.sin(ang) * (r_idx * 2.2 * off_scale)
            py = cy - math.cos(ang) * (r_idx * 2.2 * off_scale)
            draw_petal_radial(
                canvas, px, py, ang, j_len, j_wid, col_base,
                shade=shade * light, cup=0.95, serrate=serr, tip_roundness=1.15, shadow_alpha=72
            )

    # Tight swirled heart center
    eye = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ed = ImageDraw.Draw(eye)
    ed.ellipse([cx - 22, cy - 22, cx + 22, cy + 22], fill=clamp_rgb(108, 78, 118, 220))
    for k in range(12):
        a = k * 0.55
        rad = 5 + k * 1.4
        ed.arc([cx - rad, cy - rad, cx + rad, cy + rad], start=math.degrees(a), end=math.degrees(a) + 190, fill=clamp_rgb(220, 198, 232, 165), width=4)
    eye = eye.filter(ImageFilter.GaussianBlur(radius=0.8))
    canvas.alpha_composite(eye)

    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    dist = np.hypot(xx - (cx - 48), yy - (cy - 54)) / (S * 0.44)
    arr = np.asarray(canvas, dtype=np.float32)
    hi = np.clip(1.0 - dist, 0.0, 1.0) ** 2.2 * 0.14
    arr[:, :, :3] = np.clip(arr[:, :, :3] * (0.94 + hi[:, :, None] * 1.4), 0, 255)
    canvas = add_micro_grain(Image.fromarray(arr.astype(np.uint8), mode="RGBA"), strength=3.6, seed=205)
    out, _ = trim_and_fit(canvas, 384, 384, pad_frac=0.055, anchor="center")
    return out


def generate_hydrangea() -> Image.Image:
    """Render a lush pastel powder-blue hydrangea dome with ~72 rounded 4-petal florets."""
    S = 768
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    cx = cy = S * 0.5
    rng = np.random.default_rng(303)
    base_rgb = hex_to_rgb("#8eb8e5")
    hi_rgb = hex_to_rgb("#cbe0f6")
    sh_rgb = hex_to_rgb("#5e87b5")

    under = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(under).ellipse([cx - 268, cy - 258, cx + 268, cy + 258], fill=clamp_rgb(*sh_rgb, 240))
    under = under.filter(ImageFilter.GaussianBlur(radius=20))
    canvas.alpha_composite(under)

    golden = math.pi * (3.0 - math.sqrt(5.0))
    florets = []
    N = 72
    for i in range(N):
        r_norm = math.sqrt((i + 0.35) / N)
        theta = i * golden + float(rng.uniform(-0.18, 0.18))
        fx = cx + math.cos(theta) * r_norm * 255
        fy = cy + math.sin(theta) * r_norm * 245
        nx = (fx - cx) / 260.0
        ny = (fy - cy) / 260.0
        nz = math.sqrt(max(0.05, 1.0 - min(0.95, nx * nx + ny * ny)))
        dot = max(0.0, nx * -0.45 + ny * -0.52 + nz * 0.72)
        depth_z = nz + float(rng.uniform(-0.12, 0.12))
        florets.append((depth_z, fx, fy, dot, r_norm, float(rng.uniform(0, math.tau))))

    florets.sort(key=lambda t: t[0])
    for _, fx, fy, dot, r_norm, rot0 in florets:
        f_len = float(rng.uniform(56, 72)) * (0.94 + 0.14 * (1.0 - r_norm))
        f_wid = f_len * 0.96
        t = min(1.0, max(0.0, dot))
        col = tuple(sh_rgb[k] * (1.0 - t) + hi_rgb[k] * t for k in range(3))
        col = tuple(col[k] * 0.65 + base_rgb[k] * 0.35 for k in range(3))
        for p in range(4):
            pa = rot0 + (p / 4.0) * math.tau + float(rng.uniform(-0.08, 0.08))
            draw_petal_radial(
                canvas, fx, fy, pa, f_len, f_wid, col,
                shade=0.92 + 0.18 * t, cup=0.75, tip_roundness=1.25, shadow_alpha=56
            )
        ed = ImageDraw.Draw(canvas)
        ed.ellipse([fx - 6, fy - 6, fx + 6, fy + 6], fill=clamp_rgb(245, 240, 214, 242))
        ed.ellipse([fx - 2.5, fy - 2.5, fx + 2.5, fy + 2.5], fill=clamp_rgb(138, 162, 132, 225))

    canvas = add_micro_grain(canvas, strength=3.4, seed=307)
    out, _ = trim_and_fit(canvas, 384, 384, pad_frac=0.05, anchor="center")
    return out


def generate_gerbera() -> Image.Image:
    """Render a velvety warm peach-coral gerbera daisy with slender tapered rounded petals."""
    S = 768
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    cx = cy = S * 0.5
    rng = np.random.default_rng(404)
    base_rgb = hex_to_rgb("#ef9274")
    inner_rgb = hex_to_rgb("#e56d54")

    for count, length, width, shade, col in [
        (30, 336, 52, 0.90, base_rgb),
        (26, 304, 46, 1.00, base_rgb),
        (20, 178, 30, 0.96, inner_rgb),
    ]:
        rot_off = float(rng.uniform(0, 0.25))
        for i in range(count):
            ang = rot_off + (i / count) * math.tau + float(rng.uniform(-0.035, 0.035))
            light = 1.0 + 0.1 * math.cos(ang + 2.2)
            draw_petal_radial(
                canvas, cx, cy, ang, length * float(rng.uniform(0.95, 1.04)),
                width * float(rng.uniform(0.92, 1.08)), col, shade=shade * light,
                cup=0.1, tip_roundness=0.82, shadow_alpha=44
            )

    d = ImageDraw.Draw(canvas)
    disk_r = 80
    d.ellipse([cx - disk_r, cy - disk_r, cx + disk_r, cy + disk_r], fill=clamp_rgb(76, 46, 26, 255))
    golden = math.pi * (3.0 - math.sqrt(5.0))
    for i in range(195):
        t = math.sqrt(i / 195.0)
        rad = t * (disk_r - 5)
        th = i * golden
        sx = cx + math.cos(th) * rad
        sy = cy + math.sin(th) * rad
        pr = 3.1 + t * 2.2
        if t > 0.72:
            c = (218, 166, 78, 255) if i % 2 == 0 else (186, 128, 46, 255)
        elif t > 0.36:
            c = (132, 82, 34, 255) if i % 2 == 0 else (98, 58, 24, 255)
        else:
            c = (62, 38, 18, 255) if i % 2 == 0 else (84, 52, 24, 255)
        d.ellipse([sx - pr, sy - pr, sx + pr, sy + pr], fill=c)

    canvas = add_micro_grain(canvas, strength=3.4, seed=409)
    out, _ = trim_and_fit(canvas, 384, 384, pad_frac=0.05, anchor="center")
    return out


def generate_eucalyptus() -> Image.Image:
    """Render an airy natural silver-dollar eucalyptus sprig with soft frosted leaves."""
    W, H = 768, 1024
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    leaf_base = hex_to_rgb("#789682")
    stem_col = clamp_rgb(90, 102, 82, 255)

    # Graceful S-curving stem
    stem_pts = cubic_bezier((340, 984), (312, 700), (424, 410), (446, 78), 64)
    d.line(stem_pts, fill=stem_col, width=12, joint="curve")

    # Organic spaced coin leaves with varied reach & subtle rotation
    specs = [
        (0.16, -1, 1.48, 92, 78, -32, 0.88),
        (0.22, 1, 1.42, 88, 74, 28, 0.92),
        (0.32, -1, 1.38, 96, 80, -42, 0.96),
        (0.39, 1, 1.34, 90, 76, 38, 0.94),
        (0.49, -1, 1.28, 86, 72, -52, 1.00),
        (0.56, 1, 1.24, 82, 70, 44, 0.98),
        (0.65, -1, 1.18, 78, 66, -46, 1.04),
        (0.71, 1, 1.16, 72, 62, 40, 1.02),
        (0.79, -1, 1.05, 64, 54, -44, 1.08),
        (0.84, 1, 1.02, 60, 50, 38, 1.06),
        (0.91, -1, 0.86, 52, 44, -26, 1.12),
        (0.95, 1, 0.80, 46, 40, 22, 1.12),
        (0.99, 0, 0.15, 42, 36, -6, 1.14),
    ]
    for frac, side, reach_mul, rx, ry, deg, sh in specs:
        idx = min(len(stem_pts) - 1, int(frac * (len(stem_pts) - 1)))
        ax, ay = stem_pts[idx]
        lx = ax + side * (rx * reach_mul)
        ly = ay - abs(side) * 34
        d.line([(ax, ay), (lx, ly)], fill=stem_col, width=5)

        lw, lh = int(rx * 2.6), int(ry * 2.6)
        leaf = Image.new("RGBA", (lw, lh), (0, 0, 0, 0))
        lcx, lcy = lw * 0.5, lh * 0.5
        m = Image.new("L", (lw, lh), 0)
        ImageDraw.Draw(m).ellipse([lcx - rx, lcy - ry, lcx + rx, lcy + ry], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(radius=0.6))
        m_arr = np.asarray(m, dtype=np.float32) / 255.0
        yy, xx = np.mgrid[0:lh, 0:lw].astype(np.float32)
        dist = np.hypot((xx - (lcx - rx * 0.25)) / (rx * 1.1), (yy - (lcy - ry * 0.25)) / (ry * 1.1))
        frost = np.clip(1.0 - dist, 0.0, 1.0) ** 1.3 * 0.28
        edge = np.clip((dist - 0.65) / 0.5, 0.0, 1.0) * 0.22
        tone = np.clip(sh * (0.94 + frost - edge), 0.60, 1.22)
        l_arr = np.zeros((lh, lw, 4), dtype=np.uint8)
        l_arr[:, :, 0] = np.clip(leaf_base[0] * tone + 28 * frost, 0, 255).astype(np.uint8)
        l_arr[:, :, 1] = np.clip(leaf_base[1] * tone + 30 * frost, 0, 255).astype(np.uint8)
        l_arr[:, :, 2] = np.clip(leaf_base[2] * tone + 32 * frost, 0, 255).astype(np.uint8)
        l_arr[:, :, 3] = np.clip(m_arr * 255.0, 0, 255).astype(np.uint8)
        leaf = Image.fromarray(l_arr, mode="RGBA")
        # Very delicate soft frosted midrib (no thick chalky lines)
        ld = ImageDraw.Draw(leaf)
        ld.line([(lcx - rx * 0.72, lcy), (lcx + rx * 0.72, lcy)], fill=clamp_rgb(176, 198, 182, 58), width=3)
        for vx in (-0.28, 0.14):
            ld.line([(lcx + rx * vx, lcy), (lcx + rx * (vx + 0.22), lcy - ry * 0.45)], fill=clamp_rgb(168, 192, 174, 26), width=2)
            ld.line([(lcx + rx * vx, lcy), (lcx + rx * (vx + 0.22), lcy + ry * 0.45)], fill=clamp_rgb(168, 192, 174, 26), width=2)

        leaf_rot = leaf.rotate(-deg, resample=Image.Resampling.BICUBIC, expand=True)
        sm = leaf_rot.split()[3].filter(ImageFilter.GaussianBlur(radius=6))
        sh_arr = np.zeros((leaf_rot.height, leaf_rot.width, 4), dtype=np.uint8)
        sh_arr[:, :, :3] = [32, 46, 36]
        sh_arr[:, :, 3] = np.clip(np.asarray(sm, dtype=np.float32) * 0.22, 0, 255).astype(np.uint8)
        px = int(lx - leaf_rot.width / 2)
        py = int(ly - leaf_rot.height / 2)
        canvas.alpha_composite(Image.fromarray(sh_arr, mode="RGBA"), dest=(max(0, px), max(0, py + 5)))
        canvas.alpha_composite(leaf_rot, dest=(px, py))

    canvas = add_micro_grain(canvas, strength=3.2, seed=505)
    out, _ = trim_and_fit(canvas, 384, 512, pad_frac=0.04, anchor="bottom")
    return out


def generate_babysbreath() -> Image.Image:
    """Render a fuller, airy delicate white gypsophila (baby's breath) spray."""
    W, H = 768, 1024
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    rng = np.random.default_rng(606)
    stem_col = clamp_rgb(104, 126, 92, 255)
    twig_col = clamp_rgb(122, 144, 108, 240)

    branches = [
        ((384, 982), (380, 560), (376, 165), 11),
        ((380, 740), (250, 560), (132, 396), 7),
        ((380, 720), (512, 548), (632, 382), 7),
        ((280, 598), (224, 434), (176, 232), 5),
        ((482, 586), (540, 418), (590, 224), 5),
        ((378, 550), (288, 356), (254, 138), 5),
        ((378, 540), (470, 350), (506, 134), 5),
        ((376, 390), (334, 226), (374, 82), 4),
        ((198, 480), (104, 502), (82, 474), 3),
        ((566, 470), (664, 496), (688, 468), 3),
    ]
    tips = []
    for p0, p1, p2, w in branches:
        pts = quad_bezier(p0, p1, p2, 28)
        d.line(pts, fill=stem_col if w >= 7 else twig_col, width=w, joint="curve")
        for f in (0.38, 0.56, 0.72, 0.86, 1.0):
            tips.append(pts[min(len(pts) - 1, int(f * (len(pts) - 1)))])

    floret_pts = []
    for tx, ty in tips:
        for _ in range(int(rng.integers(2, 4))):
            jx = tx + float(rng.uniform(-48, 48))
            jy = ty + float(rng.uniform(-46, 46))
            if 44 < jx < W - 44 and 44 < jy < 740:
                d.line([(tx, ty), (jx, jy)], fill=clamp_rgb(128, 148, 114, 195), width=2)
                floret_pts.append((jx, jy, float(rng.uniform(19, 31))))

    for fx, fy, fr in floret_pts:
        sh = Image.new("RGBA", (int(fr * 3), int(fr * 3)), (0, 0, 0, 0))
        sc = fr * 1.5
        ImageDraw.Draw(sh).ellipse([sc - fr * 0.9, sc - fr * 0.9, sc + fr * 0.9, sc + fr * 0.9], fill=(156, 162, 146, 86))
        sh = sh.filter(ImageFilter.GaussianBlur(radius=3.8))
        canvas.alpha_composite(sh, dest=(int(fx - sc), int(fy - sc + 3)))

        rot0 = float(rng.uniform(0, math.tau))
        p_count = int(rng.choice([5, 6]))
        for p in range(p_count):
            pa = rot0 + (p / p_count) * math.tau
            px = fx + math.cos(pa) * fr * 0.46
            py = fy + math.sin(pa) * fr * 0.46
            pr = fr * 0.46
            d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=clamp_rgb(246, 244, 238, 250))
            d.ellipse([px - pr * 0.65, py - pr * 0.65, px + pr * 0.42, py + pr * 0.42], fill=clamp_rgb(255, 255, 253, 255))
        d.ellipse([fx - fr * 0.24, fy - fr * 0.24, fx + fr * 0.24, fy + fr * 0.24], fill=clamp_rgb(228, 212, 158, 245))

    canvas = add_micro_grain(canvas, strength=2.4, seed=611)
    out, _ = trim_and_fit(canvas, 384, 512, pad_frac=0.04, anchor="bottom")
    return out


# ---------------------------------------------------------------------------
# Contact Sheet Builder (Checkerboard | Cream Studio | Dark Toga)
# ---------------------------------------------------------------------------
def build_contact_sheet(sprites: list[tuple[str, Image.Image]], out_path: Path) -> None:
    cols = 5
    rows = math.ceil(len(sprites) / cols)
    cell_w, cell_h = 264, 244
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (245, 240, 234))
    draw = ImageDraw.Draw(sheet)

    for idx, (label, img) in enumerate(sprites):
        r, c = idx // cols, idx % cols
        x0, y0 = c * cell_w, r * cell_h
        strip_w = cell_w // 3

        sq = 14
        for py in range(y0 + 26, y0 + cell_h, sq):
            for px in range(x0, x0 + strip_w, sq):
                col = (232, 232, 232) if (((px - x0) // sq + (py - y0) // sq) % 2 == 0) else (198, 198, 198)
                draw.rectangle([px, py, min(px + sq, x0 + strip_w), min(py + sq, y0 + cell_h)], fill=col)
        draw.rectangle([x0 + strip_w, y0 + 26, x0 + strip_w * 2, y0 + cell_h], fill=(255, 250, 244))
        draw.rectangle([x0 + strip_w * 2, y0 + 26, x0 + cell_w, y0 + cell_h], fill=(29, 26, 32))

        thumb = img.copy()
        thumb.thumbnail((cell_w - 22, cell_h - 40), Image.Resampling.LANCZOS)
        tx = x0 + (cell_w - thumb.width) // 2
        ty = y0 + 28 + (cell_h - 32 - thumb.height) // 2
        sheet.paste(thumb, (tx, ty), thumb)

        draw.rectangle([x0, y0, x0 + cell_w, y0 + 25], fill=(83, 23, 44))
        draw.text((x0 + 8, y0 + 6), label, fill=(255, 248, 238))
        draw.rectangle([x0, y0, x0 + cell_w - 1, y0 + cell_h - 1], outline=(160, 128, 118))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, format="PNG")


def save_webp(img: Image.Image, path: Path, quality: int = 84) -> int:
    img.save(path, format="WEBP", quality=quality, method=6)
    return path.stat().st_size


def main() -> int:
    out_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("assets/studio")
    contact_path = (
        Path(sys.argv[2])
        if len(sys.argv) > 2
        else ARTIFACT_DIR / "scratch" / "sprite-contact-sheet.png"
    )
    out_dir.mkdir(parents=True, exist_ok=True)

    metadata: dict = {"sprites": {}, "wrap": None, "ribbon": None}
    sheet_items: list[tuple[str, Image.Image]] = []
    total_bytes = 0

    # 1. Wrap cone split (verified Nano Banana studio photo)
    wrap_matted = matte_white_background(
        Image.open(PHOTO_SOURCES["wrap_base"]),
        hard_white_min=234, hard_chroma_max=20, soft_dist_lo=16.0, soft_dist_hi=62.0,
    )
    wrap_back, wrap_front, wrap_geom = split_wrap_cone(wrap_matted)
    total_bytes += save_webp(wrap_back, out_dir / "wrap_back.webp", quality=84)
    total_bytes += save_webp(wrap_front, out_dir / "wrap_front.webp", quality=84)
    metadata["wrap"] = wrap_geom
    sheet_items.extend([("wrap_back [NB]", wrap_back), ("wrap_front [NB]", wrap_front)])

    # 2. Ribbon satin bow (supersampled 2x studio silk shader)
    ribbon = generate_ribbon_satin()
    total_bytes += save_webp(ribbon, out_dir / "ribbon_satin.webp", quality=86)
    metadata["ribbon"] = {"width": 480, "height": 480, "knotY": 118}
    sheet_items.append(("ribbon_satin [SS]", ribbon))

    # 3. Real & AI studio flower photos
    white_flowers = ["flower_carnation", "flower_tulip"]
    for name in white_flowers:
        matted = matte_white_background(
            Image.open(PHOTO_SOURCES[name]),
            hard_white_min=232, hard_chroma_max=24, soft_dist_lo=16.0, soft_dist_hi=64.0,
        )
        out_img, fit_meta = trim_and_fit(matted, 384, 384, pad_frac=0.055, anchor="center")
        geo = detect_stem_and_head(out_img, "flower")
        sz = save_webp(out_img, out_dir / f"{name}.webp", quality=84)
        total_bytes += sz
        metadata["sprites"][name] = {**fit_meta, **geo, "bytes": sz, "source": "nano-banana"}
        sheet_items.append((f"{name} [NB]", out_img))

    wm_flowers = [
        ("flower_rose", True, 1, "wikimedia-cc-by-sa-3.0"),
        ("flower_sunflower", False, 0, "wikimedia-public-domain"),
        ("flower_aster", True, 1, "wikimedia-cc-by-sa-3.0"),
    ]
    for name, trim_fringe, erode_px, src_tag in wm_flowers:
        cleaned = clean_rgba_edge_fringe(Image.open(PHOTO_SOURCES[name]), trim_white_fringe=trim_fringe, erode_px=erode_px)
        out_img, fit_meta = trim_and_fit(cleaned, 384, 384, pad_frac=0.055, anchor="center")
        geo = detect_stem_and_head(out_img, "flower")
        sz = save_webp(out_img, out_dir / f"{name}.webp", quality=84)
        total_bytes += sz
        metadata["sprites"][name] = {**fit_meta, **geo, "bytes": sz, "source": src_tag}
        sheet_items.append((f"{name} [WM]", out_img))

    # 4. Supersampled botanical studio flowers (filling quota-blocked slots cleanly)
    for name, gen_fn in [
        ("flower_ranunculus", generate_ranunculus),
        ("flower_hydrangea", generate_hydrangea),
        ("flower_gerbera", generate_gerbera),
    ]:
        out_img = gen_fn()
        geo = detect_stem_and_head(out_img, "flower")
        sz = save_webp(out_img, out_dir / f"{name}.webp", quality=84)
        total_bytes += sz
        metadata["sprites"][name] = {
            "width": 384, "height": 384, **geo, "bytes": sz, "source": "procedural-ss2x"
        }
        sheet_items.append((f"{name} [SS]", out_img))

    # 5. Fern frond (Rawpixel CC0 photo rotated upright & matted from black)
    fern_raw = Image.open(PHOTO_SOURCES["leaf_fern"]).convert("RGBA")
    fern_rot = fern_raw.rotate(48, resample=Image.Resampling.BICUBIC, expand=True)
    fern_matted = matte_dark_background(fern_rot, bg_max_hard=28, dist_lo=10.0, dist_hi=52.0)
    fern_out, fern_fit = trim_and_fit(fern_matted, 384, 512, pad_frac=0.04, anchor="bottom")
    fern_geo = detect_stem_and_head(fern_out, "leaf")
    fern_sz = save_webp(fern_out, out_dir / "leaf_fern.webp", quality=82)
    total_bytes += fern_sz
    metadata["sprites"]["leaf_fern"] = {**fern_fit, **fern_geo, "bytes": fern_sz, "source": "rawpixel-cc0"}
    sheet_items.append(("leaf_fern [CC0]", fern_out))

    # 6. Eucalyptus & Baby's Breath (supersampled 2x botanical sprigs)
    for name, gen_fn in [
        ("leaf_eucalyptus", generate_eucalyptus),
        ("leaf_babysbreath", generate_babysbreath),
    ]:
        out_img = gen_fn()
        geo = detect_stem_and_head(out_img, "leaf")
        sz = save_webp(out_img, out_dir / f"{name}.webp", quality=84)
        total_bytes += sz
        metadata["sprites"][name] = {
            "width": 384, "height": 512, **geo, "bytes": sz, "source": "procedural-ss2x"
        }
        sheet_items.append((f"{name} [SS]", out_img))

    metadata["totalBytes"] = total_bytes
    metadata["count"] = len(sheet_items)
    build_contact_sheet(sheet_items, contact_path)
    print(json.dumps(metadata, indent=2))
    print(f"\nTOTAL_STUDIO_WEBP_BYTES={total_bytes} ({total_bytes / 1024:.1f} KB)", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
