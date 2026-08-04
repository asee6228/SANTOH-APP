/* 삼통 사내 앱 — 최소 서비스워커
   목적: PWA 설치 가능성(installability) 요건 충족.
   앱 셸(index.html, manifest, icon)만 캐시하고, 업무 도구(tools/)와
   알림장 API 호출은 항상 네트워크에서 최신 상태로 가져옵니다. */

const CACHE_NAME = 'santoh-app-shell-v1';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 앱 셸(같은 origin, 루트 파일)만 캐시 우선 전략 사용
  const isAppShell = url.origin === self.location.origin &&
    (url.pathname.endsWith('/') || APP_SHELL.some((p) => url.pathname.endsWith(p.replace('./', '/'))));

  if (isAppShell) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        const resClone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
        return res;
      }).catch(() => cached))
    );
  }
  // 그 외(tools/*.html, Apps Script API 등)는 항상 네트워크에서 직접 가져옴 (캐시하지 않음)
});
