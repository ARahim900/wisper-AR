# Install Wisper AR on your iPhone (Mac, TestFlight)

How it works, in one line: your Mac only *starts* the build. Expo's cloud service (EAS) compiles and signs the app, sends it to Apple, and you install it from the **TestFlight** app on the iPhone. You do not need Xcode.

You need: a Mac, the paid Apple Developer Program, and a free Expo account (expo.dev). EAS Build has a free tier with a monthly limit; see expo.dev/pricing.

Your effort is about 20 minutes, plus waiting for the cloud build and Apple's processing.

Before step 8: the bundle identifier is `com.arahim900.wisperar` (in `app.json`). Change it now if you want a different one; after the first build it is fixed.

## The quick way: one command (recommended)

1. On the Mac, open **Terminal** (press Command + Space, type `Terminal`, press Return).
2. Paste this line and press Return:

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/ARahim900/wisper-AR/MBdash/scripts/install-on-iphone.sh)
```

3. Answer its questions. It stops only for your Expo sign-in, your Apple ID, Apple's six-digit code, and a few "Yes" answers; it prints a table of the answers before it asks.
4. Keep the Terminal window open until it says the build was sent to TestFlight (usually 15 to 30 minutes).
5. Then do **Part E** and **Part F** below.

The script checks Node.js (downloads a private copy if needed, no admin password), checks Git (opens Apple's installer if needed; then paste the line again), downloads the code into `Documents/wisper-AR`, signs you in to Expo, and runs the build. It is safe to run again. If it stops, copy the red text into the Claude chat.

The manual steps below (Parts A to D) do the same thing by hand. Use them only if the one command does not work.

### Part A: prepare the Mac (5 minutes, once)

1. Open **Terminal** (press Cmd + Space, type `Terminal`, press Return).
2. Check Node.js:

```bash
node -v
```

   - Shows `v22` or higher: go on.
   - Shows "command not found" or a lower number: install the **LTS** version from nodejs.org (a normal installer), close Terminal, open it again, and repeat the check.
3. Check Git:

```bash
git --version
```

   - If a window offers to install "command line developer tools", click **Install**, wait, then run the command again.

### Part B: download the project (3 minutes)

4. Download it and step into the folder. The repository is public, so no GitHub sign-in is needed.

```bash
cd ~/Documents
```

```bash
git clone -b MBdash https://github.com/ARahim900/wisper-AR.git
```

```bash
cd wisper-AR
```

5. Install the libraries (takes a minute or two; warnings are normal):

```bash
npm install
```

### Part C: link to Expo (3 minutes)

6. Confirm your Expo account at expo.dev in a browser. If you cannot sign in, create a free account there first.
7. Link the project:

```bash
npx eas-cli@latest init
```

   - If asked "Ok to proceed?" to install the tool: type `y`.
   - Sign in with your Expo email and password when asked.
   - "Would you like to create a project?": answer **Yes**.

### Part D: build and send to TestFlight (10 minutes of answers, then waiting)

8. Start it:

```bash
npx testflight
```

9. Answer the prompts. Expected ones, and what to choose:

| Prompt | Answer |
|---|---|
| Log in to your Apple account? | Yes, then your Apple ID and password |
| Six-digit code | The code that appears on your iPhone or Mac |
| Which team? | Your Developer Program team |
| Generate a new Apple Distribution Certificate? | Yes |
| Generate a new Apple Provisioning Profile? | Yes |
| Create the app in App Store Connect? | Yes |
| Generate an App Store Connect API key? | Yes |

   Your Apple password goes only to Apple; Expo stores the signing certificate so later builds need no prompts.

10. Wait. Terminal prints a link to the build page on expo.dev. The build usually takes 15 to 30 minutes, longer if the free queue is busy. You can close the laptop lid only after Terminal says the build was submitted; simplest is to leave it open.
11. Apple then processes the build (typically 5 to 20 minutes) and emails you when it is ready.

### Part E: install on the iPhone (5 minutes)

12. On the Mac, open appstoreconnect.apple.com > **Apps** > **Wisper AR** > **TestFlight** tab.
13. Under **Internal Testing**, click **+**, name the group (for example "Me"), and add yourself as a tester. Pick the new build if asked.
14. On the iPhone, install the **TestFlight** app from the App Store and sign in with the same Apple ID.
15. Wisper AR appears in TestFlight. Tap **Install**, then **Open**.

### Part F: first run (5 minutes)

16. Tap the gear icon (top right) to open **Settings** in the app.
17. Paste your **Claude key** and tap Save. Create it in the Claude Console under API keys; the account needs credit.
18. Paste your **ElevenLabs key** and tap Save. ElevenLabs shows a key only once, so if you did not keep the earlier one, create a new one under Developers > API Keys.
    - Easiest way to move a key: copy it on the Mac, then paste on the iPhone (Universal Clipboard, same Apple ID). Do not send keys by WhatsApp or email.
19. Go back, tap the blue microphone, and tap **Allow** for the microphone and for speech recognition.
20. Say one mixed sentence for about 30 seconds, tap stop, and check the polished text.

### Part G: what to record

- A screenshot of the result, including the three timings under it (Transcript, First words, Finished). These are the first real measurements against the speed targets in `docs/PLAN.md`.
- Whether the live words kept up with your speech.
- Anything that looked wrong.

## If something goes wrong

| What you see | What to do |
|---|---|
| Build fails on expo.dev | Copy the build page link or the red error text into a Claude session on this repository. This is the most likely snag on the first build. After the fix, run step 8 again |
| "App name is already in use" | Another App Store app holds the name "Wisper AR". Change the store name; the name under the icon can stay |
| "No suitable application records found" | Create the app by hand in App Store Connect with bundle ID `com.arahim900.wisperar`, then run step 8 again |
| Build never appears in TestFlight | Check your email for a message from Apple about a missing compliance answer or a rejected build, and act on what it says |
| App opens, microphone gives an error | Note the exact message shown in the app |
| Expo says the free build limit is reached | Wait for the monthly reset; a paid plan is optional, not required |

## Later builds

Paste the same one-command line again. Or by hand:

After a code change, pull it and run the build again. No Apple prompts this time, because the signing files are already stored.

```bash
git pull
```

```bash
npm install
```

```bash
npx testflight
```
