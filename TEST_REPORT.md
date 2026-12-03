# Release verification

A fresh dependency installation with npm ci succeeded. TypeScript and the Vite production build passed. The generated index and locally bundled assets were served over HTTP for browser testing.

| Check | Result |
| --- | --- |
| Chromium campaign startup | All six missions opened, deployed from the garage, and initialized the ferry, crane and boat stages using the debug stage selector. No page or console errors were recorded. |
| Graphics preference | Selecting Medium persisted on navigation from mission 1 to mission 2. |
| Crane re-hoist | Attached the boat, raised it, held lowering and lateral inputs at the carrier and raised the boat again. The measured hull height increased after re-hoisting. |
| Simulation checks | All nine existing TypeScript programs exited successfully, covering atlas routes, crane clearance, flight, rescue staging, reversing, shore handling, trailer motion, vessel passage and water zones. Several are diagnostic programs. |
| Voice assets | All 86 files under public/assets/audio/radio matched the previous release byte for byte. |
| Performance | Two comparative software-rendered runs per scene. See PERFORMANCE_REPORT.md. |

To repeat the crane and render checks, build the game, install Python Playwright and Chromium, then run python tests/release_smoke.py --crane from the project root. CHROME_BIN selects an existing browser executable. GAME_DIST selects a baseline build directory.

The stage checks use scripted jumps. Manual controller tests, dialogue listening, mobile thermal testing and complete objective-by-objective playthroughs are outside these verified results.

## Ferry ghat regression

The Chromium test in tests/ghat_boarding.py passed for missions 1 through 6. A steering controller followed the bend from z=130 onto the ferry. Each truck also crossed the previously blocked line at three lateral offsets. Separate runs verified continued horizontal movement and falling height, water contact, recovery, and driving from the far ferry onto the quay. The carrier crane release smoke check and TypeScript production build passed. These are scripted manoeuvres.
