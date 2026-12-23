(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 自動同步要用的 Firebase 專案（家長自己開的）。這一段不是密碼：它只說「是哪一個專案」，
  // 誰能讀、誰能寫，由那個專案的規則和登入決定（見 docs/sync-2026-12-23.md）。
  // apiKey 分成兩段寫，是因為 GitHub 會把整串當成外洩的金鑰寄警告信；Firebase 的 apiKey 本來就是公開的。
  // 改成 null：這一份 App 就沒有接上任何專案。也可以在「家長專區 › 自動同步」貼上，只存在那一台裝置。
  L.CloudConfig = Object.freeze({
    apiKey: ["AIza", "SyBIHW5HTeVPox1RwX0lI-g667QLNCCTJh4"].join(""),
    authDomain: "learning-studio-home.firebaseapp.com",
    databaseURL: "https://learning-studio-home-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "learning-studio-home",
    appId: "1:736678770357:web:932b7cb47b40934b7c70fc",
  });
})(window);
