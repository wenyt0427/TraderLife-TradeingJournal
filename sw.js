
const CACHE_NAME = 'traderlife-cache-v4';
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

// 激活時清理舊快取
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

// 攔截請求
self.addEventListener('fetch', (event) => {
  // 針對導航請求 (Navigate) 特別處理，解決 SPA 刷新 404
  if (event.request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          // 先嘗試網路請求
          const networkResponse = await fetch(event.request);
          if (networkResponse.ok) return networkResponse;
          throw new Error('Network returned 404 or other error');
        } catch (error) {
          // 網路失敗或 404，返回快取的 index.html
          const cache = await caches.open(CACHE_NAME);
          const cachedResponse = await cache.match('./index.html') || await cache.match('index.html');
          return cachedResponse || new Response('App Offline and no cache found.', { status: 404 });
        }
      })()
    );
    return;
  }

  // 一般資源採用 Cache-first 策略
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request).catch(() => {
        // 如果是圖片請求失敗，可以返回一個預設占位圖
        if (event.request.destination === 'image') {
          return caches.match('https://raw.githubusercontent.com/wenyt0427/wennnn/main/Gemini_Generated_Image_dl62h6dl62h6dl62%20(1)%20(1)%20(2).png');
        }
      });
    })
  );
});
