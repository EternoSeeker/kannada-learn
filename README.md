# Maatu (ಮಾತು, "talk")

An installable web app for learning everyday spoken Kannada, with audio and a voice check.

## Put it on GitHub Pages

1. Push these files to the `main` branch of a repository.
2. In the repository, open Settings, then Pages, and set Source to "GitHub Actions".
3. Open the Actions tab and run "Deploy to GitHub Pages" (it also runs on every push).
4. Open the address it prints in Chrome on your phone and choose "Install app".

## Run it on a computer

    npm install
    npm run dev

## Where things are

- `src/data.ts`: phrases, sentence patterns, letters. Add your own phrases here.
- `src/kannada.ts`: splits Kannada into syllables, writes IAST and IPA, scores speech.
- `src/dictionary.ts`: word lookups from Wiktionary (free, no key; text is CC BY-SA 4.0). Favourite words are stored on the device and work offline.
- `src/speech.ts`: Kannada voice, speech recognition, recording.
- `src/app.ts`: screens.
- `public/manifest.json`, `public/sw.js`: install and offline support.

## How the voice check works

The browser's speech recogniser (kn-IN) writes down what it heard. The app compares that
with the target, sound by sound, and marks each syllable. It shows whether a Kannada
listener would probably understand you. It does not measure accent.
Chrome sends the audio to Google's speech service to do this, so it needs internet.
