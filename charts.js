/* Shared helpers + chart builders. No chart library: small SVG/HTML charts drawn at real pixel size.
   Every chart reads its numbers from data/good_news/datasets/*.json at runtime. */
(function () {
  "use strict";

  /* ---------------- helpers (also used by app.js) ---------------- */
  const U = {};
  U.esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  U.fileType = (url) => {
    const u = String(url || "").toLowerCase().split("?")[0];
    if (u.endsWith(".pdf") || u.includes("/documentcenter/view/")) return "PDF";
    if (u.endsWith(".csv")) return "CSV";
    return "";
  };
  U.isUrl = (u) => /^https?:\/\//i.test(String(u || ""));
  /* External link: names the source, opens in new tab, marks PDF/CSV */
  U.ext = (url, text, cls) => {
    if (!U.isUrl(url)) return U.esc(text);
    const ft = U.fileType(url);
    return `<a href="${U.esc(url)}" target="_blank" rel="noopener noreferrer"${cls ? ` class="${cls}"` : ""}>${U.esc(text)}${ft ? `<span class="ftype">${ft}</span>` : ""}<span class="ext" aria-hidden="true">↗</span><span class="sr">(opens in a new tab)</span></a>`;
  };
  U.host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return "source"; } };
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  U.MONL = MONL;
  /* Date formatting from ISO strings without timezone drift */
  U.parts = (iso) => {
    const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(String(iso || ""));
    return m ? { y: +m[1], m: m[2] ? +m[2] : null, d: m[3] ? +m[3] : null } : null;
  };
  U.fmtDate = (iso, precision) => {
    const p = U.parts(iso);
    if (!p || precision === "undated") return "Undated";
    if (precision === "year" || !p.m) return String(p.y);
    if (precision === "month" || !p.d) return `${MON[p.m - 1]} ${p.y}`;
    return `${MON[p.m - 1]} ${p.d}, ${p.y}`;
  };
  U.fmtDow = (iso) => {
    const p = U.parts(iso);
    if (!p || !p.d) return "";
    const dt = new Date(Date.UTC(p.y, p.m - 1, p.d));
    return `${DOW[dt.getUTCDay()]}, ${MON[p.m - 1]} ${p.d}`;
  };
  U.monthKey = (iso) => String(iso || "").slice(0, 7);
  U.monthLabel = (key) => { const p = U.parts(key); return p && p.m ? `${MONL[p.m - 1]} ${p.y}` : key; };
  U.todayET = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  U.addDays = (iso, n) => { const p = U.parts(iso); const d = new Date(Date.UTC(p.y, p.m - 1, p.d + n)); return d.toISOString().slice(0, 10); };
  U.daysBetween = (a, b) => { const pa = U.parts(a), pb = U.parts(b); return Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 864e5); };
  U.num = (v, o) => new Intl.NumberFormat("en-US", o || {}).format(v);
  U.usd = (v) => {
    const a = Math.abs(v);
    if (a >= 1e9) return "$" + U.num(v / 1e9, { maximumFractionDigits: 2, minimumFractionDigits: 2 }) + "B";
    if (a >= 1e6) return "$" + U.num(v / 1e6, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + "M";
    return "$" + U.num(v, { maximumFractionDigits: 0 });
  };
  U.pct = (f, d) => U.num(f * 100, { maximumFractionDigits: d == null ? 1 : d, minimumFractionDigits: d == null ? 1 : d }) + "%";
  U.niceTicks = (max, n) => {
    if (!(max > 0)) return [0, 1];
    const raw = max / (n || 4), mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => s >= raw) || raw;
    const out = [];
    for (let v = 0; v <= max + step * 0.001; v += step) out.push(+v.toFixed(10));
    if (out[out.length - 1] < max) out.push(+(out[out.length - 1] + step).toFixed(10));
    return out;
  };
  U.css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  window.NVCU = U;

  /* ---------------- chart scaffolding ---------------- */
  function shell(el, o) {
    el.innerHTML = `
      <h3>${U.esc(o.title)}</h3>
      ${o.take ? `<p class="take">${U.esc(o.take)}</p>` : ""}
      ${o.legend ? `<div class="legend" aria-hidden="true">${o.legend.map((l) => `<span><i class="${l.hatch ? "hatch" : ""}" style="background:${l.color}"></i>${U.esc(l.label)}</span>`).join("")}</div>` : ""}
      <div class="fig${o.auto ? " auto" : ""}" role="img" aria-label="${U.esc(o.alt || o.title)}"></div>
      ${o.note ? `<p class="note">${U.esc(o.note)}</p>` : ""}
      <div class="foot"><span>Source: ${o.source}</span></div>
      <div class="sr">${o.table}</div>`;
    return el.querySelector(".fig");
  }
  function table(head, rows) {
    return `<table class="data"><thead><tr>${head.map((h) => `<th scope="col">${U.esc(h)}</th>`).join("")}</tr></thead><tbody>${rows
      .map((r) => `<tr>${r.map((c, i) => `<td class="${i ? "num" : ""}" data-l="${U.esc(head[i])}">${U.esc(c)}</td>`).join("")}</tr>`)
      .join("")}</tbody></table>`;
  }
  function tipLayer(fig) {
    const tip = document.createElement("div");
    tip.className = "tip";
    tip.hidden = true;
    fig.appendChild(tip);
    return {
      show(html, x, y) {
        tip.innerHTML = html;
        tip.hidden = false;
        const W = fig.clientWidth, tw = tip.offsetWidth;
        tip.style.left = Math.max(0, Math.min(W - tw, x - tw / 2)) + "px";
        tip.style.top = Math.max(0, y - tip.offsetHeight - 10) + "px";
      },
      hide() { tip.hidden = true; }
    };
  }
  function observe(fig, draw) {
    let last = 0;
    const ro = new ResizeObserver(() => { const w = fig.clientWidth; if (w && w !== last) { last = w; draw(); } });
    ro.observe(fig);
  }

  /* Vertical (optionally stacked) bar chart in SVG */
  function vbars(fig, o) {
    const tip = tipLayer(fig);
    const draw = () => {
      const W = fig.clientWidth, H = fig.clientHeight;
      const m = { t: 34, r: 8, b: o.subLabel ? 42 : 26, l: 52 };
      const iw = W - m.l - m.r, ih = H - m.t - m.b;
      const totals = o.cats.map((c) => o.series.reduce((s, se) => s + (o.value(c, se.key) || 0), 0));
      const ticks = U.niceTicks(Math.max(...totals), 4), ymax = ticks[ticks.length - 1];
      const y = (v) => m.t + ih - (v / ymax) * ih;
      const bw = iw / o.cats.length, gap = Math.max(3, bw * 0.28), barW = bw - gap;
      const thin = W < 520;
      let s = `<defs>${o.series.map((se, i) => `<pattern id="${o.id}-p${i}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><rect width="3" height="6" fill="${se.color}"/></pattern>`).join("")}</defs>`;
      ticks.forEach((t) => { s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/><text x="${m.l - 8}" y="${y(t) + 4}" text-anchor="end">${U.esc(o.fmtAxis(t))}</text>`; });
      o.cats.forEach((c, i) => {
        const x = m.l + i * bw + gap / 2;
        let acc = 0;
        o.series.forEach((se, si) => {
          const v = o.value(c, se.key) || 0;
          if (!v) return;
          const y0 = y(acc), y1 = y(acc + v);
          const fill = o.hatch && o.hatch(c) ? `url(#${o.id}-p${si})` : se.color;
          const h = Math.max(0, y0 - y1 - 1);
          s += `<rect x="${x}" y="${y1}" width="${barW}" height="${h}" fill="${fill}" stroke="${se.color}" stroke-width="${o.hatch && o.hatch(c) ? 1 : 0}" rx="${acc + v === totals[i] ? 3 : 0}"/>`;
          acc += v;
        });
        const lbl = o.topLabel(c, i);
        const keep = !thin || o.cats.length <= 7 || i % 2 === (o.cats.length - 1) % 2;
        if (lbl && keep)
          s += `<text class="val" x="${x + barW / 2}" y="${y(totals[i]) - 8}" text-anchor="middle">${U.esc(lbl)}</text>`;
        if (keep)
          s += `<text x="${x + barW / 2}" y="${H - m.b + 16}" text-anchor="middle">${U.esc(o.catLabel(c))}</text>`;
        if (o.subLabel) { const sl = o.subLabel(c); if (sl) s += `<text x="${x + barW / 2}" y="${H - m.b + 32}" text-anchor="middle" font-size="11">${U.esc(sl)}</text>`; }
        s += `<rect class="hit" data-i="${i}" x="${m.l + i * bw}" y="${m.t}" width="${bw}" height="${ih}" fill="transparent"/>`;
      });
      s += `<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}"/>`;
      fig.querySelector("svg") ? (fig.querySelector("svg").innerHTML = s) : fig.insertAdjacentHTML("afterbegin", `<svg aria-hidden="true">${s}</svg>`);
      fig.querySelectorAll(".hit").forEach((r) => {
        const i = +r.dataset.i;
        const show = () => tip.show(o.tip(o.cats[i]), m.l + i * bw + bw / 2, y(totals[i]));
        r.addEventListener("pointerenter", show);
        r.addEventListener("pointerleave", tip.hide);
      });
    };
    observe(fig, draw);
  }

  /* Multi-series line chart in SVG (shared x of numeric years) */
  function lines(fig, o) {
    const tip = tipLayer(fig);
    const draw = () => {
      const W = fig.clientWidth, H = fig.clientHeight;
      const m = { t: 18, r: W < 520 ? 62 : 120, b: 28, l: 52 };
      const iw = W - m.l - m.r, ih = H - m.t - m.b;
      const xs = [...new Set(o.series.flatMap((s) => s.points.map((p) => p.x)))].sort((a, b) => a - b);
      const x0 = xs[0], x1 = xs[xs.length - 1];
      const all = o.series.flatMap((s) => s.points.map((p) => p.y));
      const ticks = U.niceTicks(Math.max(...all), 4), ymax = ticks[ticks.length - 1];
      const X = (v) => m.l + ((v - x0) / (x1 - x0 || 1)) * iw, Y = (v) => m.t + ih - (v / ymax) * ih;
      let s = "";
      ticks.forEach((t) => { s += `<line class="grid" x1="${m.l}" x2="${m.l + iw}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end">${U.esc(o.fmtAxis(t))}</text>`; });
      xs.forEach((v, i) => { if (W >= 520 ? i % 2 === 0 || i === xs.length - 1 : i % 4 === 0 || i === xs.length - 1) s += `<text x="${X(v)}" y="${H - 8}" text-anchor="middle">${v}</text>`; });
      s += `<line class="axis" x1="${m.l}" x2="${m.l + iw}" y1="${Y(0)}" y2="${Y(0)}"/>`;
      const ends = [];
      o.series.forEach((se) => {
        const pts = se.points.slice().sort((a, b) => a.x - b.x);
        s += `<polyline fill="none" stroke="${se.color}" stroke-width="2.5" stroke-linejoin="round" points="${pts.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ")}"/>`;
        pts.forEach((p) => { s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4" fill="${se.color}" stroke="#fff" stroke-width="2"/>`; });
        const last = pts[pts.length - 1];
        ends.push({ y: Y(last.y), x: X(last.x), se, last });
      });
      ends.sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 30) ends[i].y = ends[i - 1].y + 30;
      ends.forEach((e) => { s += `<text class="val" x="${e.x + 10}" y="${e.y - 2}">${U.esc(e.se.short || e.se.label)}</text><text x="${e.x + 10}" y="${e.y + 13}">${U.esc(o.fmtVal(e.last.y))}</text>`; });
      s += `<line class="cross" x1="0" x2="0" y1="${m.t}" y2="${m.t + ih}" stroke="#9AA0B4" stroke-dasharray="3 3" visibility="hidden"/>`;
      s += `<rect class="hitall" x="${m.l}" y="${m.t}" width="${iw}" height="${ih}" fill="transparent"/>`;
      fig.querySelector("svg") ? (fig.querySelector("svg").innerHTML = s) : fig.insertAdjacentHTML("afterbegin", `<svg aria-hidden="true">${s}</svg>`);
      const hit = fig.querySelector(".hitall"), cross = fig.querySelector(".cross");
      hit.addEventListener("pointermove", (ev) => {
        const r = fig.getBoundingClientRect(), px = ev.clientX - r.left;
        const xv = xs.reduce((b, v) => (Math.abs(X(v) - px) < Math.abs(X(b) - px) ? v : b), xs[0]);
        cross.setAttribute("x1", X(xv)); cross.setAttribute("x2", X(xv)); cross.setAttribute("visibility", "visible");
        const rows = o.series.map((se) => { const p = se.points.find((q) => q.x === xv); return p ? `<div><b style="color:${se.color}">■</b> ${U.esc(se.label)}: ${U.esc(o.fmtVal(p.y))}</div>` : ""; }).join("");
        tip.show(`<div><b>${xv}</b></div>${rows}`, X(xv), m.t + 30);
      });
      hit.addEventListener("pointerleave", () => { tip.hide(); cross.setAttribute("visibility", "hidden"); });
    };
    observe(fig, draw);
  }

  /* Horizontal HTML bars */
  function hbars(fig, rows, max, fmt) {
    fig.innerHTML = `<div class="hbars">${rows
      .map((r) => r.group ? `<div class="grp">${U.esc(r.group)}</div>` :
        `<div class="nm">${U.esc(r.name)}</div><div class="tr"><div class="b" style="width:${(100 * r.value) / max}%;background:${r.color}" title="${U.esc(r.name)}: ${U.esc(fmt(r.value))}"></div></div><div class="v">${U.esc(fmt(r.value))}</div>`)
      .join("")}</div>`;
  }

  /* ---------------- chart definitions ---------------- */
  const startsWith = (s, p) => String(s || "").toLowerCase().startsWith(p.toLowerCase());
  const yearNum = (s) => { const m = /(\d{4})/.exec(String(s)); return m ? +m[1] : null; };
  const col = (n) => U.css(n) || "#262B6E";

  const DEFS = {
    loudoun_revenue_trend: { ds: ["ds1_loudoun_dc_revenue"], build(el, d, src) {
      const R = d.ds1_loudoun_dc_revenue.records;
      const ce = R.filter((r) => startsWith(r.line_item, "Computer equipment tax"));
      const rp = R.filter((r) => startsWith(r.line_item, "Real property tax"));
      const gf = R.filter((r) => r.line_item === "Total General Fund revenue");
      const cats = ce.map((r) => r.fiscal_tax_year);
      const get = (arr, c) => { const r = arr.find((x) => x.fiscal_tax_year === c); return r && typeof r.value === "number" ? r.value : 0; };
      const status = (c) => (ce.find((r) => r.fiscal_tax_year === c) || {}).status || "";
      const total = (c) => get(ce, c) + get(rp, c);
      const share = (c) => { const g = get(gf, c); return g ? total(c) / g : null; };
      const first = cats[0], last = cats[cats.length - 1];
      const fig = shell(el, {
        title: `Loudoun data center tax revenue, ${first}–${last}`,
        take: `From ${U.usd(total(first))} in ${first} to ${U.usd(total(last))} in ${last} (${status(last).toLowerCase()}).${share(last) ? ` That is ${U.pct(share(last), 0)} of General Fund revenue.` : ""}`,
        legend: [{ label: "Computer equipment tax", color: col("--c1") }, { label: "Real property tax (shown separately from FY2027)", color: col("--c3") }, { label: "Budget, not actuals", color: col("--c1"), hatch: true }],
        note: "Real property tax on data centers is shown separately only from FY2027, so earlier years understate the total. Share of General Fund shown under each year where the county reports the total.",
        source: src,
        alt: `Bar chart of Loudoun County data center tax revenue by fiscal year. ${cats.map((c) => `${c}: ${U.usd(total(c))}`).join("; ")}.`,
        table: table(["Fiscal year", "Status", "Computer equipment", "Real property", "Share of General Fund"], cats.map((c) => [c, status(c), U.usd(get(ce, c)), get(rp, c) ? U.usd(get(rp, c)) : "–", share(c) ? U.pct(share(c)) : "–"]))
      });
      vbars(fig, {
        id: "ldn", cats,
        series: [{ key: "ce", color: col("--c1") }, { key: "rp", color: col("--c3") }],
        value: (c, k) => (k === "ce" ? get(ce, c) : get(rp, c)),
        hatch: (c) => !/actual/i.test(status(c)),
        fmtAxis: (v) => "$" + U.num(v / 1e9, { maximumFractionDigits: 1 }) + "B",
        topLabel: (c) => U.usd(total(c)),
        catLabel: (c) => c,
        subLabel: (c) => (share(c) ? U.pct(share(c), 0) + " of GF" : ""),
        tip: (c) => `<b>${U.esc(c)}</b> · ${U.esc(status(c))}<br>Computer equipment: ${U.usd(get(ce, c))}${get(rp, c) ? `<br>Real property: ${U.usd(get(rp, c))}` : ""}${share(c) ? `<br>Share of General Fund: ${U.pct(share(c))}` : ""}`
      });
    } },

    pwc_revenue_trend: { ds: ["ds2_pwc_dc_revenue"], build(el, d, src) {
      const R = d.ds2_pwc_dc_revenue.records.slice().sort((a, b) => a.tax_year - b.tax_year);
      const keys = [
        { key: "real_property_usd_m", label: "Real property", color: col("--c1") },
        { key: "computer_equipment_usd_m", label: "Computer equipment", color: col("--c2") },
        { key: "furniture_and_fixtures_usd_m", label: "Furniture & fixtures", color: col("--c3") },
        { key: "fees_other_usd_m_derived_total_other_columns", label: "Fees & other", color: col("--c4") }
      ];
      const by = (c) => R.find((r) => r.tax_year === c);
      const tot = (c) => { const r = by(c); return r.total_dc_revenue_usd_m != null ? r.total_dc_revenue_usd_m : keys.reduce((s, k) => s + (r[k.key] || 0), 0); };
      const first = R[0], last = R[R.length - 1];
      const mult = tot(first.tax_year) ? Math.round(tot(last.tax_year) / tot(first.tax_year)) : null;
      const fm = (v) => "$" + U.num(v, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + "M";
      const fig = shell(el, {
        title: `Prince William data center tax revenue, ${first.tax_year}–${last.tax_year}`,
        take: `${fm(tot(first.tax_year))} in ${first.tax_year} to ${fm(tot(last.tax_year))} in ${last.tax_year}${/prelim/i.test(last.status) ? " (preliminary)" : ""}${mult ? `, about ${mult}×` : ""}.`,
        legend: keys.map((k) => ({ label: k.label, color: k.color })),
        note: "Part of the growth reflects higher county tax rates on data center computer equipment from 2020 onward. Fees column is derived. Tax years; the last year is preliminary where marked.",
        source: src, auto: false,
        alt: `Stacked bar chart of Prince William County data center revenue by tax year. ${R.map((r) => `${r.tax_year}: ${fm(tot(r.tax_year))}`).join("; ")}.`,
        table: table(["Tax year", "Status", ...keys.map((k) => k.label), "Total"], R.map((r) => [r.tax_year, r.status, ...keys.map((k) => (r[k.key] == null ? "–" : fm(r[k.key]))), fm(tot(r.tax_year))]))
      });
      vbars(fig, {
        id: "pwc", cats: R.map((r) => r.tax_year), series: keys,
        value: (c, k) => by(c)[k] || 0,
        hatch: (c) => /prelim/i.test(by(c).status),
        fmtAxis: (v) => "$" + U.num(v) + "M",
        topLabel: (c, i) => (i === R.length - 1 || i === 0 || i % 3 === 0 ? fm(tot(c)).replace(".0M", "M") : ""),
        catLabel: (c) => (String(c).length === 4 ? "’" + String(c).slice(2) : c),
        tip: (c) => `<b>${c}</b> · ${U.esc(by(c).status)}<br>${keys.map((k) => `${U.esc(k.label)}: ${by(c)[k.key] == null ? "–" : fm(by(c)[k.key])}`).join("<br>")}<br><b>Total: ${fm(tot(c))}</b>`
      });
    } },

    tax_rate_history: { ds: ["ds4_tax_rates"], build(el, d, src) {
      const R = d.ds4_tax_rates.records.filter((r) => r.rate === "Real property ($/100 AV)" && typeof r.value === "number");
      const locs = [...new Set(R.map((r) => r.locality))];
      const colors = [col("--c1"), col("--c2"), col("--c3")];
      const series = locs.map((l, i) => ({ label: l, short: l, color: colors[i % 3], points: R.filter((r) => r.locality === l).map((r) => ({ x: yearNum(r.year), y: r.value, raw: r.year })) }));
      const f = (v) => "$" + U.num(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
      const desc = series.map((s) => { const p = s.points.slice().sort((a, b) => a.x - b.x); const a = p[0], b = p[p.length - 1]; return `${s.label} ${f(a.y)} (${a.raw}) to ${f(b.y)} (${b.raw})`; });
      const fig = shell(el, {
        title: "Real property tax rates, per $100 of assessed value",
        take: desc.join("; ") + ".",
        legend: series.map((s) => ({ label: s.label, color: s.color })),
        note: "Loudoun rates are by calendar tax year (TY); Prince William rates are by fiscal year (FY). Lower rates have not always meant lower bills, because assessments have risen.",
        source: src,
        alt: `Line chart of real property tax rates. ${desc.join("; ")}.`,
        table: table(["Locality", "Year", "Rate per $100"], R.map((r) => [r.locality, r.year, f(r.value)]))
      });
      lines(fig, { series, fmtAxis: (v) => "$" + U.num(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), fmtVal: f });
    } },

    wage_comparison: { ds: ["ds5_qcew_jobs_wages", "n2_qcew_518210_states"], build(el, d, src, ctx) {
      const R = d.ds5_qcew_jobs_wages.records;
      const dcRows = R.filter((r) => startsWith(r.industry, "NAICS 518210") && typeof r.average_annual_pay_usd === "number" && !r.disclosure);
      const year = Math.max(...dcRows.map((r) => r.year));
      const inScope = (area) => area === "Virginia" || area === "United States" || ctx.jurisdictions.some((j) => [j.short, j.name, j.short.replace(/ County$/, "")].includes(area));
      const rank = (a) => { const i = ctx.jurisdictions.findIndex((j) => [j.short, j.name, j.short.replace(/ County$/, "")].includes(a)); return i >= 0 ? i : a === "Virginia" ? 100 : 101; };
      const areas = [...new Set(dcRows.filter((r) => r.year === year && inScope(r.area)).map((r) => r.area))].sort((a, b) => rank(a) - rank(b));
      const usNote = (d.n2_qcew_518210_states.meta.notes || []).join(" ");
      const usAll = (/all-industry[^$]*\$([\d,]+)/i.exec(usNote) || [])[1];
      const pay = (area, pfx) => { const r = R.find((x) => x.year === year && x.area === area && startsWith(x.industry, pfx) && typeof x.average_annual_pay_usd === "number" && !x.disclosure); return r ? r.average_annual_pay_usd : null; };
      const rows = areas.map((a) => {
        let all = pay(a, "All industries"), allLbl = "All industries";
        if (all == null && a === "United States" && usAll) { all = +usAll.replace(/,/g, ""); allLbl = "All private industries"; }
        return { a, dc: pay(a, "NAICS 518210"), all, allLbl };
      }).filter((r) => r.dc != null);
      const max = Math.max(...rows.flatMap((r) => [r.dc, r.all || 0]));
      const local = rows.filter((r) => r.all && r.a !== "Virginia" && r.a !== "United States");
      const best = (local.length ? local : rows.filter((r) => r.all)).map((r) => ({ a: r.a, x: r.dc / r.all })).sort((p, q) => q.x - p.x)[0];
      const c1 = col("--c1"), c4 = col("--c4");
      const fig = shell(el, {
        title: `Average annual pay, data center industry vs. all industries (${year})`,
        take: best ? `In ${best.a}, the data center industry pays ${U.num(best.x, { maximumFractionDigits: 1 })}× the all-industry average.` : "",
        legend: [{ label: "Data center industry (NAICS 518210)", color: c1 }, { label: "All industries", color: c4 }],
        note: "NAICS 518210 (computing infrastructure, data processing and web hosting) is the closest published proxy and undercounts data center jobs. Suppressed values are omitted.",
        source: src, auto: true,
        alt: `Paired bars of average annual pay in ${year}. ${rows.map((r) => `${r.a}: data center ${U.usd(r.dc)}, all industries ${r.all ? U.usd(r.all) : "n/a"}`).join("; ")}.`,
        table: table(["Area", "Data center industry", "All industries", "Ratio"], rows.map((r) => [r.a, U.usd(r.dc), r.all ? U.usd(r.all) + (r.allLbl !== "All industries" ? " (private)" : "") : "–", r.all ? U.num(r.dc / r.all, { maximumFractionDigits: 1 }) + "×" : "–"]))
      });
      fig.innerHTML = `<div class="hbars">${rows.map((r) => `<div class="nm">${U.esc(r.a)}</div><div class="tr pair" style="height:auto"><div class="b" style="width:${(100 * r.dc) / max}%;background:${c1}" title="Data center industry: ${U.usd(r.dc)}"></div>${r.all ? `<div class="b" style="width:${(100 * r.all) / max}%;background:${c4}" title="${U.esc(r.allLbl)}: ${U.usd(r.all)}"></div>` : ""}</div><div class="vv"><span class="v">$${U.num(r.dc)}</span>${r.all ? `<span>$${U.num(r.all)}</span>` : ""}</div>`).join("")}</div>`;
    } },

    principal_taxpayers: { ds: ["ds7_principal_taxpayers"], build(el, d, src) {
      const all = d.ds7_principal_taxpayers.records.filter((r) => typeof r.rank === "number");
      const loc = all.length ? all[0].locality : "";
      const R = all.filter((r) => r.locality === loc).sort((a, b) => a.rank - b.rank);
      const yr = R.length ? R[0].year : "";
      const dcN = R.filter((r) => /data center/i.test(r.classification_analyst || "")).length;
      const c1 = col("--c1"), c4 = col("--c4");
      const fig = shell(el, {
        title: `${loc}'s ${R.length} largest real property taxpayers (FY${yr})`,
        take: `${dcN} of ${R.length} are data center owners.`,
        legend: [{ label: "Data center owner", color: c1 }, { label: "Other or not determined", color: c4 }],
        note: "Owner type is the analyst's identification from the county's Annual Comprehensive Financial Report; names abbreviated.",
        source: src, auto: true,
        table: table(["Rank", "Taxpayer", "Assessed value", "Owner type"], R.map((r) => [r.rank, r.taxpayer_as_listed, "$" + U.num(r.assessed_value_usd_b, { minimumFractionDigits: 2 }) + "B", r.classification_analyst || "–"]))
      });
      const max = Math.max(...R.map((r) => r.assessed_value_usd_b || 0));
      hbars(fig, R.map((r) => ({ name: `${r.rank}. ${r.taxpayer_as_listed}`, value: r.assessed_value_usd_b || 0, color: /data center/i.test(r.classification_analyst || "") ? c1 : c4 })), max, (v) => "$" + U.num(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "B");
    } },

    property_tax_floor: { ds: ["n1_propertytax_rollup"], build(el, d, src) {
      const N = d.n1_propertytax_rollup;
      const R = N.records.filter((r) => r.included_in_floor === "Y" && typeof r.amount_usd === "number").sort((a, b) => b.amount_usd - a.amount_usd);
      const sr = (N.meta.summary_rows || []);
      const total = (sr.find((r) => /floor total/i.test(r.label)) || {}).values;
      const tot = total ? total.amount_usd : R.reduce((s, r) => s + r.amount_usd, 0);
      const va = R.filter((r) => r.state === "VA").reduce((s, r) => s + r.amount_usd, 0);
      const c1 = col("--c1"), c3 = col("--c3");
      const fig = shell(el, {
        title: `Documented local property tax paid by data centers: ${U.usd(tot)} across ${R.length} jurisdictions`,
        take: `A documented floor built from public county and city sources, not a national total. Virginia accounts for ${U.pct(va / tot, 0)}.`,
        legend: [{ label: "Virginia", color: c1 }, { label: "Other states", color: c3 }],
        note: "Years differ by jurisdiction (see table). Some jurisdictions report only part of what data centers pay.",
        source: src, auto: true,
        table: table(["Jurisdiction", "State", "Year", "Amount"], R.map((r) => [r.jurisdiction, r.state, r.year, U.usd(r.amount_usd)]))
      });
      hbars(fig, R.map((r) => ({ name: `${r.jurisdiction}, ${r.state}`, value: r.amount_usd, color: r.state === "VA" ? c1 : c3 })), R[0] ? R[0].amount_usd : 1, U.usd);
    } }
  };

  window.NVCCharts = {
    core: ["loudoun_revenue_trend", "pwc_revenue_trend", "tax_rate_history", "wage_comparison"],
    more: ["principal_taxpayers", "property_tax_floor"],
    async render(id, el, ctx) {
      const def = DEFS[id];
      if (!def) return;
      try {
        const d = {};
        await Promise.all(def.ds.map(async (k) => { d[k] = await ctx.load(`good_news/datasets/${k}.json`); }));
        /* Source: the KPI card that points at this chart, else the dataset's first source URL */
        const card = ctx.cards.find((c) => c.chart === id && U.isUrl(c.source_url));
        const rec = d[def.ds[0]].records.find((r) => Object.keys(r).some((k) => /source_url/.test(k) && U.isUrl(r[k])));
        const recUrl = rec ? rec[Object.keys(rec).find((k) => /source_url/.test(k) && U.isUrl(rec[k]))] : null;
        const src = card ? U.ext(card.source_url, card.source_label) : recUrl ? U.ext(recUrl, U.host(recUrl)) : "see dataset";
        def.build(el, d, src, ctx);
      } catch (e) {
        console.error("chart", id, e);
        el.innerHTML = `<p class="empty">This chart could not be drawn from the current data export.</p>`;
      }
    }
  };
})();
