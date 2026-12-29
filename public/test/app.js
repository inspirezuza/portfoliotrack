// Offline design study. All prices, charts and trades are fictional and live in this tab.
(() => {
  const $ = (selector) => document.querySelector(selector);
  const main = $("main"),
    dialog = $("dialog");
  const state = {
    th: true,
    dark: false,
    hidden: false,
    admin: true,
    book: 0,
    range: "6M",
    benchmark: "SPYM",
    performance: "twr",
    defaultBook: 1,
    broker: "all",
    from: "",
    to: "",
    refreshed: "",
    txSort: { key: "tradeDate", direction: "desc" },
    basis: "cost",
    horizon: "MAX",
    mode: "value",
    group: "symbol",
    sort: "value",
    direction: -1,
    filter: "all",
    query: "",
  };
  const t = (en, th) => (state.th ? th : en);
  const escape = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const num = (value, decimals = 2) =>
    value.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  const money = (value, signed = false) =>
    state.hidden ? "••••••" : (value < 0 ? "−" : signed ? "+" : "") + "฿" + num(Math.abs(value));
  const percent = (value) => (value >= 0 ? "+" : "−") + num(Math.abs(value)) + "%";
  const tone = (value) => (value < 0 ? "negative" : "positive");
  const price = (asset, amount = asset.price) => (asset.market === "US" ? "$" : "฿") + num(amount);
  const core = window.DemoCore;
  const fx = core.fx;
  const dayAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  const today = dayAgo(0);
  const quantity = (n) =>
    state.hidden ? "•••" : n.toLocaleString("en-US", { maximumFractionDigits: 6 });
  const sum = (rows, key) => rows.reduce((a, b) => a + b[key], 0);
  const paths = {
    overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    holdings: "M11 3a9 9 0 1 0 10 10H11z M15 2v7h7a8.5 8.5 0 0 0-7-7Z",
    transactions: "M3 7h17l-4-4 M21 17H4l4 4",
    portfolios:
      "M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6l3 4 M2 7h3",
    wallet:
      "M19 8V5a2 2 0 0 0-2-2L5 5a3 3 0 0 0-2 3v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a1 1 0 0 0-1-1H3 M21 12h-5v4h5",
    down: "m6 9 6 6 6-6",
    next: "m9 6 6 6-6 6",
    back: "M20 12H4l6-6M4 12l6 6",
    arrow: "M4 12h16l-6-6m6 6-6 6",
    plus: "M12 5v14M5 12h14",
    close: "m5 5 14 14M5 19 19 5",
    moon: "M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z",
    sun: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
    eye: "M2 12Q12-3 22 12 12 27 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    closed: "M2 3l20 18M9 5q7-2 13 7l-2 3M5 8l-3 4q7 10 15 5",
    up: "M5 16 17 4M6 4h11v11",
    loss: "m5 5 12 12M6 17h11V6",
    search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6",
    filter: "M3 7h10m5 0h3M3 17h3m5 0h10M13 5h5v4h-5zM6 15h5v4H6z",
    sort: "M8 20V4L4 8m12-4v16l4-4",
    asc: "M12 20V4L6 10m6-6 6 6",
    desc: "M12 4v16l-6-6m6 6 6-6",
    export: "M12 3v12l5-5m-5 5-5-5M4 15v5h16v-5",
    edit: "m4 16 13-13 4 4-13 13-5 1zM14 6l4 4",
    reset: "M3 12a9 9 0 1 0 3-7L3 8m0-6v6h6",
    globe: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18",
  };
  const icon = (key, size = 18) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
  const mark = `<svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true"><path fill="#ff9f65" d="M0 29 6 15h8L8 29z"/><path fill="#ff7638" d="m10 29 9-21h8l-9 21z"/><path fill="#fa501c" d="M20 29 31 3h5l-8 26z"/></svg>`;
  const logos = {
    NVDA: '<path fill="#76b900" d="M12 3h12v18H12v-2C5 19 1 13 0 11c3-4 7-6 12-6zm0 3C7 6 4 9 3 11q4 6 9 6v-2q-4 0-6-4 3-3 6-3v1q-2 0-4 2 2 3 4 3v-3l3 3 2-2q-2-3-5-3V8q4 0 7 4-3 4-7 4v1q5 0 9-5-4-6-9-6"/>',
    AAPL: '<path fill="#131418" d="M17 1q0 5-5 5 0-4 5-5M21 8c-4 3-3 8 1 9-2 5-4 7-7 6-2-1-3-1-5 0-3 1-8-7-7-12 1-4 4-6 8-4 3 1 6-4 10 1"/>',
    MSFT: ["#f25022", "#7fba00", "#00a4ef", "#ffb900"]
      .map(
        (c, i) =>
          `<rect x="${2 + 11 * (i % 2)}" y="${2 + 11 * Math.floor(i / 2)}" width="9.8" height="9.8" fill="${c}"/>`,
      )
      .join(""),
    GOOGL:
      '<path fill="#4285f4" d="M22.6 10H12v4h6a6 6 0 0 1-2.3 3.5l3.4 2.6c3-2.5 4-6 3.5-10.1"/><path fill="#34a853" d="M19 20c-5 5-14 3-17-3l3.5-3c1.2 4 6 6 10.3 3.4Z"/><path fill="#fbbc05" d="M2 17a11 11 0 0 1 0-10l3.5 3a7 7 0 0 0 0 4Z"/><path fill="#ea4335" d="M2 7c3-7 13-8 17.5-3l-3 3C13 4 7 5 5.5 10Z"/>',
    TSLA: '<path fill="#e31d2c" d="M1 5q11-5 22 0l-2 3q-3-2-7-2l-2 17L10 6Q6 6 3 8ZM0 3q12-5 24 0v1Q12 0 0 4"/>',
    ADVANC: '<path d="M2 18Q13 6 23 6 18 18 7 20q9-4 11-10-6 1-16 8" fill="#78bb04"/>',
    TDEX: '<path d="m12 1 11 11-11 11L1 12z" fill="#ffa31b"/><path d="M6 11h8v3H9m9-4h-3" stroke="white" stroke-width="2" fill="none"/>',
  };
  const logo = (symbol) =>
    `<span class="logo"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${logos[symbol === "AAPL80" ? "AAPL" : symbol] ?? `<text x="12" y="16" text-anchor="middle" font-size="10" font-weight="bold" fill="currentColor">${symbol.slice(0, 3)}</text>`}</svg></span>`;
  const assets = [
    ["NVDA", "NVIDIA Corporation", "US", 142.16, 1.82, 80, 109.2, 1],
    ["AAPL", "Apple Inc.", "US", 224.41, -0.71, 36, 192.6, 1],
    ["MSFT", "Microsoft Corp.", "US", 415.32, 1.24, 14, 355.48, 1],
    ["GOOGL", "Alphabet Inc.", "US", 176.83, 0.63, 24, 144.6, 1],
    ["ADVANC", "Advanced Info Service", "TH", 285, -1.04, 350, 253, 2],
    ["TSLA", "Tesla, Inc.", "US", 248.52, -2.24, 10, 264.2, 1],
    ["AAPL80", "Apple DR", "DR", 7.64, 0.52, 7800, 6.31, 2],
    ["TDEX", "ThaiDEX SET50 ETF", "TH", 8.54, 0.24, 5000, 9.03, 2],
  ].map(([symbol, name, market, price, day, qty, cost, book], i) => ({
    symbol,
    name,
    market,
    price,
    day,
    qty,
    cost,
    book,
    i,
  }));
  const books = ["", "Global Growth", "Thai & DR"];
  const trades = assets.map((a, i) => ({
    id: i + 1,
    fee: 0,
    notes: "",
    symbol: a.symbol,
    book: a.book,
    qty: a.qty,
    price: a.cost,
    side: "buy",
    date: dayAgo(352 - i * 30),
    broker: i % 2 ? "Webull" : "Dime",
  }));
  let nextId = trades.length + 1;
  assets.push(
    { symbol: "SPYM", name: "S&P 500", price: 83.25, day: 0.43, market: "US", i: assets.length },
    {
      symbol: "QQQ",
      name: "Invesco QQQ Trust",
      price: 589.83,
      day: 0.64,
      market: "US",
      i: assets.length + 1,
    },
  );
  const palette = ["#ff692e", "#5476ec", "#22b7a3", "#ffbc48", "#9b83e9", "#c0c9d7"];
  const find = (symbol) => assets.find((a) => a.symbol === symbol);
  const bookLabel = (id) => (id ? escape(books[id]) : t("All portfolios", "ทุกพอร์ต"));
  const marketLabel = (id) =>
    ({
      US: t("US stocks", "หุ้นสหรัฐฯ"),
      TH: t("Thai market", "ตลาดไทย"),
      DR: "DR",
      all: t("All markets", "ทุกตลาด"),
    })[id];
  const positions = (book = state.book) => core.positions(trades, assets, book);
  const holdings = (book = state.book) => positions(book).filter((r) => r.qty > 0);
  const tradeRows = (book) => trades.filter((r) => !book || r.book === book);
  const bookOptions = () => books.map((_, i) => [i, bookLabel(i)]).slice(1);
  const options = (items, selected) =>
    items
      .map(
        ([id, name]) =>
          `<option value="${id}" ${id === selected ? "selected" : ""}>${name}</option>`,
      )
      .join("");
  const benchmarkLabel = () => (state.benchmark === "SPYM" ? "S&P 500" : state.benchmark);
  const refreshLabel = () => t("Refresh demo prices", "อัปเดตราคาจำลอง");
  function refresh() {
    if (!state.admin || state.busy) return;
    state.busy = true;
    render();
    setTimeout(() => {
      for (const asset of assets) {
        const rate = (Math.random() - 0.5) * 0.015;
        asset.price = Math.max(0.0001, Number((asset.price * (1 + rate)).toFixed(4)));
        asset.day = (100 + asset.day) * (1 + rate) - 100;
      }
      state.busy = false;
      state.refreshed = new Date().toLocaleTimeString("en-GB");
      render();
      notice(t("Demo prices updated", "อัปเดตราคาจำลองแล้ว"));
    }, 500);
  }
  const select = (key, label, items, value, leading = "") =>
    `<label class="picker">${leading ? icon(leading, 16) : ""}<select aria-label="${label}" data-select="${key}">${items.map(([id, name]) => `<option value="${id}" ${value === id ? "selected" : ""}>${name}</option>`).join("")}</select>${icon("down", 15)}</label>`;
  const tabs = (key, items, klass = "tabs") =>
    `<div class="${klass}">${items.map(([id, label]) => `<button data-action="${key}" data-value="${id}" aria-pressed="${state[key] === id}" class="${state[key] === id ? "active" : ""}">${label}</button>`).join("")}</div>`;
  const navItems = () => ({
    overview: t("Overview", "ภาพรวม"),
    holdings: t("Holdings", "สินทรัพย์"),
    transactions: t("Transactions", "ธุรกรรม"),
    portfolios: t("Portfolios", "จัดการพอร์ต"),
  });
  const identity = (a) =>
    `<a class="identity" href="#asset/${a.symbol}">${logo(a.symbol)}<span><strong>${a.symbol}</strong><small>${escape(a.name)}</small></span></a>`;
  const badge = (n) =>
    `<span class="badge ${tone(n)}">${icon(n < 0 ? "loss" : "up", 14)}${percent(n)}</span>`;
  const metric = (name, value, color = "") =>
    `<div><dt>${name}</dt><dd class="${color}">${value}</dd></div>`;
  function shell(route) {
    const active = route === "asset" ? "holdings" : route;
    $("header").innerHTML =
      `<div class="wrap"><a href="#overview" class="mark">${mark}PortfolioTrack<span class="demo-tag">Demo</span></a>
 <nav>${Object.entries(navItems())
   .map(
     ([key, title]) =>
       `<a href="#${key}" ${active === key ? 'class="on" aria-current="page"' : ""}>${icon(key)}${title}</a>`,
   )
   .join("")}</nav>
 <div class="tools"><button data-action="lang" aria-label="${t("Switch to Thai", "เปลี่ยนเป็นภาษาอังกฤษ")}">${icon("globe", 17)}${t("EN", "TH")}</button>
 <button class="icon" data-action="theme" aria-label="${t("Change theme", "เปลี่ยนธีม")}">${icon(state.dark ? "sun" : "moon", 20)}</button><span class="line"></span>
 <button data-action="account" aria-label="${t("Account", "บัญชี")}"><span class="avatar">${state.admin ? "MP" : "PT"}</span>${icon("down", 15)}</button></div></div>`;
  }
  function title(route, asset) {
    const isBooks = route === "portfolios";
    const action = isBooks
      ? t("New portfolio", "สร้างพอร์ต")
      : t("Add transaction", "เพิ่มธุรกรรม");
    return `<div class="spread title"><div class="flex"><h1>${asset ? asset.symbol : navItems()[route]}</h1>
 ${
   isBooks
     ? ""
     : select(
         "book",
         t("Portfolio", "พอร์ต"),
         books.map((_, id) => [id, bookLabel(id)]),
         state.book,
         "wallet",
       )
 }</div>
 <div class="tools"><span class="flex status">${t("Demo data", "ข้อมูลจำลอง")} · ${state.refreshed || today}</span>
 ${state.admin && !isBooks && route !== "transactions" ? `<button class="outline" data-action="refresh" aria-label="${refreshLabel()}" title="${refreshLabel()}" ${state.busy ? "disabled" : ""}>${icon("reset")}${state.busy ? "…" : ""}</button>` : ""}
 ${route === "transactions" && state.admin ? `<button class="outline" data-action="export" aria-label="Excel / CSV">${icon("export")}<span>Excel / CSV</span></button>` : ""}
 ${state.admin ? `<button class="primary" data-action="${isBooks ? "bookForm" : "trade"}" aria-label="${action}">${icon("plus", 19)}<span>${action}</span></button>` : `<button data-action="account">${t("Sign in", "เข้าสู่ระบบ")}</button>`}
 </div></div>`;
  }

  // Deterministic demo paths. Changing a timeframe slices the same series.
  const historyDays = 1827;
  const periods = {
    "1D": 1,
    "5D": 5,
    "1W": 7,
    "1M": 30,
    "3M": 91,
    "6M": 183,
    YTD: Math.max(
      1,
      Math.round((Date.parse(today) - Date.parse(today.slice(0, 4) + "-01-01")) / 86400000),
    ),
    "1Y": 365,
    "3Y": 1096,
    "5Y": 1826,
    All: historyDays,
  };
  const dates = Array.from({ length: historyDays + 1 }, (_, i) => dayAgo(historyDays - i));
  const quotes = (a) => {
    const data = series(a.i + 12).map((x) => x * (a.seedPrice ??= a.price));
    data[data.length - 2] = a.price / (1 + a.day / 100);
    data[data.length - 1] = a.price;
    return data;
  };
  let cachedHistory;
  function performanceData() {
    if (!cachedHistory)
      cachedHistory = core.history(
        tradeRows(state.book),
        assets,
        find(state.benchmark),
        dates,
        quotes,
      );
    return cachedHistory;
  }
  function series(seed, trend = 1) {
    let rand = seed * 73 + 15;
    const sample = () => (rand = (rand * 16807) % 2147483647) / 2147483647 - 0.5;
    let noise = 0;
    const values = Array.from({ length: historyDays + 1 }, (_, i) => {
      noise = noise * 0.92 + sample() * 0.026;
      const x = i + seed * 8;
      return (
        Math.exp(trend * (i - historyDays) * 0.00088) +
        Math.sin(x / 13) * 0.021 +
        Math.sin(x / 5.8) * 0.013 +
        noise
      );
    });
    const last = values.at(-1);
    return values.map((v) => v / last);
  }
  const linePath = (points) =>
    points.map(([x, y], i) => (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1)).join(" ");
  function spark(a) {
    const data = quotes(a).slice(-42);
    const min = Math.min(...data),
      max = Math.max(...data);
    const path = linePath(data.map((v, i) => [i * 2.1, 27 - ((v - min) / (max - min)) * 23]));
    return `<svg width="88" height="32" class="spark ${tone(a.day)}" viewBox="0 0 88 32" aria-hidden="true"><defs><linearGradient id="spark${a.i}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".19"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${path}V32H0Z" fill="url(#spark${a.i})"/><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  }
  function chartPanel(rows, asset) {
    const value = asset ? asset.price : sum(rows, "value"),
      gain = sum(rows, "gain"),
      cost = sum(rows, "basis"),
      change = sum(rows, "change");
    const valueString = asset ? price(asset) : money(value);
    const datasets = getSeries(asset);
    const delta = value - (datasets.values[0] ?? value),
      growth = datasets.values[0] ? (100 * delta) / datasets.values[0] : 0;
    const changeLabel = asset
      ? (delta < 0 ? "−" : "+") + price(asset, Math.abs(delta))
      : money(delta, true);
    const modeItems = [
      ["value", asset ? t("Price", "ราคา") : t("Value", "มูลค่า")],
      ["return", t("Compare", "เปรียบเทียบ")],
    ];
    return `<article class="panel value"><div class="spread value-top">
 <div><div class="flex value-label">${asset ? escape(asset.name) : t("Total portfolio value", "มูลค่าพอร์ตรวม")}${asset ? "" : `<button data-action="hide" aria-label="${t("Toggle amounts", "ซ่อนหรือแสดงยอดเงิน")}">${icon(state.hidden ? "closed" : "eye", 17)}</button>`}</div>
 <div class="big">${valueString.replace(/(\.\d{2})$/, "<span>$1</span>")}</div>
 <div class="flex">${
   state.mode === "value"
     ? `${badge(growth)} <b class="${tone(delta)}">${changeLabel}</b> <small>${rangeName()}</small>`
     : datasets.relative.length
       ? `${badge(datasets.relative.at(-1))} <small>${state.benchmark} · ${percent(datasets.index.at(-1))}</small>`
       : "—"
 }</div>
 </div><div class="chart-tools">${tabs("mode", modeItems)}
 ${tabs(
   "range",
   Object.keys(periods).map((v) => [v, v]),
   "ranges",
 )}</div></div>
 ${
   state.mode === "return"
     ? `<div class="flex legend below"><span class="flex"><i></i>${asset?.symbol || t("Portfolio", "พอร์ต")}</span><span class="flex"><i class="dash"></i>${benchmarkLabel()}</span>
 ${select(
   "benchmark",
   t("Benchmark", "ดัชนีเปรียบเทียบ"),
   assets.map((a) => [a.symbol, a.symbol]),
   state.benchmark,
 )}
 ${
   asset
     ? ""
     : select(
         "performance",
         t("Return method", "วิธีคำนวณผลตอบแทน"),
         [
           ["twr", "TWR"],
           ["mwr", t("MWR · annualized", "MWR · ต่อปี")],
           ["absolute", t("Absolute", "เทียบเงินลงทุน")],
         ],
         state.performance,
       )
 }</div>`
     : ""
 }
 <figure class="graph" tabindex="0" aria-label="${t("Trend, use arrow keys to inspect points", "กราฟแนวโน้ม ใช้ลูกศรเพื่อดูข้อมูล")}"></figure>
 <dl class="metrics">${metric(t("Cost basis", "ต้นทุนรวม"), money(cost))}${metric(t("Unrealized P&L", "กำไรขาดทุนคงค้าง"), money(gain, true), tone(gain))}${metric(t("Today’s gain", "กำไรขาดทุนวันนี้"), money(change, true), tone(change))}</dl></article>`;
  }
  function rangeName() {
    return {
      "1D": t("today", "วันนี้"),
      "5D": t("in 5 days", "ใน 5 วัน"),
      YTD: t("year to date", "ตั้งแต่ต้นปี"),
      "3Y": t("in 3 years", "ใน 3 ปี"),
      "5Y": t("in 5 years", "ใน 5 ปี"),
      "1W": t("this week", "ใน 1 สัปดาห์"),
      "1M": t("in 1 month", "ใน 1 เดือน"),
      "3M": t("in 3 months", "ใน 3 เดือน"),
      "6M": t("in 6 months", "ใน 6 เดือน"),
      "1Y": t("in 1 year", "ใน 1 ปี"),
      All: t("all time", "ทั้งหมด"),
    }[state.range];
  }
  function getSeries(asset) {
    const n = periods[state.range] + 1;
    const relative = (vs) => vs.map((v) => (vs[0] ? 100 * (v / vs[0] - 1) : 0));
    if (asset) {
      const values = quotes(asset).slice(-n);
      return {
        values,
        relative: relative(values),
        index: relative(quotes(find(state.benchmark)).slice(-n)),
        dates: dates.slice(-n),
      };
    }
    const { timeline } = performanceData();
    const values = timeline.portfolio.slice(-n).map((p) => p.value);
    const performance = timeline.performanceSeries[state.performance].filter(
      (p) => p.date.slice(0, 10) >= dates.at(-n),
    );
    const twr = state.performance === "twr";
    return {
      values,
      relative: twr
        ? relative(performance.map((p) => p.portfolioIndex))
        : performance.map((p) => p.portfolioReturnPercent),
      index: twr
        ? relative(performance.map((p) => p.benchmarkIndex))
        : performance.map((p) => p.benchmarkReturnPercent),
      dates: (state.mode === "return" ? performance : timeline.portfolio.slice(-n)).map(
        (p) => p.date,
      ),
    };
  }
  function drawChart() {
    const el = $(".graph");
    if (!el) return;
    const { asset } = current();
    const { values, relative, index, dates: labelsAt } = getSeries(asset);
    const comparing = state.mode === "return",
      data = comparing ? relative : values;
    if (data.length < 2) {
      el.innerHTML = `<div class="empty">${state.performance === "mwr" && comparing ? t("MWR requires at least 30 days of history", "MWR ต้องมีข้อมูลย้อนหลังอย่างน้อย 30 วัน") : t("Waiting for another price point", "รอข้อมูลราคาเพิ่มอีกวัน")}</div>`;
      return;
    }
    const all = comparing ? [...data, ...index] : data;
    const width = el.clientWidth,
      height = el.clientHeight;
    const min = Math.min(...all),
      max = Math.max(...all),
      spread = max - min || 1;
    const rough = spread / 3.8,
      mag = 10 ** Math.floor(Math.log10(rough));
    const step = mag * [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((v) => v >= rough / mag);
    const low = Math.floor(min / step) * step,
      high = Math.max(low + step, Math.ceil(max / step) * step);
    const left = width < 500 ? 44 : 60,
      right = width - 9,
      top = 10,
      bottom = height - 27;
    const X = (i) => left + (i / (data.length - 1)) * (right - left),
      Y = (v) => bottom - ((v - low) / (high - low)) * (bottom - top);
    const path = (vs) => linePath(vs.map((v, i) => [X(i), Y(v)]));
    const date = (i, long = false) =>
      new Intl.DateTimeFormat(t("en-GB", "th-TH"), {
        day: long || data.length < 100 ? "numeric" : undefined,
        month: "short",
        year: long ? "numeric" : data.length > 365 ? "2-digit" : undefined,
        timeZone: "UTC",
      }).format(new Date(labelsAt[i]));
    const tick = (v) =>
      comparing
        ? num(v, Number.isInteger(v) ? 0 : 1) + "%"
        : !asset && state.hidden
          ? "•••"
          : new Intl.NumberFormat("en-US", {
              notation: "compact",
              maximumFractionDigits: 2,
            }).format(v);
    const labels = Math.min(data.length - 1, width < 500 ? 3 : 6);
    let grid = "";
    for (let i = 0; i <= Math.round((high - low) / step); i++) {
      const val = low + i * step,
        y = Y(val);
      grid += `<text x="0" y="${y + 4}">${tick(val)}</text><path d="M${left} ${y}H${right}" stroke="var(--line)" stroke-dasharray="4 4"/>`;
    }
    for (let n = 0; n <= labels; n++) {
      const i = Math.round(((data.length - 1) * n) / labels);
      grid += `<text x="${X(i)}" y="${height - 3}" text-anchor="${n === 0 ? "start" : n === labels ? "end" : "middle"}">${date(i)}</text>`;
    }
    const lastY = Y(data.at(-1));
    el.innerHTML = `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true">
 <defs><linearGradient id="orange" x1="0" y1="0" x2="0" y2="1">
 <stop stop-color="#ff7938" stop-opacity=".29"/><stop offset="1" stop-color="#ff944c" stop-opacity=".015"/></linearGradient></defs>
 ${grid}<path d="${path(data)} L${right} ${bottom} H${left} Z" fill="url(#orange)"/>
 ${comparing ? `<path d="${path(index)}" stroke="#8c96ac" stroke-dasharray="5 4" stroke-width="1.9" fill="none"/>` : ""}
 <path d="${path(data)}" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
 <circle cx="${right}" cy="${lastY}" r="9" fill="var(--accent)" opacity=".17"/>
 <circle cx="${right}" cy="${lastY}" r="5" stroke="var(--paper)" stroke-width="2" fill="var(--accent)"/>
 <g id="cursor" visibility="hidden"><path stroke="var(--muted)" stroke-dasharray="4 3" d="M0 ${top}V${bottom}"/><circle r="5" fill="var(--accent)" stroke="var(--paper)" stroke-width="2"/></g></svg><div class="tip" role="status"></div>`;
    let cursor = data.length - 1;
    const show = (i) => {
      cursor = Math.min(data.length - 1, Math.max(0, i));
      const x = X(cursor),
        y = Y(data[cursor]);
      const group = $("#cursor"),
        tip = $(".tip");
      group.setAttribute("transform", `translate(${x} 0)`);
      group.setAttribute("visibility", "visible");
      group.querySelector("circle").setAttribute("cy", y);
      tip.innerHTML = `<small>${date(cursor, true)}</small>${comparing ? percent(data[cursor]) + `<small>${benchmarkLabel()} · ${percent(index[cursor])}</small>` : asset ? price(asset, data[cursor]) : money(data[cursor])}`;
      tip.style.display = "block";
      tip.style.top = Math.max(0, y - tip.offsetHeight - 10) + "px";
      tip.style.left =
        Math.max(0, x + tip.offsetWidth + 14 > width ? x - tip.offsetWidth - 12 : x + 12) + "px";
    };
    el.onpointermove = (e) =>
      show(
        Math.round(
          ((e.clientX - el.getBoundingClientRect().left - left) / (right - left)) *
            (data.length - 1),
        ),
      );
    el.onkeydown = (e) => {
      if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        show(cursor + (e.key === "ArrowRight" ? 1 : -1));
      }
    };
    el.onpointerleave = el.onblur = () => {
      $(".tip").style.display = "none";
      $("#cursor").setAttribute("visibility", "hidden");
    };
  }
  function allocation(rows) {
    const byMarket = state.group === "market",
      total = sum(rows, "value");
    const parts = byMarket
      ? ["US", "TH", "DR"]
          .map((m) => ({
            key: m,
            name: marketLabel(m),
            value: sum(
              rows.filter((a) => a.market === m),
              "value",
            ),
          }))
          .filter((r) => r.value)
      : rows.slice(0, 5).map((a) => ({ name: a.symbol, key: a.symbol, value: a.value }));
    if (!byMarket && rows.length > 5)
      parts.push({ name: t("Others", "อื่น ๆ"), key: "other", value: sum(rows.slice(5), "value") });
    let offset = 0;
    const action = (part) => `data-action="segment" data-value="${part.key}"`;
    const arcs = parts
      .map((p, i) => {
        const share = (p.value / total) * 100,
          gap = parts.length > 1 ? Math.min(1, share * 0.1) : 0;
        const arc = `<circle ${action(p)} cx="100" cy="100" r="84" pathLength="100" stroke="${palette[i]}" stroke-dasharray="${share - gap} ${100 - share + gap}" stroke-dashoffset="${-offset - gap / 2}"><title>${p.name} · ${money(p.value)}</title></circle>`;
        offset += share;
        return arc;
      })
      .join("");
    return `<article class="panel pad allocation"><div class="spread"><h2>${t("Allocation", "สัดส่วนพอร์ต")}</h2>${select(
      "group",
      t("Group by", "จัดกลุ่ม"),
      [
        ["symbol", t("Asset", "สินทรัพย์")],
        ["market", t("Market", "ตลาด")],
      ],
      state.group,
    )}</div>
 <div class="ring"><svg viewBox="0 0 200 200" fill="none" stroke-width="19" style="transform:rotate(-90deg)">${arcs || '<circle cx="100" cy="100" r="84" stroke="var(--line)"/>'}</svg>
 <div><strong>${rows.length}</strong><small>${t("Assets", "สินทรัพย์")}</small></div></div>
 <div class="parts">${parts.map((p, i) => `<button class="part" ${action(p)}><i class="dot" style="--tone:${palette[i]}"></i>${p.name}<b>${num((100 * p.value) / total, 1)}%</b></button>`).join("")}</div></article>`;
  }

  const empty = () => `<div class="empty">${t("No matching data", "ไม่พบข้อมูลที่ตรงกัน")}</div>`;
  function tools(ledger) {
    return `<div class="tools"><label class="search">${icon("search", 16)}<input type="search" id="search" value="${escape(state.query)}" placeholder="${t("Search symbol", "ค้นหาหลักทรัพย์")}" aria-label="${t("Search", "ค้นหา")}"></label>
 ${select(
   "filter",
   t("Filter", "ตัวกรอง"),
   ledger
     ? [
         ["all", t("All trades", "ทั้งหมด")],
         ["buy", t("Buys", "ซื้อ")],
         ["sell", t("Sells", "ขาย")],
       ]
     : [
         ...["all", "US", "TH", "DR"].map((k) => [k, marketLabel(k)]),
         ["gain", t("Gainers", "กำไร")],
         ["loss", t("Losers", "ขาดทุน")],
         ["missing", t("No data", "ไม่มีข้อมูล")],
       ],
   state.filter,
   "filter",
 )}</div>`;
  }
  const matches = (a) =>
    (a.symbol + " " + a.name).toLowerCase().includes(state.query.toLowerCase().trim());
  function holdingPeriod(a) {
    const { basis, horizon } = state;
    const common = {
      lastPrice: a.price,
      latestDate: today,
      fxRateToValuationCurrency: fx(a),
      timeframe: horizon,
    };
    const currency = core.instrument(a).currency;
    if (basis === "cost" && horizon === "MAX")
      return { gain: a.gain, pct: a.basis ? (a.gain / a.basis) * 100 : null };
    if (basis === "price" && horizon === "1D") return { gain: a.change, pct: a.day };
    const result =
      basis === "cost"
        ? core.calculateCostBasisPerformance({
            ...common,
            transactions: tradeRows(state.book)
              .filter((r) => r.symbol === a.symbol)
              .map((r) => core.asTransaction(r, a)),
          })
        : core.calculatePeriodPerformance({
            ...common,
            quantity: a.qty,
            priceCurrency: currency,
            historicalRows: quotes(a).map((close, i) => ({
              instrumentId: a.i + 1,
              priceDate: dates[i],
              close,
              currency,
            })),
          });
    return {
      gain: result.amountInValuationCurrency,
      pct: result.percent == null ? null : result.percent * 100,
    };
  }
  function holdingsTable(rows, preview = false) {
    const shown = rows
      .map((a) => ({
        ...a,
        ...(preview ? { pct: a.basis ? (a.gain / a.basis) * 100 : null } : holdingPeriod(a)),
      }))
      .filter(
        (a) =>
          matches(a) &&
          (state.filter === "all" ||
            a.market === state.filter ||
            (state.filter === "gain" && a.gain > 0) ||
            (state.filter === "loss" && a.gain < 0) ||
            (state.filter === "missing" && a.gain == null)),
      );
    const { sort, direction } = state;
    const sorted = shown.sort(
      (a, b) =>
        direction * (sort === "symbol" ? a.symbol.localeCompare(b.symbol) : a[sort] - b[sort]),
    );
    const list = preview ? sorted.slice(0, 5) : sorted;
    const col = (label, key, cls = "") =>
      `<th class="${cls}" ${sort === key ? `aria-sort="${direction === 1 ? "ascending" : "descending"}"` : ""}><button data-action="sort" data-value="${key}">${label}${icon(sort === key ? (direction === 1 ? "asc" : "desc") : "sort", 13)}</button></th>`;
    return `<section class="panel table-panel"><div class="table-head spread"><div class="flex"><h2>${preview ? t("Top holdings", "สินทรัพย์ที่ถืออยู่") : t("Positions", "รายการสินทรัพย์")}</h2><span class="count">${rows.length}</span></div>
 ${preview ? `<a href="#holdings">${t("View all", "ดูทั้งหมด")}${icon("arrow", 16)}</a>` : tools(false)}</div>
 ${
   preview
     ? ""
     : `<div class="toolbar">${tabs("basis", [
         ["cost", t("Cost basis", "เทียบต้นทุน")],
         ["price", t("Price change", "เทียบราคา")],
       ])}${tabs(
         "horizon",
         ["1D", "1W", "1M", "YTD", "1Y", "3Y", "5Y", "MAX"].map((k) => [k, k]),
         "ranges",
       )}</div>`
 }
 ${
   list.length
     ? `<table><thead><tr>${col(t("Asset", "สินทรัพย์"), "symbol")}${col(t("Price", "ราคาล่าสุด"), "price", "mobile-hide")}${col(t("Day", "วันนี้"), "day", "mobile-hide")}<th class="optional">${t("Trend · 1M", "แนวโน้ม 1 เดือน")}</th>${col(t("Quantity", "จำนวน"), "qty", "mobile-hide")}${col(t("Market value", "มูลค่า"), "value")}${col(t("Total gain", "กำไรขาดทุน"), "gain")}</tr></thead>
 <tbody>${list.map((a) => `<tr data-link="asset/${a.symbol}"><td>${identity(a)}</td><td class="mobile-hide">${price(a)}</td><td class="mobile-hide ${tone(a.day)}">${percent(a.day)}</td><td class="optional">${spark(a)}</td><td class="mobile-hide">${quantity(a.qty)}</td><td><b>${money(a.value)}</b></td><td class="${tone(a.gain)}">${a.gain == null ? "—" : money(a.gain, true)}<small class="${tone(a.gain)}">${a.pct == null ? "" : percent(a.pct)}</small></td></tr>`).join("")}</tbody></table>`
     : empty()
 }</section>`;
  }
  function filteredTrades(asset) {
    const scoped = tradeRows(state.book).filter((r) =>
      asset
        ? r.symbol === asset.symbol
        : (state.broker === "all" || state.broker === r.broker) &&
          (!state.from || r.date >= state.from) &&
          (!state.to || r.date <= state.to) &&
          (state.filter === "all" || state.filter === r.side),
    );
    const lookup = new Map(assets.map((a) => [a.symbol, a]));
    return core
      .getVisibleTransactions({
        searchQuery: asset ? "" : state.query,
        sort: state.txSort,
        transactions: scoped.map((r) => ({
          ...core.asTransaction(r, lookup.get(r.symbol)),
          portfolioName: books[r.book],
          row: r,
        })),
      })
      .map((item) => item.row);
  }
  function summaries() {
    const all = positions(),
      fees = sum(all, "fees"),
      realized = sum(all, "realized");
    const invested = tradeRows(state.book).reduce(
      (v, r) => v + fx(find(r.symbol)) * ((r.side === "sell" ? -1 : 1) * r.qty * r.price + r.fee),
      0,
    );
    return `<dl class="panel metrics totals">${metric(t("Net invested", "เงินลงทุนสุทธิ"), money(invested))}${metric(t("Realized P&L", "กำไรขาดทุนที่รับรู้"), money(realized, true), tone(realized))}${metric(t("Total fees", "ค่าธรรมเนียมรวม"), money(fees))}</dl>`;
  }
  function marketPanel() {
    const { monthly } = performanceData();
    const ret = (n) => (n == null ? "—" : `<span class="${tone(n)}">${percent(n)}</span>`);
    return `<section class="panel pad below"><div class="spread"><h2>${t("Market benchmarks", "เทียบตลาด")}</h2>${select(
      "benchmark",
      t("Monthly benchmark", "เทียบรายเดือน"),
      assets.map((a) => [a.symbol, a.symbol]),
      state.benchmark,
    )}</div>
    <div class="watch">${["SPYM", "QQQ", "TDEX", "NVDA", "GOOGL"]
      .map((s) => {
        const a = find(s);
        return `<button data-action="watch" data-value="${s}" aria-pressed="${state.benchmark === s}"><b>${s}</b><span>${price(a)}</span>${ret(a.day)}</button>`;
      })
      .join("")}</div>
    <details><summary>${t("Monthly returns", "ผลตอบแทนรายเดือน")} · ${state.benchmark}</summary>
    <table class="monthly"><thead><tr><th>${t("Month", "เดือน")}</th><th>${t("Portfolio", "พอร์ต")}</th><th>${state.benchmark}</th><th>${t("Excess", "ส่วนต่าง")}</th></tr></thead>
    <tbody>${monthly
      .slice()
      .reverse()
      .map(
        ({ month, portfolio, index }) =>
          `<tr><td>${month}</td><td>${ret(portfolio)}</td><td>${ret(index)}</td><td>${ret(portfolio == null || index == null ? null : portfolio - index)}</td></tr>`,
      )
      .join("")}</tbody></table></details></section>`;
  }
  function lots(asset) {
    const rows = core.buildOpenHoldingLots({
      fxRateToValuationCurrency: fx(asset),
      lastPrice: asset.price,
      transactions: tradeRows(state.book)
        .filter((r) => r.symbol === asset.symbol)
        .map((r) => ({ ...core.asTransaction(r, asset), portfolioName: books[r.book] })),
    });
    if (!rows.length) return "";
    return `<section class="panel pad below"><details><summary>${t("Open lots", "ล็อตที่ถืออยู่")} · ${rows.length}</summary><div class="table-scroll"><table><thead><tr>
    <th>${t("Date", "วันที่")}</th><th>${t("Book", "พอร์ต")}</th><th>${t("Units left", "จำนวนคงเหลือ")}</th><th>${t("Cost", "ต้นทุน")}</th><th>${t("P&L", "กำไรขาดทุน")}</th></tr></thead>
    <tbody>${rows.map((row) => `<tr><td>${row.tradeDate}</td><td>${bookLabel(row.portfolioId)}</td><td>${quantity(row.remainingQuantity)}</td><td>${money(row.costBasisInValuationCurrency)}</td><td class="${tone(row.totalGain)}">${money(row.totalGainInValuationCurrency, true)}</td></tr>`).join("")}</tbody></table></div></details></section>`;
  }
  function ledger(asset) {
    const rows = filteredTrades(asset);
    const keys = [
      ["instrument", t("Asset", "สินทรัพย์")],
      ["tradeDate", t("Date", "วันที่")],
      ["side", t("Type", "ประเภท")],
      ["portfolio", t("Portfolio", "พอร์ต")],
      ["broker", t("Broker", "โบรกเกอร์")],
      ["quantity", t("Quantity", "จำนวน")],
      ["price", t("Price", "ราคา")],
      ["fee", t("Fees", "ค่าธรรมเนียม")],
      ["netAmount", t("Net", "สุทธิ")],
    ];
    const headers = keys
      .map(
        ([key, label]) =>
          `<th><button data-action="txSort" data-value="${key}">${label}${icon(key === state.txSort.key ? state.txSort.direction : "sort", 12)}</button></th>`,
      )
      .join("");
    const filters = asset
      ? ""
      : `<div class="toolbar">${select(
          "broker",
          t("Broker", "โบรกเกอร์"),
          [
            ["all", t("All brokers", "ทุกโบรกเกอร์")],
            ["Dime", "Dime"],
            ["Webull", "Webull"],
          ],
          state.broker,
        )}
    <label>${t("From", "ตั้งแต่")} <input type="date" data-select="from" value="${state.from}" max="${state.to || today}"></label>
    <label>${t("To", "ถึง")} <input type="date" data-select="to" value="${state.to}" min="${state.from}" max="${today}"></label>
    <button data-action="clearFilters">${t("Clear", "ล้างตัวกรอง")}</button></div>`;
    return `<section class="panel table-panel"><div class="table-head spread"><div class="flex"><h2>${t("Trade history", "ประวัติซื้อขาย")}</h2><span class="count">${rows.length}</span></div>${asset ? "" : tools(true)}</div>${filters}<div class="table-scroll">
 ${
   rows.length
     ? `<table class="ledger"><thead><tr>${headers}${state.admin ? `<th>${t("Manage", "จัดการ")}</th>` : ""}</tr></thead>
 <tbody>${rows
   .map((r) => {
     const a = find(r.symbol);
     return `<tr data-link="asset/${a.symbol}"><td>${identity(a)}${r.notes ? `<small class="notes">${escape(r.notes)}</small>` : ""}</td><td class="date">${r.date}</td><td><span class="badge ${r.side === "sell" ? "negative" : ""}">${r.side === "buy" ? t("Buy", "ซื้อ") : t("Sell", "ขาย")}</span></td><td >${bookLabel(r.book)}</td><td >${r.broker}</td><td >${quantity(r.qty)}</td><td >${price(a, r.price)}</td><td>${state.hidden ? "•••" : price(a, r.fee)}</td><td>${money((r.qty * r.price + (r.side === "buy" ? r.fee : -r.fee)) * fx(a))}</td>
 ${state.admin ? `<td><button data-action="trade" data-value="${r.id}" aria-label="${t("Edit", "แก้ไข")} ${a.symbol}">${icon("edit", 16)}</button></td>` : ""}</tr>`;
   })
   .join("")}</tbody></table>`
     : empty()
 }</div></section>`;
  }
  function summary(rows, asset) {
    const info = core.underlying(asset);
    const underlying = info ? find(info.underlyingSymbol) : null;
    const stats = positions().find((a) => a.symbol === asset.symbol);
    const implied = underlying ? (underlying.price * fx(underlying)) / info.drRatio : null;
    const premium = implied ? (asset.price / implied - 1) * 100 : null;
    const holding = rows[0],
      cost = sum(rows, "basis"),
      value = sum(rows, "value");
    return `<section class="panel pad summary"><div class="flex">${logo(asset.symbol)}<h2>${t("Your position", "สถานะการถือครอง")}</h2></div><dl>
 ${[
   [t("Market", "ตลาด"), marketLabel(asset.market)],
   [t("Shares", "จำนวนหุ้น"), quantity(holding?.qty || 0)],
   [
     t("Average price", "ราคาเฉลี่ย"),
     holding && !state.hidden ? price(asset, cost / holding.qty / fx(asset)) : "—",
   ],
 ]
   .map(([l, v]) => metric(l, v))
   .join("")}
 ${metric(t("Market value", "มูลค่าตลาด"), money(value))}${metric(t("Return", "ผลตอบแทน"), cost ? percent((value / cost - 1) * 100) : "—", tone(value - cost))}
 ${metric(t("Realized P&L", "กำไรขาดทุนที่รับรู้"), money(stats?.realized || 0, true))}
 ${metric(t("Fees", "ค่าธรรมเนียม"), money(stats?.fees || 0))}
 ${info ? metric(t("Underlying", "หุ้นอ้างอิง"), info.underlyingSymbol) + metric(t("DR per share", "จำนวน DR ต่อหุ้น"), num(info.drRatio, 0)) : ""}
 ${underlying ? metric(t("Underlying price", "ราคาหุ้นอ้างอิง"), price(underlying)) + metric("USD / THB", num(fx(underlying))) + metric(t("Implied price", "มูลค่าตามหุ้นอ้างอิง"), price(asset, implied)) + metric(t("Premium / discount", "ส่วนเกิน / ส่วนลด"), percent(premium)) : ""}</dl>
 </section>`;
  }
  function portfolios() {
    return `<div class="books">${books
      .slice(1)
      .map((_, i) => {
        const id = i + 1,
          rows = holdings(id),
          value = sum(rows, "value");
        return `<section class="panel pad"><div class="spread"><h2>${bookLabel(id)}</h2>${state.admin ? `<button class="icon" data-action="bookForm" data-value="${id}" aria-label="${t("Rename", "เปลี่ยนชื่อ")}">${icon("edit")}</button>` : ""}</div><div><small>${rows.length} ${t("assets", "สินทรัพย์")}</small><div class="book-total">${money(value)}</div></div>
 <div class="stack">${rows.map((a, n) => `<i style="--tone:${palette[n % palette.length]};width:${(a.value / value) * 100}%" title="${a.symbol}"></i>`).join("")}</div>
 <div class="spread">
 ${state.defaultBook === id ? `<b class="positive">${t("Default", "พอร์ตหลัก")}</b>` : state.admin ? `<button data-action="defaultBook" data-value="${id}">${t("Set default", "ตั้งเป็นพอร์ตหลัก")}</button>` : ""}
 ${state.admin && books.length > 2 ? `<button class="negative" data-action="removeBook" data-value="${id}">${t("Delete portfolio", "ลบพอร์ต")}</button>` : ""}</div>
 <button class="outline" data-action="openBook" data-value="${id}">${t("Open portfolio", "ดูพอร์ต")} ${icon("arrow", 16)}</button></section>`;
      })
      .join("")}</div>`;
  }
  function current() {
    const [page, symbol] = location.hash.slice(1).split("/"),
      asset = page === "asset" ? find(symbol) : null;
    return { route: asset ? "asset" : Object.hasOwn(navItems(), page) ? page : "overview", asset };
  }
  function render() {
    cachedHistory = null;
    document.documentElement.lang = t("en", "th");
    document.documentElement.classList.toggle("dark", state.dark);
    const { route, asset } = current();
    const rows = holdings(),
      selected = asset ? rows.filter((a) => a.symbol === asset.symbol) : rows;
    shell(route);
    const back = asset
      ? `<a class="back" href="#holdings">${icon("back", 16)}${t("All holdings", "สินทรัพย์ทั้งหมด")}</a>`
      : "";
    let content;
    if (route === "portfolios") content = portfolios();
    else if (route === "transactions") content = summaries() + ledger();
    else if (route === "holdings") content = summaries() + holdingsTable(rows);
    else if (asset)
      content = `<div class="grid">${chartPanel(selected, asset)}${summary(selected, asset)}</div>${lots(asset)}${ledger(asset)}`;
    else
      content = `<div class="grid">${rows.length ? chartPanel(rows) : `<div class="panel empty">${t("Add a trade to start tracking this portfolio", "เพิ่มธุรกรรมแรกเพื่อเริ่มติดตามพอร์ตนี้")}</div>`}${allocation(rows)}</div>${summaries()}${holdingsTable(rows, true)}${tradeRows(state.book).length ? marketPanel() : ""}`;
    main.innerHTML =
      back +
      title(route, asset) +
      content +
      `<footer>PortfolioTrack · ${t("Prototype with sample data", "ต้นแบบใช้ข้อมูลจำลอง")}<button data-action="reset">${icon("reset", 14)}${t("Reset", "เริ่มใหม่")}</button></footer>`;
    drawChart();
  }
  let toastTimer;
  function notice(text) {
    clearTimeout(toastTimer);
    $("#notice").textContent = text;
    toastTimer = setTimeout(() => ($("#notice").textContent = ""), 3000);
  }
  function modal(title, content) {
    dialog.innerHTML = `<div class="spread"><h2 id="modal-title">${title}</h2><button data-action="close" class="icon" aria-label="${t("Close", "ปิด")}">${icon("close", 21)}</button></div>${content}`;
    dialog.showModal();
  }
  function bookForm(id) {
    modal(
      id ? t("Rename portfolio", "เปลี่ยนชื่อพอร์ต") : t("New portfolio", "สร้างพอร์ต"),
      `<form><label>${t("Portfolio name", "ชื่อพอร์ต")}<input name="title" value="${id ? bookLabel(id) : ""}" maxlength="80" required pattern=".*\\S.*" autofocus></label><button class="primary">${t("Save", "บันทึก")}</button></form>`,
    );
    dialog.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const title = new FormData(e.target).get("title").trim();
      if (books.some((b, i) => i !== id && b.toLowerCase() === title.toLowerCase())) {
        const field = e.target.elements.namedItem("title");
        field.setCustomValidity(t("Name already in use", "ชื่อพอร์ตซ้ำ"));
        field.reportValidity();
        field.oninput = () => field.setCustomValidity("");
        return;
      }
      books[id || books.length] = title;
      dialog.close();
      render();
      notice(t("Portfolio saved in this tab", "บันทึกพอร์ตในแท็บนี้แล้ว"));
    };
  }
  function removeBook(id) {
    if (!state.admin || books.length <= 2) return;
    modal(
      t("Delete portfolio", "ลบพอร์ต"),
      `<form><label>${t("Type the name to delete this portfolio and its trades", "พิมพ์ชื่อเพื่อยืนยันการลบพอร์ตและธุรกรรมทั้งหมด")} · ${bookLabel(id)}<input name="confirm" required autocomplete="off"></label><button class="primary">${t("Confirm deletion", "ยืนยันการลบ")}</button></form>`,
    );
    const form = dialog.querySelector("form");
    form.oninput = () =>
      form.elements.confirm.setCustomValidity(
        form.elements.confirm.value.trim() === books[id]
          ? ""
          : t("Name does not match", "ชื่อไม่ตรงกัน"),
      );
    form.onsubmit = (e) => {
      e.preventDefault();
      if (form.elements.confirm.value.trim() !== books[id]) return;
      books.splice(id, 1);
      for (let i = trades.length - 1; i >= 0; i--) {
        if (trades[i].book === id) trades.splice(i, 1);
        else if (trades[i].book > id) trades[i].book--;
      }
      const adjust = (b) => (b === id ? 1 : b > id ? b - 1 : b);
      state.defaultBook = adjust(state.defaultBook);
      state.book = state.book === id ? state.defaultBook : adjust(state.book);
      dialog.close();
      render();
    };
  }
  function clearFilters() {
    state.filter = state.broker = "all";
    state.from = state.to = state.query = "";
  }
  function validationMessage(error) {
    if (error.name === "InsufficientQuantityError")
      return t(
        "Not enough shares in this portfolio on the trade date",
        "จำนวนหุ้นในพอร์ตไม่พอขายตามลำดับวันที่",
      );
    return error.issues?.[0]?.message || error.message;
  }
  function removeTrade(id) {
    const row = trades.find((r) => r.id === id);
    modal(
      t("Delete transaction", "ลบธุรกรรม"),
      `<form><p>${bookLabel(row.book)} · ${row.date} · ${row.symbol} × ${quantity(row.qty)}</p><p role="alert" class="negative"></p><button class="primary">${t("Confirm deletion", "ยืนยันการลบ")}</button></form>`,
    );
    dialog.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      try {
        core.positions(
          trades.filter((r) => r.id !== id),
          assets,
        );
      } catch (error) {
        dialog.querySelector("[role=alert]").textContent = validationMessage(error);
        return;
      }
      trades.splice(trades.indexOf(row), 1);
      dialog.close();
      render();
      notice(t("Transaction deleted", "ลบธุรกรรมแล้ว"));
    };
  }
  function trade(id) {
    const existing = trades.find((r) => r.id === id);
    const asset = existing ? find(existing.symbol) : current().asset || holdings()[0] || assets[0];
    modal(
      existing ? t("Edit transaction", "แก้ไขธุรกรรม") : t("Add transaction", "เพิ่มธุรกรรม"),
      `<form class="trade-form"><div class="pair"><label>${t("Portfolio", "พอร์ต")}<select name="book">${options(bookOptions(), existing?.book || state.book || state.defaultBook)}</select></label>
      <label>${t("Trade date", "วันที่ซื้อขาย")}<input type="date" required name="date" max="${today}" value="${existing?.date || today}"></label></div>
      <div class="pair"><label>${t("Side", "ประเภท")}<select name="side">${options(
        [
          ["buy", t("Buy", "ซื้อ")],
          ["sell", t("Sell", "ขาย")],
        ],
        existing?.side || "buy",
      )}</select></label>
      <label>${t("Broker", "โบรกเกอร์")}<select name="broker">${options(
        [
          ["Dime", "Dime"],
          ["Webull", "Webull"],
        ],
        existing?.broker || "Dime",
      )}</select></label></div>
      <label>${t("Search or add a symbol", "ค้นหาหรือเพิ่มหลักทรัพย์")}<input name="symbol" required maxlength="24" list="symbols" value="${asset.symbol}" autocomplete="off" spellcheck="false"></label>
      <datalist id="symbols">${assets.map((a) => `<option value="${a.symbol}">${escape(a.name)}</option>`).join("")}</datalist>
      <fieldset hidden id="new-asset"><legend>${t("New instrument", "เพิ่มหลักทรัพย์ใหม่")}</legend>
      <label>${t("Display name", "ชื่อหลักทรัพย์")}<input name="displayName" maxlength="120"></label>
      <div class="pair"><label>${t("Market", "ตลาด")}<select name="market"><option value="US">US · USD</option><option value="TH">TH · THB</option></select></label>
      <label>${t("Instrument type", "ชนิดสินทรัพย์")}<select name="instrumentType"><option>EQUITY</option><option>ETF</option><option>FUND</option><option>DR</option></select></label></div>
      <label>${t("Provider symbol (optional)", "รหัสผู้ให้บริการ (ถ้ามี)")}<input name="providerSymbol" maxlength="50"></label></fieldset>
      <div class="pair"><label>${t("Quantity", "จำนวน")}<input type="number" name="qty" required min="0.000001" step="0.000001" value="${existing?.qty ?? 1}"></label><label>${t("Price", "ราคา")}<input name="price" type="number" min="0.0001" step="0.0001" required value="${existing?.price ?? asset.price}"></label></div>
      <div class="pair"><label>${t("Fees", "ค่าธรรมเนียม")}<input type="number" name="fee" required min="0" step="0.01" value="${existing?.fee ?? 0}"></label><label>${t("Notes", "หมายเหตุ")}<input name="notes" maxlength="500" value="${escape(existing?.notes ?? "")}"></label></div>
      <div class="spread"><span id="currency"></span><b id="total"></b></div>
      <small>${t("Demo only. Reload to clear changes.", "จำลองในแท็บนี้เท่านั้น รีโหลดเพื่อล้างรายการ")}</small>
      <div class="spread">${existing ? `<button type="button" class="negative" data-action="removeTrade" data-value="${id}">${t("Delete transaction", "ลบธุรกรรม")}</button>` : ""}<button class="primary">${t("Save transaction", "บันทึกรายการ")}</button></div></form>`,
    );
    const form = dialog.querySelector("form"),
      fields = form.elements;
    let candidate;
    fields.symbol.onfocus = () => fields.symbol.select();
    function update(event) {
      candidate = null;
      fields.qty.setCustomValidity("");
      fields.symbol.setCustomValidity("");
      const raw = Object.fromEntries(new FormData(form));
      raw.symbol = raw.symbol.trim().toUpperCase();
      const a = find(raw.symbol);
      $("#new-asset").hidden = !!a || !raw.symbol;
      if (event?.target === fields.symbol && a) fields.price.value = raw.price = a.price;
      const gross =
        Number(raw.qty) * Number(raw.price) + (raw.side === "sell" ? -1 : 1) * Number(raw.fee);
      const market = a?.market || raw.market;
      $("#currency").textContent =
        t("Net", "สุทธิ") +
        " · " +
        (market === "US" ? "USD" : "THB") +
        " " +
        (state.hidden ? "•••" : num(gross));
      $("#total").textContent = money(fx({ market }) * gross);
      try {
        const next =
          a ??
          core.newAsset(
            {
              symbol: raw.symbol,
              displayName: raw.displayName.trim() || raw.symbol,
              market: raw.market,
              instrumentType: raw.instrumentType,
              currency: raw.market === "US" ? "USD" : "THB",
              providerSymbol: raw.providerSymbol,
            },
            Number(raw.price),
            assets.length,
          );
        if (
          !a &&
          assets.some((item) => core.instrument(item).providerSymbol === next.providerSymbol)
        )
          throw new Error(t("Provider symbol already in use", "รหัสผู้ให้บริการซ้ำ"));
        const row = core.parseTrade({ ...raw, id: existing?.id ?? nextId }, next);
        core.positions([...trades.filter((r) => r.id !== id), row], a ? assets : [...assets, next]);
        candidate = { row, added: a ? null : next };
      } catch (error) {
        const field = error.name === "InsufficientQuantityError" || a ? fields.qty : fields.symbol;
        field.setCustomValidity(validationMessage(error));
      }
    }
    form.oninput = update;
    update();
    form.onsubmit = (e) => {
      e.preventDefault();
      update();
      if (!candidate || !form.reportValidity()) return;
      const { row, added } = candidate;
      if (added) assets.push(added);
      if (existing) trades[trades.indexOf(existing)] = row;
      else {
        trades.push(row);
        nextId++;
      }
      if (state.book) state.book = row.book;
      clearFilters();
      dialog.close();
      render();
      notice(t("Demo transaction saved", "บันทึกธุรกรรมจำลองแล้ว"));
    };
  }
  function account() {
    modal(
      state.admin ? t("Demo account", "บัญชีทดลอง") : t("Sign in", "เข้าสู่ระบบ"),
      `<div class="menu"><p class="muted">${t("Explore the admin or read-only view with sample data. No password required.", "ลองมุมมองผู้ดูแลหรือผู้ชมด้วยข้อมูลจำลองได้โดยไม่ต้องใช้รหัสผ่าน")}</p>
 <button data-action="hide">${icon(state.hidden ? "closed" : "eye")}${state.hidden ? t("Show balances", "แสดงยอดเงิน") : t("Hide balances", "ซ่อนยอดเงิน")}</button>
 <button data-action="role">${icon("transactions")}${state.admin ? t("Switch to viewer", "สลับเป็นผู้ชม") : t("Sign in as demo admin", "เข้าด้วยบัญชีทดลอง")}</button></div>`,
    );
  }
  let excelReady;
  function loadExcel() {
    if (!excelReady)
      excelReady = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "./test/generated/excel.js";
        script.onload = () => resolve(window.DemoExcel);
        script.onerror = () => {
          excelReady = null;
          reject(new Error(t("Excel could not load", "โหลดเครื่องมือ Excel ไม่สำเร็จ")));
        };
        document.head.append(script);
      });
    return excelReady;
  }
  function download(file, name) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  function excelDialog() {
    modal(
      "Excel / CSV",
      `<form>
    <label>${t("Portfolio for Excel", "พอร์ตสำหรับ Excel")}<select name="book">${options(bookOptions(), state.book || state.defaultBook)}</select></label>
    <div class="pair"><button type="button" class="outline" id="template">${t("Template", "ดาวน์โหลดแม่แบบ")}</button><button type="button" class="outline" id="xlsx">${t("Export Excel", "ส่งออก Excel")}</button></div>
    <label>${t("Import .xlsx · up to 5 MB", "นำเข้า .xlsx · สูงสุด 5 MB")}<input type="file" required name="file" accept=".xlsx"></label>
    <small>${t("Demo data only. Parsing stays in this tab. Use symbols instead of IDs from other databases.", "ใช้ไฟล์ทดลองเท่านั้น อ่านไฟล์ในแท็บนี้ หากไฟล์มาจากฐานอื่นให้ล้าง Instrument ID แล้วใช้ Symbol")}</small>
    <p role="alert" class="negative"></p>
    <button class="primary">${t("Preview import", "ตรวจสอบก่อนนำเข้า")}</button>
    <button type="button" id="csv">${t("Export filtered CSV", "ส่งออก CSV ตามตัวกรอง")}</button></form>`,
    );
    const form = dialog.querySelector("form"),
      book = () => Number(form.elements.book.value);
    const rows = (id) => tradeRows(id).map((row) => core.asTransaction(row, find(row.symbol)));
    const run = async (task) => {
      const id = book();
      const controls = [...form.elements];
      controls.forEach((el) => (el.disabled = true));
      form.querySelector("[role=alert]").textContent = "";
      try {
        const excel = await loadExcel();
        if (form.isConnected && dialog.open) await task(excel, id);
      } catch (error) {
        form.querySelector("[role=alert]").textContent = validationMessage(error);
      } finally {
        controls.forEach((el) => (el.disabled = false));
      }
    };
    $("#csv").onclick = exportCSV;
    for (const name of ["template", "xlsx"]) {
      $("#" + name).onclick = () =>
        run(async (excel, id) => {
          const data = await excel.buildWorkbookBytes(name === "template" ? [] : rows(id));
          download(
            new Blob([data], {
              type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            }),
            "PortfolioTrack-" + (name === "template" ? "template" : "demo") + ".xlsx",
          );
        });
    }
    form.onsubmit = (e) => {
      e.preventDefault();
      const file = form.elements.file.files[0];
      run(async (excel, id) => {
        if (!file || file.size > 5 * 1024 * 1024)
          throw new Error(t("Choose a file up to 5 MB", "เลือกไฟล์ไม่เกิน 5 MB"));
        const parsed = await excel.parseTransactionExcelWorkbook(await file.arrayBuffer());
        if (!parsed.rows.length) throw new Error(t("No trades found", "ไม่พบธุรกรรมในไฟล์"));
        for (const { values } of parsed.rows) {
          if (!values.instrumentId || !values.symbol) continue;
          const target = assets[Number(values.instrumentId) - 1];
          if (target?.symbol !== String(values.symbol).trim().toUpperCase())
            throw new Error(
              t(
                "Instrument ID and Symbol disagree. Clear foreign IDs before importing.",
                "Instrument ID ไม่ตรงกับ Symbol กรุณาล้างรหัสจากฐานอื่นก่อนนำเข้า",
              ),
            );
        }
        const result = await excel.evaluateRows(parsed.rows, async () => ({
          instruments: assets.map(core.instrument),
          transactions: rows(id),
        }));
        if (!form.isConnected || !dialog.open) return;
        const { counts } = result;
        dialog.close();
        modal(
          t("Preview import", "ตรวจสอบก่อนนำเข้า"),
          `<form><b>${bookLabel(id)}</b>
        <div class="spread"><span class="positive">${t("Ready", "พร้อม")} ${counts.readyRows}</span><span>${t("Duplicates", "ซ้ำ")} ${counts.skippedRows}</span><span class="negative">${t("Errors", "ผิดพลาด")} ${counts.errorRows}</span></div>
        <div class="preview">${result.rows.map((row) => `<div class="${row.status === "error" ? "negative" : ""}"><b>#${row.rowNumber} · ${escape(row.symbol || "—")} · ${escape(row.side || "—")} ${escape(row.quantity ?? "")}</b><small>${escape(row.message)}</small></div>`).join("")}</div>
        <p role="alert" class="negative"></p>
        <button class="primary" ${counts.errorRows || !counts.readyRows ? "disabled" : ""}>${t("Confirm import", "ยืนยันนำเข้า")}</button>
        <button type="button" data-action="export">${t("Choose another file", "เลือกไฟล์ใหม่")}</button></form>`,
        );
        dialog.querySelector("form").onsubmit = (event) => {
          event.preventDefault();
          if (counts.errorRows || !counts.readyRows || !state.admin) return;
          try {
            const all = [...assets],
              created = new Map();
            const pending = result.readyRows.map((row, i) => {
              if (row.createInstrumentInput && !created.has(row.createInstrumentKey)) {
                const asset = core.newAsset(row.createInstrumentInput, row.input.price, all.length);
                if (all.some((a) => a.symbol === asset.symbol))
                  throw new Error(t("Duplicate symbol", "รหัสหลักทรัพย์ซ้ำ") + " " + asset.symbol);
                all.push(asset);
                created.set(row.createInstrumentKey, asset.i + 1);
              }
              const input = excel.buildFinalImportInput(row, created);
              return core.toTrade(input, all[input.instrumentId - 1], id, nextId + i);
            });
            core.positions([...trades, ...pending], all);
            assets.push(...all.slice(assets.length));
            trades.push(...pending);
            nextId += pending.length;
            state.book = id;
            clearFilters();
            dialog.close();
            render();
            notice(t("Imported trades", "นำเข้าธุรกรรมแล้ว") + " · " + pending.length);
          } catch (error) {
            dialog.querySelector("[role=alert]").textContent = validationMessage(error);
          }
        };
      });
    };
  }
  function exportCSV() {
    const csv = [
      "Date,Symbol,Side,Quantity,Price,Currency,Broker",
      ...filteredTrades().map((r) =>
        [
          r.date,
          r.symbol,
          r.side,
          r.qty,
          r.price,
          find(r.symbol).market === "US" ? "USD" : "THB",
          r.broker,
        ].join(","),
      ),
    ].join("\r\n");
    download(new Blob([csv], { type: "text/csv" }), "PortfolioTrack-demo.csv");
  }
  let segmentFilter;
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) {
      const row = event.target.closest("[data-link]");
      if (row && !event.target.closest("a")) location.hash = row.dataset.link;
      return;
    }
    const { action, value } = button.dataset;
    if (dialog.open) dialog.close();
    switch (action) {
      case "watch":
        state.benchmark = value;
        state.mode = "return";
        render();
        $(".graph")?.scrollIntoView({ block: "center" });
        return;
      case "refresh":
        return refresh();
      case "clearFilters":
        clearFilters();
        break;
      case "removeBook":
        return removeBook(Number(value));
      case "defaultBook":
        state.defaultBook = Number(value);
        break;
      case "removeTrade":
        return removeTrade(Number(value));
      case "theme":
        state.dark = !state.dark;
        break;
      case "lang":
        state.th = !state.th;
        break;
      case "hide":
        state.hidden = !state.hidden;
        break;
      case "role":
        state.admin = !state.admin;
        break;
      case "txSort":
        state.txSort = core.getNextTransactionSort(state.txSort, value);
        break;
      case "basis":
      case "horizon":
      case "range":
      case "mode":
        state[action] = value;
        break;
      case "sort":
        state.direction = state.sort === value ? -state.direction : value === "symbol" ? 1 : -1;
        state.sort = value;
        break;
      case "segment":
        if (find(value)) location.hash = "asset/" + value;
        else {
          segmentFilter = value === "other" ? "all" : value;
          location.hash = "holdings";
        }
        return;
      case "openBook":
        state.book = Number(value);
        location.hash = "overview";
        return;
      case "reset":
        location.reload();
        return;
      case "close":
        return;
      case "account":
        return account();
      case "bookForm":
        return bookForm(Number(value));
      case "trade":
        return trade(Number(value));
      case "export":
        return excelDialog();
      default:
        return;
    }
    render();
  });
  document.addEventListener("change", (e) => {
    const key = e.target.dataset.select;
    if (!key) return;
    state[key] = key === "book" ? Number(e.target.value) : e.target.value;
    render();
  });
  main.addEventListener("input", (e) => {
    if (e.target.id !== "search") return;
    state.query = e.target.value;
    const pos = e.target.selectionStart;
    render();
    $("#search").focus();
    $("#search").setSelectionRange(pos, pos);
  });
  window.addEventListener("hashchange", () => {
    if (dialog.open) dialog.close();
    clearFilters();
    state.filter = segmentFilter || "all";
    segmentFilter = null;
    state.query = "";
    state.sort = "value";
    state.direction = -1;
    render();
    window.scrollTo(0, 0);
  });
  window.addEventListener("resize", drawChart);
  render();
})();
