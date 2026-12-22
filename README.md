# PokéTrainer

A personal study app for learning every Pokémon. It's a plain website: no build step, no server, nothing to pay for.

## Updating the app

1. Unzip the update.
2. On GitHub, open the repository, click **Add file > Upload files**, drag in the files, and commit. Files with the same name are replaced.
3. Wait two minutes, then fully close and reopen the app.

Your progress isn't stored in these files, so uploading new ones doesn't touch it. It lives in your browser and, once login is on, in your account.

**Never delete or rename the repository, and don't remove the home screen icon to "refresh" the app.** The web address and the icon are tied to your saved progress.

**Changing the home screen icon.** The app icon matches your theme, but a phone copies the icon only when you add it. To switch it, open **Trainer > Theme > Put this icon on my home screen** and follow the steps in order. On an iPhone, each home screen icon keeps its own progress until login is on, so save a backup first and load it in the new one before removing the old icon.

Updates never include `firebase-config.txt`, because that file holds your login settings.

## Part 1: Put it online (about 5 minutes)

1. Unzip the download on your computer.
2. On GitHub, create a new **public** repository, for example `poke-trainer`. (Free GitHub Pages needs a public repository.)
3. Choose **uploading an existing file**, drag in every file from the unzipped folder, and commit. Drag the files themselves, not the folder.
4. Go to **Settings > Pages**. Under **Branch**, choose `main` and `/ (root)`, then **Save**.
5. After a minute or two it's live at `https://YOUR-USERNAME.github.io/poke-trainer/`.
6. On your phone, open that address and use **Share > Add to Home Screen** (iPhone) or **menu > Add to Home screen** (Android). It opens full screen like an app.

You can start playing now. Progress saves on that device until you finish Part 2, and then it moves into your account.

## Part 2: Turn on login (about 10 minutes, once)

Login and cloud saving use Firebase, Google's free hosting for small apps. Stay on the free **Spark** plan. It never asks for a card, so it can't bill you.

**Create the project**

1. Go to https://console.firebase.google.com and create a new project. Any name works. You can turn off Google Analytics.

**Turn on login**

2. In the left menu open **Security > Authentication** and click **Get started**.
3. On the **Sign-in method** tab, enable **Email/Password** and save. Enable **Google** too if you'd like that button.
4. On the **Settings** tab, find **Authorized domains** and add `YOUR-USERNAME.github.io`.

**Create the database**

5. In the left menu open **Databases & Storage > Firestore** and click **Create database**. Pick any US location and **Production mode**. If it asks for an edition, choose **Standard**.
6. Open the **Rules** tab, replace everything there with this, and click **Publish**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /trainers/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

That means each login can only ever see its own progress.

**Connect the app**

7. Go to the project overview page and click the **Web** icon (`</>`). Give it any nickname and click **Register app**. Skip the hosting option.
8. Firebase shows a block of code containing `const firebaseConfig = { ... }`. Copy the whole block.
9. In your GitHub repository open `firebase-config.txt`, click the pencil, delete everything, paste the block, and commit. You don't need to tidy it up; the app picks out what it needs.
10. Wait a minute, reopen the app, and go to **Trainer > Settings and account > Create account**.

These settings aren't passwords. They only say which project to talk to, and the rules in step 6 protect your data, so it's fine for them to be in a public repository.

**Optional:** once your account exists, open **Authentication > Settings > User actions** and turn off account creation, so nobody else can sign up.

## How learning works

A Pokémon is **Mastered** only when every one of its bars is full:

| Bar | What fills it |
|---|---|
| Name | 6 steps. Multiple choice only gets to step 3; after that you type the name from memory, days and then weeks apart. |
| Type | 8 steps. One step a day at most, with waits of 1, 1, 2, 3, 5, 7 and 14 days. That's 8 right answers on 8 different days, over a month or so. |
| Matchups | 8 steps for each of its types: what that type is strong against, and what it's weak to. Shared by every Pokémon of that type. |
| Generation | 5 steps. Locked until you reach Gen 3 (see below). |

Along the way, *Learning* and *Familiar* come from the name. *Known well* needs the name and at least half of the type bar.

A miss on a type, matchup or generation costs one step. Getting it right again in the same session doesn't earn a step, because you just saw the answer. It comes back the next day.

**Matchups** start with Fire, Water and Grass. Training teaches at most one new one a day, and more types join as those stick. Every matchup has a one-line memory hook, like "Roots crack rocks apart," on its study card, in the type chart, and when you miss it.

**Generation** quizzes unlock once you've met every Gen 1 and Gen 2 Pokémon and your first Gen 3 one. Anything you mastered before that keeps its crown.

### Practicing only your own Pokémon

- **Home > Practice my Pokémon** quizzes only the ones you've met and haven't mastered. It never adds new ones, and you can repeat it as often as you like.
- **Pause new Pokémon** on the home screen keeps regular training to what you already have, until you turn it back on.
- Each quiz under Practice has *Ones I'm working on*, and the matchup quizzes have *Types of my Pokémon*.

New Pokémon also wait on their own when more than 30 names or 40 types are due for review.

**Already know some?** Run *Name it* with *Not met yet* selected. Anything you name on sight skips ahead to Familiar.

## Levels, XP and rewards

**XP** comes from everything: right answers (5 to 30 XP, plus up to 10 for a streak of right answers), 2 XP just for trying, 5 XP for each new Pokémon or type you meet, and a bonus for finishing a quiz of 5 or more questions. This is the same in training and in every practice quiz.

**Levels never end.** Each one costs a little more until level 50. After that, every level is 3,000 XP.

| Reward | How you get it |
|---|---|
| Clothes, hats, rugs, toys, sparkles, backdrops | Leveling up |
| Onesies, crests, region jackets and capes, special sparkles and backdrops | Achievements. Each one shows its reward. |
| Items (berries, Poké Balls, stones, Mega Stones and more) | One every level, one for each achievement, and a daily gift |
| Daily gift | Reach your daily XP goal. Every 7th day in a row gives 3. |
| Stickers, plushes, shiny plushes | Get a Pokémon to Familiar, Known well, then Mastered |
| Medals | Every 25 levels |

Anything you've just unlocked is under **New** in the closet and the buddy editor. Rewards you've earned are kept even if a Pokémon later drops a step.

## Themes

Pick one on your Trainer page: Jigglypuff, Charizard, Mewtwo, Vaporeon, Umbreon, Pikachu, or Classic. Each changes the colors, pattern, battle scene, window shapes and sound.

## New generations

The app checks the public Pokémon database (PokéAPI) once a day when you open it. New Pokémon are added automatically once they're listed there with a picture, which may take a little while after a game comes out.

## Protecting progress

- The app keeps a copy of your progress every day and before every update. They're in **Settings > Automatic copies**.
- Restoring a copy only adds back what's missing. It never removes progress.
- Login is the strongest protection, because it keeps a copy off your device.

### Rules for anyone changing this code

1. Never rename the `pkt:` storage keys, the `trainers` collection, or any item, achievement or field id.
2. Only add fields. Read old saves as they are, and treat missing fields as their starting value.
3. `merge()` must keep fields it doesn't recognize, and must never lower progress.
4. Raise `APPV` in `app.js`, the cache name in `sw.js`, and every `?v=` number with each release.
5. Before releasing, load a save made by the previous version and check that nothing changed.
6. Never put `firebase-config.txt` in an update.
7. In `treasures.js`, only add to the end of a list. The order decides who has earned what.
8. Never raise the XP a level needs, or anyone's level could drop.

## If something's off

- **Login button says the web address isn't recognized:** redo step 4.
- **"The database refused the save":** redo step 6.
- **Changes on GitHub not showing up:** wait two minutes and reload twice.
- **Backup:** Settings has *Save backup* and *Load backup*.

## Credits

Pokémon data, pictures and Pokédex entries: PokéAPI. Fonts: Press Start 2P and VT323 (SIL Open Font License). Pokémon is owned by Nintendo, Creatures and Game Freak. This is an unofficial tool for personal use.

## What version 5 added to the save

All additive; an older save without them loads as is. Per Pokémon: `sb`/`sd` shadow steps and due date, `yb`/`yd` shiny steps and due date, `ti` best medal (never goes down). Top level: `ms` miss log, `dc` daily counters, `md` finished missions, `fz`/`fe` streak freezes used and earned, `gt` gauntlet wins. Items with `p:[number, medal]` in avatar.js unlock when that Pokémon reaches that medal. Each theme has `icon-THEME-192.png`, `icon-THEME-512.png` and `manifest-THEME.webmanifest`; keep `start_url` the same in all of them.

## What version 7 added

Eight unlockable themes. Each theme in `THEMES` (app.js) can have `u`: `{lv:10}` a level, `{ach:'ga8'}` an achievement, `{mon:143,t:2}` a medal for one Pokémon (1 bronze to 4 platinum), or `{n:25,t:3}` that medal for that many Pokémon. These only ever go up, so a theme never locks again, and anything already earned counts the first time the new version opens. The save gets `thn`, the themes already announced, so each pop-up shows once per account. The top status bar follows the theme's `--ink` color live. Android's bottom bar in the installed app only reads `theme_color` from the manifest saved at install, so every manifest uses black (`#000000`) to keep it the same in every theme.

## What version 9 added

- **Daily goal in questions.** `S.set.qg` (default 10) questions answered today opens the daily gift. Any practice still keeps the streak.
- **Coins.** Worked out from everything already done, so past play counts: 1 per 2 XP, 50 per achievement, and 15/40/100/250 for each Pokémon's best medal (`coinsEarned()` in app.js). Spending is saved per device in `S.aq.sp`.
- **Fish tank** (`tank.js`, the Tank tab). Saved in `S.aq`: `own` (purchases), `sp` coins spent, `fb`/`fu` food bought and used per device, `style`, `frame`, `lay` decoration positions, `in` fish shown, `shiny`, `sh` fish already seen in the shop, `t` when settings changed. `merge()` adds up purchases and spending, and takes settings from the newer copy. Ownership keys: `f:NUMBER` fish, `s:NUMBER` shiny colors, `st:ID` tank style, `fr:ID` frame, other ids are decorations. The `FISH`, `DEC`, `STY` and `FRM` lists at the top of tank.js are safe to add to; never rename an id.
- Every manifest now has `"orientation": "any"` so the tank can turn sideways.

## What version 10 added

- **Coin boosts.** Each day's XP is scored again: XP past 150, 400 and 800 in a day earns ×1.25, ×1.5 and ×2, and streaks of 3, 7, 14 and 30 days multiply that by 1.15, 1.35, 1.6 and 2. Worked out from `S.days` history (`coinBonus()`), so past days count and the total only goes up. `coinRate()` gives today's rate.
- **90 more decorations** in tank.js: castles, ships and buildings, plants and coral, Poké Balls, fossils and stones (pictures from the games), giant versions (`g:`), and Pokémon statues (`u:NUMBER:MATERIAL`) recolored from each Pokémon's sprite. 6 more tank styles and 3 frames.


## Version 11

- The shop now sells Pokémon that actually swim like fish. Squirtle, Seel, Poliwag, Psyduck and other non-swimmers are gone, and anyone who bought one gets the coins back automatically (worked out from the save, nothing is deleted).
- New fish: Basculegion, Overqwil, Inkay, Malamar, Eelektross.
- Magikarp swims normally with an occasional little splash. All fish tilt less as they swim.
- You can own several of the same Pokémon. Each one bought from v11 on is kept in `S.aq.fi`, and fish bought earlier count as one each.
- Shiny fish can be bought once that Pokémon's shiny is mastered in training.
- Starfish and clams no longer pile up on one spot: rocks and castles have room for several, and clams spread out on the sand.
- Statues are cropped to the picture, so they stand on the sand.
- Decorating: the panel sits at the top, tap a decoration to pick it up, then drag it or use ◀ ▶ Back Front, Put away, or Tidy up. New decorations land in the emptiest spot.

## Version 12

- Fixed Krabby and other floor walkers getting stuck in the top-left corner when the tank opened (the first frame's timer could run slightly backwards).
- Magikarp uses the Black/White animation, which swims upright, instead of the Showdown one, which flops on its side (`USE_BW` in tank.js).

## Version 13

- Tank Pokémon are sized from their official heights (PokéAPI, `HEIGHT` in tank.js). The longest side of each sprite follows the square root of the real height, limited to 0.7x–2.9x of a 1 m Pokémon, so Gyarados is clearly bigger than Magikarp but nothing is tiny or fills the screen.
- New study track: Poké Balls (Practice › Facts). 28 balls, opened 4 at first and 3 more each time the open ones reach the second memory step. New balls show as a card; then pick the name, find the picture, and later type the name. Memory lives in `S.balls`, which is merged by newest entry like `S.types`. Missed balls go to the mistake deck as `b:` keys.
