# The PWA is manifest-only, with no service worker

Installability comes from `public/manifest.webmanifest` and `index.html` links. There is no service worker, so the app has no offline cache. Adding one would change caching and update behavior for every deployment.
