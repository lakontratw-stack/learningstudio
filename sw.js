// 此檔由 tools/build.cjs 產生，請勿手動修改。改了程式或內容後，執行 node tools/build.cjs。
// 離線快取：安裝時一次存下這個版本的所有檔案；有新版本時先存好等著，頁面說可以了才換上（剛打開、還沒開始用的時候，或是按「立即更新」）。
"use strict";
const VERSION = "1.0.0-4d58ef7c1c";
// 快取名稱帶上 App 的網址範圍：同一個網站放了兩份 App（例如 /app/ 與 /staging/）時，互不刪除對方的快取。
const PREFIX = "learning-studio:" + self.registration.scope + ":";
const CACHE = PREFIX + VERSION;
// 錄好的語音（audio/）：檔案多，不在安裝時一次存下；播過一次就存起來，換版本也不必重新下載。
const AUDIO = "learning-studio-audio:" + self.registration.scope;
// 看圖猜字的內建圖片（pics/）：也是用到才存。網址帶圖的內容雜湊（?v=…），圖換了就存新的、刪掉舊的。
const PICS = "learning-studio-pics:" + self.registration.scope;
// 立體便利商店的貼圖和算好的光（shop/）：走進店裡才下載、存起來，網址帶全部檔案的雜湊。
// 寫字練習的筆順（strokes/）：最前面兩包（一到六年級的字）安裝時就存下；其他的用到才存，和圖片放在一起，網址也帶內容雜湊。
const PRECACHE = [
  "./index.html",
  "./manifest.webmanifest",
  "./icons/favicon-32.png",
  "./icons/icon.svg",
  "./icons/apple-touch-icon.png",
  "./css/app.css",
  "./css/learn.css",
  "./css/play.css",
  "./css/town.css",
  "./css/teach.css",
  "./css/story.css",
  "./css/shishuo.css",
  "./css/weeks.css",
  "./css/shop.css",
  "./css/shop-work.css",
  "./css/field.css",
  "./css/paper.css",
  "./css/today.css",
  "./css/word-test.css",
  "./css/joy.css",
  "./css/voices.css",
  "./css/weather.css",
  "./css/math-room.css",
  "./css/town-knock.css",
  "./css/town-glass.css",
  "./css/look.css",
  "./css/cloud.css",
  "./css/unit-bench.css",
  "./css/more.css",
  "./js/trial.js",
  "./js/brand.js",
  "./js/validator.js",
  "./js/visual.js",
  "./js/storage.js",
  "./js/checkpoint-engine.js",
  "./js/course-engine.js",
  "./js/quiz-engine.js",
  "./js/feynman-engine.js",
  "./js/prompt-engine.js",
  "./js/demo-course.js",
  "./js/router.js",
  "./js/door.js",
  "./js/course-report.js",
  "./js/teacher-editor.js",
  "./js/html-export.js",
  "./js/profiles.js",
  "./js/vocab-engine.js",
  "./js/vocab-export.js",
  "./js/demo-vocab.js",
  "./js/trial-data.js",
  "./js/daily-bank.js",
  "./js/english.js",
  "./js/daily-engine.js",
  "./js/today.js",
  "./js/speak-log.js",
  "./js/stamps.js",
  "./js/tiny-lm.js",
  "./js/word-map.js",
  "./js/ai-tour.js",
  "./js/word-test.js",
  "./js/word-test-ui.js",
  "./js/games.js",
  "./js/brain.js",
  "./js/mathlab-data.js",
  "./js/mathplus-data.js",
  "./js/mathplus-help.js",
  "./js/mathlab.js",
  "./js/mathlab-art.js",
  "./js/pics.js",
  "./js/pics-manifest.js",
  "./js/cheer.js",
  "./js/joy.js",
  "./js/exam.js",
  "./js/exam-pack.js",
  "./js/packs.js",
  "./js/sky-data.js",
  "./js/film.js",
  "./js/film-sky.js",
  "./js/film-burn.js",
  "./js/land-data.js",
  "./js/film-land.js",
  "./js/film-book.js",
  "./js/listen.js",
  "./js/week-report.js",
  "./js/parent-lock.js",
  "./js/pwa.js",
  "./js/ai.js",
  "./js/legal.js",
  "./js/local-files.js",
  "./js/typeset.js",
  "./js/shadow.js",
  "./js/audio-manifest.js",
  "./js/voice.js",
  "./js/hear.js",
  "./js/mic-check.js",
  "./js/look.js",
  "./js/art.js",
  "./js/sfx.js",
  "./js/voices.js",
  "./js/voices-ui.js",
  "./js/zhuyin-data.js",
  "./js/zhuyin.js",
  "./js/read.js",
  "./js/scratch.js",
  "./js/dictate.js",
  "./js/remind.js",
  "./js/write-index.js",
  "./js/write-sets.js",
  "./js/write.js",
  "./js/write-ui.js",
  "./js/units.js",
  "./js/units-12.js",
  "./js/units-34.js",
  "./js/units-56.js",
  "./js/units-2.js",
  "./js/units-5.js",
  "./js/units-scenes.js",
  "./js/units-scenes-2.js",
  "./js/units-scenes-5.js",
  "./js/unit-stage.js",
  "./js/unit-shows.js",
  "./js/unit-bench.js",
  "./js/teach.js",
  "./js/teach-12.js",
  "./js/teach-34.js",
  "./js/teach-56.js",
  "./js/teach-more.js",
  "./js/teach-ui.js",
  "./js/units-ui.js",
  "./js/kid-pics.js",
  "./js/tots-data.js",
  "./js/tots.js",
  "./js/tots-ui.js",
  "./js/town-art.js",
  "./js/town-art-2.js",
  "./js/town-data.js",
  "./js/weather.js",
  "./js/weather-ui.js",
  "./js/math-room-data.js",
  "./js/math-room.js",
  "./js/math-room-ui.js",
  "./js/town.js",
  "./js/town-park.js",
  "./js/town-3d.js",
  "./js/town-knock.js",
  "./js/town-glass.js",
  "./js/town-ui.js",
  "./js/town-sky.js",
  "./js/school-ui.js",
  "./js/word-tree.js",
  "./js/word-sea.js",
  "./js/brain-wheel.js",
  "./js/play-art.js",
  "./js/story-art.js",
  "./js/stories.js",
  "./js/stories-12.js",
  "./js/stories-34.js",
  "./js/stories-56.js",
  "./js/shishuo-index.js",
  "./js/story-ui.js",
  "./js/story-art-2.js",
  "./js/story-art-3.js",
  "./js/story-art-4.js",
  "./js/shishuo-lands.js",
  "./js/shishuo-ui.js",
  "./js/tots-cards.js",
  "./js/tots-weeks.js",
  "./js/tots-books.js",
  "./js/tots-books-2.js",
  "./js/tots-books-3.js",
  "./js/tots-scenes.js",
  "./js/tots-weeks-ui.js",
  "./js/tots-make.js",
  "./js/shop-files.js",
  "./js/shop-ui.js",
  "./js/shop-work.js",
  "./js/shop-work-art.js",
  "./js/shop-work-flat.js",
  "./js/shop-work-ui.js",
  "./js/field.js",
  "./js/field-ui.js",
  "./js/more.js",
  "./js/merge.js",
  "./js/sync.js",
  "./js/cloud-config.js",
  "./js/cloud.js",
  "./js/cloud-ui.js",
  "./js/trial-play.js",
  "./js/app.js",
  "./fonts/studio-serif-tc-ext.woff2",
  "./fonts/studio-serif-tc.woff2",
  "./fonts/studio-serif-latin.woff2",
  "./fonts/studio-serif-tc-more.woff2",
  "./icons/film-sky.webp",
  "./icons/film-land.webp",
  "./fonts/zhuyin.woff2",
  "./js/lab3d/bench.webp",
  "./js/lab3d/panes.webp",
  "./js/lab3d/fine.webp",
  "./js/lab3d/pics/pen.webp",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./css/lab-bench-pages.css",
  "./css/lab-bench.css",
  "./css/mathlab-skin.css",
  "./css/mathplus.css",
  "./css/steps.css",
  "./fonts/studio-chalk.woff2",
  "./js/lab-bench-pages.js",
  "./js/lab-bench.js",
  "./js/lab3d.js",
  "./js/lab3d/corner.webp",
  "./js/lab3d/grain.webp",
  "./js/lab3d/pics/g1.webp",
  "./js/lab3d/pics/g2.webp",
  "./js/lab3d/pics/g3.webp",
  "./js/lab3d/pics/g4.webp",
  "./js/lab3d/pics/g5.webp",
  "./js/lab3d/pics/g6.webp",
  "./js/lab3d/pics/u1.webp",
  "./js/lab3d/pics/u2.webp",
  "./js/lab3d/pics/u3.webp",
  "./js/lab3d/pics/u4.webp",
  "./js/lab3d/pics/u5.webp",
  "./js/lab3d/pics/u6.webp",
  "./js/lab3d/room.webp",
  "./js/lab3d/seal.webp",
  "./js/lab3d/st-flag.webp",
  "./js/lab3d/st-say.webp",
  "./js/lab3d/st-stones.webp",
  "./js/lab3d/st-water.webp",
  "./js/lab3d/stamp.webp",
  "./js/math-room/tall-air.webp",
  "./js/math-room/tall-e.webp",
  "./js/math-room/tall-glow.webp",
  "./js/math-room/tall-h.webp",
  "./js/math-room/tall-id.webp",
  "./js/math-room/tall-l.webp",
  "./js/math-room/tall-p.webp",
  "./js/math-room/tall-s.webp",
  "./js/math-room/tall-w.webp",
  "./js/math-room/tall-z.webp",
  "./js/math-room/wide-air.webp",
  "./js/math-room/wide-d.webp",
  "./js/math-room/wide-e.webp",
  "./js/math-room/wide-glow.webp",
  "./js/math-room/wide-h.webp",
  "./js/math-room/wide-id.webp",
  "./js/math-room/wide-l.webp",
  "./js/math-room/wide-p.webp",
  "./js/math-room/wide-s.webp",
  "./js/math-room/wide-w.webp",
  "./js/math-room/wide-z.webp",
  "./js/mathplus/art/g1-shape.webp",
  "./js/mathplus/art/g4-cube.webp",
  "./js/mathplus/art/g5-capacity.webp",
  "./js/mathplus/art/g5-surface.webp",
  "./js/mathplus/art/g5-volume.webp",
  "./js/mathplus/art/g6-prism.webp",
  "./js/mathplus/art/solids.webp",
  "./js/mathplus/art/sphere.webp",
  "./js/mathplus/engine.js",
  "./js/mathplus/g1.js",
  "./js/mathplus/g2.js",
  "./js/mathplus/g3.js",
  "./js/mathplus/g4.js",
  "./js/mathplus/g5.js",
  "./js/mathplus/g6.js",
  "./js/mathplus/kit3d.js",
  "./js/mathplus/lab.html",
  "./js/mathplus/quiz.html",
  "./js/mathplus/solids.js",
  "./js/mathplus/start.js",
  "./js/steps.js",
  "./js/steps/all.js",
  "./mathlab/LICENSE.txt",
  "./mathlab/app.js",
  "./mathlab/area-quiz.html",
  "./mathlab/area.html",
  "./mathlab/area.js",
  "./mathlab/arithmetic-lab-quiz.html",
  "./mathlab/arithmetic-lab.html",
  "./mathlab/arithmetic-lab.js",
  "./mathlab/capacity-quiz.html",
  "./mathlab/capacity.css",
  "./mathlab/capacity.html",
  "./mathlab/capacity.js",
  "./mathlab/circle.html",
  "./mathlab/clock-quiz.html",
  "./mathlab/clock.css",
  "./mathlab/clock.html",
  "./mathlab/clock.js",
  "./mathlab/common-factors-quiz.html",
  "./mathlab/common-factors.html",
  "./mathlab/common-factors.js",
  "./mathlab/common-multiples-quiz.html",
  "./mathlab/common-multiples.html",
  "./mathlab/factors-quiz.html",
  "./mathlab/factors.html",
  "./mathlab/fractions-quiz.html",
  "./mathlab/fractions.html",
  "./mathlab/fractions.js",
  "./mathlab/g3-angle-quiz.html",
  "./mathlab/g3-angle.html",
  "./mathlab/g3-area-quiz.html",
  "./mathlab/g3-area.html",
  "./mathlab/g3-fractions-quiz.html",
  "./mathlab/g3-fractions.html",
  "./mathlab/g3-millimeter-quiz.html",
  "./mathlab/g3-millimeter.html",
  "./mathlab/g3-volume-quiz.html",
  "./mathlab/g3-volume.html",
  "./mathlab/g4-angle-quiz.html",
  "./mathlab/g4-angle.html",
  "./mathlab/g4-area-quiz.html",
  "./mathlab/g4-area.html",
  "./mathlab/g4-charts-quiz.html",
  "./mathlab/g4-charts.html",
  "./mathlab/g4-rounding-quiz.html",
  "./mathlab/g4-rounding.html",
  "./mathlab/g4-triangle-quiz.html",
  "./mathlab/g4-triangle.html",
  "./mathlab/g6-circle-area-quiz.html",
  "./mathlab/g6-circle-area.html",
  "./mathlab/g6-fraction-quiz.html",
  "./mathlab/g6-fraction.html",
  "./mathlab/g6-gcd-quiz.html",
  "./mathlab/g6-gcd.html",
  "./mathlab/g6-perimeter-quiz.html",
  "./mathlab/g6-perimeter.html",
  "./mathlab/g6-ratio-quiz.html",
  "./mathlab/g6-ratio.html",
  "./mathlab/g6-scale-quiz.html",
  "./mathlab/g6-scale.html",
  "./mathlab/g6-speed-quiz.html",
  "./mathlab/g6-speed.html",
  "./mathlab/grade2-core.js",
  "./mathlab/grade2-quiz.css",
  "./mathlab/grade2-quiz.js",
  "./mathlab/grade3-core.js",
  "./mathlab/grade3-lab.js",
  "./mathlab/grade3-quiz.js",
  "./mathlab/grade3.css",
  "./mathlab/grade4-core.js",
  "./mathlab/grade4-lab.js",
  "./mathlab/grade4-quiz.js",
  "./mathlab/grade4.css",
  "./mathlab/grade6-core.js",
  "./mathlab/grade6-lab.js",
  "./mathlab/grade6-quiz.js",
  "./mathlab/grade6.css",
  "./mathlab/lab-quiz-core.js",
  "./mathlab/lab-quiz.css",
  "./mathlab/lab-quiz.js",
  "./mathlab/multiplication-quiz.html",
  "./mathlab/multiplication.css",
  "./mathlab/multiplication.html",
  "./mathlab/multiplication.js",
  "./mathlab/number-labs.css",
  "./mathlab/number-labs.js",
  "./mathlab/number-quiz.js",
  "./mathlab/polygon.css",
  "./mathlab/polygon.html",
  "./mathlab/polygon.js",
  "./mathlab/portal.css",
  "./mathlab/portal.js",
  "./mathlab/quiz-core.js",
  "./mathlab/quiz.css",
  "./mathlab/quiz.html",
  "./mathlab/quiz.js",
  "./mathlab/site-feedback.js",
  "./mathlab/site-shell.css",
  "./mathlab/site-shell.js",
  "./mathlab/solids-quiz.html",
  "./mathlab/solids.html",
  "./mathlab/solids.js",
  "./mathlab/sphere-quiz.html",
  "./mathlab/sphere.html",
  "./mathlab/sphere.js",
  "./mathlab/style.css",
  "./mathlab/symmetry-quiz.html",
  "./mathlab/symmetry.html",
  "./mathlab/symmetry.js",
  "./mathlab/triangle-core.js",
  "./mathlab/triangle-quiz-core.js",
  "./mathlab/triangle-quiz.css",
  "./mathlab/triangle-quiz.html",
  "./mathlab/triangle-quiz.js",
  "./mathlab/triangle.css",
  "./mathlab/triangle.html",
  "./mathlab/triangle.js",
  "./mathlab/visual-labs.css",
  "./mathlab/visual-labs.js",
  "./mathlab/weight-quiz.html",
  "./mathlab/weight.css",
  "./mathlab/weight.html",
  "./mathlab/weight.js",
  "./strokes/s01.js",
  "./strokes/s02.js",
  "./js/shishuo/01.js",
  "./js/shishuo/02.js",
  "./js/shishuo/03.js",
  "./js/shishuo/04.js",
  "./js/shishuo/05.js",
  "./js/shishuo/06.js",
  "./js/shishuo/07.js",
  "./js/shishuo/08.js",
  "./js/shishuo/09.js",
  "./js/shishuo/10.js",
  "./js/music/all.js",
  "./js/music/piano.mp3",
  "./js/music/drum.mp3",
  "./js/world3d.js",
  "./js/solid-pics.js",
  "./js/town-ao.js",
  "./js/vendor/firebase.js"
];
// 這個版本的安全規則（和 dist/_headers 一樣）
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self' https://api.open-meteo.com https://generativelanguage.googleapis.com https://api.openai.com https://api.anthropic.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebasedatabase.app wss://*.firebasedatabase.app; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'";
// 本機伺服器可能是更新前就開著的，送出來的首頁帶著舊的規則（例如還不准連到自動同步的資料庫）。
// 首頁存下來以後會一直用，所以規則和這個版本不一樣時，換成這個版本的。主機沒有送規則（例如 GitHub Pages）就不動。
function freshRules(cache) {
  return cache.match("./index.html").then((res) => {
    const had = res && res.headers.get("Content-Security-Policy");
    if (!had || had === CSP) return;
    const headers = new Headers(res.headers);
    headers.set("Content-Security-Policy", CSP);
    headers.delete("Content-Encoding");
    headers.delete("Content-Length");
    return res.blob().then((body) => cache.put("./index.html", new Response(body, { status: 200, headers })));
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" }))).then(() => freshRules(cache)),
      ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                (key.startsWith(PREFIX) && key !== CACHE) ||
                /^learning-studio-[0-9]/.test(key), // 早期測試版的快取名稱
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    const scope = new URL(self.registration.scope).pathname;
    // 數學實驗室的網頁（在 App 的框框裡打開）：用這個版本存下來的，離線也能用
    if (url.pathname.startsWith(scope + "mathlab/") || url.pathname.startsWith(scope + "js/mathplus/")) {
      event.respondWith(
        caches
          .match(request, { cacheName: CACHE, ignoreSearch: true })
          .then((hit) => hit || fetch(request)),
      );
      return;
    }
    // 開啟 App 首頁時用快取裡的 index.html（離線也能開）；其他頁面照常連線。
    if (url.pathname !== scope && url.pathname !== scope + "index.html") return;
    event.respondWith(
      caches
        .match("./index.html", { cacheName: CACHE })
        .then((hit) => hit || fetch(request)),
    );
    return;
  }
  // 音檔：先找存起來的，沒有才連網（只存完整的檔案；瀏覽器要求部分內容時直接連網）
  if (new RegExp("/audio/en/[0-9a-f]{8}[.](?:mp3|m4a|ogg|wav)$").test(url.pathname)) {
    if (request.headers.has("range")) return;
    event.respondWith(
      caches.open(AUDIO).then((cache) =>
        cache.match(request, { ignoreSearch: true }).then(
          (hit) =>
            hit ||
            fetch(request).then((res) => {
              if (res.status === 200) cache.put(request, res.clone());
              return res;
            }),
        ),
      ),
    );
    return;
  }
  // 內建的圖、筆順：先找存起來的（網址要完全一樣），沒有才連網，存好以後刪掉同一個檔案的舊版本
  if (new RegExp("/(?:pics/[a-z]{3,12}[.]jpg|strokes/s[0-9]{2}[.]js|shop/[a-z0-9_]{3,12}[.](?:webp|bin))$").test(url.pathname)) {
    event.respondWith(
      Promise.all([caches.open(PICS), caches.match(request, { cacheName: CACHE, ignoreSearch: true })]).then(([cache, own]) =>
        own || cache.match(request).then(
          (hit) =>
            hit ||
            fetch(request).then((res) => {
              if (res.status === 200)
                cache.put(request, res.clone()).then(() =>
                  cache.keys().then((keys) =>
                    Promise.all(
                      keys
                        .filter((k) => k.url !== request.url && new URL(k.url).pathname === url.pathname)
                        .map((k) => cache.delete(k)),
                    ),
                  ),
                );
              return res;
            }),
        ),
      ),
    );
    return;
  }
  event.respondWith(
    caches
      .match(request, { cacheName: CACHE, ignoreSearch: true })
      .then((hit) => hit || fetch(request)),
  );
});
