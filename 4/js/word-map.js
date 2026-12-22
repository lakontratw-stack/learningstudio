(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 單字地圖（2026-11-24）：把學過的字依「主題」放在一起，意思和用途相近的字住在同一區。
  // 內建四個領域的 208 個字，每個字都分好一區（App 內建的分組，不是 AI 算的）；
  // 自己加的領域和不在分組裡的字，放在自己領域的那一區。
  const T = (id, domain, name, words) => ({ id, domain, name, words });
  const THEMES = [
    T("ai-life", "ai", "生活裡的 AI", ["robot", "computer", "app", "program", "code", "smart", "chatbot", "sensor", "voice assistant", "self-driving car", "cloud", "artificial intelligence"]),
    T("ai-learn", "ai", "AI 怎麼學", ["data", "learn", "train", "dataset", "training data", "label", "pattern", "model", "algorithm", "machine learning", "neural network", "parameter", "fine-tune", "synthetic data"]),
    T("ai-do", "ai", "AI 會做的事", ["predict", "translate", "recognize", "classify", "recommendation", "image recognition", "speech recognition", "computer vision", "natural language processing", "personalize", "automation"]),
    T("ai-gen", "ai", "會寫會說的 AI", ["generative AI", "large language model", "prompt", "token", "inference", "AI agent", "deploy"]),
    T("ai-care", "ai", "用 AI 要注意", ["privacy", "bias", "accuracy", "hallucination", "transparency", "responsible AI", "human in the loop", "benchmark"]),
    T("biz-shop", "business", "買賣和市場", ["customer", "price", "sell", "product", "shop", "brand", "advertise", "market", "sale", "competitor", "client", "market share"]),
    T("biz-money", "business", "錢和數字", ["money", "profit", "revenue", "cost", "budget", "forecast", "growth", "return on investment", "profit margin", "cash flow", "quarterly", "KPI"]),
    T("biz-plan", "business", "團隊和計畫", ["team", "plan", "goal", "idea", "manager", "project", "deadline", "schedule", "priority"]),
    T("biz-meet", "business", "會議和報告", ["meeting", "agenda", "presentation", "report", "feedback", "proposal", "decision", "stakeholder", "action item"]),
    T("biz-grow", "business", "策略和公司", ["strategy", "launch", "opportunity", "efficiency", "merger", "acquisition", "startup", "scalable", "business model", "bottleneck"]),
    T("pr-buy", "procurement", "買東西", ["buy", "order", "pay", "receipt", "discount", "list", "buyer", "return", "package", "choose", "compare"]),
    T("pr-supplier", "procurement", "找供應商", ["supplier", "vendor", "quotation", "bid", "tender", "sample", "evaluate", "strategic sourcing", "request for proposal", "request for quotation", "single source", "dual sourcing", "award", "supplier relationship management", "due diligence"]),
    T("pr-contract", "procurement", "合約和付款", ["negotiate", "contract", "agreement", "purchase order", "invoice", "payment terms", "terms and conditions", "liquidated damages", "warranty", "Incoterms"]),
    T("pr-deliver", "procurement", "交貨和庫存", ["deliver", "lead time", "delivery date", "shipment", "inventory", "supply chain", "quality", "quantity", "specification"]),
    T("pr-control", "procurement", "管好花費", ["procurement", "compliance", "audit", "total cost of ownership", "spend analysis", "conflict of interest", "cost savings"]),
    T("in-office", "indirect", "辦公室和設施", ["office supplies", "furniture", "printer", "uniform", "cleaning", "electricity", "snack", "rent", "tool", "facilities", "maintenance", "repair", "MRO"]),
    T("in-approve", "indirect", "申請和簽核", ["request", "approve", "requisition", "approval workflow", "cost center", "budget holder", "policy", "bill", "goods receipt", "three-way match", "purchasing card", "maverick spend"]),
    T("in-service", "indirect", "服務和人力", ["service", "professional services", "consultant", "outsourcing", "staffing agency", "contingent workforce", "statement of work", "service level agreement", "rate card", "time and materials", "change order", "scope creep"]),
    T("in-buying", "indirect", "採購的方法", ["catalog", "indirect procurement", "direct procurement", "preferred supplier", "subscription", "license", "renewal", "travel and expense", "consolidate", "tail spend", "framework agreement", "blanket purchase order", "punchout catalog", "guided buying", "demand management"]),
  ];
  const norm = (w) => String(w == null ? "" : w).normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
  let byWord = null;
  function themeOf(word) {
    if (!byWord) {
      byWord = new Map();
      for (const t of THEMES) for (const w of t.words) byWord.set(norm(w), t);
    }
    return byWord.get(norm(word)) || null;
  }
  // 地圖上的每一區：{ id, name, domain（領域名稱）, tone（領域代號，給顏色）, theme（內建分組才有）,
  //   words: [{ k, word, zh, today, learned }], learned（學過幾個）, total（這一區一共幾個字）, today（今天的字幾個） }
  // today：今天的字（key 的集合）。只列有學過或今天的字的那幾區；今天的字所在的區排前面。
  function groups(s, sid, today = new Set()) {
    const D = L.Daily;
    const ln = D ? D.learner(s, sid) : null;
    if (!D || !ln) return [];
    const idx = D.index(s);
    const learned = new Set(Object.keys(ln.review || {}));
    const keys = new Set([...learned, ...today]);
    const areas = new Map();
    for (const k of keys) {
      const hit = idx.get(k);
      if (!hit) continue;
      const th = themeOf(hit.entry.word);
      const id = th ? th.id : "d:" + hit.domain.id;
      if (!areas.has(id)) {
        const total = th ? th.words.length : hit.domain.words.length;
        areas.set(id, {
          id,
          name: th ? th.name : hit.domain.name,
          domain: hit.domain.name,
          dom: hit.domain,
          theme: Boolean(th),
          words: [],
          learned: 0,
          total,
          today: 0,
        });
      }
      const a = areas.get(id);
      const isToday = today.has(k);
      const isLearned = learned.has(k);
      a.words.push({ k, word: hit.entry.word, zh: hit.entry.zh, today: isToday, learned: isLearned });
      if (isLearned) a.learned++;
      if (isToday) a.today++;
    }
    const list = Array.from(areas.values());
    for (const a of list) a.words.sort((x, y) => Number(y.today) - Number(x.today) || x.word.localeCompare(y.word, "en"));
    return list.sort((x, y) => Number(y.today > 0) - Number(x.today > 0) || y.words.length - x.words.length || x.name.localeCompare(y.name, "zh-Hant"));
  }
  // 收集式地圖（2026-11-24 第二版）：每個領域是一塊大陸，大陸上每一區列出「全部」的字——
  // 學過的亮起來、今天的字閃閃發亮、還沒學到的是問號，看得出還差幾個字就收集完。
  // 只列這個人選的領域，和有學過的字的領域（之後取消選的也留著）。
  // 回傳 [{ id, name, zh（中文名稱）, dom, chosen, areas: [{ id, name, theme, words, learned, today, total }], learned, today, total }]
  // words：[{ k, word, zh, pos, example, example_zh, level, learned, today, entry（原本的字，不要修改） }]，照內建分組的順序（自己加的領域照加入的順序）
  const zhOf = (d) => {
    const note = typeof d.note === "string" ? d.note : "";
    const head = note.includes("：") ? note.split("：")[0].trim() : "";
    return head && head.length <= 8 ? head : d.name;
  };
  function atlas(s, sid, today = new Set()) {
    const D = L.Daily;
    const ln = D ? D.learner(s, sid) : null;
    if (!D || !ln) return [];
    const idx = D.index(s);
    const learned = new Set(Object.keys(ln.review || {}));
    const chosen = new Set(Array.isArray(ln.domains) ? ln.domains : []);
    const key = (w) => (L.Vocab ? L.Vocab.key(w) : norm(w));
    const out = [];
    for (const d of D.domains(s)) {
      const base = d.builtin || d.id;
      // 同一個字出現在好幾個領域時，只放在第一個（和每日五字一樣）
      const mine = (d.words || []).map((w) => ({ w, k: key(w.word) })).filter((x) => {
        const hit = idx.get(x.k);
        return hit && hit.domain === d;
      });
      const any = mine.some((x) => learned.has(x.k) || today.has(x.k));
      if (!chosen.has(d.id) && !any) continue;
      const areas = new Map();
      for (const { w, k } of mine) {
        const th = themeOf(w.word);
        const own = Boolean(th && th.domain === base);
        const id = own ? th.id : "d:" + d.id;
        if (!areas.has(id))
          areas.set(id, { id, name: own ? th.name : d.builtin ? "其他的字" : zhOf(d), theme: own, order: own ? THEMES.indexOf(th) : THEMES.length, words: [], learned: 0, today: 0, total: 0 });
        const a = areas.get(id);
        const item = {
          k,
          word: w.word,
          zh: w.zh || "",
          pos: w.pos || "",
          example: w.example || "",
          example_zh: w.example_zh || "",
          level: w.level || 0,
          learned: learned.has(k),
          today: today.has(k),
          entry: w,
        };
        a.words.push(item);
        a.total++;
        if (item.learned) a.learned++;
        if (item.today) a.today++;
      }
      const list = Array.from(areas.values()).sort((x, y) => x.order - y.order);
      for (const a of list) {
        if (a.theme) {
          const th = THEMES[a.order];
          const rank = new Map(th.words.map((x, i) => [norm(x), i]));
          a.words.sort((x, y) => (rank.get(norm(x.word)) ?? 999) - (rank.get(norm(y.word)) ?? 999));
        }
        delete a.order;
      }
      const sumOf = (f) => list.reduce((n, a) => n + a[f], 0);
      out.push({ id: d.id, name: d.name, zh: zhOf(d), dom: d, chosen: chosen.has(d.id), areas: list, learned: sumOf("learned"), today: sumOf("today"), total: sumOf("total") });
    }
    // 有今天的字的大陸排前面，其他照領域原本的順序
    return out.map((x, i) => ({ x, i })).sort((a, b) => Number(b.x.today > 0) - Number(a.x.today > 0) || a.i - b.i).map((a) => a.x);
  }
  L.WordMap = { THEMES, themeOf, groups, atlas };
})(typeof window !== "undefined" ? window : globalThis);
