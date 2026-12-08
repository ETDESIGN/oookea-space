# Oookea logo — research, decision and specification

**Status: v1, interim.** Adopted by E on 9 December 2026 in place of the placeholder monogram. It may be refined or replaced later; until then this is the only Oookea logo.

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

E chose **03 Talk — the O as a speech bubble**: "better than the actual one, we will maybe improve or change later, we go for this one for now."

It fits the product: Oookea builds AI assistants that answer, so its O speaks. It reads as a chat bubble first; secondary readings are a comma or a 9.

## 5. The mark — construction

- **Ring:** outer radius 100, stroke 33.3 (one third of the radius). Box 246.3 × 236.4.
- **Tail:** one solid horn on the outer circle. It leaves the circle at 80° (just right of the bottom) and returns at 120° (lower left). The point sits at 2.0 R on a 137° bearing. Both edges are quadratic curves.
- **Corners:** a narrow notch of roughly 15–20° where the tail leaves the ring, a wide notch of roughly 55–65° on the left, a tip of roughly 30°.
- **Taper:** thickness falls steadily from the ring to the point (0.46 → 0.03 R). The generator asserts no self-intersection and no edge dipping inside the circle.
- **Fix made before release:** the tail on the chosen sheet had a zero-width neck — two edges crossing — that only showed at full size. It was rebuilt as the horn above, and a parameter scan picked the final geometry.
- **Small sizes:** reads down to 24 px. At 16 px the tail fades and it becomes a plain ring, which is acceptable for a favicon only.

## 6. Wordmark and lockups

- **Horizontal lockup:** mark height 1.7 x-height, centred on the x-height band, gap 0.74 x-height.
- **Stacked lockup:** mark above the wordmark, the x-height line 0.56 x-height below the mark's box.
- **Clear space:** at least one o (the x-height) on every side.
- **Minimum size:** lockup 120 px wide, mark 24 px.

## 7. Colour

Ink on paper or white; paper on night `#1C1B18`; terracotta `#B4552D` as an accent variant only. Never retype the wordmark in another font, never stretch, rotate or add effects.

## 8. Where it is used (rolled out 9 December 2026)

**Oookea Space** — every customer-facing surface that showed the old monogram:

- sidebar and co-brand lockup, login card, review pages, onboarding, case-study covers, brand manager
- invoice PDF letterhead and the invoice email header
- favicon, PWA icons and manifest. The app keeps its indigo tile so the installed app stays recognisable; the brand app icon (night tile) is in the deliverables.
- the login particle visual now resolves into the mark instead of a plain ring.

**Customer documents made by Hermes** (quotes, invoices, proposals) use the files below; the Quote & Invoice Workbench skill points at them.

Oookea Apps (V, Fred, Demo) show no Oookea branding by design: they are white-label.

## 9. Files

- `~/Deliverables/oookea/logo/` — SVG (mark, wordmark, both lockups; ink, paper, terracotta), PNG ladder 1024 → 16 px, app icons, `favicon.ico`, `oookea-logo-guide.pdf`, the four study sheets.
- `~/Deliverables/oookea/_work/` — generators and QA. `final_logo.py` builds every asset; `tail_scan.py` scans the tail geometry; `wordmark.py` draws the letters; `apply_space.py` + `finish_space.py` roll a mark into the Space repo.
- Space repo — `public/brand/*`, `src/components/brand/oookea-mark.tsx` (`<OookeaMark />`, uses `currentColor`), `src/lib/oookea-mark.ts` (path constants), `src/lib/oookea-outline.ts` (login visual).

## 10. Open items

- **Tail tip.** Critics suggest a slightly blunter tip and a tail 10–15% shorter. Re-check against 24 px before changing anything.
- **16 px.** A dedicated simplified variant only if the mark is ever needed at that size beyond a favicon.
- **Wordmark.** The triple o slows the first read; revisit the spacing if the name is spoken as "oo-kea".
- **Apex site.** `oookea.com` has no logo use yet.
- **Regenerating.** Change the parameters at the top of `final_logo.py`, run it, then `apply_space.py`.
