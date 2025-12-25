
const CACHE_NAME = 'traderlife-cache-v5';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap'
];

// 安裝時快取資源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('SW: Pre-caching app shell');
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// 激活時清理舊快取，確保新版本生效
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('SW: Clearing old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// 攔截請求：採用「網路優先，失敗則回退到快取/index.html」的策略
self.addEventListener('fetch', (event) => {
  // 針對頁面導航請求 (例如：重新整理或從主螢幕點開)
  if (event.request.mode === 'navigate' || (event.request.method === 'GET' && event.request.headers.get('accept').includes('text/html'))) {
    event.respondWith(
      fetch(event.request).catch(() => {
        // 如果網路不通，返回快取中的 index.html
        return caches.match('./index.html') || caches.match('index.html');
      })
    );
    return;
  }

  // 一般資源：採用「快取優先，失敗則嘗試網路」
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request).then((networkResponse) => {
        // 動態快取成功請求的資源（例如：esm.sh 的模組）
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => {
        // 如果是圖片請求失敗，返回預設 Logo
        if (event.request.destination === 'image') {
          return caches.match('https://raw.githubusercontent.com/wenyt0427/wennnn/main/Gemini_Generated_Image_dl62h6dl62h6dl62%20(1)%20(1)%20(2).png');
        }
      });
    })
  );
});
