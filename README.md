# PokéTrainer

A personal study app for learning every Pokémon. It's a plain website: no build step, no server, nothing to pay for.

## Updating the app

1. Unzip the update.
2. On GitHub, open the repository, click **Add file > Upload files**, drag in the files, and commit. Files with the same name are replaced.
3. Wait two minutes, then fully close and reopen the app.

Your progress isn't stored in these files, so uploading new ones doesn't touch it. It lives in your browser and, once login is on, in your account.

**Never delete or rename the repository, and don't remove the home screen icon to "refresh" the app.** The web address and the icon are tied to your saved progress.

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

| Stage | How you get there |
|---|---|
| Not met | Every Pokémon starts here |
| Learning | You've been introduced |
| Familiar | A right answer the next day, or naming it on sight before you've been introduced |
| Known well | Typing the name from memory 3 days later, and again a week after that |
| Mastered | Typing it once more 16 days later |

Getting one wrong drops it two steps and brings it back right away. Multiple choice can only take a Pokémon to Familiar, because recognizing a name is easier than remembering it. Using a hint counts as multiple choice.

**Already know some?** Run *Name it* with *Not met yet* selected. Anything you name on sight skips straight to Familiar.

### Types take longer, on purpose

Types have their own six-step memory bar, separate from names. Each Pokémon's types, and each type matchup, can move up one step a day at most, with waits of 1, 2, 4, 7 and 14 days in between. A miss only costs one step.

Matchups start with Fire, Water and Grass. Training teaches at most one new matchup a day, and more types join once those have stuck. The full order: Electric and Normal, Ground and Rock, Flying and Bug, Fighting and Psychic, Poison and Ice, Ghost and Dark, Steel and Fairy, then Dragon. To practice everything right away, choose *All 18* in the Type matchups quiz.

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

## If something's off

- **Login button says the web address isn't recognized:** redo step 4.
- **"The database refused the save":** redo step 6.
- **Changes on GitHub not showing up:** wait two minutes and reload twice.
- **Backup:** Settings has *Save backup* and *Load backup*.

## Credits

Pokémon data, pictures and Pokédex entries: PokéAPI. Fonts: Press Start 2P and VT323 (SIL Open Font License). Pokémon is owned by Nintendo, Creatures and Game Freak. This is an unofficial tool for personal use.
