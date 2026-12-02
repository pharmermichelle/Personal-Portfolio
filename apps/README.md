# Portfolio events and feedback app

Use Node.js 22 or newer and run these commands from this directory.

```sh
npm ci
npm run build
npm start
```

The build is written to `build/`. The app is separate from the static portfolio
and is absent from the root static site's build path. A standalone host for
this app needs a fallback to `index.html` for browser-router URLs.

React Router 7 uses the `react-router/dom` package export. The old webpack 4
bundle could not resolve that export and relied on an older OpenSSL hash API.
React Scripts 5 uses webpack 5 and resolves the export on current Node.
