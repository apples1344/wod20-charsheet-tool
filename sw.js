const CACHE_NAME = 'wod20-sheet-fd7d7f9422';
const CORE_ASSETS = [
  './',
  './index.html'
];
const OPTIONAL_ASSETS = [
  './dice3d.html',
  './storyteller.html',
  './assets/js/identity.js',
  './assets/js/sense.js',
  './assets/js/place.js',
  './assets/js/concept.js',
  './assets/js/skills.js',
  './assets/js/skill-picker.js',
  './assets/js/paths.js',
  './assets/js/starters.js',
  './assets/js/people.js',
  './assets/js/names.js',
  './assets/js/suggest.js',
  './assets/js/finish.js',
  './assets/js/ask.js',
  './assets/js/easy.js',
  './assets/js/lists.js',
  './assets/js/find-roll.js',
  './assets/js/steps.js',
  './assets/js/order.js',
  './assets/js/seal.js',
  './assets/js/dice-designs.js',
  './assets/js/dice-physics.js',
  './assets/js/dice-throw.js',
  './assets/js/starting.js',
  './assets/js/course.js',
  './assets/js/words.js',
  './assets/js/fill.js',

  './manifest.json',
  './assets/css/style.css',
  './assets/css/refresh.css',
  './assets/css/materials.css',
  './assets/css/print.css',
  './assets/css/print-game.css',
  './assets/css/dice3d.css',
  './assets/css/storyteller.css',
  './assets/js/app.js',
  './assets/js/rules.js',
  './assets/js/attack-choice.js',
  './assets/js/situation.js',
  './assets/js/guide.js',
  './assets/js/dot-scale.js',
  './assets/js/dice.js', './assets/js/d10.js',
  './assets/js/dice3d.js',
  './assets/js/dice3d-page.js',
  './assets/js/creation.js',
  './assets/js/human.js', './assets/js/explain.js', './assets/js/explain-ui.js', './assets/js/avrae.js', './assets/js/avrae-ui.js', './assets/js/owlbear-ui.js', './assets/js/owlbear-link.js', './assets/js/window-link.js', './assets/js/tools.js',
  './assets/js/extras.js',
  './assets/js/print-prep.js',
  './assets/js/quickstart.js',
  './assets/js/glossary.js',
  './assets/js/hints.js',
  './assets/js/ux.js', './assets/js/play.js', './assets/js/saved-rolls.js',
  './assets/js/share-link.js', './assets/js/combat.js',
  './assets/js/common-rolls.js',
  './assets/js/vitals.js', './assets/js/actions.js', './assets/js/power-cards.js', './assets/js/buy.js',
  './assets/js/history.js', './assets/js/flow.js', './assets/js/fight.js', './assets/js/storyteller.js',
  './assets/js/hydrate.js', './assets/js/tidy.js', './assets/js/session.js', './assets/js/addons.js',
  './assets/js/import-guard.js',
  './assets/js/share-codec.js',
  './assets/js/sampleCharacters.js',
  './assets/img/dark_pack_logo.png',
  './assets/img/back-changeling.webp',
  './assets/img/back-mage.webp',
  './assets/img/back-mortal.webp',
  './assets/img/skyline.webp',
  './assets/img/dice-designs.webp',
  './assets/img/back-vampire.webp',
  './assets/img/back-werewolf.webp',
  './assets/img/back-wraith.webp',
  './assets/img/icon-192.png',
  './assets/img/icon-512.png',
  './assets/img/icon-maskable-512.png'
];

// A new version waits until the page asks it to take over (the page shows "Reload"),
// so an open sheet is never swapped out mid-edit.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_ASSETS);
      await Promise.allSettled(OPTIONAL_ASSETS.map((url) => cache.add(url)));
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k.startsWith('wod20-sheet-')).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Stale-while-revalidate for same-origin GETs: answer from cache at once,
// refresh the cached copy in the background. Pages fall back to index.html offline.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/owlbear/')) return; // the roller for Owlbear Rodeo is always loaded fresh

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
    const network = fetch(req).then((response) => {
      if (response && response.status === 200 && response.type === 'basic') {
        cache.put(req, response.clone());
      }
      return response;
    });
    if (cached) {
      event.waitUntil(network.catch(() => {}));
      return cached;
    }
    try {
      return await network;
    } catch (e) {
      if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
