# Release limitations

- Physical controller mappings, sustained frame rate on consumer GPUs, thermal throttling, memory use over a full playthrough, Safari, Firefox and touch-device behaviour still require hardware testing.
- Automated stage jumps do not certify every objective, dialogue cue, restart, save migration or end-to-end mission sequence.
- Vegetation, people, weather and vehicle handling use procedural game approximations. This release retains the existing character rigs, camera system and campaign architecture. It does not include a new character-animation system or a ground-up general-purpose physics engine.
- The boat and ferry benefit from spatial foliage groups. Truck timings varied between runs. See the performance report before selecting a target preset.
- The supplied build uses Vercel's static dist output. A live Vercel deployment requires a connected hosting project. Local verification covers the install, build, and serving of the static game.
