# Developers

This document describes how to run, build, and deploy Klosis.

## Prerequisites

- Node.js 20+ (recommended)
- npm

## Install

```bash
npm install
```

## Run Locally

```bash
npm run dev
```

- Vite dev server starts with COOP/COEP headers enabled from `vite.config.js`.
- Open the URL shown by Vite (typically `http://localhost:5173/`).

## Build

```bash
npm run build
```

Output is written to `dist/`.

## Preview Production Build Locally

```bash
npm run preview
```

## Deploy

Klosis is a static app. Deploy the contents of `dist/` to your web server.

### Subpath Deployments

`vite.config.js` uses `base: "./"`, so the app can be hosted from a subpath (for example `/klosis/`) without rewriting asset URLs to root.

### Required Headers For Multi-Threaded WASM

To enable multi-threaded WASM (and avoid falling back to one thread), serve:

- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`

Recommended:

- `Origin-Agent-Cluster: ?1`

Nginx example:

```nginx
location /klosis/ {
    try_files $uri $uri/ /klosis/index.html;

    add_header Cross-Origin-Opener-Policy "same-origin" always;
    add_header Cross-Origin-Embedder-Policy "require-corp" always;
    add_header Origin-Agent-Cluster "?1" always;
}
```

You can verify in browser devtools:

```js
window.crossOriginIsolated
```

It should be `true`.

### Other Deployment Notes

- Serve `.wasm` with the correct MIME type (`application/wasm`).
- Service worker registration is enabled in production mode.
- Use HTTPS in production for best browser compatibility.

## Key Project Files

- `src/main.js`: main application logic (import, embedding, search, rendering).
- `src/styles.css`: UI styles.
- `index.html`: app shell.
- `src/ort/`: vendored ONNX Runtime Web WASM artifacts.
- `src/vendor/latkerlo-jvotci.js`: vendored rafsi/lujvo analysis code.

## Vendored Dependencies In Repo

- `src/vendor/latkerlo-jvotci.js` and `src/vendor/latkerlo-jvotci/docs/*`
  - Source: [https://github.com/latkerlo/latkerlo-jvotci](https://github.com/latkerlo/latkerlo-jvotci)
- `src/ort/ort-wasm-simd-threaded.jsep.mjs`
- `src/ort/ort-wasm-simd-threaded.jsep.wasm`
  - Source package: `onnxruntime-web` (via `@huggingface/transformers`)

When updating vendored code, also update `LICENSE.md` notices if needed.
