# Ferry landing review

The west landing is a fictional working ghat. The broad vehicle approach, market quay and working waterfront draw on the [Daulatdia photo and film collection](https://commons.wikimedia.org/wiki/Category:Daulatdia_Ghat) and the [Bangladesh water resources riverbank field report](https://waterresources.mowr.gov.bd/knowledgebase/download/40/#page=55). The route is authored for the game's truck and articulated trailer.

## What caused the impact

The old truck simulation checked a fixed lateral interval of only 1.70 m at z=25. Crossing that line outside the interval triggered an impact even when the visible 4.70 m ramp was ahead. Further onto the deck the code continued forcing the truck back into that same interval. The arrival quay also rejected a complete vehicle footprint when any corner crossed a rectangular boundary. Going off the road set horizontal speed to zero immediately.

## Revised route and support

Follow the gravel bend past the market, straighten on the approach and cross the steel ramp into the parking stripes. The ramp is six metres wide. The ferry towers and gallery remain physical obstacles. Quay shop fronts and moving traffic have collision footprints. The market outfall has a visible pipe and a moving sediment plume on both water settings. A truck departing an unsupported edge carries its horizontal velocity into free fall, hits the water, decelerates and returns to a safe location after 3.2 seconds. This is a recovery sequence with cargo preserved.

## Review against the 35-section master brief

| Sections | Current implementation and remaining limits |
| --- | --- |
| 01–02, 32–35 · Project, audit and release | Incremental changes on the existing six-mission campaign, checkpoint on GitHub, source and prebuilt game in the ZIP. |
| 03–05, 16 · Graphics, vehicles and Bangladesh setting | Existing detailed vehicles and vegetation, two raised market areas, Bengali shopfronts, steps, drainage and curved approach. The map is a fictional composition. Photorealism throughout the map and complete interiors for every vehicle remain open. |
| 06–12 · Physics, collisions and handling | Fixed-step truck, articulated trailer, vessels, crane and flight models remain in use. This update removes forced lane centring, checks fittings and shop fronts, and adds momentum-preserving water entry. Physics uses simplified hulls, recovery and vehicle footprints. |
| 13–15 · Water, wind and weather | Existing waves, wakes, reflections, weather and gusts; a local animated outfall now colours the river near the market. Hydrology and sediment transport remain approximations. |
| 17–18, 24 · People, camera and world | Market pedestrians and ferry passengers use the existing animated characters and the chase, orbit and reverse cameras. Expanded NPC behaviour and a full character-animation overhaul remain open. |
| 19–23 · Input, interface, guide, audio and missions | Existing controls, graphics settings, vehicle-specific guide, radio and missions retained. The scripted driving checks exercise fixed-step input. Physical controller testing and a complete playthrough remain open. |
| 25–31 · Performance, compatibility and verification | The renderer retains distance-based vegetation, water quality settings and adaptive resolution. Headless Chromium and the production build are test targets. Sustained mobile performance, physical controllers, Safari, Firefox and long-session memory measurements require separate device testing. |
