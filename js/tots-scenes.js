(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 「聽一句話，動手做」多的四個地方（2026-12-24）：花園、海邊、教室、街上。畫法和 js/tots-ui.js 裡的四個一樣，畫面 1000 × 620。
  const D = L.TotsData;
  if (!D) return;
  const S = 'stroke="#10302c" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  const SCENE = {
    garden: {
      back:
        `<rect width="1000" height="620" fill="#cfe4ee"/><path d="M0 372C180 330 360 356 540 366s300-22 460-30V620H0Z" fill="#b9d79c"/><path d="M0 372C180 330 360 356 540 366s300-22 460-30" fill="none" ${S}/><circle cx="104" cy="92" r="44" fill="#f7c93c" ${S}/>` +
        `<g ${S}><path d="M205 560V300" stroke-width="20" fill="none"/><path d="M205 560V300" stroke="#58a657" stroke-width="10" fill="none"/><path d="M205 470q60-54 112-16q-46 48-112 16Z" fill="#6fae5c"/><path d="M205 500q-58-46-104-10q42 44 104 10Z" fill="#6fae5c"/></g>` +
        `<g ${S}>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="205" cy="208" rx="30" ry="50" transform="rotate(${a} 205 262)" fill="#f29cb7"/>`).join("")}</g>` +
        `<ellipse cx="830" cy="542" rx="150" ry="58" fill="#8fcbe6" ${S}/>`,
      front:
        `<g ${S}><ellipse cx="205" cy="282" rx="58" ry="26" fill="#f7c93c"/></g>` +
        `<g ${S}><path d="M470 560q10-96-6-150h92q-16 54-6 150Z" fill="#fbeedd"/><path d="M352 420q4-124 158-128 154 4 158 128-158 32-316 0Z" fill="#e4483b"/><circle cx="430" cy="372" r="19" fill="#fff" stroke="none"/><circle cx="516" cy="394" r="23" fill="#fff" stroke="none"/><circle cx="596" cy="364" r="19" fill="#fff" stroke="none"/></g>` +
        `<path d="M684 540c22-12 38 12 60 0s38 12 60 0 38 12 60 0 38 12 60 0 34 6 54 2c-2 36-68 58-148 58s-144-24-146-60Z" fill="#5fb0dc" ${S}/>` +
        `<g ${S}><path d="M752 196q80-66 206-24-24 104-176 100-50-26-30-76Z" fill="#58a657"/><path d="M772 266Q856 214 948 180" fill="none"/><path d="M776 270q-46 90-34 214" fill="none" stroke-width="13"/><path d="M776 270q-46 90-34 214" fill="none" stroke="#58a657" stroke-width="5"/></g>`,
    },
    beach: {
      back:
        `<rect width="1000" height="620" fill="#cfe4ee"/><path d="M0 214H1000V620H0Z" fill="#8fcbe6"/><path d="M0 214H1000" ${S}/><path d="M0 476Q200 526 400 500T760 442Q880 412 1000 412V620H0Z" fill="#f0dcae"/><path d="M0 476Q200 526 400 500T760 442Q880 412 1000 412" fill="none" ${S}/><path d="M0 498Q200 548 400 522T760 464Q880 434 1000 434" fill="none" stroke="#fffdf6" stroke-width="7" opacity=".7"/><circle cx="860" cy="84" r="46" fill="#f7c93c" ${S}/>` +
        `<path d="M70 266q20-12 40 0t40 0M640 262q20-12 40 0t40 0M280 244q20-12 40 0t40 0M690 330q20-12 40 0t40 0" fill="none" stroke="#fffdf6" stroke-width="6" stroke-linecap="round"/>` +
        `<g ${S}><path d="M456 330V96" stroke-width="16" fill="none"/><path d="M456 330V96" stroke="#c98a4b" stroke-width="6" fill="none"/><path d="M468 106L616 300H468Z" fill="#fffdf6"/><path d="M444 140L352 300H444Z" fill="#f7c93c"/></g>` +
        `<g ${S}><path d="M858 566q20-120-14-222" stroke-width="34" fill="none"/><path d="M858 566q20-120-14-222" stroke="#a96f38" stroke-width="24" fill="none"/>${["M844 344q-90-76-168-14q80-10 168 14Z", "M844 344q90-86 150-12q-74-18-150 12Z", "M844 344q-30-110-130-102q86 30 130 102Z", "M844 344q30-108 122-98q-82 32-122 98Z"].map((d) => `<path d="${d}" fill="#58a657"/>`).join("")}</g>`,
      front:
        `<g ${S}><path d="M312 330H640L590 420H352Z" fill="#d2522e"/><path d="M330 362H624" stroke="#fffdf6" stroke-width="9" fill="none"/></g>` +
        `<path d="M32 368c22-14 40 14 64 0s40 14 64 0 40 14 64 0 40 10 58 4V440H32Z" fill="#8fcbe6"/><path d="M32 368c22-14 40 14 64 0s40 14 64 0 40 14 64 0 40 10 58 4" fill="none" ${S}/><path d="M290 408c24-14 40 14 64 0s40 14 64 0 40 14 64 0 40 14 64 0 40 14 64 0 40 10 60 4V436H290Z" fill="#8fcbe6"/><path d="M290 408c24-14 40 14 64 0s40 14 64 0 40 14 64 0 40 14 64 0 40 14 64 0 40 10 60 4" fill="none" ${S}/>`,
    },
    class: {
      back:
        `<rect width="1000" height="620" fill="#f3edcf"/><rect y="440" width="1000" height="180" fill="#e6c79a"/><path d="M0 440H1000" ${S}/><g ${S}><rect x="270" y="46" width="420" height="190" rx="8" fill="#2f6b4f"/><rect x="258" y="230" width="444" height="20" rx="6" fill="#c98a4b"/></g>` +
        `<g fill="none" stroke="#f3f0dc" stroke-width="6" stroke-linecap="round"><path d="M322 190l28-92 28 92M334 158h32M416 98v92M416 98q42 0 42 23t-42 23q48 0 48 23t-48 23M560 112q-54-22-54 32t54 34"/><circle cx="626" cy="126" r="22"/><path d="M626 92v-12M626 172v-12M592 126h-12M672 126h-12"/></g>` +
        `<g ${S}><path d="M306 418v150M624 418v150" stroke-width="22" fill="none"/><path d="M306 418v148M624 418v148" stroke="#8a5a3a" stroke-width="12" fill="none"/></g>` +
        `<g ${S}><path d="M116 330q0-58 54-58t54 58" fill="none" stroke-width="20"/><path d="M116 330q0-58 54-58t54 58" fill="none" stroke="#3f86c4" stroke-width="10"/><path d="M78 356q92-34 184 0v46H78Z" fill="#234c70"/></g>` +
        `<g ${S}><path d="M776 176h18v392h-18ZM916 176h18v392h-18Z" fill="#a96f38"/><rect x="776" y="190" width="158" height="38" rx="8" fill="#c98a4b"/><rect x="776" y="254" width="158" height="24" rx="8" fill="#c98a4b"/></g>`,
      front:
        `<g ${S}><path d="M70 370H270V528q0 38-38 38H108q-38 0-38-38Z" fill="#3f86c4"/><rect x="104" y="444" width="132" height="82" rx="12" fill="#6fa8d8"/><path d="M104 466h132" fill="none"/></g>` +
        `<g ${S}><rect x="272" y="372" width="386" height="30" rx="9" fill="#d9a866"/><rect x="292" y="402" width="346" height="30" rx="5" fill="#b9824a"/></g>` +
        `<g ${S}><rect x="764" y="396" width="182" height="28" rx="8" fill="#c98a4b"/></g>`,
    },
    street: {
      back:
        `<rect width="1000" height="620" fill="#cfe4ee"/><path d="M0 330H1000V460H0Z" fill="#dcd3bd"/><rect y="452" width="1000" height="168" fill="#8b9599"/><path d="M0 330H1000M0 452H1000" ${S}/><path d="M40 592h90M220 592h90M400 592h90M580 592h90M760 592h90M940 592h60" stroke="#fffdf6" stroke-width="10"/>` +
        `<g ${S}><path d="M392 150H608V400H392Z" fill="#fbe6a2"/><path d="M366 156 500 56l134 100Z" fill="#d2522e"/><path d="M462 262h76v138h-76Z" fill="#8a5a3a"/><rect x="412" y="184" width="50" height="46" fill="#cfe8f2"/><rect x="538" y="184" width="50" height="46" fill="#cfe8f2"/></g>` +
        `<g ${S}><rect x="60" y="376" width="250" height="60" fill="#8a2f22" stroke="none"/></g>` +
        `<g ${S}><rect x="706" y="330" width="250" height="110" fill="#33505f" stroke="none"/></g>`,
      front:
        `<g ${S}><path d="M52 420H318V528H52Z" fill="#e4483b"/><path d="M318 372h42q18 0 24 18l14 52v86h-80Z" fill="#e4483b"/><path d="M334 392h32l14 48h-46Z" fill="#cfe8f2"/><path d="M52 452H318" stroke="#fffdf6" stroke-width="12"/><path d="M70 398H300M70 420H300M100 398v22M150 398v22M200 398v22M250 398v22" fill="none"/><rect x="340" y="350" width="34" height="22" rx="8" fill="#3f86c4"/><circle cx="118" cy="530" r="38" fill="#2b2f33"/><circle cx="118" cy="530" r="14" fill="#e8e4d8"/><circle cx="332" cy="530" r="38" fill="#2b2f33"/><circle cx="332" cy="530" r="14" fill="#e8e4d8"/></g>` +
        `<g ${S}><path d="M690 440H972V540H690Z" fill="#f0c243"/><path d="M690 330q0-22 22-22H950q22 0 22 22V350H690Z" fill="#f0c243"/><path d="M690 350V440M760 350v90M831 350v90M902 350v90M972 350v90" stroke-width="10"/><path d="M690 474H972" stroke="#fffdf6" stroke-width="10"/><circle cx="756" cy="542" r="36" fill="#2b2f33"/><circle cx="756" cy="542" r="13" fill="#e8e4d8"/><circle cx="908" cy="542" r="36" fill="#2b2f33"/><circle cx="908" cy="542" r="13" fill="#e8e4d8"/></g>`,
    },
  };
  D.DO.push(
    {
      id: "do-garden", en: "In the garden", zh: "在花園", pic: "tulip", scene: "garden",
      things: [["butterfly", "butterfly"], ["bee", "honeybee"], ["ladybug", "lady-beetle"], ["snail", "snail"], ["frog", "frog"], ["turtle", "turtle"], ["ant", "ant"], ["spider", "spider"]],
      places: [["on the flower", 205, 226], ["on the mushroom", 510, 252], ["under the leaf", 872, 340], ["in the water", 834, 522]],
    },
    {
      id: "do-beach", en: "At the beach", zh: "在海邊", pic: "spiral-shell", scene: "beach",
      things: [["crab", "crab"], ["octopus", "octopus"], ["seal", "seal"], ["dolphin", "dolphin"], ["shell", "spiral-shell"], ["fish", "tropical-fish"], ["ball", "soccer-ball"], ["whale", "whale"]],
      places: [["in the water", 158, 350], ["on the boat", 480, 284], ["on the beach", 300, 556], ["under the tree", 728, 524]],
    },
    {
      id: "do-class", en: "At school", zh: "在教室", pic: "school", scene: "class",
      things: [["book", "closed-book"], ["pencil", "pencil"], ["crayon", "crayon"], ["ruler", "straight-ruler"], ["bell", "bell"], ["apple", "red-apple"], ["ball", "soccer-ball"], ["clock", "alarm-clock"]],
      places: [["in the bag", 170, 336], ["on the desk", 465, 314], ["under the desk", 465, 506], ["on the chair", 855, 336]],
    },
    {
      id: "do-street", en: "In the street", zh: "在街上", pic: "fire-engine", scene: "street",
      things: [["doctor", "health-worker"], ["teacher", "teacher"], ["firefighter", "firefighter"], ["farmer", "farmer"], ["pilot", "pilot"], ["astronaut", "astronaut"], ["student", "student"], ["cat", "cat-face"]],
      places: [["on the fire truck", 185, 352], ["on the bus", 831, 398], ["on the house", 500, 72], ["in front of the house", 500, 402]],
    },
  );
  L.TotsScenes = SCENE;
  if (L.TotsUI && L.TotsUI.SCENE) Object.assign(L.TotsUI.SCENE, SCENE);
})(typeof window !== "undefined" ? window : globalThis);
