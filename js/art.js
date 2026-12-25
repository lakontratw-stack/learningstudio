(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 插畫與圖示：全部是內嵌的 SVG（不載入外部圖片，離線也能顯示）。
  // - icon(name)：線條圖示，顏色跟著文字色（currentColor）。
  // - mascot(pose)：吉祥物「說說」，一個會說話的對話框，代表「把理解變成自己的話」。
  // - doodle(name)：手繪感的底線、圈圈、星星等裝飾。

  // 24×24、2px 線條、圓角端點
  const ICONS = {
    home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
    book: '<path d="M12 6.5C10 5 7.5 4.5 4 4.8v13.4c3.5-.3 6 .2 8 1.8 2-1.6 4.5-2.1 8-1.8V4.8c-3.5-.3-6 .2-8 1.7Z"/><path d="M12 6.5V20"/>',
    cards: '<rect x="7" y="3.5" width="13" height="15" rx="2.5"/><path d="M4 7.5v10A3 3 0 0 0 7 20.5h9"/><path d="M11 9h5M11 12.5h3.5"/>',
    family: '<circle cx="8.5" cy="7.5" r="3"/><circle cx="16.5" cy="9.5" r="2.3"/><path d="M3 20c.4-4 2.6-6.3 5.5-6.3S13.6 16 14 20"/><path d="M14.6 15.2c.6-.8 1.2-1.1 1.9-1.1 2.2 0 3.9 1.9 4.2 5.9"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.5v2.5"/>',
    unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 7.6-1.8"/><path d="M12 14.5v2.5"/>',
    speaker: '<path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.3 6.6a7.6 7.6 0 0 1 0 10.8"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    arrow: '<path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5"/>',
    back: '<path d="M19 12H6M11 6.5 5.5 12l5.5 5.5"/>',
    chevron: '<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    sparkle: '<path d="M12 3.5c.6 4.3 2.2 5.9 6.5 6.5-4.3.6-5.9 2.2-6.5 6.5-.6-4.3-2.2-5.9-6.5-6.5 4.3-.6 5.9-2.2 6.5-6.5Z"/><path d="M18.5 15.5c.3 1.8 1 2.6 2.8 2.8-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.2 2.5-1 2.8-2.8Z"/>',
    star: '<path d="m12 4 2.4 5 5.4.7-4 3.8 1 5.4L12 16.3l-4.8 2.6 1-5.4-4-3.8 5.4-.7Z"/>',
    flame: '<path d="M12 21c-3.6 0-6-2.4-6-5.7 0-2.6 1.6-4.4 3-5.8.3 1.6 1.1 2.6 2.1 3 .1-3.4 1.6-6.2 4.4-8.5-.2 2.6.6 4.4 2 6 1.2 1.4 2.5 3 2.5 5.3 0 3.3-2.4 5.7-6 5.7Z"/><path d="M12 21c-1.5 0-2.5-1-2.5-2.4 0-1.3.9-2.2 2.3-3.4.3 1 .9 1.6 1.6 1.9.6.7 1.1 1.2 1.1 1.9 0 1.2-1 2-2.5 2Z"/>',
    tiles: '<rect x="2.5" y="6" width="9" height="11" rx="2"/><rect x="12.5" y="6" width="9" height="11" rx="2"/><path d="M5 14.5 7 8.5l2 6M5.7 12.6h2.6M15 8.5v6h2.2a1.6 1.6 0 0 0 0-3.2H15m0 0h1.8a1.4 1.4 0 0 0 0-2.8H15"/><path d="M5 20h14"/>',
    puzzle: '<path d="M5 6h4.2a2.6 2.6 0 0 1 5.2 0H19v4.6a2.6 2.6 0 0 1 0 5.2V20h-4.6a2.6 2.6 0 0 0-5.2 0H5v-4.2a2.6 2.6 0 0 0 0-5.2Z"/>',
    flip: '<rect x="3" y="7" width="11" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5"/><path d="m17 9 2 2-2 2"/>',
    image: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="10" r="1.7"/><path d="m21 15.5-4.5-4.5-8.5 8"/>',
    hanger: '<path d="M12 8.6V8c0-1.3 2.2-1.9 2.2-3.3a2.2 2.2 0 0 0-4.4 0"/><path d="M12 8.6 3.6 15.2c-1 .8-.4 2.4.9 2.4h15c1.3 0 1.9-1.6.9-2.4Z"/>',
    heart: '<path d="M12 20s-7.5-4.4-7.5-10.1A4.2 4.2 0 0 1 12 7.7a4.2 4.2 0 0 1 7.5 2.2C19.5 15.6 12 20 12 20Z"/>',
    medal: '<path d="M8 3.5h3l2 6M16 3.5h-3l-2 6"/><circle cx="12" cy="15" r="5.5"/><path d="m12 12.3 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3Z"/>',
    bulb: '<path d="M9 17.5h6M10 21h4"/><path d="M8.6 14.5C6.9 13.3 6 11.6 6 9.6a6 6 0 0 1 12 0c0 2-.9 3.7-2.6 4.9-.6.5-.9 1.1-.9 1.8v1.2h-5v-1.2c0-.7-.3-1.3-.9-1.8Z"/>',
    pencil: '<path d="M15.5 4.5l4 4L9 19H5v-4z"/><path d="M13.5 6.5l4 4"/>',
    chat: '<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17h-8l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5Z"/><path d="M8 10h8M8 13.2h5"/>',
    camera: '<path d="M4.5 8.5h3l1.6-2.5h5.8l1.6 2.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.4"/>',
    upload: '<path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9"/><path d="M4.5 15v3.5a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V15"/>',
    download: '<path d="M12 4.5v11M7.5 11l4.5 4.5 4.5-4.5"/><path d="M4.5 15v3.5a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V15"/>',
    trash: '<path d="M4.5 7h15M9.5 7V5h5v2M6.5 7l1 13h9l1-13"/>',
    more: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    flag: '<path d="M5.5 21V4.5"/><path d="M5.5 5c4-2 6.5 2 11.5 0v8.5c-5 2-7.5-2-11.5 0"/>',
    trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0z"/><path d="M8 6.5H5a3 3 0 0 0 3 4M16 6.5h3a3 3 0 0 1-3 4M12 13.5v3.5M8.5 20.5h7M9.5 17h5v3.5h-5z"/>',
    print: '<path d="M7 9V4.5h10V9"/><rect x="4.5" y="9" width="15" height="7.5" rx="1.5"/><path d="M7.5 14h9v6h-9z"/>',
    refresh: '<path d="M19.5 7.5A8 8 0 0 0 5 9.5M4.5 16.5A8 8 0 0 0 19 14.5"/><path d="M19.5 3.5v4h-4M4.5 20.5v-4h4"/>',
    shield: '<path d="M12 3.5 19 6v5.5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    gear: '<path d="M10.25 5.22 L10.24 2.97 L13.76 2.97 L13.75 5.22 L15.56 5.97 L17.14 4.37 L19.63 6.86 L18.03 8.44 L18.78 10.25 L21.03 10.24 L21.03 13.76 L18.78 13.75 L18.03 15.56 L19.63 17.14 L17.14 19.63 L15.56 18.03 L13.75 18.78 L13.76 21.03 L10.24 21.03 L10.25 18.78 L8.44 18.03 L6.86 19.63 L4.37 17.14 L5.97 15.56 L5.22 13.75 L2.97 13.76 L2.97 10.24 L5.22 10.25 L5.97 8.44 L4.37 6.86 L6.86 4.37 L8.44 5.97Z"/><circle cx="12" cy="12" r="3"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
    warning: '<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.5M12 17v.2"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    folder: '<path d="M3.5 7a1.5 1.5 0 0 1 1.5-1.5h4.5l2 2.5h7.5A1.5 1.5 0 0 1 20.5 9.5V17A1.5 1.5 0 0 1 19 18.5H5A1.5 1.5 0 0 1 3.5 17Z"/>',
    file: '<path d="M6.5 3.5h7l4 4V20a.5.5 0 0 1-.5.5H6.5A.5.5 0 0 1 6 20V4a.5.5 0 0 1 .5-.5Z"/><path d="M13.5 3.5v4h4"/>',
    edit: '<path d="M4.5 19.5h15"/><path d="M14.5 4.5l3 3-8 8H6.5v-3z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    eye: '<path d="M2.8 12S6 5.5 12 5.5 21.2 12 21.2 12 18 18.5 12 18.5 2.8 12 2.8 12Z"/><circle cx="12" cy="12" r="3"/>',
    hourglass: '<path d="M7 3.5h10M7 20.5h10M8 3.5c0 4.5 8 4.5 8 8.5s-8 4-8 8.5M16 3.5c0 4.5-8 4.5-8 8.5s8 4 8 8.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.1M12 19.1v2.1M4.9 4.9l1.5 1.5M17.6 17.6l1.5 1.5M2.8 12h2.1M19.1 12h2.1M4.9 19.1l1.5-1.5M17.6 6.4l1.5-1.5"/>',
    ear: '<path d="M7 9.5a5 5 0 0 1 10 0c0 3-2.4 3.9-3.1 6.1-.5 1.5-.8 3.9-3 3.9a3 3 0 0 1-2.9-2.6"/><path d="M10 9.8a2 2 0 0 1 4 0c0 1.2-1 1.6-1 2.6"/>',
    map: '<circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="17.5" r="2.5"/><path d="M8.4 6.8l7.2-.6M7.3 9.2l3.5 6M16.8 8.3l-3.5 7"/>',
    route: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18h6.3a3.5 3.5 0 0 0 0-7h-5a3.5 3.5 0 0 1 0-7h6.3"/>',
    key: '<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5 19.5 4M16 7.5l2.5 2.5M13.8 9.7l2 2"/>',
    save: '<path d="M5 4.5h11l3.5 3.5V19a.5.5 0 0 1-.5.5H5a.5.5 0 0 1-.5-.5V5a.5.5 0 0 1 .5-.5Z"/><path d="M8 4.5v4.5h7V4.5M8 19.5v-6h8v6"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5M9 20.5h6"/>',
    chart: '<path d="M4 20.5h16"/><rect x="5.5" y="11" width="3" height="6.5" rx=".8"/><rect x="10.5" y="6" width="3" height="11.5" rx=".8"/><rect x="15.5" y="13.5" width="3" height="4" rx=".8"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
    next: '<path d="m9.5 6.5 5.5 5.5-5.5 5.5"/>',
    pause: '<rect x="6.5" y="5.5" width="3.5" height="13" rx="1"/><rect x="14" y="5.5" width="3.5" height="13" rx="1"/>',
    skipback: '<path d="M6.5 5.5v13"/><path d="M18 6v12l-8.5-6z"/>',
    skipnext: '<path d="M17.5 5.5v13"/><path d="M6 6v12l8.5-6z"/>',
    car: '<path d="M4.5 16.5v-4l2-5.5h11l2 5.5v4"/><path d="M3.5 12.5h17"/><path d="M3.5 16.5h17v2h-17z"/><circle cx="7.5" cy="14.5" r=".6"/><circle cx="16.5" cy="14.5" r=".6"/>',
    headphones: '<path d="M4.5 15.5V12a7.5 7.5 0 0 1 15 0v3.5"/><rect x="3.5" y="14" width="4.5" height="6.5" rx="1.5"/><rect x="16" y="14" width="4.5" height="6.5" rx="1.5"/>',
    list: '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="4.5" cy="7" r=".6"/><circle cx="4.5" cy="12" r=".6"/><circle cx="4.5" cy="17" r=".6"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    leaf: '<path d="M5 19c0-8 5-13.5 14.5-14-.3 9.5-5.8 14.5-13.5 14.5"/><path d="M5 19 13 11"/>',
    moon: '<path d="M18.8 14.9A7.4 7.4 0 0 1 9.1 5.2a7.6 7.6 0 1 0 9.7 9.7Z"/>',
    backspace: '<path d="M9 5.5h10a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H9L3.5 12Z"/><path d="m11.5 9.5 5 5M16.5 9.5l-5 5"/>',
    robot: '<rect x="4.5" y="8" width="15" height="11.5" rx="3.5"/><path d="M12 8V5"/><circle cx="12" cy="3.6" r="1.3"/><path d="M9.3 12.6v1.3M14.7 12.6v1.3M10 16.6h4"/><path d="M2.5 12v3.5M21.5 12v3.5"/>',
    blocks: '<rect x="2.5" y="13" width="9" height="7.5" rx="1.5"/><rect x="12.5" y="13" width="9" height="7.5" rx="1.5"/><rect x="7.5" y="5.5" width="9" height="7.5" rx="1.5"/><path d="M10.5 5.5V4M13.5 5.5V4"/>',
    // 喜歡的事（js/profiles.js 的 INTEREST_IDEAS）
    dino: '<path d="M2.5 13.5c2 1.7 4 1.2 5.5-.6 1.3-1.6 2.6-2.4 5-2.4h2.3l1-4.2C16.6 4.9 17.6 4 19 4c1.3 0 2.2.8 2.2 1.8 0 .7-.5 1.2-1.2 1.2h-.9l-1.3 7c-.4 2.2-2.2 3.5-4.4 3.5H9c-2.6 0-4.8-1.4-6.5-4Z"/><path d="M8.5 17.5v2.5M12 17.5v2.5M15 17.5v2.5"/>',
    ball: '<circle cx="12" cy="12" r="8.5"/><path d="m12 8.7 3.1 2.3-1.2 3.7h-3.8L8.9 11z"/><path d="M12 8.7V3.5M15.1 11l4.9-1.6M13.9 14.7l3 4.2M10.1 14.7l-3 4.2M8.9 11 4 9.4"/>',
    basketball: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5v17"/><path d="M6 6c2.6 2.6 2.6 9.4 0 12M18 6c-2.6 2.6-2.6 9.4 0 12"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.3 0 2-.8 2-1.8 0-1.2-1-1.6-1-2.8 0-1 .8-1.7 1.8-1.7h2.3c2 0 3.4-1.5 3.4-3.5 0-4-3.8-7.2-8.5-7.2Z"/><circle cx="7.7" cy="11.5" r=".9"/><circle cx="9.3" cy="7.6" r=".9"/><circle cx="13.7" cy="7" r=".9"/><circle cx="16.9" cy="9.6" r=".9"/>',
    note: '<path d="M9 17.5V6.2l10-2.2v11.5"/><path d="M9 9.6l10-2.2"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
    rocket: '<path d="M12 2.8c2.9 2 4.3 5.3 4.3 8.9v4.6H7.7v-4.6c0-3.6 1.4-6.9 4.3-8.9Z"/><path d="M7.7 12.5 5 15.2v3.6l2.7-1.7M16.3 12.5l2.7 2.7v3.6l-2.7-1.7"/><circle cx="12" cy="9.8" r="1.6"/><path d="M10.4 19.2c.4 1.1.9 1.8 1.6 1.8s1.2-.7 1.6-1.8"/>',
    paw: '<path d="M12 12.3c-2.6 0-5 2.5-5 4.9 0 1.6 1.2 2.5 2.6 2.5 1 0 1.6-.5 2.4-.5s1.4.5 2.4.5c1.4 0 2.6-.9 2.6-2.5 0-2.4-2.4-4.9-5-4.9Z"/><ellipse cx="5.8" cy="10.6" rx="1.6" ry="2"/><ellipse cx="9.4" cy="6.4" rx="1.7" ry="2.2"/><ellipse cx="14.6" cy="6.4" rx="1.7" ry="2.2"/><ellipse cx="18.2" cy="10.6" rx="1.6" ry="2"/>',
    cupcake: '<path d="M6.3 12.5h11.4l-1.6 8H7.9z"/><path d="M10 12.5l.4 8M14 12.5l-.4 8"/><path d="M5.6 12.5c-1 0-1.6-.7-1.6-1.5 0-1.3 1.2-2.2 2.5-2 .5-2.4 2.7-4.1 5.5-4.1s5 1.7 5.5 4.1c1.3-.2 2.5.7 2.5 2 0 .8-.6 1.5-1.6 1.5"/><path d="M12 4.9c0-.9.5-1.6 1.4-1.9"/>',
    gamepad: '<path d="M7.2 7.5h9.6a4.2 4.2 0 0 1 4.1 4.8l-.6 3.8a2.6 2.6 0 0 1-4.7 1.1l-1.4-2.2H9.8l-1.4 2.2a2.6 2.6 0 0 1-4.7-1.1l-.6-3.8a4.2 4.2 0 0 1 4.1-4.8Z"/><path d="M7.8 10.2v3.2M6.2 11.8h3.2"/><circle cx="15.6" cy="10.6" r=".7"/><circle cx="17.4" cy="12.8" r=".7"/>',
    cup: '<path d="M4.5 9h11.5v5.2a5.3 5.3 0 0 1-5.3 5.3H9.8a5.3 5.3 0 0 1-5.3-5.3z"/><path d="M16 10.5h1.3a2.6 2.6 0 0 1 0 5.2H16"/><path d="M8.2 3.5c-.7.9-.7 1.9 0 2.8M11.8 3.5c-.7.9-.7 1.9 0 2.8"/>',
    plane: '<path d="M12 2.8c.9 0 1.5.8 1.5 2v4.6l7 4.1v2l-7-2.2v4.3l2.2 1.6v1.6L12 19.8l-3.7 1v-1.6l2.2-1.6v-4.3l-7 2.2v-2l7-4.1V4.8c0-1.2.6-2 1.5-2Z"/>',
    dumbbell: '<rect x="4.6" y="7" width="3.4" height="10" rx="1.2"/><rect x="16" y="7" width="3.4" height="10" rx="1.2"/><path d="M8 12h8M2.5 10v4M21.5 10v4"/>',
    film: '<rect x="3.5" y="10" width="17" height="10.5" rx="1.6"/><path d="m3.6 10-.5-2.4a1.4 1.4 0 0 1 1.1-1.7l13.5-2.8a1.4 1.4 0 0 1 1.7 1.1l.5 2.3z"/><path d="m8 5.2 2.6 3.1M13.2 4.1l2.6 3.1M3.5 14h17"/>',
    brain:
      '<path d="M9 4.5a3 3 0 0 0-3 3v.2A3.2 3.2 0 0 0 4 10.6a3.2 3.2 0 0 0 .9 2.3A3.4 3.4 0 0 0 4.5 15a3.3 3.3 0 0 0 3 3.3A2.8 2.8 0 0 0 10.3 20h.2a1.5 1.5 0 0 0 1.5-1.5V6A1.5 1.5 0 0 0 10.5 4.5Z"/><path d="M15 4.5a3 3 0 0 1 3 3v.2a3.2 3.2 0 0 1 2 2.9 3.2 3.2 0 0 1-.9 2.3 3.4 3.4 0 0 1 .4 2.1 3.3 3.3 0 0 1-3 3.3 2.8 2.8 0 0 1-2.8 1.7h-.2A1.5 1.5 0 0 1 12 18.5V6a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M8 9.5c1 0 1.8.6 2 1.5M16 9.5c-1 0-1.8.6-2 1.5M7.8 14.6c.9-.4 1.9-.2 2.5.6M16.2 14.6c-.9-.4-1.9-.2-2.5.6"/>',
    // 數學實驗室（2026-12-22）：加、減、乘、除四個符號
    math: '<path d="M7.5 4v7M4 7.5h7M13.5 7.5h7M4.8 14.8l5.4 5.4M10.2 14.8l-5.4 5.4M13.5 17.5h7"/><path d="M17 14v.1M17 21v.1"/>',
    chef: '<path d="M7.2 16.5V13A4.2 4.2 0 0 1 8.3 5.2a4.4 4.4 0 0 1 7.4 0A4.2 4.2 0 0 1 16.8 13v3.5z"/><path d="M7.2 16.5h9.6v2.6a1.4 1.4 0 0 1-1.4 1.4H8.6a1.4 1.4 0 0 1-1.4-1.4z"/><path d="M10 13v3.5M14 13v3.5"/>',
  };
  const icon = (name, cls = "") =>
    `<svg class="icon${cls ? " " + cls : ""}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ICONS.info}</svg>`;

  // 吉祥物「說說」：對話框身體、圓眼、腮紅。pose：hello、think、cheer、sleep、proud、curious
  // 說說的衣櫃（2026-11-28）：穿戴的東西畫在說說身上。WEAR_NOW 是現在學習的人穿的（app.js 換人、換衣服時設定）。
  // 順序：臉上（眼鏡）→ 脖子（領結）→ 頭上（帽子、皇冠、耳機……），後畫的蓋在上面。
  let WEAR_NOW = null;
  const setWear = (w) => {
    WEAR_NOW = w && typeof w === "object" && Object.keys(w).length ? { ...w } : null;
  };
  const wearing = () => WEAR_NOW;
  const WEAR_SVG = {
    glasses:
      '<g class="wr wr-glasses"><circle class="wr-lens" cx="56" cy="45" r="11"/><circle class="wr-lens" cx="84" cy="43" r="11"/><path class="wr-line" d="M67 43.6q3-3 6-1M45 43.4l-9-3M95 41.4l10-4"/></g>',
    shades:
      '<g class="wr wr-shades"><path class="wr-dark" d="M43 37h25v8a9 9 0 0 1-9 9h-7a9 9 0 0 1-9-9Z"/><path class="wr-dark" d="M72 35h25v8a9 9 0 0 1-9 9h-7a9 9 0 0 1-9-9Z"/><path class="wr-line" d="M68 39.6q2-1.5 4-1.2M43 39l-8-2M97 37l9-3"/><path class="wr-shine" d="M48 40.5l5 0M77 38.5l5 0"/></g>',
    bowtie:
      '<g class="wr wr-bowtie" transform="translate(90 88)"><path class="wr-a" d="M0 0-14-8.5v17Z"/><path class="wr-a" d="M0 0 14-8.5v17Z"/><rect class="wr-b" x="-4" y="-4.5" width="8" height="9" rx="2.4"/></g>',
    bow: '<g class="wr wr-bow" transform="translate(44 10) rotate(-20)"><path class="wr-a" d="M0 0-16-9.5q-5.5 9.5 0 19Z"/><path class="wr-a" d="M0 0 16-9.5q5.5 9.5 0 19Z"/><circle class="wr-b" r="4.6"/></g>',
    cap: '<g class="wr wr-cap" transform="rotate(10 84 10)"><path class="wr-a" d="M70 11 84-10l14 21Z"/><circle class="wr-dot" cx="84" cy="2" r="2.2"/><circle class="wr-dot" cx="78.5" cy="7.6" r="1.8"/><circle class="wr-dot" cx="89.5" cy="7.2" r="1.8"/><circle class="wr-b" cx="84" cy="-10" r="4.4"/></g>',
    flower:
      '<g class="wr wr-flower" transform="translate(108 10)"><circle class="wr-a" cx="0" cy="-6.4" r="5"/><circle class="wr-a" cx="6.1" cy="-2" r="5"/><circle class="wr-a" cx="3.8" cy="5.2" r="5"/><circle class="wr-a" cx="-3.8" cy="5.2" r="5"/><circle class="wr-a" cx="-6.1" cy="-2" r="5"/><circle class="wr-b" r="3.8"/></g>',
    phones:
      '<g class="wr wr-phones"><path class="wr-band" d="M12 44C7-18 135-22 128 40"/><path class="wr-band-in" d="M12 44C7-18 135-22 128 40"/><rect class="wr-a" x="2" y="38" width="16" height="24" rx="6"/><rect class="wr-a" x="121" y="33" width="16" height="24" rx="6"/></g>',
    crown:
      '<g class="wr wr-crown"><path class="wr-a" d="M64 13 62-5l10 8 10-12 10 12 10-8-2 18Z"/><circle class="wr-b" cx="82" cy="6" r="2.8"/><circle class="wr-c" cx="70.5" cy="8" r="2"/><circle class="wr-c" cx="93.5" cy="8" r="2"/></g>',
  };
  const WEAR_ORDER = ["glasses", "shades", "bowtie", "bow", "cap", "flower", "phones", "crown"];
  // 立體的樣子（js/look.js）：同一個位置換成算好的圖；現在是平面、或沒有那張圖，就照舊畫平的
  const part = (name, dx, dy) => (L.Look ? L.Look.part(name, dx, dy) : "");
  const LENS = [[56, 45], [84, 43]].map(([x, y]) => `<ellipse class="wr-glass" cx="${x}" cy="${y}" rx="10" ry="10"/><ellipse class="wr-gleam" cx="${x - 5.2}" cy="${y - 5}" rx="1.500" ry="3.600" transform="rotate(42 ${x - 5.2} ${y - 5})"/>`).join("");
  function wearSVG(w, paper) {
    if (!w) return "";
    const ids = new Set(Object.values(w));
    return WEAR_ORDER.filter((id) => ids.has(id))
      .map((id) => {
        const img = paper ? "" : part("wear-" + id);
        return img ? `<g class="wr wr-${id}">${id === "glasses" ? LENS : ""}${img}</g>` : WEAR_SVG[id];
      })
      .join("");
  }
  // 記在圖上的衣服（切換平面、立體時照著重畫）：cap,glasses
  const wearList = (w) => (w ? WEAR_ORDER.filter((id) => Object.values(w).includes(id)).join(",") : "");
  const wearFrom = (list) => (list ? Object.fromEntries(String(list).split(",").map((id, i) => [i, id])) : null);
  // 說說旁邊的小東西在立體的零件裡叫什麼名字
  const MS_EXTRA = { think: ["ms-dots", "ms-dots"], cheer: ["ms-spark", "ms-spark"], sleep: ["ms-z", "ms-z"], proud: ["ms-stamp", "ms-stamp"], aha: ["ms-bulb", "ms-bulb"], hello: ["ms-wave", "ms-wave"], curious: ["ms-q", "ms-q"] };
  function mascotSolid(pose, wear) {
    const body = part("body");
    if (!body) return "";
    const lips = { think: "mouth-think", sleep: "mouth-doze", curious: "mouth-hm" }[pose] || "mouth-smile";
    const x = MS_EXTRA[pose];
    return `<g class="ms-body">${body}${part("cheeks")}<g class="ms-eyes">${part(pose === "sleep" ? "eyes-lid" : "eyes-open")}</g>${part(lips)}</g>${wearSVG(wear)}${x ? `<g class="${x[0]}">${part(x[1])}</g>` : ""}`;
  }
  // 圖的裡面（切換平面、立體時只換裡面）：姿勢、衣服（cap,glasses）
  function mascotIn(pose = "hello", worn = "") {
    const wear = wearFrom(worn);
    return mascotSolid(pose, wear) || mascotFlat(pose, wear);
  }
  function mascotFlat(pose, wear) {
    const eyes =
      pose === "sleep"
        ? '<path class="ms-lid" d="M50 46q6 5 12 0M78 44q6 5 12 0"/>'
        : '<g class="ms-eyes"><ellipse cx="56" cy="45" rx="5" ry="6"/><ellipse cx="84" cy="43" rx="5" ry="6"/><circle class="ms-shine" cx="57.8" cy="42.6" r="1.6"/><circle class="ms-shine" cx="85.8" cy="40.6" r="1.6"/></g>';
    const mouth =
      pose === "think"
        ? '<path class="ms-mouth" d="M63 60.5q7 .5 13-2.5"/>'
        : pose === "sleep"
          ? '<path class="ms-mouth" d="M66 60q4 3 8 0"/>'
          : pose === "curious"
            ? '<ellipse class="ms-o" cx="70" cy="60" rx="4" ry="4.6"/>'
            : '<path class="ms-mouth" d="M60 57q10 11 20-1"/>';
    const extra = {
      think:
        '<g class="ms-dots"><circle cx="124" cy="12" r="4"/><circle cx="136" cy="2" r="5.5"/><circle cx="118" cy="24" r="2.6"/></g>',
      cheer:
        '<g class="ms-spark"><path d="M128 6c.8 5 2.6 6.8 7.6 7.6-5 .8-6.8 2.6-7.6 7.6-.8-5-2.6-6.8-7.6-7.6 5-.8 6.8-2.6 7.6-7.6Z"/><path d="M14 8c.6 3.5 1.8 4.7 5.3 5.3-3.5.6-4.7 1.8-5.3 5.3-.6-3.5-1.8-4.7-5.3-5.3 3.5-.6 4.7-1.8 5.3-5.3Z"/><path d="M134 46c.4 2.4 1.2 3.2 3.6 3.6-2.4.4-3.2 1.2-3.6 3.6-.4-2.4-1.2-3.2-3.6-3.6 2.4-.4 3.2-1.2 3.6-3.6Z"/></g>',
      sleep: '<g class="ms-z"><path d="M118 10h10l-10 11h10"/><path d="M132 -2h7l-7 8h7"/></g>',
      proud:
        '<g class="ms-stamp"><circle cx="124" cy="62" r="15"/><path d="m117 62 5 5 9-10"/></g>',
      // 想通了：頭上亮一顆燈泡
      aha: '<g class="ms-bulb"><path d="M119 8a11 11 0 1 1 17 9.200c-1.500 1.100-2 2.300-2 4h-8c0-1.700-.6-2.900-2.200-4A11 11 0 0 1 119 8Z"/><path d="M126 25.500h8M110 2l-5-3M145 2l5-3M130-9v-6"/></g>',
      hello: '<path class="ms-wave" d="M126 30c5-4 9-4 12 0M124 40c6-2 10 0 12 4"/>',
      curious: '<path class="ms-q" d="M120 14a7 7 0 1 1 9 6.6c-1.4.5-2 1.4-2 3v1.6M127 31v.4"/>',
    }[pose] || "";
    return `<g class="ms-body"><path class="ms-shape" d="M38 12C70 6 100 6 116 14c14 8 16 44 8 58-8 14-34 18-62 18L40 108l4-20C24 86 12 76 10 58 8 34 16 16 38 12Z"/>${eyes}<ellipse class="ms-cheek" cx="47" cy="57" rx="7" ry="4"/><ellipse class="ms-cheek" cx="94" cy="55" rx="7" ry="4"/>${mouth}</g>${wearSVG(wear, true)}${extra}`;
  }
  // wear：這一次要穿的（沒給就是現在學習的人穿的；給 null 是什麼都不穿）
  function mascot(pose = "hello", label = "", wear) {
    const worn = wearList(wear === undefined ? WEAR_NOW : wear);
    return `<svg class="mascot ms-${pose}" viewBox="-4 -10 150 130" role="img" aria-label="${label || "說說"}"${label ? "" : ' aria-hidden="true"'} data-fig="m" data-arg="${pose}|${worn}">${mascotIn(pose, worn)}</svg>`;
  }

  // 一定是平的說說：立體故事書是紙做的，他在書裡也是紙片
  const mascotPaper = (pose = "hello", wear = WEAR_NOW) => `<svg class="mascot ms-${pose}" viewBox="-4 -10 150 130" aria-hidden="true">${mascotFlat(pose, wear)}</svg>`;

  // 小 AI（2026-11-24）：猜字遊戲和 AI 小旅行的小機器人。螢幕臉、天線燈泡、腮紅。
  // pose：idle（等你）、think（想一想、轉轉盤）、happy（猜對了）、oops（猜錯了）、cheer（贏了、舉手）、wave（打招呼）
  // 臉上的燈（眼睛、嘴巴）：平的、立體的都一樣，立體的多一圈光
  function robotFace(pose) {
    const eyes = {
      idle: '<g class="rb-eyes"><rect x="44" y="44" width="9" height="14" rx="4.5"/><rect x="67" y="44" width="9" height="14" rx="4.5"/></g>',
      wave: '<g class="rb-eyes"><rect x="44" y="44" width="9" height="14" rx="4.5"/><rect x="67" y="44" width="9" height="14" rx="4.5"/></g>',
      think: '<g class="rb-eyes is-up"><rect x="47" y="41" width="9" height="10" rx="4.5"/><rect x="70" y="41" width="9" height="10" rx="4.5"/></g>',
      happy: '<g class="rb-line"><path d="M43 54q5.5-10 11 0M66 54q5.5-10 11 0"/></g>',
      cheer: '<g class="rb-line"><path d="M43 54q5.5-10 11 0M66 54q5.5-10 11 0"/></g>',
      oops: '<g class="rb-line"><path d="M44 44l9 6-9 6M76 44l-9 6 9 6"/></g>',
    }[pose] || "";
    const mouth = {
      idle: '<path class="rb-mouth" d="M54 64q6 4.5 12 0"/>',
      wave: '<path class="rb-mouth" d="M53 63q7 6 14 0"/>',
      think: '<path class="rb-mouth" d="M55 65h10"/>',
      happy: '<path class="rb-grin" d="M51 61h18q-1 10-9 10t-9-10Z"/>',
      cheer: '<path class="rb-grin" d="M51 61h18q-1 10-9 10t-9-10Z"/>',
      oops: '<path class="rb-mouth" d="M51 66q3-3.5 6 0t6 0 6 0"/>',
    }[pose] || "";
    return { eyes, mouth };
  }
  function robotSolid(pose) {
    const body = part("rb-body");
    if (!body) return "";
    const { eyes, mouth } = robotFace(pose);
    const up = pose === "cheer" || pose === "wave";
    const extra = { think: ["rb-dots", "rb-dots"], oops: ["rb-drop", "rb-drop"], cheer: ["rb-spark", "rb-spark2"], happy: ["rb-spark", "rb-spark1"] }[pose];
    return `<g class="rb-all"><g class="rb-arm${pose === "cheer" ? " is-l" : ""}">${part(pose === "cheer" ? "rb-ul" : "rb-dl")}</g><g class="rb-arm${pose === "cheer" ? " is-r" : pose === "wave" ? " is-wave" : ""}">${part(up ? "rb-ur" : "rb-dr")}</g>${body}<g class="rb-glow">${eyes}${mouth}</g>${eyes}${mouth}<ellipse class="rb-cheek" cx="31" cy="79" rx="5" ry="3"/><ellipse class="rb-cheek" cx="89" cy="79" rx="5" ry="3"/></g>${extra ? `<g class="${extra[0]}">${part(extra[1])}</g>` : ""}`;
  }
  const robotIn = (pose = "idle") => robotSolid(pose) || robotFlat(pose);
  function robotFlat(pose) {
    const { eyes, mouth } = robotFace(pose);
    const arms =
      pose === "cheer"
        ? '<path class="rb-arm is-l" d="M34 99q-12-6-15-20"/><path class="rb-arm is-r" d="M86 99q12-6 15-20"/>'
        : pose === "wave"
          ? '<path class="rb-arm" d="M34 99q-8 7-7 15"/><path class="rb-arm is-wave" d="M86 99q12-6 15-20"/>'
          : '<path class="rb-arm" d="M34 99q-8 7-7 15"/><path class="rb-arm" d="M86 99q8 7 7 15"/>';
    const extra = {
      think: '<g class="rb-dots"><circle cx="100" cy="16" r="3"/><circle cx="109" cy="10" r="3.6"/><circle cx="117" cy="3.5" r="2.6"/></g>',
      oops: '<path class="rb-drop" d="M99 30c3 4.4 4.6 7.2 4.6 9.4a4.6 4.6 0 0 1-9.2 0c0-2.2 1.6-5 4.6-9.4Z"/>',
      cheer: '<g class="rb-spark"><path d="M108 40c.6 3.8 2 5.2 5.8 5.8-3.8.6-5.2 2-5.8 5.8-.6-3.8-2-5.2-5.8-5.8 3.8-.6 5.2-2 5.8-5.8Z"/><path d="M12 38c.5 3 1.5 4 4.5 4.5-3 .5-4 1.5-4.5 4.5-.5-3-1.5-4-4.5-4.5 3-.5 4-1.5 4.5-4.5Z"/></g>',
      happy: '<g class="rb-spark"><path d="M108 40c.6 3.8 2 5.2 5.8 5.8-3.8.6-5.2 2-5.8 5.8-.6-3.8-2-5.2-5.8-5.8 3.8-.6 5.2-2 5.8-5.8Z"/></g>',
    }[pose] || "";
    return `<g class="rb-all">${arms}<path class="rb-stem" d="M60 25V13"/><circle class="rb-bulb" cx="60" cy="9" r="5.5"/><rect class="rb-ear" x="13" y="46" width="10" height="20" rx="4"/><rect class="rb-ear" x="97" y="46" width="10" height="20" rx="4"/><rect class="rb-neck" x="52" y="84" width="16" height="9" rx="2"/><rect class="rb-body" x="34" y="91" width="52" height="25" rx="11"/><circle class="rb-light" cx="60" cy="103.5" r="4.5"/><rect class="rb-head" x="20" y="24" width="80" height="62" rx="21"/><path class="rb-shade" d="M20 64v1c0 11.6 9.4 21 21 21h38c11.6 0 21-9.4 21-21v-1c0 10-9.4 16-21 16H41c-11.6 0-21-6-21-16Z"/><rect class="rb-screen" x="30" y="34" width="60" height="40" rx="13"/>${eyes}${mouth}<ellipse class="rb-cheek" cx="31" cy="79" rx="5" ry="3"/><ellipse class="rb-cheek" cx="89" cy="79" rx="5" ry="3"/></g>${extra}`;
  }
  function robot(pose = "idle", label = "") {
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
    return `<svg class="robot rb-${pose}" viewBox="0 0 120 120" ${a11y} focusable="false" data-fig="r" data-arg="${pose}">${robotIn(pose)}</svg>`;
  }

  // 手繪裝飾
  const DOODLES = {
    underline: '<svg class="doodle doodle-underline" viewBox="0 0 220 18" preserveAspectRatio="none" aria-hidden="true"><path d="M3 12c40-7 82-9 126-6 30 2 58 3 88-3"/></svg>',
    circle: '<svg class="doodle doodle-circle" viewBox="0 0 120 60" preserveAspectRatio="none" aria-hidden="true"><path d="M70 6C36 2 6 14 6 31s28 25 60 24 50-10 48-26S84 4 52 9"/></svg>',
    arrow: '<svg class="doodle doodle-arrow" viewBox="0 0 90 60" aria-hidden="true"><path d="M6 50C24 22 46 12 78 14"/><path d="M66 6l13 8-11 11"/></svg>',
    stars: '<svg class="doodle doodle-stars" viewBox="0 0 80 50" aria-hidden="true"><path d="M20 6c1 7 3.5 9.5 10.5 10.5-7 1-9.5 3.5-10.5 10.5-1-7-3.5-9.5-10.5-10.5 7-1 9.5-3.5 10.5-10.5Z"/><path d="M60 22c.7 4.5 2.3 6.1 6.8 6.8-4.5.7-6.1 2.3-6.8 6.8-.7-4.5-2.3-6.1-6.8-6.8 4.5-.7 6.1-2.3 6.8-6.8Z"/></svg>',
  };
  const doodle = (name) => DOODLES[name] || "";

  // 品牌標誌（和 App 圖示同一個圖形）
  const logo = () =>
    '<svg class="logo" viewBox="0 0 512 512" aria-hidden="true" focusable="false"><rect width="512" height="512" rx="112" fill="var(--teal)"/><path d="M168 128V372H352" fill="none" stroke="#fffef9" stroke-width="64" stroke-linecap="round" stroke-linejoin="round"/><path class="logo-arrow" d="M292 236L386 142M318 134H392V208" fill="none" stroke="#f0a482" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // 進度圓環：value / max；label 是畫在圓環中間的文字（HTML）
  function ring(value, max, label = "", aria = "") {
    const r = 19,
      c = 2 * Math.PI * r,
      ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
    return `<span class="ring"${aria ? ` role="img" aria-label="${aria}"` : ' aria-hidden="true"'}><svg viewBox="0 0 44 44" aria-hidden="true" focusable="false"><circle class="ring-track" cx="22" cy="22" r="${r}"/><circle class="ring-fill" cx="22" cy="22" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - ratio)).toFixed(2)}"${ratio === 0 ? ' style="opacity:0"' : ""}/></svg>${label ? `<span class="ring-label">${label}</span>` : ""}</span>`;
  }

  // 老師的朱紅印章（例如「懂了」）
  // 獎牌（2026-11-27）：結果頁照成績給。kind：gold、silver、bronze；fresh 時掉下來、閃一下（動畫在 CSS）
  function medalIn(kind = "gold") {
    const img = part("medal-" + kind);
    return img ? `${img}<path class="md-shine" d="M36 77q5-12 18-17"/>` : `<path class="md-strap is-l" d="M30 4h24l16 52H46Z"/><path class="md-strap is-r" d="M90 4H66L50 56h24Z"/><circle class="md-ring" cx="60" cy="90" r="40"/><circle class="md-disc" cx="60" cy="90" r="30"/><path class="md-star" d="m60 68 6.4 13 14.3 2.1-10.4 10.1 2.5 14.2L60 100.7l-12.8 6.7 2.5-14.2-10.4-10.1 14.3-2.1Z"/><path class="md-shine" d="M36 77q5-12 18-17"/>`;
  }
  function medal(kind = "gold", label = "", fresh = true) {
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
    return `<svg class="medal md-${kind}${fresh ? " is-new" : ""}" viewBox="0 0 120 140" ${a11y} focusable="false" data-fig="d" data-arg="${kind}">${medalIn(kind)}</svg>`;
  }
  const stamp = (text, sub = "") =>
    `<span class="stamp" aria-hidden="true"><span><b>${text}</b>${sub ? `<small>${sub}</small>` : ""}</span></span>`;

  // 依名稱固定挑一個顏色（書本封面、頭像）：都是品牌色家族裡的顏色
  const PALETTE = ["teal", "sky", "leaf", "slate", "coral"];
  function tone(seed) {
    let h = 0;
    for (const ch of String(seed)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    return PALETTE[h % PALETTE.length];
  }

  L.Art = { icon, mascot, mascotPaper, mascotIn, robot, robotIn, medalIn, wearList, doodle, logo, tone, ring, stamp, medal, setWear, wearing, wearSVG, ICONS: Object.keys(ICONS) };
})(typeof window !== "undefined" ? window : globalThis);
