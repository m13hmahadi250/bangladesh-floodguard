# Render timing

The baseline is the packaged River build from commit 86d1e73. Both builds ran the same tests/release_smoke.py probe in Chrome Headless Shell 145 using SwiftShader at 640 × 360. Each measurement is the median elapsed time of six scripted frame callbacks after two discarded callbacks. The probe advances simulated time by 34 ms, calls WebGL finish, and includes automation round-trip overhead. These are milliseconds per probe. Smaller values indicate shorter waits.

| Scene | River run 1 | Update run 1 | River run 2 | Update run 2 |
| --- | ---: | ---: | ---: | ---: |
| Truck | 105.33 | 155.44 | 163.60 | 125.82 |
| Ferry | 34.80 | 26.49 | 120.91 | 55.48 |
| Boat | 223.08 | 68.33 | 227.31 | 150.83 |

The ferry and boat probes finished sooner in both comparisons. Truck results varied in direction. Host load changed during the tests, including overlapping browser processes, so these samples cannot establish a frame-rate target or an isolated improvement percentage.

The renderer now groups riverbank instances spatially, selects canopy geometry by camera distance, limits individual rice detail to nearby fields and periodically reuses mirror images during gentle camera motion. Users can configure reflections, shadows, pixel ratio and adaptive resolution separately.
