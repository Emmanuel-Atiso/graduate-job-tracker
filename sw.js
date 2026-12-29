// Keeps a copy of the app's files so it opens without internet.
// It uses the newest file when online and the saved copy when offline.
const CACHE = 'job-tracker-5';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'capture.js', 'help.js', 'privacy.html', 'support.html',
  'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(
    names.filter(name => name.startsWith('job-tracker-') && name !== CACHE).map(name => caches.delete(name)))));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;

  // On Android, the installed app appears in the phone's Share menu. Move the
  // shared details after "#" so they stay on the phone, then open the form.
  const address = new URL(event.request.url);
  if (address.pathname.endsWith('/share')) {
    const get = name => address.searchParams.get(name) || '';
    const link = get('url') || (get('text').match(/https?:\/\/\S+/) || [''])[0];
    const job = encodeURIComponent(JSON.stringify({ role: get('title'), link }));
    event.respondWith(Response.redirect(`${self.registration.scope}#add=${job}`));
    return;
  }

  event.respondWith(
    fetch(event.request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy)));
      }
      return response;
    }).catch(async () => (await caches.match(event.request)) || Response.error())
  );
});
