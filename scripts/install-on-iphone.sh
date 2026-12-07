#!/bin/bash
#
# Wisper AR: build the iPhone app in Expo's cloud and send it to TestFlight.
#
# How to use it: open Terminal on your Mac and paste this one line, then press Return:
#
#   bash <(curl -fsSL https://raw.githubusercontent.com/ARahim900/wisper-AR/MBdash/scripts/install-on-iphone.sh)
#
# What it does, in order:
#   1. checks that this is a Mac
#   2. makes sure Node.js is available (a private copy, nothing installed system-wide)
#   3. makes sure Git is available
#   4. downloads (or updates) the app's code into Documents/wisper-AR
#   5. signs you in to Expo
#   6. builds the app in Expo's cloud and uploads it to TestFlight
#   7. tells you what to do next
#
# It is safe to run again and again. It never deletes anything in your project
# folder, never uses sudo, and never prints or saves a password or key.
#
# Note for whoever edits this file: it must keep working with the old bash 3.2
# that ships with macOS, so no bash 4 features (no associative arrays, no
# mapfile, no ${var,,}, no &>>).

# Stop if a variable is used before it has a value (catches typing mistakes).
# We deliberately do NOT use "set -e": the sign-in and build tools ask
# questions, and we want to check each result ourselves and explain it.
set -u

# ----------------------------------------------------------------------------
# Settings. The WISPER_* variables exist only so the script can be tested.
# ----------------------------------------------------------------------------

# The Node.js version downloaded when the Mac has none (or an old one).
# v24 is a long-term-support release; its checksum list is published at
# https://nodejs.org/dist/v24.23.0/SHASUMS256.txt
NODE_VERSION="v24.23.0"
# Node.js 24 only starts on macOS 13.5 or newer. Older Macs (macOS 11, 12 and
# early 13) get the newest Node.js 22 instead, which is also long-term-support.
# https://nodejs.org/dist/v22.23.5/SHASUMS256.txt
NODE_VERSION_OLDER_MACOS="v22.23.5"
# Expo's tools need at least this major version of Node.js.
NODE_MIN_MAJOR=22
NODE_DIST_URL="https://nodejs.org/dist"

DEFAULT_REPO="https://github.com/ARahim900/wisper-AR.git"
DEFAULT_BRANCH="MBdash"

# The line the user pastes. Shown again whenever they need to re-run it.
RERUN_CMD='bash <(curl -fsSL https://raw.githubusercontent.com/ARahim900/wisper-AR/MBdash/scripts/install-on-iphone.sh)'

# The exact commands for the interactive steps, kept in one place so that the
# dry run prints precisely what a real run would start.
EAS_WHOAMI_CMD="npx --yes eas-cli@latest whoami"
EAS_LOGIN_CMD="npx --yes eas-cli@latest login"
EAS_INIT_CMD="npx --yes eas-cli@latest init"
BUILD_CMD="npx --yes testflight"

# Filled in by main() once we know the home folder exists.
PROJECT_DIR=""
TOOLS_DIR=""
REPO_URL=""
REPO_BRANCH=""
DRY_RUN=0
OS_NAME=""
BOLD=""
RESET=""

# ----------------------------------------------------------------------------
# Small helpers
# ----------------------------------------------------------------------------

say() {
  printf '%s\n' "$*"
}

# Announce a numbered step so the user always knows where they are.
step() {
  printf '\n%s%s%s\n' "$BOLD" "$*" "$RESET"
}

# Stop with a plain-English reason and what to do next.
#   fail "what went wrong" "what to do about it"
fail() {
  {
    printf '\n%sSorry, this could not be finished.%s\n' "$BOLD" "$RESET"
    printf 'What happened: %s\n' "$1"
    if [ "$#" -ge 2 ] && [ -n "$2" ]; then
      printf 'What to do:    %s\n' "$2"
    fi
    printf '\nNothing on your Mac has been damaged. It is safe to try again by pasting the same line:\n'
    printf '  %s\n' "$RERUN_CMD"
  } >&2
  exit 1
}

have() {
  command -v "$1" >/dev/null 2>&1
}

# Print the major version (for example 22) of the Node.js program given as $1.
# Prints nothing and returns 1 if it cannot be run or the answer looks wrong.
node_major_of() {
  nm_version=$("$1" --version 2>/dev/null) || return 1
  nm_version=${nm_version#v}
  nm_version=${nm_version%%.*}
  case "$nm_version" in
    '' | *[!0-9]*) return 1 ;;
  esac
  printf '%s\n' "$nm_version"
}

# Succeeds when the Node.js program given as $1 is new enough for Expo.
node_is_new_enough() {
  nn_major=$(node_major_of "$1") || return 1
  [ "$nn_major" -ge "$NODE_MIN_MAJOR" ]
}

# Succeeds when this Mac's macOS is older than 13.5, which is too old for
# Node.js 24. If the version cannot be worked out we assume a recent macOS.
macos_is_older_than_13_5() {
  mo_full=$(sw_vers -productVersion 2>/dev/null) || return 1
  mo_major=${mo_full%%.*}
  case "$mo_full" in
    *.*)
      mo_minor=${mo_full#*.}
      mo_minor=${mo_minor%%.*}
      ;;
    *) mo_minor=0 ;;
  esac
  case "$mo_major" in
    '' | *[!0-9]*) return 1 ;;
  esac
  case "$mo_minor" in
    '' | *[!0-9]*) mo_minor=0 ;;
  esac
  if [ "$mo_major" -lt 13 ]; then
    return 0
  fi
  if [ "$mo_major" -eq 13 ] && [ "$mo_minor" -lt 5 ]; then
    return 0
  fi
  return 1
}

# Print the SHA-256 fingerprint of a file. macOS has "shasum"; some other
# systems only have "sha256sum", so we fall back to that.
sha256_of() {
  if have shasum; then
    shasum -a 256 "$1" 2>/dev/null | awk '{print $1}'
  elif have sha256sum; then
    sha256sum "$1" 2>/dev/null | awk '{print $1}'
  else
    return 1
  fi
}

# Write a web address in one standard form so two spellings of the same
# GitHub repository compare as equal (capital letters, a trailing ".git", or
# the "git@github.com:" form).
normalise_repo() {
  printf '%s' "$1" |
    tr '[:upper:]' '[:lower:]' |
    sed -e 's#^git@github\.com:#https://github.com/#' \
      -e 's#^ssh://git@github\.com/#https://github.com/#' \
      -e 's#/*$##' \
      -e 's#\.git$##' \
      -e 's#/*$##'
}

# Download $1 to the file $2 over HTTPS only. Shows a progress bar when a
# person is watching, stays quiet otherwise.
download() {
  if [ -t 2 ]; then
    dl_progress="--progress-bar"
  else
    dl_progress="-sS"
  fi
  curl -fL "$dl_progress" --proto '=https' --tlsv1.2 --retry 2 -o "$2" "$1"
}

# ----------------------------------------------------------------------------
# Step 1: is this a Mac?
# ----------------------------------------------------------------------------
# WHY: the private Node.js download and the Git installer below are the macOS
# ones, so on Windows or Linux this script would do the wrong thing.
check_computer() {
  step "Step 1 of 6: checking this computer"

  OS_NAME=$(uname -s 2>/dev/null || echo unknown)
  if [ "$OS_NAME" != "Darwin" ] && [ "${WISPER_ALLOW_ANY_OS:-0}" != "1" ]; then
    fail "This script only works on a Mac, and this computer does not look like one." \
      "Please run it in the Terminal app on a Mac."
  fi

  if ! have curl; then
    fail "The 'curl' download tool is missing." \
      "It is part of macOS, so this is unusual. Copy this message into the Claude chat."
  fi

  # WHY: the Expo and Apple sign-in steps ask questions and read the answers
  # from the keyboard. That only works when the script was started exactly as
  # shown at the top of this file (not with "curl ... | bash").
  if [ "$DRY_RUN" != "1" ] && [ ! -t 0 ]; then
    fail "The script cannot read what you type, because it was not started in the usual way." \
      "Open the Terminal app and paste exactly the line shown below."
  fi

  if [ "$OS_NAME" = "Darwin" ]; then
    say "This is a Mac. Good."
  else
    say "Not a Mac, but WISPER_ALLOW_ANY_OS=1 is set, so carrying on (test mode)."
  fi
  if [ "$DRY_RUN" = "1" ]; then
    say "DRY RUN: the sign-in and build commands will be printed, not run."
  fi
}

# ----------------------------------------------------------------------------
# Step 2: Node.js
# ----------------------------------------------------------------------------
# WHY: the tools that build the app (npm, npx and Expo's "eas") are Node.js
# programs. If the Mac has no recent Node.js we fetch the official one into a
# private folder. Nothing is installed system-wide and no password is needed;
# deleting the folder Documents/wisper-AR-tools removes it completely.
ensure_node() {
  step "Step 2 of 6: checking Node.js"

  # 2a. Is there already a recent enough Node.js on this Mac?
  if have node && have npm && have npx && node_is_new_enough node; then
    say "Node.js $(node --version) is already installed and new enough."
    return 0
  fi
  if have node; then
    say "The Node.js on this Mac is older than version $NODE_MIN_MAJOR (or incomplete), so a private copy will be used instead."
  else
    say "Node.js is not installed on this Mac, so a private copy will be used."
  fi

  # 2b. Which download matches this machine?
  case "$OS_NAME" in
    Darwin) en_os="darwin" ;;
    Linux) en_os="linux" ;;
    *)
      fail "There is no ready-made Node.js download for this kind of computer ($OS_NAME)." \
        "Install Node.js $NODE_MIN_MAJOR or newer from https://nodejs.org and run this again."
      ;;
  esac
  case "$(uname -m 2>/dev/null)" in
    arm64 | aarch64) en_arch="arm64" ;;
    x86_64 | amd64) en_arch="x64" ;;
    *)
      fail "This computer's processor type ($(uname -m 2>/dev/null)) is not one this script knows." \
        "Install Node.js $NODE_MIN_MAJOR or newer from https://nodejs.org and run this again."
      ;;
  esac
  # An Apple Silicon Mac can report "x86_64" when Terminal runs in Rosetta
  # (Intel compatibility) mode. Ask the Mac directly so we fetch the right one.
  if [ "$en_os" = "darwin" ] && [ "$(sysctl -n hw.optional.arm64 2>/dev/null)" = "1" ]; then
    en_arch="arm64"
  fi

  en_version="$NODE_VERSION"
  if [ "$en_os" = "darwin" ] && macos_is_older_than_13_5; then
    en_version="$NODE_VERSION_OLDER_MACOS"
    say "This Mac has an older macOS, so Node.js $en_version will be used (the newest one that runs on it)."
  fi

  en_name="node-$en_version-$en_os-$en_arch"
  en_dir="$TOOLS_DIR/$en_name"

  # 2c. Reuse a private copy left by an earlier run, if it still works.
  en_found=""
  for en_candidate in "$en_dir" "$TOOLS_DIR"/node-v*-"$en_os"-"$en_arch"; do
    if [ -x "$en_candidate/bin/node" ] && [ -x "$en_candidate/bin/npm" ] &&
      node_is_new_enough "$en_candidate/bin/node"; then
      en_found="$en_candidate"
      break
    fi
  done

  if [ -n "$en_found" ]; then
    say "Reusing the private copy of Node.js from an earlier run."
  else
    # 2d. Download, check and unpack the official Node.js.
    mkdir -p "$TOOLS_DIR" ||
      fail "Could not create the folder $TOOLS_DIR." \
        "Check that your Documents folder exists and that you can save files in it."

    en_tarball="$en_name.tar.gz"
    en_url="$NODE_DIST_URL/$en_version"
    en_file="$TOOLS_DIR/$en_tarball"
    en_sums="$TOOLS_DIR/SHASUMS256-$en_version.txt"
    en_unpack="$TOOLS_DIR/unpack-tmp"

    say "Downloading Node.js $en_version from nodejs.org (about 50 MB)..."
    download "$en_url/SHASUMS256.txt" "$en_sums" ||
      fail "Could not download the Node.js checksum list from nodejs.org." \
        "Check your internet connection and try again."
    download "$en_url/$en_tarball" "$en_file" ||
      fail "Could not download Node.js from nodejs.org." \
        "Check your internet connection and try again."

    # WHY: comparing fingerprints proves the file arrived complete and is the
    # one nodejs.org published, before we run anything from it.
    say "Checking the download is complete and genuine..."
    en_expected=$(awk -v f="$en_tarball" '$2 == f { print $1 }' "$en_sums")
    en_actual=$(sha256_of "$en_file")
    if [ -z "$en_expected" ]; then
      rm -f "$en_file" "$en_sums"
      fail "The Node.js checksum list does not mention $en_tarball." \
        "Copy this message into the Claude chat."
    fi
    if [ -z "$en_actual" ]; then
      rm -f "$en_file" "$en_sums"
      fail "This computer has no tool to check the download (shasum or sha256sum)." \
        "Copy this message into the Claude chat."
    fi
    if [ "$en_expected" != "$en_actual" ]; then
      rm -f "$en_file" "$en_sums"
      fail "The Node.js download does not match its published checksum, so it was thrown away." \
        "This is usually a broken download. Check your internet connection and try again."
    fi
    say "The checksum matches."

    # Unpack into a scratch folder first, so a half-unpacked copy can never be
    # mistaken for a finished one. Only our own tools folder is touched here.
    rm -rf "$en_unpack"
    mkdir -p "$en_unpack" ||
      fail "Could not create a folder inside $TOOLS_DIR." \
        "Check that there is free space on the disk and try again."
    if ! tar -xzf "$en_file" -C "$en_unpack"; then
      rm -rf "$en_unpack"
      fail "Could not unpack the Node.js download." \
        "Check that there is free space on the disk and try again."
    fi
    if [ ! -x "$en_unpack/$en_name/bin/node" ]; then
      rm -rf "$en_unpack"
      fail "The unpacked Node.js download does not look right." \
        "Copy this message into the Claude chat."
    fi
    rm -rf "$en_dir"
    if ! mv "$en_unpack/$en_name" "$en_dir"; then
      rm -rf "$en_unpack"
      fail "Could not move Node.js into $TOOLS_DIR." \
        "Check that there is free space on the disk and try again."
    fi
    rm -rf "$en_unpack"
    rm -f "$en_file" "$en_sums"
    en_found="$en_dir"
  fi

  # 2e. Use the private copy for the rest of this script only. The PATH change
  # disappears when the script ends; your Mac's settings are not altered.
  PATH="$en_found/bin:$PATH"
  export PATH
  hash -r 2>/dev/null

  if ! have npm || ! have npx || ! node_is_new_enough node; then
    fail "The private copy of Node.js in $en_found does not start." \
      "Move the folder $TOOLS_DIR to the Bin and run this again."
  fi
  say "Using the private Node.js $(node --version) in $en_found"
}

# ----------------------------------------------------------------------------
# Step 3: Git
# ----------------------------------------------------------------------------
# WHY: Git is the tool that downloads the app's code from GitHub and keeps it
# up to date. On a Mac it comes with Apple's free "Command Line Tools".
ensure_git() {
  step "Step 3 of 6: checking Git"

  if [ "$OS_NAME" != "Darwin" ]; then
    if ! have git || ! git --version >/dev/null 2>&1; then
      fail "Git is not installed on this computer." \
        "Install Git and run this again."
    fi
    say "Git is installed."
    return 0
  fi

  # "xcode-select -p" is checked first on purpose: on a Mac without the tools,
  # merely running "git" pops up Apple's installer by itself.
  if xcode-select -p >/dev/null 2>&1 && git --version >/dev/null 2>&1; then
    say "Git is installed."
    return 0
  fi

  say "Git is not installed yet. Asking Apple's installer to add it..."
  if ! xcode-select --install; then
    fail "Apple's installer for the Command Line Tools could not be started." \
      "If an installer window is already open, finish it and then run this again. Otherwise open System Settings > General > Software Update, install any 'Command Line Tools' update, then run this again. If it still fails, copy the message above into the Claude chat."
  fi

  cat <<EOF

A window from Apple should now be open, called "Install Command Line Developer
Tools". If you cannot see it, it may be hidden behind this Terminal window.

  1. Click "Install" in that window (not "Get Xcode").
  2. Agree to the licence when asked.
  3. Wait until it says the software was installed. This can take 5 to 20 minutes.
  4. Click "Done".
  5. Come back to this Terminal window and paste the same line again:

     $RERUN_CMD

This is a normal part of the first run, not an error.
EOF
  exit 0
}

# ----------------------------------------------------------------------------
# Step 4: the app's code
# ----------------------------------------------------------------------------
# WHY: Expo builds the app from the code in a folder on this Mac, so we need a
# fresh copy of it from GitHub, plus the libraries it depends on ("npm ci").
# This step never deletes or overwrites your files: if the folder has changes
# of your own, they are left alone.
get_project() {
  step "Step 4 of 6: getting the app's code"

  gp_parent=$(dirname "$PROJECT_DIR")
  mkdir -p "$gp_parent" ||
    fail "Could not create the folder $gp_parent." \
      "Check that you can save files in your Documents folder."

  gp_need_clone=0
  if [ ! -e "$PROJECT_DIR" ]; then
    gp_need_clone=1
  elif [ -d "$PROJECT_DIR" ] && [ -z "$(ls -A "$PROJECT_DIR" 2>/dev/null)" ]; then
    # An empty folder with the right name: fine to download into it.
    gp_need_clone=1
  fi

  if [ "$gp_need_clone" = "1" ]; then
    say "Downloading the code into $PROJECT_DIR ..."
    git clone -b "$REPO_BRANCH" "$REPO_URL" "$PROJECT_DIR" ||
      fail "Could not download the app's code from GitHub." \
        "Check your internet connection and try again."
  else
    # Something is already there. Make sure it really is our project before
    # touching it.
    gp_ok=0
    if [ -d "$PROJECT_DIR" ]; then
      gp_top=$(git -C "$PROJECT_DIR" rev-parse --show-toplevel 2>/dev/null || true)
      gp_here=$(cd "$PROJECT_DIR" 2>/dev/null && pwd -P)
      gp_top_real=""
      if [ -n "$gp_top" ]; then
        gp_top_real=$(cd "$gp_top" 2>/dev/null && pwd -P)
      fi
      gp_origin=$(git -C "$PROJECT_DIR" config --get remote.origin.url 2>/dev/null || true)
      if [ -n "$gp_top_real" ] && [ "$gp_top_real" = "$gp_here" ] && [ -n "$gp_origin" ] &&
        [ "$(normalise_repo "$gp_origin")" = "$(normalise_repo "$REPO_URL")" ]; then
        gp_ok=1
      fi
    fi
    if [ "$gp_ok" != "1" ]; then
      fail "$PROJECT_DIR already exists, but it is not a copy of the Wisper AR code from GitHub. It has been left exactly as it was." \
        "In Finder, rename that item (for example to 'wisper-AR-old'), then run this again."
    fi

    say "The code is already in $PROJECT_DIR. Checking for updates..."

    # Make sure the folder is on the right version line ("branch") of the code.
    gp_branch=$(git -C "$PROJECT_DIR" symbolic-ref --short -q HEAD 2>/dev/null || true)
    if [ "$gp_branch" != "$REPO_BRANCH" ]; then
      say "The folder is on '${gp_branch:-no branch}', but the app is built from '$REPO_BRANCH'. Switching..."
      git -C "$PROJECT_DIR" fetch origin "+refs/heads/$REPO_BRANCH:refs/remotes/origin/$REPO_BRANCH" >/dev/null 2>&1
      # "git checkout" refuses, and changes nothing, if it would overwrite
      # files you have edited. That is exactly what we want.
      if ! git -C "$PROJECT_DIR" checkout "$REPO_BRANCH"; then
        fail "The folder $PROJECT_DIR is on a different version of the code ('${gp_branch:-no branch}') and could not be switched to '$REPO_BRANCH'. Nothing was changed or deleted." \
          "In Finder, rename that folder (for example to 'wisper-AR-old'), then run this again to get a fresh copy."
      fi
    fi

    # "--ff-only" means: only take the update if it fits cleanly on top of
    # what is here. Git stops, and changes nothing, rather than mix things up.
    if git -C "$PROJECT_DIR" pull --ff-only origin "$REPO_BRANCH"; then
      say "The code is up to date."
    else
      say ""
      if [ -n "$(git -C "$PROJECT_DIR" status --porcelain 2>/dev/null)" ]; then
        say "Note: the update was NOT applied, most likely because some files in $PROJECT_DIR have been changed on this Mac and the update would overwrite them."
      else
        say "Note: the update was NOT applied (no internet connection, or the copy on this Mac has a different history from GitHub)."
      fi
      say "Carrying on with the copy that is already there. Nothing has been deleted or overwritten."
      say "If you want the newest version later: rename the folder in Finder and run this again."
    fi
  fi

  # Everything from here on runs inside the project folder.
  cd "$PROJECT_DIR" ||
    fail "Could not open the folder $PROJECT_DIR." \
      "Check that the folder exists and try again."

  if [ ! -f package.json ]; then
    fail "The folder $PROJECT_DIR does not contain the app (package.json is missing)." \
      "In Finder, rename that folder, then run this again to get a fresh copy."
  fi

  say ""
  say "Installing the libraries the app needs. This can take a few minutes..."
  # "npm ci" installs exactly the versions recorded in package-lock.json.
  if npm ci --no-audit --no-fund; then
    say "The libraries are installed."
  else
    say ""
    say "The exact install did not work, so trying the ordinary install instead..."
    npm install --no-audit --no-fund ||
      fail "The app's libraries could not be installed (see the npm messages above)." \
        "Check your internet connection and try again. If it keeps failing, copy the red error text above into the Claude chat."
    say "The libraries are installed."
  fi
}

# Looks inside app.json for the Expo project identifier.
# Returns 0 if it is there, 1 if it is missing, 2 if app.json cannot be read.
project_id_status() {
  node -e '
    var fs = require("fs");
    var config;
    try {
      config = JSON.parse(fs.readFileSync("app.json", "utf8"));
    } catch (error) {
      process.exit(2);
    }
    var expo = (config && config.expo) || config || {};
    var id = expo.extra && expo.extra.eas && expo.extra.eas.projectId;
    process.exit(typeof id === "string" && id.length > 0 ? 0 : 1);
  '
}

# ----------------------------------------------------------------------------
# Step 5: Expo sign-in
# ----------------------------------------------------------------------------
# WHY: the build runs on Expo's computers (their service is called EAS), so
# Expo needs to know whose account the build belongs to, and the project on
# this Mac must be linked to a project in that account.
# The commands below run directly in this Terminal window, so that you can
# type your answers into them. The script never sees or stores your password.
expo_sign_in() {
  step "Step 5 of 6: signing in to Expo"

  # shellcheck disable=SC2086  # the command is a fixed list of words, split on purpose
  if $EAS_WHOAMI_CMD; then
    say "You are already signed in to Expo (account shown above)."
  elif [ "$DRY_RUN" = "1" ]; then
    say "Not signed in to Expo."
    say "DRY RUN: would run (in $PROJECT_DIR): $EAS_LOGIN_CMD"
  else
    say ""
    say "Next you sign in to Expo: have your Expo email and password ready (a browser window may open for this)."
    # shellcheck disable=SC2086
    if ! $EAS_LOGIN_CMD; then
      fail "Signing in to Expo did not work." \
        "Check your Expo email and password at https://expo.dev (you can reset the password there), then run this again."
    fi
    say "Signed in to Expo."
  fi

  # The link between this folder and the Expo account is a "projectId" saved
  # in app.json. If it is not there yet, "eas init" creates it.
  project_id_status
  es_status=$?
  if [ "$es_status" = "0" ]; then
    say "The project is linked to Expo."
  elif [ "$es_status" = "1" ]; then
    if [ "$DRY_RUN" = "1" ]; then
      say "app.json has no extra.eas.projectId yet."
      say "DRY RUN: would run (in $PROJECT_DIR): $EAS_INIT_CMD"
    else
      say ""
      say "This project is not linked to your Expo account yet. Expo will now ask whether to create a project for it: answer Yes (press Y, then Return)."
      # shellcheck disable=SC2086
      if ! $EAS_INIT_CMD; then
        fail "Linking the project to your Expo account did not work." \
          "Copy the error text above into the Claude chat."
      fi
      if ! project_id_status; then
        fail "The project is still not linked to an Expo account (app.json has no extra.eas.projectId)." \
          "Run this again and answer Yes when Expo asks to create the project."
      fi
      say "The project is now linked to Expo."
    fi
  else
    fail "The file app.json in $PROJECT_DIR could not be read." \
      "In Finder, rename that folder, then run this again to get a fresh copy."
  fi
}

# Shown once the build has been uploaded.
print_next_steps() {
  cat <<EOF
What to do next:

  1. Wait for an email from Apple saying the build has finished processing.
     This usually takes 10 to 30 minutes.

  2. On the Mac, open  https://appstoreconnect.apple.com  and go to:
       Apps > Wisper AR > TestFlight > Internal Testing > +
     Create a group (any name) and add yourself to it.

  3. On the iPhone, install the "TestFlight" app from the App Store, sign in
     with the same Apple ID, and install Wisper AR from the list.

  4. Open Wisper AR, tap Settings (the gear icon), and paste in your Claude
     key and your ElevenLabs key.

  Keep those keys private: never send them by WhatsApp or email.
EOF
}

# ----------------------------------------------------------------------------
# Step 6: build and upload
# ----------------------------------------------------------------------------
# WHY: "npx testflight" is Expo's one-line command that builds the iPhone app
# on Expo's computers, signs it with your Apple Developer account, and sends
# it to TestFlight. It asks a few questions the first time; the table below
# lists the answers. It is run directly in this window so you can type them.
build_and_upload() {
  step "Step 6 of 6: building the app and sending it to TestFlight"

  cat <<EOF
You will now be asked some questions. Here is what to answer:

  Question you will see                       What to answer
  ------------------------------------------  ---------------------------------
  Log in to your Apple account?               Yes
  Apple ID and password                       Yours (the password may not show
                                              as you type; that is normal)
  Six-digit code                              The code shown on your iPhone or Mac
  Team                                        Your Apple Developer Program team
  Generate a new Distribution Certificate?    Yes
  Generate a new Provisioning Profile?        Yes
  Create the app in App Store Connect?        Yes
  Generate an App Store Connect API key?      Yes

  For a Yes/No question, press Y and then Return.
  If a question is not in this list, pressing Return accepts the suggested
  answer, which is usually the right one.

The build usually takes 15 to 30 minutes. Keep this Terminal window open, and
keep the Mac awake and online, until you see the result below.

EOF

  if [ "$DRY_RUN" = "1" ]; then
    say "DRY RUN: would run (in $PROJECT_DIR): $BUILD_CMD"
    say ""
    say "DRY RUN finished. Nothing was built or uploaded."
    say "After a real, successful build this would be shown:"
    say ""
    print_next_steps
    return 0
  fi

  # shellcheck disable=SC2086
  if $BUILD_CMD; then
    step "Finished: the app has been built and sent to TestFlight"
    print_next_steps
    return 0
  fi

  {
    printf '\n%sThe build or the upload did not finish.%s\n\n' "$BOLD" "$RESET"
    printf 'What to do:\n'
    printf '  1. Copy the red error text above, or the link to the build page, into the Claude chat.\n'
    printf '  2. It is safe to try again later by pasting the same line:\n'
    printf '       %s\n' "$RERUN_CMD"
  } >&2
  return 1
}

# ----------------------------------------------------------------------------
# Everything is started from here. Keeping the whole script inside functions,
# with the single call on the very last line, means that if the download of
# this file were cut short, nothing would run at all.
# ----------------------------------------------------------------------------
main() {
  if [ -z "${HOME:-}" ] || [ ! -d "${HOME:-}" ]; then
    fail "Your home folder could not be found." \
      "Close the Terminal window, open a new one, and try again."
  fi

  PROJECT_DIR="${WISPER_DIR:-$HOME/Documents/wisper-AR}"
  TOOLS_DIR="${WISPER_TOOLS_DIR:-$HOME/Documents/wisper-AR-tools}"
  REPO_URL="${WISPER_REPO:-$DEFAULT_REPO}"
  REPO_BRANCH="${WISPER_BRANCH:-$DEFAULT_BRANCH}"
  if [ "${WISPER_DRY_RUN:-0}" = "1" ]; then
    DRY_RUN=1
  fi

  # Bold headings, but only when writing to a real terminal that supports it.
  if [ -t 1 ] && have tput; then
    BOLD=$(tput bold 2>/dev/null || true)
    RESET=$(tput sgr0 2>/dev/null || true)
  fi

  say "Wisper AR: build the iPhone app and send it to TestFlight"
  say "Project folder: $PROJECT_DIR"

  check_computer
  ensure_node

  # Settings for npm and npx, for this script only:
  #  - keep their download cache inside our own tools folder, so nothing is
  #    written elsewhere in your home folder and an old, damaged cache cannot
  #    get in the way;
  #  - let npx fetch the tools it needs without stopping to ask "Ok to proceed?";
  #  - hide npm's routine "deprecated" warnings, which look alarming but are
  #    harmless here. Real errors are still shown.
  if [ -z "${npm_config_cache:-}" ] && [ -z "${NPM_CONFIG_CACHE:-}" ]; then
    npm_config_cache="$TOOLS_DIR/npm-cache"
    export npm_config_cache
  fi
  npm_config_yes=true
  npm_config_update_notifier=false
  npm_config_loglevel=error
  export npm_config_yes npm_config_update_notifier npm_config_loglevel

  ensure_git
  get_project
  expo_sign_in
  build_and_upload
}

main "$@"
