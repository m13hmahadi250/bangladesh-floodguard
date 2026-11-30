# Release scope and evidence · 30 November 2026

## Reproduction

Baseline: main at fb040be7dae83ecfbcfc80435d98373ce2bcc64a (v25). The browser opened the production home page. The campaign branch of src/main.tsx imports startRelief. QA then used the shipped debug entry to deploy Mission 5 at its normal ship stage and position it at (−245, −460), heading 0, speed 8 m/s, holding W with Low graphics. The screenshot shows ambient water but no readable side wakes at the beam. In the old code all three emitters were shifted roughly 14 m aft and the sides were spaced only 1.18 m apart. The ship half-beam is 4.25 m, the ferry deck half-width about 7 m. The decals also lasted about 1.35 seconds. Their presence in the active scene and frustumCulled=false rule out an unused scene and frustum culling as the underlying problem. No general underwater-renderer failure was established.

The campaign uses FloodWaterSurface.mesh on Low and the Water reflection object on High. V26 emits world-space bow parcels and separate prop wash from actual vessel dimensions on either setting. The geometry shader follows the shared river height at each vertex; decaying alpha, independent world origins and outward velocity preserve a curved trail during turns. Rendering and the hull probes use water.time. The bow impact detector compares the sampled moving bow's vertical velocity with its filtered previous motion. A speed threshold and 0.72 s refractory period prevent continuous buzzing.

## Playback proof

Open ship-Low.mp4 and launch-High.mp4 in this folder. These are captures of the playable campaign renderer, 86 rendered frames each at a controlled 10 Hz simulation cadence. Their encoded frame rate is unrelated to real-device FPS. The ship used the W, D and Space keyboard inputs; the boat was repositioned between three headings in the same reach using the debug fixture. Both clips are silent. The two PNGs compare the initial chase view. Earlier phase screenshots additionally checked both vessel types on the opposite graphics setting. For reproduction use tests/water_capture.py after npm run build, with Playwright, Chromium and ffmpeg installed.

* Ship reached 8.95 m/s in the bend, changed heading by about 0.65 rad and reached 0 m/s after braking. The fading trail continued behind it.
* Launch headings 0.94, 2.511 and −0.631 rad relative to the same main-river swell produced cumulative impact counts of 1, 3 and 5. Actuator feel and audio playback quality were not judged on physical hardware.
* Forced WEBGL_lose_context in v25 had no recovery control. V26 supplied Restore checkpoint and loaded the campaign again.
* A v25 stage-five checkpoint with two passengers restored. Repeating pickup kept exactly two aboard. Real keyboard E at the school delivered [0,1] and ended the level on both settings. The Low run also passed with full rendering. Low/High state regression runs suppressed GPU draw submissions to isolate browser state from software raster speed.
* A malformed passenger ID was rejected. The docking drill completed without changing the saved campaign slot, checked byte for byte. In a touch-emulated viewport, a held touch accelerator moved the truck and touchCancel let it coast to zero. An emulated standard gamepad supplied analog throttle and its disconnection paused play.
* Missions 2–6 were loaded and stage transitions exercised with debug setup. Final controllers were boat, boat, boat, ship and on-foot helicopter staging respectively. This does not constitute six uninterrupted playthroughs.
* TypeScript and production build passed. Numerical regression programs covered six surveyed routes (684/1260/714/1148/1867/1148 cross-sections), shore and fender contacts, empty/loaded crane rates, crane clearance, character geometry, helicopter dynamics at three tick rates, trailer control/kinematics, cargo passage and dock/canal/river wave sampling. These are sampled geometry/logic tests; thin-obstacle tunneling at every angle remains unverified.

## Inventory of the earlier 28 targets

| Previous items | Current status and evidence |
|---|---|
| 1–5 | Zone blends, directional bend current, four-point hull motion, passenger draft and steering retained; numerical comparison available in tests/zone_comparison.ts. |
| 6–8 | Current-carrying debris, reeds and capped wake exist. New vessel foam verified; surveyed shore wash added. Dock speed guidance and retry retained. |
| 9–13 | Briefing, visible cargo, two-lift handoff, two surveyed canal branches and raft retained. Both branch clearances numerically verified; full travel and handoff playthrough pending. |
| 14–18 | Local calls/subtitles upgraded, optional elder retained. Boarding, saved passengers and school unload exercised. Old dock and alternate raised landing retained. |
| 19–24 | Existing landmarks, flood lines, dusk, reflections, village sound and school reception retained. New surveyed shallow tint, rain, sandbags, rescue calls and wildlife visibility integrated. Physical audio and comparative art review pending. |
| 25–28 | CG overlay and comparison retained. Fixed-route browser profiling and captures run. Real-device profiling, physical gamepad and end-to-end play on all missions remain unverified. |

## This request's 50-item delivery ledger

| Items | Status |
|---|---|
| 1–4 stability | Baseline ship wake and context loss reproduced. Six route geometries and existing transition tests pass. Full six-mission manual verification and comprehensive high-speed sweeps pending. |
| 5–10 stability | Pause/input cleanup, existing disconnect handling, corrupt passenger validation, context recovery and duplicate patient guards integrated. Touch cancel, virtual disconnect, v25 restore and school unload tested. Cargo/time restoration across every historical slot and handoff camera continuity remain unverified. |
| 11–17 water art | Terrain-derived shallow color, near-shore wash, moving shallow light, original hull spray and visible wake added. Coarse waves, normal ripples and existing view-dependent highlights retained. Survey covers atlas terrain, not a per-structure depth pass. Different foam by rock type and a separate flash-intensity slider pending. |
| 18–24 environment | Distant haze retained; Mission 6 has a moving rain/visibility band and light attenuation. Grove spacing, foliage LOD, ship fenders/nav lights, shelter protection and wildlife culling upgraded. Separate hand-authored palettes for every area and wholesale vehicle/human re-modelling pending. |
| 25–30 adventure | Docking and ferry drills, paper-chart waypoint and nearest-landing tow (+45 seconds) added. Existing channel markers, flotsam and raft retained. Weather has a text warning. Tow and pin are source-integrated, without full hardware acceptance. |
| 31–38 feedback | Mission 2 retains independent cargo landings and gains a ten-minute food commendation. Transcript, local calls, crowd ducking and combined camera/vibration comfort option added. Cargo confirmation and reception retained. A separate two-new-shelter campaign, individual flash control and new celebration cutscene were not delivered. |
| 39–45 performance | Compared one ship reach on two presets. Batched 26 ship fittings into two draws; shared foliage geometry, distance/preset LOD, compact rain, capped DPR, sustained adaptive resolution and idle-pool gating. Preload local rescue calls from ferry stage. Full mission-area streaming, general building instancing and hardware CPU/GPU bottleneck attribution pending. |
| 46–50 delivery | Browser touch/gamepad emulation, keyboard rescue, prior-save migration check, screenshot/video evidence, storyboard and viva script supplied. Safari, Firefox, physical mobile/controller and complete road-to-school runs on both presets not verified. |

## Fixed route profile

Linux AMD EPYC 9V74, Chromium 158.0.8127.0, ANGLE SwiftShader, 640×360 viewport, no consumer GPU or physical controller. Fresh page per build, v25 then v26, Low then High. Mission 5, fixed x=−245, z=−447 to −468, heading 0 with the same camera. Sampled 16 frames following six warm-up frames with gl.finish. Time to debug-ready campaign entry was 14.74 s in v25 and 9.18 s in v26. This small rendering experiment measures the whole software path; CPU submission and GPU duration were not separately isolated. Earlier trials varied with the host.

| Build | Low mean / FPS | High mean / FPS |
|---|---|---|
| Published v25 | 1103.8 ms / 0.91 | 475.8 ms / 2.10 |
| v26 release build | 502.3 ms / 1.99 | 377.0 ms / 2.65 |

Both presets remained slow on this renderer. Low being slower in this sample is a reason to measure on a real GPU before choosing device defaults. Captures were made during the water and mission integration phases. The last optimization changed shared foliage detail, and its release build was measured separately.
