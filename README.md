# Copy Transcript for YouTube

A single button next to **Share** on desktop YouTube. Click it and paste the video's existing transcript into your notes. You get plain text without timestamps or chapter headings.

No account, subscription, AI service or settings. The button uses English, Russian or Spanish to match YouTube, with English as the fallback.

![Copy transcript button in the video action row](store/preview.png)

## Install from source

1. Download and unzip [the project](https://github.com/stefantapu/copy-youtube-transcript/archive/refs/heads/main.zip).
2. Open `chrome://extensions` in Chrome or `brave://extensions` in Brave.
3. Enable **Developer mode**, click **Load unpacked** and select the extracted **extension** folder.
4. Refresh any YouTube tabs you already had open.

## How it works

The button reads the transcript panel after you click. If needed, it opens the panel briefly and closes it again. To copy a different available language, select it in YouTube’s transcript panel first. Clear any transcript search before copying.

YouTube must offer a transcript for the video. The extension cannot transcribe audio. It runs on `www.youtube.com` so it can also handle navigation from the home page without a full reload. It has no background service and makes no network requests.

[Privacy](PRIVACY.md) · [Report a problem](https://github.com/stefantapu/copy-youtube-transcript/issues)

## Development

The extension ships as plain JavaScript and CSS. Node.js 24 and npm are only needed for development.

```sh
npm ci
npm test
npm run build
```

The build renders icons and writes a Chrome Web Store ZIP into `dist/`. Reload the unpacked extension and refresh YouTube after edits. Run `node scripts/store.mjs` to regenerate the store artwork.

For a live check, copy from a video with its description collapsed. Paste into a text editor, compare both ends with YouTube’s transcript, then repeat with the panel already open. Navigate to another video and verify the button appears only once.

Independent project. YouTube is a trademark of Google LLC.
