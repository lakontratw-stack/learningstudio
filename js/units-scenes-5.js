(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 國小教室：五年級加的單元的圖（2026-12-24）。寫法和 js/units-scenes.js 一樣，零件從 kit 拿。
  if (!L.UnitScenes || !L.UnitScenes.kit) return;
  const kit = L.UnitScenes.kit;
  const { S, frame, plain, seg, range, btn, toggle, T, f, rad, el, still, tween, loop, ease, INK, RED, SUN, LEAF, SKY, SOIL, WATER, PAPER } = kit;
  const E = (x) => kit.c.E(x);
  const talk = (...a) => kit.c.talk(...a);
  const ic = (n) => kit.c.icon(n);
  const LINE = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const K = (name, x, y, s, more = "") => (L.KidPics && L.KidPics.has(name) ? `<g transform="translate(${f(x)} ${f(y)}) scale(${f((s / 32) * 100) / 100})" ${more}>${L.KidPics.group(name, 1.5)}</g>` : "");
  const len = (t) => Array.from(t).length;

  // ---------- 抓重點：把可以刪的句子劃掉 ----------
  S.digest = (root) => {
    const A = [["去年夏天，學校後面的小溪又髒又臭。", 1], ["溪邊停著三輛藍色的腳踏車。", 0], ["五年級的同學每個星期五去撿垃圾。", 1], ["小安穿著剛買的新雨鞋，上面有青蛙。", 0], ["他們也請附近的店家，不要把髒水倒進溪裡。", 1], ["那天的便當是滷雞腿和炒高麗菜。", 0], ["半年以後，溪水變乾淨，又看得到小魚了。", 1]];
    const END = "小溪很髒，同學去撿垃圾，也請店家不要倒髒水，半年後溪水變乾淨了。";
    const p = plain(root);
    const cut = new Set();
    const n0 = A.reduce((a, x) => a + len(x[0]), 0);
    let done = false;
    const show = (say) => {
      const now = A.reduce((a, x, i) => a + (cut.has(i) ? 0 : len(x[0])), 0);
      p.body.innerHTML = `<div class="sc-digest"><p class="sc-digest-n"><b>${done ? len(END) : now}</b> 個字<i style="--k:${f((done ? len(END) : now) / n0)}"></i></p>${done ? `<p class="sc-digest-end">${E(END)}</p>` : `<div class="sc-digest-in">${A.map((x, i) => `<button type="button" aria-pressed="${cut.has(i)}">${E(x[0])}</button>`).join("")}</div>`}</div>`;
      p.body.querySelectorAll("button").forEach((b, i) => (b.onclick = () => {
        if (cut.has(i)) cut.delete(i);
        else cut.add(i);
        const ok = cut.has(i) && !A[i][1], bad = cut.has(i) && A[i][1];
        show(ok ? "拿掉這一句，意思還在，可以刪" : bad ? "拿掉這一句，就不知道發生什麼事了。它是重點，要留著" : "放回來了");
        p.body.querySelectorAll("button")[i].focus({ preventScroll: true });
      }));
      p.cap(say || "這篇文章一共有七句。點一句把它劃掉，看看意思還在不在");
    };
    btn(p.ctl, "用自己的話連起來", () => {
      const wrong = [...cut].filter((i) => A[i][1]).length, left = A.filter((x, i) => !x[1] && !cut.has(i)).length;
      if (wrong) return show(`有 ${wrong} 句重點被劃掉了，放回來再試`);
      if (left) return show(`還有 ${left} 句是細節，可以再刪`);
      done = true;
      show(`從 ${n0} 個字變成 ${len(END)} 個字，意思都還在。這就是大意`);
    }, "primary");
    btn(p.ctl, "重來", () => ((done = false), cut.clear(), show()));
    show();
  };

  // ---------- 的、地、得：火車的掛鉤 ----------
  S.pipes = (root) => {
    const p = frame(root, 640, 300, "兩節車廂，中間要用哪一個字掛起來");
    // 前面：形容、怎麼做、動作；後面：東西、動作、做得怎麼樣
    const A = [["美麗", "a"], ["可愛", "a"], ["慢慢", "h"], ["開心", "h"], ["跑", "v"], ["唱", "v"]], B = [["風景", "n"], ["小狗", "n"], ["走", "v"], ["笑", "v"], ["很快", "r"], ["很大聲", "r"]];
    const NO = new Set(["可愛風景", "跑很大聲"]);
    const RULE = { an: ["的", RED], hv: ["地", LEAF], vr: ["得", SKY] };
    let a = 0, b = 0, off = 0, stop = () => {};
    const link = () => {
      const [x, y] = [A[a], B[b]];
      if (NO.has(x[0] + y[0])) return null;
      if (x[0] === "開心" && y[1] === "n") return y[0] === "小狗" ? "的" : null;
      const r = RULE[x[1] + y[1]];
      return r ? r[0] : null;
    };
    const why = (w) => (w === "的" ? `「${B[b][0]}」是東西，用「的」` : w === "地" ? `「${B[b][0]}」是動作，在後面，用「地」` : w === "得" ? `「${A[a][0]}」是動作，在前面，用「得」` : "這兩節掛不起來，念念看，是不是怪怪的？");
    const draw = (dx = 0, sh = 0) => {
      const w = link(), col = Object.values(RULE).find((r) => r[0] === w);
      const car = (x, t, c, hint) => `<g transform="translate(${f(x)} 0)"><rect x="0" y="92" width="170" height="104" rx="16" fill="${c}" ${LINE}/><path d="M-6 92h182" ${LINE} stroke-width="8"/><circle cx="38" cy="204" r="21" fill="#54605d" ${LINE}/><circle cx="132" cy="204" r="21" fill="#54605d" ${LINE}/><circle cx="38" cy="204" r="6" fill="${PAPER}"/><circle cx="132" cy="204" r="6" fill="${PAPER}"/>${T(85, 158, t, 46, 'font-weight="900"')}${T(85, 72, hint, 19)}</g>`;
      const NAME = { a: "什麼樣的", h: "怎麼做", v: "動作", n: "東西", r: "做得怎麼樣" };
      p.draw(
        `<path d="M0 0H640V226H0z" fill="#d9ecf2"/><path d="M-20 200Q90 120 210 190T430 184T660 176V226H-20z" fill="#bad4c9"/><path d="M0 226H640V300H0z" fill="#e6d7ae"/><path d="M0 230H640M0 246H640" ${LINE}/>${Array.from({ length: 22 }, (_, i) => `<path d="M${i * 32 - 10} 226v26" stroke="#8a5f3b" stroke-width="9"/>`).join("")}` +
          `<g transform="translate(${f(dx)} 0)"><g transform="translate(${f(-sh)} 0)">${car(58, A[a][0], "#f7dc8c", NAME[A[a][1]])}</g><g transform="translate(${f(sh)} 0)">${car(412, B[b][0], "#a9d0e4", NAME[B[b][1]])}</g>` +
          (w ? `<path d="M226 178H414" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><circle cx="320" cy="148" r="47" fill="${col[1]}" ${LINE} stroke-width="5"/>${T(320, 167, w, 54, 'font-weight="900" fill="#fff"')}` : `<g stroke="${INK}" stroke-width="13" stroke-linecap="round" fill="none"><path d="M${f(226 - sh)} 178h26M${f(414 + sh)} 178h-26"/></g>${T(320, 168, "？", 50, `fill="${RED}" font-weight="900"`)}`) + `</g>`,
      );
    };
    const show = (first) => {
      stop();
      const w = link();
      if (first) draw();
      else if (w) stop = tween(p.svg, 900, (k) => draw(Math.sin(k * Math.PI) * 26, 0));
      else stop = tween(p.svg, 520, (k) => draw(0, Math.sin(k * Math.PI * 3) * 13 * (1 - k)));
      p.cap(`${w ? `${A[a][0]}${w}${B[b][0]}。` : ""}${why(w)}`);
      if (w && !first) talk(`${A[a][0]}${w}${B[b][0]}`);
    };
    seg(p.ctl, A.map((x) => x[0]), (i) => ((a = i), show(true)), 0, "前面的車廂");
    let ready = false;
    seg(p.ctl, B.map((x) => x[0]), (i) => ((b = i), show(!ready)), 0, "後面的車廂");
    ready = true;
    p.ctl.querySelectorAll(".sc-seg")[0].querySelectorAll("button").forEach((x, i) => x.addEventListener("click", () => ((a = i), show())));
  };

  // ---------- 成語故事：三格漫畫 ----------
  S.comic = (root) => {
    const p = frame(root, 640, 300, "成語的故事");
    const man = (x, y, s, col = "#7b9cc4", arm = "") => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 60v-44h44v44" fill="none" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/><path d="M-30-46h60l12 74h-84z" fill="${col}" ${LINE}/><path d="M-36-8h72" stroke="${INK}" stroke-width="5"/>${arm}<circle cy="-74" r="28" fill="#f2c9a5" ${LINE}/><path d="M-30-82q30-34 60 0z" fill="${INK}"/><circle cy="-104" r="10" fill="${INK}"/><circle cx="-9" cy="-72" r="3.5" fill="${INK}"/><circle cx="9" cy="-72" r="3.5" fill="${INK}"/><path d="M-7-60q7 6 14 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`;
    const stump = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-30 0Q-26-30-28-52H28Q26-30 34 0z" fill="#a9784a" ${LINE}/><ellipse cy="-52" rx="28" ry="10" fill="#e3c08c" ${LINE}/><path d="M-10-52a10 4 0 0 0 20 0" fill="none" stroke="#8a5f3b" stroke-width="3"/></g>`;
    const grass = (x, y, h, n = 5) => Array.from({ length: n }, (_, i) => `<path d="M${x + i * 11} ${y}q-4-${h * 0.6} ${i % 2 ? 6 : -6}-${h}" fill="none" stroke="${LEAF}" stroke-width="5" stroke-linecap="round"/>`).join("");
    const snake = (x, y, s, legs) => `<g transform="translate(${x} ${y}) scale(${s})">${legs ? [[-46, 8], [-14, 16], [20, 8], [48, 14]].slice(0, legs).map(([a, b]) => `<path d="M${a} ${b}v22h9" fill="none" ${LINE} stroke-width="5"/>`).join("") : ""}<path d="M-70 4q18-30 36 0t36 0 36 0" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round"/><path d="M-70 4q18-30 36 0t36 0 36 0" fill="none" stroke="#7fae6a" stroke-width="13" stroke-linecap="round"/><circle cx="42" cy="0" r="3.5" fill="${INK}"/><path d="M52 6l14 3m-14-3l12-4" stroke="${RED}" stroke-width="3" stroke-linecap="round"/></g>`;
    const fence = (x, y, n, gap = -1, fix = false) => Array.from({ length: n }, (_, i) => (i === gap && !fix ? `<path d="M${x + i * 24 - 2} ${y}l16-12" ${LINE} stroke-width="9"/>` : `<path d="M${x + i * 24} ${y}v-62l8-9 8 9v62z" fill="${i === gap ? SUN : "#d9a46a"}" ${LINE}/>`)).join("") + `<path d="M${x - 4} ${y - 20}H${x + (gap >= 0 && !fix ? gap * 24 - 6 : n * 24)}${gap >= 0 && !fix ? `M${x + (gap + 1) * 24} ${y - 20}H${x + n * 24}` : ""}" ${LINE} stroke-width="7"/>`;
    const J = [
      ["守株待兔", [
        ["有個農夫在種田，一隻兔子跑過來", (o) => `<path d="M96 146Q150 122 210 140V240H96z" fill="#cde3b3" ${LINE}/>${grass(14, 232, 26, 3)}${stump(150, 236)}${man(66, 176, 0.86, "#7b9cc4", `<path d="M28-20l34 34" ${LINE} stroke-width="9"/><path d="M44-20l30 78" stroke="#8a5f3b" stroke-width="7"/><path d="M66 56l22 2-6 12z" fill="#9aa5a8" ${LINE}/>`)}${K("rabbit", 128, 94, 44)}`],
        ["兔子撞上樹樁，農夫不用追就撿到一隻", (o) => `${stump(146, 236)}${K("rabbit", 92, 186, 52, 'transform-origin="16 16"')}<path d="M118 160l8 12M136 152v14M154 160l-8 12" stroke="${RED}" stroke-width="6" stroke-linecap="round"/>${man(50, 176, 0.86)}`],
        ["他不種田了，天天坐著等。草長高了，再也沒有兔子來", (o) => `${grass(8, 236, 86, 5)}${grass(140, 236, 100, 5)}${stump(104, 238)}${man(104, 146, 0.8, "#7b9cc4")}${K("sun", 146, 14, 42)}`],
      ]],
      ["畫蛇添足", [
        ["幾個人比賽畫蛇，先畫好的可以喝酒", (o) => `${man(48, 122, 0.72, "#7b9cc4")}${man(154, 122, 0.72, "#cf8a6a")}${snake(58, 220, 0.62)}<path d="M112 222q12-20 24 0t18 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>${K("sake", 78, 136, 44)}`],
        ["有人先畫好了，還有時間，就替蛇加上腳", (o) => `${man(100, 118, 0.86, "#7b9cc4")}${snake(100, 222, 0.92, 4)}`],
        ["第二個人也畫好了：「蛇沒有腳！」酒就被他喝了", (o) => `${man(54, 146, 0.86, "#7b9cc4")}${man(142, 146, 0.86, "#cf8a6a", `<path d="M-28-24l-22-20" ${LINE} stroke-width="9"/>`)}${K("sake", 88, 74, 40)}`],
      ]],
      ["亡羊補牢", [
        ["羊圈破了一個洞，早上少了一隻羊", (o) => `${K("ewe", 14, 140, 58)}${fence(6, 238, 8, 5)}<g opacity="0.35" style="filter:brightness(0)">${K("ewe", 128, 128, 58)}</g>${T(158, 118, "?", 38, `fill="${RED}" font-weight="900"`)}`],
        ["鄰居說：「快補好吧。」他馬上把洞補起來", (o) => `${man(58, 150, 0.84, "#7b9cc4", `<path d="M28-20l30-18" ${LINE} stroke-width="9"/><path d="M58-38l14-20" stroke="#8a5f3b" stroke-width="7"/><path d="M62-64h26v14H62z" fill="#9aa5a8" ${LINE}/>`)}${fence(6, 238, 8, 5, true)}`],
        ["從那天起，再也沒有少一隻羊", (o) => `${K("crescent-moon", 140, 20, 42)}${K("ewe", 14, 136, 60)}${K("ewe", 74, 146, 60)}${K("ewe", 130, 134, 60)}${fence(6, 238, 8, 5, true)}`],
      ]],
    ];
    let i = 0, n = 0;
    const show = () => {
      const night = i === 2 && n === 2;
      p.draw(`<path d="M0 0H640V300H0z" fill="#f3efe2"/>${J[i][1].map(([t, art], k) => `<g transform="translate(${12 + k * 208} 22)">${k <= n ? `<clipPath id="cm${k}"><rect width="200" height="256" rx="14"/></clipPath><g clip-path="url(#cm${k})"><path d="M0 0H200V256H0z" fill="${night && k === 2 ? "#2b4a68" : ["#dcebf2", "#f7ecc8", "#e6f0dc"][k]}"/><path d="M0 232Q100 224 200 232V256H0z" fill="#cbb98a"/>${art()}</g><rect width="200" height="256" rx="14" fill="none" ${LINE} stroke-width="5"/><circle cx="24" cy="24" r="17" fill="${SUN}" ${LINE}/>${T(24, 32, String(k + 1), 22)}` : `<rect width="200" height="256" rx="14" fill="#e4dcc6" ${LINE} stroke-dasharray="12 12"/>${T(100, 146, "?", 60, `fill="${INK}" opacity="0.35"`)}`}</g>`).join("")}`);
      p.cap(J[i][1][n][0]);
      if (go) go.disabled = n === 2;
    };
    let go = null;
    seg(p.ctl, J.map((x) => x[0]), (k) => ((i = k), (n = 0), show()), 0, "選一個成語");
    go = btn(p.ctl, "下一格", () => (n++, show(), talk(J[i][1][n][0])), "primary");
    show();
  };

  // ---------- 一個和很多 ----------
  const NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  const say = (n) => (n < 20 ? NUM[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? "-" + NUM[n % 10] : "") : n < 1000 ? `${n < 200 ? "one" : NUM[Math.floor(n / 100)]} hundred${n % 100 ? " " + say(n % 100) : ""}` : String(n));
  S.plural = (root) => {
    const p = frame(root, 640, 320, "一個和很多個的英文");
    const X = [["apple", "red-apple", "an apple", "apples", "加 s"], ["box", "package", "a box", "boxes", "x 結尾，加 es"], ["baby", "baby", "a baby", "babies", "y 換成 ies"], ["child", "girl", "a child", "children", "變身！child 變成 children"], ["tooth", "tooth", "a tooth", "teeth", "變身！tooth 變成 teeth"], ["milk", "glass-of-milk", "a glass of milk", "glasses of milk", "牛奶數不出來，數的是杯子。milk 不加 s"]];
    let i = 0, n = 1;
    const show = () => {
      const x = X[i], w = n === 1 ? x[2] : `${NUM[n]} ${x[3]}`;
      const cols = Math.min(5, n), s = n <= 5 ? 104 : 92;
      const base = n === 1 ? w : `${NUM[n]} `;
      const same = n === 1 ? "" : x[3].slice(0, x[0] === "milk" ? 7 : (() => { let k = 0; while (k < x[0].length && x[0][k] === x[3][k]) k++; return k; })());
      p.draw(
        `<path d="M0 0H640V230H0z" fill="${["#dcebf2", "#f7ecc8", "#f6dfe4", "#e6f0dc", "#e3e8f2", "#dfeef2"][i]}"/><path d="M0 206H640V230H0z" fill="#b98354" ${LINE}/><path d="M0 230H640V320H0z" fill="${PAPER}"/>${n > 5 ? `<path d="M0 94H640V112H0z" fill="#b98354" ${LINE}/>` : ""}` +
          Array.from({ length: n }, (_, k) => { const top = n > 5 && k >= 5, row = top ? n - 5 : Math.min(5, n), c = top ? k - 5 : k; return K(x[1], 320 - (row * (s + 14)) / 2 + c * (s + 14) + 7, (top ? 98 : 209) - s, s); }).join("") +
          `<text x="320" y="292" font-size="46" font-weight="900" text-anchor="middle">${n === 1 ? E(w) : `${E(base)}<tspan>${E(same)}</tspan><tspan fill="${RED}">${E(x[3].slice(same.length))}</tspan>`}</text>`,
      );
      p.cap(n === 1 ? `一個：${w}` : `${w}（${x[4]}）`);
    };
    const speak = () => talk(n === 1 ? X[i][2] : `${NUM[n]} ${X[i][3]}`);
    seg(p.ctl, X.map((x) => x[0]), (k) => ((i = k), (n = 1), show()), 0, "選一樣東西");
    btn(p.ctl, "多一個", () => ((n = Math.min(10, n + 1)), show(), speak()), "primary");
    btn(p.ctl, "少一個", () => ((n = Math.max(1, n - 1)), show(), speak()));
  };

  // ---------- 房子裡的人正在做什麼 ----------
  S.house = (root) => {
    const p = frame(root, 640, 400, "房子裡的五個人和一隻狗，正在做不同的事");
    // [x, y, 誰, 動詞ing, 每天的說法, 中文, 牆的顏色, 圖]
    const R = [
      [24, 62, "Mom", "She is cooking.", "She cooks every day.", "媽媽正在煮飯", "#fbe3c0", () => `${K("cook", 62, 24, 92)}<g class="sc-act a-up">${K("steaming-bowl", 14, 62, 50)}</g>`],
      [224, 62, "Dad", "He is singing.", "He sings every day.", "爸爸正在唱歌", "#dfe8f4", () => `<g class="sc-act a-sway">${K("singer", 46, 22, 96)}</g><g class="sc-act a-up">${K("musical-note", 140, 12, 40)}</g>`],
      [424, 62, "Sister", "She is dancing.", "She dances every day.", "姊姊正在跳舞", "#f6dfe4", () => `<g class="sc-act a-sway">${K("woman-dancing", 48, 16, 102)}</g>`],
      [24, 206, "Brother", "He is reading.", "He reads every day.", "弟弟正在看書", "#e6f0dc", () => `${K("boy", 44, 20, 76)}<g class="sc-act a-up">${K("open-book", 84, 62, 60)}</g>`],
      [224, 206, "Grandma", "She is watching TV.", "She watches TV every day.", "奶奶正在看電視", "#e9e2f2", () => `${K("old-woman", 92, 26, 82)}<g class="sc-act a-up">${K("television", 14, 44, 66)}</g>`],
      [424, 206, "Dog", "It is sleeping.", "It sleeps every day.", "小狗正在睡覺", "#d7e6ee", () => `${K("dog", 48, 32, 92)}<g class="sc-act a-up">${T(150, 34, "Z", 34, `font-weight="900" fill="${SKY}"`)}${T(172, 18, "z", 22, `font-weight="900" fill="${SKY}"`)}</g>`],
    ];
    let on = -1, daily = false;
    const show = () => {
      p.draw(
        `<path d="M0 0H640V400H0z" fill="${daily ? "#cfe4ee" : "#bfe0ec"}"/><path d="M0 356H640V400H0z" fill="#b9c98a"/><path d="M-6 62L320 4 646 62z" fill="${RED}" ${LINE}/><path d="M12 58H628V360H12z" fill="#efe4c8" ${LINE}/>` +
          R.map((r, i) => `<g transform="translate(${r[0]} ${r[1]})" data-r="${i}" class="sc-room${on === i ? " is-on" : ""}" role="button" tabindex="0" aria-label="${E(r[5])}"><rect width="192" height="136" fill="${r[6]}" ${LINE} ${on === i ? 'stroke-width="7"' : ""}/><path d="M0 116H192V136H0z" fill="#c99a63"/><path d="M0 116H192" stroke="${INK}" stroke-width="3"/>${r[7]()}${on === i ? `<rect width="192" height="136" fill="none" stroke="${SUN}" stroke-width="7"/><rect width="192" height="136" fill="none" ${LINE}/>` : ""}</g>`).join(""),
      );
      p.svg.querySelectorAll("[data-r]").forEach((x) => {
        const go = () => {
          on = Number(x.dataset.r);
          show();
          talk(daily ? R[on][4] : R[on][3]);
          p.svg.querySelector(`[data-r="${on}"]`).focus({ preventScroll: true });
        };
        x.onclick = go;
        x.onkeydown = (e) => /^(Enter| )$/.test(e.key) && (e.preventDefault(), go());
      });
      p.cap(on < 0 ? "點一個房間：What are they doing? 他們正在做什麼？" : daily ? `${R[on][4]} 每天都做，動詞不加 ing` : `${R[on][3]} ${R[on][5]}，現在就在做`);
    };
    seg(p.ctl, ["現在正在做", "每天都做"], (i) => ((daily = i === 1), show(), on >= 0 && talk(daily ? R[on][4] : R[on][3])), 0, "現在，還是每天");
  };

  // ---------- 買東西：問價錢、付錢 ----------
  S.counter = (root) => {
    const p = frame(root, 640, 340, "商店的櫃檯");
    const X = [["apple", "red-apple", 20, "apples"], ["banana", "banana", 12, "bananas"], ["sandwich", "sandwich", 45, "sandwiches"], ["egg", "egg", 10, "eggs"], ["hat", "womans-hat", 200, "hats"], ["pencil", "pencil", 15, "pencils"]];
    let i = 0, n = 1, step = 0, paid = 0;
    const sum = () => X[i][2] * n;
    const item = () => (n === 1 ? `${/^[aeiou]/.test(X[i][0]) ? "an" : "a"} ${X[i][0]}` : `${NUM[n]} ${X[i][3]}`);
    const TALK = () => [["me", `Can I have ${item()}, please?`], ["shop", "Sure. Here you are."], ["me", n === 1 ? "How much is it?" : "How much are they?"], ["shop", `${n === 1 ? "It's" : "They're"} ${say(sum())} dollars.`]];
    const bubble = (who, t) => {
      const me = who === "me", w = Math.min(446, 38 + t.length * 11.7);
      return `<g transform="translate(${me ? 176 : 640 - 176 - w} 24)"><path d="M16 0H${f(w - 16)}q16 0 16 16V48q0 16-16 16H16Q0 64 0 48V16Q0 0 16 0z" fill="${me ? SUN : PAPER}" ${LINE}/><path d="M${me ? 26 : f(w - 50)} 62l${me ? -16 : 40} 26 ${me ? 40 : -16}-26z" fill="${me ? SUN : PAPER}" ${LINE}/><path d="M${me ? 24 : f(w - 48)} 60h${me ? 28 : 22}" stroke="${me ? SUN : PAPER}" stroke-width="7"/>${T(w / 2, 41, t, 22)}</g>`;
    };
    const show = () => {
      const t = TALK(), now = step ? t[Math.min(step, 4) - 1] : null;
      p.draw(
        `<path d="M0 0H640V230H0z" fill="#f7ecc8"/><path d="M0 40H640V54H0z" fill="#b98354" opacity="0.4"/><path d="M0 232H640V340H0z" fill="#b98354"/><path d="M0 232H640M0 262H640" ${LINE}/>${K("girl", 34, 104, 128)}${K("cook", 478, 104, 128)}` +
          Array.from({ length: n }, (_, k) => K(X[i][1], 320 - (n * 52) / 2 + k * 52, step >= 2 ? 176 - (step > 1 ? 0 : 0) : 180, 56)).join("") +
          `<g transform="translate(320 296)"><rect x="-92" y="-24" width="184" height="46" rx="8" fill="${PAPER}" ${LINE}/>${T(0, 9, step >= 4 ? `${X[i][2]} × ${n} = ${sum()}` : "$ ?", 24)}</g>` +
          (step >= 4 ? T(560, 306, `付了 ${paid} 元`, 22, 'fill="#fff"') : "") +
          (now ? bubble(...now) : ""),
      );
      go.hidden = step >= 4;
      money.hidden = step < 4 || paid === sum();
      p.cap(step < 4 ? (step ? now[1] : "選好要買什麼、買幾個，再按「說」") : paid === sum() ? "Thank you! 剛剛好，錢付對了" : `They're waiting. 一共 ${sum()} 元，用硬幣和鈔票付剛剛好`.replace("They're waiting. ", ""));
    };
    const reset = () => ((step = 0), (paid = 0), show());
    let go = { hidden: false }, money = { hidden: true };
    seg(p.ctl, X.map((x) => x[0]), (k) => ((i = k), reset()), 0, "買什麼");
    btn(p.ctl, "多一個", () => ((n = Math.min(5, n + 1)), reset()));
    btn(p.ctl, "少一個", () => ((n = Math.max(1, n - 1)), reset()));
    go = btn(p.ctl, `${ic("speaker")}說`, () => {
      step++;
      show();
      talk(TALK()[step - 1][1]);
    }, "primary");
    money = el('<div class="sc-seg" role="group" aria-label="付錢"></div>');
    [1, 5, 10, 50, 100].forEach((v) => {
      const b = el(`<button type="button" class="sc-coin">${v} 元</button>`);
      b.onclick = () => {
        if (paid + v > sum()) return p.cap(`${paid + v} 元太多了，只要 ${sum()} 元，換小一點的`);
        paid += v;
        show();
        if (paid === sum()) talk("Thank you! Goodbye!");
      };
      money.append(b);
    });
    p.ctl.append(money);
    // 立體的便利商店（js/shop-ui.js）：拿著清單走進去，用同一段對話買東西
    if (L.ShopUI) btn(p.ctl, "走進店裡", () => L.ShopUI.visit({ icon: ic, E, say: (t, o = {}) => (L.Read && L.Read.talk ? L.Read.talk(t, { lang: "en", rate: o.slow ? 0.6 : 0.88 }) : Promise.resolve()), quiet: () => L.Read && L.Read.stop && L.Read.stop() }), "primary");
    show();
  };

  // ---------- 植物的水路：有顏色的水往上走 ----------
  S.xylem = (root) => {
    const p = frame(root, 640, 420, "一朵白花插在有顏色的水裡");
    const C = [["紅色的水", "#e4483b"], ["藍色的水", "#3f86c4"]];
    let k = 0, h = 0, bag = false;
    const mix = (a, b, t) => "#" + [1, 3, 5].map((o) => Math.round(parseInt(a.slice(o, o + 2), 16) * (1 - t) + parseInt(b.slice(o, o + 2), 16) * t).toString(16).padStart(2, "0")).join("");
    const show = () => {
      const col = C[k][1], up = Math.min(1, h / 8), dye = Math.max(0, Math.min(1, (h - 8) / 14)), y0 = 372, y1 = 126, tip = y0 - (y0 - y1) * up, low = 250 + h * 1.5;
      const petal = (a, r, s) => `<g transform="rotate(${a})"><path d="M0 0Q${-26 * s} ${-r * 0.6} ${-9 * s} ${-r}Q0 ${-r - 10} ${9 * s} ${-r}Q${26 * s} ${-r * 0.6} 0 0z" fill="${mix("#ffffff", col, dye * 0.42)}" ${LINE} stroke-width="3"/><g stroke="${col}" stroke-width="3" stroke-linecap="round" opacity="${f(dye)}"><path d="M0-14V${f(-14 - (r - 20) * dye)}M-3-24L${f(-10 * s * dye - 3)} ${f(-24 - (r - 34) * dye)}M3-24L${f(10 * s * dye + 3)} ${f(-24 - (r - 34) * dye)}" fill="none"/></g></g>`;
      p.draw(
        `<path d="M0 0H640V420H0z" fill="#e9f2ec"/><path d="M0 384H640V420H0z" fill="#c99a63"/><path d="M0 384H640" ${LINE}/>` +
          // 杯子
          `<path d="M150 232L166 384H274L290 232z" fill="#f4fbfd" ${LINE}/><path d="M${f(152 + (low - 236) * 0.105)} ${f(low)}L167 380H273L${f(288 - (low - 236) * 0.105)} ${f(low)}z" fill="${col}" opacity="0.72"/><ellipse cx="220" cy="${f(low)}" rx="${f(66 - (low - 236) * 0.1)}" ry="8" fill="${col}"/>` +
          // 莖和裡面的水管
          `<path d="M220 ${y0}V${y1}" stroke="${INK}" stroke-width="29" stroke-linecap="round"/><path d="M220 ${y0}V${y1}" stroke="#a9cf85" stroke-width="21" stroke-linecap="round"/>${[-6, 0, 6].map((d) => `<path d="M${220 + d} ${y0}V${y1}" stroke="#e7f2d8" stroke-width="3"/>${up > 0.01 ? `<path d="M${220 + d} ${y0}V${f(tip)}" stroke="${col}" stroke-width="3.4" stroke-linecap="round"/>` : ""}`).join("")}` +
          `<path d="M150 232L166 384H274L290 232" fill="none" ${LINE}/>` +
          // 葉子
          `<g><path d="M226 214Q280 158 352 184Q306 246 226 214z" fill="${LEAF}" ${LINE}/><path d="M228 212Q286 194 344 186" fill="none" stroke="${mix("#cfe6b8", col, up > 0.65 ? Math.min(1, (h - 5) / 6) : 0)}" stroke-width="4"/></g>` +
          (bag ? `<g><path d="M240 212Q250 128 330 132Q408 138 404 200Q398 256 320 262Q262 258 240 212z" fill="#fff" fill-opacity="0.38" ${LINE} stroke-dasharray="1 0"/><path d="M236 204l12 18" stroke="${RED}" stroke-width="8" stroke-linecap="round"/>${Array.from({ length: Math.min(16, Math.floor(h * 0.8)) }, (_, i) => `<path d="M${270 + ((i * 47) % 118)} ${150 + ((i * 31) % 90)}q-6 10 0 14q6-4 0-14z" fill="${WATER}" stroke="${SKY}" stroke-width="2.5"/>`).join("")}</g>` : "") +
          // 花
          `<g transform="translate(220 112)">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => petal(a, 84, 1)).join("")}${[22, 82, 142, 202, 262, 322].map((a) => petal(a, 54, 0.8)).join("")}<circle r="13" fill="${SUN}" ${LINE}/></g>` +
          // 放大鏡：莖的橫切面
          `<path d="M246 300L438 262" stroke="${INK}" stroke-width="3" stroke-dasharray="8 8"/><circle cx="510" cy="250" r="86" fill="#cfe3b4" ${LINE} stroke-width="8"/><circle cx="510" cy="250" r="66" fill="#e7f2d8" stroke="#8fae6d" stroke-width="3"/>${Array.from({ length: 10 }, (_, i) => { const a = rad(i * 36); return `<circle cx="${f(510 + 46 * Math.cos(a))}" cy="${f(250 + 46 * Math.sin(a))}" r="9" fill="${up > 0.3 ? col : "#fff"}" ${LINE} stroke-width="3"/>`; }).join("")}${T(510, 366, "把莖切開來看", 21)}`,
      );
      p.cap(h < 0.5 ? "白花剛插進去。過一段時間，會發生什麼事？" : up < 1 ? "水沿著莖裡細細的管子往上走" : dye < 0.25 ? "走到花了，花瓣上開始出現顏色" : bag && h > 14 ? "花瓣變色了。袋子裡的小水珠，是葉子散出來的水" : "顏色沿著花瓣的細紋散開，水真的從下面走上來了");
    };
    range(p.ctl, { min: 0, max: 24, value: 0, label: "過了多久", text: (v) => `${v} 小時` }, (v) => ((h = v), show()));
    seg(p.ctl, C.map((x) => x[0]), (i) => ((k = i), show()), 0, "水的顏色");
    toggle(p.ctl, "用塑膠袋套住葉子", false, (v) => ((bag = v), show()));
  };

  // ---------- 從花到果實 ----------
  S.bloom = (root) => {
    const p = frame(root, 640, 400, "一朵桃花慢慢變成桃子");
    range(p.ctl, { min: 0, max: 100, value: 0, label: "慢慢往右拉", text: (v) => (v < 12 ? "開花" : v < 38 ? "授粉" : v < 58 ? "花瓣掉落" : v < 86 ? "子房長大" : "桃子熟了") }, (v) => {
      const s = (a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
      const bee = s(6, 30), pol = s(18, 30), drop = s(38, 58), grow = s(52, 88), ripe = s(80, 100);
      const r = 16 + 92 * ease(grow), cy = 250 - 8 * grow, bx = v < 12 ? 566 - 236 * s(0, 12) : 352 - 20 * s(12, 24), by = v < 12 ? 70 + 60 * s(0, 12) : 122 - 14 * s(12, 24);
      const away = s(32, 42);
      const mix = (a, b, t) => "#" + [1, 3, 5].map((o) => Math.round(parseInt(a.slice(o, o + 2), 16) * (1 - t) + parseInt(b.slice(o, o + 2), 16) * t).toString(16).padStart(2, "0")).join("");
      const petal = (a, i) => `<g transform="translate(${f(Math.sin(rad(a)) * 60 * drop + (i % 2 ? 1 : -1) * 90 * drop)} ${f(190 * drop * drop + i * 6 * drop)}) rotate(${f(a + drop * 80 * (i % 2 ? 1 : -1))} 320 252)" opacity="${f(1 - s(52, 60))}"><path d="M320 252Q252 190 270 110Q320 66 370 110Q388 190 320 252z" fill="#f6b8c6" ${LINE}/><path d="M320 236Q312 170 318 118" fill="none" stroke="#e58aa0" stroke-width="3"/></g>`;
      const stamen = (x, y, i) => `<g opacity="${f(1 - s(56, 68))}"><path d="M320 246Q${f(320 + (x - 320) * 0.3)} ${f(y + 44)} ${x} ${y}" fill="none" stroke="${INK}" stroke-width="4"/><ellipse cx="${x}" cy="${y}" rx="11" ry="8" fill="${SUN}" ${LINE} stroke-width="3"/></g>`;
      const fruit = grow > 0.02 ? `<g><path d="M320 ${f(cy - r)}C${f(320 + r * 1.25)} ${f(cy - r * 1.1)} ${f(320 + r * 1.16)} ${f(cy + r * 0.7)} 320 ${f(cy + r)}C${f(320 - r * 1.16)} ${f(cy + r * 0.7)} ${f(320 - r * 1.25)} ${f(cy - r * 1.1)} 320 ${f(cy - r)}z" fill="${mix("#a9cf85", "#f6a08a", ripe)}" ${LINE} stroke-width="5"/>${grow > 0.35 ? `<path d="M320 ${f(cy - r * 0.82)}C${f(320 + r)} ${f(cy - r * 0.9)} ${f(320 + r * 0.95)} ${f(cy + r * 0.55)} 320 ${f(cy + r * 0.82)}C${f(320 - r * 0.95)} ${f(cy + r * 0.55)} ${f(320 - r)} ${f(cy - r * 0.9)} 320 ${f(cy - r * 0.82)}z" fill="${mix("#e7f2d8", "#fbe3b4", ripe)}"/><ellipse cx="320" cy="${f(cy)}" rx="${f(r * 0.36)}" ry="${f(r * 0.46)}" fill="#a9653a" ${LINE}/><ellipse cx="320" cy="${f(cy)}" rx="${f(r * 0.17)}" ry="${f(r * 0.26)}" fill="#f3e6cf" ${LINE} stroke-width="3"/>` : ""}</g>` : "";
      const label = (x, y, t, tx, ty) => `<path d="M${x} ${y}L${tx} ${ty}" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="5" fill="${INK}"/>${T(tx + (tx < 320 ? -4 : 4), ty + 7, t, 22, `style="text-anchor:${tx < 320 ? "end" : "start"}"`)}`;
      p.draw(
        `<path d="M0 0H640V400H0z" fill="#e3f0f3"/><path d="M-10 372Q160 356 320 322T660 262" fill="none" stroke="${INK}" stroke-width="27"/><path d="M-10 372Q160 356 320 322T660 262" fill="none" stroke="#8a5f3b" stroke-width="19"/><path d="M320 322V${f(cy + r * 0.7)}" stroke="${INK}" stroke-width="17"/><path d="M320 322V${f(cy + r * 0.7)}" stroke="${LEAF}" stroke-width="9"/><path d="M120 356Q92 296 40 300Q56 356 120 356z" fill="${LEAF}" ${LINE}/>` +
          [0, 72, 144, 216, 288].map((a, i) => (a === 144 || a === 216 ? "" : petal(a > 180 ? a - 360 : a, i))).join("") +
          petal(-34, 5) + petal(34, 6) +
          `<g opacity="${f(1 - s(64, 76))}"><path d="M288 262Q300 296 320 296T352 262L338 246H302z" fill="#8fae6d" ${LINE}/></g>` +
          [[236, 154], [268, 128], [372, 128], [404, 154]].map(([x, y], i) => stamen(x, y, i)).join("") +
          // 雌蕊：柱頭、花柱、子房
          `<g opacity="${f(1 - s(66, 78))}"><path d="M320 240V126" stroke="${INK}" stroke-width="13"/><path d="M320 240V126" stroke="#cfe3b4" stroke-width="6"/><ellipse cx="320" cy="122" rx="17" ry="10" fill="#cfe3b4" ${LINE}/>${pol > 0 ? [-9, 0, 9].map((d) => `<circle cx="${320 + d}" cy="${f(100 + 14 * pol)}" r="5" fill="${SUN}" ${LINE} stroke-width="2.5"/>`).join("") : ""}</g>` +
          (grow <= 0.02 ? `<circle cx="320" cy="250" r="19" fill="#a9cf85" ${LINE}/><circle cx="320" cy="250" r="6" fill="#f3e6cf" ${LINE} stroke-width="3"/>` : fruit) +
          (v < 44 ? `<g transform="translate(${f(bx + 210 * away)} ${f(by - 130 * away)})">${K("honeybee", -38, -38, 76)}</g>` : "") +
          (v < 6 ? label(240, 154, "雄蕊（有花粉）", 172, 120) + label(320, 120, "雌蕊", 440, 74) + label(320, 252, "子房", 508, 242) + label(392, 196, "花瓣", 486, 170) + label(300, 280, "花萼", 178, 286) : ""),
      );
      p.cap(v < 6 ? "一朵切開來看的桃花。找找看：花瓣、花萼、雄蕊、雌蕊" : v < 38 ? (pol > 0.5 ? "蜜蜂身上的花粉沾到雌蕊上，這就是授粉" : "蜜蜂來採花蜜，身上沾滿了花粉") : v < 58 ? "任務完成，花瓣一片一片掉下來" : v < 86 ? "雌蕊下面的子房慢慢長大，變成果實" : "桃子熟了！中間硬硬的核，包著種子");
    });
  };

  // ---------- 光會轉彎：雷射光、筷子、硬幣、彩虹 ----------
  S.refract = (root) => {
    const p = frame(root, 640, 380, "光從空氣進到水裡會轉彎");
    const N = 1.33, Y = 190;
    let mode = 0, r = null;
    const water = `<path d="M0 ${Y}H640V380H0z" fill="${WATER}" fill-opacity="0.75"/><path d="M0 ${Y}q32-7 64 0t64 0 64 0 64 0 64 0 64 0 64 0 64 0 64 0 64 0" fill="none" stroke="${SKY}" stroke-width="4"/>`;
    const V = [
      ["雷射光", { min: 0, max: 80, value: 45, label: "光斜斜的程度", text: (v) => `${v} 度` }, (a) => {
        const b = (Math.asin(Math.sin(rad(a)) / N) * 180) / Math.PI, x0 = 320 - 210 * Math.sin(rad(a)), y0 = Y - 210 * Math.cos(rad(a)), q = 176, x1 = 320 + q * Math.tan(rad(b)), y1 = Y + q, x2 = 320 + q * Math.tan(rad(a));
        return [`<path d="M0 0H640V380H0z" fill="#16314f"/><path d="M0 ${Y}H640V380H0z" fill="#2f6c8f"/><path d="M0 ${Y}H640" stroke="#bfe0ec" stroke-width="4"/>${T(70, 36, "空氣", 24, 'fill="#fff"')}${T(70, 364, "水", 24, 'fill="#fff"')}<path d="M320 24V356" stroke="#fff" stroke-width="2.5" stroke-dasharray="8 9" opacity="0.7"/>${a > 1 ? `<path d="M320 ${Y}L${f(Math.min(640, x2))} ${f(Math.min(y1, Y + (640 - 320) / Math.tan(rad(Math.max(1, a)))))}" stroke="#fff" stroke-width="3" stroke-dasharray="4 11" opacity="0.55"/>` : ""}<path d="M${f(x0)} ${f(y0)}L320 ${Y}L${f(x1)} ${f(y1)}" fill="none" stroke="#ff5a4a" stroke-width="16" opacity="0.28" stroke-linejoin="round"/><path d="M${f(x0)} ${f(y0)}L320 ${Y}L${f(x1)} ${f(y1)}" fill="none" stroke="#ff7a66" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><circle cx="320" cy="${Y}" r="8" fill="#fff"/><g transform="translate(${f(x0)} ${f(y0)}) rotate(${f(-a)})"><path d="M-14-46h28v50h-28z" fill="#54605d" stroke="#fff" stroke-width="3"/></g>`,
          a < 1 ? "直直地照下去，光不會轉彎" : `斜斜進到水裡，光轉了彎：${a} 度變成 ${Math.round(b)} 度。白色的虛線是沒有水的時候要走的路`];
      }],
      ["筷子", { min: 0, max: 60, value: 38, label: "筷子斜一點", text: (v) => `${v} 度` }, (a) => {
        const t = Math.tan(rad(a)), d = 150, x0 = 320, up = 150, end = x0 + d * t, seen = d / N;
        const stick = (o) => `<path d="M${f(x0 - up * t + o)} ${Y - up}L${x0 + o} ${Y}" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M${f(x0 - up * t + o)} ${Y - up}L${x0 + o} ${Y}" stroke="#d9a46a" stroke-width="10" stroke-linecap="round"/><path d="M${x0 + o} ${Y}L${f(end + o)} ${f(Y + seen)}" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M${x0 + o} ${Y}L${f(end + o)} ${f(Y + seen)}" stroke="#d9a46a" stroke-width="10" stroke-linecap="round"/>`;
        return [`<path d="M0 0H640V380H0z" fill="#f3efe2"/><path d="M196 84V340Q196 362 218 362H480Q502 362 502 340V84" fill="#f8fdfe" ${LINE}/><path d="M198 ${Y}H500V340Q500 360 480 360H218Q198 360 198 340z" fill="${WATER}" fill-opacity="0.7"/><path d="M198 ${Y}H500" stroke="${SKY}" stroke-width="4"/>${a > 4 ? `<path d="M${x0} ${Y}L${f(end)} ${Y + d}" stroke="${RED}" stroke-width="5" stroke-dasharray="9 9"/>${T(f(end) * 1 + 8 > 440 ? 560 : 560, 330, "真的在這裡", 20, `fill="${RED}"`)}<path d="M506 326L${f(end + 12)} ${Y + d}" stroke="${RED}" stroke-width="2.5"/>` : ""}${stick(0)}<path d="M212 100V336" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
          a < 5 ? "筷子直直插進去，看起來沒有斷，只是短了一點" : "從水裡出來的光轉了彎，水裡的那一截看起來往上翹，好像斷掉了"];
      }],
      ["碗裡的硬幣", { min: 0, max: 100, value: 0, label: "慢慢倒水", text: (v) => (v ? `${v}%` : "沒有水") }, (v) => {
        const bot = 330, rim = 200, level = bot - (bot - rim - 14) * (v / 100), cx = 356, eye = [92, 92], lip = [214, rim];
        // 從眼睛經過碗邊的那條線，水裡會往下彎：看得到碗底的哪裡
        const k = (lip[1] - eye[1]) / (lip[0] - eye[0]), xs = lip[0] + (level - lip[1]) / k, a = Math.atan(1 / k), b = Math.asin(Math.sin(a) / N), see = v ? xs + (bot - level) * Math.tan(b) : lip[0] + (bot - lip[1]) / k;
        const ok = see <= cx + 20;
        const eyeY = v ? xs + (bot - level) * Math.tan(b) : 0;
        return [`<path d="M0 0H640V380H0z" fill="#f7ecc8"/><path d="M0 352H640V380H0z" fill="#c99a63"/><path d="M0 352H640" ${LINE}/><path d="M${lip[0]} ${rim}Q222 338 300 342H412Q492 338 500 ${rim}" fill="${PAPER}" ${LINE} stroke-width="7"/>${v ? `<path d="M${f(214 + (level - rim) * 0.11)} ${f(level)}Q230 334 302 338H410Q486 334 ${f(500 - (level - rim) * 0.11)} ${f(level)}z" fill="${WATER}" fill-opacity="0.75"/><path d="M${f(214 + (level - rim) * 0.11)} ${f(level)}H${f(500 - (level - rim) * 0.11)}" stroke="${SKY}" stroke-width="4"/>` : ""}<ellipse cx="${cx}" cy="334" rx="24" ry="8" fill="${ok ? SUN : "#cfc6a6"}" ${LINE}/>${K("eye", eye[0] - 40, eye[1] - 40, 64)}<path d="M${eye[0] + 18} ${eye[1] + 14}L${v ? `${f(xs)} ${f(level)}L${f(Math.min(470, see))} ${bot}` : `${f(Math.min(486, see))} ${f(Math.min(bot, lip[1] + (486 - lip[0]) * k))}`}" fill="none" stroke="${RED}" stroke-width="5" stroke-dasharray="11 9"/><path d="M330 60h44l-8 34h-28z" fill="#9aa5a8" ${LINE}/>${v > 0 && v < 100 ? `<path d="M352 94V${f(level)}" stroke="${WATER}" stroke-width="10"/>` : ""}`,
          !v ? "碗邊擋住了，眼睛看不到碗底的硬幣" : ok ? "看到了！光從水裡出來會轉彎，剛好進到眼睛裡" : "水變多了，看得到的地方慢慢往硬幣靠近"];
      }],
      ["彩虹", { min: 0, max: 100, value: 60, label: "三稜鏡轉一轉", text: () => "" }, (v) => {
        const C = ["#e4483b", "#f08a35", "#f7c93c", "#58a657", "#3f86c4", "#4a4fa3", "#8d62b8"], N7 = ["紅", "橙", "黃", "綠", "藍", "靛", "紫"], open = 0.6 + v / 80, yy = (i) => 205 + (i - 2.2) * 17 * open;
        return [`<path d="M0 0H640V380H0z" fill="#101c2b"/><path d="M0 214L262 192" stroke="#fff" stroke-width="10" stroke-linecap="round"/>${C.map((c, i) => `<path d="M262 ${190 + i * 1.6}L${346 + i * 1.5} ${184 + i * 5}L640 ${f(yy(i))}" fill="none" stroke="${c}" stroke-width="${f(7 + 6 * open)}" stroke-linejoin="round"/>`).join("")}${C.map((c, i) => (open > 1.15 ? T(612, yy(i) - (i - 2.2) * 1.5 + 6, N7[i], 17, `fill="${i === 2 ? INK : "#fff"}"`) : "")).join("")}<path d="M300 86L396 284H204z" fill="#dff0f7" fill-opacity="0.32" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>${T(76, 190, "陽光", 22, 'fill="#fff"')}`,
          "陽光經過三稜鏡，每一種顏色轉彎的程度不一樣，就分開了。空中的小水滴也會這樣，所以有彩虹"];
      }],
    ];
    const show = (v) => {
      const [art, t] = V[mode][2](v);
      p.draw(art);
      p.cap(t);
    };
    const at = el("<div class='sc-seg-row'></div>");
    seg(p.ctl, V.map((x) => x[0]), (i) => {
      mode = i;
      at.innerHTML = "";
      r = range(at, V[i][1], show);
    }, 0, "看什麼");
    p.ctl.append(at);
  };

  // ---------- 螞蟻的路：氣味越走越濃 ----------
  S.ants = (root) => {
    root.innerHTML = `<div class="sc-stage sc-canvas"><canvas width="1280" height="760" role="img" aria-label="螞蟻從家裡出來找糖"></canvas></div><p class="sc-cap" role="status"></p><div class="sc-ctl"></div>`;
    const cv = root.querySelector("canvas"), x = cv.getContext("2d"), capAt = root.querySelector(".sc-cap"), ctl = root.querySelector(".sc-ctl");
    const cap = (t) => capAt.textContent !== t && (capAt.textContent = t);
    const GW = 128, GH = 76, W = 640, H = 380, cell = W / GW, nest = [92, 196];
    let smell = new Float32Array(GW * GH), back = new Float32Array(GW * GH), food = [], ants = [], run = null, wipe = false, home = 0, rub = null;
    const tile = document.createElement("canvas");
    tile.width = GW;
    tile.height = GH;
    const tx = tile.getContext("2d"), img = tx.createImageData(GW, GH);
    const reset = () => {
      smell.fill(0);
      back.fill(0);
      food = [];
      home = 0;
      ants = Array.from({ length: 70 }, (_, i) => ({ x: nest[0], y: nest[1], a: (i / 70) * Math.PI * 2, carry: false, t: Math.random() * 4, w: i * 0.06 }));
    };
    const at = (m, px, py) => {
      const i = Math.floor(px / cell), j = Math.floor(py / cell);
      return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : m[j * GW + i];
    };
    const put = (m, px, py, v) => {
      const i = Math.floor(px / cell), j = Math.floor(py / cell);
      if (i >= 0 && j >= 0 && i < GW && j < GH) m[j * GW + i] = Math.min(1, m[j * GW + i] + v);
    };
    const step = (dt) => {
      const keep = Math.exp(-dt * 0.055), keepB = Math.exp(-dt * 0.03);
      for (let i = 0; i < smell.length; i++) (smell[i] *= keep), (back[i] *= keepB);
      for (const n of ants) {
        if ((n.w -= dt) > 0) continue;
        n.t += dt;
        const m = n.carry ? back : smell, look = 17, sp = 0.62;
        // 三個方向聞一聞，往味道濃的那邊轉
        const s = [-sp, 0, sp].map((d) => at(m, n.x + Math.cos(n.a + d) * look, n.y + Math.sin(n.a + d) * look));
        let turn = (Math.random() - 0.5) * 5.2;
        if (Math.max(...s) > 0.012) turn = s[0] > s[1] && s[0] >= s[2] ? -5.5 : s[2] > s[1] ? 5.5 : turn * 0.3;
        if (n.carry && n.t > 1.2) {
          // 帶著糖的時候大概記得家的方向
          const h = Math.atan2(nest[1] - n.y, nest[0] - n.x), d = Math.atan2(Math.sin(h - n.a), Math.cos(h - n.a));
          turn = turn * 0.4 + d * 3.4;
        }
        for (const q of food) {
          const d = Math.hypot(q.x - n.x, q.y - n.y);
          if (!n.carry && q.n > 0 && d < 44) turn = Math.atan2(Math.sin(Math.atan2(q.y - n.y, q.x - n.x) - n.a), Math.cos(Math.atan2(q.y - n.y, q.x - n.x) - n.a)) * 9;
          if (!n.carry && q.n > 0 && d < 13) (n.carry = true), (n.a += Math.PI), (n.t = 0), q.n--;
        }
        n.a += turn * dt;
        n.x += Math.cos(n.a) * 58 * dt;
        n.y += Math.sin(n.a) * 58 * dt;
        if (n.x < 8 || n.x > W - 8) (n.a = Math.PI - n.a), (n.x = Math.max(8, Math.min(W - 8, n.x)));
        if (n.y < 8 || n.y > H - 8) (n.a = -n.a), (n.y = Math.max(8, Math.min(H - 8, n.y)));
        if (n.carry) put(smell, n.x, n.y, 0.2 * Math.exp(-n.t * 0.05) * dt * 9);
        else put(back, n.x, n.y, 0.12 * Math.exp(-n.t * 0.12) * dt * 6);
        if (Math.hypot(n.x - nest[0], n.y - nest[1]) < 20) {
          if (n.carry) (n.carry = false), (n.a += Math.PI), home++;
          n.t = 0;
        }
      }
    };
    const paint = () => {
      x.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
      x.fillStyle = "#e9dcb4";
      x.fillRect(0, 0, W, H);
      x.fillStyle = "#dccb98";
      for (let i = 0; i < 60; i++) x.fillRect((i * 157) % W, (i * 91) % H, 5, 3);
      for (let i = 0; i < smell.length; i++) {
        const v = Math.min(1, smell[i] * 1.6);
        img.data[i * 4] = 214;
        img.data[i * 4 + 1] = 82;
        img.data[i * 4 + 2] = 46;
        img.data[i * 4 + 3] = v * 170;
      }
      tx.putImageData(img, 0, 0);
      x.imageSmoothingEnabled = true;
      x.drawImage(tile, 0, 0, W, H);
      // 窩
      x.fillStyle = "#a9784a";
      x.strokeStyle = INK;
      x.lineWidth = 4;
      x.beginPath();
      x.ellipse(nest[0], nest[1] + 6, 50, 34, 0, 0, 7);
      x.fill();
      x.stroke();
      x.fillStyle = INK;
      x.beginPath();
      x.ellipse(nest[0], nest[1], 19, 13, 0, 0, 7);
      x.fill();
      for (const q of food) {
        for (let i = 0; i < Math.ceil(q.n / 6); i++) {
          const a = i * 2.4, r = 4.2 * Math.sqrt(i);
          x.save();
          x.translate(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r);
          x.rotate(a);
          x.fillStyle = "#fff";
          x.lineWidth = 2;
          x.fillRect(-5, -5, 10, 10);
          x.strokeRect(-5, -5, 10, 10);
          x.restore();
        }
      }
      for (const n of ants) {
        if (n.w > 0) continue;
        const c = Math.cos(n.a), s = Math.sin(n.a);
        x.fillStyle = INK;
        for (const [d, r] of [[-5, 3.4], [0, 2.2], [4.4, 2.6]]) {
          x.beginPath();
          x.arc(n.x + c * d, n.y + s * d, r, 0, 7);
          x.fill();
        }
        x.lineWidth = 1.1;
        x.beginPath();
        for (const d of [-2.4, 0, 2.4]) {
          x.moveTo(n.x + c * d - s * 5.4, n.y + s * d + c * 5.4);
          x.lineTo(n.x + c * d + s * 5.4, n.y + s * d - c * 5.4);
        }
        x.stroke();
        if (n.carry) {
          x.fillStyle = "#fff";
          x.lineWidth = 1.6;
          x.fillRect(n.x + c * 8 - 3, n.y + s * 8 - 3, 6, 6);
          x.strokeRect(n.x + c * 8 - 3, n.y + s * 8 - 3, 6, 6);
        }
      }
    };
    const say2 = () => {
      const left = food.reduce((a, q) => a + q.n, 0);
      if (!food.length) return cap("點一下地面，放一堆方糖，看螞蟻多久會找到");
      if (rub && rub > 0) return cap("氣味被擦掉了，螞蟻在那裡亂轉，重新找路");
      if (!left) return cap(`糖搬完了！一共搬了 ${home} 塊回家`);
      cap(home < 3 ? "有一隻找到了！牠回家的路上，會留下氣味（橘色）" : home < 20 ? "別的螞蟻跟著氣味走，路上的氣味越來越濃" : "走的螞蟻越多，氣味越濃，就排成一條線了");
    };
    const start = () => {
      if (run && run.on) return;
      let acc = 0;
      run = loop(cv, (dt) => {
        acc = Math.min(0.1, acc + dt * 1.5);
        while (acc > 0.022) (step(0.022), (acc -= 0.022));
        if (rub) rub = Math.max(0, rub - dt);
        paint();
        say2();
      });
    };
    const spot = (e) => {
      const q = cv.getBoundingClientRect();
      return [((e.clientX - q.left) / q.width) * W, ((e.clientY - q.top) / q.height) * H];
    };
    const clean = (px, py) => {
      for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (Math.hypot(i * cell - px, j * cell - py) < 32) (smell[j * GW + i] = 0), (back[j * GW + i] *= 0.2);
      rub = 5;
    };
    let down = false;
    cv.addEventListener("pointerdown", (e) => {
      const [px, py] = spot(e);
      down = true;
      if (wipe) clean(px, py);
      else {
        if (food.length > 2) food.shift();
        food.push({ x: Math.max(30, Math.min(W - 30, px)), y: Math.max(30, Math.min(H - 30, py)), n: 90 });
      }
      start();
    });
    cv.addEventListener("pointermove", (e) => down && wipe && clean(...spot(e)));
    for (const k of ["pointerup", "pointerleave", "pointercancel"]) cv.addEventListener(k, () => (down = false));
    btn(ctl, "放一堆糖", () => {
      if (food.length > 2) food.shift();
      food.push({ x: 420 + Math.random() * 170, y: 60 + Math.random() * 260, n: 90 });
      start();
    }, "primary");
    toggle(ctl, "拿抹布擦地", false, (v) => ((wipe = v), (cv.style.cursor = v ? "grab" : ""), cap(v ? "在橘色的路上擦一擦，看螞蟻會怎麼樣" : "")));
    btn(ctl, "重來", () => (reset(), start(), say2()));
    root.live = () => ({ ants, food, smell, wide: GW, tall: GH, nest }); // 立體畫面（js/unit-shows.js）看的
    reset();
    paint();
    say2();
  };

  // ---------- 地震來了：你要怎麼做 ----------
  S.quake = (root) => {
    const p = frame(root, 640, 360, "教室裡的地震演習");
    let st = "calm", kid = "stand", t0 = 0, amp = 0, run = null, fell = 0, sig = 0;
    const boy = (x, y, pose) =>
      pose === "under"
        ? `<g transform="translate(${x} ${y})"><path d="M-46 0Q-50-34-14-38L26-32Q44-26 40 0z" fill="${RED}" ${LINE}/><circle cx="46" cy="-20" r="21" fill="#f2c9a5" ${LINE}/><path d="M25-24a21 21 0 0 1 40-8q-18-6-22 2z" fill="${INK}"/><path d="M22-34q14-18 40-14M60-2l14-30" fill="none" ${LINE} stroke-width="11"/><path d="M22-34q14-18 40-14M60-2l14-30" fill="none" stroke="#f2c9a5" stroke-width="5" stroke-linecap="round"/></g>`
        : kit.kid(x, y, RED, 0.62, 0);
    const paint = (t = 0) => {
      const s = still() ? 0 : amp, dx = s * (Math.sin(t * 41) * 5 + Math.sin(t * 67) * 3), dy = s * Math.sin(t * 53) * 3, sw = s * Math.sin(t * 6.2) * 24;
      const lamp = (x) => `<g transform="translate(${x} 0) rotate(${f(sw)})"><path d="M0 0V44" ${LINE}/><path d="M-44 44h88l-12 18h-64z" fill="${SUN}" ${LINE}/></g>`;
      const book = (i, x, y) => { const k = Math.max(0, Math.min(1, (fell - i * 0.22) * 2.2)); return `<g transform="translate(${f(x - k * (24 + i * 7))} ${f(y + k * k * (302 - y - i * 3))}) rotate(${f(k * (150 + i * 40))})"><path d="M-7-26h14v52h-14z" fill="${[RED, SKY, LEAF, SUN, "#8d62b8"][i % 5]}" ${LINE} stroke-width="3"/></g>`; };
      const kx = { stand: 250, under: 240, run: 108, window: 548, out: 86 }[kid];
      p.draw(
        `<path d="M0 0H640V360H0z" fill="#101c2b"/><g transform="translate(${f(dx)} ${f(dy)})"><path d="M8 0H632V310H8z" fill="#f3e7c8"/><path d="M8 306H632V360H8z" fill="#c99a63"/><path d="M8 306H632" ${LINE}/>` +
          `<path d="M42 116H128V306H42z" fill="#b98354" ${LINE}/><circle cx="116" cy="216" r="6" fill="${SUN}" ${LINE} stroke-width="3"/>${T(85, 104, "門", 19)}` +
          `<path d="M500 70H606V206H500z" fill="#bfe0ec" ${LINE} stroke-width="6"/><path d="M553 70V206M500 138H606" ${LINE}/>${fell > 0.5 ? `<path d="M512 82l22 26-10 20 20 24M596 150l-18 18 8 30" fill="none" stroke="#fff" stroke-width="4"/><path d="M506 298l12-10 6 12zM580 300l10-14 8 14z" fill="#dff0f7" ${LINE} stroke-width="2.5"/>` : ""}` +
          `<path d="M176 78H312V146H176z" fill="#2f5a4a" ${LINE} stroke-width="6"/>${T(244, 120, "地震演習", 22, 'fill="#fff"')}` +
          `${lamp(220)}${lamp(440)}` +
          `<path d="M408 118H480V306H408z" fill="#d9a46a" ${LINE}/><path d="M408 180H480M408 242H480" ${LINE}/>${[0, 1, 2, 3, 4].map((i) => book(i, 420 + i * 12, i % 2 ? 152 : 212)).join("")}` +
          // 桌子
          `${kid === "under" ? boy(kx, 304, "under") : ""}<path d="M170 212H330V228H170z" fill="#e3c08c" ${LINE} stroke-width="5"/><path d="M182 228V306M318 228V306" ${LINE} stroke-width="7"/>` +
          (kid !== "under" ? (kid === "stand" ? boy(366, 304) : boy(kx, 304)) : "") +
          ((kid === "run" || kid === "window") && st === "shake" ? `<g>${T(kx + 34, 176, "!", 54, `fill="${RED}" font-weight="900"`)}</g>` : "") +
          `</g>` + (s > 0 ? `<path d="M20 344l16-18 14 26 16-32 14 28 16-18 14 14" fill="none" stroke="${SUN}" stroke-width="5" stroke-linejoin="round" opacity="${f(0.4 + 0.6 * s)}"/>` : ""),
      );
    };
    const live = () => {
      run = loop(p.svg, (dt, t) => {
        const u = (t0 += dt);
        if (st === "shake") {
          amp = u < 1.2 ? 0.25 * (u / 1.2) : u < 7 ? 0.35 + 0.65 * Math.min(1, (u - 1.2) / 1.2) : Math.max(0, 1 - (u - 7) / 2);
          fell = Math.max(fell, (u - 2) / 2);
          if (u > 9) {
            st = "after";
            amp = 0;
            p.cap(kid === "under" ? "停了。你保護了頭和脖子，做得很好！接下來要怎麼離開？" : "停了。這次很危險，下次記得先趴下、掩護、穩住。接下來要怎麼離開？");
            menu();
          }
        }
        paint(t);
        if (st !== "shake") return false;
      });
    };
    const act = (k, t) => {
      kid = k;
      p.cap(t);
      paint(t0);
    };
    const row = el('<div class="sc-guess"></div>');
    p.ctl.append(row);
    const menu = () => {
      row.innerHTML = "";
      if (st === "calm")
        btn(row, "地震來了！", () => {
          st = "shake";
          t0 = 0;
          fell = 0;
          kid = "stand";
          p.cap("搖起來了！你要怎麼做？快選！");
          menu();
          live();
        }, "primary");
      else if (st === "shake") {
        btn(row, "躲到桌下，抓住桌腳", () => act("under", "很好！趴下、掩護、穩住。桌子移動，你也跟著桌子移動"));
        btn(row, "跑出教室", () => act("run", "站不穩，又有東西掉下來，跑的時候最容易受傷！快躲到桌下"));
        btn(row, "站到窗戶旁邊看", () => act("window", "玻璃會碎，窗戶旁邊很危險！快躲到桌下"));
      } else if (st === "after") {
        btn(row, "用書包保護頭，走樓梯", () => ((st = "end"), act("out", "對！不推、不跑、不說話，走到空曠的地方集合"), menu()));
        btn(row, "坐電梯比較快", () => p.cap("電梯可能會停電、卡住，不可以坐。再選一次"));
        btn(row, "回去拿玩具", () => p.cap("還可能有餘震，先離開，不要回去拿東西。再選一次"));
      } else btn(row, "再演習一次", () => ((st = "calm"), (kid = "stand"), (fell = 0), paint(), menu(), p.cap("準備好了嗎？")), "primary");
    };
    menu();
    paint();
    p.cap("在教室上課。按下按鈕，練習地震來的時候要怎麼做");
  };

  // ---------- 渡海：帶三樣東西上船 ----------
  S.voyage = (root) => {
    const p = frame(root, 640, 380, "從福建坐船到臺灣的地圖");
    const hoe = `<path d="M9 31L23 5" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/><path d="M9 31L23 5" stroke="#d9a46a" stroke-width="2.6" stroke-linecap="round"/><path d="M21 3l10 7-3 6-10-7z" fill="#9aa5a8" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
    const mazu = `<path d="M6 31Q7 15 16 15T26 31z" fill="#e4483b" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="16" cy="11.5" r="5.2" fill="#f2c9a5" stroke="${INK}" stroke-width="1.6"/><path d="M8.5 7.5h15l-1.5-5.5H10z" fill="#f7c93c" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M11.5 8v3.5M14.5 8v2.5M17.5 8v2.5M20.5 8v3.5" stroke="#f7c93c" stroke-width="1.2"/><circle cx="14.2" cy="12" r=".8" fill="${INK}"/><circle cx="17.8" cy="12" r=".8" fill="${INK}"/><path d="M12 20q4 4 8 0" fill="none" stroke="#f7c93c" stroke-width="1.8"/>`;
    const X = [["水", "droplet"], ["乾糧", "rice-ball"], ["種子", "seedling"], ["鋤頭", hoe], ["媽祖像", mazu], ["一袋錢", "coin"]];
    const pic = (n, x, y, s) => (n[0] === "<" ? `<g transform="translate(${x} ${y}) scale(${s / 32})">${n}</g>` : K(n, x, y, s));
    const D = L.LandData, X0 = (lon) => 470 + (lon - 121) * 96, Y0 = (lat) => 176 - (lat - 23.65) * 105;
    const land = D ? `<path d="M${D.outline.map(([a, b]) => `${f(X0(a))} ${f(Y0(b))}`).join("L")}z" fill="#cfdcae" ${LINE}/>${(D.islands || []).map((o) => `<path d="M${o.pts.map(([a, b]) => `${f(X0(a))} ${f(Y0(b))}`).join("L")}z" fill="#cfdcae" stroke="${INK}" stroke-width="2"/>`).join("")}` : "";
    const A = [92, 96], B = [X0(120.12), Y0(23.02)];
    let bag = new Set(), k = 0, busy = false, wave = 0;
    const at = (u) => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u + Math.sin(u * Math.PI) * 34];
    const ship = (x, y, r = 0) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><path d="M-34 0H36L24 18H-24z" fill="#a9653a" ${LINE}/><path d="M0 0V-46" ${LINE}/><path d="M4-44Q34-34 30-8H4z" fill="${PAPER}" ${LINE}/><path d="M-4-36Q-24-28-22-8H-4z" fill="${PAPER}" ${LINE}/></g>`;
    const show = (r = 0) => {
      const [x, y] = at(k);
      p.draw(
        `<path d="M0 0H640V380H0z" fill="#a9d0e4"/><path d="M190 0Q236 120 210 200T268 380H372Q318 280 334 190T300 0z" fill="#3b6f94"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${214 + (i % 3) * 32 + (i > 5 ? 40 : i > 2 ? 14 : 0)} ${40 + Math.floor(i / 3) * 122 + (i % 2) * 26 + wave}q10-9 20 0t20 0" fill="none" stroke="#cfe4ee" stroke-width="4" stroke-linecap="round"/>`).join("")}<text transform="translate(262 190) rotate(82)" font-size="24" text-anchor="middle" fill="#fff" font-weight="700">黑水溝</text>` +
          `<path d="M-10-10H96Q70 40 104 66T60 128 92 190 40 260 66 330 20 390H-10z" fill="#e3d3a6" ${LINE}/>${T(38, 84, "福建", 22)}${land}${T(488, 150, "臺灣", 26)}<circle cx="${f(B[0])}" cy="${f(B[1])}" r="7" fill="${RED}" ${LINE} stroke-width="3"/>${T(f(B[0]) - 34, f(B[1]) + 34, "臺南", 19)}<path d="M${A[0]} ${A[1]}Q${f((A[0] + B[0]) / 2)} ${f((A[1] + B[1]) / 2 + 68)} ${f(B[0])} ${f(B[1])}" fill="none" stroke="${RED}" stroke-width="4" stroke-dasharray="10 10" opacity="0.7"/>${ship(x, y - 6, r)}` +
          [...bag].map((i, n) => `<g transform="translate(${430 + n * 66} 310)"><rect width="58" height="58" rx="12" fill="${PAPER}" ${LINE}/>${pic(X[i][1], 9, 9, 40)}</g>`).join(""),
      );
    };
    const has = (n) => [...bag].some((i) => X[i][0] === n);
    const sail = async () => {
      busy = true;
      lock();
      const go = (to, ms, rock) => new Promise((ok) => {
        const from = k;
        tween(p.svg, ms, (t) => ((k = from + (to - from) * t), (wave = still() ? 0 : Math.sin(t * 20) * 3 * rock), show(still() ? 0 : Math.sin(t * 26) * 5 * rock)), ok);
      });
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      p.cap("開船了，靠風往前走");
      await go(0.22, 1500, 0.5);
      p.cap(has("水") ? "突然沒有風，船停了三天。還好帶了水，大家分著喝" : "突然沒有風，船停了三天。沒有帶水，大家口好渴，只能等下雨");
      await wait(3600);
      p.cap("到黑水溝了！水流好急，浪好大");
      await go(0.56, 2600, 2.4);
      p.cap(has("媽祖像") ? "大家一起求媽祖保佑，心裡比較不害怕。船過了黑水溝" : "大家抓緊船邊，好害怕。船總算過了黑水溝");
      await wait(3600);
      p.cap(has("乾糧") ? "還有乾糧可以吃，再撐一下就到了" : "沒有東西吃了，肚子好餓，只能忍著");
      await go(1, 2400, 0.8);
      await wait(900);
      const farm = has("種子") && has("鋤頭");
      p.cap(farm ? "到臺灣了！有種子和鋤頭，可以開墾，種下第一塊田" : has("種子") || has("鋤頭") ? `到臺灣了！只有${has("種子") ? "種子" : "鋤頭"}，還要跟別人借${has("種子") ? "鋤頭" : "種子"}，才能開始種田` : "到臺灣了！沒有種子也沒有鋤頭，只好先幫別人種田，慢慢存錢");
      busy = false;
      lock();
    };
    const row = el('<div class="sc-seg" role="group" aria-label="選三樣東西"></div>');
    p.ctl.append(row);
    X.forEach((o, i) => {
      const b = el(`<button type="button" aria-pressed="false">${E(o[0])}</button>`);
      b.onclick = () => {
        if (bag.has(i)) bag.delete(i);
        else if (bag.size >= 3) return p.cap("船很小，只能帶三樣。先拿掉一樣，再換別的");
        else bag.add(i);
        b.setAttribute("aria-pressed", String(bag.has(i)));
        k = 0;
        show();
        lock();
        p.cap(bag.size < 3 ? `船很小，只能帶三樣。還可以選 ${3 - bag.size} 樣` : "選好了，出發吧！");
      };
      row.append(b);
    });
    const go = btn(p.ctl, "開船", () => !busy && ((k = 0), sail()), "primary");
    const lock = () => {
      go.disabled = busy || bag.size < 3;
      row.querySelectorAll("button").forEach((b) => (b.disabled = busy));
    };
    show();
    lock();
    p.cap("三百年前，你要坐木船到臺灣。船很小，只能帶三樣東西，你要帶什麼？");
  };

  // ---------- 開港：四個港口，東西進進出出 ----------
  S.ports = (root) => {
    const p = frame(root, 640, 520, "清朝時開放的四個港口");
    const D = L.LandData, X0 = (lon) => 372 + (lon - 121) * 128, Y0 = (lat) => 250 - (lat - 23.65) * 134;
    const land = D ? `<path d="M${D.outline.map(([a, b]) => `${f(X0(a))} ${f(Y0(b))}`).join("L")}z" fill="#cfdcae" ${LINE}/>` : "";
    const hills = `<path d="M${f(X0(121.5))} ${f(Y0(24.7))}L${f(X0(121.2))} ${f(Y0(24.1))} ${f(X0(120.98))} ${f(Y0(23.5))} ${f(X0(120.84))} ${f(Y0(22.9))}" fill="none" stroke="#8fae6d" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>`;
    const P = [
      ["淡水", 121.42, 25.17, [-150, -8], "茶葉、樟腦", ["teacup-without-handle", "wood"], "淡水：山坡上的茶、山裡的樟腦，從這裡上船。1869 年，烏龍茶從淡水運到紐約"],
      ["基隆", 121.75, 25.14, [96, -34], "煤、樟腦", ["rock", "wood"], "基隆（以前寫雞籠）：附近的山裡挖得到煤，輪船要燒煤才能開"],
      ["安平", 120.16, 23.0, [-150, 6], "糖", ["candy"], "安平（在臺南）：南部平原種的甘蔗，做成糖，從這裡賣出去"],
      ["高雄", 120.27, 22.61, [-150, 44], "糖", ["candy"], "高雄（以前叫打狗）：也賣糖，後來變成很大的港口"],
    ];
    let i = 0, way = 0, stop = () => {};
    const draw = (u) => {
      const q = P[i], x = X0(q[1]), y = Y0(q[2]), [dx, dy] = q[3], d = way ? 1 - u : u, sx = x + dx * (0.2 + 0.8 * d), sy = y + dy * (0.2 + 0.8 * d);
      const load = way ? ["thread", "soap"] : q[5];
      p.draw(
        `<path d="M0 0H640V520H0z" fill="#b9dbe8"/>${Array.from({ length: 12 }, (_, n) => `<path d="M${20 + (n % 2) * 40 + (n > 5 ? 500 : 0)} ${50 + (n % 6) * 80}q10-9 20 0t20 0" fill="none" stroke="#e4f1f4" stroke-width="4" stroke-linecap="round"/>`).join("")}${land}${hills}` +
          `${T(X0(121.2), Y0(24.66), "茶", 24, `fill="${LEAF}" font-weight="900"`)}${T(X0(120.45), Y0(23.4), "甘蔗", 21, `fill="#8a5a0e" font-weight="900"`)}` +
          P.map((r, n) => { const a = X0(r[1]), b = Y0(r[2]); return `<circle cx="${f(a)}" cy="${f(b)}" r="${n === i ? 13 : 9}" fill="${n === i ? RED : PAPER}" ${LINE}/>${T(a + (n === 1 ? 44 : n === 0 ? -10 : 42), b + (n === 0 ? -20 : n === 1 ? 6 : 8), r[0], 22)}`; }).join("") +
          `<path d="M${f(x)} ${f(y)}L${f(x + dx)} ${f(y + dy)}" stroke="${RED}" stroke-width="4" stroke-dasharray="9 9" opacity="0.7"/><g transform="translate(${f(sx)} ${f(sy)})"><path d="M-46 0H48L34 24H-34z" fill="#54605d" ${LINE}/><path d="M-4 0V-34h18V0" fill="${RED}" ${LINE}/><path d="M6-40q-10-14 4-24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>${load.map((n, m) => K(n, -40 + m * 58, -34, 34)).join("")}</g>` +
          `<g transform="translate(24 ${way ? 428 : 428})"><rect width="230" height="70" rx="14" fill="${PAPER}" ${LINE}/>${T(115, 30, way ? "買進來" : "賣出去", 19)}${T(115, 57, way ? "布、日用品、鴉片" : q[4], 22, 'font-weight="900"')}</g>`,
      );
    };
    const show = () => {
      stop();
      stop = tween(p.svg, 2200, (k) => draw(ease(k)));
      p.cap(way ? "外國的船載著布、日用品來，也載來了鴉片。鴉片讓很多人上癮，傷了身體，也花光了錢" : P[i][6]);
    };
    seg(p.ctl, P.map((x) => x[0]), (n) => ((i = n), show()), 0, "選一個港口");
    let ready = false;
    seg(p.ctl, ["賣出去", "買進來"], (n) => ((way = n), ready && show()), 0, "進還是出");
    ready = true;
  };
})(typeof window !== "undefined" ? window : globalThis);
