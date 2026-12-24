(function (g) {
  "use strict";
  // 「你的聲音」（2026-12-24）：家長專區的一頁。錄幾句話，孩子答對的時候聽到的是家人，不是機器。
  // 規則、存在哪裡、什麼時候放在 js/voices.js；錄音用「我念念看」同一套（js/shadow.js）。
  const L = (g.LS = g.LS || {});
  const V = () => L.Voices;
  let d = null; // app.js 給的：{ E, icon, notice, safe, crumb, pageHead, parentOnly, state }
  const WHO = ["爸爸", "媽媽", "阿公", "阿嬤"];
  const WHEN = {
    right: ["答對的時候", "大約每答對五題，放一次"],
    fixed: ["以前錯的，今天答對", "錯過的字和題目，這次答對時放"],
    done: ["做完的時候", "練完一輪、讀完一課時放"],
  };
  // 不知道說什麼的時候，照著念。說他做了什麼、你的心情；不說「你好聰明」
  const LINES = {
    right: ["答對了！{who}好開心！", "{who}好喜歡看你想答案的樣子。", "對了！{who}幫你拍拍手！", "耶！給你一個大大的讚！"],
    fixed: ["上次錯的，今天答對了！{who}好高興！", "你沒有放棄，所以學會了！", "一次一次練，真的有用！"],
    done: ["今天的做完了！過來讓{who}抱一個。", "做完了！來跟{who}說，今天學了什麼？", "你從頭做到最後，{who}好高興！"],
  };
  const ID = "home-voice"; // 錄音機裡這一段的名字
  let pick = { who: "爸爸", own: "", sid: "", when: "right", line: 0 };
  let made = null; // 錄好、還沒存的

  const kids = () => d.state().students.filter((s) => !L.Profiles.isAdult(s));
  const nameOf = (sid) => (kids().find((s) => s.id === sid) || {}).name || "";
  const who = () => (pick.who === "own" ? pick.own.trim() || "家人" : pick.who);
  const text = () => {
    const all = LINES[pick.when],
      t = all[pick.line % all.length].replace(/\{who\}/g, who());
    return pick.sid ? `${nameOf(pick.sid)}，${t}` : t;
  };
  const sec = (ms) => `${(ms / 1000).toFixed(1)} 秒`;
  const bars = (wave, cls = "") => `<span class="vo-wave ${cls}" aria-hidden="true">${(wave || Array(V().BARS).fill(0.05)).map((v) => `<i style="--v:${Math.max(0.05, v)}"></i>`).join("")}</span>`;
  const radio = (name, value, label, on, more = "") => `<label class="vo-pick"><input type="radio" name="${name}" value="${d.E(value)}"${on ? " checked" : ""}><span>${label}</span>${more}</label>`;

  function deskHTML() {
    const E = d.E,
      list = kids();
    return (
      `<section class="vo-desk" aria-labelledby="vo-line"><div class="vo-set"><fieldset><legend>誰說的</legend><div>${WHO.map((x) => radio("vo-who", x, x, pick.who === x)).join("")}${radio("vo-who", "own", "自己寫", pick.who === "own")}<input type="text" id="vo-own" maxlength="8" aria-label="誰說的，自己寫" placeholder="例如：姊姊" value="${E(pick.own)}"${pick.who === "own" ? "" : " hidden"}></div></fieldset>` +
      (list.length > 1 ? `<fieldset><legend>說給誰聽</legend><div>${radio("vo-sid", "", "每個孩子", !pick.sid)}${list.map((s) => radio("vo-sid", s.id, E(s.name), pick.sid === s.id)).join("")}</div></fieldset>` : "") +
      `<fieldset class="is-when"><legend>什麼時候放</legend><div>${V().WHEN.map((w) => radio("vo-when", w, `<b>${WHEN[w][0]}</b><small>${WHEN[w][1]}</small>`, pick.when === w)).join("")}</div></fieldset></div>` +
      `<div class="vo-stage" data-state="idle"><p class="vo-hint">照著念，或說你自己的話</p><p class="vo-line" id="vo-line">${E(text())}</p><button type="button" class="vo-swap">${d.icon("refresh")}換一句</button>${bars(null, "is-live")}` +
      `<div class="vo-go"><button type="button" class="vo-rec" aria-label="開始錄音"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="vo-track" cx="60" cy="60" r="54"/><circle class="vo-ring" cx="60" cy="60" r="54" pathLength="100"/></svg><i></i></button><div class="vo-after" hidden><button type="button" class="secondary" data-vo-play>${d.icon("play")}聽聽看</button><button type="button" class="big" data-vo-save>${d.icon("check")}存起來</button><button type="button" class="quiet" data-vo-redo>${d.icon("refresh")}重錄</button></div></div><p class="vo-now" role="status">按紅色的按鈕開始，說完再按一次。一句最長八秒</p></div></section>`
    );
  }
  function listHTML(clips) {
    const E = d.E;
    if (!clips.length) return `<div class="vo-none">${L.Joy ? `<span aria-hidden="true">${L.Joy.figure("heart")}</span>` : ""}<p>還沒有錄。錄三、四句就夠了，孩子每次聽到的會換著來</p></div>`;
    return `<ul class="vo-list">${clips
      .map(
        (c) =>
          `<li data-id="${E(c.id)}"><button type="button" class="vo-play" data-vo-listen aria-label="聽${E(c.who)}說的這一句">${d.icon("play")}</button><div class="vo-about"><p><b>${E(c.who)}</b><span>${E(WHEN[c.when][0])}</span></p><p><small>${c.sid ? (nameOf(c.sid) ? `說給${E(nameOf(c.sid))}聽` : "那個孩子已經刪除，不會放") : "說給每個孩子聽"}，${sec(c.ms)}</small></p></div>${bars(c.wave)}<button type="button" class="vo-del" data-vo-del>刪掉</button></li>`,
      )
      .join("")}</ul>`;
  }

  async function page(root, deps) {
    d = deps;
    made = null;
    if (!nameOf(pick.sid)) pick.sid = "";
    const ok = V().can() && L.Shadow && L.Shadow.supported();
    root.innerHTML =
      d.crumb() +
      d.pageHead("你的聲音", "孩子答對的時候，偶爾會聽到你說的話。錄幾句，換著放") +
      `<div class="stack vo-page">${ok ? deskHTML() : `<section class="card"><p>這個瀏覽器不能錄音。用 Safari 或 Chrome 打開，並允許使用麥克風，就可以錄</p></section>`}<section class="vo-saved" aria-labelledby="vo-saved-title"><h2 id="vo-saved-title">錄好的</h2><div data-vo-list></div></section>` +
      `<section class="vo-notes"><p><b>錄音只在這台裝置</b>不會上傳、不會同步，備份檔裡也沒有。孩子用平板，就在平板上錄</p><p><b>說他做了什麼，比說「好聰明」有用</b>一項有名的研究發現，做對時聽到「你好聰明」的孩子，後來遇到難題比較不想再試；聽到「你很努力」的，比較願意試（Mueller 和 Dweck，1998）</p><p><b>不會每題都放</b>放太多就不稀奇了。音效關掉的時候也不會放；晚上九點以後會小聲一點</p></section></div>`;
    await draw(root);
    if (ok) bind(root);
  }
  async function draw(root, flash = "") {
    const box = root.querySelector("[data-vo-list]");
    if (!box) return;
    let clips = [];
    try {
      clips = V().can() ? await V().all() : [];
    } catch (e) {
      box.innerHTML = `<p class="muted">${d.E(e.message || "錄音打不開")}</p>`;
      return;
    }
    if (!box.isConnected) return;
    box.innerHTML = listHTML(clips);
    if (flash) {
      const li = box.querySelector(`[data-id="${flash}"]`);
      if (li) li.classList.add("is-new");
    }
    box.querySelectorAll("li[data-id]").forEach((li) => {
      const c = clips.find((x) => x.id === li.dataset.id),
        play = li.querySelector("[data-vo-listen]"),
        del = li.querySelector("[data-vo-del]");
      play.onclick = d.safe(async () => {
        if (li.classList.contains("is-on")) return V().stop();
        box.querySelectorAll(".is-on").forEach((x) => x.classList.remove("is-on"));
        li.classList.add("is-on");
        li.style.setProperty("--ms", `${c.ms}ms`);
        const ok = await hear(c);
        li.classList.remove("is-on");
        if (!ok && L.Sfx && !L.Sfx.on()) d.notice("音效關著，聽不到。到孩子的畫面，點右上角的名字，把音效打開");
      });
      // 刪掉要按兩次，不會一不小心就刪了
      let sure = 0;
      del.onclick = d.safe(async () => {
        d.parentOnly();
        if (!sure) {
          del.textContent = "真的刪掉？";
          del.classList.add("is-sure");
          sure = setTimeout(() => {
            sure = 0;
            del.textContent = "刪掉";
            del.classList.remove("is-sure");
          }, 4000);
          return;
        }
        clearTimeout(sure);
        await V().remove(c.id);
        await draw(root);
        d.notice("刪掉了");
      });
    });
  }
  const hear = (c) => V().play(c);

  function bind(root) {
    const stage = root.querySelector(".vo-stage"),
      line = root.querySelector(".vo-line"),
      now = root.querySelector(".vo-now"),
      rec = root.querySelector(".vo-rec"),
      after = root.querySelector(".vo-after"),
      live = root.querySelector(".vo-wave.is-live"),
      own = root.querySelector("#vo-own");
    const S = L.Shadow;
    const fresh = () => {
      line.textContent = text();
      if (made && stage.dataset.state === "review") tell(saveAs());
    };
    // 錄好以後：先說清楚會存成誰說的、什麼時候放（手機上要捲下去才看得到選了什麼）
    const saveAs = () => {
      const list = kids(),
        to = pick.sid ? nameOf(pick.sid) : list.length > 1 ? "每個孩子" : (list[0] || {}).name || "孩子";
      return `錄了 ${sec(made.ms)}。${who()}說的，${to}${{ right: "答對的時候", fixed: "把以前錯的答對時", done: "做完的時候" }[pick.when]}聽到`;
    };
    root.querySelectorAll('input[name="vo-who"]').forEach((x) => (x.onchange = () => {
      pick.who = x.value;
      own.hidden = x.value !== "own";
      if (!own.hidden) own.focus();
      fresh();
    }));
    own.oninput = () => ((pick.own = own.value), fresh());
    root.querySelectorAll('input[name="vo-sid"]').forEach((x) => (x.onchange = () => ((pick.sid = x.value), fresh())));
    root.querySelectorAll('input[name="vo-when"]').forEach((x) => (x.onchange = () => ((pick.when = x.value), (pick.line = 0), fresh())));
    root.querySelector(".vo-swap").onclick = () => (pick.line++, fresh());

    const tell = (t) => (now.textContent = t);
    const go = (state) => {
      stage.dataset.state = state;
      after.hidden = state !== "review";
      rec.hidden = state === "review";
      rec.setAttribute("aria-label", state === "rec" ? "說完了，停止錄音" : "開始錄音");
    };
    const flat = () => live.querySelectorAll("i").forEach((x) => x.style.setProperty("--v", 0.05));
    let at = 0;
    const onLevel = (v) => {
      // 聲音往左流過去：看得到有沒有錄到
      if (stage.dataset.state !== "rec") return;
      const all = live.children;
      at = (at + 1) % 2;
      if (at) return;
      for (let i = 0; i < all.length - 1; i++) all[i].style.setProperty("--v", all[i + 1].style.getPropertyValue("--v") || 0.05);
      all[all.length - 1].style.setProperty("--v", Math.max(0.05, Math.min(1, v * 1.5)).toFixed(2));
    };
    const start = async () => {
      d.parentOnly();
      V().stop();
      S.unlock();
      made = null;
      go("ask");
      tell("正在打開麥克風……");
      let clip = null;
      try {
        clip = await S.record(ID, {
          limit: V().LIMIT,
          onLevel,
          onStart: () => {
            if (!stage.isConnected) return S.cancel();
            stage.style.setProperty("--ms", `${V().LIMIT}ms`);
            go("rec");
            tell("錄音中。說完再按一次");
          },
        });
      } catch (e) {
        go("idle");
        flat();
        tell(S.explain(e).replace("再按一次「我念念看」", "再按一次紅色的按鈕").replace("可以先用「聽例句」跟著念。", "換 Safari 或 Chrome 試試。"));
        return;
      }
      if (!stage.isConnected) return;
      if (!clip) {
        go("idle");
        flat();
        return;
      }
      go("ask");
      tell("整理一下……");
      const x = await S.samples(ID);
      made = x ? V().tidy(x.data, x.rate) : null;
      if (!stage.isConnected) return;
      if (!made || made.ms < 300) {
        made = null;
        go("idle");
        flat();
        tell("沒有錄到聲音。靠近麥克風一點，再錄一次");
        return;
      }
      [...live.children].forEach((x, i) => x.style.setProperty("--v", Math.max(0.05, made.wave[i] || 0)));
      go("review");
      tell(saveAs());
      after.querySelector("[data-vo-play]").focus({ preventScroll: true });
    };
    rec.onclick = d.safe(async () => {
      if (stage.dataset.state === "rec") return void S.finish();
      if (stage.dataset.state === "idle") await start();
    });
    after.querySelector("[data-vo-play]").onclick = d.safe(async () => {
      if (!made) return;
      stage.classList.add("is-hear");
      stage.style.setProperty("--ms", `${made.ms}ms`);
      const ok = await hear(made);
      stage.classList.remove("is-hear");
      if (!ok && L.Sfx && !L.Sfx.on()) d.notice("音效關著，聽不到。到孩子的畫面，點右上角的名字，把音效打開");
    });
    after.querySelector("[data-vo-redo]").onclick = d.safe(async () => {
      V().stop();
      await start();
    });
    after.querySelector("[data-vo-save]").onclick = d.safe(async () => {
      if (!made) return;
      d.parentOnly();
      V().stop();
      const one = await V().add({ ...made, who: who(), when: pick.when, sid: pick.sid });
      made = null;
      go("idle");
      flat();
      pick.line++;
      fresh();
      tell("存好了。要不要再錄一句？");
      if (L.Sfx) L.Sfx.play("stamp");
      await draw(root, one.id);
      rec.focus({ preventScroll: true });
    });
  }
  // 家長首頁的那一條：錄了幾句
  function banner(icon) {
    const n = V() ? V().count() : 0;
    return `<section class="vo-banner"><span aria-hidden="true">${L.Joy ? L.Joy.figure("heart") : ""}</span><div><h2>答對的時候，讓孩子聽到你的聲音</h2><p>${n ? `這台裝置錄了 ${n} 句，換著放` : "錄幾句話，只存在這台裝置"}</p></div><a class="button" href="#voices">${n ? "再錄幾句" : "錄幾句話"} ${icon("arrow")}</a></section>`;
  }
  L.VoicesUI = { page, banner, LINES, WHEN };
})(typeof window !== "undefined" ? window : globalThis);
