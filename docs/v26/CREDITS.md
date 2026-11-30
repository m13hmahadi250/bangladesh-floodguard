# References and new assets

The scenes, wake shader, rain, signs and sound cues are original game work. Sea of Thieves was an art-direction reference for bright silhouettes, readable water and distinct foam. No files from that game were used.

| Reference | How it was used | Distribution |
|---|---|---|
| [Shadman Samee, BIWTC Ro-Ro ferry Enayet Puri](https://commons.wikimedia.org/wiki/File:BIWTC_RO-RO_ferry_Enayet_Puri_(26915410962).jpg) | Compare the retained vehicle deck, elevated bridge and open lane | Reference page only |
| [BDRCS, June 2024 flash flood situation report](https://bdrcs.org/wp-content/uploads/2024/06/Final-_Sitrep_1__Flash-Flood-2024-2024__23.6.24.pdf) | River relief supplies and loaded working-boat reference | No photo redistributed |
| [Feni volunteers carrying a boat on a truck](https://www.gettyimages.co.uk/detail/news-photo/volunteers-carry-a-boat-on-a-truck-to-help-flood-affected-people-in-news-photo/2167225416) | Scale and purpose of the existing truck/boat combination | Reference only |
| [ambientCG Painted Metal 015](https://ambientcg.com/view?id=PaintedMetal015) and [Ground 015](https://ambientcg.com/view?id=Ground015) | CC0 material candidates reviewed. Existing local PBR assets reused to avoid additional texture downloads | Neither candidate bundled |
| [Char Kukri Mukri, Bhola](https://commons.wikimedia.org/wiki/File:Beauty_of_Char_Kukri_Mukri,_Bhola.jpg) and [Banaripara river, Barishal](https://commons.wikimedia.org/wiki/File:মহিষকাটা_খালি_নদী_02.JPG) | Returning landscape references for sediment edges and inhabited banks | Existing v25 references |

**Voice assets.** The three new local Opus files in public/assets/audio are original scripted synthetic voices rendered offline with the Bengali voice of eSpeak NG, using @echogarden/espeak-ng-emscripten 0.3.5. Porch: “মাঝি ভাই! এই দিকে! বারান্দায় আমরা দুইজন।” Elder: “ধীরে আসুন। আমি ঘাটে আছি।” Volunteer: “দড়ি ধরেছি। সবাই একে একে উঠুন।” The synthesizer is GPL-3.0 and is not shipped. Only utterance audio is bundled. No third-party actor recordings or voice clones. [Synthesis tool](https://github.com/echogarden/espeak-ng-emscripten)

The existing local texture and sound inventory remains in public/assets/asset-manifest.json and licenses/.
