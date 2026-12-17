# Christmas card — hidden photo album

The existing V2 design is preserved: burgundy and forest tones, warm lights, pine branches, snowfall, cream envelope, wax seal, and the coordinated card reveal. The front now contains ten invisible, keyboard-accessible photo hotspots.

Tap a Polaroid to open its full photograph. Use **Flip card** to turn the card over; **Open it again** replays the envelope experience. Closing a photograph returns to the same front of the card.

## Preview and compare

No installation, dependencies or build step is needed:

```sh
cd /Users/wasilmac/Desktop/christmas-card
python3 -m http.server 8000
```

Open http://localhost:8000. Stop the server with Ctrl+C.

To inspect the numbered polygon boundaries, open http://localhost:8000/?debug=1 and open the envelope. Debug mode is off by default. It also works at a repository URL such as `/christmas-card/?debug=1`.

All work is local and committed. Nothing from this feature has been pushed or deployed.

| Branch | Version |
|---|---|
| `main`, `christmas-v1` | Original V1 (`2f0c14e`) |
| `christmas-v2` | Approved V2 (`85f0d33`), unchanged |
| `christmas-pre-album` | Explicit pre-album checkpoint (`5aabfbd`) |
| `christmas-album` | New photo album feature |

Revert to the previous working website:

```sh
git switch christmas-pre-album
```

Return to the album:

```sh
git switch christmas-album
```

Refresh the browser after switching. Commit or stash any future edits before switching branches.

## Album controls

- Photographs: tap/click a Polaroid, or Tab to it and press Enter/Space.
- Navigation: previous/next buttons, left/right arrow keys, or horizontal swipes at normal zoom. Navigation wraps from 10 to 1.
- Zoom: pinch, double tap/double click, or the +/− controls. The percentage button resets to fit. Keyboard +, − and 0 also work.
- Pan: drag the photograph when zoomed. A pinch or zoomed drag never navigates to a different photo.
- Close: upper-right close control or Escape. Focus returns to the currently viewed photo’s hotspot.
- Flip: dedicated **Flip card** control, available on both sides. Photo hotspots are disabled during the envelope reveal, flipping, on the back, and while the viewer is open.

## Assets and privacy

`front.jpg`, `back.png`, and all ten original PNGs are unchanged. The unprocessed `photos/*.png` files are local-only and excluded by `.gitignore`; they must not be dragged into a GitHub web upload. Publish the committed files using Git when ready.

Only `photos/optimized/1.jpg` through `10.jpg` are used by the site. They are 2400×3200 JPEGs at quality 90, with orientation baked into pixels. EXIF (including GPS), XMP, IPTC and comments are removed. Their Display P3 ICC profiles exactly match those in the originals. Together they are 28.10 MiB versus 234.08 MiB for the PNGs, a reduction of about 88%.

The optional macOS command `python3 tools/prepare-photos.py` recreates the public copies locally using the system’s `sips` tool. It never overwrites the PNGs and is not a site build step. `photos/sizes.json` records exact source and published file sizes.

The front and back artwork remain the initial loading priority. Album photographs are fetched only when selected, then the two adjacent photos are prefetched at low priority. Previously fetched photos use normal browser caching. Background effects pause during viewing.

All asset URLs are relative and were tested under `/repository-name/`. No external libraries, fonts, services, analytics, trackers, or Fullscreen API are used. The static site remains compatible with GitHub Pages without a build process.

See [ALBUM_REVIEW.md](./ALBUM_REVIEW.md) for the verified mapping, per-file sizes, three review passes, and remaining device-testing limits.
