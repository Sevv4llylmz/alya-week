# Alya's Day

Fifth game for Alya: one school day on a map with seven places.

| # | Place | What she does |
|---|---|---|
| 1 | Lunchtime Café | food words, memory curtains, I've got / I haven't got, lunch trays, a gentle have / has start |
| 2 | Alya's Kitchen | Have we got any…? Yes, we have. / No, we haven't. The pizza story, what do you say? |
| 3 | School Day | teacher classroom language, lessons and days, the timetable, friends ask (Are you OK / ill / better?) |
| 4 | Question Street | every question word is a door with its own colour and picture |
| 5 | Twin Words | a / an / and, Tuesday / Thursday, I / me / my / mine, one word two meanings |
| 6 | Dear Diary | the diary page fills in with every right answer |
| 7 | Gym Show (finale) | coach commands, balance beam, trampoline, ribbon, rings, judges |

Every place has flip cards (English / Turkish) and writing games (balloons, sentence train, write the word).

```bash
npm install
npm run dev        # http://localhost:5220
npm run voices     # after changing src/content.ts (needs internet + pip install edge-tts)
npm run build
python tools/prepare_assets.py   # cut the pictures in ../alya_gunu_gorselleri
```
