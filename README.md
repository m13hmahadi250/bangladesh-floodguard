# Bangladesh Floodguard

**বাংলাদেশের বন্যায় উদ্ধার অভিযান** · A 3D browser game for the Computer Graphics Lab at IIUC.

Drive relief supplies to the ghat, park your truck aboard a ferry, and take the helm for the crossing. At the opposite bank, operate the crane to launch your boat and lower a cargo pallet. Follow winding river channels to reach stranded residents and bring them to shelter.

## River expedition update

The campaign includes new vehicle detailing, wind-animated rice fields, updated crane handling, graphics presets and audio controls. See the [changelog](CHANGELOG.md), [test report](TEST_REPORT.md), [performance measurements](PERFORMANCE_REPORT.md), [known issues](KNOWN_ISSUES.md) and [credits](ASSET_CREDITS.md).

## v21 · Monsoon road campaign

ট্রাক নিয়ে গ্রামের গুদাম থেকে সরঞ্জাম তুলে পশ্চিম ঘাটে পৌঁছান। রাস্তার উত্তর–দক্ষিণ বিস্তার এখন প্রায় এক কিলোমিটার। লক্ষ্য স্বাভাবিক গতিতে ৬০–৯০ সেকেন্ড ড্রাইভিং। গুদামে থামা, মাল তোলা ও ফেরিতে পার্ক করার সময় আলাদা।

| Mission | Road challenge |
| --- | --- |
| 1 | Village lane · প্রথম ঢাল ও দুই লেন জুড়ে কাদা |
| 2 | District road · দুই ডিপোতে থামা ও ভেজা বাঁক |
| 3 | Hill road · দ্বিতীয় কাদামাটির অংশ ও মেডিকেল সরঞ্জাম |
| 4 | Haulage road · ভারী মাল নিয়ে ঢাল পার হওয়া |
| 5 | Highway · ডিভাইডার, পণ্য ও স্ট্র্যাপ পরীক্ষা |
| 6 | Storm detour · ভাঙা মূল রাস্তা ও ব্যস্ত বিকল্প পথ |

**Driving tip.** কাদার আগে গতি কমান। ধীর ট্রাফিকের পেছনে ফাঁক রাখুন এবং সামনে জায়গা পেলে পাশ কাটান। মিশনগুলো মেনু থেকেই আলাদাভাবে খেলা যায়।

**Resources and viva.** ফাইলের কাজ ও কোডের সংযোগ জানতে [PROJECT_GUIDE.txt](PROJECT_GUIDE.txt) দেখুন। Browser tab-এর নৌকা আইকনটি `public/favicon.png`।

## Play locally

On Windows, extract the full game and double-click **START-GAME.bat** with Node.js or Python 3 installed. The bundled build is in `dist/`.

For development with Node.js 24:

```sh
npm ci
npm run dev
```

Open the local URL printed in the terminal. Keyboard and gamepad prompts change with the vehicle and mission stage. If your boat runs aground, press **R**, click the **left stick**, or choose **Refloat**.

## Missions

All six missions are selectable. Mission 1 introduces the convoy and village rescue. Mission 5 adds a cargo ship and a marked deep-water passage. Mission 6 includes a helicopter evacuation.

## Deploy to Vercel

Import the repository and use the project root containing `package.json`. The included `vercel.json` selects Vite, runs `npm run build`, and serves `dist/`. Run `npm run lint` to check TypeScript before building.

## Explore the project

| Path | Contents |
| --- | --- |
| `src/relief.ts` | Playable campaign, vehicle handling, crane, and rescue interactions |
| `src/graphics/` | Character models, vehicles, water, and scenery |
| `src/world/` | River layout and navigation |
| `public/assets/` | Bundled game assets |
| `tests/` | Simulation and scene checks |

[বাংলা–English source guide](PROJECT_GUIDE.txt) · [Version notes](docs/VERSION_NOTES.md) · [Asset licenses](licenses/)
