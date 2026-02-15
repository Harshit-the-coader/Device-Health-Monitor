# Device Health Scanner

A web application that scans your smartphone (or any device) and predicts its health score using available browser Web APIs.

## Features

- **Battery health** – Charge level, charging status
- **Memory (RAM)** – Device memory when supported
- **Storage** – Usage and available space
- **CPU** – Core count
- **Screen** – Resolution and pixel density
- **Connection** – Network type and quality

The app calculates an overall **health score (0–100)** and provides recommendations to improve device performance.

## How to Use

1. Open `index.html` in a web browser.
2. For best results, open it **on your smartphone** in a mobile browser (Chrome, Safari, Firefox, etc.).
3. Tap **Scan My Device**.
4. Review your health score, metrics, and recommendations.

## HTTPS Requirement

Some features (Battery API, Device Memory API, Storage API) require a **secure context** (HTTPS). For full scanning:

- Use a local HTTPS server, or
- Host the app on a site with HTTPS (e.g. GitHub Pages, Netlify)

To run locally with HTTPS, you can use a simple server like [live-server](https://www.npmjs.com/package/live-server) with HTTPS or [http-server](https://www.npmjs.com/package/http-server) with `--ssl`.

## Privacy

All processing happens in your browser. No data is sent to any server.

## Browser Support

Works in modern browsers that support:

- Battery Status API (`navigator.getBattery`)
- Device Memory API (`navigator.deviceMemory`)
- Storage Estimate API (`navigator.storage.estimate`)
- Connection API (`navigator.connection`)

Some APIs are unavailable in certain browsers or without HTTPS; the app will still run and show available metrics.
