/* NVC data center dashboard: Good News + Policy Watch.
   Reads everything from DATA_BASE_URL (see site.config.js). No numbers, summaries or links are hard-coded. */
(function () {
  "use strict";
  const CFG = Object.assign({ DATA_BASE_URL: "data", SHOW_POTENTIAL_IMPACT: false, DEFAULT_FEED_REGION: "nova", STALE_AFTER_DAYS: 14 }, window.NVC_CONFIG || {});
  const U = window.NVCU, esc = U.esc, ext = U.ext;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const BASE = String(CFG.DATA_BASE_URL || "data").replace(/\/$/, "");
  const TODAY = U.todayET();
  const params = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(); } })();
  const D = {}; // loaded data
  const cache = {};

  const load = (path) => (cache[path] = cache[path] || fetch(`${BASE}/${path}`, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`); return r.json(); }));
  const loadOpt = (path, fallback) => load(path).catch(() => fallback);
  const recs = (o) => (o && Array.isArray(o.records) ? o.records : []);

  /* ---------- URL state ---------- */
  function setParam(k, v) {
    if (v == null || v === "" || (Array.isArray(v) && !v.length)) params.delete(k);
    else params.set(k, Array.isArray(v) ? v.join(",") : String(v));
  }
  function pushUrl() {
    try {
      const q = params.toString();
      history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
    } catch (e) { /* sandboxed: URL state is a convenience */ }
  }
  const listParam = (k) => (params.get(k) || "").split(",").map((s) => s.trim()).filter(Boolean);

  /* ---------- Read more (Grok §7) ---------- */
  function summary(id, text) {
    const t = String(text || "");
    if (t.length <= 260) return `<p class="sum">${esc(t)}</p>`;
    let cut = t.slice(0, 220);
    const sp = cut.lastIndexOf(" ");
    if (sp > 150) cut = cut.slice(0, sp);
    cut = cut.replace(/[\s,;:.\-–—]+$/, "");
    return `<p class="sum" id="sum-${esc(id)}"><span class="short">${esc(cut)}… </span><span class="full" hidden>${esc(t)} </span><button type="button" class="more-btn" aria-expanded="false" aria-controls="sum-${esc(id)}">Read more</button></p>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".more-btn");
    if (!b) return;
    const p = document.getElementById(b.getAttribute("aria-controls"));
    const open = b.getAttribute("aria-expanded") !== "true";
    p.querySelector(".short").hidden = open;
    p.querySelector(".full").hidden = !open;
    b.setAttribute("aria-expanded", String(open));
    b.textContent = open ? "Show less" : "Read more";
    pingHeight();
  });

  /* ---------- Popovers: button-triggered, Esc / outside click closes ---------- */
  let openPop = null;
  function closePop() { if (openPop) { openPop.pop.hidden = true; openPop.btn.setAttribute("aria-expanded", "false"); openPop = null; } }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".info-btn");
    if (b) {
      const pop = document.getElementById(b.getAttribute("aria-controls"));
      const was = openPop && openPop.pop === pop;
      closePop();
      if (!was) {
        pop.hidden = false;
        b.setAttribute("aria-expanded", "true");
        pop.classList.toggle("right", b.getBoundingClientRect().left > window.innerWidth - 360);
        openPop = { pop, btn: b };
      }
      return;
    }
    if (openPop && !e.target.closest(".pop")) closePop();
    if (!e.target.closest(".dd")) $$(".dd[open]").forEach((d) => d.removeAttribute("open"));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (openPop) { const b = openPop.btn; closePop(); b.focus(); }
    const dd = $(".dd[open]");
    if (dd) { dd.removeAttribute("open"); dd.querySelector("summary").focus(); }
  });

  /* ---------- Generic multi-select filter set (OR within, AND across, live counts) ---------- */
  class FilterSet {
    constructor(o) {
      Object.assign(this, o); // host, groups, toggles, search, getRecords, onChange, chipsHost, countLabel
      this.sel = {}; this.tog = {}; this.q = "";
      this.groups.forEach((g) => { this.sel[g.key] = new Set(listParam(g.param)); });
      (this.toggles || []).forEach((t) => { this.tog[t.key] = params.get(t.param) === "1"; });
      if (this.search) this.q = params.get(this.search.param) || "";
      this.build();
    }
    active(g) { return !g.when || g.when(); }
    test(r, except) {
      for (const g of this.groups) {
        if (g.key === except || !this.active(g)) continue;
        const s = this.sel[g.key];
        if (s.size && ![...s].some((id) => g.match(r, id))) return false;
      }
      for (const t of this.toggles || []) if ((!t.when || t.when()) && this.tog[t.key] && !t.match(r)) return false;
      if (this.q && this.search) {
        const hay = this.search.text(r).toLowerCase();
        if (!this.q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w))) return false;
      }
      return true;
    }
    apply(list, except) { return list.filter((r) => this.test(r, except)); }
    build() {
      const id = this.host.id;
      this.host.innerHTML = `<button type="button" class="btn ghost ftoggle" aria-expanded="false">Filters <span class="fn"></span></button><div class="fbox">${this.groups
        .map((g) => `<details class="dd" data-g="${g.key}"><summary>${esc(g.label)} <span class="n" hidden></span></summary><div class="menu" role="group" aria-label="${esc(g.label)}"></div></details>`)
        .join("")}${(this.toggles || []).map((t) => `<label class="toggle" data-t="${t.key}"><input type="checkbox" ${this.tog[t.key] ? "checked" : ""}> ${esc(t.label)} <span class="c"></span></label>`).join("")}${this.search ? `<label class="sr" for="${id}-q">Search</label><input type="search" id="${id}-q" placeholder="${esc(this.search.placeholder)}" value="${esc(this.q)}">` : ""}</div>
        <div class="chips" aria-label="Active filters"></div><p class="count" aria-live="polite"></p>`;
      const ft = $(".ftoggle", this.host);
      ft.addEventListener("click", () => { const o = !this.host.classList.contains("open"); this.host.classList.toggle("open", o); ft.setAttribute("aria-expanded", String(o)); });
      this.host.addEventListener("change", (e) => {
        const inp = e.target;
        if (inp.dataset.opt != null) {
          const s = this.sel[inp.closest(".dd").dataset.g];
          inp.checked ? s.add(inp.dataset.opt) : s.delete(inp.dataset.opt);
        } else if (inp.closest("[data-t]")) this.tog[inp.closest("[data-t]").dataset.t] = inp.checked;
        this.changed();
      });
      if (this.search) {
        let tm;
        $(`#${id}-q`).addEventListener("input", (e) => { clearTimeout(tm); tm = setTimeout(() => { this.q = e.target.value.trim(); this.changed(); }, 180); });
      }
      $(".chips", this.host).addEventListener("click", (e) => {
        const c = e.target.closest(".chip");
        if (!c) return;
        if (c.dataset.clear) this.clear();
        else if (c.dataset.g) this.sel[c.dataset.g].delete(c.dataset.v);
        else if (c.dataset.t) this.tog[c.dataset.t] = false;
        else if (c.dataset.q) { this.q = ""; $(`#${id}-q`).value = ""; }
        this.changed();
      });
    }
    clear() {
      this.groups.forEach((g) => this.sel[g.key].clear());
      Object.keys(this.tog).forEach((k) => (this.tog[k] = false));
      this.q = "";
      if (this.search) $(`#${this.host.id}-q`).value = "";
    }
    toggleValue(gkey, v) { const s = this.sel[gkey]; s.has(v) ? s.delete(v) : s.add(v); this.changed(); }
    setToggle(k, v) { this.tog[k] = v; this.changed(); }
    changed() {
      this.groups.forEach((g) => setParam(g.param, [...this.sel[g.key]]));
      (this.toggles || []).forEach((t) => setParam(t.param, this.tog[t.key] ? "1" : ""));
      if (this.search) setParam(this.search.param, this.q);
      pushUrl();
      this.onChange();
    }
    /* Refresh option lists, counts, chips. Called by onChange owners after recompute. */
    refresh(shown, total, matched) {
      const list = this.getRecords();
      let n = 0;
      this.groups.forEach((g) => {
        const dd = $(`.dd[data-g="${g.key}"]`, this.host);
        dd.hidden = !this.active(g);
        if (dd.hidden) return;
        const base = this.apply(list, g.key);
        const opts = g.options();
        const s = this.sel[g.key];
        $(".menu", dd).innerHTML = opts.map((o) => {
          const c = base.filter((r) => g.match(r, o.id)).length;
          const on = s.has(o.id);
          return `<label class="${!c && !on ? "dis" : ""}"><input type="checkbox" data-opt="${esc(o.id)}" ${on ? "checked" : ""} ${!c && !on ? "disabled" : ""}> ${esc(o.label)} <span class="c">${c}</span></label>`;
        }).join("") || `<p class="count">No options</p>`;
        const k = [...s].filter((v) => opts.some((o) => o.id === v)).length;
        n += k;
        const badge = $("summary .n", dd);
        badge.hidden = !k; badge.textContent = k;
      });
      (this.toggles || []).forEach((t) => {
        const el = $(`[data-t="${t.key}"]`, this.host);
        el.hidden = !!(t.when && !t.when());
        if (el.hidden) return;
        $(".c", el).textContent = `(${list.filter((r) => this.testExceptToggle(r, t.key) && t.match(r)).length})`;
        if (this.tog[t.key]) n++;
      });
      if (this.q) n++;
      $(".fn", this.host).textContent = n ? `(${n})` : "";
      const chips = [];
      this.groups.forEach((g) => {
        if (!this.active(g)) return;
        const opts = g.options();
        this.sel[g.key].forEach((v) => { const o = opts.find((x) => x.id === v); if (o) chips.push(`<button type="button" class="chip" data-g="${g.key}" data-v="${esc(v)}" aria-label="Remove filter ${esc(g.label)}: ${esc(o.label)}">${esc(g.label)}: <b>${esc(o.label)}</b> ✕</button>`); });
      });
      (this.toggles || []).forEach((t) => { if (this.tog[t.key] && (!t.when || t.when())) chips.push(`<button type="button" class="chip" data-t="${t.key}" aria-label="Remove filter ${esc(t.label)}"><b>${esc(t.label)}</b> ✕</button>`); });
      if (this.q) chips.push(`<button type="button" class="chip" data-q="1" aria-label="Clear search">Search: <b>“${esc(this.q)}”</b> ✕</button>`);
      if (chips.length > 1) chips.push(`<button type="button" class="chip" data-clear="1">Clear all</button>`);
      $(".chips", this.host).innerHTML = chips.join("");
      const lab = this.countLabel();
      $(".count", this.host).textContent = matched == null ? `Showing ${shown} of ${total} ${lab}`
        : matched < total ? (shown < matched ? `Showing ${shown} of ${matched} matching ${lab} (${total} in all)` : `${matched} matching ${lab} (${total} in all)`)
        : `Showing ${shown} of ${total} ${lab}`;
    }
    testExceptToggle(r, key) {
      const save = this.tog[key]; this.tog[key] = false;
      const ok = this.test(r); this.tog[key] = save; return ok;
    }
  }

  /* ---------- Labels ---------- */
  const STATES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
  const stateName = (s) => STATES[s] || (/^US/.test(s || "") ? "Multi-state (U.S.)" : s || "Unknown");
  const STATUS_TIP = { Realized: "Documented outcome: money paid, facility opened, people trained.", "In progress": "Under way or partly delivered.", Announced: "Commitment, plan or projection." };
  const STATUS_CLS = { Realized: "realized", "In progress": "progress", Announced: "announced" };
  const CONF = {
    confirmed: { t: "Confirmed", cls: "confirmed", pre: "✓ " },
    secondary: { t: "Reported date — confirm with source", cls: "secondary", pre: "ⓘ " },
    calculated: { t: "Calculated deadline", cls: "calculated", pre: "ⓘ ", tip: "Computed from a statutory or executive-order clock." },
    tentative: { t: "Tentative", cls: "tentative", pre: "" }
  };
  const conf = (c, detail) => {
    const k = CONF[c] || { t: c || "", cls: "", pre: "" };
    if (!k.t) return "";
    const d = [k.tip, detail].filter(Boolean).join(" ");
    return `<span class="conf ${k.cls}"${d ? ` title="${esc(d)}"` : ""}>${k.pre}${esc(k.t)}${d ? `<span class="sr"> (${esc(d)})</span>` : ""}</span>`;
  };
  const LEVEL_ORDER = ["federal", "state", "local", "utility_grid"];
  const levelLabel = (id) => (D.vocab.levels || {})[id] || id;
  const lvlChip = (id) => `<span class="lvl" style="--c:var(--level-${esc(id)},#6B6F7B)">${esc(levelLabel(id))}</span>`;
  const statusLabel = (id) => ((D.vocab.status_groups || []).find((s) => s.id === id) || {}).label || id;
  const LIGHT_STATUS = new Set(["under_review", "deferred", "awaiting_decision"]);
  // NVC style: lowercase am/pm in times ("4:00 pm")
  const ampm = (t) => String(t == null ? "" : t).replace(/\b(\d{1,2}(?::\d{2})?)\s?(A|P)\.?M\.?(?![a-z])/gi, (m, h, ap) => `${h} ${ap.toLowerCase()}m`);
  const sBadge = (grp, text) => `<span class="sbadge${LIGHT_STATUS.has(grp) ? " light" : ""}" style="--s:var(--status-${esc(grp)},var(--status-default))" title="${esc(statusLabel(grp))}">${esc(text || statusLabel(grp))}</span>`;
  const jurName = (id) => (D.vocab.jurisdictions.find((j) => j.id === id) || {}).short || id;
  const catLabel = (id) => (D.vocab.category_groups.find((c) => c.id === id) || {}).label || id;

  /* ================================================================ */
  async function init() {
    if (params.get("embed") === "1") document.documentElement.classList.add("embed");
    applyTokens();
    try {
      const [manifest, cards, feed, tracker, calendar, concluded, archive] = await Promise.all([
        load("manifest.json"), load("kpi_cards.json"), load("good_news/feed.json"), load("policy/tracker.json"),
        load("policy/calendar.json"), load("policy/concluded.json"), loadOpt("policy/calendar_archive.json", { records: [] })
      ]);
      Object.assign(D, { manifest, vocab: manifest.vocab || {}, cards, feed: recs(feed), tracker: recs(tracker), calendar: recs(calendar), concluded: recs(concluded), archive: recs(archive) });
      ["jurisdictions", "status_groups", "category_groups"].forEach((k) => { if (!Array.isArray(D.vocab[k])) D.vocab[k] = []; });
      D.vocab.levels = D.vocab.levels || {};
    } catch (e) {
      console.error(e);
      $("#updated").textContent = "";
      $("#load-error").hidden = false;
      $("#error-downloads").innerHTML = downloadsHTML();
      $("#panel-goodnews").hidden = true; $("#panel-policy").hidden = true;
      return;
    }
    renderUpdated();
    router();
    renderKPIs();
    setupCharts();
    setupKpiTable();
    setupFeed();
    setupPolicy();
    renderHeroStats();
    $("#downloads").innerHTML = downloadsHTML();
    setupSources();
    $("#print-btn").addEventListener("click", () => window.print());
    setupEmbedHeight();
    if (location.hash && location.hash.startsWith("#item-")) jumpToItem(location.hash.slice(6));
  }

  function applyTokens() {
    const set = (id, v) => { if (v) $(id).textContent = v; };
    set("#page-title", CFG.PAGE_TITLE); set("#intro-copy", CFG.INTRO_COPY);
    set("#feed-heading", CFG.FEED_HEADING); set("#policy-heading", CFG.POLICY_HEADING);
    if (CFG.PAGE_TITLE) document.title = CFG.PAGE_TITLE;
    if (CFG.TASK_FORCE_CREDIT) $("#credit").textContent = CFG.TASK_FORCE_CREDIT;
    if (CFG.LEGAL_NOTICE) $("#legal").textContent = CFG.LEGAL_NOTICE;
    $("#contact").innerHTML = CFG.CONTACT_EMAIL ? `Questions or corrections: <a href="mailto:${esc(CFG.CONTACT_EMAIL)}">${esc(CFG.CONTACT_EMAIL)}</a>` : "";
    const ICONS = {
      linkedin: '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V21H9z"/>',
      facebook: '<path d="M13.5 21v-8h2.7l.4-3.2h-3.1V7.8c0-.9.3-1.5 1.6-1.5h1.7V3.4c-.3 0-1.3-.1-2.5-.1-2.4 0-4.1 1.5-4.1 4.2v2.3H7.5V13h2.7v8z"/>',
      youtube: '<path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9l5.7 3.1z"/>'
    };
    const soc = $("#social");
    soc.innerHTML = (CFG.SOCIAL || []).filter((x) => x && x.url).map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${ICONS[x.network] ? `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[x.network]}</svg>` : ""}${esc(x.label || x.network)}<span class="sr"> (opens in a new tab)</span></a></li>`).join("");
    soc.hidden = !soc.children.length;
    if (CFG.CHAMBER_URL) $("#hero-logo").href = CFG.CHAMBER_URL;
    if (CFG.CHAMBER_NAME) document.querySelectorAll(".hero-logo .logo-screen, .foot-logo").forEach((im) => { im.alt = CFG.CHAMBER_NAME + " (NVC)"; });
    if (CFG.CHAMBER_URL && CFG.CHAMBER_NAME) $("#credit").innerHTML = `${CFG.TASK_FORCE_CREDIT ? esc(CFG.TASK_FORCE_CREDIT) + " · " : ""}Published by <a href="${esc(CFG.CHAMBER_URL)}">${esc(CFG.CHAMBER_NAME)}</a>`;
  }

  function renderUpdated() {
    const g = D.manifest.generated_at || D.manifest.released_at;
    const dIso = g ? new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(g)) : null;
    const txt = dIso ? `Data last updated ${U.fmtDate(dIso, "day")}` : "";
    const age = dIso ? U.daysBetween(dIso, TODAY) : 0;
    $("#updated").innerHTML = esc(txt) + (age > CFG.STALE_AFTER_DAYS ? `<span class="stale">· weekly update pending</span>` : "");
    $("#updated-foot").textContent = txt ? txt + "." : "";
  }

  /* ---------- Tabs / router (?view=goodnews|policy, or #goodnews / #policy) ---------- */
  function router() {
    const tabs = $$(".tabs [role=tab]");
    const pick = () => {
      const h = (location.hash || "").replace("#", "");
      return params.get("view") === "policy" || h === "policy" || h.startsWith("item-") ? "policy" : "goodnews";
    };
    const show = (v, focus) => {
      tabs.forEach((t) => { const on = t.dataset.view === v; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
      $("#panel-goodnews").hidden = v !== "goodnews";
      $("#panel-policy").hidden = v !== "policy";
      D.view = v;
      if (v === "goodnews") ensureCoreCharts();
      pingHeight();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => { setParam("view", t.dataset.view === "goodnews" ? "" : t.dataset.view); pushUrl(); show(t.dataset.view); });
      t.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        setParam("view", n.dataset.view === "goodnews" ? "" : n.dataset.view); pushUrl(); show(n.dataset.view, true);
      });
    });
    window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (h === "policy" || h === "goodnews") show(h); });
    D.showView = show;
    show(pick());
  }

  /* ---------- Hero stats (live counts, link into modules) ---------- */
  function renderHeroStats() {
    const nova = D.feed.filter((r) => r.in_chamber_nova).length;
    const in30 = D.calendar.filter((e) => e.date_sort >= TODAY && e.date_sort <= U.addDays(TODAY, 30) && e.date_precision === "day").length;
    const stats = [
      { n: nova, t: "Northern Virginia impact stories", v: "goodnews", a: "#feed-heading" },
      { n: D.tracker.length, t: "active policy items tracked", v: "policy", a: "#policy-heading" },
      { n: in30, t: "hearings, votes and deadlines in the next 30 days", v: "policy", a: "#cal-list" }
    ];
    $("#hero-stats").innerHTML = stats.map((s) => `<a class="hero-stat" href="#${s.v}" data-v="${s.v}" data-a="${s.a}"><b>${U.num(s.n)}</b><span>${esc(s.t)}</span></a>`).join("");
    $("#hero-stats").addEventListener("click", (e) => {
      const a = e.target.closest(".hero-stat"); if (!a) return;
      e.preventDefault();
      setParam("view", a.dataset.v === "goodnews" ? "" : a.dataset.v); pushUrl();
      D.showView(a.dataset.v);
      $(a.dataset.a).scrollIntoView({ block: "start" });
    });
  }

  /* ================= GOOD NEWS ================= */
  function renderKPIs() {
    const cards = D.cards || {};
    const nova = (cards.nova_cards || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    const nat = (cards.national_context || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    $("#kpi-nova").innerHTML = nova.map(kpiCard).join("") || `<p class="empty">No figures in this export.</p>`;
    $("#kpi-national").innerHTML = nat.map(kpiCard).join("");
    D.allCards = nova.concat(nat);
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-chart]"); if (!b) return;
      e.preventDefault();
      showChart(b.dataset.chart);
    });
  }
  function kpiCard(c) {
    const id = esc(c.id);
    const quoted = /quoted/i.test(c.badge || "");
    const badgeTip = quoted ? "Quoted: the figure as published by the named source." : "Derived: calculated from public data included in this package.";
    const derivation = !quoted && c.kpi && c.kpi.derivation ? `<h4>How it's calculated</h4><p>${esc(c.kpi.derivation)}</p>` : "";
    return `<article class="kpi" aria-labelledby="k-${id}-l">
      <div class="num${String(c.headline_value || "").length > 8 ? " long" : ""}">${esc(c.headline_value)}</div>
      <div class="lbl" id="k-${id}-l">${esc(c.label)}</div>
      ${c.context ? `<div class="ctx">${esc(c.context)}</div>` : ""}
      <div class="row">
        <span class="badge-lt ${quoted ? "quoted" : ""}" title="${esc(badgeTip)}">${esc(c.badge || "")}</span>
        <span class="pop-wrap"><button type="button" class="info-btn" aria-expanded="false" aria-controls="pop-${id}">Details</button>
        <div class="pop" id="pop-${id}" role="dialog" aria-label="About this figure" hidden><p><b>${esc(c.badge || "")}.</b> ${esc(badgeTip.replace(/^\w+: /, ""))}</p><p>${esc(c.caveat || "")}</p>${derivation}</div></span>
        ${U.isUrl(c.source_url) ? `<span class="pop-wrap"><button type="button" class="info-btn" aria-expanded="false" aria-controls="src-${id}">Source</button>
        <div class="pop" id="src-${id}" role="dialog" aria-label="Source" hidden><h4>Source</h4><p>${ext(c.source_url, c.source_label || U.host(c.source_url))}</p></div></span>` : ""}
      </div>
      <div class="geo">${esc([c.geography, c.period].filter(Boolean).join(" · "))}</div>
    </article>`;
  }

  /* Charts: core render when Good News is shown; "More charts" render on open */
  const chartCtx = () => ({ load, cards: D.allCards || [], jurisdictions: D.vocab.jurisdictions });
  function setupCharts() {
    $("#charts-core").innerHTML = window.NVCCharts.core.map((id) => `<figure class="chart" id="chart-${id}"><div class="skeleton tall"></div></figure>`).join("");
    $("#charts-more").innerHTML = window.NVCCharts.more.map((id) => `<figure class="chart" id="chart-${id}"><div class="skeleton tall"></div></figure>`).join("");
    $("#more-charts").addEventListener("toggle", () => { if ($("#more-charts").open) ensureMoreCharts(); });
    if (D.view === "goodnews") ensureCoreCharts();
  }
  let coreDone = false, moreDone = false;
  function ensureCoreCharts() {
    if (coreDone || !$("#charts-core .chart")) return;
    coreDone = true;
    window.NVCCharts.core.forEach((id) => window.NVCCharts.render(id, $(`#chart-${id}`), chartCtx()).then(pingHeight));
  }
  function ensureMoreCharts() {
    if (moreDone) return;
    moreDone = true;
    window.NVCCharts.more.forEach((id) => window.NVCCharts.render(id, $(`#chart-${id}`), chartCtx()).then(pingHeight));
  }
  function showChart(id) {
    if (window.NVCCharts.more.includes(id)) { $("#more-charts").open = true; ensureMoreCharts(); }
    ensureCoreCharts();
    const el = $(`#chart-${id}`); if (!el) return;
    el.scrollIntoView({ block: "start" });
    el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1800);
  }

  /* All KPIs table (lazy) */
  const SCOPE_LABEL = { chamber_nova: "Northern Virginia (Chamber area)", nova_adjacent: "Nearby counties (outside the Chamber area)", virginia: "Virginia statewide", other_state: "Other states", national: "United States" };
  function setupKpiTable() {
    const det = $("#all-kpis");
    const countFromManifest = ((D.manifest.files || []).find((f) => f.path === "good_news/kpis.json") || {}).rows;
    $("#kpi-count").textContent = countFromManifest ? countFromManifest : "";
    let rows = null, sortKey = null, sortDir = 1;
    const scopes = (D.vocab.kpi_geography_scope || Object.keys(SCOPE_LABEL));
    $("#kpi-scope").innerHTML = `<option value="">All</option>` + scopes.map((s) => `<option value="${esc(s)}">${esc(SCOPE_LABEL[s] || s)}</option>`).join("");
    const cols = [
      { k: "kpi", h: "Figure" }, { k: "value", h: "Value" }, { k: "geography", h: "Geography" }, { k: "year", h: "Year" }, { k: "derived_or_quoted", h: "Label" }, { k: "src", h: "Source" }
    ];
    const valueText = (r) => r.value_display || [r.value_raw, r.unit].filter(Boolean).join(" ");
    const draw = () => {
      const scope = $("#kpi-scope").value, q = $("#kpi-q").value.trim().toLowerCase();
      let list = rows.filter((r) => (!scope || r.geography_scope === scope) && (!q || [r.kpi, r.geography, r.year, r.derivation].join(" ").toLowerCase().includes(q)));
      let body = "";
      const row = (r) => `<tr><td data-l="Figure">${esc(r.kpi)}${r.is_projection ? " <small>(projection)</small>" : ""}${r.is_estimate ? " <small>(estimate)</small>" : ""}</td><td class="num" data-l="Value">${esc(valueText(r))}</td><td data-l="Geography">${esc(r.geography)}</td><td data-l="Year">${esc(r.year)}</td><td data-l="Label"><span class="badge-lt ${r.label_type === "quoted" ? "quoted" : ""}">${esc(r.derived_or_quoted)}</span></td><td data-l="Source">${U.isUrl(r.source_url) ? ext(r.source_url, U.host(r.source_url)) : esc((r.dataset_refs || []).join(", ")) || esc(r.source_ref || "")}</td></tr>`;
      if (sortKey) {
        list = list.slice().sort((a, b) => {
          const va = sortKey === "value" ? (typeof a.value === "number" ? a.value : -Infinity) : String(a[sortKey] || "");
          const vb = sortKey === "value" ? (typeof b.value === "number" ? b.value : -Infinity) : String(b[sortKey] || "");
          return (va > vb ? 1 : va < vb ? -1 : 0) * sortDir;
        });
        body = list.map(row).join("");
      } else {
        scopes.forEach((s) => { const g = list.filter((r) => r.geography_scope === s); if (g.length) body += `<tr class="grp"><td colspan="6">${esc(SCOPE_LABEL[s] || s)} (${g.length})</td></tr>` + g.map(row).join(""); });
        const other = list.filter((r) => !scopes.includes(r.geography_scope)); body += other.map(row).join("");
      }
      $("#kpi-table").innerHTML = `<thead><tr>${cols.map((c) => `<th scope="col" aria-sort="${sortKey === c.k ? (sortDir > 0 ? "ascending" : "descending") : "none"}">${c.k === "src" ? c.h : `<button type="button" data-k="${c.k}">${c.h}${sortKey === c.k ? (sortDir > 0 ? " ▲" : " ▼") : ""}</button>`}</th>`).join("")}</tr></thead><tbody>${body || `<tr><td colspan="6">No figures match.</td></tr>`}</tbody>`;
      $("#kpi-shown").textContent = `Showing ${list.length} of ${rows.length}`;
      pingHeight();
    };
    $("#kpi-table").addEventListener("click", (e) => { const b = e.target.closest("th button"); if (!b) return; if (sortKey === b.dataset.k) sortDir = -sortDir; else { sortKey = b.dataset.k; sortDir = 1; } draw(); });
    $("#kpi-scope").addEventListener("change", () => rows && draw());
    $("#kpi-q").addEventListener("input", () => rows && draw());
    det.addEventListener("toggle", async () => {
      if (!det.open || rows) return;
      $("#kpi-table").innerHTML = `<tbody><tr><td>Loading…</td></tr></tbody>`;
      try { rows = recs(await load("good_news/kpis.json")); $("#kpi-count").textContent = rows.length; draw(); }
      catch (e) { $("#kpi-table").innerHTML = `<tbody><tr><td>Could not load the figures table.</td></tr></tbody>`; }
    });
  }

  /* Stories feed */
  function setupFeed() {
    const all = D.feed.slice().sort((a, b) => {
      const ua = !a.date_sort || a.date_precision === "undated", ub = !b.date_sort || b.date_precision === "undated";
      if (ua !== ub) return ua ? 1 : -1;
      return String(b.date_sort || "").localeCompare(String(a.date_sort || ""));
    });
    let region = params.get("region") || CFG.DEFAULT_FEED_REGION || "nova";
    if (!["nova", "all"].includes(region)) region = "nova";
    let page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
    /* Side-by-side layout (wide screens): fewer stories per page so the feed and the figures end together */
    const PER = window.matchMedia("(min-width:1024px)").matches ? 6 : 10;
    const regionRecs = () => (region === "nova" ? all.filter((r) => r.in_chamber_nova) : all);
    const fs = new FilterSet({
      host: $("#feed-filters"),
      countLabel: () => (region === "nova" ? "Northern Virginia stories" : "stories"),
      getRecords: regionRecs,
      groups: [
        { key: "state", label: "State", param: "state", when: () => region === "all", options: () => [...new Set(all.map((r) => r.state).filter(Boolean))].map((s) => ({ id: s, label: stateName(s) })).sort((a, b) => a.label.localeCompare(b.label)), match: (r, id) => r.state === id },
        { key: "jur", label: "Jurisdiction", param: "fjur", when: () => region === "nova", options: () => D.vocab.jurisdictions.filter((j) => all.some((r) => (r.chamber_jurisdictions || []).includes(j.id))).map((j) => ({ id: j.id, label: j.short })), match: (r, id) => (r.chamber_jurisdictions || []).includes(id) },
        { key: "cat", label: "Category", param: "cat", options: () => D.vocab.category_groups.map((c) => ({ id: c.id, label: c.label })).concat([...new Set(all.flatMap((r) => r.category_groups || []))].filter((id) => !D.vocab.category_groups.some((c) => c.id === id)).map((id) => ({ id, label: id }))), match: (r, id) => (r.category_groups || []).includes(id) },
        { key: "status", label: "Impact status", param: "status", options: () => (D.vocab.impact_status || [...new Set(all.map((r) => r.impact_status))]).map((s) => ({ id: s, label: s })), match: (r, id) => r.impact_status === id }
      ],
      search: { param: "q", placeholder: "Search stories, places, companies", text: (r) => [r.headline, r.summary, r.location, r.company, r.publisher].join(" ") },
      onChange: () => { page = 1; setParam("page", ""); pushUrl(); draw(); }
    });
    const segBtns = $$("#feed-region button");
    segBtns.forEach((b) => b.addEventListener("click", () => {
      region = b.dataset.region; page = 1;
      setParam("region", region === (CFG.DEFAULT_FEED_REGION || "nova") ? "" : region); setParam("page", ""); pushUrl();
      draw();
    }));
    $("#feed-more").addEventListener("click", () => {
      page++; setParam("page", page > 1 ? page : ""); pushUrl(); draw(true);
    });
    const novaN = all.filter((r) => r.in_chamber_nova).length;
    $("#feed-count").textContent = `${U.num(novaN)} Northern Virginia stories · ${U.num(all.length)} nationwide. Newest first; each links to its source.`;
    function draw(appended) {
      segBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.region === region)));
      const base = regionRecs();
      const list = fs.apply(base);
      const shown = list.slice(0, page * PER);
      const before = appended ? $$("#feed-list .story").length : 0;
      $("#feed-list").innerHTML = shown.map(story).join("") || `<p class="empty">No stories match these filters. Try removing a filter${region === "nova" ? ' or switching to "All U.S."' : ""}.</p>`;
      $("#feed-more").hidden = shown.length >= list.length;
      fs.refresh(shown.length, base.length, list.length);
      if (appended) { const f = $$("#feed-list .story")[before]; if (f) f.querySelector("h3").focus(); }
      pingHeight();
    }
    draw();
  }
  function story(r) {
    const grp = r.primary_category_group || (r.category_groups || [])[0];
    const extra = (r.category_groups || []).filter((g) => g !== grp);
    const secs = (r.secondary_source_urls || []).filter(U.isUrl);
    const when = r.date_precision === "undated" || !r.date_sort ? "Undated" : U.fmtDate(r.date_iso || r.date_display || r.date_sort, r.date_precision);
    const loc = [r.location, r.state && !String(r.location || "").includes(stateName(r.state)) ? stateName(r.state) : ""].filter(Boolean).join(", ");
    return `<article class="story">
      <div class="when">${esc(when)}<small>${esc(loc)}</small></div>
      <div>
        <div class="meta">${grp ? `<span class="cat">${esc(catLabel(grp))}</span>` : ""}${extra.map((g) => `<span class="cat minor">${esc(catLabel(g))}</span>`).join("")}<span class="st ${STATUS_CLS[r.impact_status] || ""}" title="${esc(STATUS_TIP[r.impact_status] || "")}">${esc(r.impact_status || "")}<span class="sr"> (${esc(STATUS_TIP[r.impact_status] || "")})</span></span></div>
        <h3 tabindex="-1">${esc(r.headline)}</h3>
        ${summary(r.id, r.summary)}
        ${r.company ? `<p class="co">${esc(r.company)}</p>` : ""}
        <div class="src">${ext(r.source_url, `Read the source: ${r.publisher || U.host(r.source_url)}`)}${secs.map((u) => ext(u, "Independent source")).join("")}</div>
      </div>
    </article>`;
  }

  /* ================= POLICY WATCH ================= */
  function setupPolicy() {
    let ptab = params.get("ptab") === "concluded" ? "concluded" : "active";
    const byId = Object.fromEntries(D.tracker.map((r) => [r.id, r]));
    const matchJur = (r, id) => r.affects_all_8 || (r.affected_jurisdictions || []).includes(id);
    const outcomeLabels = { passed: "Passed / approved", failed: "Failed / withdrawn", mixed: "Mixed" };
    const fs = new FilterSet({
      host: $("#policy-filters"),
      countLabel: () => (ptab === "active" ? "active items" : "concluded items"),
      getRecords: () => (ptab === "active" ? D.tracker : D.concluded),
      groups: [
        { key: "jur", label: "Jurisdiction", param: "jur", options: () => D.vocab.jurisdictions.map((j) => ({ id: j.id, label: j.short })), match: matchJur },
        { key: "level", label: "Level of authority", param: "level", options: () => LEVEL_ORDER.filter((l) => D.vocab.levels[l]).concat(Object.keys(D.vocab.levels).filter((l) => !LEVEL_ORDER.includes(l))).map((l) => ({ id: l, label: levelLabel(l) })), match: (r, id) => r.level === id },
        { key: "status", label: "Status", param: "pstatus", when: () => ptab === "active", options: () => D.vocab.status_groups.map((s) => ({ id: s.id, label: s.label })), match: (r, id) => r.status_group === id },
        { key: "outcome", label: "Outcome", param: "pout", when: () => ptab === "concluded", options: () => [...new Set(D.concluded.map((r) => r.outcome_group).filter(Boolean))].map((o) => ({ id: o, label: outcomeLabels[o] || o })), match: (r, id) => r.outcome_group === id }
      ],
      toggles: [{ key: "comment", label: "Public comment opportunity", param: "comment", when: () => ptab === "active", match: (r) => (r.public_comment_open != null ? r.public_comment_open : !!(byId[r.item_id] || {}).public_comment_open) }],
      search: { param: "pq", placeholder: "Search bills, dockets, bodies", text: (r) => [r.title, r.summary, r.reference_number, r.body, r.item, r.whats_expected, r.next_action].join(" ") },
      onChange: () => drawAll()
    });
    D.policyFS = fs;
    $(".fbox", fs.host).appendChild($("#level-strip"));

    /* Level strip: counts by level + public comment; click to filter */
    function drawStrip() {
      const levels = LEVEL_ORDER.filter((l) => D.vocab.levels[l]);
      const cards = levels.map((l) => ({ k: "level", v: l, n: D.tracker.filter((r) => r.level === l).length, t: levelLabel(l), c: `var(--level-${l})` }));
      cards.push({ k: "comment", n: D.tracker.filter((r) => r.public_comment_open).length, t: "Public comment", c: "var(--nvc-teal)" });
      $("#level-strip").innerHTML = cards.map((c) => `<button type="button" class="lvl-card" style="--c:${c.c}" data-k="${c.k}" data-v="${esc(c.v || "")}" aria-pressed="${c.k === "level" ? fs.sel.level.has(c.v) : !!fs.tog.comment}"><b>${c.n}</b> ${esc(c.t)}</button>`).join("");
    }
    $("#level-strip").addEventListener("click", (e) => {
      const b = e.target.closest(".lvl-card"); if (!b) return;
      if (ptab !== "active") setTab("active", true);
      if (b.dataset.k === "level") fs.toggleValue("level", b.dataset.v); else fs.setToggle("comment", !fs.tog.comment);
    });

    /* Subtabs */
    const stBtns = $$(".subtabs [role=tab]");
    function setTab(t, silent) {
      ptab = t; setParam("ptab", t === "active" ? "" : t); pushUrl();
      stBtns.forEach((b) => { const on = b.dataset.ptab === t; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
      if (!silent) drawAll();
    }
    stBtns.forEach((b, i) => {
      b.addEventListener("click", () => setTab(b.dataset.ptab));
      b.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const n = stBtns[(i + 1) % 2]; n.focus(); setTab(n.dataset.ptab); } });
    });
    $("#ptab-active span").textContent = `(${D.tracker.length})`;
    $("#ptab-concluded span").textContent = `(${D.concluded.length})`;
    $("#cal-past").addEventListener("change", drawCalendar);

    function drawAll() {
      drawStrip();
      drawTracker();
      drawCalendar();
      pingHeight();
    }

    /* ----- Tracker ----- */
    function eventTime(r) {
      const ev = D.calendar.find((e) => e.item_id === r.id && e.date === r.next_action_date && e.time_et);
      return ev ? `${ampm(ev.time_et)} ET` : "";
    }
    function jurText(r) {
      if (r.affects_all_8) return "All of Northern Virginia";
      const j = (r.affected_jurisdictions || []).map(jurName);
      return j.length ? j.join(", ") : r.affected_text || "";
    }
    function srcLinks(r) {
      return `<div class="src">${U.isUrl(r.primary_source_url) ? ext(r.primary_source_url, "Primary source") : ""}${(r.secondary_source_urls || []).filter(U.isUrl).map((u) => ext(u, `More coverage: ${U.host(u)}`)).join("")}</div>`;
    }
    function itemCard(r) {
      const dt = r.next_action_date ? (r.next_action_date_precision === "month" ? `${U.fmtDate(r.next_action_date, "month")} (date TBD)` : U.fmtDate(r.next_action_date, "day")) : "";
      const tm = r.next_action_date ? eventTime(r) : "";
      const evs = (r.upcoming_event_ids || []).map((id) => D.calendar.find((e) => e.event_id === id)).filter(Boolean);
      const impact = CFG.SHOW_POTENTIAL_IMPACT && r.potential_impact ? `<span class="impact" title="Chamber analyst assessment">${esc(r.potential_impact)}</span>` : "";
      return `<article class="item" id="item-${esc(r.id)}" style="--c:var(--level-${esc(r.level)},#6B6F7B)" tabindex="-1">
        <div class="top">${dt ? `<span class="dt">${esc(dt)}${tm ? ` · ${esc(tm)}` : ""}</span>` : ""}${lvlChip(r.level)}${sBadge(r.status_group, r.status)}${r.public_comment_open ? `<span class="pc">Public comment</span>` : ""}${impact}</div>
        <h4>${r.reference_number ? `<span class="ref">${esc(r.reference_number)} · </span>` : ""}${esc(r.title)}</h4>
        <p class="body">${esc(r.body || "")}</p>
        <p class="jur"><b>Affects:</b> ${esc(jurText(r))}</p>
        ${summary(r.id, r.summary)}
        ${r.next_action ? `<p class="next"><b>Next:</b> ${esc(ampm(r.next_action))}${r.next_action_body ? ` — ${esc(ampm(r.next_action_body))}` : ""}</p>` : ""}
        ${srcLinks(r)}
        <details class="x"><summary>Details</summary><dl>
          ${r.item_type ? `<dt>Type</dt><dd>${esc(r.item_type)}</dd>` : ""}
          ${r.date_introduced ? `<dt>Introduced</dt><dd>${esc(r.date_introduced)}</dd>` : ""}
          ${r.status_date ? `<dt>Status as of</dt><dd>${esc(U.fmtDate(r.status_date, "day"))}</dd>` : ""}
          ${r.affected_text ? `<dt>Affected area</dt><dd>${esc(r.affected_text)}${(r.affected_outside_scope || []).length ? ` (also: ${esc(r.affected_outside_scope.join(", "))})` : ""}</dd>` : ""}
          ${r.public_comment_text ? `<dt>Public comment</dt><dd>${esc(r.public_comment_text)}</dd>` : ""}
          ${evs.length ? `<dt>Upcoming dates</dt><dd><ul class="evs">${evs.map((e) => `<li>${esc(e.date_precision === "day" ? U.fmtDate(e.date, "day") : U.fmtDate(e.date, "month") + " (date TBD)")}${e.time_et ? `, ${esc(ampm(e.time_et))} ET` : ""}: ${esc(ampm(e.whats_expected || e.event_type || ""))} ${conf(e.date_confidence, e.date_confidence_detail)}</li>`).join("")}</ul></dd>` : ""}
          ${CFG.SHOW_POTENTIAL_IMPACT && r.impact_note ? `<dt>Impact note</dt><dd>${esc(r.impact_note)}</dd>` : ""}
          ${r.last_verified ? `<dt>Verified</dt><dd>${esc(U.fmtDate(r.last_verified, "day"))}</dd>` : ""}
        </dl></details>
      </article>`;
    }
    function concludedCard(r) {
      const oc = { passed: "var(--outcome-passed)", failed: "var(--outcome-failed)", mixed: "var(--outcome-mixed)" }[r.outcome_group] || "var(--status-default)";
      const showLast = r.last_action_date && r.last_action_date !== r.outcome_date;
      return `<article class="item" id="item-${esc(r.id)}" style="--c:var(--level-${esc(r.level)},#6B6F7B)">
        <div class="top">${r.outcome_date ? `<span class="dt">${esc(U.fmtDate(r.outcome_date, "day"))}</span>` : ""}${lvlChip(r.level)}<span class="sbadge${r.outcome_group === "mixed" ? " light" : ""}" style="--s:${oc}">${esc(r.outcome || r.outcome_group || "")}</span>${r.vote_tally ? `<span class="conf">${esc(r.vote_tally)}</span>` : ""}</div>
        ${showLast ? `<p class="conf">Last action: ${esc(U.fmtDate(r.last_action_date, "day"))}</p>` : ""}
        <h4>${r.reference_number ? `<span class="ref">${esc(r.reference_number)} · </span>` : ""}${esc(r.title)}</h4>
        <p class="body">${esc(r.body || "")}</p>
        <p class="jur"><b>Affects:</b> ${esc(jurText(r))}</p>
        ${summary(r.id, r.summary)}
        ${CFG.SHOW_POTENTIAL_IMPACT && r.impact_note ? `<p class="conf">${esc(r.impact_note)}</p>` : ""}
        ${srcLinks(r)}
      </article>`;
    }
    function drawTracker() {
      const total = ptab === "active" ? D.tracker.length : D.concluded.length;
      const list = fs.apply(ptab === "active" ? D.tracker : D.concluded);
      let html = "";
      if (ptab === "concluded") {
        html = list.length ? `<div class="tl-group"><div class="tl-items">${list.map(concludedCard).join("")}</div></div>` : "";
      } else {
        const wk = U.addDays(TODAY, 7);
        const groups = { now: [], stale: [], months: {}, none: [] };
        list.forEach((r) => {
          const s = r.next_action_sort;
          if (!s) groups.none.push(r);
          else if (s < TODAY) groups.stale.push(r);
          else if (s <= wk) groups.now.push(r);
          else (groups.months[U.monthKey(s)] = groups.months[U.monthKey(s)] || []).push(r);
        });
        const byDate = (a, b) => ((a.next_action_date_precision === "month") - (b.next_action_date_precision === "month")) || String(a.next_action_sort).localeCompare(String(b.next_action_sort)) || String(a.id).localeCompare(String(b.id));
        groups.none.sort((a, b) => (LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level)) || String(b.status_date || "").localeCompare(String(a.status_date || "")));
        const grp = (cls, title, sub, arr) => (arr.length ? `<section class="tl-group ${cls}"><h3>${esc(title)} <small>${esc(sub)}</small></h3><div class="tl-items">${arr.map(itemCard).join("")}</div></section>` : "");
        html += grp("now", "Happening this week", `${groups.now.length} item${groups.now.length === 1 ? "" : "s"}`, groups.now.sort(byDate));
        html += grp("stale", "Awaiting update", "next step date has passed; refreshed weekly", groups.stale.sort(byDate));
        Object.keys(groups.months).sort().forEach((k) => { html += grp("", U.monthLabel(k), `${groups.months[k].length} item${groups.months[k].length === 1 ? "" : "s"}`, groups.months[k].sort(byDate)); });
        html += grp("", "No date set", `${groups.none.length} item${groups.none.length === 1 ? "" : "s"}`, groups.none);
      }
      if (!list.length) {
        const lv = [...fs.sel.level], js = [...fs.sel.jur];
        if (ptab === "active" && lv.length === 1 && lv[0] === "local" && js.length) {
          html = `<p class="empty">No local actions on data centers are pending in ${esc(js.map(jurName).join(", "))}. Remove the Local filter to see regional, state and federal items that apply.</p>`;
        } else html = `<p class="empty">${total ? "No items match these filters." : ptab === "active" ? "No active items in this update." : "No recently concluded items in this update."}</p>`;
      }
      $("#policy-list").innerHTML = html;
      $("#policy-count").textContent = "";
      fs.refresh(list.length, total);
    }

    /* ----- Calendar ----- */
    function evDate(e) {
      if (e.date_precision === "day") return `${esc(U.fmtDow(e.date))}<small>${U.parts(e.date).y}${e.time_et ? ` · ${esc(ampm(e.time_et))} ET` : ""}</small>`;
      return `${esc(U.monthLabel(e.date))}<small>Date TBD</small>`;
    }
    function ics(e) {
      if (!e.start_iso) return "";
      try {
        const st = new Date(e.start_iso), en = new Date(st.getTime() + 3600e3);
        const f = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
        const clean = (s) => String(s || "").replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, " ");
        const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NVC//Data Center Policy Watch//EN", "BEGIN:VEVENT", `UID:${e.event_id}@nvc-dc-dashboard`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(st)}`, `DTEND:${f(en)}`, `SUMMARY:${clean(`${e.item}: ${e.event_type || ""}`)}`, `LOCATION:${clean(e.body)}`, `DESCRIPTION:${clean(`${e.whats_expected || ""} ${e.link || ""}`)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
        return `<a href="data:text/calendar;charset=utf-8,${encodeURIComponent(body)}" download="${esc(e.event_id)}.ics">Add to calendar</a>`;
      } catch (err) { return ""; }
    }
    function evRow(e, past) {
      const tracked = byId[e.item_id];
      return `<div class="ev${past ? " past" : ""}">
        <div class="d">${evDate(e)}</div>
        <div>
          <div class="t">${tracked ? `<a href="#item-${esc(e.item_id)}" data-item="${esc(e.item_id)}">${esc(e.item || tracked.title)}</a>` : esc(e.item || "")}</div>
          ${e.whats_expected ? `<p class="w">${esc(e.whats_expected)}</p>` : ""}
          <div class="m">${e.level ? lvlChip(e.level) : ""}${e.event_type ? `<span class="ev-type">${esc(e.event_type)}</span>` : ""}<span>${esc(e.body || "")}</span>${conf(e.date_confidence, e.date_confidence_detail)}${past ? "<span>Past</span>" : ""}</div>
        </div>
        <div class="acts">${U.isUrl(e.link) ? ext(e.link, "Agenda / notice") : ""}${!past ? ics(e) : ""}</div>
      </div>`;
    }
    function drawCalendar() {
      const evs = fs.apply(D.calendar.map((e) => Object.assign({ public_comment_open: !!(byId[e.item_id] || {}).public_comment_open }, e)));
      const up = evs.filter((e) => e.date_sort >= TODAY).sort((a, b) => String(a.date_sort).localeCompare(String(b.date_sort)) || ((a.date_precision !== "day") - (b.date_precision !== "day")) || String(a.time_24 || "").localeCompare(String(b.time_24 || "")));
      const in14 = up.filter((e) => e.date_precision === "day" && e.date_sort <= U.addDays(TODAY, 14));
      $("#cal-next").innerHTML = `<h3>Next 14 days: ${in14.length} date${in14.length === 1 ? "" : "s"}</h3>${in14.length ? in14.map((e) => evRow(e)).join("") : `<p class="count">Nothing scheduled in the next 14 days for the current filters.</p>`}`;
      const later = up.filter((e) => !in14.includes(e));
      const months = {};
      later.forEach((e) => (months[U.monthKey(e.date_sort)] = months[U.monthKey(e.date_sort)] || []).push(e));
      let html = Object.keys(months).sort().map((k) => `<div class="cal-month"><h3>${esc(U.monthLabel(k))}</h3>${months[k].map((e) => evRow(e)).join("")}</div>`).join("");
      if ($("#cal-past").checked) {
        const past = fs.apply(D.calendar.filter((e) => e.date_sort < TODAY).concat(D.archive).map((e) => Object.assign({ public_comment_open: !!(byId[e.item_id] || {}).public_comment_open }, e)))
          .sort((a, b) => String(b.date_sort).localeCompare(String(a.date_sort)));
        html += `<div class="cal-month"><h3>Past dates (${past.length})</h3>${past.map((e) => evRow(e, true)).join("") || `<p class="count">No past dates recorded yet.</p>`}</div>`;
      }
      $("#cal-list").innerHTML = html || (in14.length ? "" : `<p class="empty">No upcoming dates match these filters.</p>`);
    }
    document.addEventListener("click", (e) => {
      const a = e.target.closest("[data-item]"); if (!a) return;
      e.preventDefault(); jumpToItem(a.dataset.item);
    });
    D.setPolicyTab = setTab;
    D.drawPolicy = drawAll;
    setTab(ptab, true);
    drawAll();
  }
  function jumpToItem(id) {
    D.showView("policy");
    let el = document.getElementById(`item-${id}`);
    if (!el || !el.closest("#policy-list")) {
      if (D.concluded.some((r) => r.id === id)) D.setPolicyTab("concluded", true); else D.setPolicyTab("active", true);
      D.policyFS.clear(); D.policyFS.changed();
      el = document.getElementById(`item-${id}`);
    }
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1800);
    el.focus({ preventScroll: true });
  }

  /* ================= FOOTER ================= */
  const DL = [
    ["good_news/feed.csv", "Impact stories"], ["good_news/kpis.csv", "All figures (KPIs)"], ["policy/tracker.csv", "Policy tracker (active)"],
    ["policy/calendar.csv", "Upcoming dates"], ["policy/concluded.csv", "Recently concluded"], ["good_news/sources.csv", "Impact sources"], ["policy/sources.csv", "Policy sources"]
  ];
  const downloadsHTML = () => DL.map(([p, t]) => `<li><a href="${esc(BASE)}/${p}" download>${esc(t)} <span class="ftype">CSV</span></a></li>`).join("");

  function setupSources() {
    const lists = [{ el: $("#src-gn"), path: "good_news/sources.json", rows: null }, { el: $("#src-pol"), path: "policy/sources.json", rows: null }];
    const draw = (L) => {
      if (!L.rows) return;
      const q = $("#src-q").value.trim().toLowerCase();
      const rows = L.rows.filter((r) => !q || [r.title, r.publisher, r.url].join(" ").toLowerCase().includes(q));
      const by = {};
      rows.forEach((r) => (by[r.publisher || U.host(r.url)] = by[r.publisher || U.host(r.url)] || []).push(r));
      $("summary span", L.el).textContent = `(${rows.length})`;
      $(".src-list", L.el).innerHTML = Object.keys(by).sort((a, b) => a.localeCompare(b)).map((p) => `<h4>${esc(p)}</h4><ul>${by[p].map((r) => `<li>${ext(r.url, r.title || U.host(r.url))}${r.type ? ` <small>(${esc(r.type)})</small>` : ""}</li>`).join("")}</ul>`).join("") || "<p>No sources match.</p>";
      pingHeight();
    };
    const ensure = async (L) => { if (L.rows) return draw(L); try { L.rows = recs(await load(L.path)); draw(L); } catch (e) { $(".src-list", L.el).textContent = "Could not load sources."; } };
    lists.forEach((L) => L.el.addEventListener("toggle", () => L.el.open && ensure(L)));
    $("#src-q").addEventListener("input", () => lists.forEach((L) => { if ($("#src-q").value) { L.el.open = true; ensure(L); } else draw(L); }));
  }

  /* ================= EMBED (iframe auto-height) ================= */
  let hTimer;
  function pingHeight() {
    if (window.parent === window) return;
    clearTimeout(hTimer);
    hTimer = setTimeout(() => { try { window.parent.postMessage({ type: "nvc-dc-dashboard:height", height: document.documentElement.scrollHeight }, "*"); } catch (e) { /* ignore */ } }, 60);
  }
  function setupEmbedHeight() {
    if (window.parent === window) return;
    try { new ResizeObserver(pingHeight).observe(document.body); } catch (e) { /* ignore */ }
    window.addEventListener("load", pingHeight);
    pingHeight();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
