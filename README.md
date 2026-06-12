<div align="center">
  <img src="assets/icons/icon128.png" alt="Trackit Logo" width="128" height="128">
  <h1>Trackit</h1>
  <p><strong>Track your browsing habits, set productivity goals, and improve your focus   - all without AI.</strong></p>
</div>

---

## Overview

**Trackit** is a powerful yet lightweight browser extension designed to help you regain control over your digital life. With a sophisticated, minimal, and high-contrast dark aesthetic, it seamlessly blends into your workflow.

By keeping track of where your time goes, setting concrete goals, and enabling focus sessions, Trackit empowers you to make mindful decisions about your web usage.

## Features

- **Comprehensive Dashboard:** Visualize your browsing habits with beautiful, easy-to-read charts.
- **Productivity Goals:** Set targets for your daily browsing and monitor your progress.
- **Focus Mode:** Block out distractions and stay locked in on what matters.
- **Premium Dark Aesthetic:** A sleek, monochrome dark mode designed for focus and minimal eye strain.
- **100% Privacy-First:** Everything stays on your device. No cloud syncing, no AI data harvesting. Your data is yours.

## Installation

### Chrome / Edge / Brave (Developer Mode)
1. Clone or download this repository to your local machine.
2. Open your browser and navigate to `chrome://extensions/` (or `edge://extensions/`).
3. Enable **"Developer mode"** in the top right corner.
4. Click on **"Load unpacked"** and select the `Trackit` directory.
5. Pin the extension to your toolbar for easy access!

## Project Structure

```text
Trackit/
├── assets/          # Icons and images
├── dashboard/       # Main dashboard application (HTML/JS/CSS)
├── lib/             # Core logic (charts, focus mode, storage)
├── popup/           # Extension popup interface
├── styles/          # Global and component-specific CSS
├── background.js    # Service worker for tracking and alarms
└── manifest.json    # Extension configuration
```

## Tech Stack
- **Vanilla JavaScript** (ES6 Modules)
- **HTML5 & Vanilla CSS**
- **Chrome Extensions API** (Manifest V3)

## Privacy Policy
Trackit was built with privacy as a core principle. It operates entirely locally utilizing your browser's local storage. We do not track you, we do not sell your data, and we do not use AI to process your browsing habits.


## License
[MIT License](LICENSE)
