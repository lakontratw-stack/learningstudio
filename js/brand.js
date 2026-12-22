(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 品牌與版本：產品名稱、版本、營運者資料都集中在這裡。
  // 改名或更新版本後，執行 `node tools/build.cjs`，網頁 App 的名稱（manifest）與離線快取會一起更新。
  // 〔〕括起來的欄位是上市前要填的資料，填好之前會照原樣顯示在「關於」與條款頁。
  L.Brand = Object.freeze({
    name: "Learning Studio", // 產品名稱（上市前請先確認商標）
    edition: "家庭版",
    shortName: "Learning Studio", // 加到主畫面時顯示的短名稱
    tagline: "陪孩子把理解，變成自己的話",
    description:
      "給家庭用的學習工具：家長把課本、講義整理成課程和單字本，孩子一次學一個概念、每天練單字。資料只存在自己的裝置。",
    version: "1.0.0",
    releaseDate: "2026-09-30",
    operator: "〔營運者名稱〕", // 公司或個人名稱
    email: "〔客服信箱〕",
    website: "〔官方網站〕",
    legalUpdated: "2026-12-10", // 隱私權政策與使用條款的最後更新日
    themeColor: "#f6f2e8",
    backgroundColor: "#f6f2e8",
  });
})(typeof window !== "undefined" ? window : globalThis);
