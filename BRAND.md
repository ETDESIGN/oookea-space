# Oookea logo — research, decision and specification

**Status: v1.1, interim.** Adopted by E on 9 December 2026 in place of the placeholder monogram. The mark is the exact geometry of the approved concept sheet ("Talk", sheet 03 of 04); v1.1 exists because the first rollout (v1.0) rebuilt the tail and E rejected the difference. May be refined or replaced later; until then this is the only Oookea logo.

## 1. What existed before (research, 9 December 2026)

- **No formal logo.** Nothing named `oookea` under `~/Documents/DEV` was a logo, favicon or brand file. Oookea Apps carried only per-customer icons (V's portrait, Fred's mascot) and the legacy V-Suite robot tile.
- **Oookea Space** (space.oookea.com) used a placeholder: a white typed letter **O** on an indigo gradient tile. Its `AGENTS.md` still read "Logo integration — 2 concepts generated, pending selection".
- **Palette source:** the Oookea Apps deck-renderer tokens — paper `#F4F0E8`, ink `#23201B`, soft `#5B5448`, mute `#8B8375`, terracotta accent `#B4552D`. The Apps design rule "never hardcode customer colours" applies to the studio mark too: it uses no customer's accent.
- **Domains:** `v.`, `freddi.`, `demo.` and `space.oookea.com` are live; the apex `oookea.com` does not serve.

## 2. Brief

"Design the new Oookea logo, something with O."

## 3. Process

**Round 1 — sixteen thumbnails.** First critique: "shapes, not ideas". Kept three ideas: a triad of touching rings, a portal, a system arc. Dropped as clichés: Olympic/Audi ring chains, target, radio waves, CBS eye, spinner, Ballantine.

**Wordmark.** "oookea" is drawn, not typeset: every round letter is the same ring (x-height 100, stroke 24, outer radius 51.5). The first build had a broken e, filled counters and a k with a needle leg. It was rebuilt: e inner arc swept the right way, counters as explicit holes, k crotch computed independently of the junction. Recipe kept: junction at 0.50 x-height, arm/leg 43°/38°, e terminal 45°, k width 90.

**Round 2 — four concept sheets** (filed in `logo/study/`): 01 Trail (three o's as a trail), 02 Think (an O holding three dots), 03 Talk (the O as a speech bubble), 04 Triad (three equal tangent rings). Each sheet shows the mark, a lockup and app icons at true 84 / 44 / 24 px.

| Concept | Small sizes | Note |
|---|---|---|
| 01 Trail | 24 px weak: small ring merges | — |
| 02 Think | fine at both sizes | the only one with no flagged issue |
| 03 Talk | 24 px weak: tail fades | **chosen** |
| 04 Triad | 24 px dense, no blob | three o's are literally the name's start |

## 4. Decision

E chose **03 Talk — the O as a speech bubble**: "better than the actual one, we will maybe improve or change later, we go for this one for now." It fits the product: Oookea builds AI assistants that answer, so its O speaks. It reads as a chat bubble; secondary readings are a comma or a 9.

**Version history.** v1.0 rolled out the same day but with a rebuilt tail (the sheet's tail outline crosses itself once, which read as a defect to the generator's QA, so it was replaced with a "cleaner" horn). E compared the deployed logo with the approved sheet and rejected the difference: "every shape exactly the same as the one you generated earlier." v1.1 restores the concept-sheet geometry verbatim, and the generator now **pixel-diffs the mark and the lockup against `concept_3.png` (IoU ≥ 0.97) before writing any file** — approved art ships as approved.

## 5. The mark — construction (exact, in 1000-box units)

- **Ring:** outer radius 335, stroke 112, counter 223; centre (589, 452). The ink's bounding box is 848.36 × 765.81 — the tail tip touches its left and bottom edges, the ring its top and right.
- **Tail:** the outer edge leaves the circle tangentially at 72° (just right of the bottom) as a cubic — control 1 at 0.8 R along the tangent, control 2 at 0.5 R back from the tip on a 120° bearing — sweeps under the ring to the **tip at 670 = 2.0 R on a 140° bearing**, and the underside returns as a quadratic (belly bowed 0.14 R off the chord) to the circle at **118°**.
- **Fill:** `fill-rule="evenodd"`. The outline crosses itself once, where the tail lobe meets the shelf under the ring; at full size that shows as a small step in the outline. It is part of the approved look and must not be "cleaned up".
- **Small sizes:** reads down to 24 px; at 16 px the tail fades and it becomes a plain ring, which is acceptable for a favicon only.

## 6. Wordmark and lockups

- **Wordmark:** the recipe above, unchanged from the sheet.
- **Horizontal lockup (the sheet's proportions):** the mark's drawing box is 2 x-heights square, the gap from the box edge is 0.739 x-height, and the box and the wordmark's x-height band share a centre line. The mark's ink is 1.53 x-heights tall.
- **Stacked lockup:** the mark's box centred above the wordmark, the wordmark's x-height top 0.56 x-height below the mark's ink.
- **Clear space:** at least one o (the x-height) on every side.
- **Minimum size:** lockup 120 px wide, mark 24 px.

## 7. Colour

Ink on paper or white; paper on night `#1C1B18`; terracotta `#B4552D` as an accent variant only. Never retype the wordmark in another font, never stretch, rotate or add effects.

## 8. App icon

Mark ink = 54.07% of the tile height (the sheet's `0.60 / opt 0.85`), centred. Dark tile `#1C1B18` with paper mark; light paper tile with ink mark and a hairline `#D9CDBD` border. The Oookea Space product icon keeps the app's indigo gradient tile.

## 9. Where it is used (rolled out 9 December 2026)

**Oookea Space** — every customer-facing surface that showed the old monogram: sidebar and co-brand lockup, login card, review pages, onboarding, case-study covers, brand manager, invoice PDF letterhead, invoice email header, favicon, PWA icons and manifest (indigo tile kept so the installed app stays recognisable), and the login particle visual (resolves into the mark).

**Customer documents made by Hermes** (quotes, invoices, proposals) use the files below; the Quote & Invoice Workbench skill points at them.

Oookea Apps (V, Fred, Demo) show no Oookea branding by design: they are white-label.

## 10. Files

- `~/Deliverables/oookea/logo/` — SVG (mark, wordmark, both lockups; ink, paper, terracotta), PNG ladder 1024 → 16 px, app icons, `favicon.ico`, `oookea-logo-guide.pdf`, the four study sheets.
- `~/Deliverables/oookea/_work/` — generators and QA. `final_logo.py` builds every asset and gates on the pixel-diff; `marks.py` / `wordmark.py` drew the sheets; `resync_space.py` rolls a mark into the Space repo.
- Space repo — `public/brand/*`, `src/components/brand/oookea-mark.tsx` (`<OookeaMark />`, uses `currentColor`), `src/lib/oookea-mark.ts` (path constants), `src/lib/oookea-outline.ts` (login visual).

## 11. Open items

- **16 px.** A dedicated simplified variant only if the mark is ever needed at that size beyond a favicon.
- **Wordmark.** The triple o slows the first read; revisit the spacing if the name is spoken as "oo-kea".
- **Apex site.** `oookea.com` has no logo use yet.
- **Regenerating.** The geometry at the top of `final_logo.py` is the approved one; if it must ever change, get E's approval first, then run `final_logo.py` (it re-checks against the sheet) and `resync_space.py`.
