# ChatGPT Finish Alert

Minimal browser extension for the ChatGPT web app.
It watches the page after you submit a prompt, detects when the reply finishes,
and shows a browser notification.

## Supported Targets

- Chrome
- Edge
- `https://chatgpt.com/*`
- `https://chat.openai.com/*`

## Install

### Chrome

1. Open `chrome://extensions/`
2. Enable Developer Mode
3. Click `Load unpacked`
4. Select this folder:

```text
C:\Users\22797\codex_workspace\chatgpt-finish-alert-extension
```

### Edge

1. Open `edge://extensions/`
2. Enable Developer Mode
3. Click `Load unpacked`
4. Select this folder:

```text
C:\Users\22797\codex_workspace\chatgpt-finish-alert-extension
```

## Usage

1. Open ChatGPT in the browser
2. Send a prompt normally
3. Wait for the browser notification after the answer finishes
4. Click the notification to jump back to that ChatGPT tab

## Notes

- This is intentionally the shortest-path implementation.
- It only watches for completion after you submit a prompt, which reduces false alerts when browsing old conversations.
- If the ChatGPT DOM changes a lot in the future, the detection keywords may need a small update.
