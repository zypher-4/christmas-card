# Hidden photo album — implementation and review

## Preservation

- Feature branch: `christmas-album`.
- Pre-feature checkpoint: `christmas-pre-album`, commit `5aabfbd`.
- Existing `christmas-v1`, `christmas-v2` and `main` branches were preserved.
- No push or deployment was performed for this feature.
- SHA-256 hashes of `front.jpg`, `back.png`, and all ten source PNGs match the values recorded before implementation. The artwork is also unchanged in the Git diff.
- Source PNGs are ignored and remain local. Only the sanitized JPEG copies are committed for serving.

## Verified mapping

All ten originals were visually inspected alongside the front artwork before hotspot implementation. Descriptions below distinguish the otherwise similar group shots.

| Photo | Card position | Source → public copy | Visual match |
|---|---|---|---|
| 1 | Top center | `photos/1.png` → `photos/optimized/1.jpg` | Three-person human tree |
| 2 | Second row left | `photos/2.png` → `photos/optimized/2.jpg` | Six-person tree, dark green and blue sweaters |
| 3 | Second row right | `photos/3.png` → `photos/optimized/3.jpg` | Six-person tree, cream/red sweaters and white hat |
| 4 | Third row left | `photos/4.png` → `photos/optimized/4.jpg` | Two stacks of three, chins in hands |
| 5 | Third row center | `photos/5.png` → `photos/optimized/5.jpg` | Reclining friend and reaching fingertips |
| 6 | Third row right | `photos/6.png` → `photos/optimized/6.jpg` | Two stacks of four, hands framing faces |
| 7 | Bottom far left | `photos/7.png` → `photos/optimized/7.jpg` | First standing group portrait |
| 8 | Bottom center-left | `photos/8.png` → `photos/optimized/8.jpg` | Playful leaning and waving group |
| 9 | Bottom center-right | `photos/9.png` → `photos/optimized/9.jpg` | Group with thumbs up and waving |
| 10 | Bottom far right | `photos/10.png` → `photos/optimized/10.jpg` | Second close standing group portrait |

The SVG overlay uses the original 2160×3840 artwork coordinate system. Its container shares the front artwork’s exact 9:16 box inside the existing 2:3 flip frame, so letterboxing never offsets the hotspots. Rotated outer paper corners include the white borders. A notch excludes the star’s overlap with photo 1. Nested clip paths subtract all paper layers visually above each photograph. The resulting disjoint regions allow a logical 1–10 keyboard order without sacrificing overlap accuracy.

Debug outlines and numbers are available only with `?debug=1`. The normal card has no visible photo controls, labels, or borders.

## Public photo preparation

The six larger PNGs store 5712×4284 pixels; the other four store 4032×3024. All have orientation 6 (portrait when displayed). The original PNGs total **245,447,784 bytes / 234.08 MiB**.

The public copies are 2400×3200 JPEGs, quality 90. Rotation is baked into the pixel data, so removing orientation metadata does not turn them sideways. Original Display P3 ICC profile bytes are retained exactly. EXIF (including GPS), XMP, IPTC, comments and other unnecessary application metadata are removed. No color correction, cropping or photographic redesign was applied.

| Photo | Original PNG | Public JPEG |
|---|---:|---:|
| 1 | 28.24 MiB | 2.80 MiB |
| 2 | 27.92 MiB | 2.72 MiB |
| 3 | 28.52 MiB | 2.82 MiB |
| 4 | 26.00 MiB | 2.53 MiB |
| 5 | 27.71 MiB | 2.69 MiB |
| 6 | 16.36 MiB | 3.19 MiB |
| 7 | 16.33 MiB | 2.78 MiB |
| 8 | 17.31 MiB | 2.87 MiB |
| 9 | 29.66 MiB | 2.99 MiB |
| 10 | 16.02 MiB | 2.71 MiB |
| **Total** | **234.08 MiB** | **28.10 MiB** |

This is approximately **88% smaller**. Exact byte counts are in `photos/sizes.json`. `tools/prepare-photos.py` reproduces the conversion locally on macOS using `sips`; no external conversion service or runtime dependency is involved.

## Pass 1 — mapping and alignment

Actually tested in Chromium:

- Every photo was tapped at 320×568, 375×667, 390×844, 430×932, 768×1024, 1440×1000 and 844×390: 70 individual opens, each checking the selected file number and decoded 2400×3200 image dimensions.
- All ten selections matched the provided row/position mapping.
- Enlarged numbered overlay visually reviewed against the paper corners and visible edges.
- 31 additional hit samples checked white borders, overlap priorities, the star notch, and background gaps at enlarged scale to avoid ambiguous subpixel edge samples.
- Star/background taps did not open the album or flip the card.
- All ten photo buttons appeared in the browser accessibility tree.
- Focus returned to the corresponding photo after closing the viewer.

## Pass 2 — functionality and interactions

Actually tested using Chromium native input dispatch and touch emulation:

- Original envelope opening/reveal with normal motion, replay, both flip directions, and the original non-mirrored reverse artwork.
- Repeated input during opening and flipping; hotspots disabled during those states and on the back.
- Opening all ten photos, repeated opening/closing, previous/next, wrap from 10 to 1, and rapid navigation resolving to the final requested photo.
- Horizontal swipe navigation in both directions; vertical swipes did not navigate.
- Double-tap zoom; two-contact pinch; panning while zoomed; lifting one finger after a pinch did not accidentally navigate.
- Zoom buttons, reset, and automatic zoom/pan reset on navigation.
- Native Space/Enter hotspot activation, arrow-key navigation, Escape closing, Tab/Shift+Tab trapping, natural 1–10 photo focus order, focus restoration and reduced motion. Dedicated flip controls retain keyboard focus through both animations. Real mouse selection and zoomed dragging were also exercised.
- A deliberately blocked photo produced the error state; removing the block and pressing Try again loaded it successfully.
- Background snowfall paused while the dialog was open.
- Closing did not replay the envelope, reset the page or change the card’s front orientation.
- No JavaScript exceptions in the completed pass. The intentionally blocked request was an expected network failure.

The review fixed a keyboard activation issue, guarded the asynchronous dialog close/focus sequence, and refined edge hit testing to use polygon fills rather than invisible stroke extents.

## Pass 3 — visual design, mobile and performance

Actually tested in Chromium:

- 320×568, 375×667, 390×844, 430×932, 768×1024, 1440×1000, 844×390, plus 320×480.
- Card and controls fit without page scrolling. Gallery images fit completely at normal zoom, maintain a 3:4 ratio, and remain inside their viewing stage.
- Gallery controls have at least 44×44 CSS-pixel touch targets. Close remains visible in the tested layouts; CSS includes safe-area padding for real device notches.
- Resizing/orientation changes refit the photo and reset zoom/pan; closing restores aligned hotspots on the card.
- Normal front, numbered debug overlay, mobile viewer, desktop viewer and reverse-side screenshots captured and visually reviewed. The URL parameter itself was exercised.
- No gallery image requests during initial loading. Opening photo 1 fetched only photo 1 and its neighbors 10 and 2. No external requests were observed.
- Cold-cache simulation: 4× CPU slowdown, 100ms latency, 16 Mbps download. DOM ready about 0.31s; the existing untouched card artwork finished loading about 9.0s. The selected album photo appeared in about 1.72s. No cumulative layout shift was measured.
- All resources loaded through `/repository-name/`, including relative photo URLs and retry URLs.
- Browser syntax checks, Git whitespace checks, source hashes, JPEG dimensions, private-metadata absence and exact ICC preservation were inspected separately.

## Limits and assumptions

- Real iPhones, Android devices, Safari, WhatsApp/Instagram/iMessage in-app browsers, and screen-reader software were not available for hands-on verification. Pointer Events, native dialog/inert support, WebKit backface rules and safe-area CSS target modern versions of those browsers; compatibility remains an assumption until tested on those devices.
- Native browser zoom is not globally disabled. Custom pinch/double-tap handling is scoped to the photo stage. The surrounding page retains its original viewport settings.
- High-quality public copies are still 2.5–3.2 MiB each; slow links can take longer. The loading message, adjacent prefetch, normal caching and retry state address this without loading the whole album up front.
- The original front/back artwork remains about 17.1 MiB and is intentionally unchanged.
- Device CPU throttling is a desktop simulation, not proof of frame rate on ordinary physical phones. Real-device visual and gesture review remains recommended before publishing.
- Existing social preview metadata remains relative; some sharing crawlers require an absolute image URL once a final public URL is chosen.
