# Christmas card — V2 experiment

A candlelit winter setting for the original Christmas card: locally drawn pine branches, soft gold lights, paper texture, layered snow, and an envelope with a wax seal. The seal releases, the flap opens, the card lifts out, and a brief dusting of gold marks the reveal. The invitation disappears so the artwork takes center stage.

Tap the card to turn it over. Use **Open it again** to return to the envelope. The envelope, card and replay control also work with Tab, Enter and Space.

## Preview

No installation, dependencies or build step is needed. From this folder:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. Stop the server with Ctrl+C. Opening `index.html` directly also works.

## Compare versions safely

V1 was saved before any experimental changes at commit `2f0c14e`. Both `main` and `christmas-v1` preserve that snapshot. V2 lives on `christmas-v2`.

```sh
# Original version
git switch christmas-v1

# Experimental version
git switch christmas-v2
```

Refresh the preview after switching. Commit or stash any future edits before switching branches. No branch has been pushed or deployed.

## Design and implementation

- Burgundy is the focal color, with forest green at the edges, cream paper, and restrained gold lighting. The surrounding effects leave the center quiet.
- The envelope opening is one coordinated CSS sequence. Input is guarded while artwork loads and while the envelope opens. Replay clears the flip state and restores the opening controls.
- Vanilla HTML, CSS and JavaScript keep this small experience portable. All decorations are local inline SVG or CSS; no fonts, libraries, external services or remote assets are requested.
- Both original image files are preloaded and decoded before the reveal. They are unchanged. A shared 2:3 card frame uses `object-fit: contain`; the 9:16 front has narrow burgundy margins, and neither image is cropped or stretched.
- Backface visibility and a separately rotated back face keep the reverse artwork readable during the 3D flip.
- Reduced motion removes the reveal, snow, sparkle and flip animations. The same controls still work. Switching the preference during an opening finishes it immediately.
- Snow uses 32 small transform/opacity animations; lights use opacity only. Decorative layers ignore pointer input. Ambient animations pause while the document is hidden. There is no continuous JavaScript animation loop.
- All file references are relative. The same static files work at a GitHub Pages repository subdirectory. Hosting remains free and requires no build configuration. Nothing has been published.

## Review notes

Three review passes were completed in Chromium with touch emulation:

1. **Functionality:** opening, both flip directions, readable back, native keyboard controls, repeated replay, rapid opening and flip input, image decoding, and changing reduced motion during the reveal.
2. **Visual design:** mobile and desktop screenshots reviewed for composition, image fit, lighting, type, spacing and reveal timing. Pine placement was adjusted for phones, and replay has a 44px minimum touch height.
3. **Mobile and performance:** 320×568, 375×667, 390×844, 430×932, 320×480, 844×390, 768×1024 and 1440×900. No unintended page scrolling; both faces share exactly the same dimensions. Relative paths were tested under `/repository-name/`. No external requests or JavaScript exceptions were observed. A cold-cache test with 4× CPU slowdown, 80ms latency and 32 Mbps download had DOM ready in about 0.24s and loaded the original artwork in about 4.8s, with no measured layout shift. Tapping before image loading finishes is also handled.

### Remaining limits

- Real iOS Safari, Android devices, and WhatsApp/Instagram/iMessage embedded browsers were not available for hands-on testing. The implementation uses standard browser features and WebKit backface rules, but a real-phone review is still worthwhile before publication.
- The untouched artwork totals about 17.1 MiB. Slow connections take longer to preload it; the envelope appears first and gives loading feedback if opened early.
- Preview metadata uses relative image paths. Some social sharing crawlers need an absolute image URL, which can be filled in after a final public URL is chosen.
