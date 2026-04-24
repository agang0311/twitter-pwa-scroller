# Twitter PWA Scroller

An automated Twitter/X timeline fetcher that uses Playwright with injected cookies to bypass API limits and aggressively defeat PWA caching mechanisms.

## Why This Exists?

Most Twitter scraping tools fail because of two reasons:
1. **API Restrictions**: The official API is too expensive or severely rate-limited.
2. **PWA Caching**: Even if you use a headless browser, Twitter's PWA (Progressive Web App) aggressively caches the timeline. Simply navigating to `x.com/home` often returns stale data from hours ago.

**The Solution:** This script acts like a real human. It injects your browser cookies, scrolls down multiple times to trigger background WebSocket fetching, abruptly scrolls back to the top to force the "Show X posts" banner to appear, clicks it, and finally extracts the fresh DOM elements.

## Features
- **Zero API Cost**: Uses your own exported browser cookies.
- **Defeats Caching**: Uses a "Scroll-Return-Click" combo to force Twitter to render the absolute latest tweets.
- **Auto-Pagination**: Continuously scrolls and collects unique tweets until a target amount (e.g., 35+ tweets) is reached.
- **Cron-Friendly**: Includes a Python wrapper to handle Linux display server issues when running via Cron.

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/agang0311/twitter-pwa-scroller.git
   cd twitter-pwa-scroller
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. **Export your Twitter Cookies**:
   Use a browser extension (like "Export Cookies" or "Cookie-Editor") to export your Twitter cookies as a JSON file. Save it as `cookies.json` in the root directory.

## Usage

### Direct execution (Node.js)
```bash
export COOKIE_PATH="./cookies.json"
node fetch.js
```

### Headless Server / Cron execution (Python wrapper)
If you are running this on a Linux server via `cron` without a display, use the provided Python wrapper which handles X11/dbus environment variables:
```bash
python3 wrapper.py
```

## How It Works Under the Hood
1. Injects the provided cookies to bypass login walls.
2. Navigates to `x.com/home`.
3. Scrolls down 3 times (800px each) and pauses to trigger Twitter's backend fetch.
4. Jumps to the top to trigger the `div[role="button"]` ("Show X posts").
5. Clicks the banner to inject new tweets into the DOM.
6. Parses `article[data-testid="tweet"]`, extracting Author and Tweet Text.
7. Scrolls repeatedly to gather 35+ unique tweets.

## License
MIT
