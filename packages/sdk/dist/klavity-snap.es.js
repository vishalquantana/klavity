var Yf = Object.defineProperty;
var Vf = (e, t, r) => t in e ? Yf(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r;
var Fi = (e, t, r) => Vf(e, typeof t != "symbol" ? t + "" : t, r);
function Kf(e, t) {
  return e[13] = 1, e[14] = t >> 8, e[15] = t & 255, e[16] = t >> 8, e[17] = t & 255, e;
}
const Jd = 112, Zd = 72, Qd = 89, ep = 115;
let ds;
function Xf() {
  const e = new Int32Array(256);
  for (let t = 0; t < 256; t++) {
    let r = t;
    for (let n = 0; n < 8; n++)
      r = r & 1 ? 3988292384 ^ r >>> 1 : r >>> 1;
    e[t] = r;
  }
  return e;
}
function Gf(e) {
  let t = -1;
  ds || (ds = Xf());
  for (let r = 0; r < e.length; r++)
    t = ds[(t ^ e[r]) & 255] ^ t >>> 8;
  return t ^ -1;
}
function Jf(e) {
  const t = e.length - 1;
  for (let r = t; r >= 4; r--)
    if (e[r - 4] === 9 && e[r - 3] === Jd && e[r - 2] === Zd && e[r - 1] === Qd && e[r] === ep)
      return r - 3;
  return 0;
}
function Zf(e, t, r = !1) {
  const n = new Uint8Array(13);
  t *= 39.3701, n[0] = Jd, n[1] = Zd, n[2] = Qd, n[3] = ep, n[4] = t >>> 24, n[5] = t >>> 16, n[6] = t >>> 8, n[7] = t & 255, n[8] = n[4], n[9] = n[5], n[10] = n[6], n[11] = n[7], n[12] = 1;
  const i = Gf(n), o = new Uint8Array(4);
  if (o[0] = i >>> 24, o[1] = i >>> 16, o[2] = i >>> 8, o[3] = i & 255, r) {
    const s = Jf(e);
    return e.set(n, s), e.set(o, s + 13), e;
  } else {
    const s = new Uint8Array(4);
    s[0] = 0, s[1] = 0, s[2] = 0, s[3] = 9;
    const c = new Uint8Array(54);
    return c.set(e, 0), c.set(s, 33), c.set(n, 37), c.set(o, 50), c;
  }
}
const Qf = "AAlwSFlz", em = "AAAJcEhZ", tm = "AAAACXBI";
function rm(e) {
  let t = e.indexOf(Qf);
  return t === -1 && (t = e.indexOf(em)), t === -1 && (t = e.indexOf(tm)), t;
}
const tp = "[modern-screenshot]", Wr = typeof window < "u", nm = Wr && "Worker" in window, im = Wr && "atob" in window, om = Wr && "btoa" in window;
var Gd;
const Ga = Wr ? (Gd = window.navigator) == null ? void 0 : Gd.userAgent : "", rp = Ga.includes("Chrome"), uo = Ga.includes("AppleWebKit") && !rp, Ja = Ga.includes("Firefox"), sm = (e) => e && "__CONTEXT__" in e, am = (e) => e.constructor.name === "CSSFontFaceRule", lm = (e) => e.constructor.name === "CSSImportRule", cm = (e) => e.constructor.name === "CSSLayerBlockRule", kr = (e) => e.nodeType === 1, vi = (e) => typeof e.className == "object", np = (e) => e.tagName === "image", um = (e) => e.tagName === "use", fi = (e) => kr(e) && typeof e.style < "u" && !vi(e), dm = (e) => e.nodeType === 8, pm = (e) => e.nodeType === 3, Vn = (e) => e.tagName === "IMG", So = (e) => e.tagName === "VIDEO", hm = (e) => e.tagName === "CANVAS", fm = (e) => e.tagName === "TEXTAREA", mm = (e) => e.tagName === "INPUT", gm = (e) => e.tagName === "STYLE", ym = (e) => e.tagName === "SCRIPT", bm = (e) => e.tagName === "SELECT", km = (e) => e.tagName === "SLOT", vm = (e) => e.tagName === "IFRAME", wm = (...e) => console.warn(tp, ...e);
function xm(e) {
  var r;
  const t = (r = e == null ? void 0 : e.createElement) == null ? void 0 : r.call(e, "canvas");
  return t && (t.height = t.width = 1), !!t && "toDataURL" in t && !!t.toDataURL("image/webp").includes("image/webp");
}
const Oa = (e) => e.startsWith("data:");
function ip(e, t) {
  if (e.match(/^[a-z]+:\/\//i))
    return e;
  if (Wr && e.match(/^\/\//))
    return window.location.protocol + e;
  if (e.match(/^[a-z]+:/i) || !Wr)
    return e;
  const r = Eo().implementation.createHTMLDocument(), n = r.createElement("base"), i = r.createElement("a");
  return r.head.appendChild(n), r.body.appendChild(i), t && (n.href = t), i.href = e, i.href;
}
function Eo(e) {
  return (e && kr(e) ? e == null ? void 0 : e.ownerDocument : e) ?? window.document;
}
const Co = "http://www.w3.org/2000/svg";
function Sm(e, t, r) {
  const n = Eo(r).createElementNS(Co, "svg");
  return n.setAttributeNS(null, "width", e.toString()), n.setAttributeNS(null, "height", t.toString()), n.setAttributeNS(null, "viewBox", `0 0 ${e} ${t}`), n;
}
function Em(e, t) {
  let r = new XMLSerializer().serializeToString(e);
  return t && (r = r.replace(/[\u0000-\u0008\v\f\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu, "")), `data:image/svg+xml;charset=utf-8,${encodeURIComponent(r)}`;
}
function Cm(e, t) {
  return new Promise((r, n) => {
    const i = new FileReader();
    i.onload = () => r(i.result), i.onerror = () => n(i.error), i.onabort = () => n(new Error(`Failed read blob to ${t}`)), i.readAsDataURL(e);
  });
}
const Mm = (e) => Cm(e, "dataUrl");
function qn(e, t) {
  const r = Eo(t).createElement("img");
  return r.decoding = "sync", r.loading = "eager", r.src = e, r;
}
function mi(e, t) {
  return new Promise((r) => {
    const { timeout: n, ownerDocument: i, onError: o, onWarn: s } = t ?? {}, c = typeof e == "string" ? qn(e, Eo(i)) : e;
    let l = null, u = null;
    function a() {
      r(c), l && clearTimeout(l), u == null || u();
    }
    if (n && (l = setTimeout(a, n)), So(c)) {
      const h = c.currentSrc || c.src;
      if (!h)
        return c.poster ? mi(c.poster, t).then(r) : a();
      if (c.readyState >= 2)
        return a();
      const d = a, p = (g) => {
        s == null || s(
          "Failed video load",
          h,
          g
        ), o == null || o(g), a();
      };
      u = () => {
        c.removeEventListener("loadeddata", d), c.removeEventListener("error", p);
      }, c.addEventListener("loadeddata", d, { once: !0 }), c.addEventListener("error", p, { once: !0 });
    } else {
      const h = np(c) ? c.href.baseVal : c.currentSrc || c.src;
      if (!h)
        return a();
      const d = async () => {
        if (Vn(c) && "decode" in c)
          try {
            await c.decode();
          } catch (g) {
            s == null || s(
              "Failed to decode image, trying to render anyway",
              c.dataset.originalSrc || h,
              g
            );
          }
        a();
      }, p = (g) => {
        s == null || s(
          "Failed image load",
          c.dataset.originalSrc || h,
          g
        ), a();
      };
      if (Vn(c) && c.complete)
        return d();
      u = () => {
        c.removeEventListener("load", d), c.removeEventListener("error", p);
      }, c.addEventListener("load", d, { once: !0 }), c.addEventListener("error", p, { once: !0 });
    }
  });
}
async function Rm(e, t) {
  fi(e) && (Vn(e) || So(e) ? await mi(e, t) : await Promise.all(
    ["img", "video"].flatMap((r) => Array.from(e.querySelectorAll(r)).map((n) => mi(n, t)))
  ));
}
const op = /* @__PURE__ */ (function() {
  let t = 0;
  const r = () => `0000${(Math.random() * 36 ** 4 << 0).toString(36)}`.slice(-4);
  return () => (t += 1, `u${r()}${t}`);
})();
function sp(e) {
  return e == null ? void 0 : e.split(",").map((t) => t.trim().replace(/"|'/g, "").toLowerCase()).filter(Boolean);
}
let Pc = 0;
function Am(e) {
  const t = `${tp}[#${Pc}]`;
  return Pc++, {
    // eslint-disable-next-line no-console
    time: (r) => e && console.time(`${t} ${r}`),
    // eslint-disable-next-line no-console
    timeEnd: (r) => e && console.timeEnd(`${t} ${r}`),
    warn: (...r) => e && wm(...r)
  };
}
function Tm(e) {
  return {
    cache: e ? "no-cache" : "force-cache"
  };
}
async function Mo(e, t) {
  return sm(e) ? e : Lm(e, { ...t, autoDestruct: !0 });
}
async function Lm(e, t) {
  var p, g;
  const { scale: r = 1, workerUrl: n, workerNumber: i = 1 } = t || {}, o = !!(t != null && t.debug), s = (t == null ? void 0 : t.features) ?? !0, c = e.ownerDocument ?? (Wr ? window.document : void 0), l = ((p = e.ownerDocument) == null ? void 0 : p.defaultView) ?? (Wr ? window : void 0), u = /* @__PURE__ */ new Map(), a = {
    // Options
    width: 0,
    height: 0,
    quality: 1,
    type: "image/png",
    scale: r,
    backgroundColor: null,
    style: null,
    filter: null,
    maximumCanvasSize: 0,
    timeout: 3e4,
    progress: null,
    debug: o,
    fetch: {
      requestInit: Tm((g = t == null ? void 0 : t.fetch) == null ? void 0 : g.bypassingCache),
      placeholderImage: "data:image/png;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
      bypassingCache: !1,
      ...t == null ? void 0 : t.fetch
    },
    fetchFn: null,
    font: {},
    drawImageInterval: 100,
    workerUrl: null,
    workerNumber: i,
    onCloneEachNode: null,
    onCloneNode: null,
    onEmbedNode: null,
    onCreateForeignObjectSvg: null,
    includeStyleProperties: null,
    autoDestruct: !1,
    ...t,
    // InternalContext
    __CONTEXT__: !0,
    log: Am(o),
    node: e,
    ownerDocument: c,
    ownerWindow: l,
    dpi: r === 1 ? null : 96 * r,
    svgStyleElement: ap(c),
    svgDefsElement: c == null ? void 0 : c.createElementNS(Co, "defs"),
    svgStyles: /* @__PURE__ */ new Map(),
    defaultComputedStyles: /* @__PURE__ */ new Map(),
    workers: [
      ...Array.from({
        length: nm && n && i ? i : 0
      })
    ].map(() => {
      try {
        const f = new Worker(n);
        return f.onmessage = async (y) => {
          var v, T, S, E;
          const { url: C, result: w } = y.data;
          w ? (T = (v = u.get(C)) == null ? void 0 : v.resolve) == null || T.call(v, w) : (E = (S = u.get(C)) == null ? void 0 : S.reject) == null || E.call(S, new Error(`Error receiving message from worker: ${C}`));
        }, f.onmessageerror = (y) => {
          var w, v;
          const { url: C } = y.data;
          (v = (w = u.get(C)) == null ? void 0 : w.reject) == null || v.call(w, new Error(`Error receiving message from worker: ${C}`));
        }, f;
      } catch (f) {
        return a.log.warn("Failed to new Worker", f), null;
      }
    }).filter(Boolean),
    fontFamilies: /* @__PURE__ */ new Map(),
    fontCssTexts: /* @__PURE__ */ new Map(),
    acceptOfImage: `${[
      xm(c) && "image/webp",
      "image/svg+xml",
      "image/*",
      "*/*"
    ].filter(Boolean).join(",")};q=0.8`,
    requests: u,
    drawImageCount: 0,
    tasks: [],
    features: s,
    isEnable: (f) => f === "restoreScrollPosition" ? typeof s == "boolean" ? !1 : s[f] ?? !1 : typeof s == "boolean" ? s : s[f] ?? !0,
    shadowRoots: []
  };
  a.log.time("wait until load"), await Rm(e, { timeout: a.timeout, onWarn: a.log.warn }), a.log.timeEnd("wait until load");
  const { width: h, height: d } = _m(e, a);
  return a.width = h, a.height = d, a;
}
function ap(e) {
  if (!e)
    return;
  const t = e.createElement("style"), r = t.ownerDocument.createTextNode(`
.______background-clip--text {
  background-clip: text;
  -webkit-background-clip: text;
}
`);
  return t.appendChild(r), t;
}
function _m(e, t) {
  let { width: r, height: n } = t;
  if (kr(e) && (!r || !n)) {
    const i = e.getBoundingClientRect();
    r = r || i.width || Number(e.getAttribute("width")) || 0, n = n || i.height || Number(e.getAttribute("height")) || 0;
  }
  return { width: r, height: n };
}
async function Im(e, t) {
  const {
    log: r,
    timeout: n,
    drawImageCount: i,
    drawImageInterval: o
  } = t;
  r.time("image to canvas");
  const s = await mi(e, { timeout: n, onWarn: t.log.warn }), { canvas: c, context2d: l } = Om(e.ownerDocument, t), u = () => {
    try {
      l == null || l.drawImage(s, 0, 0, c.width, c.height);
    } catch (a) {
      t.log.warn("Failed to drawImage", a);
    }
  };
  if (u(), t.isEnable("fixSvgXmlDecode"))
    for (let a = 0; a < i; a++)
      await new Promise((h) => {
        setTimeout(() => {
          l == null || l.clearRect(0, 0, c.width, c.height), u(), h();
        }, a + o);
      });
  return t.drawImageCount = 0, r.timeEnd("image to canvas"), c;
}
function Om(e, t) {
  const { width: r, height: n, scale: i, backgroundColor: o, maximumCanvasSize: s } = t, c = e.createElement("canvas");
  c.width = Math.floor(r * i), c.height = Math.floor(n * i), c.style.width = `${r}px`, c.style.height = `${n}px`, s && (c.width > s || c.height > s) && (c.width > s && c.height > s ? c.width > c.height ? (c.height *= s / c.width, c.width = s) : (c.width *= s / c.height, c.height = s) : c.width > s ? (c.height *= s / c.width, c.width = s) : (c.width *= s / c.height, c.height = s));
  const l = c.getContext("2d");
  return l && o && (l.fillStyle = o, l.fillRect(0, 0, c.width, c.height)), { canvas: c, context2d: l };
}
function lp(e, t) {
  if (e.ownerDocument)
    try {
      const o = e.toDataURL();
      if (o !== "data:,")
        return qn(o, e.ownerDocument);
    } catch (o) {
      t.log.warn("Failed to clone canvas", o);
    }
  const r = e.cloneNode(!1), n = e.getContext("2d"), i = r.getContext("2d");
  try {
    return n && i && i.putImageData(
      n.getImageData(0, 0, e.width, e.height),
      0,
      0
    ), r;
  } catch (o) {
    t.log.warn("Failed to clone canvas", o);
  }
  return r;
}
function Nm(e, t) {
  var r;
  try {
    if ((r = e == null ? void 0 : e.contentDocument) != null && r.documentElement)
      return Za(e.contentDocument.documentElement, t);
  } catch (n) {
    t.log.warn("Failed to clone iframe", n);
  }
  return e.cloneNode(!1);
}
function Pm(e) {
  const t = e.cloneNode(!1);
  return e.currentSrc && e.currentSrc !== e.src && (t.src = e.currentSrc, t.srcset = ""), t.loading === "lazy" && (t.loading = "eager"), t;
}
async function $m(e, t) {
  if (e.ownerDocument && !e.currentSrc && e.poster)
    return qn(e.poster, e.ownerDocument);
  const r = e.cloneNode(!1);
  r.crossOrigin = "anonymous", e.currentSrc && e.currentSrc !== e.src && (r.src = e.currentSrc);
  const n = r.ownerDocument;
  if (n) {
    let i = !0;
    if (await mi(r, { onError: () => i = !1, onWarn: t.log.warn }), !i)
      return e.poster ? qn(e.poster, e.ownerDocument) : r;
    r.currentTime = e.currentTime, await new Promise((s) => {
      r.addEventListener("seeked", s, { once: !0 });
    });
    const o = n.createElement("canvas");
    o.width = e.offsetWidth, o.height = e.offsetHeight;
    try {
      const s = o.getContext("2d");
      s && s.drawImage(r, 0, 0, o.width, o.height);
    } catch (s) {
      return t.log.warn("Failed to clone video", s), e.poster ? qn(e.poster, e.ownerDocument) : r;
    }
    return lp(o, t);
  }
  return r;
}
function zm(e, t) {
  return hm(e) ? lp(e, t) : vm(e) ? Nm(e, t) : Vn(e) ? Pm(e) : So(e) ? $m(e, t) : e.cloneNode(!1);
}
function Dm(e) {
  let t = e.sandbox;
  if (!t) {
    const { ownerDocument: r } = e;
    try {
      r && (t = r.createElement("iframe"), t.id = `__SANDBOX__${op()}`, t.width = "0", t.height = "0", t.style.visibility = "hidden", t.style.position = "fixed", r.body.appendChild(t), t.srcdoc = '<!DOCTYPE html><meta charset="UTF-8"><title></title><body>', e.sandbox = t);
    } catch (n) {
      e.log.warn("Failed to getSandBox", n);
    }
  }
  return t;
}
const Fm = [
  "width",
  "height",
  "-webkit-text-fill-color"
], Um = [
  "stroke",
  "fill"
];
function cp(e, t, r) {
  const { defaultComputedStyles: n } = r, i = e.nodeName.toLowerCase(), o = vi(e) && i !== "svg", s = o ? Um.map((f) => [f, e.getAttribute(f)]).filter(([, f]) => f !== null) : [], c = [
    o && "svg",
    i,
    s.map((f, y) => `${f}=${y}`).join(","),
    t
  ].filter(Boolean).join(":");
  if (n.has(c))
    return n.get(c);
  const l = Dm(r), u = l == null ? void 0 : l.contentWindow;
  if (!u)
    return /* @__PURE__ */ new Map();
  const a = u == null ? void 0 : u.document;
  let h, d;
  o ? (h = a.createElementNS(Co, "svg"), d = h.ownerDocument.createElementNS(h.namespaceURI, i), s.forEach(([f, y]) => {
    d.setAttributeNS(null, f, y);
  }), h.appendChild(d)) : h = d = a.createElement(i), d.textContent = " ", a.body.appendChild(h);
  const p = u.getComputedStyle(d, t), g = /* @__PURE__ */ new Map();
  for (let f = p.length, y = 0; y < f; y++) {
    const C = p.item(y);
    Fm.includes(C) || g.set(C, p.getPropertyValue(C));
  }
  return a.body.removeChild(h), n.set(c, g), g;
}
function up(e, t, r) {
  var c;
  const n = /* @__PURE__ */ new Map(), i = [], o = /* @__PURE__ */ new Map();
  if (r)
    for (const l of r)
      s(l);
  else
    for (let l = e.length, u = 0; u < l; u++) {
      const a = e.item(u);
      s(a);
    }
  for (let l = i.length, u = 0; u < l; u++)
    (c = o.get(i[u])) == null || c.forEach((a, h) => n.set(h, a));
  function s(l) {
    const u = e.getPropertyValue(l), a = e.getPropertyPriority(l), h = l.lastIndexOf("-"), d = h > -1 ? l.substring(0, h) : void 0;
    if (d) {
      let p = o.get(d);
      p || (p = /* @__PURE__ */ new Map(), o.set(d, p)), p.set(l, [u, a]);
    }
    t.get(l) === u && !a || (d ? i.push(d) : n.set(l, [u, a]));
  }
  return n;
}
function Bm(e, t, r, n) {
  var h, d, p, g;
  const { ownerWindow: i, includeStyleProperties: o, currentParentNodeStyle: s } = n, c = t.style, l = i.getComputedStyle(e), u = cp(e, null, n);
  s == null || s.forEach((f, y) => {
    u.delete(y);
  });
  const a = up(l, u, o);
  a.delete("transition-property"), a.delete("all"), a.delete("d"), a.delete("content"), r && (a.delete("position"), a.delete("margin-top"), a.delete("margin-right"), a.delete("margin-bottom"), a.delete("margin-left"), a.delete("margin-block-start"), a.delete("margin-block-end"), a.delete("margin-inline-start"), a.delete("margin-inline-end"), a.set("box-sizing", ["border-box", ""])), ((h = a.get("background-clip")) == null ? void 0 : h[0]) === "text" && t.classList.add("______background-clip--text"), rp && (a.has("font-kerning") || a.set("font-kerning", ["normal", ""]), (((d = a.get("overflow-x")) == null ? void 0 : d[0]) === "hidden" || ((p = a.get("overflow-y")) == null ? void 0 : p[0]) === "hidden") && ((g = a.get("text-overflow")) == null ? void 0 : g[0]) === "ellipsis" && e.scrollWidth === e.clientWidth && a.set("text-overflow", ["clip", ""]));
  for (let f = c.length, y = 0; y < f; y++)
    c.removeProperty(c.item(y));
  return a.forEach(([f, y], C) => {
    c.setProperty(C, f, y);
  }), a;
}
function qm(e, t) {
  (fm(e) || mm(e) || bm(e)) && t.setAttribute("value", e.value);
}
const Wm = [
  "::before",
  "::after"
  // '::placeholder', TODO
], Hm = [
  "::-webkit-scrollbar",
  "::-webkit-scrollbar-button",
  // '::-webkit-scrollbar:horizontal', TODO
  "::-webkit-scrollbar-thumb",
  "::-webkit-scrollbar-track",
  "::-webkit-scrollbar-track-piece",
  // '::-webkit-scrollbar:vertical', TODO
  "::-webkit-scrollbar-corner",
  "::-webkit-resizer"
];
function jm(e, t, r, n, i) {
  const { ownerWindow: o, svgStyleElement: s, svgStyles: c, currentNodeStyle: l } = n;
  if (!s || !o)
    return;
  function u(a) {
    var v;
    const h = o.getComputedStyle(e, a);
    let d = h.getPropertyValue("content");
    if (!d || d === "none")
      return;
    i == null || i(d), d = d.replace(/(')|(")|(counter\(.+\))/g, "");
    const p = [op()], g = cp(e, a, n);
    l == null || l.forEach((T, S) => {
      g.delete(S);
    });
    const f = up(h, g, n.includeStyleProperties);
    f.delete("content"), f.delete("-webkit-locale"), ((v = f.get("background-clip")) == null ? void 0 : v[0]) === "text" && t.classList.add("______background-clip--text");
    const y = [
      `content: '${d}';`
    ];
    if (f.forEach(([T, S], E) => {
      y.push(`${E}: ${T}${S ? " !important" : ""};`);
    }), y.length === 1)
      return;
    try {
      t.className = [t.className, ...p].join(" ");
    } catch (T) {
      n.log.warn("Failed to copyPseudoClass", T);
      return;
    }
    const C = y.join(`
  `);
    let w = c.get(C);
    w || (w = [], c.set(C, w)), w.push(`.${p[0]}${a}`);
  }
  Wm.forEach(u), r && Hm.forEach(u);
}
const $c = /* @__PURE__ */ new Set([
  "symbol"
  // test/fixtures/svg.symbol.html
]);
async function zc(e, t, r, n, i) {
  if (kr(r) && (gm(r) || ym(r)) || n.filter && !n.filter(r))
    return;
  $c.has(t.nodeName) || $c.has(r.nodeName) ? n.currentParentNodeStyle = void 0 : n.currentParentNodeStyle = n.currentNodeStyle;
  const o = await Za(r, n, !1, i);
  n.isEnable("restoreScrollPosition") && Ym(e, o), t.appendChild(o);
}
async function Dc(e, t, r, n) {
  var o;
  let i = e.firstChild;
  kr(e) && e.shadowRoot && (i = (o = e.shadowRoot) == null ? void 0 : o.firstChild, r.shadowRoots.push(e.shadowRoot));
  for (let s = i; s; s = s.nextSibling)
    if (!dm(s))
      if (kr(s) && km(s) && typeof s.assignedNodes == "function") {
        const c = s.assignedNodes();
        for (let l = 0; l < c.length; l++)
          await zc(e, t, c[l], r, n);
      } else
        await zc(e, t, s, r, n);
}
function Ym(e, t) {
  if (!fi(e) || !fi(t))
    return;
  const { scrollTop: r, scrollLeft: n } = e;
  if (!r && !n)
    return;
  const { transform: i } = t.style, o = new DOMMatrix(i), { a: s, b: c, c: l, d: u } = o;
  o.a = 1, o.b = 0, o.c = 0, o.d = 1, o.translateSelf(-n, -r), o.a = s, o.b = c, o.c = l, o.d = u, t.style.transform = o.toString();
}
function Vm(e, t) {
  const { backgroundColor: r, width: n, height: i, style: o } = t, s = e.style;
  if (r && s.setProperty("background-color", r, "important"), n && s.setProperty("width", `${n}px`, "important"), i && s.setProperty("height", `${i}px`, "important"), o)
    for (const c in o) s[c] = o[c];
}
const Km = /^[\w-:]+$/;
async function Za(e, t, r = !1, n) {
  var u, a, h, d;
  const { ownerDocument: i, ownerWindow: o, fontFamilies: s, onCloneEachNode: c } = t;
  if (i && pm(e))
    return n && /\S/.test(e.data) && n(e.data), i.createTextNode(e.data);
  if (i && o && kr(e) && (fi(e) || vi(e))) {
    const p = await zm(e, t);
    if (t.isEnable("removeAbnormalAttributes")) {
      const v = p.getAttributeNames();
      for (let T = v.length, S = 0; S < T; S++) {
        const E = v[S];
        Km.test(E) || p.removeAttribute(E);
      }
    }
    const g = t.currentNodeStyle = Bm(e, p, r, t);
    r && Vm(p, t);
    let f = !1;
    if (t.isEnable("copyScrollbar")) {
      const v = [
        (u = g.get("overflow-x")) == null ? void 0 : u[0],
        (a = g.get("overflow-y")) == null ? void 0 : a[0]
      ];
      f = v.includes("scroll") || (v.includes("auto") || v.includes("overlay")) && (e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth);
    }
    const y = (h = g.get("text-transform")) == null ? void 0 : h[0], C = sp((d = g.get("font-family")) == null ? void 0 : d[0]), w = C ? (v) => {
      y === "uppercase" ? v = v.toUpperCase() : y === "lowercase" ? v = v.toLowerCase() : y === "capitalize" && (v = v[0].toUpperCase() + v.substring(1)), C.forEach((T) => {
        let S = s.get(T);
        S || s.set(T, S = /* @__PURE__ */ new Set()), v.split("").forEach((E) => S.add(E));
      });
    } : void 0;
    return jm(
      e,
      p,
      f,
      t,
      w
    ), qm(e, p), So(e) || await Dc(
      e,
      p,
      t,
      w
    ), await (c == null ? void 0 : c(p)), p;
  }
  const l = e.cloneNode(!1);
  return await Dc(e, l, t), await (c == null ? void 0 : c(l)), l;
}
function Xm(e) {
  if (e.ownerDocument = void 0, e.ownerWindow = void 0, e.svgStyleElement = void 0, e.svgDefsElement = void 0, e.svgStyles.clear(), e.defaultComputedStyles.clear(), e.sandbox) {
    try {
      e.sandbox.remove();
    } catch (t) {
      e.log.warn("Failed to destroyContext", t);
    }
    e.sandbox = void 0;
  }
  e.workers = [], e.fontFamilies.clear(), e.fontCssTexts.clear(), e.requests.clear(), e.tasks = [], e.shadowRoots = [];
}
function Gm(e) {
  const { url: t, timeout: r, responseType: n, ...i } = e, o = new AbortController(), s = r ? setTimeout(() => o.abort(), r) : void 0;
  return fetch(t, { signal: o.signal, ...i }).then((c) => {
    if (!c.ok)
      throw new Error("Failed fetch, not 2xx response", { cause: c });
    switch (n) {
      case "arrayBuffer":
        return c.arrayBuffer();
      case "dataUrl":
        return c.blob().then(Mm);
      case "text":
      default:
        return c.text();
    }
  }).finally(() => clearTimeout(s));
}
function gi(e, t) {
  const { url: r, requestType: n = "text", responseType: i = "text", imageDom: o } = t;
  let s = r;
  const {
    timeout: c,
    acceptOfImage: l,
    requests: u,
    fetchFn: a,
    fetch: {
      requestInit: h,
      bypassingCache: d,
      placeholderImage: p
    },
    font: g,
    workers: f,
    fontFamilies: y
  } = e;
  n === "image" && (uo || Ja) && e.drawImageCount++;
  let C = u.get(r);
  if (!C) {
    d && d instanceof RegExp && d.test(s) && (s += (/\?/.test(s) ? "&" : "?") + (/* @__PURE__ */ new Date()).getTime());
    const w = n.startsWith("font") && g && g.minify, v = /* @__PURE__ */ new Set();
    w && n.split(";")[1].split(",").forEach((A) => {
      y.has(A) && y.get(A).forEach((O) => v.add(O));
    });
    const T = w && v.size, S = {
      url: s,
      timeout: c,
      responseType: T ? "arrayBuffer" : i,
      headers: n === "image" ? { accept: l } : void 0,
      ...h
    };
    C = {
      type: n,
      resolve: void 0,
      reject: void 0,
      response: null
    }, C.response = (async () => {
      if (a && n === "image") {
        const E = await a(r);
        if (E)
          return E;
      }
      return !uo && r.startsWith("http") && f.length ? new Promise((E, A) => {
        f[u.size & f.length - 1].postMessage({ rawUrl: r, ...S }), C.resolve = E, C.reject = A;
      }) : Gm(S);
    })().catch((E) => {
      if (u.delete(r), n === "image" && p)
        return e.log.warn("Failed to fetch image base64, trying to use placeholder image", s), typeof p == "string" ? p : p(o);
      throw E;
    }), u.set(r, C);
  }
  return C.response;
}
async function dp(e, t, r, n) {
  if (!pp(e))
    return e;
  for (const [i, o] of Jm(e, t))
    try {
      const s = await gi(
        r,
        {
          url: o,
          requestType: n ? "image" : "text",
          responseType: "dataUrl"
        }
      );
      e = e.replace(Zm(i), `$1${s}$3`);
    } catch (s) {
      r.log.warn("Failed to fetch css data url", i, s);
    }
  return e;
}
function pp(e) {
  return /url\((['"]?)([^'"]+?)\1\)/.test(e);
}
const hp = /url\((['"]?)([^'"]+?)\1\)/g;
function Jm(e, t) {
  const r = [];
  return e.replace(hp, (n, i, o) => (r.push([o, ip(o, t)]), n)), r.filter(([n]) => !Oa(n));
}
function Zm(e) {
  const t = e.replace(/([.*+?^${}()|\[\]\/\\])/g, "\\$1");
  return new RegExp(`(url\\(['"]?)(${t})(['"]?\\))`, "g");
}
const Qm = [
  "background-image",
  "border-image-source",
  "-webkit-border-image",
  "-webkit-mask-image",
  "list-style-image"
];
function eg(e, t) {
  return Qm.map((r) => {
    const n = e.getPropertyValue(r);
    return !n || n === "none" ? null : ((uo || Ja) && t.drawImageCount++, dp(n, null, t, !0).then((i) => {
      !i || n === i || e.setProperty(
        r,
        i,
        e.getPropertyPriority(r)
      );
    }));
  }).filter(Boolean);
}
function tg(e, t) {
  if (Vn(e)) {
    const r = e.currentSrc || e.src;
    if (!Oa(r))
      return [
        gi(t, {
          url: r,
          imageDom: e,
          requestType: "image",
          responseType: "dataUrl"
        }).then((n) => {
          n && (e.srcset = "", e.dataset.originalSrc = r, e.src = n || "");
        })
      ];
    (uo || Ja) && t.drawImageCount++;
  } else if (vi(e) && !Oa(e.href.baseVal)) {
    const r = e.href.baseVal;
    return [
      gi(t, {
        url: r,
        imageDom: e,
        requestType: "image",
        responseType: "dataUrl"
      }).then((n) => {
        n && (e.dataset.originalSrc = r, e.href.baseVal = n || "");
      })
    ];
  }
  return [];
}
function rg(e, t) {
  const { ownerDocument: r, svgDefsElement: n } = t, i = e.getAttribute("href") ?? e.getAttribute("xlink:href");
  if (!i)
    return [];
  const [o, s] = i.split("#");
  if (s) {
    const c = `#${s}`, l = t.shadowRoots.reduce(
      (u, a) => u ?? a.querySelector(`svg ${c}`),
      r == null ? void 0 : r.querySelector(`svg ${c}`)
    );
    if (o && e.setAttribute("href", c), n != null && n.querySelector(c))
      return [];
    if (l)
      return n == null || n.appendChild(l.cloneNode(!0)), [];
    if (o)
      return [
        gi(t, {
          url: o,
          responseType: "text"
        }).then((u) => {
          n == null || n.insertAdjacentHTML("beforeend", u);
        })
      ];
  }
  return [];
}
function fp(e, t) {
  const { tasks: r } = t;
  kr(e) && ((Vn(e) || np(e)) && r.push(...tg(e, t)), um(e) && r.push(...rg(e, t))), fi(e) && r.push(...eg(e.style, t)), e.childNodes.forEach((n) => {
    fp(n, t);
  });
}
async function ng(e, t) {
  const {
    ownerDocument: r,
    svgStyleElement: n,
    fontFamilies: i,
    fontCssTexts: o,
    tasks: s,
    font: c
  } = t;
  if (!(!r || !n || !i.size))
    if (c && c.cssText) {
      const l = Uc(c.cssText, t);
      n.appendChild(r.createTextNode(`${l}
`));
    } else {
      const l = Array.from(r.styleSheets).filter((p) => {
        try {
          return "cssRules" in p && !!p.cssRules.length;
        } catch (g) {
          return t.log.warn(`Error while reading CSS rules from ${p.href}`, g), !1;
        }
      }), u = r.implementation.createHTMLDocument(""), a = u.createElement("style");
      u.head.appendChild(a);
      const h = a.sheet;
      await Promise.all(
        l.flatMap((p) => Array.from(p.cssRules).map(async (g) => {
          if (lm(g)) {
            const f = g.href;
            let y = "";
            try {
              y = await gi(t, {
                url: f,
                requestType: "text",
                responseType: "text"
              });
            } catch (w) {
              t.log.warn(`Error fetch remote css import from ${f}`, w);
            }
            const C = y.replace(
              hp,
              (w, v, T) => w.replace(T, ip(T, f))
            );
            for (const w of og(C))
              try {
                h.insertRule(w, h.cssRules.length);
              } catch (v) {
                t.log.warn("Error inserting rule from remote css import", { rule: w, error: v });
              }
          }
        }))
      ), h.cssRules.length && l.push(h);
      const d = [];
      l.forEach((p) => {
        Na(p.cssRules, d);
      }), d.filter((p) => {
        var g;
        return am(p) && pp(p.style.getPropertyValue("src")) && ((g = sp(p.style.getPropertyValue("font-family"))) == null ? void 0 : g.some((f) => i.has(f)));
      }).forEach((p) => {
        const g = p, f = o.get(g.cssText);
        f ? n.appendChild(r.createTextNode(`${f}
`)) : s.push(
          dp(
            g.cssText,
            g.parentStyleSheet ? g.parentStyleSheet.href : null,
            t
          ).then((y) => {
            y = Uc(y, t), o.set(g.cssText, y), n.appendChild(r.createTextNode(`${y}
`));
          })
        );
      });
    }
}
const ig = /(\/\*[\s\S]*?\*\/)/g, Fc = /((@.*?keyframes [\s\S]*?){([\s\S]*?}\s*?)})/gi;
function og(e) {
  if (e == null)
    return [];
  const t = [];
  let r = e.replace(ig, "");
  for (; ; ) {
    const o = Fc.exec(r);
    if (!o)
      break;
    t.push(o[0]);
  }
  r = r.replace(Fc, "");
  const n = /@import[\s\S]*?url\([^)]*\)[\s\S]*?;/gi, i = new RegExp(
    // eslint-disable-next-line
    "((\\s*?(?:\\/\\*[\\s\\S]*?\\*\\/)?\\s*?@media[\\s\\S]*?){([\\s\\S]*?)}\\s*?})|(([\\s\\S]*?){([\\s\\S]*?)})",
    "gi"
  );
  for (; ; ) {
    let o = n.exec(r);
    if (o)
      i.lastIndex = n.lastIndex;
    else if (o = i.exec(r), o)
      n.lastIndex = i.lastIndex;
    else
      break;
    t.push(o[0]);
  }
  return t;
}
const sg = /url\([^)]+\)\s*format\((["']?)([^"']+)\1\)/g, ag = /src:\s*(?:url\([^)]+\)\s*format\([^)]+\)[,;]\s*)+/g;
function Uc(e, t) {
  const { font: r } = t, n = r ? r == null ? void 0 : r.preferredFormat : void 0;
  return n ? e.replace(ag, (i) => {
    for (; ; ) {
      const [o, , s] = sg.exec(i) || [];
      if (!s)
        return "";
      if (s === n)
        return `src: ${o};`;
    }
  }) : e;
}
function Na(e, t = []) {
  for (const r of Array.from(e))
    cm(r) ? t.push(...Na(r.cssRules)) : "cssRules" in r ? Na(r.cssRules, t) : t.push(r);
  return t;
}
const lg = /\bx?link:?href\s*=\s*["'](?!data:)[^"']+["']/i;
function cg(e) {
  return lg.test(e.innerHTML);
}
async function ug(e, t) {
  const r = await Mo(e, t);
  if (kr(r.node) && vi(r.node) && !cg(r.node))
    return r.node;
  const {
    ownerDocument: n,
    log: i,
    tasks: o,
    svgStyleElement: s,
    svgDefsElement: c,
    svgStyles: l,
    font: u,
    progress: a,
    autoDestruct: h,
    onCloneNode: d,
    onEmbedNode: p,
    onCreateForeignObjectSvg: g
  } = r;
  i.time("clone node");
  const f = await Za(r.node, r, !0);
  if (s && n) {
    let T = "";
    l.forEach((S, E) => {
      T += `${S.join(`,
`)} {
  ${E}
}
`;
    }), s.appendChild(n.createTextNode(T));
  }
  i.timeEnd("clone node"), await (d == null ? void 0 : d(f)), u !== !1 && kr(f) && (i.time("embed web font"), await ng(f, r), i.timeEnd("embed web font")), i.time("embed node"), fp(f, r);
  const y = o.length;
  let C = 0;
  const w = async () => {
    for (; ; ) {
      const T = o.pop();
      if (!T)
        break;
      try {
        await T;
      } catch (S) {
        r.log.warn("Failed to run task", S);
      }
      a == null || a(++C, y);
    }
  };
  a == null || a(C, y), await Promise.all([...Array.from({ length: 4 })].map(w)), i.timeEnd("embed node"), await (p == null ? void 0 : p(f));
  const v = dg(f, r);
  return c && v.insertBefore(c, v.children[0]), s && v.insertBefore(s, v.children[0]), h && Xm(r), await (g == null ? void 0 : g(v)), v;
}
function dg(e, t) {
  const { width: r, height: n } = t, i = Sm(r, n, e.ownerDocument), o = i.ownerDocument.createElementNS(i.namespaceURI, "foreignObject");
  return o.setAttributeNS(null, "x", "0%"), o.setAttributeNS(null, "y", "0%"), o.setAttributeNS(null, "width", "100%"), o.setAttributeNS(null, "height", "100%"), o.append(e), i.appendChild(o), i;
}
async function pg(e, t) {
  var s;
  const r = await Mo(e, t), n = await ug(r), i = Em(n, r.isEnable("removeControlCharacter"));
  r.autoDestruct || (r.svgStyleElement = ap(r.ownerDocument), r.svgDefsElement = (s = r.ownerDocument) == null ? void 0 : s.createElementNS(Co, "defs"), r.svgStyles.clear());
  const o = qn(i, n.ownerDocument);
  return await Im(o, r);
}
async function hg(e, t) {
  const r = await Mo(e, t), { log: n, quality: i, type: o, dpi: s } = r, c = await pg(r);
  n.time("canvas to data url");
  let l = c.toDataURL(o, i);
  if (["image/png", "image/jpeg"].includes(o) && s && im && om) {
    const [u, a] = l.split(",");
    let h = 0, d = !1;
    if (o === "image/png") {
      const v = rm(a);
      v >= 0 ? (h = Math.ceil((v + 28) / 3) * 4, d = !0) : h = 33 / 3 * 4;
    } else o === "image/jpeg" && (h = 18 / 3 * 4);
    const p = a.substring(0, h), g = a.substring(h), f = window.atob(p), y = new Uint8Array(f.length);
    for (let v = 0; v < y.length; v++)
      y[v] = f.charCodeAt(v);
    const C = o === "image/png" ? Zf(y, s, d) : Kf(y, s), w = window.btoa(String.fromCharCode(...C));
    l = [u, ",", w, g].join("");
  }
  return n.timeEnd("canvas to data url"), l;
}
async function fg(e, t) {
  return hg(
    await Mo(e, { ...t, type: "image/png" })
  );
}
const mg = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", gg = 2e4, yg = 16384, Bc = 4096, bg = 16e6, kg = 500, vg = 1e4, ps = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z4kwAAAAASUVORK5CYII=", mp = 600, wg = 1200, xg = 24, Sg = 1024, Qt = 32, Eg = 4, gp = 1500, Cg = 0.985, Mg = 250;
function yp(e, t) {
  if (!e || e.startsWith("data:") || e.startsWith("blob:")) return !1;
  try {
    return new URL(e, t).origin !== t;
  } catch {
    return !1;
  }
}
function Rg(e) {
  const t = e;
  if (!t || t.tagName !== "IMG") return !1;
  const r = t.currentSrc || t.src || "";
  return yp(r, location.origin);
}
function Ag(e) {
  const t = e;
  if (!t || t.nodeType !== 1) return !1;
  const r = t.tagName;
  if (r === "SCRIPT" || r === "STYLE" || r === "NOSCRIPT" || r === "TEMPLATE") return !0;
  if (r === "OPTION" || r === "OPTGROUP") return !1;
  if (r === "IFRAME" && yp(t.src || "", location.origin)) return !0;
  let n;
  try {
    n = getComputedStyle(t);
  } catch {
    return !1;
  }
  if (n.display === "none" || Number(n.opacity) === 0) return !0;
  if (n.position !== "absolute" && n.position !== "fixed") return !1;
  let i;
  try {
    i = t.getBoundingClientRect();
  } catch {
    return !1;
  }
  const o = window.scrollX || window.pageXOffset || 0, s = window.scrollY || window.pageYOffset || 0;
  return i.right + o <= 0 || i.bottom + s <= 0;
}
function hs(e) {
  try {
    console.warn(e);
  } catch {
  }
}
function qc(e) {
  return !e || e === "transparent" || e === "rgba(0, 0, 0, 0)";
}
function Tg(e, t, r = 1, n) {
  try {
    const i = e.getBoundingClientRect(), o = Math.max(1, Math.ceil((n == null ? void 0 : n.width) ?? Math.max(e.scrollWidth, e.clientWidth, i.width))), s = Math.max(1, Math.ceil((n == null ? void 0 : n.height) ?? Math.max(e.scrollHeight, e.clientHeight, i.height))), c = Math.max(0.1, r), l = Math.min(Bc / o, Bc / s), u = Math.min(c, l, Math.sqrt(bg / (o * s))), a = document.createElement("canvas");
    a.width = Math.max(1, Math.floor(o * u)), a.height = Math.max(1, Math.floor(s * u));
    const h = a.getContext("2d");
    if (!h) return { dataUrl: ps, scale: 1 };
    h.scale(u, u), h.fillStyle = "#ffffff", h.fillRect(0, 0, o, s);
    const d = Date.now() + kg;
    let p = 0;
    const g = () => p >= vg || Date.now() >= d, f = (C, w = !1) => {
      var A;
      if (g() || (p++, !w && t && !t(C))) return;
      const v = getComputedStyle(C);
      if (v.display === "none" || v.visibility === "hidden" || Number(v.opacity) === 0) return;
      const T = C.getBoundingClientRect(), S = T.left - i.left, E = T.top - i.top;
      if (T.width > 0 && T.height > 0) {
        qc(v.backgroundColor) || (h.fillStyle = v.backgroundColor, h.fillRect(S, E, T.width, T.height));
        const O = parseFloat(v.borderTopWidth);
        O > 0 && v.borderTopStyle !== "none" && !qc(v.borderTopColor) && (h.strokeStyle = v.borderTopColor, h.lineWidth = O, h.strokeRect(S, E, T.width, T.height)), C.tagName === "IMG" && (h.fillStyle = "#f1f5f9", h.fillRect(S, E, T.width, T.height), h.strokeStyle = "#cbd5e1", h.lineWidth = 1, h.strokeRect(S, E, T.width, T.height));
      }
      for (const O of Array.from(C.childNodes)) {
        if (g()) break;
        if (O instanceof HTMLElement) {
          f(O);
          continue;
        }
        if (!(O.nodeType !== Node.TEXT_NODE || !((A = O.textContent) != null && A.trim())))
          try {
            const D = document.createRange();
            D.selectNodeContents(O);
            const $ = D.getBoundingClientRect();
            if ($.width <= 0 || $.height <= 0) continue;
            h.save(), h.beginPath(), h.rect($.left - i.left, $.top - i.top, $.width, $.height), h.clip(), h.fillStyle = v.color, h.font = `${v.fontStyle} ${v.fontWeight} ${v.fontSize} ${v.fontFamily}`, h.textBaseline = "top", h.fillText(O.textContent.trim(), $.left - i.left, $.top - i.top), h.restore();
          } catch {
          }
      }
    };
    f(e, !0);
    const y = a.toDataURL("image/png");
    return y.startsWith("data:image/png") ? { dataUrl: y, scale: u } : { dataUrl: ps, scale: 1 };
  } catch {
    return { dataUrl: ps, scale: 1 };
  }
}
function Pa() {
  return new Promise((e) => {
    typeof requestAnimationFrame == "function" ? requestAnimationFrame(() => e()) : setTimeout(e, 16);
  });
}
function fs(e, t) {
  return Promise.race([
    Promise.resolve(e).then(() => {
    }, () => {
    }),
    new Promise((r) => setTimeout(r, Math.max(0, t)))
  ]);
}
function Lg(e) {
  if (!e || typeof e.querySelectorAll != "function") return [];
  const t = typeof window < "u" && window.innerWidth || 0, r = typeof window < "u" && window.innerHeight || 0, n = [];
  let i;
  try {
    i = e.querySelectorAll("img");
  } catch {
    return [];
  }
  for (let o = 0; o < i.length && n.length < xg; o++) {
    const s = i[o];
    if (!s || s.complete) continue;
    let c;
    try {
      c = s.getBoundingClientRect();
    } catch {
      continue;
    }
    c.bottom < 0 || c.right < 0 || c.top > r || c.left > t || n.push(s);
  }
  return n;
}
async function Wc(e, t = mp) {
  if (typeof document > "u") return;
  const r = Date.now() + Math.max(0, t), n = () => Math.max(0, r - Date.now());
  try {
    const i = document.fonts;
    i && i.status !== "loaded" && i.ready && typeof i.ready.then == "function" && await fs(i.ready, n());
    const o = Lg(e);
    o.length && await fs(
      Promise.allSettled(o.map((s) => typeof s.decode == "function" ? s.decode() : Promise.resolve())),
      n()
    ), await fs(Pa(), Math.min(n(), 50));
  } catch {
  }
}
function bp(e, t) {
  return new Promise((r) => {
    if (typeof Image > "u") {
      r(null);
      return;
    }
    let n = !1;
    const i = new Image(), o = (c) => {
      n || (n = !0, r(c ? i : null));
    }, s = setTimeout(() => o(!1), Math.max(0, t));
    i.onload = () => {
      clearTimeout(s), o(!0);
    }, i.onerror = () => {
      clearTimeout(s), o(!1);
    };
    try {
      i.src = e;
    } catch {
      clearTimeout(s), o(!1);
    }
  });
}
async function _g(e) {
  if (typeof document > "u") return null;
  const t = await bp(e, gp);
  if (!t) return null;
  let r;
  try {
    r = document.createElement("canvas");
  } catch {
    return null;
  }
  r.width = Qt, r.height = Qt;
  const n = r.getContext("2d");
  if (!n) return null;
  try {
    n.drawImage(t, 0, 0, Qt, Qt);
    const { data: i } = n.getImageData(0, 0, Qt, Qt);
    let o = 0, s = 0, c = 0;
    for (let u = 0; u < i.length; u += 4) {
      const a = i[u + 3] / 255, h = i[u] * a + 255 * (1 - a), d = i[u + 1] * a + 255 * (1 - a), p = i[u + 2] * a + 255 * (1 - a), g = 0.299 * h + 0.587 * d + 0.114 * p;
      s += g, c += g * g, o++;
    }
    if (!o) return null;
    const l = s / o;
    return c / o - l * l;
  } catch {
    return null;
  }
}
async function ms(e) {
  if (!e || !e.startsWith("data:image/png")) return !0;
  const t = e.indexOf(","), r = t >= 0 ? e.slice(t + 1) : "";
  if (Math.floor(r.length * 3 / 4) <= Sg) return !0;
  try {
    const i = await _g(e);
    if (i !== null && i <= Eg) return !0;
  } catch {
  }
  return !1;
}
async function Ig(e) {
  if (typeof document > "u") return null;
  const t = await bp(e, gp);
  if (!t) return null;
  let r;
  try {
    r = document.createElement("canvas");
  } catch {
    return null;
  }
  r.width = Qt, r.height = Qt;
  const n = r.getContext("2d");
  if (!n) return null;
  try {
    n.drawImage(t, 0, 0, Qt, Qt);
    const { data: i } = n.getImageData(0, 0, Qt, Qt);
    let o = 0, s = 0;
    for (let c = 0; c < i.length; c += 4) {
      const l = i[c + 3] / 255, u = i[c] * l + 255 * (1 - l), a = i[c + 1] * l + 255 * (1 - l), h = i[c + 2] * l + 255 * (1 - l);
      0.299 * u + 0.587 * a + 0.114 * h >= Mg && s++, o++;
    }
    return o ? s / o : null;
  } catch {
    return null;
  }
}
async function Og(e, t = {}) {
  if ((t.skippedImages ?? 0) > 0) return !0;
  try {
    const r = await Ig(e);
    if (r !== null && r >= Cg) return !0;
  } catch {
  }
  return !1;
}
const Ng = [
  "material icons",
  "material symbols",
  "fontawesome",
  "font awesome",
  "icomoon",
  "glyphicons",
  "ionicons"
], Pg = /* @__PURE__ */ new Set([
  "sans-serif",
  "serif",
  "monospace",
  "system-ui",
  "cursive",
  "fantasy",
  "ui-sans-serif",
  "ui-serif",
  "ui-monospace",
  "ui-rounded",
  "-apple-system",
  "blinkmacsystemfont"
]);
function kp(e) {
  return ((e || "").split(",")[0] || "").trim().replace(/^['"]+|['"]+$/g, "").toLowerCase();
}
function vp(e) {
  const t = (e || "").toLowerCase();
  return Ng.some((r) => t.includes(r));
}
const $g = /^[a-z0-9]+(?:[_-][a-z0-9]+)+$/i;
function zg(e) {
  const t = (e || "").trim();
  return !t || t.length > 40 || /\s/.test(t) ? !1 : $g.test(t);
}
function Dg(e) {
  const t = (e.text || "").trim();
  if (!t) return !1;
  const r = e.fontFamily || "", n = kp(r);
  return e.embeddedFamilies && n && e.embeddedFamilies.has(n) ? !1 : vp(r) ? !0 : e.fontsAttempted === !1 ? !1 : !!(n && !Pg.has(n) && t.includes("_") && zg(t));
}
function Fg(e, t, r) {
  var n;
  try {
    if (!e || e.nodeType !== 1) return;
    const i = e;
    if (i.childElementCount > 0) return;
    const o = i.textContent || "";
    if (!o.trim()) return;
    const s = ((n = i.style) == null ? void 0 : n.fontFamily) || "";
    if (!s) return;
    Dg({ fontFamily: s, text: o, embeddedFamilies: t, fontsAttempted: r }) && !Ug(i, o.trim()) && (i.textContent = "");
  } catch {
  }
}
function Ug(e, t) {
  var c;
  const r = parseFloat(e.style.fontSize) || 0;
  if (!r || typeof document > "u") return !1;
  const n = `${e.style.fontStyle || "normal"} ${e.style.fontWeight || "normal"} ${r}px ${e.style.fontFamily}`;
  if (!((c = document.fonts) != null && c.check(n, t))) return !1;
  const i = 2, o = document.createElement("canvas");
  o.width = o.height = Math.ceil(r * i);
  const s = o.getContext("2d");
  return !s || (s.scale(i, i), s.font = n, s.measureText(t).width > r * 1.5) ? !1 : (s.fillStyle = e.style.color || "#000", s.textAlign = "center", s.textBaseline = "middle", s.fillText(t, r / 2, r / 2), e.textContent = "", e.style.backgroundImage = `url("${o.toDataURL()}")`, e.style.backgroundRepeat = "no-repeat", e.style.backgroundPosition = "center", e.style.backgroundSize = `${r}px ${r}px`, !0);
}
function Bg(e, t) {
  var r;
  try {
    if (!e || e.nodeType !== 1) return;
    const n = e;
    if (n.childElementCount > 0) return;
    const i = (n.textContent || "").trim();
    if (!i) return;
    const o = ((r = n.style) == null ? void 0 : r.width) || "";
    if (!o.endsWith("px") || !(n.style.display || "").startsWith("inline-")) return;
    const s = kp(n.style.fontFamily || "");
    if (s && t.has(s)) return;
    n.style.minWidth = o, n.style.width = "auto", /\s/.test(i) || (n.style.whiteSpace = "nowrap");
  } catch {
  }
}
const po = "data-klav-scroll";
function qg(e) {
  const t = [];
  try {
    const r = typeof document < "u" ? document : null, n = (o) => o === (r == null ? void 0 : r.documentElement) || o === (r == null ? void 0 : r.body), i = [e, ...Array.from(e.querySelectorAll("*"))];
    for (const o of i) {
      if (n(o)) continue;
      const s = o.scrollTop || 0, c = o.scrollLeft || 0;
      s <= 0 && c <= 0 || (o.setAttribute(po, `${Math.round(s)},${Math.round(c)}`), t.push(o));
    }
  } catch {
  }
  return () => {
    for (const r of t)
      try {
        r.removeAttribute(po);
      } catch {
      }
  };
}
function Wg(e) {
  var t;
  try {
    if (!e || e.nodeType !== 1) return;
    const r = e, n = (t = r.getAttribute) == null ? void 0 : t.call(r, po);
    if (!n) return;
    r.removeAttribute(po);
    const [i, o] = n.split(",").map((s) => Number(s) || 0);
    if (!i && !o) return;
    for (const s of Array.from(r.children)) {
      const c = s.style.transform;
      s.style.transform = `translate(${-o}px, ${-i}px)${c ? " " + c : ""}`;
    }
  } catch {
  }
}
const oo = { cssText: "", embeddedFamilies: /* @__PURE__ */ new Set() }, Hg = 3e3, jg = 4e3, Yg = 24, Hc = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g, wp = (e) => null;
async function Vg(e, t = jg) {
  const r = wp();
  return await jc(e, t) ?? (r ? await jc(r, t) : null);
}
async function jc(e, t) {
  if (typeof fetch != "function") return null;
  const r = typeof AbortController == "function" ? new AbortController() : null, n = r ? setTimeout(() => {
    try {
      r.abort();
    } catch {
    }
  }, t) : null;
  try {
    const i = await fetch(e, { signal: r == null ? void 0 : r.signal, cache: "force-cache", mode: "cors", credentials: "omit" });
    if (!i || !i.ok) return null;
    const o = await i.blob();
    return await new Promise((s) => {
      try {
        const c = new FileReader();
        c.onload = () => s(typeof c.result == "string" ? c.result : null), c.onerror = () => s(null), c.readAsDataURL(o);
      } catch {
        s(null);
      }
    });
  } catch {
    return null;
  } finally {
    n && clearTimeout(n);
  }
}
function Kg(e) {
  const t = [];
  let r;
  try {
    r = e.styleSheets;
  } catch {
    return t;
  }
  for (let n = 0; n < r.length; n++) {
    let i = null;
    try {
      i = r[n].cssRules;
    } catch {
      continue;
    }
    i && xp(i, t, r[n].href ?? void 0);
  }
  return t;
}
async function Xg(e) {
  const t = [];
  try {
    for (const n of Array.from(e.styleSheets))
      try {
        n.cssRules;
      } catch {
        n.href && t.push(n.href);
      }
  } catch {
    return [];
  }
  const r = [];
  return await Promise.all(t.map(async (n) => {
    try {
      const i = (l) => fetch(l, { mode: "cors", credentials: "omit", cache: "force-cache" }), o = wp(n);
      let s = await i(n).catch(() => null);
      if (!(s != null && s.ok) && o && (s = await i(o)), !(s != null && s.ok)) return;
      const c = new CSSStyleSheet();
      c.replaceSync(await s.text()), xp(c.cssRules, r, n);
    } catch {
    }
  })), r;
}
function Gg(e, t) {
  let r = null;
  const n = /* @__PURE__ */ new Set();
  try {
    const s = Array.from(t.fonts).filter((c) => c.status === "loaded");
    s.length && (r = new Set(s.map((c) => c.family.replace(/^['"]+|['"]+$/g, "").toLowerCase())));
    for (const c of s) n.add(Yc(c.family, c.weight, c.style, c.unicodeRange));
  } catch {
  }
  const i = r ? e.filter((s) => r.has(s.family.toLowerCase())) : e, o = (s) => (n.has(Yc(s.family, s.weight, s.style, s.range)) ? 0 : 2) + (vp(s.family) ? 0 : 1);
  return i.sort((s, c) => o(s) - o(c)).slice(0, Yg);
}
function Yc(e = "", t = "", r = "", n = "") {
  const i = { normal: "400", bold: "700", "": "400" }[t] ?? t;
  return [e.replace(/^['"]+|['"]+$/g, ""), i, r || "normal", n || "U+0-10FFFF"].join("|").toLowerCase();
}
function xp(e, t, r) {
  var n, i, o;
  for (let s = 0; s < e.length; s++) {
    const c = e[s];
    if (!(c && (((n = c.constructor) == null ? void 0 : n.name) === "CSSFontFaceRule" || c.type === 5))) continue;
    let u = "", a = "";
    try {
      u = (((i = c.style) == null ? void 0 : i.getPropertyValue("font-family")) || "").trim().replace(/^['"]+|['"]+$/g, ""), a = ((o = c.style) == null ? void 0 : o.getPropertyValue("src")) || "";
    } catch {
      continue;
    }
    if (!u || !a) continue;
    const h = c.style;
    t.push({ cssText: c.cssText, family: u, src: a, base: r, weight: h.getPropertyValue("font-weight"), style: h.getPropertyValue("font-style"), range: h.getPropertyValue("unicode-range") });
  }
}
function Jg(e) {
  const t = e;
  if (t.tagName !== "SELECT") return;
  const r = t.getAttribute("value");
  for (const n of Array.from(t.options || [])) n.toggleAttribute("selected", n.value === r);
}
function Zg(e) {
  let t = -1 / 0, r = 1 / 0, n = 1 / 0;
  for (const i of Array.from(e))
    i.width <= 0 || i.height <= 0 || (t = Math.max(t, i.top), r = Math.min(r, i.bottom), n = Math.min(n, i.height));
  return n !== 1 / 0 && r - t > n * 0.3;
}
function Qg(e) {
  try {
    if (!Array.from(e.childNodes).some((n) => {
      var i;
      return n.nodeType === 3 ? !!((i = n.textContent) != null && i.trim()) : n.nodeType === 1 && getComputedStyle(n).display.startsWith("inline");
    })) return !1;
    const r = e.ownerDocument.createRange();
    return r.selectNodeContents(e), Zg(r.getClientRects());
  } catch {
    return !1;
  }
}
function Vc(e) {
  const t = document.createElement("canvas");
  t.width = t.height = 16;
  const r = t.getContext("2d");
  return r ? (r.drawImage(e, 0, 0, 16, 16), !r.getImageData(0, 0, 16, 16).data.some((n, i) => i % 4 === 3 && n > 0)) : !1;
}
const Kc = 800, ey = 4;
async function ty(e, t = 1 / 0) {
  const r = /* @__PURE__ */ new Map(), n = Array.from(e.querySelectorAll("canvas")).filter((i) => {
    const o = i.getBoundingClientRect();
    return o.width < 50 || o.height < 50 || o.top + window.scrollY >= t ? !1 : !(i.width === 300 && i.height === 150);
  });
  return await Promise.all(n.slice(0, ey).map(async (i) => {
    try {
      if (!Vc(i)) {
        r.set(i, i.toDataURL());
        return;
      }
      const o = i.getContext("webgl2") ?? i.getContext("webgl");
      if (!o) return;
      const s = ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"].filter((l) => typeof o[l] == "function"), c = [];
      try {
        await new Promise((l) => {
          setTimeout(() => {
            Pa().then(Pa).then(l), setTimeout(l, Kc);
          }, Kc);
          let u = !1;
          for (const a of s) {
            const h = o[a];
            o[a] = (...d) => {
              const p = h.apply(o, d);
              return !u && !r.has(i) && (u = !0, queueMicrotask(() => {
                u = !1;
                try {
                  Vc(i) || (r.set(i, i.toDataURL()), l());
                } catch {
                  l();
                }
              })), p;
            };
          }
          for (let a = i.parentElement; a && a !== document.body && c.length < 4; a = a.parentElement) {
            const h = parseFloat(getComputedStyle(a).height);
            h > 1 && (c.push([a, a.getAttribute("style")]), a.style.setProperty("height", `${h - 1}px`, "important"));
          }
        });
      } finally {
        for (const l of s) delete o[l];
        for (const [l, u] of c) u === null ? l.removeAttribute("style") : l.setAttribute("style", u);
      }
    } catch {
    }
  })), r;
}
function ry(e) {
  const t = [e];
  let r = null;
  return {
    enter: (n) => {
      n.nodeType === 1 && t.push(n);
    },
    leave: (n) => {
      var s;
      if (((s = t[t.length - 1]) == null ? void 0 : s.tagName) === "IFRAME" && n.nodeName.toUpperCase() === "HTML" && n !== r) {
        r = n;
        return;
      }
      const i = t.pop(), o = n.style;
      return !i || !o || !Qg(i) || o.setProperty("white-space", /^(pre|break-spaces)(?!-line)/.test(getComputedStyle(i).whiteSpace) ? "pre" : "nowrap"), i;
    }
  };
}
function ny(e) {
  if (e instanceof Element)
    for (const t of [e, ...Array.from(e.querySelectorAll("*"))]) {
      if (!(t instanceof HTMLElement)) continue;
      for (const n of t.getAttributeNames()) (n === "xmlns" || n.includes(":")) && t.removeAttribute(n);
      if (!t.localName.includes(":") || t === e) continue;
      const r = t.ownerDocument.createElement("span");
      for (const n of Array.from(t.attributes)) r.setAttribute(n.name, n.value);
      r.append(...Array.from(t.childNodes)), t.replaceWith(r);
    }
}
const iy = /^(--|animation|transition|scroll-|overscroll|view-|cursor|caret|pointer-events|touch-action|user-select|will-change)|(^|-)(block|inline)(-|$)/;
function oy(e) {
  try {
    const t = Array.from(getComputedStyle(e)).filter((r) => !iy.test(r));
    return t.length ? t : null;
  } catch {
    return null;
  }
}
function sy(e) {
  const t = document.documentElement;
  if (!e || e >= t.scrollHeight) return () => !1;
  const r = [];
  try {
    for (const i of [0.1, 0.5, 0.9]) for (const o of [0.1, 0.5, 0.9]) r.push(...document.elementsFromPoint(innerWidth * i, innerHeight * o));
  } catch {
    return () => !1;
  }
  const n = (i) => {
    const o = i.getBoundingClientRect();
    return o.height > 0 && o.top + window.scrollY >= e;
  };
  return (i) => {
    const o = i;
    return i.nodeType === 1 && !!o.parentElement && n(o) && n(o.parentElement) && !r.some((s) => o.contains(s));
  };
}
function ay(e) {
  return e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function ly(e, t, r) {
  const n = new RegExp(`url\\(\\s*(['"]?)${ay(t)}\\1\\s*\\)`, "g");
  return e.replace(n, `url("${r}")`);
}
async function cy(e = {}) {
  const t = /* @__PURE__ */ new Set(), r = e.doc ?? (typeof document < "u" ? document : null), n = e.faces ?? (r ? Gg([...Kg(r), ...await Xg(r)], r) : []);
  if (!n.length) return { cssText: "", embeddedFamilies: t };
  const i = e.baseUrl ?? (typeof location < "u" ? location.href : ""), o = e.fetchAsDataUrl ?? ((c) => Vg(c)), s = [];
  for (const c of n) {
    const l = [];
    Hc.lastIndex = 0;
    let u;
    for (; (u = Hc.exec(c.src)) !== null; ) {
      const p = u[2];
      p && !p.startsWith("data:") && l.push(p);
    }
    if (!l.length) {
      s.push(c.cssText), t.add(c.family.toLowerCase());
      continue;
    }
    let a = c.cssText, h = !1;
    const d = await Promise.all(l.map(async (p) => {
      let g = p;
      try {
        g = new URL(p, c.base || i).href;
      } catch {
      }
      return { rawUrl: p, dataUrl: await o(g) };
    }));
    for (const { rawUrl: p, dataUrl: g } of d)
      g && (a = ly(a, p, g), h = !0);
    h && (s.push(a), t.add(c.family.toLowerCase()));
  }
  return { cssText: s.join(`
`), embeddedFamilies: t };
}
async function uy() {
  try {
    return await Promise.race([
      cy({}).catch(() => oo),
      new Promise((e) => setTimeout(() => e(oo), Hg))
    ]);
  } catch {
    return oo;
  }
}
function dy(e, t) {
  return new Promise((r, n) => {
    const i = setTimeout(() => n(new Error(`capture timed out after ${t}ms`)), t);
    e.then(
      (o) => {
        clearTimeout(i), r(o);
      },
      (o) => {
        clearTimeout(i), n(o);
      }
    );
  });
}
async function py(e, t = {}) {
  return (await Sp(e, t)).dataUrl;
}
async function Sp(e, t = {}) {
  let r = 0;
  const n = t.filter, i = typeof window < "u" && Number(window.devicePixelRatio) || 1, o = t.skipFonts ? 1 : Math.min(Math.max(i, 1), 2), s = t.pixelRatio ?? o, c = t.skipFonts ? oo : await uy(), l = t.width && t.height ? { width: t.width, height: t.height } : void 0;
  let u = /* @__PURE__ */ new Map();
  const a = async () => {
    r = 0;
    const d = !t.skipFonts && c.cssText ? { cssText: c.cssText } : !1, p = ry(e), g = sy(l == null ? void 0 : l.height), f = await dy(fg(e, {
      scale: s,
      ...l ?? {},
      font: d,
      onCloneEachNode: (y) => {
        Bg(y, c.embeddedFamilies);
        const C = p.leave(y), w = C && u.get(C);
        w && y instanceof HTMLImageElement && (y.src = w), Jg(y), Fg(y, c.embeddedFamilies, t.blankGenericLigatures ?? !t.skipFonts), Wg(y);
      },
      onCloneNode: ny,
      includeStyleProperties: oy(e),
      maximumCanvasSize: yg,
      fetch: { placeholderImage: mg },
      filter: (y) => n && !n(y) || Ag(y) || g(y) ? !1 : Rg(y) ? (r++, !1) : (p.enter(y), !0)
    }), t.timeoutMs ?? gg);
    if (!f.startsWith("data:image/png")) throw new Error("capture returned a non-PNG result");
    return f;
  };
  await Wc(e, mp), t.skipFonts || (u = await ty(e, l == null ? void 0 : l.height).catch(() => u));
  const h = qg(e);
  try {
    let d = await a(), p = await ms(d);
    if (p) {
      await Wc(e, wg);
      try {
        const f = await a();
        await ms(f) || (d = f, p = !1);
      } catch {
      }
    }
    r && hs(`[Klavity] capture: omitted ${r} cross-origin image(s) the page's CSP/CORS blocks — captured the rest`), p && hs("[Klavity] capture: DOM render came back blank after retry — caller may retake with the sharp path");
    const g = p ? !1 : await Og(d, { skippedImages: r });
    return { dataUrl: d, scale: s, quality: "rendered", blank: p, partial: g, skippedImages: r };
  } catch (d) {
    const p = d instanceof Error ? d.message : String(d);
    hs(`[Klavity] capture: renderer unavailable (${p}); using fetch-free fallback`);
    const g = Tg(e, n, s, l), f = await ms(g.dataUrl);
    return { ...g, quality: "wireframe", blank: f, partial: !1, skippedImages: 0 };
  } finally {
    h();
  }
}
function hy() {
  const e = typeof window < "u" && window.innerWidth || 0, t = typeof window < "u" && window.innerHeight || 0, r = typeof document < "u" ? document.documentElement : null;
  return {
    width: Math.max(e, (r == null ? void 0 : r.clientWidth) ?? 0, 1),
    height: Math.max(t, (r == null ? void 0 : r.clientHeight) ?? 0, 1)
  };
}
async function fy(e = {}) {
  const t = typeof document < "u" ? document.documentElement ?? document.body : null, { width: r, height: n } = hy(), { dataUrl: i, quality: o, blank: s, partial: c } = await Sp(t, { ...e, width: r, height: n });
  return { dataUrl: i, quality: o, blank: s, partial: c };
}
const my = {
  "file-text": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /> <path d="M14 2v4a2 2 0 0 0 2 2h4" /> <path d="M10 9H8" /> <path d="M16 13H8" /> <path d="M16 17H8" />',
  "clipboard-list": '<rect width="8" height="4" x="8" y="2" rx="1" ry="1" /> <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /> <path d="M12 11h4" /> <path d="M12 16h4" /> <path d="M8 11h.01" /> <path d="M8 16h.01" />',
  dna: '<path d="m10 16 1.5 1.5" /> <path d="m14 8-1.5-1.5" /> <path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993" /> <path d="m16.5 10.5 1 1" /> <path d="m17 6-2.891-2.891" /> <path d="M2 15c6.667-6 13.333 0 20-6" /> <path d="m20 9 .891.891" /> <path d="M3.109 14.109 4 15" /> <path d="m6.5 12.5 1 1" /> <path d="m7 18 2.891 2.891" /> <path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993" />',
  bug: '<path d="M12 20v-9" /> <path d="M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z" /> <path d="M14.12 3.88 16 2" /> <path d="M21 21a4 4 0 0 0-3.81-4" /> <path d="M21 5a4 4 0 0 1-3.55 3.97" /> <path d="M22 13h-4" /> <path d="M3 21a4 4 0 0 1 3.81-4" /> <path d="M3 5a4 4 0 0 0 3.55 3.97" /> <path d="M6 13H2" /> <path d="m8 2 1.88 1.88" /> <path d="M9 7.13V6a3 3 0 1 1 6 0v1.13" />',
  search: '<path d="m21 21-4.34-4.34" /> <circle cx="11" cy="11" r="8" />',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />',
  lightbulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" /> <path d="M9 18h6" /> <path d="M10 22h4" />',
  moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />',
  sun: '<circle cx="12" cy="12" r="4" /> <path d="M12 2v2" /> <path d="M12 20v2" /> <path d="m4.93 4.93 1.41 1.41" /> <path d="m17.66 17.66 1.41 1.41" /> <path d="M2 12h2" /> <path d="M20 12h2" /> <path d="m6.34 17.66-1.41 1.41" /> <path d="m19.07 4.93-1.41 1.41" />',
  "mouse-pointer-2": '<path d="M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z" />',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /> <circle cx="12" cy="12" r="3" />',
  "eye-off": '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /> <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /> <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /> <path d="m2 2 20 20" />',
  heart: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />',
  meh: '<circle cx="12" cy="12" r="10" /> <line x1="8" x2="16" y1="15" y2="15" /> <line x1="9" x2="9.01" y1="9" y2="9" /> <line x1="15" x2="15.01" y1="9" y2="9" />',
  angry: '<circle cx="12" cy="12" r="10" /> <path d="M16 16s-1.5-2-4-2-4 2-4 2" /> <path d="M7.5 8 10 9" /> <path d="m14 9 2.5-1" /> <path d="M9 10h.01" /> <path d="M15 10h.01" />',
  frown: '<circle cx="12" cy="12" r="10" /> <path d="M16 16s-1.5-2-4-2-4 2-4 2" /> <line x1="9" x2="9.01" y1="9" y2="9" /> <line x1="15" x2="15.01" y1="9" y2="9" />',
  check: '<path d="M20 6 9 17l-5-5" />',
  "check-circle": '<path d="M21.801 10A10 10 0 1 1 17 3.335" /> <path d="m9 11 3 3L22 4" />',
  x: '<path d="M18 6 6 18" /> <path d="m6 6 12 12" />',
  "x-circle": '<circle cx="12" cy="12" r="10" /> <path d="m15 9-6 6" /> <path d="m9 9 6 6" />',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /> <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /> <circle cx="12" cy="7" r="4" />',
  mic: '<path d="M12 19v3" /> <path d="M19 10v2a7 7 0 0 1-14 0v-2" /> <rect x="9" y="2" width="6" height="13" rx="3" />',
  puzzle: '<path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z" />',
  sprout: '<path d="M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3" /> <path d="M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4" /> <path d="M5 21h14" />',
  camera: '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z" /> <circle cx="12" cy="13" r="3" />',
  image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2" /> <circle cx="9" cy="9" r="2" /> <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />',
  "map-pin": '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /> <circle cx="12" cy="10" r="3" />',
  monitor: '<rect width="20" height="14" x="2" y="3" rx="2" /> <line x1="8" x2="16" y1="21" y2="21" /> <line x1="12" x2="12" y1="17" y2="21" />',
  pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /> <path d="m15 5 4 4" />',
  scissors: '<circle cx="6" cy="6" r="3" /> <path d="M8.12 8.12 12 12" /> <path d="M20 4 8.12 15.88" /> <circle cx="6" cy="18" r="3" /> <path d="M14.8 14.8 20 20" />',
  square: '<rect width="18" height="18" x="3" y="3" rx="2" />',
  "trash-2": '<path d="M10 11v6" /> <path d="M14 11v6" /> <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /> <path d="M3 6h18" /> <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />',
  chrome: '<path d="M10.88 21.94 15.46 14" /> <path d="M21.17 8H12" /> <path d="M3.95 6.06 8.54 14" /> <circle cx="12" cy="12" r="10" /> <circle cx="12" cy="12" r="4" />',
  "app-window": '<rect x="2" y="4" width="20" height="16" rx="2" /> <path d="M10 4v4" /> <path d="M2 8h20" /> <path d="M6 4v4" />',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />',
  plug: '<path d="M12 22v-5" /> <path d="M9 8V2" /> <path d="M15 8V2" /> <path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /> <path d="M13 5v2" /> <path d="M13 17v2" /> <path d="M13 11v2" />',
  "message-circle": '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /> <path d="M16 3.128a4 4 0 0 1 0 7.744" /> <path d="M22 21v-2a4 4 0 0 0-3-3.87" /> <circle cx="9" cy="7" r="4" />',
  settings: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /> <circle cx="12" cy="12" r="3" />',
  "radio-tower": '<path d="M4.9 16.1C1 12.2 1 5.8 4.9 1.9" /> <path d="M7.8 4.7a6.14 6.14 0 0 0-.8 7.5" /> <circle cx="12" cy="9" r="2" /> <path d="M16.2 4.8c2 2 2.26 5.11.8 7.47" /> <path d="M19.1 1.9a9.96 9.96 0 0 1 0 14.1" /> <path d="M9.5 18h5" /> <path d="m8 22 4-11 4 11" />',
  palette: '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z" /> <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" /> <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" /> <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" /> <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2" /> <path d="M7 11V7a5 5 0 0 1 10 0v4" />',
  plus: '<path d="M5 12h14" /> <path d="M12 5v14" />',
  sparkles: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" /> <path d="M20 2v4" /> <path d="M22 4h-4" /> <circle cx="4" cy="20" r="2" />',
  paperclip: '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551" />',
  "triangle-alert": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /> <path d="M12 9v4" /> <path d="M12 17h.01" />',
  hand: '<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2" /> <path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2" /> <path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8" /> <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />',
  footprints: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z" /> <path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z" /> <path d="M16 17h4" /> <path d="M4 13h4" />',
  satellite: '<path d="m13.5 6.5-3.148-3.148a1.205 1.205 0 0 0-1.704 0L6.352 5.648a1.205 1.205 0 0 0 0 1.704L9.5 10.5" /> <path d="M16.5 7.5 19 5" /> <path d="m17.5 10.5 3.148 3.148a1.205 1.205 0 0 1 0 1.704l-2.296 2.296a1.205 1.205 0 0 1-1.704 0L13.5 14.5" /> <path d="M9 21a6 6 0 0 0-6-6" /> <path d="M9.352 10.648a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l4.296-4.296a1.205 1.205 0 0 0 0-1.704l-2.296-2.296a1.205 1.205 0 0 0-1.704 0z" />',
  play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />',
  pause: '<rect x="14" y="3" width="5" height="18" rx="1" /> <rect x="5" y="3" width="5" height="18" rx="1" />',
  "rotate-cw": '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /> <path d="M21 3v5h-5" />',
  bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0" /> <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />',
  "refresh-cw": '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /> <path d="M21 3v5h-5" /> <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /> <path d="M8 16H3v5" />',
  bot: '<path d="M12 8V4H8" /> <rect width="16" height="12" x="4" y="8" rx="2" /> <path d="M2 14h2" /> <path d="M20 14h2" /> <path d="M15 13v2" /> <path d="M9 13v2" />',
  star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />',
  "chevron-left": '<path d="m15 18-6-6 6-6" />',
  "chevron-right": '<path d="m9 18 6-6-6-6" />',
  clock: '<path d="M12 6v6l4 2" /> <circle cx="12" cy="12" r="10" />',
  loader: '<path d="M12 2v4" /> <path d="m16.2 7.8 2.9-2.9" /> <path d="M18 12h4" /> <path d="m16.2 16.2 2.9 2.9" /> <path d="M12 18v4" /> <path d="m4.9 19.1 2.9-2.9" /> <path d="M2 12h4" /> <path d="m4.9 4.9 2.9 2.9" />',
  archive: '<rect width="20" height="5" x="2" y="3" rx="1" /> <path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" /> <path d="M10 12h4" />',
  "user-check": '<path d="m16 11 2 2 4-4" /> <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /> <circle cx="9" cy="7" r="4" />'
};
function gy(e) {
  return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function te(e, t = {}) {
  const r = my[e];
  if (!r)
    return console.warn("[Klavity] unknown icon: " + e), "";
  const n = t.size ?? 18, i = t.class ? `icon ${t.class}` : "icon", o = t.label ? 'role="img"' : 'aria-hidden="true"', s = t.label ? `<title>${gy(t.label)}</title>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${i}" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-0.125em" ${o}>${s}${r}</svg>`;
}
const Ep = "https://klavity.in", On = {
  integration: "jira",
  backendUrl: "",
  autoFileErrors: !1,
  connectionMode: "direct",
  klavToken: "",
  jira: { baseUrl: "", email: "", token: "", projectKey: "" },
  linear: { apiKey: "", teamId: "" },
  github: { token: "", repo: "" },
  plane: { token: "", host: "https://api.plane.so", workspace: "", projectId: "" }
};
function gs(e, t, r) {
  const n = r > 0 && Number.isFinite(r) ? r : 1 / 0, i = [];
  for (const o of String(t ?? "").split(`
`)) {
    if (!o.length) {
      i.push("");
      continue;
    }
    let s = "";
    for (const c of o.split(" ")) {
      let l = c;
      const u = s ? " " : "";
      if (s && e(s + u + l) <= n) {
        s += u + l;
        continue;
      }
      for (s && (i.push(s), s = ""); l.length > 1 && e(l) > n; ) {
        let a = 1, h = l.length, d = 1;
        for (; a <= h; ) {
          const p = a + h >> 1;
          e(l.slice(0, p)) <= n ? (d = p, a = p + 1) : h = p - 1;
        }
        i.push(l.slice(0, d)), l = l.slice(d);
      }
      s = l;
    }
    i.push(s);
  }
  return i.length ? i : [""];
}
function Ui(e, t) {
  try {
    if (typeof e.measureText != "function") return 0;
    const r = e.measureText(t), n = r && r.width;
    return typeof n == "number" && Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}
function yy(e) {
  const t = (e || "").trim(), r = t.replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(r))
    return [parseInt(r[0] + r[0], 16), parseInt(r[1] + r[1], 16), parseInt(r[2] + r[2], 16)];
  if (/^[0-9a-fA-F]{6}$/.test(r))
    return [parseInt(r.slice(0, 2), 16), parseInt(r.slice(2, 4), 16), parseInt(r.slice(4, 6), 16)];
  const n = t.match(/rgba?\(([^)]+)\)/i);
  if (n) {
    const i = n[1].split(",").map((o) => parseFloat(o));
    if (i.length >= 3 && i.every((o) => !Number.isNaN(o))) return [i[0], i[1], i[2]];
  }
  return null;
}
function by(e) {
  const t = yy(e);
  if (!t) return 0;
  const [r, n, i] = t.map((o) => o / 255);
  return 0.2126 * r + 0.7152 * n + 0.0722 * i;
}
function ys(e) {
  return by(e) > 0.55 ? "rgba(17,17,17,0.92)" : "rgba(255,255,255,0.92)";
}
function Cp(e, t, r, n) {
  return { x: Math.min(e, e + r), y: Math.min(t, t + n), w: Math.abs(r), h: Math.abs(n) };
}
function Xc(e, t, r, n, i, o) {
  const s = i - r, c = o - n, l = s * s + c * c, u = l ? Math.max(0, Math.min(1, ((e - r) * s + (t - n) * c) / l)) : 0;
  return Math.hypot(e - (r + u * s), t - (n + u * c));
}
function ky(e, t, r, n, i) {
  if (e.type === "line" || e.type === "arrow") return Xc(t, r, e.x1, e.y1, e.x2, e.y2) <= n + i.computeLineWidth(e);
  if (e.type === "pen") {
    const s = n + i.computeLineWidth(e);
    if (e.points.length === 1) return Math.hypot(t - e.points[0].x, r - e.points[0].y) <= s;
    for (let c = 1; c < e.points.length; c++) {
      const l = e.points[c - 1], u = e.points[c];
      if (Xc(t, r, l.x, l.y, u.x, u.y) <= s) return !0;
    }
    return !1;
  }
  if (e.type === "circle") {
    const s = Math.abs(e.rx) + n, c = Math.abs(e.ry) + n;
    return ((t - e.x) / s) ** 2 + ((r - e.y) / c) ** 2 <= 1;
  }
  if (e.type === "count") return Math.hypot(t - e.x, r - e.y) <= i.countRadius(e) + n;
  const o = i.shapeBounds(e);
  return !!o && t >= o.x - n && t <= o.x + o.w + n && r >= o.y - n && r <= o.y + o.h + n;
}
function $a(e) {
  return JSON.parse(JSON.stringify(e));
}
function Mp(e, t) {
  Object.assign(e, $a(t));
}
function vy(e, t, r, n) {
  Mp(e, t);
  const i = e;
  i.type === "pen" ? i.points = i.points.map((o) => ({ x: o.x + r, y: o.y + n })) : i.type === "line" || i.type === "arrow" ? (i.x1 += r, i.y1 += n, i.x2 += r, i.y2 += n) : (i.x += r, i.y += n);
}
function wy(e, t, r, n, i, o) {
  Mp(e, t);
  const s = e;
  if (s.type === "line" || s.type === "arrow") {
    n === "p1" ? (s.x1 = i, s.y1 = o) : n === "p2" && (s.x2 = i, s.y2 = o);
    return;
  }
  const c = r;
  if (s.type === "text") {
    const d = Math.max(0.2, (o - c.y) / Math.max(1, c.h));
    s.size = Math.max(10, Math.min(240, Math.round(t.size * d)));
    return;
  }
  if (s.type === "count") {
    s.size = Math.max(8, Math.min(400, Math.max(i - s.x, o - s.y)));
    return;
  }
  const l = n === "nw" || n === "sw" ? c.x + c.w : c.x, u = n === "nw" || n === "ne" ? c.y + c.h : c.y, a = Cp(l, u, i - l, o - u), h = 4;
  if (a.w < h && (a.w = h), a.h < h && (a.h = h), s.type === "rect" || s.type === "pixelate")
    s.x = a.x, s.y = a.y, s.w = a.w, s.h = a.h;
  else if (s.type === "circle")
    s.x = a.x + a.w / 2, s.y = a.y + a.h / 2, s.rx = a.w / 2, s.ry = a.h / 2;
  else if (s.type === "pen") {
    const d = c.w ? a.w / c.w : 1, p = c.h ? a.h / c.h : 1;
    s.points = s.points.map((g) => ({ x: a.x + (g.x - c.x) * d, y: a.y + (g.y - c.y) * p }));
  }
}
class za {
  constructor(t, r) {
    this.shapes = [], this.strokeScale = 1, this.baseImg = null, this.selected = null, this.uiScale = 1, this.canvas = t, this.imageDataUrl = r;
  }
  /** Base stroke width. A shape that recorded its own stroke multiplier (`sw`) keeps it; otherwise the
   *  editor's current Stroke setting (`strokeScale`) applies. */
  computeLineWidth(t) {
    const r = t && "sw" in t && typeof t.sw == "number" && t.sw > 0 ? t.sw : this.strokeScale;
    return Math.max(3, this.canvas.width / 400) * r;
  }
  computeFontSize() {
    return Math.max(16, this.canvas.width / 60);
  }
  /** Radius (image px) of a numbered counter badge — its own `size` once resized, else the default. */
  countRadius(t) {
    return t.size && t.size > 0 ? t.size : Math.max(13, this.computeFontSize());
  }
  /** Image-space bounding box of any shape (null when it can't be measured, e.g. text in a headless env). */
  shapeBounds(t) {
    switch (t.type) {
      case "pen": {
        if (!t.points.length) return null;
        let r = 1 / 0, n = 1 / 0, i = -1 / 0, o = -1 / 0;
        for (const s of t.points)
          r = Math.min(r, s.x), n = Math.min(n, s.y), i = Math.max(i, s.x), o = Math.max(o, s.y);
        return { x: r, y: n, w: i - r, h: o - n };
      }
      case "rect":
      case "pixelate":
        return Cp(t.x, t.y, t.w, t.h);
      case "arrow":
      case "line":
        return { x: Math.min(t.x1, t.x2), y: Math.min(t.y1, t.y2), w: Math.abs(t.x2 - t.x1), h: Math.abs(t.y2 - t.y1) };
      case "circle":
        return { x: t.x - Math.abs(t.rx), y: t.y - Math.abs(t.ry), w: Math.abs(t.rx) * 2, h: Math.abs(t.ry) * 2 };
      case "count": {
        const r = this.countRadius(t);
        return { x: t.x - r, y: t.y - r, w: r * 2, h: r * 2 };
      }
      case "text":
        return this.textBounds(t);
    }
    return null;
  }
  /** Resize handles for a shape: endpoints for line/arrow, the bottom-right corner for text and counters
   *  (they scale uniformly), four corners for everything else. */
  handlesFor(t) {
    if (t.type === "line" || t.type === "arrow") return [{ id: "p1", x: t.x1, y: t.y1 }, { id: "p2", x: t.x2, y: t.y2 }];
    const r = this.shapeBounds(t);
    return r ? t.type === "text" || t.type === "count" ? [{ id: "se", x: r.x + r.w, y: r.y + r.h }] : [{ id: "nw", x: r.x, y: r.y }, { id: "ne", x: r.x + r.w, y: r.y }, { id: "sw", x: r.x, y: r.y + r.h }, { id: "se", x: r.x + r.w, y: r.y + r.h }] : [];
  }
  /** Grab tolerance in image px (scaled so it stays ~8 screen px whatever the zoom/fit). */
  hitTolerance() {
    return Math.max(6, 8 * this.uiScale);
  }
  /** Topmost shape under an image-space point (strokes are hit near the line, filled/boxed shapes inside). */
  hitShape(t, r) {
    const n = this.hitTolerance();
    for (let i = this.shapes.length - 1; i >= 0; i--) {
      const o = this.shapes[i];
      if (ky(o, t, r, n, this)) return o;
    }
    return null;
  }
  /** Which handle of the selected shape is under the point, if any. */
  hitHandle(t, r) {
    if (!this.selected) return null;
    const n = this.handleSize() / 2 + this.hitTolerance() / 2;
    for (const i of this.handlesFor(this.selected)) if (Math.abs(t - i.x) <= n && Math.abs(r - i.y) <= n) return i.id;
    return null;
  }
  handleSize() {
    return Math.max(8, 10 * this.uiScale);
  }
  drawSelection(t, r) {
    var c, l;
    const n = this.shapeBounds(r);
    if (!n) return;
    const i = Math.max(4, 5 * this.uiScale), o = Math.max(1.5, 1.5 * this.uiScale);
    t.save(), (c = t.setLineDash) == null || c.call(t, [6 * this.uiScale, 4 * this.uiScale]), t.lineWidth = o + 2 * this.uiScale, t.strokeStyle = "rgba(255,255,255,.9)", t.strokeRect(n.x - i, n.y - i, n.w + i * 2, n.h + i * 2), t.lineWidth = o, t.strokeStyle = "#6366f1", t.strokeRect(n.x - i, n.y - i, n.w + i * 2, n.h + i * 2), (l = t.setLineDash) == null || l.call(t, []);
    const s = this.handleSize();
    for (const u of this.handlesFor(r))
      t.fillStyle = "#ffffff", t.fillRect(u.x - s / 2, u.y - s / 2, s, s), t.lineWidth = o, t.strokeStyle = "#6366f1", t.strokeRect(u.x - s / 2, u.y - s / 2, s, s);
    t.restore();
  }
  addShape(t) {
    this.shapes.push(t), this.redraw();
  }
  undo() {
    this.shapes.pop(), this.redraw();
  }
  clearAll() {
    this.shapes.length = 0, this.redraw();
  }
  redraw() {
    if (typeof Image > "u") return;
    const t = this.canvas.getContext("2d");
    if (!t) return;
    if (this.baseImg && this.baseImg.complete && this.baseImg.naturalWidth) {
      this.paint(t, this.baseImg);
      return;
    }
    const r = new Image();
    r.onload = () => {
      this.baseImg = r, this.paint(t, r);
    }, r.src = this.imageDataUrl;
  }
  paint(t, r, n) {
    t.clearRect(0, 0, this.canvas.width, this.canvas.height), t.drawImage(r, 0, 0), this.shapes.forEach((i) => this.drawShape(t, i)), n && this.drawShape(t, n), this.selected && this.shapes.includes(this.selected) && this.drawSelection(t, this.selected);
  }
  /** KLAVITYKLA-507: live rubber-band preview during a drag — base image + committed shapes + ONE
   *  provisional shape, WITHOUT mutating the shape history. Synchronous when the base bitmap has already
   *  decoded; otherwise falls back to a plain redraw (which will cache the bitmap for the next move). */
  drawPreview(t) {
    if (typeof Image > "u") return;
    const r = this.canvas.getContext("2d");
    r && (this.baseImg && this.baseImg.complete && this.baseImg.naturalWidth ? this.paint(r, this.baseImg, t) : this.redraw());
  }
  /** Total extra width (px) of the contrasting halo relative to the colour stroke — split half each side,
   *  so it reads as a ~1-1.5px contrasting edge at the base weight and scales subtly for thick strokes. */
  haloPad(t) {
    return Math.max(3, t * 0.55);
  }
  /** Draw a stroked path TWICE: first a slightly-wider contrasting halo underneath, then the colour on top,
   *  so the mark stays visible on any background (incl. a white line on white). `buildPath` must (re)issue
   *  the path commands each call. */
  strokeWithHalo(t, r, n, i) {
    const o = ys(r);
    t.lineWidth = n + this.haloPad(n), t.strokeStyle = o, i(), t.stroke(), t.lineWidth = n, t.strokeStyle = r, i(), t.stroke();
  }
  drawShape(t, r) {
    if (t.strokeStyle = r.color, t.fillStyle = r.color, t.lineWidth = this.computeLineWidth(r), t.lineCap = "round", t.lineJoin = "round", r.type === "pen") {
      const n = this.computeLineWidth(r);
      this.strokeWithHalo(t, r.color, n, () => {
        t.beginPath(), r.points.forEach(
          (i, o) => o === 0 ? t.moveTo(i.x, i.y) : t.lineTo(i.x, i.y)
        );
      });
    } else if (r.type === "rect") {
      const n = this.computeLineWidth(r);
      t.lineWidth = n + this.haloPad(n), t.strokeStyle = ys(r.color), t.strokeRect(r.x, r.y, r.w, r.h), t.lineWidth = n, t.strokeStyle = r.color, t.strokeRect(r.x, r.y, r.w, r.h);
    } else if (r.type === "arrow") {
      const n = this.computeLineWidth(r) * 1.7, i = Math.atan2(r.y2 - r.y1, r.x2 - r.x1), o = Math.max(16, n * 4);
      this.strokeWithHalo(t, r.color, n, () => {
        t.beginPath(), t.moveTo(r.x1, r.y1), t.lineTo(r.x2, r.y2), t.lineTo(
          r.x2 - o * Math.cos(i - Math.PI / 6),
          r.y2 - o * Math.sin(i - Math.PI / 6)
        ), t.moveTo(r.x2, r.y2), t.lineTo(
          r.x2 - o * Math.cos(i + Math.PI / 6),
          r.y2 - o * Math.sin(i + Math.PI / 6)
        );
      });
    } else if (r.type === "line") {
      const n = this.computeLineWidth(r) * 1.7;
      this.strokeWithHalo(t, r.color, n, () => {
        t.beginPath(), t.moveTo(r.x1, r.y1), t.lineTo(r.x2, r.y2);
      });
    } else if (r.type === "circle") {
      const n = this.computeLineWidth(r);
      this.strokeWithHalo(t, r.color, n, () => {
        t.beginPath(), t.ellipse(r.x, r.y, Math.abs(r.rx), Math.abs(r.ry), 0, 0, Math.PI * 2);
      });
    } else if (r.type === "count") {
      const n = this.countRadius(r);
      t.beginPath(), t.arc(r.x, r.y, n, 0, Math.PI * 2), t.fill(), t.lineWidth = this.haloPad(this.computeLineWidth(r)), t.strokeStyle = ys(r.color), t.stroke(), t.fillStyle = "#fff", t.font = `bold ${Math.round(n * 1.05)}px sans-serif`, t.textAlign = "center", t.textBaseline = "middle", t.fillText(String(r.n), r.x, r.y), t.textAlign = "start", t.textBaseline = "alphabetic";
    } else if (r.type === "text") {
      const { x: n, y: i, size: o, maxW: s } = this.textAnchor(r, t);
      t.font = `bold ${o}px sans-serif`, t.textBaseline = "top";
      const c = gs((a) => Ui(t, a), r.text, s), l = o * 1.25, u = r.outline ?? "none";
      c.forEach((a, h) => {
        const d = i + h * l;
        u !== "none" && (t.lineJoin = "round", t.lineWidth = Math.max(3, o * 0.18), t.strokeStyle = u === "white" ? "#ffffff" : "#111111", t.strokeText(a, n, d)), t.fillStyle = r.color, t.fillText(a, n, d);
      }), t.textBaseline = "alphabetic";
    } else r.type === "pixelate" && this.drawPixelate(t, r);
  }
  /** Redaction: replace the pixels inside the region with a coarse mosaic (block-averaged colours). Reads
   *  back what's already painted (base image + any earlier shapes) so the redaction bakes into save()/export.
   *  No-ops safely on headless/tainted canvases (getImageData throws) — the region just isn't redacted. */
  drawPixelate(t, r) {
    const n = Math.max(0, Math.floor(Math.min(r.x, r.x + r.w))), i = Math.max(0, Math.floor(Math.min(r.y, r.y + r.h))), o = Math.min(this.canvas.width - n, Math.ceil(Math.abs(r.w))), s = Math.min(this.canvas.height - i, Math.ceil(Math.abs(r.h)));
    if (o <= 0 || s <= 0) return;
    const c = Math.max(8, Math.round(this.canvas.width / 90));
    let l;
    try {
      l = t.getImageData(n, i, o, s);
    } catch {
      l = void 0;
    }
    if (!l || !l.data) {
      t.fillStyle = "rgba(30,30,40,1)", t.fillRect(n, i, o, s);
      return;
    }
    const u = l.data;
    for (let a = 0; a < s; a += c)
      for (let h = 0; h < o; h += c) {
        let d = 0, p = 0, g = 0, f = 0;
        const y = Math.min(a + c, s), C = Math.min(h + c, o);
        for (let w = a; w < y; w++)
          for (let v = h; v < C; v++) {
            const T = (w * o + v) * 4;
            d += u[T], p += u[T + 1], g += u[T + 2], f++;
          }
        f && (t.fillStyle = `rgb(${Math.round(d / f)},${Math.round(p / f)},${Math.round(g / f)})`, t.fillRect(n + h, i + a, C - h, y - a));
      }
  }
  /** KLA-770: the clamped top-left anchor + wrap width for a text shape. The anchor is kept inside the image
   *  (so a dragged label can't be parked off-canvas) and `maxW` is the room from the anchor to the right edge
   *  (so long text wraps rather than spilling past the bounds). Shared by drawShape + textBounds so the
   *  rendered glyphs and the hit-test box always agree. */
  textAnchor(t, r) {
    const n = t.size ?? this.computeFontSize(), i = Math.max(2, n * 0.15), o = Math.max(i, Math.min(t.x, Math.max(i, this.canvas.width - i))), s = Math.max(1, this.canvas.width - o - i), c = n * 1.25;
    let l = 1;
    r && typeof r.measureText == "function" && (r.font = `bold ${n}px sans-serif`, l = Math.max(1, gs((h) => Ui(r, h), t.text, s).length));
    const u = l * c, a = Math.max(0, Math.min(t.y, Math.max(0, this.canvas.height - u)));
    return { x: o, y: a, size: n, maxW: s };
  }
  /** KLA-770: the image-pixel bounding box of a committed text shape (accounting for the clamp + wrap), used
   *  by the inline annotator to hit-test a click for drag/resize. Returns null for non-text shapes or when no
   *  2D context is available (headless envs). */
  textBounds(t) {
    if (t.type !== "text") return null;
    const r = this.canvas.getContext("2d");
    if (!r || typeof r.measureText != "function") return null;
    const { x: n, y: i, size: o, maxW: s } = this.textAnchor(t, r);
    r.font = `bold ${o}px sans-serif`;
    const c = gs((d) => Ui(r, d), t.text, s);
    let l = 0;
    for (const d of c) l = Math.max(l, Ui(r, d));
    const u = o * 1.25, a = Math.min(Math.max(o, l), Math.max(1, this.canvas.width - n)), h = Math.min(Math.max(u, c.length * u), Math.max(1, this.canvas.height - i));
    return { x: n, y: i, w: a, h };
  }
  async save() {
    const t = this.canvas.toDataURL("image/png");
    return t.length > 5 * 1024 * 1024 ? this.canvas.toDataURL("image/jpeg", 0.85) : t;
  }
}
function xy(e) {
  if (!Array.isArray(e)) return [];
  const t = [];
  for (const r of e)
    r && r.type === "text" && typeof r.text == "string" && r.text.trim() && t.push(r.text.trim());
  return t;
}
async function Sy(e, t, r, n) {
  return !e || !e.startsWith("data:image/") ? e || "" : !Array.isArray(t) || t.length === 0 || typeof document > "u" || typeof Image > "u" ? e : new Promise((i) => {
    try {
      const o = new Image();
      o.onload = () => {
        try {
          const s = o.naturalWidth || r || 1, c = o.naturalHeight || n || 1, l = document.createElement("canvas");
          l.width = s, l.height = c;
          const u = l.getContext("2d");
          if (!u) {
            i(e);
            return;
          }
          const a = new za(l, e);
          t.forEach((h) => a.shapes.push({ ...h })), u.drawImage(o, 0, 0), a.redraw(), a.save().then((h) => {
            i(h || e);
          }).catch(() => {
            try {
              i(l.toDataURL("image/png") || e);
            } catch {
              i(e);
            }
          });
        } catch {
          i(e);
        }
      }, o.onerror = () => i(e), o.src = e;
    } catch {
      i(e);
    }
  });
}
async function Ey(e, t, r) {
  const n = t.backendUrl ? t : { ...t, backendUrl: Ep }, i = {
    type: e.type,
    description: e.description,
    context: e.context,
    screenshots: e.screenshots,
    settings: n,
    ...e.projectId ? { projectId: e.projectId } : {},
    // KLA-729: forward the full evidence set so the backend integration reaches widget parity. All optional —
    // absent fields are simply undefined on IntegrationConfig and the serializer skips them.
    title: e.title,
    kind: e.kind,
    files: e.files,
    fileRefs: e.fileRefs,
    recordings: e.recordings,
    reporter: e.reporter,
    clientInfo: e.clientInfo,
    annotations: e.annotations,
    reporterEmail: e.reporterEmail,
    referrer: e.referrer,
    screenshotThumbs: e.screenshotThumbs,
    replayEvents: e.replayEvents
  };
  if (!r.backend)
    throw new Error("No backend handler: cannot submit report (client-direct mode removed — KLA-720)");
  return r.backend(i);
}
const Cy = 50, My = 2e3, Ry = 1e3, Ay = 500, Gc = /^(?:token|access_token|refresh_token|api[_-]?key|apikey|key|secret|password|passwd|pwd|auth|authorization|session|sid|jwt|code|otp)$/i;
function Bi(e, t) {
  e.push(t), e.length > Cy && e.shift();
}
function Qa(e, t) {
  return e.length <= t ? e : e.slice(0, t) + "…[truncated]";
}
function bs(e) {
  let t = String(e || "");
  try {
    const r = new URL(t, typeof location < "u" ? location.href : "http://localhost");
    let n = !1;
    r.searchParams.forEach((i, o) => {
      Gc.test(o) && (r.searchParams.set(o, "REDACTED"), n = !0);
    }), n && (t = r.toString());
  } catch {
    t = t.replace(/([?&])([^=&]+)=([^&]*)/g, (r, n, i, o) => Gc.test(i) ? `${n}${i}=REDACTED` : r);
  }
  return Qa(t, Ry);
}
function Ty(e) {
  if (typeof e == "string") return e;
  if (e instanceof Error) return e.message;
  try {
    return Qa(JSON.stringify(e), Ay);
  } catch {
    return String(e);
  }
}
function Ly(e, t = {}) {
  const r = {
    pageUrl: window.location.href,
    userAgent: navigator.userAgent,
    screenSize: `${window.screen.width}x${window.screen.height}`,
    viewportSize: `${window.innerWidth}x${window.innerHeight}`,
    consoleErrors: [...e.consoleErrors],
    networkFailures: [...e.networkFailures]
  };
  return t.identity && Object.keys(t.identity).length && (r.identity = t.identity), t.metadata && Object.keys(t.metadata).length && (r.metadata = t.metadata), r;
}
function _y(e, t = {}) {
  if (typeof window > "u") return e;
  const r = window;
  if (r.__klavityCaptureInstalled) return e;
  r.__klavityCaptureInstalled = !0;
  const n = () => t.isContextValid ? t.isContextValid() : !0, i = (l, u, a) => {
    Bi(e.consoleErrors, { message: Qa(u, My), stack: a, timestamp: Date.now(), level: l });
  }, o = window.onerror;
  if (window.onerror = (l, u, a, h, d) => {
    var p;
    if (n()) {
      const g = String(l);
      i("error", g, d == null ? void 0 : d.stack), (p = t.onError) == null || p.call(t, g, d == null ? void 0 : d.stack);
    }
    return typeof o == "function" ? o.call(window, l, u, a, h, d) : !1;
  }, window.addEventListener("unhandledrejection", (l) => {
    var h;
    if (!n()) return;
    const u = l.reason, a = String((u == null ? void 0 : u.message) ?? u);
    i("error", a, u == null ? void 0 : u.stack), (h = t.onError) == null || h.call(t, a, u == null ? void 0 : u.stack);
  }), t.consoleLevels) {
    const l = ["log", "info", "warn", "error"];
    for (const u of l) {
      const a = console[u];
      typeof a == "function" && (console[u] = (...h) => {
        try {
          n() && i(u, h.map(Ty).join(" "));
        } catch {
        }
        return a.apply(console, h);
      });
    }
  }
  const s = window.fetch;
  window.fetch = async (...l) => {
    var d;
    if (!n()) return s(...l);
    const u = Date.now(), a = typeof l[0] == "string" ? l[0] : l[0] instanceof URL ? l[0].href : l[0].url, h = (typeof l[0] == "object" && l[0] && "method" in l[0] ? l[0].method : (d = l[1]) == null ? void 0 : d.method) || "GET";
    try {
      const p = await s(...l);
      return Bi(e.networkFailures, { url: bs(a), status: p.status, method: String(h).toUpperCase(), timestamp: u, durationMs: Date.now() - u }), p;
    } catch (p) {
      throw Bi(e.networkFailures, { url: bs(a), status: 0, method: String(h).toUpperCase(), timestamp: u, durationMs: Date.now() - u }), p;
    }
  };
  const c = window.XMLHttpRequest;
  if (c && c.prototype) {
    const l = c.prototype.open, u = c.prototype.send;
    c.prototype.open = function(a, h, ...d) {
      return this.__klav = { method: String(a || "GET").toUpperCase(), url: String(h || "") }, l.call(this, a, h, ...d);
    }, c.prototype.send = function(...a) {
      const h = this.__klav;
      if (h && n()) {
        const d = Date.now();
        this.addEventListener("loadend", () => {
          try {
            Bi(e.networkFailures, {
              url: bs(h.url),
              status: Number(this.status) || 0,
              method: h.method,
              timestamp: d,
              durationMs: Date.now() - d
            });
          } catch {
          }
        });
      }
      return u.apply(this, a);
    };
  }
  return e;
}
const Iy = ["light", "dark", "glass", "neon", "custom", "liquid"], Oy = ["hidden", "icon", "full", "custom"], Ny = ["lightbulb", "bug"], Py = ["full", "reportOnly", "off"], $y = /^#[0-9a-fA-F]{3,8}$/, zy = /^[\w \-,'"().]+$/, Jc = (e) => typeof e == "object" && e !== null, qi = (e) => typeof e == "string" && $y.test(e.trim()) ? e.trim() : void 0, Wi = (e, t) => typeof e == "string" && e.trim() ? e.trim().slice(0, t) : void 0, Dy = (e) => {
  if (typeof e != "string") return;
  const t = e.trim().slice(0, 120);
  return t && zy.test(t) ? t : void 0;
}, Zc = {
  // Default = the marketing home surface: warm cream paper with Klavity-purple and amber atmosphere.
  // The panel is intentionally not stark white; chips/inputs are only a step lighter for affordance.
  //
  // KD-157: these used to read through generic host-page variable names — e.g.
  // '--kl-accent': 'var(--accent, #6366f1)' — so the widget could auto-match Klavity's OWN dashboard
  // theme when dogfooded there (which happens to define matching --ink/--paper/--line tokens). But
  // CSS custom properties inherit straight through Shadow DOM boundaries (unlike everything else,
  // which Shadow DOM correctly isolates), so on any OTHER host page that happens to define its own
  // same-named variable for unrelated reasons, the widget silently inherited THAT instead. Confirmed
  // live on PX4's React login page: its shadcn/ui theme defines a global `--accent: oklch(0.968 0.007
  // 247.896)` (a near-white gray, shadcn's subtle hover tint) — so the widget's Bug button rendered
  // white text on a near-white background instead of Klavity's purple. Every one of Klavity's own
  // fallback defaults below already matches what Klavity's dashboard.html defines for light mode
  // (and dark mode already renders via the fully-literal 'dark' theme below, never touching this
  // object), so collapsing these to literals changes nothing for Klavity's own embed and removes the
  // collision risk for every third-party one.
  light: {
    "--kl-overlay": "rgba(28,22,40,.30)",
    "--kl-bg": "#f5f3ee",
    "--kl-fg": "#19140f",
    "--kl-muted": "#574f45",
    "--kl-border": "rgba(25,20,15,.12)",
    "--kl-chip": "#fffdf8",
    "--kl-input-bg": "#fffdf8",
    "--kl-accent": "#6366f1",
    "--kl-on-accent": "#fff",
    "--kl-accent2": "#d98324",
    "--kl-radius": "16px",
    "--kl-shadow": "0 24px 60px rgba(40,28,70,.18), 0 10px 30px rgba(99,102,241,.10)",
    "--kl-backdrop": "none"
  },
  dark: { "--kl-overlay": "rgba(0,0,0,.5)", "--kl-bg": "#1e1e2e", "--kl-fg": "#cdd6f4", "--kl-muted": "#a6adc8", "--kl-border": "#45475a", "--kl-chip": "#313244", "--kl-input-bg": "#181825", "--kl-accent": "#89b4fa", "--kl-on-accent": "#1e1e2e", "--kl-accent2": "#fab387", "--kl-radius": "12px", "--kl-shadow": "0 20px 60px rgba(0,0,0,.5)", "--kl-backdrop": "none" },
  glass: { "--kl-overlay": "rgba(10,10,18,.25)", "--kl-bg": "rgba(255,255,255,.14)", "--kl-fg": "#fff", "--kl-muted": "rgba(255,255,255,.7)", "--kl-border": "rgba(255,255,255,.28)", "--kl-chip": "rgba(255,255,255,.16)", "--kl-input-bg": "rgba(255,255,255,.10)", "--kl-accent": "rgba(255,255,255,.92)", "--kl-on-accent": "#15121d", "--kl-accent2": "rgba(255,255,255,.55)", "--kl-radius": "22px", "--kl-shadow": "0 24px 70px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.25)", "--kl-backdrop": "blur(22px) saturate(180%)" },
  neon: { "--kl-overlay": "rgba(8,4,20,.55)", "--kl-bg": "#0e0b1e", "--kl-fg": "#f4f0ff", "--kl-muted": "#a99fd6", "--kl-border": "#3a2d6b", "--kl-chip": "#1c1640", "--kl-input-bg": "#140f2c", "--kl-accent": "#ff2d95", "--kl-on-accent": "#fff", "--kl-accent2": "#15e0ff", "--kl-radius": "14px", "--kl-shadow": "0 0 0 1px rgba(255,45,149,.4), 0 24px 70px rgba(255,45,149,.25)", "--kl-backdrop": "none" },
  // 'liquid' on a real page can't do clone-refraction; render as frosted glass.
  liquid: { "--kl-overlay": "rgba(10,10,18,.25)", "--kl-bg": "rgba(255,255,255,.10)", "--kl-fg": "#fff", "--kl-muted": "rgba(255,255,255,.7)", "--kl-border": "rgba(255,255,255,.4)", "--kl-chip": "rgba(255,255,255,.16)", "--kl-input-bg": "rgba(255,255,255,.08)", "--kl-accent": "rgba(255,255,255,.92)", "--kl-on-accent": "#15121d", "--kl-accent2": "rgba(255,255,255,.55)", "--kl-radius": "22px", "--kl-shadow": "0 30px 90px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.5)", "--kl-backdrop": "blur(14px) saturate(170%)" }
};
function Qc(e) {
  let t = e.replace("#", "");
  t.length === 3 && (t = t.split("").map((s) => s + s).join(""));
  const r = parseInt(t.slice(0, 6), 16), n = r >> 16 & 255, i = r >> 8 & 255, o = r & 255;
  return 0.299 * n + 0.587 * i + 0.114 * o;
}
function Rp(e) {
  const t = Jc(e) ? e : {}, n = { theme: typeof t.theme == "string" && Iy.includes(t.theme) ? t.theme : "light" }, i = qi(t.primary), o = qi(t.secondary), s = qi(t.background), c = Wi(t.thankYou, 140), l = Dy(t.font);
  i && (n.primary = i), o && (n.secondary = o), s && (n.background = s), l && (n.font = l), c && (n.thankYou = c), typeof t.launcherMode == "string" && Oy.includes(t.launcherMode) && (n.launcherMode = t.launcherMode);
  const u = Wi(t.launcherText, 60);
  u && (n.launcherText = u);
  const a = qi(t.launcherIconColor);
  a && (n.launcherIconColor = a), typeof t.launcherIcon == "string" && Ny.includes(t.launcherIcon) && (n.launcherIcon = t.launcherIcon), typeof t.rightClickMode == "string" && Py.includes(t.rightClickMode) && (n.rightClickMode = t.rightClickMode), t.maskNumbers === !0 && (n.maskNumbers = !0), t.reportClarity === !0 ? n.reportClarity = !0 : t.reportClarity === !1 && (n.reportClarity = !1), t.preSubmitNudge === !1 ? n.preSubmitNudge = !1 : t.preSubmitNudge === !0 && (n.preSubmitNudge = !0), t.debug === !0 && (n.debug = !0), t.submitTargetToggle === !1 ? n.submitTargetToggle = !1 : t.submitTargetToggle === !0 && (n.submitTargetToggle = !0);
  const h = Wi(t.projectDisplayName, 60);
  h && (n.projectDisplayName = h);
  const d = Jc(t.agency_branding) ? t.agency_branding : {};
  (t.whiteLabel === !0 || d.whiteLabel === !0) && (n.whiteLabel = !0);
  const p = Wi(t.projectId, 200);
  return p && (n.projectId = p), (t.attributionMedium === "extension" || t.attributionMedium === "widget") && (n.attributionMedium = t.attributionMedium), n;
}
function Fy(e) {
  const t = Rp(e), r = t.theme === "custom" ? { ...Zc.light } : { ...Zc[t.theme] };
  if (t.theme === "custom" && (t.primary && (r["--kl-accent"] = t.primary), t.secondary && (r["--kl-accent2"] = t.secondary), t.background)) {
    r["--kl-bg"] = t.background;
    const i = Qc(t.background) < 140;
    r["--kl-fg"] = i ? "#f4f4f7" : "#1d1d24", r["--kl-muted"] = i ? "rgba(255,255,255,.6)" : "#706560", r["--kl-border"] = i ? "rgba(255,255,255,.16)" : "#e6e6ec", r["--kl-chip"] = i ? "rgba(255,255,255,.08)" : "#f4f4f7", r["--kl-input-bg"] = i ? "rgba(255,255,255,.05)" : "#fafafb";
  }
  return t.font && (r["--kl-font"] = t.font), t.theme === "dark" || t.theme === "neon" || t.theme === "glass" || t.theme === "liquid" || t.theme === "custom" && t.background && Qc(t.background) < 140, r["--kl-img-outline"] = "var(--kl-img-outline-val, color-mix(in srgb, var(--kl-fg) 10%, transparent))", r["--kl-glow"] = "radial-gradient(120% 80% at 50% -10%, color-mix(in srgb, var(--kl-accent) 12%, transparent), transparent 60%), radial-gradient(80% 60% at 100% 110%, color-mix(in srgb, var(--kl-accent2) 6%, transparent), transparent 60%)", `:host{${Object.entries(r).map(([i, o]) => `${i}:${o};`).join("")}}`;
}
function Uy(e, t = !1, r = !1) {
  if (!e) return "";
  let n = e;
  return n = n.replace(/\s*\b(?:new paragraph|next paragraph)\b\s*/gi, `

`), n = n.replace(/\s*\b(?:new line|next line)\b\s*/gi, `
`), n = n.replace(/\b(?:full stop|period)\b/gi, "."), n = n.replace(/\bquestion mark\b/gi, "?"), n = n.replace(/\b(?:exclamation mark|exclamation point)\b/gi, "!"), n = n.replace(/\bcomma\b/gi, ","), n = n.replace(/\bsemicolon\b/gi, ";"), n = n.replace(/\bcolon\b/gi, ":"), n = n.replace(/\s+([,.:;!?])/g, "$1"), n = n.replace(/([,.:;!?])[^\S\r\n]+/g, "$1 "), n = n.replace(/([,.:;!?])\1+/g, "$1"), n = n.replace(/([,.:;!?])([^\s\d\n,.:;!?])/g, "$1 $2"), n = n.replace(/\b(i)('m|'ve|'ll|'d)?\b/gi, (i, o, s) => "I" + (s ? s.toLowerCase() : "")), n = n.replace(/(^|[.!?\n]\s*)([a-z])/g, (i, o, s) => o + s.toUpperCase()), (r || t) && n.trim() && (n = n.trim(), r && !/[.!?:]$/.test(n) && (n += ".")), n;
}
function Hi(e, t) {
  if (!e) return t;
  if (!t) return e;
  const r = e.trimEnd(), n = t.trimStart();
  return r ? n ? r + " " + n : r : n;
}
function eu(e) {
  if (!e) return "";
  let t = e.trim();
  return t ? (t = Uy(t, !0, !0), t = t.replace(/^\s*([a-z])/, (r, n) => n.toUpperCase()), t = t.replace(/([.!?\n]\s*)([a-z])/g, (r, n, i) => n + i.toUpperCase()), /[.!?:]$/.test(t) || (t += "."), t) : "";
}
const vt = class vt {
  constructor() {
    this.onTranscript = (t) => {
    }, this.onError = (t, r) => {
    }, this.onStop = () => {
    }, this.onStatus = (t, r) => {
    }, this._recognition = null, this._timer = null, this._retryTimer = null, this._recording = !1, this._stopping = !1, this._stopFired = !1, this._showedReconnecting = !1, this._consecFailures = 0;
  }
  static isSupported() {
    return typeof window < "u" && !!(window.SpeechRecognition ?? window.webkitSpeechRecognition);
  }
  start() {
    this._recording || !vt.isSupported() || (this._recording = !0, this._stopping = !1, this._stopFired = !1, this._showedReconnecting = !1, this._consecFailures = 0, this._timer = setTimeout(() => this.stop(), vt.SESSION_MS), this._begin());
  }
  // Spin up a fresh SpeechRecognition instance. Called on start() and again on every auto-restart (a
  // silence timeout, an unexpected end, or a reconnect after a transient error) so a dropped backend
  // reconnects transparently while _recording stays true.
  _begin() {
    if (!this._recording) return;
    const t = window.SpeechRecognition ?? window.webkitSpeechRecognition, r = new t();
    this._recognition = r, r.continuous = !0, r.interimResults = !!this.onInterim, r.lang = typeof document < "u" && document.documentElement.lang || "en-US", r.onstart = () => {
      this._recovered();
    }, r.onresult = (n) => {
      var o;
      this._recovered();
      let i = "";
      for (let s = n.resultIndex; s < n.results.length; s++) {
        const c = n.results[s], l = ((o = c[0]) == null ? void 0 : o.transcript) || "";
        c.isFinal ? l && this.onTranscript(l) : i += l;
      }
      i && this.onInterim && this.onInterim(i);
    }, r.onerror = (n) => {
      if (this._stopping || !this._recording) return;
      const i = n == null ? void 0 : n.error;
      if (i && i in vt.TERMINAL_ERRORS) {
        this.onError(i, vt.TERMINAL_ERRORS[i]), this._teardown();
        return;
      }
      i && i !== "no-speech" && (this._consecFailures++, this._showedReconnecting || (this._showedReconnecting = !0, this.onStatus("retrying", "Reconnecting voice…")));
    }, r.onend = () => {
      if (this._recognition = null, this._stopping || !this._recording) {
        this._emitStop();
        return;
      }
      if (this._consecFailures > vt.MAX_CONSEC_FAILURES) {
        this.onError("network", "Voice disconnected — tap Voice to try again"), this._teardown();
        return;
      }
      const n = this._consecFailures === 0 ? vt.BENIGN_RESTART_MS : Math.min(vt.MAX_BACKOFF_MS, vt.BASE_BACKOFF_MS * 2 ** (this._consecFailures - 1));
      this._retryTimer = setTimeout(() => {
        this._retryTimer = null, this._begin();
      }, n);
    };
    try {
      r.start();
    } catch {
    }
  }
  // Recognition (re)connected — clear the consecutive-failure budget and any reconnecting status.
  _recovered() {
    this._consecFailures = 0, this._showedReconnecting && (this._showedReconnecting = !1, this.onStatus("idle", ""));
  }
  stop() {
    if (this._recording) {
      if (this._recording = !1, this._stopping = !0, this._clearTimers(), this._recognition)
        try {
          this._recognition.stop();
        } catch {
        }
      this._emitStop();
    }
  }
  // Tear down after an unrecoverable error (no user stop): release + notify exactly once.
  _teardown() {
    this._recording = !1, this._stopping = !0, this._clearTimers(), this._recognition = null, this._emitStop();
  }
  _emitStop() {
    this._stopFired || (this._stopFired = !0, this.onStop());
  }
  _clearTimers() {
    this._timer !== null && (clearTimeout(this._timer), this._timer = null), this._retryTimer !== null && (clearTimeout(this._retryTimer), this._retryTimer = null);
  }
};
vt.MAX_CONSEC_FAILURES = 6, vt.BASE_BACKOFF_MS = 400, vt.MAX_BACKOFF_MS = 8e3, vt.BENIGN_RESTART_MS = 250, vt.SESSION_MS = 18e4, vt.TERMINAL_ERRORS = {
  "not-allowed": "Microphone access was denied",
  "service-not-allowed": "Microphone access was denied",
  "audio-capture": "No microphone was found"
};
let ui = vt;
function By() {
  const t = globalThis.MediaRecorder;
  return {
    getUserMedia: (r) => navigator.mediaDevices.getUserMedia(r),
    MediaRecorder: t,
    isTypeSupported: (r) => !!(t && t.isTypeSupported && t.isTypeSupported(r)),
    setTimeout: (r, n) => setTimeout(r, n),
    clearTimeout: (r) => clearTimeout(r)
  };
}
const qy = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
function Ap(e) {
  for (const t of qy)
    if (e.isTypeSupported(t)) return t;
  return null;
}
const Bn = class Bn {
  constructor(t) {
    this.onTranscript = (r) => {
    }, this.onError = (r, n) => {
    }, this.onStatus = (r, n) => {
    }, this.onStop = () => {
    }, this.onUnavailable = () => {
    }, this._recording = !1, this._stream = null, this._recorder = null, this._chunks = [], this._segTimer = null, this._sessTimer = null, this._mime = null, this._firstSegment = !0, this._transcribe = t.transcribe, this._deps = { ...By(), ...t.deps || {} };
  }
  // Feature-detect: mic capture + MediaRecorder. False on iOS Safari / anywhere without MediaRecorder.
  static isSupported(t = {}) {
    const r = typeof navigator < "u" ? navigator.mediaDevices : void 0, n = !!(t.getUserMedia || r && typeof r.getUserMedia == "function"), i = t.MediaRecorder ?? globalThis.MediaRecorder;
    return n && typeof i < "u";
  }
  async start() {
    var r;
    if (this._recording) return;
    this._recording = !0, this._firstSegment = !0;
    let t;
    try {
      t = await this._deps.getUserMedia({ audio: { echoCancellation: !0, noiseSuppression: !0 } });
    } catch (n) {
      this._recording = !1;
      const i = (n == null ? void 0 : n.name) === "NotAllowedError" || (n == null ? void 0 : n.name) === "SecurityError";
      this.onError(i ? "not-allowed" : "mic-error", i ? "Microphone access was denied" : "Could not access the microphone"), this.onStop();
      return;
    }
    if (!this._recording) {
      try {
        (r = t == null ? void 0 : t.getTracks) == null || r.call(t).forEach((n) => {
          var i;
          return (i = n.stop) == null ? void 0 : i.call(n);
        });
      } catch {
      }
      return;
    }
    this._stream = t, this._mime = Ap(this._deps);
    try {
      this._recorder = this._mime ? new this._deps.MediaRecorder(this._stream, { mimeType: this._mime }) : new this._deps.MediaRecorder(this._stream);
    } catch {
      try {
        this._recorder = new this._deps.MediaRecorder(this._stream);
      } catch {
        this._teardown(!0), this.onError("mic-error", "Recording is not supported here");
        return;
      }
    }
    this._recorder.ondataavailable = (n) => {
      n != null && n.data && n.data.size && this._chunks.push(n.data);
    }, this._recorder.onstop = () => {
      this._flushSegment();
    }, this._sessTimer = this._deps.setTimeout(() => this.stop(), Bn.MAX_SESSION_MS), this._beginSegment();
  }
  _beginSegment() {
    if (!(!this._recording || !this._recorder)) {
      this._chunks = [];
      try {
        this._recorder.start();
      } catch {
      }
      this._segTimer = this._deps.setTimeout(() => {
        try {
          this._recorder && this._recorder.state !== "inactive" && this._recorder.stop();
        } catch {
        }
      }, Bn.SEGMENT_MS);
    }
  }
  async _flushSegment() {
    this._segTimer != null && (this._deps.clearTimeout(this._segTimer), this._segTimer = null);
    const t = this._chunks;
    this._chunks = [];
    const r = this._firstSegment;
    this._firstSegment = !1;
    const n = this._recording;
    if (t.length) {
      const i = new Blob(t, { type: (this._mime || "audio/webm").split(";")[0] });
      let o = null;
      try {
        o = await this._transcribe(i);
      } catch {
        o = null;
      }
      if (o === null) {
        if (r) {
          this._teardown(!1), this.onUnavailable();
          return;
        }
        this.onStatus("retrying", "Reconnecting dictation…");
      } else {
        this._firstSegment === !1 && this.onStatus("idle", "");
        const s = (o.text || "").trim();
        s && this.onTranscript(s);
      }
    }
    n && this._recording ? this._beginSegment() : this._teardown(!0);
  }
  stop() {
    if (!this._recording) return;
    this._recording = !1, this._segTimer != null && (this._deps.clearTimeout(this._segTimer), this._segTimer = null);
    let t = !1;
    try {
      this._recorder && this._recorder.state !== "inactive" && (this._recorder.stop(), t = !0);
    } catch {
    }
    t || this._teardown(!0);
  }
  _teardown(t) {
    var r, n;
    this._recording = !1, this._segTimer != null && (this._deps.clearTimeout(this._segTimer), this._segTimer = null), this._sessTimer != null && (this._deps.clearTimeout(this._sessTimer), this._sessTimer = null);
    try {
      (n = (r = this._stream) == null ? void 0 : r.getTracks) == null || n.call(r).forEach((i) => {
        var o;
        return (o = i.stop) == null ? void 0 : o.call(i);
      });
    } catch {
    }
    this._stream = null, this._recorder && (this._recorder.ondataavailable = null, this._recorder.onstop = null, this._recorder = null), t && this.onStop();
  }
};
Bn.SEGMENT_MS = 2500, Bn.MAX_SESSION_MS = 18e4;
let ho = Bn;
function Wy() {
  const e = globalThis, t = e.MediaRecorder;
  return {
    getUserMedia: (r) => navigator.mediaDevices.getUserMedia(r),
    MediaRecorder: t,
    isTypeSupported: (r) => !!(t && t.isTypeSupported && t.isTypeSupported(r)),
    WebSocket: e.WebSocket,
    setTimeout: (r, n) => setTimeout(r, n),
    clearTimeout: (r) => clearTimeout(r)
  };
}
const lt = class lt {
  constructor(t) {
    this.onTranscript = (r) => {
    }, this.onInterim = (r) => {
    }, this.onError = (r, n) => {
    }, this.onStatus = (r, n) => {
    }, this.onStop = () => {
    }, this.onUnavailable = () => {
    }, this._recording = !1, this._stream = null, this._recorder = null, this._ws = null, this._mime = null, this._connected = !1, this._everConnected = !1, this._connectTimer = null, this._sessTimer = null, this._reconnects = 0, this._stopped = !1, this._awaitingFinal = !1, this._graceTimer = null, this._flushFallbackTimer = null, this._torn = !1, this._statusShown = !1, this._stopFired = !1, this._url = t.url, this._deps = { ...Wy(), ...t.deps || {} };
  }
  // Feature-detect: WebSocket + MediaRecorder + getUserMedia. False on anything missing one.
  static isSupported(t = {}) {
    const r = globalThis, n = typeof navigator < "u" ? navigator.mediaDevices : void 0, i = !!(t.getUserMedia || n && typeof n.getUserMedia == "function"), o = t.MediaRecorder ?? r.MediaRecorder, s = t.WebSocket ?? r.WebSocket;
    return i && typeof o < "u" && typeof s < "u";
  }
  async start() {
    var r;
    if (this._recording) return;
    (this._awaitingFinal || this._ws || this._stream || this._recorder) && this._teardown(!1), this._recording = !0, this._stopped = !1, this._everConnected = !1, this._reconnects = 0, this._awaitingFinal = !1, this._torn = !1, this._stopFired = !1, this._graceTimer != null && (this._deps.clearTimeout(this._graceTimer), this._graceTimer = null), this._flushFallbackTimer != null && (this._deps.clearTimeout(this._flushFallbackTimer), this._flushFallbackTimer = null);
    let t;
    try {
      t = await this._deps.getUserMedia({ audio: { echoCancellation: !0, noiseSuppression: !0 } });
    } catch (n) {
      this._recording = !1;
      const i = (n == null ? void 0 : n.name) === "NotAllowedError" || (n == null ? void 0 : n.name) === "SecurityError";
      this.onError(i ? "not-allowed" : "mic-error", i ? "Microphone access was denied" : "Could not access the microphone"), this.onStop();
      return;
    }
    if (!this._recording) {
      try {
        (r = t == null ? void 0 : t.getTracks) == null || r.call(t).forEach((n) => {
          var i;
          return (i = n.stop) == null ? void 0 : i.call(n);
        });
      } catch {
      }
      return;
    }
    this._stream = t, this._mime = Ap(this._deps), this._sessTimer = this._deps.setTimeout(() => this.stop(), lt.MAX_SESSION_MS), this._openSocket();
  }
  _openSocket() {
    if (!this._recording) return;
    this._connected = !1;
    let t;
    try {
      t = new this._deps.WebSocket(this._url);
    } catch {
      this._onDrop();
      return;
    }
    this._ws = t;
    try {
      t.binaryType = "arraybuffer";
    } catch {
    }
    this._connectTimer = this._deps.setTimeout(() => {
      if (!this._connected)
        try {
          t.close();
        } catch {
          this._onDrop();
        }
    }, lt.CONNECT_TIMEOUT_MS), t.onopen = () => {
      this._startRecorder();
    }, t.onmessage = (r) => {
      let n = null;
      try {
        n = typeof r.data == "string" ? JSON.parse(r.data) : null;
      } catch {
        n = null;
      }
      if (n) {
        if (this._connected || (this._connected = !0, this._everConnected = !0, this._reconnects = 0, this._clearConnectTimer(), this._statusShown && (this._statusShown = !1, this.onStatus("idle", ""))), n.type === "interim")
          n.text && this.onInterim(n.text);
        else if (n.type === "final") {
          const i = (n.text || "").trim();
          i && this.onTranscript(i);
        } else if (n.type === "error" && n.fallback) {
          this._teardown(!1), this.onUnavailable();
          return;
        }
      }
    }, t.onerror = () => {
    }, t.onclose = () => {
      if (this._clearConnectTimer(), this._ws = null, this._stopped) {
        this._finishGrace();
        return;
      }
      this._onDrop();
    };
  }
  // A socket closed/failed. If we were mid-session and had connected at least once, reconnect with backoff;
  // if we never connected at all → onUnavailable so the host falls back to batch dictation.
  _onDrop() {
    if (this._stopped || !this._recording) {
      this._finishStop();
      return;
    }
    if (!this._everConnected) {
      this._teardown(!1), this.onUnavailable();
      return;
    }
    if (this._reconnects >= lt.MAX_RECONNECTS) {
      this.onError("network", "Voice disconnected — tap Voice to try again"), this._teardown(!0);
      return;
    }
    this._reconnects++, this._statusShown || (this._statusShown = !0, this.onStatus("retrying", "Reconnecting dictation…"));
    const t = Math.min(lt.MAX_BACKOFF_MS, lt.BASE_BACKOFF_MS * 2 ** (this._reconnects - 1));
    this._stopRecorder(), this._deps.setTimeout(() => {
      this._recording && this._openSocket();
    }, t);
  }
  _startRecorder() {
    if (!(!this._recording || !this._ws)) {
      if (this._recorder) {
        try {
          this._recorder.state === "inactive" && this._recorder.start(lt.TIMESLICE_MS);
        } catch {
        }
        return;
      }
      try {
        this._recorder = this._mime ? new this._deps.MediaRecorder(this._stream, { mimeType: this._mime }) : new this._deps.MediaRecorder(this._stream);
      } catch {
        try {
          this._recorder = new this._deps.MediaRecorder(this._stream);
        } catch {
          this._teardown(!0), this.onError("mic-error", "Recording is not supported here");
          return;
        }
      }
      this._recorder.ondataavailable = (t) => {
        const r = t == null ? void 0 : t.data;
        if (r && r.size && this._ws)
          try {
            this._ws.send(r);
          } catch {
          }
      };
      try {
        this._recorder.start(lt.TIMESLICE_MS);
      } catch {
      }
    }
  }
  _stopRecorder() {
    try {
      this._recorder && this._recorder.state !== "inactive" && this._recorder.stop();
    } catch {
    }
  }
  stop() {
    var n;
    if (!this._recording) {
      this._stopped || (this._stopped = !0);
      return;
    }
    this._recording = !1, this._stopped = !0;
    const t = this._ws;
    if (!!t && (t.readyState === 1 || t.readyState === void 0)) {
      let i = !1;
      const o = t, s = () => {
        if (!(i || this._torn || this._ws !== o)) {
          i = !0, this._flushFallbackTimer != null && (this._deps.clearTimeout(this._flushFallbackTimer), this._flushFallbackTimer = null);
          try {
            o.send(JSON.stringify({ type: "stop" }));
          } catch {
          }
          this._awaitingFinal = !0;
        }
      }, c = this._recorder;
      if (c && c.state !== "inactive") {
        try {
          c.onstop = () => s();
        } catch {
        }
        this._stopRecorder(), this._flushFallbackTimer = this._deps.setTimeout(s, lt.STOP_FLUSH_FALLBACK_MS);
      } else
        this._stopRecorder(), s();
      this._graceTimer = this._deps.setTimeout(() => this._finishGrace(), lt.STOP_GRACE_MS);
    } else {
      this._stopRecorder();
      try {
        (n = t == null ? void 0 : t.send) == null || n.call(t, JSON.stringify({ type: "stop" }));
      } catch {
      }
      this._teardown(!0);
    }
  }
  // KLA-774: end the post-Stop grace window (final arrived, socket closed, or timeout) and tear down once.
  _finishGrace() {
    this._graceTimer != null && (this._deps.clearTimeout(this._graceTimer), this._graceTimer = null), this._flushFallbackTimer != null && (this._deps.clearTimeout(this._flushFallbackTimer), this._flushFallbackTimer = null), this._awaitingFinal = !1, this._teardown(!0);
  }
  _teardown(t) {
    var r, n;
    if (this._torn) {
      t && this._finishStop();
      return;
    }
    this._torn = !0, this._graceTimer != null && (this._deps.clearTimeout(this._graceTimer), this._graceTimer = null), this._flushFallbackTimer != null && (this._deps.clearTimeout(this._flushFallbackTimer), this._flushFallbackTimer = null), this._awaitingFinal = !1, this._recording = !1, this._clearConnectTimer(), this._sessTimer != null && (this._deps.clearTimeout(this._sessTimer), this._sessTimer = null), this._stopRecorder(), this._recorder && (this._recorder.ondataavailable = null, this._recorder = null);
    try {
      (n = (r = this._stream) == null ? void 0 : r.getTracks) == null || n.call(r).forEach((i) => {
        var o;
        return (o = i.stop) == null ? void 0 : o.call(i);
      });
    } catch {
    }
    if (this._stream = null, this._ws) {
      try {
        this._ws.onclose = null, this._ws.onmessage = null, this._ws.onerror = null, this._ws.close();
      } catch {
      }
      this._ws = null;
    }
    t && this._finishStop();
  }
  _finishStop() {
    this._stopFired || (this._stopFired = !0, this.onStop());
  }
  _clearConnectTimer() {
    this._connectTimer != null && (this._deps.clearTimeout(this._connectTimer), this._connectTimer = null);
  }
};
lt.MAX_SESSION_MS = 18e4, lt.TIMESLICE_MS = 150, lt.CONNECT_TIMEOUT_MS = 4e3, lt.MAX_RECONNECTS = 3, lt.BASE_BACKOFF_MS = 500, lt.MAX_BACKOFF_MS = 4e3, lt.STOP_GRACE_MS = 2e3, lt.STOP_FLUSH_FALLBACK_MS = 1200;
let fo = lt;
function Hy(e) {
  return e.hasEndpoint && e.mediaRecorderSupported ? "server" : e.webSpeechSupported ? "webspeech" : "none";
}
function Xe(e) {
  try {
    e && e.parentNode && e.parentNode.removeChild(e);
  } catch {
  }
}
const jy = /* @__PURE__ */ new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA"]);
function Yy(e) {
  const t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, {
    acceptNode(i) {
      let o = i.parentElement;
      for (; o && o !== e; ) {
        if (jy.has(o.tagName)) return NodeFilter.FILTER_REJECT;
        o = o.parentElement;
      }
      return /\d/.test(i.textContent ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  }), r = [];
  let n;
  for (; n = t.nextNode(); ) r.push(n);
  return r;
}
function tu(e) {
  const t = [], r = window.innerWidth, n = window.innerHeight, i = (a) => !!(a.closest && a.closest("[data-klavity-ui], #klavity-widget-host")), o = (a, h) => {
    if (!h || typeof document.elementsFromPoint != "function") return !1;
    const d = Math.min(2, a.width / 4), p = Math.min(2, a.height / 4), g = [
      [a.left + a.width / 2, a.top + a.height / 2],
      [a.left + d, a.top + p],
      [a.left + a.width - d, a.top + p],
      [a.left + d, a.top + a.height - p],
      [a.left + a.width - d, a.top + a.height - p]
    ];
    for (const [f, y] of g) {
      if (f < 0 || y < 0 || f >= r || y >= n) return !1;
      let C = null;
      try {
        C = document.elementsFromPoint(f, y).find((w) => !i(w)) || null;
      } catch {
        return !1;
      }
      if (!C || C === h || h.contains(C) || C.contains(h)) return !1;
    }
    return !0;
  }, s = (a, h, d) => {
    !(a.width > 0 && a.height > 0) || o(a, d) || t.push(h ? { x: a.left, y: a.top, w: a.width, h: a.height, fixed: h } : { x: a.left, y: a.top, w: a.width, h: a.height });
  }, c = /* @__PURE__ */ new Map(), l = (a) => {
    if (!a || a === document.documentElement) return !1;
    const h = c.get(a);
    if (h !== void 0) return h;
    let d = !1;
    try {
      d = getComputedStyle(a).position === "fixed";
    } catch {
      d = !1;
    }
    return d || (d = l(a.parentElement)), c.set(a, d), d;
  };
  for (const a of Yy(e)) {
    const h = l(a.parentElement), d = a.textContent ?? "", p = /\d+/g;
    let g;
    for (; g = p.exec(d); )
      try {
        const f = document.createRange();
        f.setStart(a, g.index), f.setEnd(a, g.index + g[0].length);
        const y = f.getClientRects ? f.getClientRects() : null;
        if (y) for (let C = 0; C < y.length; C++) s(y[C], h, a.parentElement);
      } catch {
      }
  }
  e.querySelectorAll("input, select").forEach((a) => {
    /\d/.test(a.value) && s(a.getBoundingClientRect(), l(a), a);
  });
  const u = document.documentElement;
  return {
    rects: t,
    vw: window.innerWidth,
    vh: window.innerHeight,
    sx: window.scrollX || 0,
    sy: window.scrollY || 0,
    dw: Math.max(u.scrollWidth, window.innerWidth),
    dh: Math.max(u.scrollHeight, window.innerHeight)
  };
}
function ru(e, t, r, n) {
  if (!(t > 0 && r > 0)) return null;
  const i = (g, f) => f > 0 && Math.abs(g - f) / f < 0.04;
  let o, s, c, l = !1;
  const u = (n == null ? void 0 : n.kind) === "region" || (n == null ? void 0 : n.kind) === "element" ? n.rect : void 0, a = t / r, h = i(a, e.vw / e.vh);
  if (u && u.w > 0 && u.h > 0)
    o = t / u.w, s = u.x, c = u.y;
  else if ((n == null ? void 0 : n.kind) === "full")
    o = t / e.dw, s = -e.sx, c = -e.sy, l = !0;
  else if ((n == null ? void 0 : n.kind) === "viewport") {
    if (!h) return null;
    o = t / e.vw, s = 0, c = 0;
  } else if (i(a, e.dw / e.dh) && !h)
    o = t / e.dw, s = -e.sx, c = -e.sy, l = !0;
  else if (h)
    o = t / e.vw, s = 0, c = 0;
  else return null;
  const d = 2 * o, p = [];
  for (const g of e.rects) {
    const f = l && g.fixed ? { x: g.x - e.sx, y: g.y - e.sy, w: g.w, h: g.h } : g, y = Math.max(0, (f.x - s) * o - d), C = Math.max(0, (f.y - c) * o - d), w = Math.min(t, (f.x - s + f.w) * o + d), v = Math.min(r, (f.y - c + f.h) * o + d);
    w > y && v > C && p.push({ x: y, y: C, w: w - y, h: v - C });
  }
  return p;
}
function nu(e, t) {
  return new Promise((r) => {
    const n = new Image();
    n.onload = () => {
      try {
        const i = n.naturalWidth, o = n.naturalHeight, s = t(i, o);
        if (!s || !s.length) return r(null);
        const c = document.createElement("canvas");
        c.width = i, c.height = o;
        const l = c.getContext("2d");
        if (!l) return r(null);
        l.drawImage(n, 0, 0), l.fillStyle = "#111";
        for (const u of s) l.fillRect(u.x, u.y, u.w, u.h);
        r({ url: c.toDataURL("image/png"), rects: s });
      } catch {
        r(null);
      }
    }, n.onerror = () => r(null), n.src = e;
  });
}
const Tp = [
  "not working",
  "doesn't work",
  "does not work",
  "doesnt work",
  "broken",
  "pls fix",
  "please fix",
  "fix it",
  "help"
], Vy = /\b(when i|steps?|click|clicked|clicking|tap|tapped|then|go to|navigate|reload|refresh|press|select|enter)\b/i, Ky = /(https?:\/\/|\s\/[a-z0-9]|^\/[a-z0-9])/i, Xy = /\b(expected?|should|instead|supposed to|meant to|i wanted)\b/i, Gy = /* @__PURE__ */ new Set([
  "the",
  "a",
  "an",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "it",
  "its",
  "i",
  "im",
  "i'm",
  "and",
  "or",
  "to",
  "of",
  "my",
  "me",
  "this",
  "that",
  "but",
  "no",
  "not",
  "on",
  "in",
  "at",
  "so",
  "as",
  "do",
  "does",
  "did",
  "has",
  "have",
  "had",
  "with",
  "for",
  "you",
  "your",
  "we",
  "they",
  "he",
  "she",
  "from",
  "by"
]), Jy = { needs: "Needs detail", good: "Good", great: "Great" };
function Zy(e) {
  let t = e;
  for (const r of Tp) t = t.split(r).join(" ");
  return t;
}
function Qy(e) {
  const t = e.split(/[^a-z0-9]+/i).filter(Boolean);
  let r = 0;
  for (const n of t)
    n.length < 3 || Gy.has(n) || r++;
  return r;
}
function Lp(e) {
  const t = (e || "").trim(), r = t.toLowerCase(), n = Zy(r), i = Qy(n), o = t.length > 0 && Tp.some((d) => r.includes(d)) && i < 3, s = i >= 3 && t.length >= 12, c = Xy.test(r), l = Vy.test(r) || Ky.test(t), u = { problem: s, expected: c, repro: l }, a = (s ? 1 : 0) + (c ? 1 : 0) + (l ? 1 : 0), h = a >= 3 ? "great" : a === 2 ? "good" : "needs";
  return { score: a, coverage: u, level: h, label: Jy[h], vague: o };
}
function eb(e) {
  const t = (e || "").trim();
  return t.length <= 15 ? !1 : Lp(t).level !== "great";
}
const tb = [
  "screenshot",
  "screen shot",
  "screengrab",
  "screen grab",
  "snip",
  "url",
  "link to the page",
  "page link",
  "web address",
  "address bar",
  "browser name",
  "browser version",
  "which browser",
  "what browser",
  "your browser",
  "user agent",
  "user-agent",
  "operating system",
  "os version",
  "which os",
  "what os",
  "device type",
  "screen size",
  "window size",
  "viewport size",
  "resolution"
];
function rb(e) {
  const t = (e || "").toLowerCase();
  return t ? tb.some((r) => t.includes(r)) : !1;
}
const ks = 8, nb = 1500, iu = "klavity_walk";
function ou(e) {
  try {
    e ? sessionStorage.setItem(iu, "1") : sessionStorage.removeItem(iu);
  } catch {
  }
}
const ib = ':host{all:initial}*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}.bar{position:fixed;right:20px;top:50%;transform:translateY(-50%);width:210px;pointer-events:auto;background:#fff;color:#19140f;border:1px solid #e0ddf2;border-radius:14px;box-shadow:0 12px 40px rgba(28,22,40,.28);padding:14px;display:flex;flex-direction:column;gap:9px}.t{font-size:14px;font-weight:700}.s{font-size:12px;color:#574f45;line-height:1.4}button{border-radius:9px;padding:9px 12px;font-size:13.5px;font-weight:600;cursor:pointer;border:1px solid #d8d4ea;background:#fff;color:#19140f}button:focus-visible,textarea:focus-visible{outline:2px solid #4f46e5;outline-offset:2px}button:disabled{opacity:.5;cursor:default}.p{background:#4f46e5;border-color:#4f46e5;color:#fff}.row{display:flex;gap:8px}.row button{flex:1}.dim{position:fixed;inset:0;pointer-events:auto;background:rgba(10,8,14,.45);display:grid;place-items:center}.box{width:440px;max-width:92vw;background:#fff;color:#19140f;border-radius:14px;box-shadow:0 20px 60px rgba(28,22,40,.32);padding:16px;display:flex;flex-direction:column;gap:10px}.box img{width:100%;max-height:210px;object-fit:contain;background:#f1f0f7;border:1px solid #e0ddf2;border-radius:9px}textarea{width:100%;min-height:84px;resize:vertical;border:1px solid #c9c4e0;border-radius:9px;padding:10px;font-size:14px;color:#19140f;background:#fff}';
function ob(e) {
  const t = (e.initial || []).slice(0, ks), r = document.createElement("div");
  r.setAttribute("data-klavity-ui", "walkthrough"), r.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none";
  const n = r.attachShadow({ mode: "open" });
  n.innerHTML = `<style>${ib}</style><div id="ui"></div>`;
  const i = n.getElementById("ui"), o = (f) => n.getElementById(f);
  for (const f of ["keydown", "keyup", "keypress"]) r.addEventListener(f, (y) => y.stopPropagation());
  let s = !1, c;
  const l = new Promise((f) => {
    c = f;
  }), u = (f) => {
    s || (s = !0, ou(!1), Xe(r), c(f));
  }, a = () => {
    var f;
    try {
      (f = e.onChange) == null || f.call(e, t.slice());
    } catch {
    }
  }, h = (f) => `${f} issue${f === 1 ? "" : "s"}`;
  function d() {
    const f = t.length, y = f >= ks;
    i.innerHTML = `<div class="bar" role="region" aria-label="Walkthrough"><div class="t" id="count" role="status">${f ? `${h(f)} marked` : "Walkthrough"}</div><div class="s">${y ? `That's the limit of ${ks}. Finish to review them.` : "Use your app as normal. Mark each problem you find."}</div><button class="p" id="mark"${y ? " disabled" : ""}>Mark issue</button><div class="row"><button id="finish"${f ? "" : " disabled"}>Finish</button><button id="cancel">Cancel</button></div></div>`, o("mark").onclick = () => {
      g();
    }, o("finish").onclick = () => u(t.slice()), o("cancel").onclick = () => {
      t.length ? p() : u(null);
    };
  }
  function p() {
    i.innerHTML = `<div class="bar" role="alertdialog" aria-label="Cancel walkthrough"><div class="t">Discard ${h(t.length)}?</div><div class="s">The pictures and notes you marked will be deleted.</div><div class="row"><button class="p" id="keep">Keep</button><button id="discard">Discard</button></div></div>`, o("keep").onclick = d, o("discard").onclick = () => u(null), o("keep").focus();
  }
  async function g() {
    const f = location.href;
    r.style.display = "none";
    let y = null;
    try {
      y = await e.capture();
    } catch {
      y = null;
    }
    if (s) return;
    r.style.display = "", i.innerHTML = `<div class="dim"><div class="box" role="dialog" aria-modal="true" aria-label="Describe this issue"><div class="t">What's wrong here?</div><div id="pic"></div><textarea id="note" maxlength="${nb}" aria-label="Describe the issue" placeholder="For example: the total doesn't match the rows"></textarea><div class="row"><button id="back">Cancel</button><button class="p" id="save" disabled>Add issue</button></div></div></div>`;
    const C = o("pic");
    if (y) {
      const S = document.createElement("img");
      S.alt = "Picture of the page", S.src = y, C.appendChild(S);
    } else
      C.className = "s", C.textContent = "This page couldn't be pictured. Your note will still be saved.";
    const w = o("note"), v = o("save"), T = () => {
      const S = w.value.trim();
      S && (t.push({ id: `wk_${Date.now().toString(36)}_${t.length}`, note: S, shot: y, pageUrl: f }), a(), d());
    };
    w.oninput = () => {
      v.disabled = !w.value.trim();
    }, w.onkeydown = (S) => {
      S.key === "Escape" ? (S.preventDefault(), d()) : S.key === "Enter" && (S.ctrlKey || S.metaKey) && (S.preventDefault(), T());
    }, v.onclick = T, o("back").onclick = d, w.focus();
  }
  return ou(!0), document.body.appendChild(r), d(), a(), { done: l, dispose: () => {
    s || (s = !0, Xe(r));
  } };
}
function _p(e) {
  if (e && typeof e == "string") return e;
  try {
    const t = typeof window < "u" ? window.location : void 0, r = t && t.hostname;
    if (typeof r == "string" && r) return r;
  } catch {
  }
  try {
    const t = typeof document < "u" ? document.referrer : "";
    if (typeof t == "string" && t) {
      const r = new URL(t).hostname;
      if (r) return r;
    }
  } catch {
  }
  return "widget";
}
function Ip(e, t) {
  let r;
  try {
    r = new URL(e);
  } catch {
    return e;
  }
  const n = [
    ["utm_source", _p(t.source)],
    ["utm_medium", t.medium || "widget"],
    ["utm_campaign", t.campaign]
  ];
  t.ref && n.push(["utm_content", t.ref]);
  try {
    for (const [i, o] of n)
      o && !r.searchParams.has(i) && r.searchParams.set(i, o);
    return r.toString();
  } catch {
    return e;
  }
}
const sb = 100 * 1024 * 1024, ab = 8 * 1024 * 1024, lb = 110 * 1024 * 1024, su = 5 * 1024 * 1024 * 1024, cb = /\.(mp4|m4v|mov|webm|avi|mkv|ogv|3gp)$/i;
function ub(e) {
  return /^video\//i.test(e.type || "") ? !0 : (!e.type || e.type === "application/octet-stream") && cb.test(e.name || "");
}
function Op(e) {
  return e.size > (ub(e) ? sb : ab);
}
function db(e) {
  const t = [], r = [];
  for (const i of e || []) (Op(i) ? r : t).push(i);
  let n = t.reduce((i, o) => i + o.size, 0);
  for (; n > lb && t.length; ) {
    let i = 0;
    for (let s = 1; s < t.length; s++) t[s].size > t[i].size && (i = s);
    const [o] = t.splice(i, 1);
    n -= o.size, r.push(o);
  }
  return { inline: t, large: r };
}
function pb(e, t = {}, r = fetch) {
  const n = e.replace(/\/+$/, "");
  return async (i) => {
    const o = i.query ? "?" + new URLSearchParams(i.query).toString() : "", s = {};
    !t.firstParty && t.token && (s.authorization = "Bearer " + t.token);
    let c;
    i.bytes ? (s["content-type"] = "application/octet-stream", c = i.bytes) : i.json !== void 0 && (s["content-type"] = "application/json", c = JSON.stringify(i.json));
    const l = await r(n + i.path + o, { method: "POST", headers: s, body: c, ...t.firstParty ? { credentials: "include" } : {} });
    return { status: l.status, text: await l.text().catch(() => "") };
  };
}
class ci extends Error {
  constructor(t, r) {
    super(t), this.name = "LargeUploadError", this.retryable = r;
  }
}
function vs(e) {
  try {
    return JSON.parse(e.trim() || "{}");
  } catch {
    return {};
  }
}
const hb = (e) => new Promise((t) => setTimeout(t, e)), ji = [1e3, 2e3, 4e3, 8e3, 15e3, 3e4];
async function fb(e) {
  var t;
  if (e.blob) return e.blob;
  if (e.dataUrl) {
    const r = e.dataUrl.indexOf(","), n = e.dataUrl.slice(0, r), i = e.dataUrl.slice(r + 1), o = e.type || ((t = /data:([^;,]+)/.exec(n)) == null ? void 0 : t[1]) || "application/octet-stream";
    if (/;base64/i.test(n)) {
      const s = atob(i), c = new Uint8Array(s.length);
      for (let l = 0; l < s.length; l++) c[l] = s.charCodeAt(l);
      return new Blob([c], { type: o });
    }
    return new Blob([decodeURIComponent(i)], { type: o });
  }
  throw new ci(`"${e.name}" has no data to upload.`, !1);
}
async function mb(e, t, r = {}) {
  var g;
  const n = r.sleep ?? hb, i = await fb(t), o = i.size, s = t.type || i.type || "application/octet-stream", c = async (f, y = [200]) => {
    let C = "";
    for (let w = 0; ; w++) {
      let v = null;
      try {
        v = await e(f);
      } catch (T) {
        C = String((T == null ? void 0 : T.message) || T);
      }
      if (v) {
        if (y.includes(v.status)) return v;
        const T = vs(v.text).error;
        if (!(v.status === 0 || v.status === 429 || v.status >= 500)) throw new ci(T || `Upload of "${t.name}" failed (${v.status}).`, v.status === 410);
        C = T || `HTTP ${v.status}`;
      }
      if (w >= ji.length) throw new ci(`Couldn't upload "${t.name}" — check your connection and try again. (${C})`, !0);
      await n(ji[w]);
    }
  }, l = vs((await c({ path: "/api/uploads/start", json: { project_id: r.projectId || "", filename: t.name, content_type: s, size: o } })).text), u = String(l.token || ""), a = Number(l.chunk_bytes), h = Number(l.chunks);
  if (!u || !(a > 0) || !(h > 0)) throw new ci(`Upload of "${t.name}" could not start.`, !0);
  let d = 0;
  const p = async (f) => {
    const y = new Uint8Array(await i.slice(f * a, Math.min(o, (f + 1) * a)).arrayBuffer());
    return await c({ path: "/api/uploads/chunk", query: { token: u, n: String(f) }, bytes: y }), y.byteLength;
  };
  for (let f = 0; f < h; f++) {
    d += await p(f);
    try {
      (g = r.onProgress) == null || g.call(r, d, o);
    } catch {
    }
  }
  for (let f = 0; f < 4; f++) {
    const y = await c({ path: "/api/uploads/complete", json: { token: u } }, [200, 409]), C = vs(y.text);
    if (y.status === 200 && typeof C.ref == "string" && C.ref) return C.ref;
    if (y.status === 409 && Array.isArray(C.missing) && C.missing.length) {
      for (const w of C.missing) Number.isInteger(w) && w >= 0 && w < h && await p(w);
      continue;
    }
    await n(ji[Math.min(f, ji.length - 1)]);
  }
  throw new ci(`Couldn't finish uploading "${t.name}". Please try again.`, !0);
}
async function gb(e, t, r = {}) {
  const { inline: n, large: i } = db(e);
  if (!i.length) return { inline: e ? e.slice() : [], refs: [] };
  const o = i.reduce((l, u) => l + u.size, 0);
  let s = 0;
  const c = [];
  for (const l of i)
    c.push(await mb(t, l, { ...r, onProgress: (u) => {
      var a;
      return (a = r.onProgress) == null ? void 0 : a.call(r, s + u, o);
    } })), s += l.size;
  return { inline: n, refs: c };
}
const yb = 1, bb = 6, kb = 1.08;
function vb(e, t = yb, r = bb) {
  return Number.isFinite(e) ? Math.min(r, Math.max(t, e)) : t;
}
function wb(e, t = kb) {
  return e < 0 ? t : 1 / t;
}
function xb(e) {
  return e ? "transform .1s ease-out" : "transform .34s cubic-bezier(.22,1.24,.32,1)";
}
function Np(e, t) {
  return t > 0 ? e.width / t : 1;
}
function Sb(e, t, r, n, i, o) {
  const s = (e - r.left - o.panX) / n, c = (t - r.top - o.panY) / n;
  return { panX: e - r.left - i * s, panY: t - r.top - i * c };
}
function Eb(e, t, r, n, i, o) {
  const s = Np(t, i) * n, c = (p) => Math.min(i, Math.max(0, p)), l = (p) => Math.min(o, Math.max(0, p)), u = s > 0 ? c((e.left - t.left - r.panX) / s) : 0, a = s > 0 ? c((e.right - t.left - r.panX) / s) : i, h = s > 0 ? l((e.top - t.top - r.panY) / s) : 0, d = s > 0 ? l((e.bottom - t.top - r.panY) / s) : o;
  return { x: u, y: h, w: Math.max(0, a - u), h: Math.max(0, d - h) };
}
function Cb(e, t, r, n, i, o) {
  const s = r > 0 ? e / r * i : 0, c = n > 0 ? t / n * o : 0;
  return { ix: Math.min(i, Math.max(0, s)), iy: Math.min(o, Math.max(0, c)) };
}
function Mb(e, t, r, n, i, o) {
  const s = Np(n, o) * i, c = (r.left + r.right) / 2, l = (r.top + r.bottom) / 2;
  return { panX: c - n.left - s * e, panY: l - n.top - s * t };
}
function Rb(e) {
  return Ip("https://klavity.in", {
    campaign: "powered-by",
    medium: "annotation-editor",
    source: "snap-widget",
    // utm_content = the customer project id, or (when we don't have one) the embedding host, so we can still
    // see who clicked.
    ref: e || _p()
  });
}
function Ab(e) {
  const t = e;
  if (!t || typeof t.tagName != "string") return !1;
  const r = t.tagName;
  if (r === "INPUT" || r === "TEXTAREA" || r === "SELECT" || t.isContentEditable === !0) return !0;
  if (typeof t.closest == "function") {
    const n = t.closest("[contenteditable]");
    if (n && (n.getAttribute("contenteditable") || "").toLowerCase() !== "false") return !0;
  }
  return !1;
}
function Tb(e, t, r) {
  return e.map((n) => {
    switch (n.type) {
      case "pen":
        return { ...n, points: n.points.map((i) => ({ x: i.x + t, y: i.y + r })) };
      case "rect":
        return { ...n, x: n.x + t, y: n.y + r };
      case "circle":
        return { ...n, x: n.x + t, y: n.y + r };
      case "count":
        return { ...n, x: n.x + t, y: n.y + r };
      case "text":
        return { ...n, x: n.x + t, y: n.y + r };
      case "arrow":
        return { ...n, x1: n.x1 + t, y1: n.y1 + r, x2: n.x2 + t, y2: n.y2 + r };
      case "line":
        return { ...n, x1: n.x1 + t, y1: n.y1 + r, x2: n.x2 + t, y2: n.y2 + r };
    }
  });
}
function Ne(e) {
  return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function au(e) {
  let t = Ne(String(e ?? ""));
  return t = t.replace(/`([^`\n]+)`/g, (r, n) => `<span class="kl-mk">\`</span><code>${n}</code><span class="kl-mk">\`</span>`), t = t.replace(/\*([^*\n]+)\*/g, (r, n) => `<span class="kl-mk">*</span><b>${n}</b><span class="kl-mk">*</span>`), t = t.replace(/_([^_\n]+)_/g, (r, n) => `<span class="kl-mk">_</span><i>${n}</i><span class="kl-mk">_</span>`), t = t.replace(/~([^~\n]+)~/g, (r, n) => `<span class="kl-mk">~</span><s>${n}</s><span class="kl-mk">~</span>`), t = t.replace(/\n/g, "<br>"), t;
}
function ws(e) {
  let t = "";
  const r = (n) => {
    for (const i of Array.from(n.childNodes))
      if (i.nodeType === 3)
        t += i.textContent || "";
      else if (i.nodeName === "BR")
        t += `
`;
      else if (i.nodeType === 1) {
        const o = i;
        /^(DIV|P)$/.test(o.nodeName) && t && !t.endsWith(`
`) && (t += `
`), r(o);
      }
  };
  return r(e), t;
}
const Da = [
  { label: "High", priority: "P1", severity: "C1" },
  { label: "Medium", priority: "P2", severity: "C2" },
  { label: "Low", priority: "P3", severity: "C3" }
];
function Lb(e) {
  var t;
  return ((t = Da.find((r) => r.priority === String(e || "").toUpperCase())) == null ? void 0 : t.label) || "";
}
function _b(e) {
  const t = (s) => {
    const c = /^\s*(?:(\d+):)?(\d{1,2}):(\d{2})\s*$/.exec(s) || /^\s*()(\d+)\s*$/.exec(s);
    return c ? c[3] === void 0 ? Number(c[2]) : Number(c[1] || 0) * 3600 + Number(c[2]) * 60 + Number(c[3]) : null;
  }, [r, n] = String(e || "").split(/\s*[–—-]\s*/), i = r ? t(r) : null, o = n ? t(n) : null;
  return { startSec: i, endSec: i != null && o != null && o <= i ? null : o };
}
function Ib(e, t) {
  const r = String(e || "").split(`
`).map((n) => n.replace(/\*/g, "").trim()).filter(Boolean);
  return r.length && r[0] === String(t || "").trim() && r.shift(), r.join(" ").replace(/\s+/g, " ").trim();
}
function Pp(e, t, r = 960, n = 6e3) {
  return new Promise((i) => {
    let o = !1;
    const s = document.createElement("video"), c = (u) => {
      if (!o) {
        o = !0, clearTimeout(l);
        try {
          s.removeAttribute("src"), s.load();
        } catch {
        }
        i(u);
      }
    }, l = setTimeout(() => c(null), n);
    s.muted = !0, s.preload = "auto", s.setAttribute("playsinline", ""), s.onerror = () => c(null), s.onloadedmetadata = () => {
      const u = isFinite(s.duration) && s.duration > 0 ? s.duration : t + 1;
      try {
        s.currentTime = Math.max(0, Math.min(t, u - 0.1));
      } catch {
        c(null);
      }
    }, s.onseeked = () => {
      try {
        const u = s.videoWidth, a = s.videoHeight;
        if (!u || !a) return c(null);
        const h = Math.min(1, r / u), d = document.createElement("canvas");
        d.width = Math.round(u * h), d.height = Math.round(a * h);
        const p = d.getContext("2d");
        if (!p) return c(null);
        p.drawImage(s, 0, 0, d.width, d.height), c(d.toDataURL("image/jpeg", 0.82));
      } catch {
        c(null);
      }
    };
    try {
      s.src = e;
    } catch {
      c(null);
    }
  });
}
const Ob = 8;
function Nb(e, t = Ob) {
  const r = Number(e);
  if (!isFinite(r) || r <= 0) return [];
  const n = Math.max(2, Math.min(t, Math.ceil(r / 10)));
  return Array.from({ length: n }, (i, o) => Math.round((o + 0.5) * r / n * 10) / 10);
}
async function Pb(e, t) {
  const r = [];
  for (const n of Nb(t)) {
    const i = await Pp(e, n, 768, 4e3);
    if (!i) break;
    r.push({ atSec: n, dataUrl: i });
  }
  return r;
}
function lu(e) {
  const t = Array.isArray(e.stepsToReproduce) ? e.stepsToReproduce : [];
  return !e.actualResult && !e.expectedResult && !t.length ? String(e.description || "").trim() : $p({
    summary: String(e.title || "").trim(),
    actualResult: e.actualResult || "",
    expectedResult: e.expectedResult || "",
    stepsToReproduce: t,
    suggestedSeverity: e.suggestedSeverity || "",
    suggestedPriority: e.suggestedPriority || ""
  });
}
function Fa(e, t) {
  const r = (o) => `${Math.floor(o / 60)}:${String(Math.floor(o % 60)).padStart(2, "0")}`, n = typeof e == "number" && isFinite(e) && e >= 0 ? e : null, i = typeof t == "number" && isFinite(t) && t >= 0 ? t : null;
  return n == null ? i == null ? "" : r(i) : i == null || i <= n ? r(n) : `${r(n)}–${r(i)}`;
}
function cu(e, t) {
  const r = String(e.description || "").trim(), n = String(t.reporterNote || "").trim(), i = Fa(e.startSec, e.endSec), o = i ? ` — this issue is at ${i} of the attached recording` : "";
  if (t.primary) {
    const c = n && n !== r ? `${r}

Reporter note:
${n}` : r;
    return o ? `${c}

—
Split from a Record me walkthrough${o}.` : c;
  }
  const s = t.videoKey ? `${t.videoKey}${t.videoTitle ? ` (“${t.videoTitle}”)` : ""}` : t.videoTitle ? `“${t.videoTitle}”` : "";
  return `${r}

—
Split from a Record me walkthrough${o}.${s ? ` Related: ${s}.` : ""}`;
}
function $p(e) {
  const t = [];
  e.summary && t.push(`*${e.summary}*`);
  const r = [];
  if (e.actualResult && r.push(`*Actual:* ${e.actualResult}`), e.expectedResult && r.push(`*Expected:* ${e.expectedResult}`), r.length && t.push(r.join(`
`)), e.stepsToReproduce && e.stepsToReproduce.length) {
    const n = e.stepsToReproduce.map((i, o) => `${o + 1}. ${i}`).join(`
`);
    t.push(`*Steps to reproduce:*
${n}`);
  }
  return (e.suggestedSeverity || e.suggestedPriority) && t.push(`*Severity: ${e.suggestedSeverity}* · Priority: ${e.suggestedPriority}`), t.join(`

`);
}
function $b(e) {
  const t = /^fb_([0-9a-f]{8})[0-9a-f-]+$/i.exec(e);
  return t ? "fb_" + t[1] : e;
}
const zb = /^[A-Za-z][A-Za-z0-9]{1,9}-\d+$/;
function Db(e) {
  if (!e) return "";
  try {
    const t = new URL(e);
    if (t.protocol !== "https:" && t.protocol !== "http:") return "";
    const r = t.pathname.split("/").filter(Boolean).pop() || "";
    return zb.test(r) ? r : "";
  } catch {
    return "";
  }
}
function xs(e, t) {
  return Db(t) || $b(e);
}
function Ss(e) {
  if (!e) return "";
  try {
    const t = new URL(e);
    return t.protocol === "https:" || t.protocol === "http:" ? t.href : "";
  } catch {
    return "";
  }
}
function Jt(e) {
  return typeof e == "string" ? { dataUrl: e } : { dataUrl: e.dataUrl, quality: e.quality, suggestSharp: e.suggestSharp, blank: e.blank };
}
function uu(e) {
  return e.screenCaptureDefault && typeof e.onCaptureSharp == "function" ? "screen" : typeof e.onCaptureViewport == "function" ? "viewport" : typeof e.onCaptureFull == "function" ? "full" : "none";
}
function Fb(e) {
  const t = e && typeof e == "object" && "name" in e ? String(e.name) : "";
  return t === "NotAllowedError" || t === "AbortError" || t === "NotFoundError" || t === "InvalidStateError";
}
const Ub = {
  "real-pixel": { label: "Sharp", iconName: "check-circle", degraded: !1 },
  rendered: { label: "Rendered", iconName: "image", degraded: !0 },
  wireframe: { label: "Wireframe", iconName: "triangle-alert", degraded: !0 }
};
function Ua(e) {
  return (e.type || "").toLowerCase().startsWith("video/") || /\.(mp4|m4v|mov|webm|avi|mkv|ogv|3gp)$/i.test(e.name || "");
}
function Bb(e) {
  var r, n;
  switch ((n = (r = /\.([a-z0-9]+)$/i.exec(e || "")) == null ? void 0 : r[1]) == null ? void 0 : n.toLowerCase()) {
    case "mp4":
    case "m4v":
      return "video/mp4";
    case "mov":
      return "video/quicktime";
    case "webm":
      return "video/webm";
    case "avi":
      return "video/x-msvideo";
    case "mkv":
      return "video/x-matroska";
    case "ogv":
      return "video/ogg";
    case "3gp":
      return "video/3gpp";
    default:
      return "";
  }
}
const qb = "image/*,.heic,.heif,video/*,.pdf,.log,.har,.txt,.json,.csv,.zip,.xml,.yml,.yaml", Wb = 100, Hb = Wb * 1024 * 1024;
function jb(e) {
  return (e.type || "").toLowerCase().startsWith("image/") || /\.(heic|heif|png|jpe?g|gif|webp|bmp|avif|svg)$/i.test(e.name || "");
}
function an(e) {
  return Ua(e) ? "video" : jb(e) ? "image" : "file";
}
function Yb(e, t) {
  if (e.size <= t.capBytes) return { overCap: !1 };
  const r = Math.round(t.capBytes / 1024 / 1024), n = t.role === "owner" || t.role === "admin" || t.role === "member", o = `${e.name ? `"${e.name}"` : "This file"} is over the ${r}MB limit on your plan.`, s = n ? { kind: "upgrade", label: "Request upgrade", url: t.upgradeUrl, reason: "storage_over_cap", hint: "or attach a smaller file" } : { kind: "ask-team", label: "Request upgrade", reason: "storage_over_cap", hint: "or attach a smaller file" };
  return { overCap: !0, message: o, cta: s };
}
function Yi(e) {
  return e == null || typeof e != "number" || !isFinite(e) ? null : Math.max(0, Math.min(100, Math.round(e)));
}
function Vb(e, t, r = {}) {
  var fc, mc, gc, yc, bc, kc, vc;
  const n = Rp(r);
  let i = !!n.maskNumbers;
  const o = document.createElement("div");
  o.setAttribute("data-klavity-ui", "composer"), o.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;";
  const s = o.attachShadow({ mode: "open" });
  document.body.appendChild(o);
  let c = [], l = !1, u = [], a = [], h = [], d = null, p = [], g = !1, f = !1, y = !1;
  const C = !!t.onMinimize, w = C ? 8 : 5, v = 3e4, T = 10 * 1024 * 1024, S = !!t.allowFileAttachments, E = 5, A = !!t.largeFileUploads && !(t.maxFileBytes && t.maxFileBytes > 0), O = t.maxFileBytes && t.maxFileBytes > 0 ? t.maxFileBytes : A ? su : Hb, D = t.reporterRole ?? "anon", $ = t.upgradeUrl, re = A ? su * E : Math.max(120 * 1024 * 1024, O + 20 * 1024 * 1024);
  let W = Array.isArray(t.initialFiles) ? t.initialFiles.filter(Boolean) : [], P = W.slice();
  const Pe = /* @__PURE__ */ new WeakMap(), Qe = () => typeof URL < "u" && typeof URL.createObjectURL == "function", ke = (m) => Pe.get(m) || m.dataUrl, ge = (m) => {
    const b = Pe.get(m);
    if (b) {
      try {
        URL.revokeObjectURL(b);
      } catch {
      }
      Pe.delete(m);
    }
  };
  for (const m of W)
    if (m.blob && Qe())
      try {
        Pe.set(m, URL.createObjectURL(m.blob));
      } catch {
      }
  let Le = null;
  const je = !!(t.allowRecording && t.onRecord), Be = je && !!t.onSplitRecording, ve = t.allowWalkthrough === !0 && !Be, et = ve || Be, F = Hy({
    hasEndpoint: !!t.onDictate,
    mediaRecorderSupported: ho.isSupported(),
    webSpeechSupported: ui.isSupported()
  }), ee = F !== "none", ae = 2;
  let ie = t.initialRecordings && Array.isArray(t.initialRecordings) ? [...t.initialRecordings] : [], ye = ie.map((m) => m.id || m.dataUrl).join("|");
  const Ce = t.issueTypes && t.issueTypes.length ? t.issueTypes : null, le = {}, mt = /* @__PURE__ */ new Map(), se = /* @__PURE__ */ new Map(), $e = /* @__PURE__ */ new Map(), Se = /* @__PURE__ */ new Map();
  let ze = 0, Ae = null;
  const _e = () => {
    const m = Object.keys(le);
    if (!m.length && !Ae) return null;
    const b = {};
    if (m.length) {
      const k = {};
      for (const x of m) k[x] = le[x];
      const M = le[0] ?? le[Number(m[0])] ?? {};
      Object.assign(b, M, { byIndex: k });
    }
    return Ae && (b.selector = Ae.selector, b.selectorText = Ae.text), b;
  };
  let Tt = e, We = 0, Ve = null, be = null, Ar = null, Tr = t.replayState === "attached", Kr = null, Xr = null, De = "idle", He = null, rt = null, tr = null, me = null, St = null, Dt = !1, ce = "", fe = 0, he = null, ot = !1, st = "", Lt = null, Ft = null, dt = null, Ut = null, Ke = !1;
  const Rl = [];
  function Al(m) {
    if (typeof window > "u") return;
    const b = () => {
      Ke || m();
    };
    window.addEventListener("beforeunload", b), window.addEventListener("pagehide", b), Rl.push(() => {
      window.removeEventListener("beforeunload", b), window.removeEventListener("pagehide", b);
    });
  }
  const Qh = 4e3, ef = 5e3, nt = {}, gt = {}, Gn = (m) => m ? JSON.parse(JSON.stringify(m)) : null, Gr = (m) => {
    var b;
    try {
      (b = t.onAnnotationsChanged) == null || b.call(t, m, Gn(le[m]));
    } catch {
    }
  }, tf = () => {
    const m = {};
    for (const b of Object.keys(le)) {
      const k = le[b];
      k && (m[Number(b)] = Gn(k));
    }
    return m;
  }, Jn = (m) => ({
    url: c[m],
    compressed: u[m],
    ann: Gn(le[m])
  }), _t = {}, Lr = (m) => {
    Uo(m, Jn(m));
  }, Uo = (m, b) => {
    (nt[m] ?? (nt[m] = [])).push(b), delete _t[m];
  }, Bo = (m, b) => {
    const k = i ? Se.get(b.url) : $e.get(b.url);
    k ? (c[m] = k, u[m] = t.compressImage ? t.compressImage(k) : Promise.resolve(k)) : (c[m] = b.url, u[m] = b.compressed), b.ann ? le[m] = Gn(b.ann) : delete le[m];
  }, Tl = (m) => {
    const b = nt[m];
    if (!b || !b.length) return !1;
    const k = b.pop(), M = gt[m];
    let x = !1;
    for (; M && M.length && M[M.length - 1].mark >= b.length; )
      M.pop(), x = !0;
    return (_t[m] ?? (_t[m] = [])).push({ snap: Jn(m), cropped: x }), Bo(m, k), Gr(m), Me(), !0;
  }, Ll = (m) => {
    const b = _t[m];
    if (!b || !b.length) return !1;
    const { snap: k, cropped: M } = b.pop(), x = Jn(m);
    return (nt[m] ?? (nt[m] = [])).push(x), M && (gt[m] ?? (gt[m] = [])).push({ snap: x, mark: nt[m].length - 1 }), Bo(m, k), Gr(m), Me(), !0;
  }, _l = (m) => {
    var b;
    return !!((b = nt[m]) != null && b.length);
  }, Il = (m) => {
    var b;
    return !!((b = _t[m]) != null && b.length);
  }, rf = (m) => {
    const b = gt[m];
    if (!b || !b.length) return !1;
    const { snap: k, mark: M } = b.pop();
    return nt[m] && (nt[m].length = Math.min(nt[m].length, M)), delete _t[m], Bo(m, k), Gr(m), Me(), !0;
  }, Ol = document.createElement("style");
  Ol.textContent = `
    ${Fy(n)}
    @keyframes kl-genie-in{from{opacity:0;transform:translateY(180px) scaleX(.04) scaleY(.06)}to{opacity:1;transform:translateY(0) scaleX(1) scaleY(1)}}
    @keyframes kl-genie-out{from{opacity:1;transform:translateY(0) scaleX(1) scaleY(1)}to{opacity:0;transform:translateY(180px) scaleX(.04) scaleY(.06)}}
    @keyframes kl-ov{from{opacity:0}to{opacity:1}}
    .klavity-overlay{position:fixed;inset:0;background:var(--kl-overlay);display:flex;align-items:center;justify-content:center;pointer-events:all;animation:kl-ov .3s ease both;}
    /* KD-3086: the composer fills the window (36px side / 16px top-bottom inset) with a wider form column
       (--kl-side-w, 384-580px, scales with the screen) so the screenshot gets the most room and the form isn't cramped.
       A DEFINITE height (not just max-height) + grid-template-rows:minmax(0,1fr) so the row has a
       resolved height. This is what makes the hero canvas's object-fit:contain actually shrink a tall
       screenshot to fit (KLAVITYKLA-402) instead of the tall image blowing out the row and pushing the
       right-pane Submit button below the clipped fold. min-height:0 tracks let both panes scroll internally. */
    .klavity-modal{position:relative;overflow:hidden;isolation:isolate;background:var(--kl-glow,transparent),var(--kl-bg);color:var(--kl-fg);border-radius:var(--kl-radius);padding:0;--kl-side-w:clamp(384px,30vw,580px);width:calc(100vw - 72px);max-width:none;height:calc(100vh - 32px);max-height:calc(100vh - 32px);box-shadow:0 0 0 1px var(--kl-border),var(--kl-shadow);font-family:var(--kl-font,system-ui,sans-serif);-webkit-font-smoothing:antialiased;-webkit-backdrop-filter:var(--kl-backdrop);backdrop-filter:var(--kl-backdrop);transform-origin:bottom right;animation:kl-genie-in .6s cubic-bezier(.16,1,.3,1) both;display:grid;grid-template-columns:minmax(0,1fr) var(--kl-side-w);grid-template-rows:minmax(0,1fr);}
    /* Image-hero two-pane layout: big annotatable screenshot on the left, controls on the right. */
    .kl-hero{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--kl-hero-bg,#0e1424);}
    .kl-hero-tools{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:8px 14px;min-height:48px;border-bottom:1px solid rgba(255,255,255,.06);}
    .kl-hero-stage{flex:1;min-height:0;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:14px;}
    /* KD-3306: the wrapper needs a DEFINITE height, otherwise the video's max-height:100% resolves to none and a
       clip taller than the stage is cropped by its overflow:hidden, taking the native seek bar with it. */
    .kl-hero-vwrap{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;width:100%;height:100%;min-height:0;}
    .kl-hero-video{display:block;min-height:0;max-width:100%;max-height:100%;border-radius:8px;background:#000;box-shadow:0 12px 40px rgba(0,0,0,.5);}
    .kl-hero-empty{display:flex;flex-direction:column;align-items:center;gap:12px;color:#7d879f;font-size:13.5px;font-weight:500;text-align:center;max-width:260px;line-height:1.5;}
    .kl-hero-empty svg{opacity:.6;}
    .kl-side{display:flex;flex-direction:column;min-width:0;border-left:1px solid var(--kl-border);padding:22px 20px;overflow-y:auto;}
    /* KLA-586: Submit is pinned to the bottom by the DESCRIPTION field's flex:1 grow (it consumes the free
       space and pushes the target-toggle + Submit down to sit right beneath it — no awkward gap). We must NOT
       use margin-top:auto here: an auto margin claims positive free space BEFORE flex-grow, which would steal
       the space back from the description and reopen the gap ABOVE Submit. position:sticky keeps Submit in
       view when the panel scrolls (long forms / small viewports) so it's ALWAYS reachable (KLAVITYKLA-402).
       The -12px top shadow gutter blends content scrolling up beneath the button. */
    .kl-side>.klavity-submit{position:sticky;bottom:0;box-shadow:0 -12px 14px -8px var(--kl-bg);}
    @media (max-width:760px){.klavity-modal{grid-template-columns:1fr;grid-template-rows:auto auto;height:auto;max-height:96vh;width:96vw;}.kl-hero{max-height:44vh;}.kl-side{overflow-y:visible;border-left:none;border-top:1px solid var(--kl-border);}.kl-side>.klavity-submit{position:static;box-shadow:none;}}
    /* Hero annotation toolbar — always-on tools over the image. Tap targets ≥36px for touch. */
    .kl-htool,.kl-htbtn{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:38px;height:38px;padding:0 8px;border:1px solid transparent;border-radius:9px;background:transparent;color:#cfd5ea;cursor:pointer;line-height:1;transition:transform .12s ease,background .12s ease;}
    .kl-htool .kl-hk{font-size:9px;font-weight:700;opacity:.5;}
    /* Annotation tools are larger (20px glyph, 46px target) so they're easy to tell apart and select. */
    .kl-htool{min-width:46px;height:46px;gap:2px;border-radius:10px;}
    .kl-htool .kl-hk{font-size:9.5px;}
    /* Undo / Redo (top-right): glyph + label; dimmed when there is nothing to undo / redo. */
    .kl-hhist{gap:4px;}
    .kl-htbtn.kl-hhistbtn{min-width:46px;height:42px;gap:2px;}
    .kl-htbtn.kl-hhistbtn .kl-hk{font-size:9px;font-weight:700;opacity:.7;}
    .kl-htbtn:disabled{opacity:.35;cursor:default;transform:none;background:transparent;}
    /* #449 "Revert crop" affordance — accent-tinted, with a small visible label under the glyph. */
    .kl-htbtn.kl-hrevert{color:var(--kl-accent);min-width:44px;}
    .kl-htbtn.kl-hrevert .kl-hrevert-lbl{font-size:8.5px;font-weight:700;opacity:.85;}
    .kl-htool:hover,.kl-htbtn:hover{background:rgba(255,255,255,.08);transform:translateY(-1px);}
    .kl-htool.kl-on{background:var(--kl-accent);color:var(--kl-on-accent);box-shadow:0 4px 12px color-mix(in srgb,var(--kl-accent) 45%,transparent);}
    .kl-htool.kl-on .kl-hk{opacity:.85;}
    .kl-hcolor{width:24px;height:24px;border-radius:50%;border:2px solid rgba(255,255,255,.65);cursor:pointer;padding:0;transition:transform .12s ease;}
    .kl-hcolor:hover{transform:scale(1.14);}
    .kl-hcolor.kl-on{outline:2px solid #fff;outline-offset:2px;}
    /* Light swatches (white/yellow) need a dark inset ring so they read against the toolbar. */
    .kl-hcolor-light{border-color:rgba(0,0,0,.35);box-shadow:inset 0 0 0 1px rgba(0,0,0,.35);}
    .kl-hcolor-cwrap{position:relative;display:inline-flex;}
    /* Rainbow "custom colour" swatch — opens the native picker; its bg is overwritten with the chosen colour. */
    .kl-hcolor-custom{background:conic-gradient(from 0deg,#ef4444,#f59e0b,#facc15,#16a34a,#3b82f6,#a855f7,#ef4444);}
    .kl-hcolor-input{position:absolute;left:0;bottom:-2px;width:1px;height:1px;opacity:0;border:0;padding:0;margin:0;pointer-events:none;}
    .kl-hsep{width:1px;height:24px;background:rgba(255,255,255,.14);margin:0 3px;}
    .kl-hgrow{flex:1;}
    /* Forces a new toolbar row: tools + Undo/Redo/Clear on top, colours / stroke / zoom below. */
    .kl-hbreak{flex-basis:100%;height:0;}
    /* #626: keep the six preset swatches + custom picker on ONE line as a single unit (never split across
       two rows at the narrow widget width). Gap matches the toolbar's swatch spacing. */
    .kl-hcolors{display:inline-flex;align-items:center;flex-wrap:nowrap;gap:6px;flex:none;}
    /* Contextual text options (outline colour + size) — only visible while the Text tool is active. */
    .kl-htextopts{display:inline-flex;align-items:center;gap:5px;}
    .kl-htextopts[hidden]{display:none;}
    .kl-hlabel{color:#7d879f;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;margin:0 1px;}
    /* Keep the "Stroke" label glued to its S/M/L/XL sizes as one control — never let flex-wrap split the
       label onto one row and the size buttons onto another at the narrow widget width. */
    .kl-hgroup{display:inline-flex;align-items:center;gap:5px;flex:none;flex-wrap:nowrap;}
    .kl-hopt{min-width:28px;height:30px;padding:0 8px;border-radius:8px;border:1px solid rgba(255,255,255,.14);background:transparent;color:#cfd5ea;font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}
    .kl-hopt:hover{background:rgba(255,255,255,.08);}
    .kl-hopt.kl-on{background:var(--kl-accent);color:var(--kl-on-accent);border-color:transparent;}
    .kl-osq{width:13px;height:13px;border-radius:3px;display:inline-block;}
    .kl-hmask{display:inline-flex;align-items:center;gap:5px;height:38px;padding:0 8px;border-radius:9px;color:#cfd5ea;font-size:11px;font-weight:600;cursor:pointer;user-select:none;white-space:nowrap;}
    .kl-hmask:hover{background:rgba(255,255,255,.08);}
    .kl-hmask input{cursor:pointer;margin:0;accent-color:var(--kl-accent);}
    /* Top-left Klavity logo — a link to the (UTM'd) homepage. Sits flush left in the editor toolbar. */
    .kl-hlogo{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 8px 0 4px;border-radius:9px;text-decoration:none;color:#e6e9f5;font-weight:800;font-size:13px;letter-spacing:-.01em;cursor:pointer;transition:background .12s ease,transform .12s ease;}
    .kl-hlogo:hover{background:rgba(255,255,255,.08);transform:translateY(-1px);}
    .kl-hlogo:active{transform:scale(.97);}
    .kl-hlogo svg{display:block;flex:none;}
    .kl-hlogo-word{white-space:nowrap;}
    @media (max-width:520px){.kl-hlogo-word{display:none;}}
    /* Zoom minimap / navigator — a corner thumbnail shown only while zoomed. The viewport rect dims the
       off-screen area (the big spread box-shadow) so the visible region reads at a glance. */
    .kl-minimap{position:absolute;right:12px;bottom:12px;z-index:7;border:1px solid rgba(255,255,255,.4);border-radius:6px;overflow:hidden;box-shadow:0 6px 20px rgba(0,0,0,.5);background:#0b0f1c;cursor:crosshair;touch-action:none;}
    .kl-minimap[hidden]{display:none;}
    .kl-minimap-img{display:block;width:100%;height:100%;object-fit:fill;opacity:.9;pointer-events:none;user-select:none;-webkit-user-drag:none;}
    .kl-minimap-vp{position:absolute;box-sizing:border-box;border:2px solid var(--kl-accent,#6366f1);background:color-mix(in srgb,var(--kl-accent,#6366f1) 20%,transparent);box-shadow:0 0 0 9999px rgba(0,0,0,.3);pointer-events:none;}
    .kl-htool:focus-visible,.kl-htbtn:focus-visible,.kl-hcolor:focus-visible,.kl-hlogo:focus-visible{outline:2px solid var(--kl-accent);outline-offset:2px;}
    .klavity-thumb.kl-thumb-active img{outline:2px solid var(--kl-accent);outline-offset:1px;}
    /* #627: zoom −/+ buttons sit tight together as their own group. */
    .kl-hzoom{gap:2px;}
    @media (prefers-reduced-motion:reduce){.kl-htool,.kl-htbtn,.kl-hcolor,.kl-hlogo{transition:none;}.kl-htool:hover,.kl-htbtn:hover,.kl-hcolor:hover,.kl-hlogo:hover{transform:none;}}
    .klavity-modal::before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(to right,color-mix(in srgb,var(--kl-border) 58%,transparent) 1px,transparent 1px) 0 0/44px 44px,linear-gradient(to bottom,color-mix(in srgb,var(--kl-border) 58%,transparent) 1px,transparent 1px) 0 0/44px 44px;opacity:.36;}
    .klavity-modal>*{position:relative;z-index:1;}
    /* Staggered content reveal — the genie scales the panel in while its rows softly rise + fade so it feels
       alive (not a flat box). Subtle; zeroed under prefers-reduced-motion below. */
    @keyframes kl-rise{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}
    .kl-side>.klavity-toggle,.kl-side>.klavity-page,.kl-side>.klavity-proof,.kl-hero>.klavity-strip,.kl-side>.klavity-actions,.kl-side>.klavity-desc,.kl-side>.klavity-remail-label,.kl-side>.klavity-remail-wrap,.kl-side>.klavity-submit{animation:kl-rise .5s cubic-bezier(.16,1,.3,1) both;}
    .kl-side>.klavity-toggle{animation-delay:.05s}.kl-side>.klavity-page{animation-delay:.09s}.kl-side>.klavity-proof{animation-delay:.11s}.kl-hero>.klavity-strip{animation-delay:.12s}.kl-side>.klavity-actions{animation-delay:.15s}.kl-side>.klavity-desc{animation-delay:.18s}.kl-side>.klavity-remail-label{animation-delay:.20s}.kl-side>.klavity-remail-wrap{animation-delay:.21s}.kl-side>.klavity-submit{animation-delay:.23s}
    /* KD-3087: fill-mode BOTH kept kl-rise's final opacity:1 applied forever, overriding .klavity-submit:disabled
       {opacity:.5} -- a disabled Submit looked fully clickable. BACKWARDS still hides it during the delay, then
       hands opacity back to the normal cascade once the entrance ends. */
    .kl-side>.klavity-submit{animation-fill-mode:backwards}
    .klavity-modal.kl-closing{animation:kl-genie-out .5s cubic-bezier(.55,0,.85,.25) both;}
    .klavity-toggle{display:flex;gap:8px;margin-bottom:16px;padding-right:34px;}
    .klavity-toggle button{flex:1;min-height:40px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 12px;border-radius:8px;border:none;cursor:pointer;font-size:14px;font-weight:600;background:var(--kl-chip);color:var(--kl-fg);line-height:1;}
    .klavity-toggle .kl-toggle-bug.active{background:var(--kl-accent);color:var(--kl-on-accent);}
    .klavity-toggle .kl-toggle-feat.active{background:var(--kl-accent);color:var(--kl-on-accent);}
    /* PX4 #411: Title field. */
    .klavity-title-label{display:block;font-size:12px;font-weight:600;color:var(--kl-muted);margin-bottom:12px;padding-right:34px;}
    input.klavity-title{width:100%;margin-top:5px;background:var(--kl-input-bg);color:var(--kl-fg);border:1px solid var(--kl-border);border-radius:8px;padding:9px 11px;font-size:14px;font-weight:500;box-sizing:border-box;box-shadow:0 1px 2px rgba(25,20,15,.04);}
    input.klavity-title:focus{outline:none;border-color:var(--kl-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--kl-accent) 18%,transparent);}
    /* PX4 #411: issue-type chips (Bug/Feature/Task/Query) — replaces the toggle when host supplies issueTypes. */
    .klavity-types{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;padding-right:34px;}
    .kl-type-chip{flex:1;min-width:80px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:8px 6px;border-radius:9px;border:1px solid var(--kl-border);background:var(--kl-chip);color:var(--kl-fg);cursor:pointer;font-size:13px;font-weight:600;line-height:1.2;transition:transform .12s ease,box-shadow .12s ease,border-color .12s ease;}
    .kl-type-chip:hover{transform:translateY(-1px);}
    .kl-type-chip .kl-type-map{font-size:10.5px;font-weight:500;color:var(--kl-muted);}
    .kl-type-chip.active{border-color:var(--kl-accent);background:color-mix(in srgb,var(--kl-accent) 12%,var(--kl-chip));box-shadow:0 0 0 3px color-mix(in srgb,var(--kl-accent) 16%,transparent);}
    .kl-type-chip.active .kl-type-map{color:var(--kl-fg);}
    .kl-type-chip:focus-visible{outline:2px solid var(--kl-accent);outline-offset:2px;}
    /* PX4 #425: attached non-image file chips (evidence strip). */
    .klavity-files{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;}
    /* KLA-586 (founder-flagged stray amber bar): these boxes carry the hidden attribute but their author
       display:flex declaration overrode the UA hidden rule (display:none) — so an EMPTY .klavity-capmsg
       (amber bg + border + padding) rendered as a stray amber pill between the images-count row and the
       description. Restore the hidden semantics explicitly so they only take space when they have content. */
    .klavity-files[hidden]{display:none;}
    .kl-file-chip{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:6px 8px 6px 9px;border-radius:8px;border:1px solid var(--kl-border);background:var(--kl-chip);color:var(--kl-fg);font-size:12px;}
    .kl-file-chip .kl-file-ic{display:inline-flex;flex:none;color:var(--kl-muted);}
    .kl-file-chip .kl-file-nm{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;}
    .kl-file-chip .kl-file-sz{color:var(--kl-muted);font-variant-numeric:tabular-nums;font-size:11px;}
    .kl-file-rm{flex:none;width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;border:none;border-radius:50%;background:color-mix(in srgb,var(--kl-fg) 12%,transparent);color:var(--kl-fg);cursor:pointer;padding:0;}
    .kl-file-rm:hover{background:color-mix(in srgb,var(--kl-fg) 22%,transparent);}
    /* KLA-591 unified attach: hint line + role-aware over-cap message + video tiles + upload progress. */
    .klavity-attach-hint{display:flex;align-items:center;gap:5px;font-size:11px;color:var(--kl-muted);margin:-2px 0 10px;}
    .klavity-attach-hint svg{flex:none;opacity:.8;}
    .klavity-capmsg{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px;line-height:1.4;color:var(--kl-fg);background:color-mix(in srgb,#f59e0b 14%,transparent);border:1px solid color-mix(in srgb,#f59e0b 45%,transparent);border-radius:8px;padding:8px 10px;margin-bottom:10px;}
    .klavity-capmsg .kl-capmsg-t{font-weight:600;}
    .klavity-capmsg .kl-capmsg-cta{color:var(--kl-accent);font-weight:700;text-decoration:none;white-space:nowrap;}
    .klavity-capmsg a.kl-capmsg-cta:hover{text-decoration:underline;}
    /* KLA-612: the guest "Request upgrade" action is a real button (POSTs an admin nudge). Styled as a compact
       accent pill so it reads as the primary action in the notice, with the standard hover/press micro-anim. */
    .klavity-capmsg button.kl-capmsg-req{border:none;cursor:pointer;font-size:12px;line-height:1;padding:6px 11px;border-radius:7px;background:var(--kl-accent);color:var(--kl-on-accent);font-weight:700;transition:transform .15s cubic-bezier(.2,.7,.2,1),filter .15s ease;will-change:transform;}
    .klavity-capmsg button.kl-capmsg-req:hover{transform:translateY(-1px) scale(1.02);filter:brightness(1.06);text-decoration:none;}
    .klavity-capmsg button.kl-capmsg-req:active{transform:scale(.97);}
    .klavity-capmsg button.kl-capmsg-req:disabled{opacity:.6;cursor:default;transform:none;}
    .klavity-capmsg button.kl-capmsg-req:focus-visible{outline:2px solid var(--kl-accent);outline-offset:2px;}
    /* Confirmation after the request lands — a check glyph + green tint (no emoji; uses core icon()). */
    .klavity-capmsg .kl-capmsg-sent{display:inline-flex;align-items:center;gap:5px;font-weight:700;color:#059669;}
    .klavity-capmsg .kl-capmsg-sent-ic{display:inline-flex;}
    .klavity-capmsg .kl-capmsg-sent-ic svg{width:14px;height:14px;display:block;}
    .klavity-capmsg .kl-capmsg-hint{color:var(--kl-muted);}
    @media (prefers-reduced-motion: reduce){.klavity-capmsg button.kl-capmsg-req{transition:none;}}
    .klavity-capmsg[hidden]{display:none;}
    .kl-video-thumb{width:104px;height:72px;border-radius:8px;overflow:hidden;cursor:pointer;background:#000;outline:1px solid var(--kl-img-outline);outline-offset:-1px;}
    .kl-video-thumb.kl-thumb-active{outline:2px solid var(--kl-accent);outline-offset:1px;}
    .kl-video-thumb video{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;}
    .kl-video-thumb .kl-video-play{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;background:rgba(0,0,0,.28);transition:background .12s;}
    .kl-video-thumb:hover .kl-video-play{background:rgba(0,0,0,.12);}
    .kl-video-thumb .kl-video-play svg{filter:drop-shadow(0 1px 3px rgba(0,0,0,.6));}
    .kl-video-thumb .kl-video-badge{position:absolute;left:4px;bottom:4px;display:inline-flex;align-items:center;gap:3px;padding:1px 5px 1px 4px;border-radius:5px;background:rgba(0,0,0,.62);color:#fff;font-size:9px;font-weight:700;letter-spacing:.02em;text-transform:uppercase;}
    /* KLA-602(a): a "Re-record" action on a recording tile — a small circular control in the top-LEFT corner
       (Remove is top-right), so a reporter can redo a walkthrough without hunting for the Record button. */
    .kl-rerec{position:absolute;top:3px;left:3px;z-index:2;width:19px;height:19px;display:inline-flex;align-items:center;justify-content:center;padding:0;border:none;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;cursor:pointer;transition:transform .15s cubic-bezier(.34,1.56,.64,1),background .15s ease;}
    .kl-rerec:hover{transform:scale(1.08);background:var(--kl-accent);}
    .kl-rerec:active{transform:scale(.94);}
    .kl-rerec:focus-visible{outline:2px solid var(--kl-accent);outline-offset:1px;}
    .kl-att-prog{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(0,0,0,.35);overflow:hidden;}
    .kl-att-prog i{display:block;height:100%;width:0;background:var(--kl-accent);transition:width .2s ease;}
    .kl-file-chip{position:relative;overflow:hidden;}
    @media (prefers-reduced-motion:reduce){.kl-type-chip{transition:none;}.kl-type-chip:hover{transform:none;}}
    .klavity-page{font-size:12px;color:var(--kl-muted);margin-bottom:12px;}
    /* JTBD 1.8 attached-proof chip: tells the reporter (and later the reviewer, in the drawer) that a
       rolling session replay will ride along with the report. Sits under the page path, above the strip. */
    .klavity-proof{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;}
    .klavity-chip{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;line-height:1;padding:5px 9px;border-radius:999px;background:var(--kl-chip);color:var(--kl-muted);border:1px solid var(--kl-border);}
    .klavity-chip svg{display:block;width:12px;height:12px;}
    .klavity-chip.kl-chip-on{color:var(--kl-accent);background:color-mix(in srgb,var(--kl-chip) 78%,var(--kl-accent) 22%);border-color:color-mix(in srgb,var(--kl-border) 60%,var(--kl-accent) 40%);}
    .klavity-chip.kl-chip-off{opacity:.72;}
    /* overflow-x:auto forces overflow-y to auto (not visible) per CSS spec — adding vertical padding gives
       the absolutely-positioned rm/mk badge ::after hit-area extensions room so they're not clipped. */
    .klavity-strip{display:flex;gap:8px;overflow-x:auto;padding:6px 4px 16px;margin-bottom:6px;min-height:64px;align-items:flex-start;}
    /* KLAVITYKLA-473: blank/partial-capture callout under the strip — steers the user to the Screen button
       (in-browser detection; NEVER auto-triggers the screen-share). Warm amber warning tone, non-blocking. */
    .klavity-sharphint{display:flex;align-items:center;gap:8px;margin:0 4px 8px;padding:9px 11px;border-radius:9px;font-size:12px;line-height:1.4;color:var(--kl-fg);background:color-mix(in srgb,#d97706 12%,var(--kl-chip));border:1px solid color-mix(in srgb,#d97706 55%,transparent);}
    .klavity-sharphint[hidden]{display:none;}
    .klavity-sharphint .kl-sh-ic{flex:none;display:inline-flex;color:#d97706;}
    .klavity-sharphint .kl-sh-txt{flex:1 1 auto;min-width:0;}
    .klavity-sharphint .kl-sh-use{flex:none;border:none;border-radius:7px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;background:var(--kl-accent);color:var(--kl-on-accent);transition:transform .15s cubic-bezier(.2,.7,.2,1),filter .15s ease;will-change:transform;}
    .klavity-sharphint .kl-sh-use:hover{transform:translateY(-1px) scale(1.02);filter:brightness(1.06);}
    .klavity-sharphint .kl-sh-use:active{transform:scale(.97);}
    .klavity-sharphint .kl-sh-x{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:none;border-radius:6px;background:transparent;color:var(--kl-fg);opacity:.6;cursor:pointer;transition:opacity .15s ease,background .15s ease;}
    .klavity-sharphint .kl-sh-x:hover{opacity:1;background:color-mix(in srgb,var(--kl-fg) 12%,transparent);}
    /* Pulse the Screen button while a suggestion is live so the eye is drawn to it. */
    @keyframes kl-sharp-pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--kl-accent) 55%,transparent)}70%{box-shadow:0 0 0 7px color-mix(in srgb,var(--kl-accent) 0%,transparent)}100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--kl-accent) 0%,transparent)}}
    #klavity-sharp.kl-suggest{color:var(--kl-accent);background:color-mix(in srgb,var(--kl-chip) 70%,var(--kl-accent) 30%);animation:kl-sharp-pulse 1.7s ease-out infinite;}
    @media (prefers-reduced-motion: reduce){#klavity-sharp.kl-suggest{animation:none;}.klavity-sharphint .kl-sh-use{transition:none;}}
    .klavity-thumb{position:relative;flex-shrink:0;}
    /* The image + its overlay badges (remove/markup/quality) live in this fixed-size media box so the
       absolutely-positioned badges anchor to the IMAGE, not the whole thumb column. Without it the markup
       pencil (bottom:4px) rode the bottom of the taller wrap and overlapped the "Retake sharp" pill below. */
    .klavity-thumb-media{position:relative;width:104px;}
    .klavity-thumb.kl-tall .klavity-thumb-media{width:68px;}
    /* KLAVITYKLA-509: capture-in-progress skeleton tile — same footprint as a real thumbnail so the strip
       doesn't jump when the shot swaps in. Pulses (kl-cap-pulse) unless reduced-motion is requested. */
    .kl-thumb-skel{width:104px;height:72px;border-radius:8px;background:var(--kl-chip);outline:1px solid var(--kl-img-outline);outline-offset:-1px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:10.5px;font-weight:600;color:var(--kl-muted);}
    .kl-thumb-skel.kl-loading{animation:kl-cap-pulse 1s ease-in-out infinite;}
    .kl-thumb-skel .kl-skel-spin{width:11px;height:11px;border:2px solid var(--kl-muted);border-top-color:transparent;border-radius:50%;animation:kl-skel-rot .7s linear infinite;}
    @keyframes kl-skel-rot{to{transform:rotate(360deg)}}
    @media (prefers-reduced-motion: reduce){.kl-thumb-skel.kl-loading{animation:none;}.kl-thumb-skel .kl-skel-spin{animation:none;}}
    .klavity-thumb img{height:72px;width:104px;object-fit:cover;object-position:top center;background:var(--kl-chip);display:block;border-radius:8px;outline:1px solid var(--kl-img-outline);outline-offset:-1px;cursor:pointer;transition:filter .12s;}
    .klavity-thumb img:hover{filter:brightness(.85);}
    /* Portrait (tall) screenshots: widen the thumbnail vertically so more page content is visible. */
    .klavity-thumb.kl-tall img{width:68px;height:110px;}
    /* Remove badge: dark semi-transparent circle — universally visible on all themes/backgrounds. */
    .klavity-rm{position:absolute;top:4px;right:4px;z-index:2;background:rgba(0,0,0,.65);color:#fff;border:none;border-radius:50%;width:22px;height:22px;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.35);}
    .klavity-mk{position:absolute;bottom:4px;right:4px;z-index:2;background:var(--kl-accent);color:var(--kl-on-accent);border:none;border-radius:50%;width:22px;height:22px;font-size:13px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.35);}
    /* Extend the 22px badges to a ≥40px hit area without enlarging the visible button. The top (X) and
       bottom (pencil) pseudo-areas don't overlap each other; the pencil shares the image's markup action. */
    .klavity-rm::after,.klavity-mk::after{content:"";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:40px;height:40px;}
    /* JTBD 1.9 capture-quality badge — a small pill on the top-LEFT of each thumbnail. Sits opposite the
       remove (top-right) + markup (bottom-right) badges so nothing overlaps. Colour-coded by quality:
       sharp = accent, rendered = neutral, wireframe = amber warning (so a degraded shot is never silent). */
    .klavity-qb{position:absolute;top:4px;left:4px;z-index:2;display:inline-flex;align-items:center;gap:3px;max-width:calc(100% - 30px);font-size:9.5px;font-weight:700;line-height:1;padding:3px 6px;border-radius:999px;background:var(--kl-chip);color:var(--kl-fg);box-shadow:0 1px 3px rgba(0,0,0,.28);border:1px solid var(--kl-border);pointer-events:none;}
    .klavity-qb svg{display:block;width:10px;height:10px;}
    .klavity-qb .klavity-qb-t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
    .klavity-qb.kl-q-real-pixel{color:var(--kl-accent);background:color-mix(in srgb,var(--kl-chip) 74%,var(--kl-accent) 26%);border-color:color-mix(in srgb,var(--kl-border) 55%,var(--kl-accent) 45%);}
    .klavity-qb.kl-q-wireframe{color:#8a5a00;background:#fef3c7;border-color:#f59e0b;}
    /* "Retake sharp" affordance — a full-width pill under the degraded thumbnail (rendered/wireframe).
       Uses the accent so it reads as the fix. Hidden when no onRetakeSharp host callback is wired. */
    .klavity-retake{margin-top:5px;width:100%;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:4px;font-size:10px;font-weight:700;line-height:1;padding:5px 6px;border:none;border-radius:7px;background:color-mix(in srgb,var(--kl-chip) 70%,var(--kl-accent) 30%);color:var(--kl-accent);cursor:pointer;transition:transform .15s cubic-bezier(.2,.7,.2,1),background .15s ease,box-shadow .15s ease;will-change:transform;}
    .klavity-retake svg{display:block;width:11px;height:11px;}
    .klavity-retake:hover{transform:var(--kl-lift);background:color-mix(in srgb,var(--kl-chip) 55%,var(--kl-accent) 45%);box-shadow:0 3px 10px color-mix(in srgb,var(--kl-accent) 26%,transparent);}
    .klavity-retake:active{transform:var(--kl-press);}
    .klavity-retake:disabled{opacity:.55;cursor:not-allowed;transform:none;box-shadow:none;}
    .klavity-retake:focus-visible{outline:2px solid var(--kl-accent);outline-offset:2px;}
    .klavity-retake.kl-loading{animation:kl-cap-pulse 1s ease-in-out infinite;}
    /* A one-line notice under a thumbnail whose annotations were cleared by a retake (JTBD 1.9 AC). */
    .klavity-retake-note{margin-top:4px;font-size:9.5px;line-height:1.3;color:var(--kl-muted);text-wrap:pretty;}
    @media (prefers-reduced-motion: reduce){.klavity-retake{transition:none!important;}.klavity-retake.kl-loading{animation:none;}}
    .klavity-actions{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;}
    /* KD-3086: in the wide form column the capture buttons sit on a tidy 3-column grid (Snap/Full Page/Attach,
       Record me/Region/Pick element) instead of flex-wrapping 5 + 1 with a stretched last button. */
    @media (min-width:761px){.klavity-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));}.klavity-actions button{min-width:0;}}
    .klavity-actions button{position:relative;flex:1 1 auto;min-width:76px;min-height:40px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px;background:var(--kl-chip);color:var(--kl-fg);border:none;border-radius:8px;cursor:pointer;font-size:12px;line-height:1;}
    .klavity-actions .kl-cap-ic,.klavity-toggle .kl-cap-ic{display:inline-flex;align-items:center;justify-content:center;flex:none;transition:transform .2s cubic-bezier(.34,1.56,.64,1);line-height:1;}
    .klavity-actions .kl-cap-ic svg,.klavity-toggle .kl-cap-ic svg{display:block;width:15px;height:15px;vertical-align:middle;margin:0;}
    .klavity-actions button:hover .kl-cap-ic,.klavity-toggle button:hover .kl-cap-ic,.klavity-actions button:focus-visible .kl-cap-ic,.klavity-toggle button:focus-visible .kl-cap-ic{transform:scale(1.14) rotate(-6deg);}
    .klavity-actions button:active .kl-cap-ic,.klavity-toggle button:active .kl-cap-ic{transform:scale(1.04);}
    /* Re-entrancy state: while a capture/submit is in flight every capture button is disabled (dimmed, no
       hover/press), and the one doing the work pulses to read as "working". */
    .klavity-actions button:disabled{opacity:.5;cursor:not-allowed;transform:none;box-shadow:none;}
    .klavity-actions button:disabled .kl-cap-ic{transform:none;}
    .klavity-actions button.kl-loading{opacity:.9;animation:kl-cap-pulse 1s ease-in-out infinite;}
    @keyframes kl-cap-pulse{0%,100%{opacity:.55}50%{opacity:.95}}
    /* KLAVITYKLA-228 — pinned-element chip: shows the selector captured by the on-page picker, with a
       one-tap Clear. Sits under the capture actions row, above the mask toggle. */
    .klavity-pickinfo{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:-4px 0 12px;font-size:11.5px;color:var(--kl-muted);line-height:1.4;}
    .klavity-pickinfo[hidden]{display:none;}
    .klavity-pickinfo .kl-pick-ic{color:var(--kl-accent);display:inline-flex;flex:none;}
    .klavity-pickinfo code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:var(--kl-fg);background:var(--kl-chip);padding:2px 6px;border-radius:6px;max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
    .klavity-pickinfo .kl-pick-txt{font-size:11px;color:var(--kl-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px;}
    .klavity-pickinfo .kl-pick-clear{background:none;border:none;color:var(--kl-muted);cursor:pointer;font-size:11px;text-decoration:underline;padding:2px 2px;border-radius:5px;}
    .klavity-pickinfo .kl-pick-clear:hover{color:var(--kl-fg);}
    .klavity-pickinfo .kl-pick-clear:focus-visible{outline:2px solid var(--kl-accent);outline-offset:2px;}
    .klav-mask-row{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--kl-muted);cursor:pointer;margin-bottom:10px;user-select:none;}
    .klav-mask-row input[type=checkbox]{accent-color:var(--kl-accent);width:13px;height:13px;cursor:pointer;}
    .klav-mask-row:hover{color:var(--kl-fg);}
    .klavity-counter{font-size:11px;color:var(--kl-muted);font-variant-numeric:tabular-nums;}
    /* KLA composer-polish: images-count + Voice-mic row (Mevak style). The circular mic sits at the right end;
       margin-left:auto keeps it pinned right even when the counter is hidden (no images yet). */
    .klavity-descbar{display:flex;align-items:center;gap:8px;min-height:36px;margin-bottom:8px;}
    .kl-voice-circle{position:relative;flex:none;margin-left:auto;width:36px;height:36px;min-width:36px;padding:0;border:none;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--kl-chip);color:var(--kl-fg);cursor:pointer;transition:background .15s ease,color .15s ease,transform .12s ease;}
    .kl-voice-circle .kl-cap-ic{display:inline-flex;align-items:center;justify-content:center;line-height:1;}
    .kl-voice-circle .kl-cap-ic svg{display:block;width:17px;height:17px;}
    .kl-voice-circle:hover{color:var(--kl-accent);transform:scale(1.06);}
    .kl-voice-circle:active{transform:scale(.95);}
    .kl-voice-circle:focus-visible{outline:2px solid var(--kl-accent);outline-offset:2px;}
    .kl-voice-circle:disabled{opacity:.5;cursor:not-allowed;transform:none;}
    @media (prefers-reduced-motion: reduce){.kl-voice-circle{transition:none!important;}.kl-voice-circle:hover,.kl-voice-circle:active{transform:none;}}
    /* KLA-586: the description is a WhatsApp-style Markdown field — a contenteditable that HOLDS raw Markdown
       (its source of truth is plain text, exposed via a .value accessor so every existing call site is
       unchanged) but renders bold/italic/strike/mono live as the reporter types, markers kept + dimmed.
       flex:1 so it GROWS to fill the freed vertical space in the scrollable side panel (founder ask) — the
       target toggle + Submit sit right below it with no awkward gap. min-height keeps it usable + it stays
       user-resizable; on short viewports the .kl-side panel scrolls (overflow-y:auto) rather than overflowing. */
    .klavity-desc{flex:1 1 auto;width:100%;min-height:200px;resize:vertical;overflow:auto;white-space:pre-wrap;word-break:break-word;background:var(--kl-input-bg);color:var(--kl-fg);border:1px solid var(--kl-border);border-radius:8px;padding:10px;font-size:14px;line-height:1.55;margin-bottom:12px;box-sizing:border-box;box-shadow:0 1px 2px rgba(25,20,15,.04);outline:none;}
    /* placeholder — shown only when the field is genuinely empty (render() clears stray <br> so :empty holds). */
    .klavity-desc:empty:before{content:attr(data-ph);color:var(--kl-muted);opacity:.75;pointer-events:none;}
    /* WhatsApp live-format: the markers stay in the raw text but render dimmed; the wrapped text is styled. */
    .klavity-desc .kl-mk{color:var(--kl-muted);opacity:.65;}
    .klavity-desc b{font-weight:750;}
    .klavity-desc i{font-style:italic;}
    .klavity-desc s{text-decoration:line-through;opacity:.85;}
    .klavity-desc code{background:color-mix(in srgb,var(--kl-fg) 8%,transparent);border-radius:4px;padding:0 3px;font-size:.92em;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;}
    .klavity-desc.kl-desc-disabled{opacity:.6;cursor:not-allowed;}
    /* brief accent ring right after an AI-enhance replaces the field content, so the change is noticed. */
    .klavity-desc.kl-just-enhanced{box-shadow:0 0 0 2px color-mix(in srgb,var(--kl-accent) 45%,transparent);transition:box-shadow .5s ease;}
    /* KLA-586: AI-Enhance affordance — Enhance / Undo / Regenerate row + a drafting spinner, under the field. */
    .klavity-enhance-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px;}
    .klavity-enhance-btn{display:inline-flex;align-items:center;gap:6px;border:1px solid color-mix(in srgb,var(--kl-accent) 40%,var(--kl-border));background:color-mix(in srgb,var(--kl-accent) 10%,var(--kl-input-bg));color:var(--kl-accent);font-weight:700;font-size:12.5px;border-radius:9px;padding:8px 12px;cursor:pointer;transition:transform .15s cubic-bezier(.2,.7,.2,1),box-shadow .15s ease,filter .15s ease;will-change:transform;}
    .klavity-enhance-btn:hover{transform:scale(1.02);box-shadow:0 3px 12px color-mix(in srgb,var(--kl-accent) 25%,transparent);}
    .klavity-enhance-btn:active{transform:scale(.97);}
    .klavity-enhance-btn:disabled{opacity:.55;cursor:default;transform:none;box-shadow:none;}
    .klavity-enhance-undo,.klavity-enhance-regen{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--kl-border);background:var(--kl-input-bg);color:var(--kl-muted);font-weight:650;font-size:12px;border-radius:9px;padding:8px 11px;cursor:pointer;transition:background .15s ease,color .15s ease;}
    .klavity-enhance-regen{margin-left:auto;color:var(--kl-accent);border-color:color-mix(in srgb,var(--kl-accent) 40%,var(--kl-border));}
    .klavity-enhance-undo:hover,.klavity-enhance-regen:hover{background:color-mix(in srgb,var(--kl-accent) 8%,var(--kl-input-bg));color:var(--kl-accent);}
    .klavity-enhance-undo[hidden],.klavity-enhance-regen[hidden]{display:none;}
    .klavity-enhance-spin{display:flex;align-items:center;gap:9px;margin:0 2px 12px;font-size:12px;color:var(--kl-accent);font-weight:600;}
    .klavity-enhance-spin[hidden]{display:none;}
    .kl-enh-loader{width:15px;height:15px;border:2.5px solid color-mix(in srgb,var(--kl-accent) 30%,transparent);border-top-color:var(--kl-accent);border-radius:50%;animation:kl-enh-spin .7s linear infinite;}
    @keyframes kl-enh-spin{to{transform:rotate(360deg)}}
    @media (prefers-reduced-motion: reduce){.kl-enh-loader{animation-duration:1.4s;}.klavity-enhance-btn{transition:none;}.klavity-enhance-btn:hover{transform:none;}}
    /* KD-995: "Report Multiple Issues" — entry card in the composer + the AI review screen over the composer. */
    .kl-multi{margin:0 0 14px;border:1.5px solid color-mix(in srgb,var(--kl-accent) 45%,var(--kl-border));border-radius:14px;background:color-mix(in srgb,var(--kl-accent) 5%,var(--kl-input-bg));padding:13px 14px;}
    .kl-multi-head{display:flex;align-items:center;gap:10px;}
    .kl-multi-ic{width:34px;height:34px;border-radius:10px;background:color-mix(in srgb,var(--kl-accent) 12%,transparent);color:var(--kl-accent);display:grid;place-items:center;flex:none;}
    .kl-multi-name{flex:1;min-width:0;font-size:13.5px;font-weight:750;color:var(--kl-fg);}
    .kl-multi-badge{display:inline-flex;align-items:center;gap:4px;border-radius:999px;background:color-mix(in srgb,var(--kl-accent) 12%,transparent);color:var(--kl-accent);padding:4px 8px;font-size:9.5px;font-weight:700;white-space:nowrap;}
    .kl-multi-copy{margin:9px 0 12px 44px;font-size:11.5px;line-height:1.45;color:var(--kl-muted);}
    .kl-multi-start{width:100%;height:42px;border:0;border-radius:10px;background:var(--kl-accent);color:#fff;font:inherit;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;}
    .kl-multi-start:hover:not(:disabled){filter:brightness(1.06);}
    .kl-multi-start:disabled{opacity:.7;cursor:default;}
    .kl-multi-start .kl-enh-loader{border-color:rgba(255,255,255,.35);border-top-color:#fff;}
    .kl-multi-status{margin:8px 0 0;text-align:center;font-size:10.5px;font-weight:650;color:var(--kl-muted);line-height:1.4;}
    .kl-multi-status[hidden]{display:none;}
    .kl-multi-status.kl-rec{color:#F04448;}
    .kl-multi-status.kl-ok{color:#20b56a;}
    .kl-multi-reopen{border:0;background:none;color:var(--kl-accent);font:inherit;font-weight:700;text-decoration:underline;cursor:pointer;padding:0 0 0 4px;}
    .kl-side.kl-mr-open{position:relative;overflow:hidden;}
    @media (max-width:760px){.kl-side.kl-mr-open{min-height:82vh;}}
    .kl-mr{position:absolute;inset:0;z-index:40;display:flex;flex-direction:column;background:var(--kl-bg);color:var(--kl-fg);}
    .kl-mr-head{display:flex;align-items:center;height:52px;flex:none;border-bottom:1px solid var(--kl-border);padding:0 8px 0 6px;gap:4px;}
    .kl-mr-title{margin:0;font-size:15px;font-weight:700;}
    .kl-mr-icon{width:38px;height:38px;border:0;border-radius:9px;background:transparent;color:var(--kl-fg);display:grid;place-items:center;cursor:pointer;}
    .kl-mr-icon:hover{background:color-mix(in srgb,var(--kl-fg) 7%,transparent);}
    .kl-mr-x{margin-left:auto;}
    .kl-mr-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px 14px;}
    .kl-mr-inner{max-width:760px;margin:0 auto;}
    .kl-mr-banner{display:flex;align-items:center;gap:10px;border-radius:12px;background:#E6F7EF;color:#242938;padding:10px 12px;}
    .kl-mr-ok{width:24px;height:24px;border-radius:50%;background:#168B54;color:#fff;display:grid;place-items:center;flex:none;}
    .kl-mr-b1{margin:0;font-size:13px;font-weight:700;}
    .kl-mr-b2{margin:2px 0 0;font-size:11px;color:#5F6675;}
    .kl-mr-counts{display:flex;align-items:center;margin:12px 0 0;border-bottom:1px solid var(--kl-border);padding:0 0 10px;font-size:13.5px;font-weight:700;}
    .kl-mr-counts p{margin:0;}
    .kl-mr-sel{margin-left:auto !important;font-size:12.5px;color:#168B54;}
    .kl-mr-all{display:flex;align-items:center;gap:10px;padding:10px 0;font-size:12.5px;font-weight:500;color:var(--kl-muted);cursor:pointer;}
    .kl-mr-kept{margin-left:auto;font-size:10px;opacity:.8;}
    .kl-mr input[type=checkbox]{width:18px;height:18px;margin:0;accent-color:var(--kl-accent);cursor:pointer;flex:none;}
    .kl-mr-list{display:flex;flex-direction:column;gap:12px;}
    .kl-mr-card{display:flex;gap:8px;border:1px solid var(--kl-border);border-radius:12px;background:var(--kl-input-bg);padding:9px;}
    .kl-mr-card.kl-off{opacity:.6;}
    .kl-mr-card>input{margin-top:2px !important;}
    .kl-mr-thumb{width:64px;height:56px;flex:none;border-radius:9px;overflow:hidden;background:color-mix(in srgb,var(--kl-fg) 6%,transparent);color:var(--kl-muted);display:grid;place-items:center;}
    .kl-mr-thumb img{width:100%;height:100%;object-fit:cover;display:block;}
    .kl-mr-main{flex:1;min-width:0;}
    .kl-mr-row{display:flex;align-items:flex-start;gap:8px;}
    .kl-mr-t{flex:1;min-width:0;margin:0;font-size:13px;font-weight:700;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
    .kl-mr-edit{width:28px;height:28px;flex:none;border:0;border-radius:8px;background:color-mix(in srgb,var(--kl-fg) 6%,transparent);color:var(--kl-fg);display:grid;place-items:center;cursor:pointer;}
    .kl-mr-edit:hover{background:color-mix(in srgb,var(--kl-fg) 11%,transparent);}
    .kl-mr-badges{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:4px 0 0;}
    .kl-mr-badges span{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 8px;font-size:9.5px;font-weight:650;}
    .kl-mr-bug{background:#FEECEC;color:#EF4444;}
    .kl-mr-feat{background:#EAF4FF;color:#2184E8;}
    .kl-mr-p1{background:#FEECEC;color:#C93636;}
    .kl-mr-p2{background:#FFF4D9;color:#9A6815;}
    .kl-mr-p3{background:#E6F7EF;color:#168B54;}
    .kl-mr-conf{background:color-mix(in srgb,var(--kl-accent) 12%,transparent);color:var(--kl-accent);}
    .kl-mr-dup{background:#FFF4D9;color:#9A6815;}
    .kl-mr-enh{background:color-mix(in srgb,var(--kl-accent) 12%,transparent);color:var(--kl-accent);}
    .kl-mr-enh .kl-enh-loader{width:8px;height:8px;border-width:1.5px;}
    .kl-mr-d{margin:6px 0 0;font-size:11.5px;line-height:1.35;color:var(--kl-muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
    .kl-mr-ts{display:inline-flex;align-items:center;gap:4px;margin:5px 0 0;border:0;background:none;padding:0;font:inherit;font-size:10px;font-weight:600;color:var(--kl-muted);cursor:pointer;font-variant-numeric:tabular-nums;}
    .kl-mr-ts:hover{color:var(--kl-accent);}
    .kl-mr-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;min-height:68px;flex:none;border-top:1px solid var(--kl-border);padding:10px 14px;}
    .kl-mr-foot p{margin:0;font-size:12.5px;font-weight:600;color:var(--kl-muted);}
    .kl-mr-err{margin:0 0 0 auto;color:#C93636 !important;font-weight:600;}
    .kl-mr-submit{margin-left:auto;height:44px;min-width:150px;border:0;border-radius:12px;background:var(--kl-accent);color:#fff;font:inherit;font-size:13.5px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;padding:0 18px;}
    .kl-mr-err+.kl-mr-submit{margin-left:0;}
    .kl-mr-submit:disabled{opacity:.55;cursor:default;}
    .kl-mr-submit .kl-enh-loader{border-color:rgba(255,255,255,.35);border-top-color:#fff;}
    .kl-mr-layer{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;background:rgba(13,18,34,.4);padding:12px;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);}
    .kl-mr-dlg{width:100%;max-width:520px;max-height:100%;overflow-y:auto;border-radius:16px;background:var(--kl-bg);color:var(--kl-fg);padding:16px;box-shadow:0 24px 60px rgba(0,0,0,.25);}
    .kl-mr-dlg-h{display:flex;align-items:flex-start;}
    .kl-mr-dlg-h h3{margin:0;font-size:20px;font-weight:650;}
    .kl-mr-dlg-h p{margin:4px 0 0;font-size:11.5px;color:var(--kl-muted);}
    .kl-mr-f{margin:16px 0 0;}
    .kl-mr-f>span{display:block;margin:0 0 6px;font-size:11px;font-weight:650;color:var(--kl-muted);}
    .kl-mr-in,.kl-mr-ta{width:100%;box-sizing:border-box;border:1px solid var(--kl-border);border-radius:11px;background:var(--kl-input-bg);color:var(--kl-fg);font:inherit;font-size:12.5px;padding:9px 11px;}
    .kl-mr-ta{min-height:150px;resize:vertical;line-height:1.45;}
    .kl-mr-in:focus,.kl-mr-ta:focus{outline:none;border-color:var(--kl-accent);}
    .kl-mr-seg{display:grid;gap:8px;}
    .kl-mr-seg button{height:36px;border:1px solid var(--kl-border);border-radius:10px;background:var(--kl-input-bg);color:var(--kl-fg);font:inherit;font-size:12.5px;font-weight:650;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;}
    .kl-mr-seg button.kl-on{background:var(--kl-accent);border-color:var(--kl-accent);color:#fff;}
    .kl-mr-dlg-f{display:flex;align-items:center;gap:8px;margin:20px 0 0;}
    .kl-mr-btn{height:38px;border:1px solid var(--kl-border);border-radius:10px;background:var(--kl-input-bg);color:var(--kl-fg);font:inherit;font-size:12.5px;font-weight:650;padding:0 14px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;}
    .kl-mr-btn.kl-danger{color:#C93636;border-color:color-mix(in srgb,#C93636 35%,var(--kl-border));}
    .kl-mr-btn.kl-primary{background:var(--kl-accent);border-color:var(--kl-accent);color:#fff;}
    .kl-mr-btn:disabled{opacity:.5;cursor:default;}
    .kl-mr-btn.kl-ghost{margin-left:auto;border-color:transparent;background:transparent;}
    .kl-mr-done{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 20px;overflow-y:auto;}
    .kl-mr-done-ic{width:56px;height:56px;border-radius:50%;background:#E6F7EF;color:#168B54;display:grid;place-items:center;}
    .kl-mr-done h3{margin:20px 0 0;font-size:25px;font-weight:650;}
    .kl-mr-done p{margin:8px 0 0;max-width:380px;font-size:13px;line-height:1.5;color:var(--kl-muted);}
    .kl-mr-keys{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:20px 0 0;}
    .kl-mr-keys a,.kl-mr-keys span{border-radius:999px;background:color-mix(in srgb,var(--kl-accent) 12%,transparent);color:var(--kl-accent);padding:6px 12px;font-family:ui-monospace,monospace;font-size:10.5px;font-weight:650;text-decoration:none;}
    .kl-mr-done .kl-mr-btn{margin:28px 0 0;min-width:160px;justify-content:center;}
    /* JTBD 1.10: hint shown when the reporter has attached a screenshot but typed nothing — Submit is
       enabled and the AI will title the report. Sits just under the textarea; hidden by default. */
    .klavity-desc-hint{display:flex;align-items:center;gap:6px;margin:-8px 0 14px;font-size:12.5px;color:var(--kl-muted);line-height:1.4;}
    .klavity-desc-hint[hidden]{display:none;}
    .klavity-desc-hint .icon{color:var(--kl-accent);flex:none;}
    /* KLAVITYKLA-241 (JTBD A.11): pre-submit "we already know about this" acknowledgment. Appears above
       Submit when the typed description matches a known/recurring issue. Non-blocking — the user can still
       submit or dismiss. Uses a muted-info tone (not an error) so it reassures rather than alarms. */
    .klavity-known{display:flex;align-items:flex-start;gap:8px;margin:-6px 0 14px;padding:10px 12px;font-size:12.5px;line-height:1.45;color:var(--kl-fg);background:color-mix(in srgb,var(--kl-accent) 8%,var(--kl-input-bg));border:1px solid color-mix(in srgb,var(--kl-accent) 30%,var(--kl-border));border-radius:8px;}
    .klavity-known[hidden]{display:none;}
    .klavity-known .kl-known-ic{color:var(--kl-accent);flex:none;margin-top:1px;}
    .klavity-known .kl-known-body{flex:1;min-width:0;}
    .klavity-known .kl-known-title{font-weight:600;}
    .klavity-known .kl-known-status{color:var(--kl-accent);font-weight:600;}
    .klavity-known .kl-known-dismiss{flex:none;background:none;border:none;color:var(--kl-muted);cursor:pointer;font-size:11px;padding:2px 4px;border-radius:6px;line-height:1;text-decoration:underline;}
    .klavity-known .kl-known-dismiss:hover{color:var(--kl-fg);}
    .klavity-known .kl-known-dismiss:focus-visible{outline:2px solid var(--kl-accent);outline-offset:2px;}
    /* Report-clarity helper (like password-strength, for bug reports). Sits directly under the description:
       a 3-segment meter, a status label, coverage chips, and (when vague) a debounced AI tip. Hidden until
       the reporter types. Non-blocking + informational — never gates Submit. */
    .klavity-clarity{margin:-8px 0 14px;}
    .klavity-clarity[hidden]{display:none;}
    .klavity-clarity .kl-clr-bar{height:6px;border-radius:999px;display:flex;gap:3px;}
    .klavity-clarity .kl-clr-bar i{flex:1;background:var(--kl-border);border-radius:999px;transition:background .2s;}
    .klavity-clarity.l1 .kl-clr-bar i:nth-child(1){background:var(--kl-bad,#dc2626);}
    .klavity-clarity.l2 .kl-clr-bar i:nth-child(-n+2){background:var(--kl-warn,#d97706);}
    .klavity-clarity.l3 .kl-clr-bar i:nth-child(-n+3){background:var(--kl-ok,#16a34a);}
    .klavity-clarity .kl-clr-row{display:flex;align-items:center;justify-content:space-between;margin-top:6px;font-size:11.5px;color:var(--kl-muted);}
    .klavity-clarity .kl-clr-st{font-weight:700;}
    .klavity-clarity.l1 .kl-clr-st{color:var(--kl-bad,#dc2626);}
    .klavity-clarity.l2 .kl-clr-st{color:var(--kl-warn,#d97706);}
    .klavity-clarity.l3 .kl-clr-st{color:var(--kl-ok,#16a34a);}
    .klavity-clarity .kl-clr-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;}
    .klavity-clarity .kl-clr-chip{font-size:11px;padding:3px 8px;border-radius:999px;border:1px solid var(--kl-border);color:var(--kl-muted);display:inline-flex;align-items:center;gap:4px;background:var(--kl-chip);}
    .klavity-clarity .kl-clr-chip.done{color:var(--kl-ok,#16a34a);border-color:color-mix(in srgb,var(--kl-ok,#16a34a) 40%,transparent);background:color-mix(in srgb,var(--kl-ok,#16a34a) 8%,transparent);}
    /* #731: the standalone clarity-coach "AI" tip message was removed (owner: not needed now).
       The coverage pills + score above stay; only the LLM tip row and its CSS are gone. */
    /* Soft pre-submit nudge (mockup panel D). Shown ONLY when the reporter hits Submit on a still-weak
       report. "Submit anyway" always proceeds — never a hard block. */
    .klavity-nudge{margin:0 0 12px;border:1px solid var(--kl-warn,#d97706);background:color-mix(in srgb,var(--kl-warn,#d97706) 8%,var(--kl-input-bg));border-radius:10px;padding:11px;}
    .klavity-nudge[hidden]{display:none;}
    .klavity-nudge .kl-nudge-h{font-weight:650;font-size:12.5px;margin-bottom:3px;color:var(--kl-fg);}
    .klavity-nudge .kl-nudge-d{font-size:11.5px;color:var(--kl-muted);line-height:1.45;}
    .klavity-nudge .kl-nudge-row{display:flex;gap:8px;margin-top:9px;}
    .klavity-nudge button{padding:7px 12px;border-radius:8px;border:1px solid var(--kl-border);background:var(--kl-chip);color:var(--kl-fg);font-weight:600;font-size:12px;cursor:pointer;}
    .klavity-nudge button.kl-nudge-add{background:var(--kl-accent);border-color:var(--kl-accent);color:var(--kl-on-accent);}
    .klavity-nudge button.kl-nudge-anyway{background:none;color:var(--kl-muted);}
    .klavity-nudge button:hover{filter:brightness(1.03);}
    .klavity-nudge button:focus-visible{outline:2px solid var(--kl-accent);outline-offset:2px;}
    /* KD-174: an OVERLAY anchored to the field, not an in-flow block. In the side column (a flex
       column with overflow-y:auto) an in-flow panel that also sets overflow:hidden gets
       min-height:0, so under vertical pressure it collapsed to its borders -- the list was
       'open' with zero height. Taking it out of flow removes that failure mode entirely and
       matches the reference control, which floats over the fields beneath it. */
    .klavity-remail-sugg{position:absolute;top:calc(100% + 4px);left:0;right:0;z-index:30;border:1px solid var(--kl-border);border-radius:8px;background:var(--kl-input-bg);box-shadow:0 12px 28px rgba(25,20,15,.18),0 2px 6px rgba(25,20,15,.08);overflow:hidden;}
    .klavity-remail-sugg-opt{display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:transparent;border:0;padding:8px 10px;cursor:pointer;font-size:13px;color:var(--kl-fg);font-family:inherit;}
    .klavity-remail-sugg-opt:hover,.klavity-remail-sugg-opt:focus-visible{background:color-mix(in srgb,var(--kl-accent) 10%,transparent);outline:none;}
    .klavity-remail-sugg-opt[aria-selected="true"]{background:color-mix(in srgb,var(--kl-accent) 14%,transparent);}
    .klavity-remail-sugg-av{flex:0 0 auto;width:18px;height:18px;border-radius:50%;border:1px dashed var(--kl-accent);color:var(--kl-accent);display:grid;place-items:center;font-size:12px;line-height:1;}
    .klavity-remail-sugg-txt{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}
    .klavity-remail-sugg-check{flex:0 0 auto;margin-left:auto;color:var(--kl-accent);display:inline-flex;}
    .klavity-remail-sugg-check[hidden]{display:none;}
    .klavity-remail-wrap{position:relative;display:block;}
    .klavity-remail-wrap.is-open{z-index:60;}
    .klavity-remail-wrap .klavity-remail{padding-right:30px;}
    .klavity-remail-caret{position:absolute;right:11px;top:calc(50% - 7px);width:0;height:0;border-left:4.5px solid transparent;border-right:4.5px solid transparent;border-top:5px solid var(--kl-muted);pointer-events:none;transition:transform .15s ease;}
    .klavity-remail-wrap.is-open .klavity-remail-caret{transform:rotate(180deg);}
    .klavity-remail-sugg-opt[hidden]{display:none;}
    .klavity-remail-matches{max-height:188px;overflow-y:auto;overscroll-behavior:contain;}
    .klavity-remail-person{display:flex;align-items:center;gap:9px;width:100%;text-align:left;background:transparent;border:0;padding:7px 10px;cursor:pointer;font-size:13px;color:var(--kl-fg);font-family:inherit;}
    .klavity-remail-person:hover,.klavity-remail-person:focus-visible{background:color-mix(in srgb,var(--kl-accent) 10%,transparent);outline:none;}
    .klavity-remail-av{flex:0 0 auto;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:10px;font-weight:700;letter-spacing:.02em;}
    .klavity-remail-who{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}
    .klavity-remail-who i{font-style:normal;color:var(--kl-muted);}
    .klavity-remail-sugg-hint{padding:0 10px 8px;font-size:11.5px;color:var(--kl-muted);line-height:1.35;}
    .klavity-remail-label{display:block;margin:2px 0 6px;font-size:12.5px;font-weight:600;color:var(--kl-muted);}
    input.klavity-remail{width:100%;background:var(--kl-input-bg);color:var(--kl-fg);border:1px solid var(--kl-border);border-radius:8px;padding:10px;font-size:14px;margin-bottom:10px;box-sizing:border-box;box-shadow:0 1px 2px rgba(25,20,15,.04);}
    .klavity-submit{width:100%;min-height:40px;padding:12px;background:var(--kl-accent);color:var(--kl-on-accent);border:none;border-radius:10px;font-size:15px;font-weight:700;cursor:pointer;}
    .klavity-submit:disabled{opacity:.5;cursor:not-allowed;}
    /* KLA submit-target: segmented "Where should this go?" control sitting just above Submit. Matches the
       composer's chip styling and works at the narrow widget width (two flex columns, wrapping sub-labels). */
    .klavity-target{margin:0 0 12px;}
    .kl-tgt-label{font-size:11px;font-weight:650;color:var(--kl-muted);margin:0 0 6px 2px;text-transform:uppercase;letter-spacing:.04em;}
    .kl-tgt-seg{display:flex;background:var(--kl-chip);border-radius:10px;padding:3px;gap:3px;}
    .kl-tgt-opt{position:relative;flex:1;min-width:0;border:none;background:transparent;border-radius:8px;padding:8px 18px 8px 8px;font-size:12.5px;font-weight:600;color:var(--kl-muted);cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;line-height:1.2;text-align:center;transition:background .15s ease,color .15s ease,box-shadow .15s ease,transform .12s ease;}
    .kl-tgt-opt small{font-weight:500;font-size:10px;opacity:.85;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
    .kl-tgt-opt:hover:not(.on){color:var(--kl-fg);}
    .kl-tgt-opt:active{transform:scale(.97);}
    /* Apple-HIG selected state: unmistakable at a glance — accent-tinted fill, a crisp accent ring
       (inset box-shadow so there's no layout shift vs the borderless unselected segment), higher-contrast
       bold label, an accent sub-label, a subtle lift shadow, and an accent checkmark tick in the corner.
       Unselected segments stay muted + flat (rules above). */
    .kl-tgt-opt.on{background:color-mix(in srgb,var(--kl-accent) 14%,var(--kl-input-bg));color:var(--kl-fg);font-weight:700;transform:translateY(-1px);box-shadow:inset 0 0 0 1.5px var(--kl-accent),0 3px 10px color-mix(in srgb,var(--kl-accent) 28%,transparent);}
    .kl-tgt-opt.on small{color:var(--kl-accent);opacity:1;font-weight:600;}
    /* CSS-drawn check tick (no glyph/emoji) — accent, top-right corner of the selected segment. */
    .kl-tgt-opt.on::after{content:"";position:absolute;top:7px;right:8px;width:5px;height:9px;border:solid var(--kl-accent);border-width:0 2px 2px 0;transform:rotate(45deg);}
    @media (prefers-reduced-motion:reduce){.kl-tgt-opt{transition:background .15s ease,color .15s ease,box-shadow .15s ease;}.kl-tgt-opt.on{transform:none;}.kl-tgt-opt:active{transform:none;}}
    /* #638: "Attach console logs" toggle — a compact opt-in row just above Submit, OFF by default. Mirrors
       the mask-numbers checkbox affordance (native checkbox tinted with the accent) so it reads as a control. */
    .klavity-conlog{display:flex;align-items:center;margin:0 0 12px;}
    .kl-conlog-lbl{display:inline-flex;align-items:center;gap:7px;color:var(--kl-muted);font-size:12px;font-weight:600;cursor:pointer;user-select:none;line-height:1.3;}
    .kl-conlog-lbl:hover{color:var(--kl-fg);}
    .kl-conlog-lbl input{margin:0;width:14px;height:14px;cursor:pointer;accent-color:var(--kl-accent);flex:0 0 auto;}
    .kl-conlog-lbl svg{flex:0 0 auto;opacity:.8;}
    /* Upload progress under Submit — collapsed until a submit is in flight; the fill is animated toward 90%
       over ~10s and snapped to 100% when the request resolves (fetch can't report real upload %). */
    .klavity-progress{height:5px;border-radius:999px;background:var(--kl-chip);overflow:hidden;opacity:0;max-height:0;margin-top:0;transition:opacity .2s ease,max-height .2s ease,margin-top .2s ease;}
    .klavity-progress.show{opacity:1;max-height:5px;margin-top:10px;}
    .klavity-progress-fill{height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,color-mix(in srgb,var(--kl-accent) 65%,#fff),var(--kl-accent));}
    .klavity-toast-progress{position:absolute;top:0;left:0;height:3px;background:var(--kl-accent);width:100%;transform-origin:left;animation:kl-toast-decay 5s linear forwards;z-index:10;}
    @keyframes kl-toast-decay{from{transform:scaleX(1)}to{transform:scaleX(0)}}
    /* #448 — post-submit terminal confirmation card ("Report sent"). Self-contained (the composer body
       is removed); the countdown line sits along the BOTTOM edge, matching the approved mock. */
    /* Compact card (post-submit-box fix): tightened to a small confirmation, never a big centered box.
       The countdown progress line runs along the BOTTOM edge and auto-closes after SUBMIT_AUTOCLOSE_MS. */
    .klavity-sent{position:relative;overflow:hidden;background:var(--kl-bg);color:var(--kl-fg);border:1px solid var(--kl-border);border-radius:var(--kl-radius);padding:22px 22px 20px;width:90vw;max-width:340px;text-align:center;box-shadow:var(--kl-shadow);font-family:var(--kl-font,system-ui,sans-serif);-webkit-font-smoothing:antialiased;display:flex;flex-direction:column;align-items:center;gap:9px;animation:kl-genie-in .5s cubic-bezier(.16,1,.3,1) both;}
    .klavity-sent .kl-sent-check{width:42px;height:42px;border-radius:50%;background:color-mix(in srgb,#16a34a 15%,transparent);color:#16a34a;display:grid;place-items:center;animation:kl-rise .45s cubic-bezier(.16,1,.3,1) .04s both;}
    .klavity-sent h2{margin:0;font-size:17px;font-weight:600;color:var(--kl-fg);line-height:1.2;animation:kl-rise .45s cubic-bezier(.16,1,.3,1) .09s both;}
    .klavity-sent p{margin:0;font-size:13px;color:var(--kl-muted);line-height:1.45;animation:kl-rise .45s cubic-bezier(.16,1,.3,1) .14s both;}
    .klavity-sent .klavity-ref{margin:4px 0 0;justify-content:center;}
    .klavity-sent .klavity-toast-progress{top:auto;bottom:0;}
    .klavity-error{color:#f38ba8;font-size:13px;margin-bottom:8px;display:none;}
    .klavity-success h2{margin:0 0 10px;font-size:24px;font-family:var(--kl-font-display, var(--display, 'Fraunces', serif));font-weight:480;color:var(--kl-fg);display:flex;align-items:center;gap:8px;line-height:1.2;letter-spacing:-.01em;}
    .klavity-success p{margin:0 0 20px;font-size:14.5px;color:var(--kl-muted);line-height:1.5;}
    .klavity-success>h2{animation:kl-rise .45s cubic-bezier(.16,1,.3,1) .05s both;}.klavity-success>p{animation:kl-rise .45s cubic-bezier(.16,1,.3,1) .12s both;}.klavity-lead,.klavity-thanks{animation:kl-rise .45s cubic-bezier(.16,1,.3,1) .18s both;}.klavity-success>.klavity-cta{animation:kl-rise .45s cubic-bezier(.16,1,.3,1) .24s both;}
    .klavity-lead{display:flex;gap:10px;margin-bottom:16px;}
    .klavity-lead input{flex:1;background:var(--kl-input-bg);color:var(--kl-fg);border:1px solid var(--kl-border);border-radius:99px;padding:9px 16px;font-size:14px;box-sizing:border-box;}
    .klavity-lead input:focus{outline:none;border-color:var(--kl-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--kl-accent) 20%,transparent);}
    .klavity-lead button{position:relative;overflow:hidden;min-height:40px;padding:9px 18px;background:var(--kl-accent);color:var(--kl-on-accent);border:none;border-radius:99px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;box-shadow:0 2px 8px color-mix(in srgb,var(--kl-accent) 30%,transparent);}
    .klavity-lead button::after, .klavity-cta::after{content:"";position:absolute;top:0;left:0;width:100%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.25),transparent);transform:translateX(-100%);transition:transform .6s ease;}
    .klavity-lead button:hover::after, .klavity-cta:hover::after{transform:translateX(100%);}
    .klavity-lead button:disabled{opacity:.5;cursor:not-allowed;}
    .klavity-thanks{font-size:13px;color:var(--kl-fg);margin-bottom:12px;}
    .klavity-lead-err{font-size:12.5px;color:#f38ba8;margin:-6px 0 14px;line-height:1.4;animation:kl-rise .3s cubic-bezier(.16,1,.3,1) both;}
    .klavity-ref{margin:0 0 18px;font-size:13px;color:var(--kl-muted);display:flex;align-items:center;gap:8px;flex-wrap:wrap;animation:kl-rise .45s cubic-bezier(.16,1,.3,1) .15s both;}
    .klavity-ref code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;background:var(--kl-chip);color:var(--kl-fg);padding:2px 8px;border-radius:6px;user-select:all;}
    .klavity-ref a{color:var(--kl-accent);font-weight:600;text-decoration:underline;text-underline-offset:2px;transition:color .15s ease,transform .15s cubic-bezier(.2,.7,.2,1);display:inline-block;}
    .klavity-ref a:hover{transform:var(--kl-lift);}
    .klavity-ref a:focus-visible{outline:2px solid var(--kl-accent);outline-offset:2px;border-radius:4px;}
    .klavity-cta{position:relative;overflow:hidden;display:inline-block;padding:12px 20px;background:linear-gradient(135deg,var(--kl-accent),color-mix(in srgb,var(--kl-accent) 70%,#8b5cf6));color:var(--kl-on-accent);border-radius:99px;font-size:14px;font-weight:700;text-decoration:none;margin-bottom:12px;text-align:center;box-shadow:0 4px 14px color-mix(in srgb,var(--kl-accent) 35%,transparent);}
    .klavity-pb{text-align:center;font-size:10px;color:var(--kl-muted);margin-top:12px;}
    .klavity-pb a{color:var(--kl-muted);text-decoration:none;transition:color .15s ease;}
    .klavity-pb a:hover{color:var(--kl-accent);}
    /* ── Button micro-interactions — subtle hover lift/scale + press, Klavity-accent on hover, focus
       rings. Same feel as the right-click menu + dashboard buttons. Transform amounts are CSS vars so
       prefers-reduced-motion can zero them (below). color-mix degrades gracefully if unsupported. ── */
    .klavity-modal{--kl-lift:translateY(-1px) scale(1.02);--kl-press:scale(.97);--kl-bhover:scale(1.05);--kl-bpress:scale(.97);}
    .klavity-toggle button,.klavity-actions button,.klavity-submit,.klavity-lead button,.klavity-cta,.klavity-desc,input.klavity-remail,.klavity-lead input{transition:transform .15s cubic-bezier(.2,.7,.2,1),background .15s ease,border-color .15s ease,box-shadow .15s ease,color .15s ease,filter .15s ease;will-change:transform;}
    .klavity-rm,.klavity-mk{transition:transform .15s cubic-bezier(.2,.7,.2,1),background .15s ease,color .15s ease,box-shadow .15s ease;will-change:transform;}
    .klavity-desc:hover,input.klavity-remail:hover,.klavity-lead input:hover{transform:var(--kl-lift);border-color:var(--kl-accent);box-shadow:0 7px 18px color-mix(in srgb,var(--kl-accent) 16%,transparent),0 0 0 1px color-mix(in srgb,var(--kl-accent) 14%,transparent);}
    .klavity-desc:focus-within,.klavity-desc:focus,input.klavity-remail:focus,.klavity-lead input:focus{outline:none;border-color:var(--kl-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--kl-accent) 20%,transparent),0 8px 20px color-mix(in srgb,var(--kl-accent) 14%,transparent);}
    /* Bug/Feature toggle — lift + soft accent glow (keeps the active chip's highlight intact) */
    .klavity-toggle button:hover{transform:var(--kl-lift);box-shadow:0 4px 12px color-mix(in srgb,var(--kl-accent) 20%,transparent);}
    .klavity-toggle button:active{transform:var(--kl-press);}
    /* Full Page / Upload / Region — lift + accent tint + accent text */
    .klavity-actions button:hover{transform:var(--kl-lift);color:var(--kl-accent);background:color-mix(in srgb,var(--kl-chip) 80%,var(--kl-accent) 20%);box-shadow:0 5px 14px color-mix(in srgb,var(--kl-accent) 22%,transparent);}
    .klavity-actions button:active{transform:var(--kl-press);}
    /* Submit + lead submit + CTA (accent buttons) — lift + brighten + accent-tinted glow */
    .klavity-submit:hover:not(:disabled),.klavity-lead button:hover:not(:disabled),.klavity-cta:hover{transform:var(--kl-lift);filter:brightness(1.05);background:linear-gradient(135deg,var(--kl-accent),color-mix(in srgb,var(--kl-accent) 70%,#8b5cf6));box-shadow:0 8px 22px color-mix(in srgb,var(--kl-accent) 45%,transparent);}
    .klavity-submit:active:not(:disabled),.klavity-lead button:active:not(:disabled),.klavity-cta:active{transform:var(--kl-press);}
    /* Thumbnail action badges (X remove, pencil edit) — pop on hover, press in */
    .klavity-rm:hover{transform:var(--kl-bhover);color:var(--kl-accent);background:color-mix(in srgb,var(--kl-chip) 82%,var(--kl-accent) 18%);box-shadow:0 3px 9px rgba(0,0,0,.22);}
    .klavity-mk:hover{transform:var(--kl-bhover);background:color-mix(in srgb,var(--kl-accent) 85%,#fff);box-shadow:0 3px 9px color-mix(in srgb,var(--kl-accent) 30%,transparent);}
    .klavity-rm:active,.klavity-mk:active{transform:var(--kl-bpress);}
    .klavity-rm svg,.klavity-mk svg{transition:transform .2s ease;will-change:transform;}
    .klavity-rm:hover svg{transform:rotate(90deg);}
    .klavity-mk:hover svg{transform:rotate(15deg) scale(1.1);}
    /* Close (×) — top-right corner; same lift+accent / press / focus feel as the rest. 30px visible button
       with a ::after pseudo extending the hit area to ≥40×40 (sits in the reserved toggle padding, so it
       never overlaps the Bug/Feature buttons). */
    .klavity-x{position:absolute;top:14px;right:14px;z-index:3;width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;padding:0;background:transparent;color:var(--kl-muted);border:none;border-radius:9px;cursor:pointer;transition:transform .15s cubic-bezier(.34,1.56,.64,1),background .15s ease,color .15s ease;will-change:transform;}
    .klavity-x svg{display:block;transition:transform .25s ease;will-change:transform;}
    .klavity-x:hover svg{transform:rotate(90deg) scale(1.12);}
    .klavity-x::after{content:"";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:40px;height:40px;}
    .klavity-x:hover{transform:var(--kl-lift);color:var(--kl-accent);background:color-mix(in srgb,var(--kl-accent) 14%,transparent);}
    .klavity-x:active{transform:var(--kl-press);}
    /* KLA-412 minimize (─) — sits just left of the close (×). Same lift/press/focus feel. The toggle
       reserves extra right padding (via :has) so neither header button overlaps the Bug/Feature chips. */
    .klavity-min{position:absolute;top:14px;right:50px;z-index:3;width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;padding:0;background:transparent;color:var(--kl-muted);border:none;border-radius:9px;cursor:pointer;transition:transform .15s cubic-bezier(.34,1.56,.64,1),background .15s ease,color .15s ease;will-change:transform;}
    .klavity-min::after{content:"";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:40px;height:40px;}
    .klavity-min:hover{transform:var(--kl-lift);color:var(--kl-accent);background:color-mix(in srgb,var(--kl-accent) 14%,transparent);}
    .klavity-min:active{transform:var(--kl-press);}
    .klavity-min:focus-visible{outline:2px solid var(--kl-accent);outline-offset:2px;}
    /* Minimize (─) and Close (×) are pinned to the modal's top-right corner while the side column scrolls. Padding the first row
       wasn't enough: once scrolled, any row (e.g. "Start Recording") slid UNDER the buttons. So on the two-column layout the side
       column's scroll area starts BELOW the button row — nothing can ever pass beneath them. (The divider moves to the hero so it
       still runs full height.) */
    /* KD-3086: the side column's top row carries a "New report" heading, left of minimize / close (wide layout only). */
    .kl-side-head{display:none;}
    @media (min-width:761px){.kl-side-head{display:flex;align-items:center;position:absolute;top:0;right:0;width:var(--kl-side-w);height:58px;padding:0 96px 0 20px;box-sizing:border-box;font-size:15px;font-weight:700;letter-spacing:-.01em;color:var(--kl-fg);pointer-events:none;z-index:2;}}
    @media (min-width:761px){.kl-side{margin-top:52px;padding-top:6px;border-left:none;}.kl-hero{border-right:1px solid var(--kl-border);}.kl-side>.klavity-toggle,.kl-side>.klavity-types,.kl-side>.klavity-title-label{padding-right:0;}}
    /* Narrow layout: the screenshot toolbar is the top row instead, so it reserves the corner (× alone, or ─ + ×). */
    @media (max-width:760px){.kl-hero-tools{padding-right:50px;}.klavity-modal:has(.klavity-min) .kl-hero-tools{padding-right:86px;}}
    /* KLA-412 per-shot page label — the mono path each screenshot came from, under its thumbnail. Only
       rendered for shots that carry page metadata, so single-page reports show no label. */
    .klavity-pglabel{margin-top:4px;max-width:104px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:9.5px;line-height:1.3;color:var(--kl-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
    .klavity-pglabel b{color:var(--kl-accent);font-weight:600;}
    /* Keyboard accessibility — visible focus ring on every control */
    .klavity-toggle button:focus-visible,.klavity-actions button:focus-visible,.klavity-submit:focus-visible,.klavity-lead button:focus-visible,.klavity-cta:focus-visible,.klavity-rm:focus-visible,.klavity-mk:focus-visible,.klavity-x:focus-visible{outline:2px solid var(--kl-accent);outline-offset:2px;}
    /* ── Screen button: the (i) badge is a purely visual affordance nested inside the button.
       Hovering the entire Screen button shows the floating tooltip (KLA-15/KLA-26/KLA-31). ── */
    /* KLA-587: "Snap" is the primary default capture — real tab pixels (every image, embedded frame and web
       font, no CORS gaps). Style it as the primary/accent button so the reporter's eye + first click land
       here; Full Page (the DOM re-render) stays the neutral fallback. Snap still requires a user gesture, so
       "default" = the primary button + steer, NOT an auto-fired permission prompt (see KLAVITYKLA-473).
       (The stacked "RECOMMENDED" pill was dropped per founder ask — accent styling carries the emphasis.) */
    #klavity-sharp{flex:1.4;background:var(--kl-accent);color:var(--kl-on-accent);font-weight:600;}
    #klavity-sharp:hover{filter:brightness(1.06);}
    #klavity-sharp .kl-cap-main{display:inline-flex;align-items:center;justify-content:center;gap:6px;line-height:1;}
    #klavity-sharp .kl-info-badge{opacity:.7;}
    #klavity-sharp:hover .kl-info-badge,#klavity-sharp:focus-visible .kl-info-badge{opacity:1;}
    /* Faded (i) circle inside the Screen button — lights up on button hover to signal "info here". */
    /* Absolutely-positioned in the button's top-right corner so it never consumes flex-row width and
       can't overflow the button edge (the "Screen (i)" overflow). Button is position:relative. */
    .kl-info-badge{position:absolute;top:3px;right:4px;display:inline-flex;align-items:center;justify-content:center;width:12px;height:12px;opacity:0.4;transition:opacity .15s ease;pointer-events:none;}
    .klavity-actions button:hover .kl-info-badge,.klavity-actions button:focus-visible .kl-info-badge{opacity:0.85;}
    /* .klavity-info-pop is kept in markup for its text; visibility is JS-driven via .kl-float-tip so
       the tooltip is rendered outside the overflow:hidden modal and is never clipped. */
    .klavity-info-pop{display:none;}
    /* Floating tooltip — appended to the shadow root (sibling of overlay), position:fixed to viewport so
       overflow:hidden on .klavity-modal cannot clip it. JS positions it with full viewport edge-detection. */
    .kl-float-tip{position:fixed;width:228px;max-width:calc(100vw - 16px);padding:10px 12px;border-radius:10px;background:var(--kl-bg);color:var(--kl-fg);box-shadow:0 0 0 1px var(--kl-border),0 12px 30px rgba(20,16,40,.22);font-size:12px;line-height:1.45;text-align:left;text-wrap:pretty;z-index:2147483647;pointer-events:none;visibility:hidden;opacity:0;transition:opacity .15s ease,visibility .15s step-end;}
    .kl-float-tip.kl-show{visibility:visible;opacity:1;transition:opacity .15s ease;}
    .kl-float-tip b{color:var(--kl-fg);font-weight:600;}
    /* ── Capture-source active/selected indicator (KLA-21) ──────────────────────────────────────
       .kl-active is applied to whichever capture button the user most recently used successfully.
       Uses the same accent palette and transition system as the rest of the modal so it reads as
       "native" — no custom keyframes; the existing press→release spring on transform is enough.
       A small CSS checkmark (rotated L-shape border) appears at the top-right corner as a clear
       "selected" badge without adding any DOM weight. ── */
    .klavity-actions button.kl-active{
      position:relative;
      color:var(--kl-accent);
      background:color-mix(in srgb,var(--kl-accent) 12%,var(--kl-chip));
      box-shadow:0 0 0 1.5px var(--kl-accent),0 4px 14px color-mix(in srgb,var(--kl-accent) 18%,transparent);
    }
    .klavity-actions button.kl-active .kl-cap-ic{color:var(--kl-accent);transform:scale(1.08) rotate(3deg);}
    /* KLA-612: the primary Snap button (#klavity-sharp) ALWAYS has a SOLID accent (purple) background — even
       when it's the .kl-active capture source. The generic .kl-active .kl-cap-ic rule above paints the glyph
       --kl-accent (purple), which on this button = purple-on-purple → the app-window icon vanishes (same class
       of bug as the "missing Bug icon"). Pin the Snap icon to on-accent (white) so it stays visible next to the
       "Snap" label in BOTH rest and active states. ID specificity (1,0,1) beats the .kl-active rule (0,3,1). */
    #klavity-sharp .kl-cap-ic{color:var(--kl-on-accent);}
    /* KLA composer-polish: the Bug/Feature toggle's ACTIVE chip has a SOLID accent (purple) background, so
       the icon must be on-accent (white) — NOT accent, which would paint the glyph the same colour as its
       background and make it invisible (the "missing Bug icon" report). Inactive chips inherit --kl-fg. */
    .klavity-toggle button.active .kl-cap-ic{color:var(--kl-on-accent);transform:scale(1.08) rotate(3deg);}
    .klavity-actions button.kl-active::after{
      content:"";position:absolute;top:-4px;right:-4px;
      width:14px;height:14px;border-radius:50%;
      background:var(--kl-accent);
      box-shadow:0 1px 3px rgba(0,0,0,.25);
      z-index:2;
    }
    .klavity-actions button.kl-active::before{
      content:"";position:absolute;top:-4px;right:-4px;
      width:14px;height:14px;
      background-color:var(--kl-on-accent);
      -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='4.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='20 6 9 17 4 12'/%3E%3C/svg%3E") no-repeat center/8px;
      mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='4.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='20 6 9 17 4 12'/%3E%3C/svg%3E") no-repeat center/8px;
      z-index:3;
    }
    @media (max-width:430px){.klavity-lead{flex-direction:column}.klavity-lead button{width:100%;}}
    #klavity-voice{position:relative;}
    #klavity-voice .kl-cap-ic{position:relative;}
    .kl-vring{display:none;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:36px;height:36px;pointer-events:none;}
    .kl-vring-bg{stroke:color-mix(in srgb,var(--kl-border) 80%,transparent);}
    .kl-vring-prog{stroke:var(--kl-accent);transition:stroke .3s ease;}
    #klavity-voice.kl-voice-rec .kl-vring{display:block;}
    /* KLA-613: the recording state is unmistakable AT THE CONTROL — a clearly red, GLOWING/PULSING circle with
       the stop-square glyph — so we no longer need (and no longer render) the disconnected "Recording — tap to
       stop" text row far below the description. Action + feedback are now co-located where the user clicked. */
    #klavity-voice.kl-voice-rec{color:rgb(220 38 38);background:color-mix(in srgb,rgb(220 38 38) 16%,var(--kl-chip));box-shadow:0 0 0 2px rgba(220,38,38,.55),0 0 12px 2px rgba(220,38,38,.45);animation:kl-rec-glow 1.4s ease-in-out infinite;}
    @keyframes kl-rec-glow{0%{box-shadow:0 0 0 0 rgba(220,38,38,.55),0 0 10px 1px rgba(220,38,38,.35);}50%{box-shadow:0 0 0 4px rgba(220,38,38,.28),0 0 18px 5px rgba(220,38,38,.55);}100%{box-shadow:0 0 0 0 rgba(220,38,38,.55),0 0 10px 1px rgba(220,38,38,.35);}}
    @media (prefers-reduced-motion: reduce){#klavity-voice.kl-voice-rec{animation:none;box-shadow:0 0 0 2px rgba(220,38,38,.6);}}
    #klavity-voice.kl-voice-warn .kl-vring-prog{stroke:#f97316;}
    .kl-vdot{display:none;position:absolute;top:0;right:0;width:6px;height:6px;border-radius:50%;background:rgb(220 38 38);}
    #klavity-voice.kl-voice-rec .kl-vdot{display:block;animation:kl-vdot-pulse 1.2s ease infinite;}
    @media (prefers-reduced-motion: reduce){#klavity-voice.kl-voice-rec .kl-vdot{animation:none;}}
    /* KLA voice-fix / KLA-613: an OBVIOUS Stop affordance while recording — the mic icon swaps to a solid red
       stop square so the user can clearly see it's live and that tapping stops it. This glyph + the red glow ARE
       the recording feedback now (no separate status text). */
    .kl-vstop{display:none;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:11px;height:11px;border-radius:2px;background:rgb(220 38 38);}
    #klavity-voice.kl-voice-rec .kl-cap-ic>svg{opacity:0;}
    #klavity-voice.kl-voice-rec .kl-vstop{display:block;}
    @keyframes kl-vdot-pulse{0%,100%{opacity:1;transform:scale(1);}50%{opacity:.5;transform:scale(.7);}}
    /* KLAVITYKLA-495: the voice status/error gets its OWN block row (was dynamically inserted right after
       the textarea, where the Report-clarity bar's negative top margin painted over it). It sits between
       the description and the clarity helper, so the two never collide. */
    .klavity-voice-status{margin:6px 0 10px;font-size:12px;line-height:1.4;display:flex;align-items:center;gap:6px;}
    .klavity-voice-status[hidden]{display:none;}
    .klavity-voice-status.kl-vs-info{color:var(--kl-muted);}
    .klavity-voice-status.kl-vs-info::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--kl-accent);flex:0 0 auto;animation:kl-vdot-pulse 1.2s ease infinite;}
    .klavity-voice-status.kl-vs-err{color:rgb(220 38 38);}
    @media (prefers-reduced-motion: reduce){.klavity-overlay,.klavity-modal,.klavity-modal.kl-closing,.klavity-modal>*, .klavity-toast-progress{animation-duration:.01ms!important;}.klavity-modal{--kl-lift:none;--kl-press:none;--kl-bhover:none;--kl-bpress:none;}.klavity-info,.klavity-rm,.klavity-mk{transition:none!important;}.klavity-actions button.kl-loading{animation:none;}.klavity-actions .kl-cap-ic,.klavity-toggle .kl-cap-ic{transition:none;transform:none!important;}}
  `, s.appendChild(Ol);
  const Jr = document.createElement("div");
  Jr.className = "klavity-overlay";
  const ue = document.createElement("div");
  ue.className = "klavity-modal", ue.innerHTML = `
    ${C ? '<button class="klavity-min" id="klavity-min" type="button" aria-label="Minimize" title="Minimize (keeps your evidence)"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-0.125em" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/></svg></button>' : ""}
    <button class="klavity-x" id="klavity-x" type="button" aria-label="Close" title="Close (Esc)">${te("x", { size: 16 })}</button>
    <div class="kl-side-head" id="klavity-side-head" aria-hidden="true">New report</div>
    <div class="kl-hero" id="klavity-hero">
      <div class="kl-hero-tools" id="klavity-hero-tools"></div>
      <div class="kl-hero-stage" id="klavity-hero-stage">
        <div class="kl-hero-empty" id="klavity-hero-empty">${te("image", { size: 34 })}<span id="klavity-hero-empty-txt">Capture or upload a screenshot to start marking it up</span></div>
      </div>
      <div class="klavity-strip" id="klavity-strip"></div>
      ${t.onCaptureSharp ? '<div class="klavity-sharphint" id="klavity-sharphint" role="status" aria-live="polite" hidden></div>' : ""}
    </div>
    <div class="kl-side" id="klavity-side">
      ${t.showTitleField ? '<label class="klavity-title-label" for="klavity-title">Title<input type="text" class="klavity-title" id="klavity-title" maxlength="200" placeholder="One line summarising the issue"></label>' : ""}
      ${Ce ? `<div class="klavity-types" id="klavity-types" role="radiogroup" aria-label="Issue type">${Ce.map((m) => `<button type="button" class="kl-type-chip${m.value === e ? " active" : ""}" data-kind="${Ne(m.value)}" role="radio" aria-checked="${m.value === e ? "true" : "false"}">${Ne(m.label)}${m.mappingLabel ? `<span class="kl-type-map">${Ne(m.mappingLabel)}</span>` : ""}</button>`).join("")}</div>` : `<div class="klavity-toggle">
        <button class="kl-toggle-bug ${e === "bug" ? "active" : ""}"><span class="kl-cap-ic">${te("bug")}</span>Bug</button>
        <button class="kl-toggle-feat ${e === "feature" ? "active" : ""}"><span class="kl-cap-ic">${te("lightbulb")}</span>Feature</button>
      </div>`}
      
      
      ${et ? `<div class="kl-multi" id="klavity-multi">
        <div class="kl-multi-head"><span class="kl-multi-ic">${te("monitor", { size: 18 })}</span><span class="kl-multi-name">Report Multiple Issues</span><span class="kl-multi-badge">${te("sparkles", { size: 10 })} AI Powered</span></div>
        <p class="kl-multi-copy">${ve ? "Walk through your app and mark each problem. AI writes a separate ticket for every one." : "Record your screen with voice narration. AI will analyse it, identify multiple issues and create separate tickets for you."}</p>
        <button type="button" class="kl-multi-start" id="klavity-multi-start"></button>
        <p class="kl-multi-status" id="klavity-multi-status" role="status" aria-live="polite" hidden></p>
      </div>` : ""}
      <div class="klavity-actions">
        ${t.onCaptureSharp ? `<button id="klavity-sharp" class="kl-cap-primary" aria-label="Snap capture" title="Snap capture" aria-describedby="klavity-sharp-tip"><span class="kl-cap-main"><span class="kl-cap-ic">${te("app-window")}</span><span class="kl-sharp-label">Snap</span></span><span class="kl-info-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:block"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg></span><span id="klavity-sharp-tip" class="klavity-info-pop" role="tooltip">${t.snapWithoutSharePrompt ? "<b>Snap</b> grabs the <b>whole page — every image, embedded frame, and web font, pixel-perfect</b>." : "<b>Snap</b> takes a picture of <b>what you see on the page right now</b>."}</span></button>` : ""}
        <button id="klavity-full" title="Full Page — capture the whole page, top to bottom"><span class="kl-cap-ic">${te("camera")}</span><span class="kl-full-label">Full Page</span></button>
        
        <button id="klavity-upload" title="${S ? "Add a screenshot, video, or file (images, MP4, PDF, .log, .har, ...)" : "Upload a screenshot"}"><span class="kl-cap-ic">${te(S ? "paperclip" : "image")}</span><span class="kl-upload-label">${S ? "Attach" : "Upload"}</span></button>
        ${je ? `<button id="klavity-record" title="Record your screen, camera and narration"><span class="kl-cap-ic">${te("monitor")}</span><span class="kl-record-label">Record me</span></button>` : ""}
        ${t.onRegionCapture ? `<button id="klavity-region"><span class="kl-cap-ic">${te("scissors")}</span><span class="kl-region-label">Region</span></button>` : ""}
        ${t.onPickElement ? `<button id="klavity-pick" title="Pick the exact element that's broken"><span class="kl-cap-ic">${te("mouse-pointer-2")}</span><span class="kl-pick-label">Pick element</span></button>` : ""}
      </div>
      ${t.onPickElement ? '<div class="klavity-pickinfo" id="klavity-pickinfo" role="status" aria-live="polite" hidden></div>' : ""}
      
      
      <input type="file" id="klavity-file" accept="${S ? qb : "image/*,.heic,.heif"}" multiple style="display:none">
      ${S ? `<div class="klavity-attach-hint" id="klavity-attach-hint"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg><span>Images, video, PDF or logs — up to ${O >= 1024 * 1024 * 1024 ? Math.round(O / 1024 / 1024 / 1024) + "GB" : Math.round(O / 1024 / 1024) + "MB"} each</span></div>` : ""}
      
      <div class="klavity-descbar">
        <div class="klavity-counter" id="klavity-counter" hidden>0/${w} images</div>
        ${ee ? `<button id="klavity-voice" class="kl-voice-circle" type="button" title="Voice dictation" aria-label="Voice dictation" aria-pressed="false"><span class="kl-cap-ic">${te("mic")}<span class="kl-vdot"></span><span class="kl-vstop" aria-hidden="true"></span></span><svg class="kl-vring" viewBox="0 0 32 32" aria-hidden="true"><circle class="kl-vring-bg" cx="16" cy="16" r="13" fill="none" stroke-width="2"/><circle class="kl-vring-prog" cx="16" cy="16" r="13" fill="none" stroke-width="2" stroke-dasharray="81.68" stroke-dashoffset="81.68" stroke-linecap="round" transform="rotate(-90 16 16)"/></svg></button>` : ""}
      </div>
      ${S ? '<div class="klavity-capmsg" id="klavity-capmsg" role="alert" hidden></div>' : ""}
      ${S ? '<div class="klavity-files" id="klavity-files" hidden></div>' : ""}
      
      <div class="klavity-error" id="klavity-err"></div>
      <div class="klavity-desc" id="klavity-desc" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Description" data-ph="${e === "feature" ? "Describe the feature you'd like..." : "Describe the bug..."}"></div>
      <div class="klavity-desc-hint" id="klavity-desc-hint" hidden>${te("sparkles", { size: 13 })}<span>No title needed — we'll auto-generate one for you</span></div>
      ${t.onEnhance ? `<div class="klavity-enhance-row" id="klavity-enhance-row">
        <button type="button" class="klavity-enhance-btn" id="klavity-enhance">${te("sparkles", { size: 14 })}<span>Enhance with AI</span></button>
        <button type="button" class="klavity-enhance-undo" id="klavity-enhance-undo" hidden>${te("rotate-cw", { size: 13 })}<span>Undo</span></button>
        <button type="button" class="klavity-enhance-regen" id="klavity-enhance-regen" hidden>${te("refresh-cw", { size: 13 })}<span>Regenerate</span></button>
      </div>
      <div class="klavity-enhance-spin" id="klavity-enhance-spin" hidden><span class="kl-enh-loader"></span><span>Drafting from your screenshot…</span></div>` : ""}
      
      <label class="klavity-remail-label" for="klavity-remail">Email${t.requireEmail ? "" : " (optional)"}</label>
      <div class="klavity-remail-wrap">
        <input type="email" class="klavity-remail" id="klavity-remail" placeholder="name@company.com" autocomplete="klavity-off" autocapitalize="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore data-form-type="other" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="klavity-remail-sugg">
        <span class="klavity-remail-caret" id="klavity-remail-caret" aria-hidden="true"></span>
      <div class="klavity-remail-sugg" id="klavity-remail-sugg" role="listbox" aria-label="People" hidden>
        <div class="klavity-remail-matches" id="klavity-remail-matches"></div>
        <button type="button" class="klavity-remail-sugg-opt klavity-remail-create" id="klavity-remail-addcontact" role="option" aria-selected="false" title="Saves this email as a contact so the team can reply and tag you. Contacts don't get access to the project." hidden>
          <span class="klavity-remail-sugg-av" aria-hidden="true">+</span>
          <span class="klavity-remail-sugg-txt">Add "<b class="klavity-remail-sugg-em"></b>" as a contact</span>
          <span class="klavity-remail-sugg-check" aria-hidden="true" hidden>${te("check", { size: 13 })}</span>
        </button>
        <div class="klavity-remail-sugg-hint" id="klavity-remail-sugg-hint">Add it as a contact so the team can reply and tag you. Contacts don't get project access.</div>
      </div>
      
      </div>
      ${ee ? '<div class="klavity-voice-status" id="klavity-voice-status" role="status" aria-live="polite" hidden></div>' : ""}
      ${n.reportClarity ? `<div class="klavity-clarity" id="klavity-clarity" role="status" aria-live="polite" hidden>
        <div class="kl-clr-bar"><i></i><i></i><i></i></div>
        <div class="kl-clr-row"><span>Report clarity</span><span class="kl-clr-st" id="klavity-clarity-status">Needs detail</span></div>
        <div class="kl-clr-chips">
          <span class="kl-clr-chip" id="klavity-clarity-problem"><span class="kl-clr-mark">○</span> What's broken</span>
          <span class="kl-clr-chip" id="klavity-clarity-expected"><span class="kl-clr-mark">○</span> What you expected</span>
          <span class="kl-clr-chip" id="klavity-clarity-repro"><span class="kl-clr-mark">○</span> How to reproduce</span>
        </div>
      </div>` : ""}
      ${t.onCheckKnown ? '<div class="klavity-known" id="klavity-known" role="status" aria-live="polite" hidden></div>' : ""}
      ${n.reportClarity && n.preSubmitNudge !== !1 ? `<div class="klavity-nudge" id="klavity-nudge" role="alert" hidden>
        <div class="kl-nudge-h">This might be hard for the team to act on</div>
        <div class="kl-nudge-d">Adding what you expected + one step to reproduce gets it fixed faster. Or send it as-is — your call.</div>
        <div class="kl-nudge-row"><button type="button" class="kl-nudge-add" id="klavity-nudge-add">Add detail</button><button type="button" class="kl-nudge-anyway" id="klavity-nudge-anyway">Submit anyway</button></div>
      </div>` : ""}
      ${n.submitTargetToggle !== !1 ? `<div class="klavity-target" id="klavity-target">
        <div class="kl-tgt-label">Where should this go?</div>
        <div class="kl-tgt-seg" role="radiogroup" aria-label="Where should this report go?">
          <button type="button" class="kl-tgt-opt on" id="klavity-target-project" role="radio" aria-checked="true" data-target="project">Your team<small>${Ne(n.projectDisplayName || "your project")}</small></button>
          <button type="button" class="kl-tgt-opt" id="klavity-target-klavity" role="radio" aria-checked="false" data-target="klavity">Klavity<small>problem with this tool</small></button>
        </div>
      </div>` : ""}
      ${t.consoleAttachToggle ? `<div class="klavity-conlog" id="klavity-conlog">
        <label class="kl-conlog-lbl" title="Attach this page's captured console logs to the report">
          <input type="checkbox" id="klavity-conlog-cb" checked>${te("file-text", { size: 14 })}<span>Attach console logs</span>
        </label>
      </div>` : ""}
      <button type="button" class="klavity-submit" id="klavity-submit" disabled>Submit</button>
      <div class="klavity-progress" id="klavity-progress" role="progressbar" aria-label="Uploading report"><div class="klavity-progress-fill" id="klavity-progress-fill"></div></div>
    </div>
  `, Jr.appendChild(ue), s.appendChild(Jr);
  const it = s.getElementById("klavity-sharp"), Nl = s.querySelector(".klavity-info-pop");
  if (it && Nl) {
    const m = document.createElement("div");
    m.className = "kl-float-tip", m.setAttribute("role", "tooltip"), m.innerHTML = Nl.innerHTML, s.appendChild(m);
    const b = (x, R) => {
      const L = it.getBoundingClientRect(), N = Math.min(R, window.innerWidth - 16), I = 8, z = window.innerWidth, B = window.innerHeight;
      x.style.left = Math.max(I, Math.min(L.left + L.width / 2 - N / 2, z - N - I)) + "px", x.style.top = "-9999px", x.style.visibility = "hidden", x.style.display = "block";
      const U = x.offsetHeight;
      x.style.display = "";
      let Y = L.bottom + 8;
      Y + U + I > B && (Y = L.top - U - 8), x.style.top = Math.max(I, Math.min(Y, B - U - I)) + "px", x.style.visibility = "";
    }, k = () => {
      b(m, 228), m.classList.add("kl-show");
    }, M = () => {
      m.classList.remove("kl-show");
    };
    it.addEventListener("mouseenter", k), it.addEventListener("mouseleave", M), it.addEventListener("focus", k), it.addEventListener("blur", M);
  }
  function nf(m) {
    Tr = m === "attached", pt();
  }
  const Pl = {
    shadowRoot: s,
    // Host seeds shots it already tracks (evidence-session restore, region-initial): fireAdded=false so
    // onShotAdded does NOT re-fire (which would double-persist). Page metadata is carried through as-is.
    addScreenshot: (m, b, k, M, x, R, L) => Xt(m, b, k, !1, !!M, x, R, L),
    // fireAdded=true: select the new shot as the active hero + fire onShotAdded (persist). See interface doc.
    addCapturedShot: (m, b, k, M, x) => Xt(m, b, k, !0, !!M, x),
    close: vr,
    // KLA-772: expose the full per-image overlay map so the host can persist it on minimize.
    getAnnotations: tf,
    setReplayState: nf,
    // KLA-591: mirror the aggregate upload percent onto every video tile + file chip while a submit is in
    // flight. Re-renders the strip + chips so the bars paint; passing null clears them.
    setUploadProgress: (m) => {
      if (Le = Yi(m), !Ke)
        try {
          Me(), Ri();
        } catch {
        }
    },
    addRecording: (m) => {
      if (!m || Ke) return;
      const b = ie.findIndex((k) => k.id && m.id && k.id === m.id || k.dataUrl && m.dataUrl && k.dataUrl === m.dataUrl);
      b >= 0 ? (ie[b] = m, be = b) : (ie.push(m), be = ie.length - 1), Ve = null, xn();
    }
  };
  function Me() {
    const m = s.getElementById("klavity-strip"), b = s.getElementById("klavity-counter");
    m.innerHTML = "", c.forEach((k, M) => {
      const x = document.createElement("div");
      x.className = "klavity-thumb", M === We && x.classList.add("kl-thumb-active");
      const R = document.createElement("img");
      R.src = k, R.title = "Click to select + mark up", R.addEventListener("load", () => {
        R.naturalHeight > R.naturalWidth * 1.4 && x.classList.add("kl-tall");
      }, { once: !0 }), R.addEventListener("click", () => {
        We = M, Ve = null, be = null, Me();
      });
      const L = document.createElement("button");
      L.className = "klavity-rm", L.innerHTML = te("x", { size: 13 }), L.title = "Remove", L.addEventListener("click", (B) => {
        B.stopPropagation(), Wo(M), Me();
      });
      const N = document.createElement("button");
      N.className = "klavity-mk", N.innerHTML = te("pencil", { size: 13 }), N.title = "Mark up", N.addEventListener("click", (B) => {
        B.stopPropagation(), $f(M);
      });
      const I = document.createElement("div");
      I.className = "klavity-thumb-media", I.append(R, L, N), x.append(I);
      const z = a[M];
      if (z) {
        const B = Ub[z], U = document.createElement("span");
        if (U.className = "klavity-qb kl-q-" + z, U.title = z === "real-pixel" ? "Pixel-perfect capture (every image included)" : z === "wireframe" ? 'Wireframe fallback — layout only, images not captured. This shot may contain defects; use "Retake sharp" for a pixel-perfect capture.' : 'Rendered screenshot — may be missing images or detail. This shot can contain defects; use "Retake sharp" for a pixel-perfect capture.', U.innerHTML = te(B.iconName, { size: 10 }) + '<span class="klavity-qb-t">' + Ne(B.label) + "</span>", I.appendChild(U), B.degraded && t.onRetakeSharp) {
          const Y = document.createElement("button");
          Y.type = "button", Y.className = "klavity-retake", Y.innerHTML = te("zap", { size: 11 }) + "<span>Retake sharp</span>", Y.title = "Recapture this shot at full pixel quality" + (t.snapWithoutSharePrompt ? "" : " (your browser asks to share this tab)"), Y.addEventListener("click", (H) => {
            H.stopPropagation(), ql(M, Y);
          }), x.appendChild(Y);
        }
      }
      if (Bl.has(M)) {
        const B = document.createElement("div");
        B.className = "klavity-retake-note", B.textContent = "Markup cleared for the retake.", x.appendChild(B);
      }
      m.appendChild(x);
    }), W.forEach((k, M) => {
      if (an(k) !== "video") return;
      const x = document.createElement("div");
      x.className = "klavity-thumb kl-video-thumb", Ve === M && x.classList.add("kl-thumb-active");
      const R = document.createElement("video");
      R.src = ke(k), R.muted = !0, R.preload = "metadata", R.setAttribute("playsinline", ""), R.tabIndex = -1;
      const L = document.createElement("span");
      L.className = "kl-video-play", L.setAttribute("aria-hidden", "true"), L.innerHTML = te("play", { size: 16 });
      const N = document.createElement("span");
      N.className = "kl-video-badge", N.innerHTML = te("play", { size: 9 }) + "<span>Video</span>", x.title = "Click to play " + k.name, x.addEventListener("click", () => {
        Ve = M, be = null, Me();
      });
      const I = document.createElement("button");
      I.className = "klavity-rm", I.innerHTML = te("x", { size: 13 }), I.title = "Remove", I.addEventListener("click", (B) => {
        B.stopPropagation(), Hl(M);
      }), x.append(R, L, N, I);
      const z = Yi(Le);
      if (z != null) {
        const B = document.createElement("div");
        B.className = "kl-att-prog";
        const U = document.createElement("i");
        U.style.width = z + "%", B.appendChild(U), x.appendChild(B);
      }
      m.appendChild(x);
    }), ie.forEach((k, M) => {
      const x = document.createElement("div");
      x.className = "klavity-thumb kl-video-thumb kl-rec-tile", be === M && x.classList.add("kl-thumb-active");
      const R = document.createElement("video");
      let L = k.dataUrl;
      k.blob && typeof URL < "u" && typeof URL.createObjectURL == "function" && (L = k._previewUrl || (k._previewUrl = URL.createObjectURL(k.blob))), R.src = L, R.muted = !0, R.preload = "metadata", R.setAttribute("playsinline", ""), R.tabIndex = -1;
      const N = document.createElement("span");
      N.className = "kl-video-play", N.setAttribute("aria-hidden", "true"), N.innerHTML = te("play", { size: 16 });
      const I = Math.round(k.durationMs / 1e3), z = document.createElement("span");
      z.className = "kl-video-badge", z.innerHTML = te("play", { size: 9 }) + `<span>${Math.floor(I / 60)}:${String(I % 60).padStart(2, "0")}${k.screenOnly ? " · screen" : ""}</span>`, x.title = "Click to play your recording", x.addEventListener("click", () => {
        be = M, Ve = null, Me();
      });
      const B = document.createElement("button");
      B.type = "button", B.className = "kl-rerec", B.innerHTML = te("refresh-cw", { size: 12 }), B.title = "Re-record", B.setAttribute("aria-label", "Re-record"), B.addEventListener("click", (H) => {
        var V;
        H.stopPropagation();
        const K = ie.splice(M, 1)[0];
        if (K && K._previewUrl)
          try {
            URL.revokeObjectURL(K._previewUrl);
          } catch {
          }
        be === M ? be = null : be != null && be > M && (be -= 1), xn();
        try {
          (V = s.getElementById("klavity-record")) == null || V.click();
        } catch {
        }
      });
      const U = document.createElement("button");
      U.className = "klavity-rm", U.innerHTML = te("x", { size: 13 }), U.title = "Remove", U.addEventListener("click", (H) => {
        H.stopPropagation();
        const K = ie.splice(M, 1)[0];
        if (K && K._previewUrl)
          try {
            URL.revokeObjectURL(K._previewUrl);
          } catch {
          }
        be === M ? be = null : be != null && be > M && (be -= 1), xn();
      }), x.append(R, N, z, B, U);
      const Y = Yi(Le);
      if (Y != null) {
        const H = document.createElement("div");
        H.className = "kl-att-prog";
        const K = document.createElement("i");
        K.style.width = Y + "%", H.appendChild(K), x.appendChild(H);
      }
      m.appendChild(x);
    });
    try {
      const k = m.children[We];
      k && typeof k.scrollIntoView == "function" && k.scrollIntoView({ block: "nearest", inline: "nearest" });
    } catch {
    }
    if (l) {
      const k = document.createElement("div");
      k.className = "kl-thumb-skel kl-loading", k.setAttribute("role", "status"), k.setAttribute("aria-label", "Capturing screenshot"), k.innerHTML = '<span class="kl-skel-spin" aria-hidden="true"></span><span>Capturing…</span>', m.appendChild(k);
    }
    b.textContent = `${c.length}/${w} images`, b instanceof HTMLElement && (b.hidden = c.length === 0), pt(), Ci(), pc();
  }
  function Ci() {
    const m = s.getElementById("klavity-sharphint");
    if (!m) return;
    if ((c.length > 0 && We >= 0 && We < c.length && !!h[We] || f && !c.length) && !g && !!t.onCaptureSharp && !qt) {
      if (!m.dataset.built) {
        m.dataset.built = "1", m.innerHTML = "";
        const M = document.createElement("span");
        M.className = "kl-sh-ic", M.innerHTML = te("triangle-alert", { size: 15 });
        const x = document.createElement("span");
        x.className = "kl-sh-txt", x.textContent = t.snapWithoutSharePrompt ? "This screenshot may be missing images or detail. Use Snap for a pixel-perfect shot." : "Some images or detail couldn't be captured. Share this tab for an exact shot.";
        const R = document.createElement("button");
        R.type = "button", R.className = "kl-sh-use", R.textContent = t.snapWithoutSharePrompt ? "Use Snap" : "Share tab", R.addEventListener("click", () => {
          if (!c.length) {
            ni({ viewport: !0 });
            return;
          }
          g = !0, Ci(), t.snapWithoutSharePrompt || !t.onRetakeSharp ? ni() : ql(We, R);
        });
        const L = document.createElement("button");
        L.type = "button", L.className = "kl-sh-x", L.setAttribute("aria-label", "Dismiss"), L.title = "Dismiss", L.innerHTML = te("x", { size: 12 }), L.addEventListener("click", () => {
          g = !0, Ci();
        }), m.append(M, x, R, L);
      }
      m.hidden = !1, it == null || it.classList.add("kl-suggest");
    } else
      m.hidden = !0, it == null || it.classList.remove("kl-suggest");
  }
  function Mi() {
    f = !0, l = !1, Me();
  }
  function of() {
    return f ? t.onCaptureSharp && t.snapWithoutSharePrompt ? "Couldn't grab this page automatically — click Snap for a pixel-perfect shot, or attach an image." : t.onCaptureSharp ? "Couldn't capture this page. Share your tab for an exact shot, or attach an image." : "Couldn't grab this page automatically — try Full Page, or attach an image." : y ? t.onCaptureSharp ? "This page is too large to capture automatically — click Snap for what's on screen, or Full Page." : "This page is too large to capture automatically — click Full Page to capture it, or attach an image." : "Capture or upload a screenshot to start marking it up";
  }
  function Kt(m) {
    const b = s.getElementById("klavity-err");
    b && (b.textContent = m, b.style.display = "block");
  }
  function qo() {
    const m = s.getElementById("klavity-err");
    m && (m.style.display = "none");
  }
  function Wo(m) {
    var b;
    if (!(m < 0 || m >= c.length)) {
      c.splice(m, 1), u.splice(m, 1), a.splice(m, 1), h.splice(m, 1), p.splice(m, 1), delete le[m];
      for (const k of Object.keys(le).map(Number).filter((M) => M > m).sort((M, x) => M - x))
        le[k - 1] = le[k], delete le[k];
      try {
        (b = t.onShotRemoved) == null || b.call(t, m);
      } catch {
      }
      delete nt[m], delete gt[m], delete _t[m];
      for (const k of Object.keys(nt).map(Number).filter((M) => M > m).sort((M, x) => M - x))
        nt[k - 1] = nt[k], delete nt[k];
      for (const k of Object.keys(_t).map(Number).filter((M) => M > m).sort((M, x) => M - x))
        _t[k - 1] = _t[k], delete _t[k];
      for (const k of Object.keys(gt).map(Number).filter((M) => M > m).sort((M, x) => M - x))
        gt[k - 1] = gt[k], delete gt[k];
      c.length === 0 && dr(null);
    }
  }
  function Xt(m, b, k, M = !0, x = !1, R, L, N) {
    var z;
    if (c.length >= w) {
      Kt(`You can attach up to ${w} images.`);
      return;
    }
    qo(), y = !1, f = !1, c.push(m);
    const I = c.length - 1;
    if (L && Array.isArray(L.shapes) && L.shapes.length && (le[I] = Gn(L)), u.push(t.compressImage ? t.compressImage(m) : Promise.resolve(m)), a.push(b), h.push(x && b !== "real-pixel"), p.push(R), M && (We = c.length - 1, Ve = null, be = null), Me(), N && N.geo && Array.isArray(N.geo.rects) && !mt.has(m) && (mt.set(m, { geo: N.geo, capture: N.capture }), i && !M && zl()), M)
      try {
        (z = t.onShotAdded) == null || z.call(t, m, b, mt.get(m));
      } catch {
      }
  }
  function Zr() {
    return { restore: null, geo: null };
  }
  function Qr(m, b, k) {
    if (m) {
      try {
        const M = tu(document.body);
        M.rects.length && mt.set(m, { geo: M, capture: k });
      } catch {
      }
      i && zl();
    }
  }
  let Ho = Promise.resolve(), Zn = 0;
  function $l(m) {
    Zn++, Ho = m.then(() => {
      Zn--;
    }, () => {
      Zn--;
    });
  }
  function zl() {
    $l(new Promise((m) => setTimeout(() => {
      Ul().then(m, m);
    }, 0)));
  }
  function Dl(m, b, k) {
    const M = se.get(m);
    if (M) return M;
    const x = mt.get(m);
    if (!x) return null;
    const R = ru(x.geo, b, k, x.capture);
    return R && se.set(m, R), R;
  }
  function Fl(m, b) {
    var k;
    c[m] = b, u[m] = t.compressImage ? t.compressImage(b) : Promise.resolve(b), Me();
    try {
      (k = t.onShotReplaced) == null || k.call(t, m, b, a[m]);
    } catch {
    }
  }
  async function Ul() {
    const m = ++ze;
    for (let b = 0; b < c.length; b++) {
      const k = c[b];
      if (!k) continue;
      if (!i) {
        const R = $e.get(k);
        R && Fl(b, R);
        continue;
      }
      if ($e.has(k)) continue;
      let M = Se.get(k);
      if (!M) {
        const R = await nu(k, (L, N) => Dl(k, L, N));
        if (!R) continue;
        M = R.url, Se.set(k, M), $e.set(M, k), se.set(M, R.rects);
      }
      if (m !== ze) return;
      const x = c.indexOf(k);
      x >= 0 && Fl(x, M);
    }
  }
  const Bl = /* @__PURE__ */ new Set();
  async function ql(m, b) {
    if (!(qt || !t.onRetakeSharp)) {
      at(!0), b.classList.add("kl-loading"), o.style.display = "none";
      try {
        const { restore: k, geo: M } = Zr();
        let x;
        try {
          x = await t.onRetakeSharp(p[m]);
        } finally {
          k == null || k();
        }
        if (x) {
          const { dataUrl: R, quality: L } = Jt(x);
          Qr(R, M, p[m]), R && (c[m] = R, u[m] = t.compressImage ? t.compressImage(R) : Promise.resolve(R), a[m] = L ?? "real-pixel", h[m] = !1, le[m] && (delete le[m], Bl.add(m), Gr(m)), delete nt[m], delete gt[m], delete _t[m]);
        }
      } catch {
      } finally {
        o.style.display = "", at(!1), Me();
      }
    }
  }
  function Wl(m) {
    return m.type.startsWith("image/") || /\.(heic|heif|png|jpe?g|gif|webp|bmp|avif|svg)$/i.test(m.name);
  }
  async function jo(m) {
    qo();
    for (const b of m) {
      if (c.length >= w) {
        Kt(`You can attach up to ${w} images.`);
        break;
      }
      if (!Wl(b)) {
        Kt(`"${b.name}" isn't an image — only image files can be attached.`);
        continue;
      }
      if (b.size > T) {
        Kt(`"${b.name}" is too large — images must be under ${Math.round(T / 1024 / 1024)} MB.`);
        continue;
      }
      try {
        Xt(await du(b));
      } catch {
        Kt(`Couldn't add "${b.name}". Please try a different image.`);
      }
    }
  }
  function Ri() {
    const m = s.getElementById("klavity-files");
    if (!m) return;
    m.innerHTML = "";
    const b = W.filter((k) => an(k) === "file");
    m.hidden = b.length === 0, W.forEach((k, M) => {
      if (an(k) !== "file") return;
      const x = document.createElement("div");
      x.className = "kl-file-chip";
      const R = document.createElement("span");
      R.className = "kl-file-ic", R.innerHTML = te("file-text", { size: 14 });
      const L = document.createElement("span");
      L.className = "kl-file-nm", L.textContent = k.name, L.title = k.name;
      const N = document.createElement("span");
      N.className = "kl-file-sz", N.textContent = k.size < 1024 ? `${k.size} B` : k.size < 1024 * 1024 ? `${Math.round(k.size / 1024)} KB` : `${(k.size / 1024 / 1024).toFixed(1)} MB`;
      const I = document.createElement("button");
      I.type = "button", I.className = "kl-file-rm", I.setAttribute("aria-label", `Remove ${k.name}`), I.title = "Remove", I.innerHTML = te("x", { size: 11 }), I.addEventListener("click", () => {
        Hl(M);
      }), x.append(R, L, N, I);
      const z = Yi(Le);
      if (z != null) {
        const B = document.createElement("div");
        B.className = "kl-att-prog";
        const U = document.createElement("i");
        U.style.width = z + "%", B.appendChild(U), x.appendChild(B);
      }
      m.appendChild(x);
    }), pt(), sf();
  }
  function sf() {
    var m;
    if (!Ke && !(P.length === W.length && P.every((b, k) => b === W[k]))) {
      P = W.slice();
      try {
        (m = t.onFilesChange) == null || m.call(t, W.slice());
      } catch {
      }
    }
  }
  function Hl(m) {
    const b = W[m] && an(W[m]) === "video";
    W[m] && ge(W[m]), W.splice(m, 1), Ve != null && (b && Ve === m ? Ve = null : Ve > m && (Ve -= 1)), Ri(), Me();
  }
  function af(m, b) {
    if (m.kind === "upgrade") {
      if (!m.url) return null;
      const M = document.createElement("a");
      return M.className = "kl-capmsg-cta", M.href = m.url, M.target = "_blank", M.rel = "noopener noreferrer", M.textContent = m.label, M;
    }
    if (!t.onRequestUpgrade) return null;
    const k = document.createElement("button");
    return k.type = "button", k.className = "kl-capmsg-cta kl-capmsg-req", k.textContent = m.label, k.addEventListener("click", async () => {
      if (k.disabled) return;
      const M = k.textContent || m.label;
      k.disabled = !0, k.textContent = "Requesting…";
      let x = !1;
      try {
        x = await t.onRequestUpgrade({ reason: m.reason || "upgrade", context: b });
      } catch {
        x = !1;
      }
      if (x) {
        const R = document.createElement("span");
        R.className = "kl-capmsg-sent", R.innerHTML = `<span class="kl-capmsg-sent-ic">${te("check")}</span>Request sent to your team`, k.replaceWith(R);
      } else
        k.disabled = !1, k.textContent = M;
    }), k;
  }
  function lf(m, b) {
    const k = s.getElementById("klavity-capmsg");
    if (!k || !m.overCap) return;
    k.innerHTML = "";
    const M = document.createElement("span");
    if (M.className = "kl-capmsg-t", M.textContent = m.message || "", k.appendChild(M), m.cta) {
      const x = af(m.cta, b);
      if (x && k.appendChild(x), m.cta.hint) {
        const R = document.createElement("span");
        R.className = "kl-capmsg-hint", R.textContent = m.cta.hint, k.appendChild(R);
      }
    }
    k.hidden = !1;
  }
  function cf() {
    const m = s.getElementById("klavity-capmsg");
    m && (m.hidden = !0, m.innerHTML = "");
  }
  async function uf(m) {
    qo(), cf();
    for (const b of m) {
      if (Wl(b)) {
        await jo([b]);
        continue;
      }
      if (W.length >= E) {
        Kt(`You can attach up to ${E} files.`);
        break;
      }
      const k = Yb(b, { capBytes: O, role: D, upgradeUrl: $ });
      if (k.overCap) {
        lf(k, {
          page: (typeof location < "u" ? location.href : "") || "",
          fileMeta: { name: b.name, sizeMb: Math.round(b.size / 1024 / 1024 * 10) / 10 }
        });
        continue;
      }
      if (W.reduce((x, R) => x + R.size, 0) + b.size > re) {
        Kt(`Attachments exceed the ${Math.round(re / 1024 / 1024)} MB total limit.`);
        break;
      }
      try {
        const x = b.type || (Ua(b) ? Bb(b.name) : ""), R = Ua(b) && Qe() || A && Op(b), L = R ? { name: b.name, type: x, size: b.size, dataUrl: "", blob: b } : { name: b.name, type: x, size: b.size, dataUrl: await du(b) };
        if (R)
          try {
            Pe.set(L, URL.createObjectURL(b));
          } catch {
          }
        const N = W.push(L) - 1;
        Ri(), an(W[N]) === "video" && (Ve = N), Me();
      } catch {
        Kt(`Couldn't add "${b.name}". Please try a different file.`);
      }
    }
  }
  function xn() {
    Ke || (Me(), pt(), gf(), df());
  }
  function df() {
    var b;
    const m = ie.map((k) => k.id || k.dataUrl).join("|");
    if (m !== ye) {
      ye = m;
      try {
        (b = t.onRecordingsChange) == null || b.call(t, ie.slice());
      } catch {
      }
    }
  }
  let Yo = "";
  function jl() {
    if (De !== "done" || !me || !me.length || !(rt || He != null && He.id) || dt) return null;
    const m = (b) => {
      const { thumb: k, enhancing: M, ...x } = b;
      return { ...x, ...M ? { pendingEnhance: !0 } : {} };
    };
    return JSON.parse(JSON.stringify({
      recordingId: (He == null ? void 0 : He.id) || "",
      items: me.map(m),
      original: St ? St.map(m) : null,
      ...he ? { reviewOpen: !0 } : {}
    }));
  }
  let Vo = !1;
  function Ko() {
    if (Ke || Vo || !t.onMultiIssuesChange) return;
    const m = jl(), b = m ? JSON.stringify(m) : "";
    if (b !== Yo) {
      Yo = b;
      try {
        t.onMultiIssuesChange(m);
      } catch {
      }
    }
  }
  function pf(m) {
    var L, N, I;
    const b = ie.find((z) => z.id === m.recordingId) || null, k = !b && ((N = (L = t.initialWalk) == null ? void 0 : L.issues) != null && N.length) ? t.initialWalk.issues : null;
    if (!(b || k) || !Array.isArray(m.items) || !m.items.length || De !== "idle") return;
    const M = ++fe, x = (z) => {
      var Y;
      const { pendingEnhance: B, ...U } = z;
      return { ...U, thumb: ((Y = k == null ? void 0 : k.find((H) => H.id === z.id)) == null ? void 0 : Y.shot) ?? null };
    };
    He = b, rt = k, me = m.items.map(x), St = (m.original && m.original.length ? m.original : m.items).map(x), Dt = !1, dt = null, st = "", De = "done", Vo = !0;
    try {
      Gt(), m.reviewOpen && Ai();
    } finally {
      Vo = !1;
    }
    Yo = JSON.stringify(jl());
    const R = new Set(m.items.filter((z) => z.pendingEnhance).map((z) => z.id));
    if (k)
      for (const z of R) Xo(z, ((I = k.find((B) => B.id === z)) == null ? void 0 : I.shot) ?? null, M);
    else Xl(M, (z) => R.has(z));
  }
  function Gt() {
    var M;
    Ko();
    const m = s.getElementById("klavity-multi-start"), b = s.getElementById("klavity-multi-status");
    if (!m || !b) return;
    const k = De === "recording" ? "Stop &amp; analyse recording" : De === "processing" ? "AI is analysing…" : De === "done" ? "Start a new walkthrough" : "Start walkthrough";
    if (m.innerHTML = `${De === "processing" ? '<span class="kl-enh-loader"></span>' : te(ve ? "mouse-pointer-2" : "monitor", { size: 15 })}<span>${k}</span>`, m.disabled = De === "processing" || De === "recording", b.classList.toggle("kl-rec", De === "recording"), b.classList.toggle("kl-ok", De === "done"), De === "recording")
      b.hidden = !1, b.textContent = "Recording…";
    else if (De === "done" && me) {
      const x = me.length;
      b.hidden = !1, b.innerHTML = `${x} issue${x === 1 ? "" : "s"} identified and ready for review.<button type="button" class="kl-multi-reopen" id="klavity-multi-reopen">Review</button>`, (M = b.querySelector("#klavity-multi-reopen")) == null || M.addEventListener("click", () => Ai());
    } else ce ? (b.hidden = !1, b.textContent = ce) : (b.hidden = !0, b.textContent = "");
  }
  async function Yl(m = []) {
    if (qt || Ke || tr) return;
    const b = ++fe, k = (x) => {
      var R;
      try {
        (R = t.onWalkChange) == null || R.call(t, x);
      } catch {
      }
    };
    at(!0), o.style.display = "none", document.removeEventListener("keydown", wr, { capture: !0 }), document.removeEventListener("paste", Ti), tr = ob({ initial: m, capture: hf, onChange: (x) => k({ active: !0, issues: x }) });
    const M = await tr.done;
    if (tr = null, document.addEventListener("keydown", wr, { capture: !0 }), document.addEventListener("paste", Ti), o.style.display = "", at(!1), !(b !== fe || Ke)) {
      if (!M) {
        k(rt ? { active: !1, issues: rt } : null);
        return;
      }
      k({ active: !1, issues: M }), Vl(M, b);
    }
  }
  function Vl(m, b = ++fe) {
    var k, M;
    for (let x = c.length - 1; x >= 0; x--)
      (M = (k = le[x]) == null ? void 0 : k.shapes) != null && M.length || Wo(x);
    Me(), rt = m, He = null, me = m.map((x) => ({ id: x.id, title: x.note.split(`
`)[0].slice(0, 120), description: x.note, narration: x.note, kind: "bug", selected: !0, thumb: x.shot })), St = me.map((x) => ({ ...x })), Dt = !1, dt = null, st = "", De = "done", Gt(), Ai();
    for (const x of m) Xo(x.id, x.shot, b);
  }
  async function hf() {
    await new Promise((M) => requestAnimationFrame(() => requestAnimationFrame(() => M())));
    const { dataUrl: m, blank: b } = Jt(await (t.onCaptureViewport ?? t.onCaptureFull)());
    if (!m || b) return null;
    let k = m;
    if (i) {
      const M = tu(document.body);
      if (M.rects.length) {
        let x = null;
        const R = await nu(k, (L, N) => x = ru(M, L, N, { kind: t.onCaptureViewport ? "viewport" : "full" }));
        if (R) k = R.url;
        else if ((x == null ? void 0 : x.length) !== 0) return null;
      }
    }
    return t.compressImage ? await t.compressImage(k) : k;
  }
  async function ff() {
    if (ve) return Yl();
    if (qt || De === "processing" || De === "recording" || !t.onRecord || !t.onSplitRecording) return;
    if (!!!(He && ie.includes(He)) && ie.length >= ae) {
      Kt(`You can attach up to ${ae} recordings.`);
      return;
    }
    const b = ++fe;
    ce = "", at(!0);
    const k = (x) => {
      o.style.display = x === "recording" ? "none" : "", x === "recording" && b === fe && (De = "recording", Gt());
    };
    let M = null;
    try {
      M = await t.onRecord(k, { purpose: "multi" });
    } catch {
      M = null;
    } finally {
      o.style.display = "", at(!1);
    }
    if (!(b !== fe || Ke)) {
      if (!M) {
        De = me ? "done" : "idle", Gt();
        return;
      }
      await Kl(M, b);
    }
  }
  function mf(m) {
    const b = ie.find((M) => M.id === m);
    if (!b || !t.onSplitRecording || De !== "idle") return;
    const k = ++fe;
    De = "processing", Promise.resolve().then(() => {
      if (k === fe && !Ke) return Kl(b, k);
    });
  }
  async function Kl(m, b) {
    var L, N;
    ce = "";
    for (let I = c.length - 1; I >= 0; I--)
      (N = (L = le[I]) == null ? void 0 : L.shapes) != null && N.length || Wo(I);
    const k = ie.indexOf(m), M = k >= 0 ? k : He ? ie.indexOf(He) : -1;
    M >= 0 ? ie[M] = m : ie.push(m), be = M >= 0 ? M : ie.length - 1, Ve = null, He = m, rt = null, me = null, St = null, Qn(), De = "processing", xn(), Gt();
    let x = null;
    try {
      const I = m.blob || await (await fetch(m.dataUrl)).blob();
      let z = [], B = null;
      try {
        if (m.blob)
          try {
            B = URL.createObjectURL(m.blob);
          } catch {
            B = null;
          }
        z = await Pb(B || m.dataUrl, (m.durationMs || 0) / 1e3);
      } catch {
        z = [];
      } finally {
        if (B)
          try {
            URL.revokeObjectURL(B);
          } catch {
          }
      }
      if (b !== fe || Ke) return;
      x = await t.onSplitRecording(I, { text: Q.value.trim(), ...z.length ? { frames: z } : {} });
    } catch {
      x = null;
    }
    if (b !== fe || Ke) return;
    const R = (x || []).filter((I) => I && (String(I.title || "").trim() || String(I.description || "").trim()));
    if (!R.length) {
      He = null, me = null, St = null, De = "idle", ce = m.screenOnly ? "This recording has no narration, so AI couldn't split it into tickets. It's attached, so you can describe it and submit it as one report." : "We couldn't pick out separate issues in this recording — it's attached, so you can describe it and submit it as one report.", Gt();
      return;
    }
    me = R.map((I, z) => ({
      ...I,
      id: `mi${b}_${z}`,
      title: String(I.title || "").trim() || `Issue ${z + 1}`,
      kind: I.kind === "feature" ? "feature" : "bug",
      description: lu(I),
      selected: !0,
      thumb: null
    })), St = me.map((I) => ({ ...I })), Dt = !1, dt = null, st = "", De = "done", Gt(), Ai(), Xl(b);
  }
  async function Xl(m, b = () => !0) {
    const k = He;
    if (!k || !me) return;
    let M = k.dataUrl, x = null;
    if (k.blob)
      try {
        x = URL.createObjectURL(k.blob), M = x;
      } catch {
      }
    try {
      for (const R of [...me]) {
        if (m !== fe || Ke) return;
        const L = typeof R.startSec == "number" ? R.startSec : 0, N = typeof R.endSec == "number" && R.endSec > L ? R.endSec : L + 2, I = M ? await Pp(M, L + Math.min(1, (N - L) / 2)) : null;
        if (m !== fe) return;
        if (I) {
          for (const z of [me, St]) {
            const B = z == null ? void 0 : z.find((U) => U.id === R.id);
            B && (B.thumb = I);
          }
          Bt();
        }
        b(R.id) && Xo(R.id, I, m);
      }
    } finally {
      if (x)
        try {
          URL.revokeObjectURL(x);
        } catch {
        }
    }
  }
  async function Xo(m, b, k) {
    const M = t.onEnhance, x = me == null ? void 0 : me.find((H) => H.id === m);
    if (!M || !x) return;
    const R = (H) => String(H || "").trim().toLowerCase().replace(/\s+/g, " "), L = R(x.narration), N = !!L && (me || []).some((H) => {
      const K = H.id === m ? "" : R(H.narration);
      return !!K && (K === L || K.includes(L) || L.includes(K));
    }), I = [x.title, x.actualResult, x.expectedResult ? `Expected: ${x.expectedResult}` : ""].map((H) => String(H || "").trim()).filter(Boolean).join(`
`), z = !N && String(x.narration || "").trim() || I || x.title, B = (H) => {
      for (const K of [me, St]) {
        const V = K == null ? void 0 : K.find((J) => J.id === m);
        V && (V.enhancing = H);
      }
    };
    B(!0), Bt();
    let U = null;
    try {
      U = await M(z, { images: b ? 1 : 0, ...b ? { shot: b } : {} });
    } catch {
      U = null;
    }
    if (k !== fe || Ke) return;
    B(!1);
    const Y = R(U == null ? void 0 : U.summary);
    if (Y && (me || []).some((H) => H.id !== m && R(H.title) === Y) && (U = null), U)
      for (const H of [me, St]) {
        const K = H == null ? void 0 : H.find((V) => V.id === m);
        !K || H === me && K.edited || (K.title = String(U.summary || "").trim() || K.title, K.actualResult = U.actualResult || "", K.expectedResult = U.expectedResult || "", K.stepsToReproduce = Array.isArray(U.stepsToReproduce) ? U.stepsToReproduce : [], U.suggestedSeverity && (K.suggestedSeverity = U.suggestedSeverity), U.suggestedPriority && (K.suggestedPriority = U.suggestedPriority), K.description = lu(K));
      }
    Bt();
  }
  function Ai() {
    if (!me || Ke) return;
    const m = s.getElementById("klavity-side");
    he || (he = document.createElement("div"), he.className = "kl-mr", he.id = "klavity-mr", he.setAttribute("role", "dialog"), he.setAttribute("aria-label", rt ? "Review your issues" : "AI Analysis Complete"), (m || ue).appendChild(he)), m && (m.scrollTop = 0, m.classList.add("kl-mr-open")), Bt();
  }
  function Qn() {
    var m;
    Lt = null, Ft = null, he == null || he.remove(), he = null, (m = s.getElementById("klavity-side")) == null || m.classList.remove("kl-mr-open"), Ko();
  }
  function gf() {
    !He || ie.includes(He) || (fe++, He = null, me = null, St = null, Dt = !1, De = "idle", ce = "", Qn(), Gt());
  }
  function yf(m) {
    if (!He) return;
    const b = ie.indexOf(He);
    if (b < 0) return;
    (be !== b || !s.querySelector(".kl-hero-video")) && (be = b, Ve = null, Me());
    const k = s.querySelector(".kl-hero-video");
    if (!k) return;
    const M = () => {
      try {
        k.currentTime = Math.max(0, m);
        const x = k.play();
        x && typeof x.catch == "function" && x.catch(() => {
        });
      } catch {
      }
    };
    k.readyState >= 1 ? M() : k.addEventListener("loadedmetadata", M, { once: !0 });
  }
  function Gl() {
    if (Dt && !dt && typeof window.confirm == "function") {
      let m = !0;
      try {
        m = window.confirm("Leave this review? Your ticket selections and edits will be discarded.");
      } catch {
        m = !0;
      }
      if (!m) return !1;
    }
    return St && (me = St.map((m) => ({ ...m }))), Dt = !1, !0;
  }
  function bf(m) {
    return Ib(m.description, m.title);
  }
  function Bt() {
    if (Ko(), !he || !me) return;
    if (dt) {
      xf();
      return;
    }
    const m = me, b = m.filter((L) => L.selected), k = m.length > 0 && b.length === m.length, M = m.length, x = b.length, R = m.map((L) => {
      const N = Fa(L.startSec, L.endSec), I = Lb(L.suggestedPriority), z = typeof L.confidence == "number" && isFinite(L.confidence) ? Math.round(L.confidence * 100) : null, B = L.kind === "feature";
      return `<div class="kl-mr-card${L.selected ? "" : " kl-off"}" data-id="${Ne(L.id)}"><input type="checkbox" class="kl-mr-cb" ${L.selected ? "checked" : ""} aria-label="${L.selected ? "Deselect" : "Select"} ${Ne(L.title)}"><div class="kl-mr-thumb">${L.thumb ? `<img src="${Ne(L.thumb)}" alt="">` : te(rt ? "image" : "play", { size: 18 })}</div><div class="kl-mr-main"><div class="kl-mr-row"><p class="kl-mr-t">${Ne(L.title)}</p><button type="button" class="kl-mr-edit" aria-label="Edit ${Ne(L.title)}">${te("pencil", { size: 15 })}</button></div><div class="kl-mr-badges"><span class="${B ? "kl-mr-feat" : "kl-mr-bug"}">${te(B ? "lightbulb" : "bug", { size: 10 })}${B ? "Feature" : "Bug"}</span>${I ? `<span class="kl-mr-p${I === "High" ? 1 : I === "Medium" ? 2 : 3}">${I}</span>` : ""}${z != null && z < 85 ? `<span class="kl-mr-conf">${z}% · review</span>` : ""}${L.possibleDuplicate ? '<span class="kl-mr-dup">Possible duplicate</span>' : ""}${L.enhancing ? '<span class="kl-mr-enh"><span class="kl-enh-loader"></span>Enhancing…</span>' : ""}</div><p class="kl-mr-d">${Ne(bf(L))}</p>${N ? `<button type="button" class="kl-mr-ts" title="Open recording at this timestamp">${te("clock", { size: 11 })} ${Ne(N)}</button>` : ""}</div></div>`;
    }).join("");
    he.innerHTML = `<div class="kl-mr-head"><button type="button" class="kl-mr-icon" id="kl-mr-back" aria-label="Back to new report">${te("chevron-left", { size: 20 })}</button><p class="kl-mr-title">${rt ? "Review your issues" : "AI Analysis Complete"}</p><button type="button" class="kl-mr-icon kl-mr-x" id="kl-mr-close" aria-label="Close">${te("x", { size: 18 })}</button></div><div class="kl-mr-body"><div class="kl-mr-inner"><div class="kl-mr-banner"><span class="kl-mr-ok">${te("check", { size: 14 })}</span><div><p class="kl-mr-b1">${rt ? `${M} ticket${M === 1 ? "" : "s"} from your walkthrough` : `We've identified ${M} report${M === 1 ? "" : "s"} from your recording`}</p><p class="kl-mr-b2">Review, select and submit the tickets you want to create.</p></div></div><div class="kl-mr-counts"><p>${M} report${M === 1 ? "" : "s"} ${rt ? "marked" : "detected"}</p><p class="kl-mr-sel">${x} selected</p></div><label class="kl-mr-all"><input type="checkbox" id="kl-mr-all" ${k ? "checked" : ""} aria-label="${k ? "Deselect all tickets" : "Select all tickets"}"><span>Select all</span><span class="kl-mr-kept">${rt ? "Pictures and notes saved" : "Recording and transcript preserved"}</span></label><div class="kl-mr-list">${R}</div></div></div><div class="kl-mr-foot"><p>${x} of ${M} tickets selected</p>${st ? `<p class="kl-mr-err" role="alert">${Ne(st)}</p>` : ""}<button type="button" class="kl-mr-submit" id="kl-mr-submit" ${x === 0 || ot ? "disabled" : ""}>${ot ? '<span class="kl-enh-loader"></span> Creating tickets…' : `Submit ${x} ${x === 1 ? "Ticket" : "Tickets"}`}</button></div>` + (Lt && Ft ? kf() : ""), vf();
  }
  function kf() {
    const m = Ft, b = (k, M) => `<div class="kl-mr-seg" style="grid-template-columns:repeat(${M.length},1fr)">${M.map(([x, R, L]) => `<button type="button" class="${k}${(k === "kl-mr-kind" ? m.kind : m.priority) === x ? " kl-on" : ""}" data-v="${x}">${L}${R}</button>`).join("")}</div>`;
    return `<div class="kl-mr-layer" id="kl-mr-editor"><div class="kl-mr-dlg" role="dialog" aria-label="Edit generated ticket"><div class="kl-mr-dlg-h"><div><h3>Edit generated ticket</h3><p>Update the AI-generated details before submission.</p></div><button type="button" class="kl-mr-icon kl-mr-x" id="kl-mr-ed-x" aria-label="Close editor">${te("x", { size: 15 })}</button></div><label class="kl-mr-f"><span>Ticket title</span><input type="text" class="kl-mr-in" id="kl-mr-ed-title" maxlength="160" value="${Ne(m.title)}"></label><div class="kl-mr-f"><span>Type</span>${b("kl-mr-kind", [["bug", "Bug", te("bug", { size: 13 })], ["feature", "Feature", te("lightbulb", { size: 13 })]])}</div><div class="kl-mr-f"><span>Priority</span>${b("kl-mr-pri", Da.map((k) => [k.priority, k.label, ""]))}</div><label class="kl-mr-f"><span>Description</span><textarea class="kl-mr-ta" id="kl-mr-ed-desc">${Ne(m.description)}</textarea></label>` + (rt ? "" : `<label class="kl-mr-f"><span>Recording timestamp</span><input type="text" class="kl-mr-in" id="kl-mr-ed-ts" placeholder="0:42–1:10" value="${Ne(m.ts)}"></label>`) + `<div class="kl-mr-dlg-f"><button type="button" class="kl-mr-btn kl-danger" id="kl-mr-ed-rm">${te("trash-2", { size: 13 })} Remove</button><button type="button" class="kl-mr-btn kl-ghost" id="kl-mr-ed-cancel">Cancel</button><button type="button" class="kl-mr-btn kl-primary" id="kl-mr-ed-save" ${m.title.trim() && m.description.trim() ? "" : "disabled"}>Save changes</button></div></div></div>`;
  }
  function vf() {
    var b, k, M, x;
    if (!he || !me) return;
    const m = (R) => he.querySelector(R);
    (b = m("#kl-mr-back")) == null || b.addEventListener("click", () => {
      ot || !Gl() || (Qn(), Gt());
    }), (k = m("#kl-mr-close")) == null || k.addEventListener("click", () => {
      ot || !Gl() || (Qn(), vr());
    }), (M = m("#kl-mr-all")) == null || M.addEventListener("change", (R) => {
      const L = R.target.checked;
      me.forEach((N) => {
        N.selected = L;
      }), Dt = !0, Bt();
    }), (x = m("#kl-mr-submit")) == null || x.addEventListener("click", () => {
      Sf();
    }), he.querySelectorAll(".kl-mr-card").forEach((R) => {
      var N, I, z;
      const L = me.find((B) => B.id === R.dataset.id);
      L && ((N = R.querySelector(".kl-mr-cb")) == null || N.addEventListener("change", (B) => {
        L.selected = B.target.checked, Dt = !0, Bt();
      }), (I = R.querySelector(".kl-mr-edit")) == null || I.addEventListener("click", () => {
        var B;
        Lt = L.id, Ft = { title: L.title, kind: L.kind === "feature" ? "feature" : "bug", priority: String(L.suggestedPriority || "").toUpperCase(), description: L.description, ts: Fa(L.startSec, L.endSec) }, Bt(), (B = he == null ? void 0 : he.querySelector("#kl-mr-ed-title")) == null || B.focus();
      }), (z = R.querySelector(".kl-mr-ts")) == null || z.addEventListener("click", () => yf(typeof L.startSec == "number" ? L.startSec : 0)));
    }), Lt && Ft && wf();
  }
  function wf() {
    var R, L, N, I, z, B;
    const m = Ft, b = (U) => he.querySelector(U), k = b("#kl-mr-ed-save"), M = () => {
      k && (k.disabled = !(m.title.trim() && m.description.trim()));
    }, x = () => {
      Lt = null, Ft = null, Bt();
    };
    (R = b("#kl-mr-ed-title")) == null || R.addEventListener("input", (U) => {
      m.title = U.target.value, M();
    }), (L = b("#kl-mr-ed-desc")) == null || L.addEventListener("input", (U) => {
      m.description = U.target.value, M();
    }), (N = b("#kl-mr-ed-ts")) == null || N.addEventListener("input", (U) => {
      m.ts = U.target.value;
    }), he.querySelectorAll(".kl-mr-kind,.kl-mr-pri").forEach((U) => U.addEventListener("click", () => {
      U.classList.contains("kl-mr-kind") ? m.kind = U.dataset.v === "feature" ? "feature" : "bug" : m.priority = U.dataset.v || "";
      const Y = U.classList.contains("kl-mr-kind") ? ".kl-mr-kind" : ".kl-mr-pri";
      he.querySelectorAll(Y).forEach((H) => H.classList.toggle("kl-on", H === U));
    })), (I = b("#kl-mr-ed-x")) == null || I.addEventListener("click", x), (z = b("#kl-mr-ed-cancel")) == null || z.addEventListener("click", x), (B = b("#kl-mr-ed-rm")) == null || B.addEventListener("click", () => {
      var U;
      if (me = me.filter((Y) => Y.id !== Lt), Dt = !0, Lt = null, Ft = null, !me.length) {
        me = null, rt = null, De = "idle", (U = t.onWalkChange) == null || U.call(t, null), Qn(), Gt();
        return;
      }
      Bt(), Gt();
    }), k == null || k.addEventListener("click", () => {
      const U = me.find((K) => K.id === Lt);
      if (!U || !m.title.trim() || !m.description.trim()) return;
      U.title = m.title.trim(), U.edited = !0, U.kind = m.kind, U.description = m.description.trim();
      const Y = Da.find((K) => K.priority === m.priority);
      Y && (U.suggestedPriority = Y.priority, U.suggestedSeverity = Y.severity);
      const H = _b(m.ts);
      U.startSec = H.startSec, U.endSec = H.endSec, Dt = !0, Lt = null, Ft = null, Bt();
    });
  }
  function xf() {
    var M, x;
    if (!he || !dt) return;
    const m = dt.refs.length, b = dt.refs.filter((R) => R.key).map((R) => {
      const L = Ss(R.url), N = Ne(xs(R.key, R.url));
      return L ? `<a href="${Ne(L)}" target="_blank" rel="noopener">${N}</a>` : `<span>${N}</span>`;
    }).join("");
    he.innerHTML = `<div class="kl-mr-head"><p class="kl-mr-title" style="padding-left:6px">Tickets created</p><button type="button" class="kl-mr-icon kl-mr-x" id="kl-mr-close" aria-label="Close">${te("x", { size: 18 })}</button></div><div class="kl-mr-done"><span class="kl-mr-done-ic">${te("check", { size: 25 })}</span><h3>${m} ticket${m === 1 ? "" : "s"} created</h3><p>${Ne(n.thankYou || "Your AI-generated reports have been filed.")}</p>${dt.failed ? `<p role="alert">${dt.failed} ticket${dt.failed === 1 ? "" : "s"} couldn't be created — please report ${dt.failed === 1 ? "it" : "them"} again.</p>` : ""}${b ? `<div class="kl-mr-keys">${b}</div>` : ""}<button type="button" class="kl-mr-btn kl-primary" id="kl-mr-done">Done</button></div>`;
    const k = () => vr({ reason: "submitted" });
    (M = he.querySelector("#kl-mr-close")) == null || M.addEventListener("click", k), (x = he.querySelector("#kl-mr-done")) == null || x.addEventListener("click", k);
  }
  async function Sf() {
    var N;
    if (!me || !(He || rt) || ot) return;
    const m = me.filter((I) => I.selected).map((I) => ({ ...I, title: I.title.trim(), description: I.description.trim() }));
    if (!m.length) return;
    const b = ac(), k = n.submitTargetToggle !== !1 ? { feedbackTarget: Zo } : {}, M = (I) => I.kind === "feature" ? "feature" : "bug", x = (I) => ({
      ...I.suggestedSeverity ? { suggestedSeverity: I.suggestedSeverity } : {},
      ...I.suggestedPriority ? { suggestedPriority: I.suggestedPriority } : {}
    }), R = m[0], L = m.slice(1);
    ot = !0, st = "", Bt();
    try {
      Zn && await Ho;
      const I = await Promise.all(u.slice()), z = He, B = (J, de, Ee) => {
        var ht;
        if (!rt) return cu(J, de ? { primary: de, reporterNote: Q.value.trim() } : { primary: de, videoTitle: m[0].title, videoKey: Ee });
        const Fe = (ht = rt.find((Ot) => Ot.id === J.id)) == null ? void 0 : ht.pageUrl;
        return cu(J, { primary: !0, reporterNote: de ? Q.value.trim() : "" }) + (Fe && Fe !== location.href ? `

Page: ${Fe}` : "");
      }, U = {
        type: M(R),
        ...Ce ? { kind: M(R) } : {},
        title: R.title,
        description: B(R, !0),
        // A marked issue's own picture goes last: annotations are matched to the composer's shots by position.
        screenshots: rt ? [...I, ...R.thumb ? [R.thumb] : []] : I.length ? I : R.thumb ? [R.thumb] : [],
        ...W.length ? { files: W.slice() } : {},
        recordings: z ? [z, ...ie.filter((J) => J !== z)] : ie.slice(),
        ...I.length ? { annotations: _e() } : {},
        reporterEmail: b.email,
        createContact: b.createContact,
        ...k,
        ...x(R),
        ...t.consoleAttachToggle ? { attachConsole: !!((N = s.getElementById("klavity-conlog-cb")) != null && N.checked) } : {}
      }, Y = (J, de) => ({
        type: M(J),
        ...Ce ? { kind: M(J) } : {},
        title: J.title,
        description: B(J, !1, de),
        screenshots: J.thumb ? [J.thumb] : [],
        ...z ? { recordings: [z] } : {},
        reporterEmail: b.email,
        createContact: !1,
        ...k,
        ...x(J)
      });
      if (t.backgroundUpload) {
        const J = t.onSubmit;
        J(U), (async () => {
          for (const de of L)
            try {
              await J(Y(de));
            } catch (Ee) {
              try {
                console.error("[Klavity] multi-issue ticket failed:", Ee);
              } catch {
              }
            }
        })(), vr({ immediate: !0, reason: "submitted" });
        return;
      }
      const H = await t.onSubmit(U), K = [{ key: H.issueKey, url: H.issueUrl }];
      let V = 0;
      for (const J of L)
        try {
          const de = await t.onSubmit(Y(J, H.issueKey || void 0));
          K.push({ key: de.issueKey, url: de.issueUrl });
        } catch (de) {
          V++;
          try {
            console.error("[Klavity] multi-issue ticket failed:", de);
          } catch {
          }
        }
      if (Ke) return;
      ot = !1, dt = { refs: K, failed: V }, Dt = !1, Bt();
    } catch (I) {
      try {
        console.error("[Klavity] multi-issue submit failed:", I);
      } catch {
      }
      if (Ke) return;
      ot = !1, st = n.debug ? `Couldn't create the tickets — ${(I == null ? void 0 : I.message) || "Unknown error"}` : "Couldn't create the tickets. Please check your connection and try again.", Bt();
    }
  }
  let en = null, Go = null, tn = null;
  function vr(m) {
    var M;
    if (Ke) return;
    Ke = !0;
    for (const x of Rl.splice(0))
      try {
        x();
      } catch {
      }
    fe++, tr == null || tr.dispose();
    for (const x of W) ge(x);
    for (const x of ie)
      if (x._previewUrl)
        try {
          URL.revokeObjectURL(x._previewUrl);
        } catch {
        }
    if (Nr) {
      try {
        URL.revokeObjectURL(Nr);
      } catch {
      }
      Nr = null;
    }
    en == null || en(), Ut && (clearTimeout(Ut), Ut = null), document.removeEventListener("keydown", wr, { capture: !0 }), document.removeEventListener("paste", Ti);
    try {
      (M = t.onClose) == null || M.call(t, m == null ? void 0 : m.reason);
    } catch {
    }
    const b = s.querySelector(".klavity-modal");
    if (m != null && m.immediate || !b) {
      Xe(o);
      return;
    }
    b.classList.add("kl-closing");
    const k = () => Xe(o);
    b.addEventListener("animationend", k, { once: !0 }), setTimeout(k, 700);
  }
  function Jl(m, b) {
    if (Ut || Ke) return;
    const k = document.createElement("div");
    k.className = "klavity-toast-progress", k.style.animationDuration = b + "ms", m.appendChild(k);
    let M = b, x = Date.now();
    const R = () => {
      x = Date.now(), Ut = setTimeout(() => {
        vr();
      }, M);
    }, L = () => {
      Ut && (clearTimeout(Ut), Ut = null, M = Math.max(0, M - (Date.now() - x)), k.style.animationPlayState = "paused");
    }, N = () => {
      Ut || m.classList.contains("kl-closing") || (k.style.animationPlayState = "running", R());
    };
    m.addEventListener("mouseenter", L), m.addEventListener("mouseleave", N), m.addEventListener("focusin", L), m.addEventListener("focusout", (I) => {
      m.contains(I.relatedTarget) || N();
    }), R();
  }
  function wr(m) {
    var b;
    if (_i) {
      m.key === "Escape" ? (m.stopPropagation(), _i()) : (m.key === "s" || m.key === "S") && m.stopPropagation();
      return;
    }
    if (m.key === "Escape") {
      m.stopPropagation(), es();
      return;
    }
    if ((m.key === "s" || m.key === "S") && !m.metaKey && !m.ctrlKey && !m.altKey) {
      const k = typeof m.composedPath == "function" && m.composedPath()[0] || m.target;
      if (k && (k.tagName === "INPUT" || k.tagName === "TEXTAREA" || k.tagName === "SELECT" || k.isContentEditable || ((b = k.getAttribute) == null ? void 0 : b.call(k, "contenteditable")) === "true") || s.querySelector(".kl-edtb")) return;
      const M = s.getElementById("klavity-submit");
      M && !M.disabled && (m.preventDefault(), m.stopPropagation(), M.click());
    }
  }
  document.addEventListener("keydown", wr, { capture: !0 });
  const Ti = (m) => {
    if (!m.clipboardData) return;
    const b = Array.from(m.clipboardData.items).filter((k) => k.type.startsWith("image/")).map((k) => k.getAsFile()).filter((k) => !!k);
    b.length && jo(b);
  };
  document.addEventListener("paste", Ti);
  const Jo = () => {
    const m = ue.querySelector("#klavity-desc");
    m && (m.placeholder = Tt === "feature" ? "Describe the feature you'd like..." : Tt === "bug" ? "Describe the bug..." : "Describe the issue...");
  };
  if (Ce) {
    const m = Array.from(ue.querySelectorAll(".kl-type-chip"));
    m.forEach((b) => {
      b.addEventListener("click", () => {
        Tt = b.getAttribute("data-kind") || "bug", m.forEach((k) => {
          const M = k === b;
          k.classList.toggle("active", M), k.setAttribute("aria-checked", M ? "true" : "false");
        }), Jo();
      });
    });
  } else {
    const m = ue.querySelector(".kl-toggle-bug"), b = ue.querySelector(".kl-toggle-feat");
    m.addEventListener("click", () => {
      Tt = "bug", m.classList.add("active"), b.classList.remove("active"), Jo();
    }), b.addEventListener("click", () => {
      Tt = "feature", b.classList.add("active"), m.classList.remove("active"), Jo();
    });
  }
  let Zo = "project";
  {
    const m = ue.querySelector("#klavity-target");
    if (m) {
      const b = Array.from(m.querySelectorAll(".kl-tgt-opt"));
      for (const k of b)
        k.addEventListener("click", () => {
          Zo = k.dataset.target === "klavity" ? "klavity" : "project";
          for (const x of b) {
            const R = x === k;
            x.classList.toggle("on", R), x.setAttribute("aria-checked", R ? "true" : "false");
          }
        });
    }
  }
  const Q = ue.querySelector("#klavity-desc");
  {
    const m = () => {
      try {
        return s.getSelection ? s.getSelection() : typeof window < "u" ? window.getSelection() : null;
      } catch {
        try {
          return typeof window < "u" ? window.getSelection() : null;
        } catch {
          return null;
        }
      }
    }, b = () => {
      const x = m();
      if (!x || !x.rangeCount) return -1;
      try {
        const R = x.getRangeAt(0);
        if (!Q.contains(R.endContainer)) return -1;
        const L = R.cloneRange();
        return L.selectNodeContents(Q), L.setEnd(R.endContainer, R.endOffset), ws(L.cloneContents()).length;
      } catch {
        return -1;
      }
    }, k = (x) => {
      const R = m();
      if (R)
        try {
          const L = document.createRange(), N = document.createTreeWalker(Q, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
          let I, z = x, B = !1;
          for (; I = N.nextNode(); ) {
            if (I.nodeName === "BR") {
              if (z === 0) {
                L.setStartBefore(I), B = !0;
                break;
              }
              z -= 1;
              continue;
            }
            if (I.nodeType === 3) {
              const U = (I.textContent || "").length;
              if (z <= U) {
                L.setStart(I, z), B = !0;
                break;
              }
              z -= U;
            }
          }
          B ? L.collapse(!0) : (L.selectNodeContents(Q), L.collapse(!1)), R.removeAllRanges(), R.addRange(L);
        } catch {
        }
    }, M = () => {
      const x = b(), R = ws(Q).replace(/\n$/, "");
      Q.innerHTML = R ? au(R) : "", x >= 0 && k(x);
    };
    Q.addEventListener("input", M), Object.defineProperty(Q, "value", {
      configurable: !0,
      get() {
        return ws(Q);
      },
      set(x) {
        const R = String(x ?? "").replace(/\n$/, "");
        Q.innerHTML = R ? au(R) : "";
      }
    }), Object.defineProperty(Q, "disabled", {
      configurable: !0,
      get() {
        return Q.getAttribute("contenteditable") === "false";
      },
      set(x) {
        Q.setAttribute("contenteditable", x ? "false" : "true"), Q.classList.toggle("kl-desc-disabled", !!x);
      }
    }), Object.defineProperty(Q, "placeholder", {
      configurable: !0,
      get() {
        return Q.getAttribute("data-ph") || "";
      },
      set(x) {
        Q.setAttribute("data-ph", String(x ?? ""));
      }
    });
  }
  const xr = ue.querySelector("#klavity-submit"), we = ue.querySelector("#klavity-remail");
  let _r = "", ei = !1;
  we && t.prefillEmail && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t.prefillEmail) && (we.value = t.prefillEmail), we && we.value.trim() && (_r = we.value.trim().toLowerCase());
  const Zl = ue.querySelector("#klavity-desc-hint"), Ef = () => !t.requireEmail || !!we && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(we.value.trim()), Qo = () => {
    var m;
    return c.length > 0 || Tr || W.length > 0 || ie.length > 0 || Q.value.trim().length > 0 || (((m = ue.querySelector("#klavity-title")) == null ? void 0 : m.value.trim().length) ?? 0) > 0;
  };
  let Li = null, _i = null;
  const es = () => {
    var M, x, R;
    if (!Qo()) {
      vr();
      return;
    }
    if (Li) return;
    const m = document.createElement("div");
    Li = m, m.setAttribute("role", "alertdialog"), m.setAttribute("aria-modal", "true"), m.setAttribute("aria-labelledby", "kl-cc-title"), m.style.cssText = "position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(12,10,8,.55);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)", m.innerHTML = '<div style="max-width:340px;background:var(--kl-bg,#1c1712);color:var(--kl-fg,#f5f3ee);border:1px solid var(--kl-border,#574f45);border-radius:14px;padding:20px 20px 16px;box-shadow:0 18px 48px rgba(0,0,0,.45);font-family:var(--kl-font,system-ui,sans-serif)"><div id="kl-cc-title" style="font-size:15px;font-weight:600;margin-bottom:6px">Discard this capture?</div><div style="font-size:13px;opacity:.8;line-height:1.45;margin-bottom:16px">Your screenshot and any annotations, recording or attached files will be lost.</div><div style="display:flex;gap:8px;justify-content:flex-end"><button id="kl-cc-keep" style="padding:8px 14px;border-radius:9px;border:1px solid var(--kl-border,#574f45);background:transparent;color:inherit;font-size:13px;font-weight:600;cursor:pointer">Keep editing</button><button id="kl-cc-discard" style="padding:8px 14px;border-radius:9px;border:none;background:#c0392b;color:#fff;font-size:13px;font-weight:600;cursor:pointer">Discard</button></div></div>';
    const b = () => {
      Xe(m), Li === m && (Li = null, _i = null);
    };
    _i = b, m.addEventListener("click", (L) => {
      L.target === m && b();
    }), (M = m.querySelector("#kl-cc-keep")) == null || M.addEventListener("click", b), (x = m.querySelector("#kl-cc-discard")) == null || x.addEventListener("click", () => {
      b(), vr({ reason: "discard" });
    }), (s.querySelector(".klavity-modal") || Jr).appendChild(m);
    try {
      (R = m.querySelector("#kl-cc-keep")) == null || R.focus();
    } catch {
    }
  }, Cf = () => {
  };
  let ti = !1;
  const pt = () => {
    if (ti) {
      xr.disabled = !0;
      return;
    }
    const m = Q.value.trim() === "";
    xr.disabled = m && !Qo() || !Ef(), Zl && (Zl.hidden = !(m && Qo()));
  };
  if (Q.addEventListener("input", Cf), Q.addEventListener("input", pt), we == null || we.addEventListener("input", pt), t.onDescriptionChange) {
    const m = t.onDescriptionChange;
    let b = null;
    const k = () => {
      b && (clearTimeout(b), b = null);
      try {
        m(Q.value);
      } catch {
      }
    };
    Q.addEventListener("input", () => {
      b && clearTimeout(b), b = setTimeout(k, 600);
    }), Q.addEventListener("blur", k), Q.addEventListener("change", k), Al(k);
  }
  const ri = ue.querySelector("#klavity-title");
  if (ri && t.onTitleChange) {
    const m = t.onTitleChange;
    let b = null;
    const k = () => {
      b && (clearTimeout(b), b = null);
      try {
        m(ri.value);
      } catch {
      }
    };
    ri.addEventListener("input", () => {
      b && clearTimeout(b), b = setTimeout(k, 600);
    }), ri.addEventListener("blur", k), ri.addEventListener("change", k), Al(k);
  }
  const rn = ue.querySelector("#klavity-remail-sugg"), ts = ue.querySelector("#klavity-remail-matches"), Ql = ue.querySelector("#klavity-remail-sugg-hint"), Ir = ue.querySelector("#klavity-remail-addcontact"), ec = ue.querySelector(".klavity-remail-sugg-em"), tc = ue.querySelector(".klavity-remail-sugg-check");
  let rr = !1, Sn = "", Ii = [], rs = "", ns = !1, rc = 0;
  const nc = (m) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m), Mf = (m) => {
    var M, x;
    const b = (m.name || m.email).trim(), k = b.split(/[\s._-]+/).filter(Boolean);
    return ((((M = k[0]) == null ? void 0 : M[0]) || "") + (((x = k[1]) == null ? void 0 : x[0]) || "")).toUpperCase() || b.slice(0, 1).toUpperCase();
  }, Rf = (m) => {
    let b = 0;
    for (let k = 0; k < m.length; k++) b = b * 31 + m.charCodeAt(k) >>> 0;
    return `hsl(${b % 360} 58% 42%)`;
  };
  async function ic(m) {
    if (!t.onLookupPeople) {
      Ii = [], rs = m, ns = !0;
      return;
    }
    const b = ++rc;
    try {
      const k = await t.onLookupPeople(m);
      if (b !== rc) return;
      Ii = Array.isArray(k) ? k : [];
    } catch {
      Ii = [];
    }
    rs = m, ns = !0, Or();
  }
  function Or() {
    if (!rn || !we) return;
    const m = we.value.trim(), b = m.toLowerCase();
    rr && b !== Sn && (rr = !1, Sn = "");
    const k = ei ? Ii.filter((L) => !b || L.email.toLowerCase().includes(b)) : [], M = k.some((L) => L.email.toLowerCase() === b), x = ei && nc(m) && !M;
    ts && (ts.innerHTML = k.map((L) => `
        <button type="button" class="klavity-remail-person" role="option" data-email="${Ne(L.email)}">
          <span class="klavity-remail-av" style="background:${Ne(Rf(L.email))}">${Ne(Mf(L))}</span>
          <span class="klavity-remail-who">${L.name ? `${Ne(L.name)} <i>(${Ne(L.email)})</i>` : Ne(L.email)}</span>
        </button>`).join(""), ts.querySelectorAll(".klavity-remail-person").forEach((L) => {
      L.addEventListener("click", () => {
        var N;
        we.value = L.getAttribute("data-email") || "", rr = !1, Sn = "", _r = we.value.trim().toLowerCase(), (N = t.onRememberEmail) == null || N.call(t, _r), Or(), pt();
      });
    }));
    const R = we.parentElement;
    R && R.classList.contains("klavity-remail-wrap") && R.classList.toggle("is-open", !!(k.length || x)), we.setAttribute("aria-expanded", k.length || x ? "true" : "false"), Ir && (Ir.hidden = !x), Ql && (Ql.hidden = !x), rn.hidden = !(k.length || x), ec && (ec.textContent = m), tc && (tc.hidden = !rr), Ir == null || Ir.setAttribute("aria-selected", rr ? "true" : "false");
  }
  Ir == null || Ir.addEventListener("click", () => {
    var b;
    const m = (we == null ? void 0 : we.value.trim()) || "";
    nc(m) && (rr = !rr, Sn = rr ? m.toLowerCase() : "", _r = rr ? m.toLowerCase() : "", _r && ((b = t.onRememberEmail) == null || b.call(t, _r)), Or(), pt());
  });
  function Af() {
    if (!we || t.requireEmail) return;
    const m = we.value.trim();
    m && m.toLowerCase() !== _r && (we.value = "", rr = !1, Sn = "", _r = "", Or(), pt());
  }
  function oc() {
    setTimeout(() => {
      var M;
      const b = ue.getRootNode().activeElement;
      b === we || rn && b && rn.contains(b) || (ei = !1, we && !we.value.trim() && ((M = t.onRememberEmail) == null || M.call(t, "")), Af(), Or());
    }, 0);
  }
  we == null || we.addEventListener("blur", oc), rn == null || rn.addEventListener("focusout", oc);
  let is = null;
  if (we == null || we.addEventListener("focus", () => {
    ei = !0, Or(), ns || ic("");
  }), we == null || we.addEventListener("input", () => {
    ei = !0, Or();
    const m = we.value.trim().toLowerCase();
    m !== rs && (is && clearTimeout(is), is = setTimeout(() => {
      ic(m);
    }, 180));
  }), Or(), t.onEnhance) {
    const m = t.onEnhance, b = ue.querySelector("#klavity-enhance"), k = ue.querySelector("#klavity-enhance-undo"), M = ue.querySelector("#klavity-enhance-regen"), x = ue.querySelector("#klavity-enhance-spin");
    let R = 0, L = null;
    const N = () => c[We] || c[0] || "", I = () => {
      const B = N();
      if (!B) return "";
      const U = We >= 0 && We < c.length ? We : 0, Y = le[U] ?? (U === 0 ? le[0] : null);
      if (!Y || !Array.isArray(Y.shapes) || !Y.shapes.length) return B;
      const H = s.getElementById("klavity-hero-stage"), K = H == null ? void 0 : H.querySelector("canvas");
      if (K && We === U && K.width > 1 && K.height > 1) {
        const V = K._klvAnnotator, J = (V == null ? void 0 : V.selected) ?? null;
        V && J && (V.selected = null, V.redraw());
        try {
          const de = K.toDataURL("image/png");
          if (de && de.length > 64) return de;
        } catch {
        } finally {
          V && J && (V.selected = J, V.redraw());
        }
      }
      return null;
    }, z = async () => {
      if (qt) return;
      const B = ++R;
      b && (b.disabled = !0), x && (x.hidden = !1), tn == null || tn(!0);
      try {
        if (Go && await Go(), B !== R) return;
        const U = Q.value.trim();
        L = Q.value;
        const Y = Ae ? { selector: Ae.selector, text: Ae.text } : null, H = We >= 0 && We < c.length ? We : 0, K = le[H] ?? (H === 0 ? le[0] : null), V = xy(K == null ? void 0 : K.shapes), J = N();
        let de = I();
        de === null && (de = await Sy(J, K.shapes, K.w, K.h));
        const Ee = await m(U, {
          images: c.length,
          shot: de,
          annotations: K,
          annotationTexts: V,
          picked: Y
        });
        if (B !== R || !Ee) return;
        Q.value = $p(Ee), Q.dispatchEvent(new Event("input", { bubbles: !0 })), Kr = Ee.suggestedSeverity || null, Xr = Ee.suggestedPriority || null, Q.classList.add("kl-just-enhanced"), setTimeout(() => Q.classList.remove("kl-just-enhanced"), 700), k && (k.hidden = !1), M && (M.hidden = !1), pt();
      } catch {
      } finally {
        B === R && (b && (b.disabled = !1), x && (x.hidden = !0), tn == null || tn(!1));
      }
    };
    b == null || b.addEventListener("click", () => {
      z();
    }), M == null || M.addEventListener("click", () => {
      z();
    }), k == null || k.addEventListener("click", () => {
      L !== null && (Q.value = L, Q.dispatchEvent(new Event("input", { bubbles: !0 })), pt()), L = null, Kr = null, Xr = null, k && (k.hidden = !0), M && (M.hidden = !0);
    });
  }
  if (t.onCheckKnown) {
    const m = ue.querySelector("#klavity-known"), b = t.onCheckKnown;
    let k = null, M = 0, x = "";
    const R = () => {
      m && (m.hidden = !0, m.textContent = "");
    }, L = (I) => {
      var B;
      if (!m) return;
      const z = I.headline ? Ne(I.headline) : "Already reported";
      m.innerHTML = `<span class="kl-known-ic">${te("check-circle", { size: 15 })}</span><div class="kl-known-body"><span class="kl-known-title">${z}</span> — status: <span class="kl-known-status">${Ne(I.statusLabel)}</span>. We're already tracking "${Ne(I.title)}". Add your note and submit anyway — it'll be linked.</div><button type="button" class="kl-known-dismiss" id="klavity-known-dismiss">Dismiss</button>`, m.hidden = !1, (B = m.querySelector("#klavity-known-dismiss")) == null || B.addEventListener("click", () => {
        x = Q.value.trim(), R();
      });
    }, N = async () => {
      const I = Q.value.trim();
      if (I.length < 12 || I === x) {
        R();
        return;
      }
      const z = ++M;
      try {
        const B = await b(I);
        if (z !== M) return;
        if (Q.value.trim() === x) {
          R();
          return;
        }
        B ? L(B) : R();
      } catch {
      }
    };
    Q.addEventListener("input", () => {
      Q.value.trim() !== x && (x = ""), k && clearTimeout(k), k = setTimeout(N, 500);
    });
  }
  if (n.reportClarity) {
    const m = ue.querySelector("#klavity-clarity"), b = ue.querySelector("#klavity-clarity-status"), k = {
      problem: ue.querySelector("#klavity-clarity-problem"),
      expected: ue.querySelector("#klavity-clarity-expected"),
      repro: ue.querySelector("#klavity-clarity-repro")
    }, M = ue.querySelector("#klavity-clarity-tip"), x = ue.querySelector("#klavity-clarity-tip-text"), R = ue.querySelector("#klavity-nudge"), L = t.onClarityTip, N = /* @__PURE__ */ new Map();
    let I = null, z = 0;
    const B = (V, J, de) => {
      if (!V) return;
      V.classList.toggle("done", J);
      const Ee = V.querySelector(".kl-clr-mark");
      Ee && (Ee.innerHTML = J ? te("check", { size: 12 }) : "○"), V.setAttribute("aria-label", (J ? "covered: " : "missing: ") + de);
    }, U = () => {
      M && (M.hidden = !0);
    }, Y = (V) => {
      !M || !x || rb(V) || (x.innerHTML = Ne(V) + '<span class="kl-clr-aitag">AI</span>', M.hidden = !1);
    }, H = () => {
      const V = Q.value, J = Lp(V);
      m && (m.hidden = V.trim().length === 0, m.classList.remove("l1", "l2", "l3"), m.classList.add(J.level === "great" ? "l3" : J.level === "good" ? "l2" : "l1")), b && (b.textContent = J.label), B(k.problem, J.coverage.problem, "What's broken"), B(k.expected, J.coverage.expected, "What you expected"), B(k.repro, J.coverage.repro, "How to reproduce"), R && !R.hidden && (R.hidden = !0), J.level === "great" && U();
    }, K = () => {
      !L || !M || (I && clearTimeout(I), I = setTimeout(async () => {
        const V = Q.value.trim();
        if (!eb(V)) {
          U();
          return;
        }
        if (N.has(V)) {
          Y(N.get(V));
          return;
        }
        const J = ++z;
        try {
          const de = await L(V, { images: c.length });
          if (J !== z || Q.value.trim() !== V) return;
          de && de.tip && (N.set(V, de.tip), Y(de.tip));
        } catch {
        }
      }, 1e3));
    };
    Q.addEventListener("input", () => {
      H(), K();
    }), H(), (fc = ue.querySelector("#klavity-nudge-add")) == null || fc.addEventListener("click", () => {
      R && (R.hidden = !0);
      try {
        Q.focus();
      } catch {
      }
    }), (mc = ue.querySelector("#klavity-nudge-anyway")) == null || mc.addEventListener("click", () => {
      R && (R.hidden = !0), xr.click();
    });
  }
  Jr.addEventListener("click", (m) => {
    m.target === Jr && es();
  }), (gc = ue.querySelector("#klavity-x")) == null || gc.addEventListener("click", () => es()), (yc = ue.querySelector("#klavity-min")) == null || yc.addEventListener("click", () => {
    var m;
    try {
      (m = t.onMinimize) == null || m.call(t);
    } catch {
    }
  });
  const sc = () => Array.from(ue.querySelectorAll(".klavity-actions button:not(#klavity-voice)"));
  let qt = !1;
  const at = (m) => {
    qt = m, sc().forEach((k) => {
      k.disabled = m;
    }), Q.disabled = m;
    const b = ue.querySelector("#klavity-voice");
    b && (b.disabled = m), ue.querySelectorAll(".kl-htool,.kl-htbtn,.kl-hopt,.kl-hcolor").forEach((k) => {
      k.disabled = m;
    }), s.querySelectorAll("#klavity-title,#klavity-remail,.kl-type-chip,.klavity-toggle button,#klavity-mask-numbers,.kl-file-rm,.klavity-rm,.klavity-mk,.klavity-retake").forEach((k) => {
      k.disabled = m;
    }), m ? (en == null || en(), xr.disabled = !0) : (pt(), Ci());
  }, dr = (m) => {
    sc().forEach((b) => {
      b.classList.remove("kl-active"), b.removeAttribute("aria-pressed");
    }), m && (m.classList.add("kl-active"), m.setAttribute("aria-pressed", "true"));
  }, pr = ue.querySelector("#klavity-voice");
  if (pr) {
    const k = pr.querySelector(".kl-vring-prog");
    let M = 0, x = 0, R = !1, L, N = "", I = !1;
    const z = [], B = () => {
      z.splice(0).forEach((X) => {
        try {
          X();
        } catch {
        }
      });
    }, U = () => {
      x = Date.now();
      const X = () => {
        const oe = Date.now() - x, pe = Math.min(oe / 18e4, 1);
        if (k == null || k.setAttribute("stroke-dashoffset", String(pe * 81.68)), oe >= 165e3 && pr.classList.add("kl-voice-warn"), oe >= 18e4) {
          L.stop();
          return;
        }
        M = requestAnimationFrame(X);
      };
      M = requestAnimationFrame(X);
    }, Y = () => {
      cancelAnimationFrame(M), k == null || k.setAttribute("stroke-dashoffset", String(81.68)), pr.classList.remove("kl-voice-warn");
    }, H = ue.querySelector("#klavity-voice-status");
    let K = null;
    const V = () => {
      K && (clearTimeout(K), K = null), H && (H.hidden = !0, H.textContent = "", H.classList.remove("kl-vs-info", "kl-vs-err"));
    }, J = (X, oe, pe) => {
      !H || !oe || (K && (clearTimeout(K), K = null), H.classList.remove("kl-vs-info", "kl-vs-err"), H.classList.add(X === "err" ? "kl-vs-err" : "kl-vs-info"), H.textContent = oe, H.hidden = !1, pe && (K = setTimeout(V, pe)));
    }, de = "Recording — tap to stop", Ee = () => {
      H && H.classList.contains("kl-vs-info") && V();
    }, Fe = (X) => {
      pr.classList.toggle("kl-voice-rec", X), pr.setAttribute("aria-pressed", X ? "true" : "false"), pr.setAttribute("aria-label", X ? "Stop recording" : "Voice dictation"), pr.title = X ? de : "Voice dictation";
    }, ht = (X) => {
      let oe = "";
      X.onTranscript = (pe) => {
        if (!I) {
          oe = "", N = Hi(N, pe), Q.value = N;
          try {
            Q.scrollTop = Q.scrollHeight;
          } catch {
          }
          try {
            Q.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
          pt();
        }
      }, X.onInterim = (pe) => {
        if (I) return;
        oe = pe || "";
        const Oe = N.length > 0 && !/\s$/.test(N) ? " " : "";
        Q.value = N + (pe ? Oe + pe : "");
        try {
          Q.scrollTop = Q.scrollHeight;
        } catch {
        }
        try {
          Q.dispatchEvent(new Event("input", { bubbles: !0 }));
        } catch {
        }
        pt();
      }, X.onStatus = (pe, Oe) => {
        pe === "idle" ? Ee() : J("info", Oe);
      }, X.onError = (pe, Oe) => {
        Oe && J("err", Oe, 4e3);
      }, X.onStop = () => {
        if (!I) {
          oe && (N = Hi(N, oe), oe = ""), N && (N = eu(N), Q.value = N);
          try {
            Q.scrollTop = Q.scrollHeight;
          } catch {
          }
          try {
            Q.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
        }
        R = !1, Fe(!1), Y(), Ee(), pt(), B();
      };
    }, Ot = () => {
      const X = new ui();
      return ht(X), X;
    }, nr = () => {
      if (!R) {
        Fe(!1), Y(), Ee();
        return;
      }
      ui.isSupported() ? (N = Q.value, L = Ot(), J("info", "Reconnecting dictation…"), L.start()) : (R = !1, Fe(!1), Y(), J("err", "Voice dictation is unavailable right now", 4e3));
    }, on = () => {
      if (!(F === "server" && t.onDictate)) return null;
      const X = new ho({ transcribe: (oe) => t.onDictate(oe) });
      return ht(X), X.onUnavailable = nr, X;
    }, yt = (X) => {
      const oe = () => N.length > 0 && !/\s$/.test(N) ? " " : "";
      let pe = "";
      X.onTranscript = (Oe) => {
        if (!I) {
          pe = "", N = Hi(N, Oe), Q.value = N;
          try {
            Q.scrollTop = Q.scrollHeight;
          } catch {
          }
          try {
            Q.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
          pt();
        }
      }, X.onInterim = (Oe) => {
        if (!I) {
          pe = Oe || "", Q.value = N + oe() + Oe;
          try {
            Q.scrollTop = Q.scrollHeight;
          } catch {
          }
          try {
            Q.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
          pt();
        }
      }, X.onStatus = (Oe, Ht) => {
        Oe === "idle" ? Ee() : J("info", Ht);
      }, X.onError = (Oe, Ht) => {
        Ht && J("err", Ht, 4e3);
      }, X.onStop = () => {
        if (!I) {
          pe && (N = Hi(N, pe), pe = ""), N && (N = eu(N)), Q.value = N;
          try {
            Q.scrollTop = Q.scrollHeight;
          } catch {
          }
          try {
            Q.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
        }
        R = !1, Fe(!1), Y(), Ee(), pt(), B();
      }, X.onUnavailable = () => {
        if (!I) {
          Q.value = N;
          try {
            Q.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
        }
        if (!R) {
          Fe(!1), Y(), Ee();
          return;
        }
        const Oe = on();
        if (Oe) {
          L = Oe, J("info", "Reconnecting dictation…"), L.start();
          return;
        }
        nr();
      };
    }, Wt = () => {
      if (F === "server" && t.dictationStreamUrl && fo.isSupported()) {
        const X = new fo({ url: t.dictationStreamUrl });
        return yt(X), X;
      }
      return on() ?? Ot();
    };
    L = Wt(), pr.addEventListener("click", () => {
      R ? L.stop() : (V(), I = !1, N = Q.value, L = Wt(), R = !0, Fe(!0), L.start(), U());
    }), en = () => {
      R && L.stop();
    }, Go = (X = 2500) => R ? new Promise((oe) => {
      let pe = !1;
      const Oe = () => {
        pe || (pe = !0, clearTimeout(Ht), I = !0, R && (R = !1, Fe(!1), Y(), Ee()), oe());
      }, Ht = setTimeout(Oe, X);
      z.push(Oe);
      try {
        L.stop();
      } catch {
        Oe();
      }
    }) : (I = !0, Promise.resolve()), tn = (X) => {
      pr.disabled = X || ti;
    };
  }
  function ac() {
    var k;
    const m = (we == null ? void 0 : we.value.trim()) || "", b = m && (t.requireEmail || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) ? m : void 0;
    return b && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b) && ((k = t.onRememberEmail) == null || k.call(t, b.toLowerCase())), { email: b, createContact: !!(b && rr && b.toLowerCase() === Sn) };
  }
  xr.addEventListener("click", async () => {
    var J;
    if (ti || qt || xr.disabled) return;
    ti = !0, xr.disabled = !0;
    const m = Q.value.trim(), b = ue.querySelector("#klavity-title"), k = b ? b.value.trim() : "", M = Tt === "feature" ? "feature" : "bug";
    d && await Promise.race([d, Promise.resolve()]), Zn && await Ho;
    const x = u.slice(), R = _e(), L = W.slice(), N = ie.slice(), I = Tt, { email: z, createContact: B } = ac();
    at(!0), xr.textContent = "Uploading…";
    const U = s.getElementById("klavity-err");
    U.style.display = "none";
    const Y = s.getElementById("klavity-progress"), H = s.getElementById("klavity-progress-fill");
    Y && H && (Y.classList.add("show"), H.style.transition = "none", H.style.width = "8%", H.offsetWidth, H.style.transition = "width 10s cubic-bezier(.05,.7,.2,1)", requestAnimationFrame(() => {
      H.style.width = "90%";
    }));
    const K = () => {
      H && (H.style.transition = "width .25s ease", H.style.width = "100%");
    }, V = () => {
      Y && H && (Y.classList.remove("show"), H.style.transition = "none", H.style.width = "0");
    };
    try {
      const de = await Promise.all(x), Ee = {
        type: M,
        ...Ce ? { kind: I } : {},
        ...k ? { title: k } : {},
        description: m,
        screenshots: de,
        ...L.length ? { files: L } : {},
        ...N.length ? { recordings: N } : {},
        annotations: R,
        reporterEmail: z,
        createContact: B,
        // KLA submit-target: ride the reporter's destination choice through onSubmit. Only present when the
        // segmented control was rendered (cfg.submitTargetToggle !== false); default 'project' (never surprise-
        // route to Klavity). The server resolves the real Klavity intake project — the client only says 'klavity'.
        ...n.submitTargetToggle !== !1 ? { feedbackTarget: Zo } : {},
        // KLA-586: ride the accepted AI-Enhance draft's severity/priority as structured fields (cleared on Undo).
        ...Kr ? { suggestedSeverity: Kr } : {},
        ...Xr ? { suggestedPriority: Xr } : {},
        // #638: only when the toggle was rendered — the reporter's console-logs opt-in (DEFAULT false). Read
        // live from the checkbox so the current state travels; the host attaches console logs only when true.
        ...t.consoleAttachToggle ? { attachConsole: !!((J = s.getElementById("klavity-conlog-cb")) != null && J.checked) } : {}
      };
      if (t.backgroundUpload) {
        t.onSubmit(Ee), vr({ immediate: !0, reason: "submitted" });
        return;
      }
      const Fe = await t.onSubmit(Ee);
      if (Ke) return;
      K(), t.success ? Df(Fe.issueKey, Fe.issueUrl, t.success) : zf(Fe.issueKey, Fe.issueUrl);
    } catch (de) {
      V();
      const Ee = (de == null ? void 0 : de.message) || "Unknown error";
      try {
        console.error("[Klavity] submit failed:", de);
      } catch {
      }
      U.textContent = n.debug ? `Couldn't submit your report — ${Ee}` : "Couldn't submit your report. Please check your connection and try again.", U.style.display = "block", xr.textContent = "Submit", ti = !1, at(!1);
    }
  });
  function Tf(m, b) {
    var N;
    const { dataUrl: k, quality: M, suggestSharp: x, blank: R } = Jt(b);
    if (!k) return;
    const L = c.lastIndexOf(m);
    if (!(L < 0)) {
      if (R) {
        h[L] = !0, Me();
        return;
      }
      c[L] = k, u[L] = t.compressImage ? t.compressImage(k) : Promise.resolve(k), a[L] = M, h[L] = !!x && M !== "real-pixel", le[L] && delete le[L], delete nt[L], delete gt[L], delete _t[L], Me();
      try {
        (N = t.onShotReplaced) == null || N.call(t, L, k, M);
      } catch {
      }
    }
  }
  async function Lf(m) {
    if (!t.onCaptureViewport) return !1;
    let b = null;
    const { geo: k } = Zr();
    try {
      const { dataUrl: x } = Jt(await t.onCaptureViewport());
      Qr(x, k, { kind: "viewport" }), x && (b = x, l = !1, Xt(x, "rendered", void 0, !0, !1), m && dr(m));
    } catch {
    } finally {
    }
    const M = (async () => {
      const { geo: x } = Zr();
      try {
        const R = await t.onCaptureFull();
        if (Qr(Jt(R).dataUrl, x, { kind: "full" }), b) Tf(b, R);
        else {
          l = !1;
          const { dataUrl: L, quality: N, suggestSharp: I } = Jt(R);
          L && (Xt(L, N, void 0, !0, !!I), m && dr(m));
        }
      } catch {
        l = !1, Me();
      } finally {
        d === M && (d = null);
      }
    })();
    return d = M, !0;
  }
  async function lc(m) {
    if (!t.onCaptureViewport) return !1;
    const { geo: b } = Zr();
    try {
      const { dataUrl: k, blank: M } = Jt(await t.onCaptureViewport());
      M || Qr(k, b, { kind: "viewport" }), M && c.length === 0 ? Mi() : k ? (l = !1, Xt(k, "rendered", void 0, !0, !1)) : (l = !1, Me());
    } catch {
      l = !1, Me();
    } finally {
    }
    return !0;
  }
  const nn = ue.querySelector("#klavity-full");
  nn.addEventListener("click", async () => {
    if (!qt && !(t.onCaptureSharp && t.snapWithoutSharePrompt && (await ni()).ok)) {
      at(!0), nn.classList.add("kl-loading");
      try {
        if (t.onCaptureViewport) {
          await Lf(nn);
          return;
        }
        const { restore: m, geo: b } = Zr();
        try {
          const { dataUrl: k, quality: M, suggestSharp: x } = Jt(await t.onCaptureFull());
          Qr(k, b, { kind: "full" }), Xt(k, M, void 0, !0, !!x), dr(nn);
        } finally {
          m == null || m();
        }
      } catch {
      } finally {
        nn.classList.remove("kl-loading"), at(!1);
      }
    }
  });
  async function ni(m) {
    const b = m != null && m.rendered ? t.onCaptureViewport ?? t.onCaptureFull : m != null && m.viewport && t.onCaptureSharpViewport ? t.onCaptureSharpViewport : t.onCaptureSharp, k = m != null && m.rendered ? !!t.onCaptureViewport : !!(m != null && m.viewport);
    if (qt || !b || !it) return { ok: !1, declined: !1 };
    const M = it.querySelector(".kl-sharp-label");
    at(!0), it.classList.add("kl-loading"), o.style.display = "none";
    const x = M ?? it, R = x.textContent;
    x.textContent = "Capturing…";
    let L = !1, N = !1;
    try {
      const { restore: I, geo: z } = Zr();
      let B;
      try {
        B = await b();
      } finally {
        I == null || I();
      }
      if (B) {
        const { dataUrl: U, quality: Y, suggestSharp: H, blank: K } = Jt(B);
        Qr(U, z, { kind: k ? "viewport" : "full" }), K ? c.length ? Kt("Couldn't capture this page. Use Retake sharp on a screenshot, or attach an image.") : Mi() : U && (Xt(U, Y ?? (m != null && m.rendered ? "rendered" : "real-pixel"), void 0, !0, !!H, { kind: k ? "viewport" : "full" }), dr(it), L = !0);
      }
    } catch (I) {
      if (Fb(I))
        N = !0;
      else
        try {
          console.warn("[Klavity] Screen capture failed; using rendered fallback:", I);
        } catch {
        }
    } finally {
      m != null && m.onOpen && N || (o.style.display = "", x.textContent = R, it.classList.remove("kl-loading"), at(!1));
    }
    return { ok: L, declined: N };
  }
  it && t.onCaptureSharp && it.addEventListener("click", () => {
    ni(t.snapWithoutSharePrompt ? void 0 : { rendered: !0 });
  });
  const cc = ue.querySelector("#klavity-file"), uc = ue.querySelector("#klavity-upload");
  uc.addEventListener("click", () => {
    if (!qt) {
      if (!S && c.length >= w) {
        Kt(`You can attach up to ${w} images.`);
        return;
      }
      cc.click();
    }
  }), cc.addEventListener("change", async (m) => {
    const b = m.target, k = b.files ? Array.from(b.files) : [];
    if (b.value = "", !k.length) return;
    const M = c.length, x = W.length;
    S ? await uf(k) : await jo(k), (c.length > M || W.length > x) && dr(uc);
  });
  const ii = s.getElementById("klavity-record");
  ii && t.onRecord && ii.addEventListener("click", async () => {
    if (qt) return;
    if (ie.length >= ae) {
      Kt(`You can attach up to ${ae} recordings.`);
      return;
    }
    at(!0), ii.classList.add("kl-loading");
    const m = (b) => {
      o.style.display = b === "recording" ? "none" : "";
    };
    try {
      const b = await t.onRecord(m);
      if (b) {
        const k = ie.findIndex((M) => M.id && b.id && M.id === b.id || M.dataUrl && b.dataUrl && M.dataUrl === b.dataUrl);
        k >= 0 ? (ie[k] = b, be = k) : (ie.push(b), be = ie.length - 1), Ve = null, xn(), dr(ii);
      }
    } catch {
    } finally {
      o.style.display = "", ii.classList.remove("kl-loading"), at(!1);
    }
  }), et && (Gt(), (bc = s.getElementById("klavity-multi-start")) == null || bc.addEventListener("click", () => {
    ff();
  }), (kc = t.initialWalk) != null && kc.active ? Yl(t.initialWalk.issues) : t.initialMultiRecordingId ? mf(t.initialMultiRecordingId) : et && t.initialMultiIssues ? pf(t.initialMultiIssues) : (vc = t.initialWalk) != null && vc.issues.length && Vl(t.initialWalk.issues));
  const os = s.getElementById("klavity-region");
  os && t.onRegionCapture && (os.onclick = () => {
    qt || (at(!0), document.removeEventListener("keydown", wr, { capture: !0 }), o.style.display = "none", Kb(async (m) => {
      document.addEventListener("keydown", wr, { capture: !0 });
      try {
        const { restore: b, geo: k } = Zr();
        let M;
        try {
          M = await t.onRegionCapture(m);
        } finally {
          b == null || b();
        }
        if (M) {
          const { dataUrl: x, quality: R, suggestSharp: L } = Jt(M);
          Qr(x, k, { kind: "region", rect: m }), x && (Xt(x, R, void 0, !0, !!L, { kind: "region", rect: m }), dr(os));
        }
      } finally {
        o.style.display = "", at(!1);
      }
    }, () => {
      document.addEventListener("keydown", wr, { capture: !0 }), o.style.display = "", at(!1);
    }));
  });
  const En = s.getElementById("klavity-pick"), Cn = s.getElementById("klavity-pickinfo"), dc = () => {
    var k;
    if (En && (En.classList.toggle("kl-active", !!Ae), Ae ? En.setAttribute("aria-pressed", "true") : En.removeAttribute("aria-pressed")), !Cn) return;
    if (!Ae) {
      Cn.hidden = !0, Cn.innerHTML = "";
      return;
    }
    Cn.hidden = !1;
    const { text: m } = Ae, b = m ? `: <span class="kl-pick-txt">${Ne(m)}</span>` : "";
    Cn.innerHTML = `<span class="kl-pick-ic">${te("mouse-pointer-2", { size: 13 })}</span><span>Element pinned${b}</span><button type="button" class="kl-pick-clear" id="klavity-pick-clear">Clear</button>`, (k = Cn.querySelector("#klavity-pick-clear")) == null || k.addEventListener("click", () => {
      Ae = null, dc();
    });
  };
  En && t.onPickElement && (En.onclick = async () => {
    if (!qt) {
      at(!0), document.removeEventListener("keydown", wr, { capture: !0 }), o.style.display = "none";
      try {
        const m = await t.onPickElement();
        m && (Ae = m, dc(), m.shot && Xt(m.shot, m.shotQuality, void 0, !0, !1, { kind: "element", selector: m.selector, rect: m.rect }));
      } catch {
      } finally {
        document.addEventListener("keydown", wr, { capture: !0 }), o.style.display = "", at(!1);
      }
    }
  });
  function It(m, b = 15) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${b}" height="${b}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-0.125em">${m}</svg>`;
  }
  const hr = 20;
  function _f(m) {
    const b = (R, L, N, I) => `<button type="button" class="kl-htool" data-tool="${R}" title="${L} (${I.toUpperCase()})" aria-label="${L}">${N}<span class="kl-hk">${I.toUpperCase()}</span></button>`, k = (R) => {
      const L = R.replace("#", "");
      if (!/^[0-9a-fA-F]{6}$/.test(L)) return !1;
      const N = parseInt(L.slice(0, 2), 16), I = parseInt(L.slice(2, 4), 16), z = parseInt(L.slice(4, 6), 16);
      return (0.2126 * N + 0.7152 * I + 0.0722 * z) / 255 > 0.7;
    }, M = (R) => `<button type="button" class="kl-hcolor${k(R) ? " kl-hcolor-light" : ""}" data-color="${R}" style="background:${R}" title="${R}" aria-label="Colour ${R}"></button>`;
    return (
      // Klavity logo, TOP-LEFT of the editor toolbar. It links to the homepage (UTM-stamped so clicks are
      // attributable to WHICH project/site) — the href is assigned in JS (never innerHTML) per this file's
      // XSS guards. See heroLogoHref + the #kl-hero-logo wiring in mountHeroAnnotator.
      '<a class="kl-hlogo" id="kl-hero-logo" target="_blank" rel="noopener" title="Powered by Klavity — visit klavity.in" aria-label="Klavity homepage (opens in a new tab)"><svg width="20" height="20" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g fill="#818cf8"><circle cx="15" cy="9" r="2"/><circle cx="11" cy="16" r="2"/><circle cx="10" cy="24" r="2"/><circle cx="11" cy="32" r="2"/><circle cx="15" cy="39" r="2"/><circle cx="33" cy="9" r="2"/><circle cx="37" cy="16" r="2"/><circle cx="38" cy="24" r="2"/><circle cx="37" cy="32" r="2"/><circle cx="33" cy="39" r="2"/></g><g stroke="#818cf8" stroke-width="1.6" stroke-linecap="round" opacity="0.4"><line x1="15" y1="9" x2="33" y2="9"/><line x1="11" y1="16" x2="37" y2="16"/><line x1="10" y1="24" x2="38" y2="24"/><line x1="11" y1="32" x2="37" y2="32"/><line x1="15" y1="39" x2="33" y2="39"/></g></svg><span class="kl-hlogo-word">Klavity</span></a><span class="kl-hsep"></span>' + // Select: pick an added annotation to move / resize it, recolour it, change its stroke/size, edit a
      // text's words (double-click) or delete it (Delete key).
      b("select", "Select & edit", It('<path d="M5 3l14 8-6 1.5L9.5 19z"/>', hr), "v") + '<span class="kl-hsep"></span>' + // Annotation tools, in the product-specified order: Rectangle, Arrow, Text, Counter,
      // Pencil, Line, Circle — larger glyphs (TOOL_ICON) so they're easy to tell apart and select.
      b("rect", "Rectangle", It('<rect x="4" y="5" width="16" height="14" rx="1.5"/>', hr), "r") + b("arrow", "Arrow", It('<line x1="5" y1="19" x2="19" y2="5"/><polyline points="10 5 19 5 19 14"/>', hr), "a") + b("text", "Text", It('<path d="M5 6h14M12 6v13M9 19h6"/>', hr), "t") + b("count", "Counter", It('<circle cx="12" cy="12" r="9"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor" stroke="none">1</text>', hr), "c") + b("pen", "Pencil", te("pencil", { size: hr }), "p") + b("line", "Line", It('<line x1="5" y1="19" x2="19" y2="5"/>', hr), "l") + b("circle", "Circle", It('<circle cx="12" cy="12" r="9"/>', hr), "o") + `<span class="kl-hsep"></span><label class="kl-hmask" title="Black out numbers in your screenshots"><input type="checkbox" class="kl-hmask-cb"${i ? " checked" : ""}>${te("eye-off", { size: 13 })}<span>Mask numbers</span></label>` + b("pixelate", "Redact (pixelate)", It('<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>', hr), "b") + b("crop", "Crop", It('<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>', hr), "k") + // Undo / Redo / Clear — pushed to the TOP-RIGHT of the Screenshot tab (end of the tools row). They cover
      // every annotation tool, edits, crop and clear. The break after them starts the colour/stroke/zoom row.
      `<span class="kl-hgrow"></span><span class="kl-hgroup kl-hhist"><button type="button" class="kl-htbtn kl-hhistbtn" id="kl-hero-undo" title="Undo (Cmd+Z / Ctrl+Z)" aria-label="Undo"${_l(We) ? "" : " disabled"}>${It('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>', 17)}<span class="kl-hk">Undo</span></button><button type="button" class="kl-htbtn kl-hhistbtn" id="kl-hero-redo" title="Redo (Cmd+Shift+Z / Ctrl+Y)" aria-label="Redo"${Il(We) ? "" : " disabled"}>${It('<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 15-6.7L21 13"/>', 17)}<span class="kl-hk">Redo</span></button><button type="button" class="kl-htbtn kl-hhistbtn" id="kl-hero-clear" title="Clear all annotations" aria-label="Clear">${te("trash-2", { size: 17 })}<span class="kl-hk">Clear</span></button></span><span class="kl-hbreak" aria-hidden="true"></span><span class="kl-hcolors">` + M("#ef4444") + M("#f97316") + M("#16a34a") + M("#3b82f6") + M("#ffffff") + M("#111827") + // Custom colour picker — a rainbow swatch that opens a native <input type="color">. The chosen colour
      // becomes the active colour and shows as the selected swatch. Input is visually hidden but focusable
      // via the button (kept inside the shadow root so its styling stays scoped).
      '<span class="kl-hcolor-cwrap"><button type="button" class="kl-hcolor kl-hcolor-custom" title="Custom colour" aria-label="Choose a custom colour"></button><input type="color" class="kl-hcolor-input" value="#ef4444" aria-label="Custom colour value" tabindex="-1"></span></span><span class="kl-hsep"></span><span class="kl-hgroup"><span class="kl-hlabel">Stroke</span><button type="button" class="kl-hopt" data-stroke="0.6" title="Thin stroke" aria-label="Thin stroke">S</button><button type="button" class="kl-hopt kl-on" data-stroke="1" title="Medium stroke" aria-label="Medium stroke">M</button><button type="button" class="kl-hopt" data-stroke="1.8" title="Thick stroke" aria-label="Thick stroke">L</button><button type="button" class="kl-hopt" data-stroke="2.8" title="Extra-thick stroke" aria-label="Extra-thick stroke">XL</button></span><span class="kl-htextopts" id="kl-hero-textopts" hidden><span class="kl-hsep"></span><span class="kl-hlabel">Outline</span><button type="button" class="kl-hopt kl-on" data-outline="black" title="Black outline"><span class="kl-osq" style="background:#111"></span></button><button type="button" class="kl-hopt" data-outline="white" title="White outline"><span class="kl-osq" style="background:#fff;border:1px solid #999"></span></button><button type="button" class="kl-hopt" data-outline="none" title="No outline">None</button><span class="kl-hlabel">Size</span><button type="button" class="kl-hopt" data-size="18" title="Small">S</button><button type="button" class="kl-hopt kl-on" data-size="26" title="Medium">M</button><button type="button" class="kl-hopt" data-size="40" title="Large">L</button></span><span class="kl-hsep"></span>' + // #449: explicit "Revert crop" — shown only after a crop on this image (visibility driven by the
      // per-image crop stack). Reverts the most recent crop to its pre-crop image + original markup.
      (m ? `<button type="button" class="kl-htbtn kl-hrevert" id="kl-hero-revert" title="Revert crop to original" aria-label="Revert crop">${It('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 5 5v2"/>', 14)}<span class="kl-hk kl-hrevert-lbl">Revert</span></button>` : "") + `<span class="kl-hgrow"></span><span class="kl-hgroup kl-hzoom"><button type="button" class="kl-htbtn" id="kl-hero-zoomout" title="Zoom out (Z toggles fit / 2×)" aria-label="Zoom out">${It('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16" y2="16"/><line x1="8" y1="11" x2="14" y2="11"/>', 14)}</button><button type="button" class="kl-htbtn" id="kl-hero-zoomin" title="Zoom in (Z toggles fit / 2×)" aria-label="Zoom in">${It('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16" y2="16"/><line x1="8" y1="11" x2="14" y2="11"/><line x1="11" y1="8" x2="11" y2="14"/>', 14)}</button></span>`
    );
  }
  function oi() {
    Ar && (document.removeEventListener("keydown", Ar, { capture: !0 }), Ar = null);
  }
  function ss() {
    const m = s.getElementById("klavity-hero-stage"), b = s.getElementById("klavity-hero-tools");
    b && (b.innerHTML = ""), m && (m.innerHTML = `<div class="kl-hero-empty" id="klavity-hero-empty"><span class="kl-hero-empty-ic">${te("image", { size: 34 })}</span><span id="klavity-hero-empty-txt">${Ne(of())}</span></div>`), oi();
  }
  function pc() {
    if (Ve != null && !(W[Ve] && an(W[Ve]) === "video") && (Ve = null), be != null && !ie[be] && (be = null), be != null) {
      hc(ie[be].dataUrl);
      return;
    }
    if (Ve != null) {
      hc(W[Ve] ? ke(W[Ve]) : void 0);
      return;
    }
    if (c.length === 0) {
      We = 0, ss();
      return;
    }
    We >= c.length && (We = c.length - 1), We < 0 && (We = 0), Pf(We);
  }
  let Nr = null;
  function hc(m) {
    const b = s.getElementById("klavity-hero-stage"), k = s.getElementById("klavity-hero-tools");
    if (!b || !m) {
      ss();
      return;
    }
    if (oi(), k && (k.innerHTML = ""), b.innerHTML = "", Nr) {
      try {
        URL.revokeObjectURL(Nr);
      } catch {
      }
      Nr = null;
    }
    let M = m;
    const x = be != null && ie[be] ? ie[be] : null;
    if (x && x.blob instanceof Blob && typeof URL < "u" && typeof URL.createObjectURL == "function")
      try {
        M = URL.createObjectURL(x.blob), Nr = M;
      } catch {
      }
    else if (m.startsWith("data:") && typeof URL < "u" && typeof URL.createObjectURL == "function")
      try {
        const z = m.split(",");
        if (z.length >= 2) {
          const B = z[0].match(/:(.*?);/), U = (B ? B[1] : "video/webm").split(";")[0], Y = atob(z[1]);
          let H = Y.length;
          const K = new Uint8Array(H);
          for (; H--; )
            K[H] = Y.charCodeAt(H);
          const V = new Blob([K], { type: U });
          M = URL.createObjectURL(V), Nr = M;
        }
      } catch {
      }
    const R = document.createElement("div");
    R.className = "kl-hero-vwrap";
    const L = document.createElement("video");
    L.src = M, L.controls = !0, L.setAttribute("playsinline", ""), L.preload = "metadata", L.className = "kl-hero-video";
    const N = document.createElement("div");
    N.className = "kl-hero-verror", N.style.cssText = "display:none;flex-direction:column;align-items:center;gap:6px;color:#fff;font-size:13px;text-align:center;";
    const I = document.createElement("a");
    I.href = M || m, I.setAttribute("download", "recording.webm"), I.setAttribute("target", "_blank"), I.setAttribute("rel", "noopener"), I.textContent = "Download recording", I.style.cssText = "color:#a5b4fc;font-size:12px;text-decoration:underline;", N.innerHTML = "<span>This recording couldn’t play here.</span>", N.appendChild(I), R.appendChild(L), R.appendChild(N), b.appendChild(R), If(L, N);
  }
  function If(m, b) {
    let k = !1, M = null;
    m.addEventListener("loadedmetadata", () => {
      if (!isFinite(m.duration) || isNaN(m.duration) || m.duration <= 0) {
        k = !0;
        try {
          m.currentTime = 1e101;
        } catch {
        }
        M = setTimeout(() => {
          if (k) {
            k = !1;
            try {
              m.currentTime = 0;
            } catch {
            }
          }
        }, 400);
      }
    }), m.addEventListener("durationchange", () => {
      if (k && isFinite(m.duration) && m.duration > 0) {
        k = !1, M && clearTimeout(M);
        try {
          m.currentTime = 0;
        } catch {
        }
      }
    }), m.addEventListener("error", () => {
      if (k) {
        k = !1, M && clearTimeout(M);
        try {
          m.currentTime = 0, m.style.display = "block", b && (b.style.display = "none");
          return;
        } catch {
        }
      }
      try {
        m.style.display = "none";
      } catch {
      }
      b && (b.style.display = "flex");
    });
  }
  function Of(m, b, k, M, x) {
    const R = c[m];
    if (!R) return;
    const L = new Image();
    L.onload = () => {
      var H, K;
      if (c[m] !== R) return;
      const N = document.createElement("canvas");
      N.width = Math.max(1, Math.round(M)), N.height = Math.max(1, Math.round(x));
      const I = N.getContext("2d");
      if (!I) return;
      I.drawImage(L, b, k, M, x, 0, 0, N.width, N.height);
      let z;
      try {
        z = N.toDataURL("image/png");
      } catch {
        return;
      }
      const B = ((H = nt[m]) == null ? void 0 : H.length) ?? 0, U = Jn(m);
      c[m] = z, u[m] = t.compressImage ? t.compressImage(z) : Promise.resolve(z);
      const Y = (K = le[m]) == null ? void 0 : K.shapes;
      Array.isArray(Y) && Y.length ? le[m] = { w: N.width, h: N.height, shapes: Tb(Y, -b, -k) } : delete le[m], Uo(m, U), (gt[m] ?? (gt[m] = [])).push({ snap: U, mark: B }), Gr(m), Me(), Nf(R, z, L.naturalWidth, L.naturalHeight, b, k, N.width, N.height);
    }, L.src = R;
  }
  function Nf(m, b, k, M, x, R, L, N) {
    const z = ((Y) => (Y || []).map((H) => ({ x: Math.max(0, H.x - x), y: Math.max(0, H.y - R), w: Math.min(L, H.x - x + H.w) - Math.max(0, H.x - x), h: Math.min(N, H.y - R + H.h) - Math.max(0, H.y - R) })).filter((H) => H.w > 0 && H.h > 0))(Dl(m, k, M));
    z.length && se.set(b, z);
    const B = $e.get(m);
    if (!B) return;
    const U = new Image();
    U.onload = () => {
      const Y = document.createElement("canvas");
      Y.width = L, Y.height = N;
      const H = Y.getContext("2d");
      if (!H) return;
      H.drawImage(U, x, R, L, N, 0, 0, L, N);
      let K;
      try {
        K = Y.toDataURL("image/png");
      } catch {
        return;
      }
      $e.set(b, K), Se.set(K, b), z.length && se.set(K, z);
    }, U.src = B;
  }
  function Pf(m) {
    var I, z, B, U, Y, H;
    const b = s.getElementById("klavity-hero-stage"), k = s.getElementById("klavity-hero-tools");
    if (!b || !k) return;
    const M = c[m];
    if (!M) {
      ss();
      return;
    }
    oi(), b.innerHTML = "";
    const x = document.createElement("canvas");
    x.width = 1, x.height = 1, x.style.cssText = "display:block;max-width:100%;max-height:100%;object-fit:contain;cursor:crosshair;touch-action:none;background:#fff;border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,.5);";
    const R = new za(x, M), L = (I = le[m]) == null ? void 0 : I.shapes;
    Array.isArray(L) && L.forEach((K) => R.shapes.push({ ...K })), b.appendChild(x);
    const N = new Image();
    N.onload = () => {
      !document.body.contains(o) || We !== m || c[m] !== M || (x.width = N.naturalWidth || 1, x.height = N.naturalHeight || 1, R.redraw());
    }, N.src = M, R.redraw();
    {
      k.innerHTML = _f((((z = gt[m]) == null ? void 0 : z.length) ?? 0) > 0);
      const K = k.querySelector("#kl-hero-logo");
      K && (K.href = Rb(n.projectId));
      let V = "select", J = "#ef4444", de = 26, Ee = "black", Fe = null;
      const ht = k.querySelector("#kl-hero-textopts");
      x._klvAnnotator = R;
      const Ot = k.querySelector("#kl-hero-undo"), nr = k.querySelector("#kl-hero-redo"), on = () => {
        Ot && (Ot.disabled = !_l(m)), nr && (nr.disabled = !Il(m));
      }, yt = () => {
        R.shapes.length ? le[m] = { w: x.width, h: x.height, shapes: R.shapes.map((_) => $a(_)) } : delete le[m], Gr(m), on();
      }, Wt = (_) => {
        R.selected = _, ht && (ht.hidden = !(V === "text" || _ && _.type === "text")), R.redraw();
      }, X = (_) => {
        const q = R.selected;
        return !q || !R.shapes.includes(q) ? !1 : (Lr(m), _(q), R.redraw(), yt(), !0);
      }, oe = { after: null }, pe = (_) => {
        var q;
        V = _, k.querySelectorAll("[data-tool]").forEach((G) => G.classList.toggle("kl-on", G.dataset.tool === _)), _ !== "select" && R.selected && Wt(null), ht && (ht.hidden = !(_ === "text" || R.selected && R.selected.type === "text")), x.style.cursor = _ === "select" ? "default" : "crosshair", (q = oe.after) == null || q.call(oe);
      }, Oe = k.querySelector(".kl-hcolor-custom"), Ht = k.querySelector(".kl-hcolor-input"), wc = (_) => {
        k.querySelectorAll("[data-color]").forEach((q) => q.classList.toggle("kl-on", q === _)), Oe && Oe.classList.toggle("kl-on", Oe === _);
      }, as = (_, q) => {
        J = _, wc(q);
        const G = R.selected;
        G && G.type !== "pixelate" && G.color !== _ && X((j) => {
          j.color = _;
        });
      };
      if (k.querySelectorAll("[data-tool]").forEach((_) => _.addEventListener("click", () => pe(_.dataset.tool))), k.querySelectorAll("[data-color]").forEach((_) => _.addEventListener("click", () => as(_.dataset.color, _))), Oe && Ht) {
        Oe.addEventListener("click", () => Ht.click());
        const _ = () => {
          Oe.style.background = Ht.value, as(Ht.value, Oe);
        };
        Ht.addEventListener("input", _), Ht.addEventListener("change", _);
      }
      const ls = k.querySelector(".kl-hmask-cb");
      ls && ls.addEventListener("change", () => {
        var _;
        i = ls.checked, $l(Ul());
        try {
          (_ = t.onMaskNumbersChange) == null || _.call(t, i);
        } catch {
        }
      }), k.querySelectorAll("[data-outline]").forEach((_) => _.addEventListener("click", () => {
        var q;
        Ee = _.dataset.outline, k.querySelectorAll("[data-outline]").forEach((G) => G.classList.toggle("kl-on", G === _)), ((q = R.selected) == null ? void 0 : q.type) === "text" && X((G) => {
          G.outline = Ee;
        });
      })), k.querySelectorAll("[data-size]").forEach((_) => _.addEventListener("click", () => {
        var q;
        de = Number(_.dataset.size), k.querySelectorAll("[data-size]").forEach((G) => G.classList.toggle("kl-on", G === _)), ((q = R.selected) == null ? void 0 : q.type) === "text" && X((G) => {
          G.size = de;
        });
      })), k.querySelectorAll("[data-stroke]").forEach((_) => _.addEventListener("click", () => {
        R.strokeScale = Number(_.dataset.stroke) || 1, k.querySelectorAll("[data-stroke]").forEach((G) => G.classList.toggle("kl-on", G === _));
        const q = R.selected;
        q && ["pen", "line", "rect", "circle", "arrow"].includes(q.type) ? X((G) => {
          G.sw = R.strokeScale;
        }) : R.redraw();
      })), Ot == null || Ot.addEventListener("click", () => {
        Tl(m);
      }), nr == null || nr.addEventListener("click", () => {
        Ll(m);
      }), (B = k.querySelector("#kl-hero-revert")) == null || B.addEventListener("click", () => {
        rf(m);
      }), (U = k.querySelector("#kl-hero-clear")) == null || U.addEventListener("click", () => {
        Lr(m), R.clearAll(), yt();
      }), pe(V), as(J, k.querySelector("[data-color]"));
      const fr = (_) => {
        const q = x.getBoundingClientRect(), G = Math.min(q.width / x.width, q.height / x.height) || 1, j = x.width * G, ne = x.height * G, qe = (q.width - j) / 2, Ue = (q.height - ne) / 2;
        return { x: (_.clientX - q.left - qe) / G, y: (_.clientY - q.top - Ue) / G };
      }, Oi = () => {
        const _ = x.getBoundingClientRect();
        return Math.min(_.width / x.width, _.height / x.height) || 1;
      }, Ff = (_, q, G, j, ne, qe) => {
        const Ue = R.strokeScale;
        return _ === "line" ? { type: "line", color: qe, x1: q, y1: G, x2: j, y2: ne, sw: Ue } : _ === "arrow" ? { type: "arrow", color: qe, x1: q, y1: G, x2: j, y2: ne, sw: Ue } : _ === "rect" ? { type: "rect", color: qe, x: Math.min(q, j), y: Math.min(G, ne), w: Math.abs(j - q), h: Math.abs(ne - G), sw: Ue } : _ === "circle" ? { type: "circle", color: qe, x: (q + j) / 2, y: (G + ne) / 2, rx: Math.abs(j - q) / 2, ry: Math.abs(ne - G) / 2, sw: Ue } : _ === "pixelate" ? { type: "pixelate", x: Math.min(q, j), y: Math.min(G, ne), w: Math.abs(j - q), h: Math.abs(ne - G) } : null;
      };
      let bt = 1, Pr = 0, $r = 0, Ni = null;
      const Uf = (() => {
        try {
          return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        } catch {
          return !1;
        }
      })(), Pi = xb(Uf), cs = () => {
        if (Ni) return Ni;
        const _ = x.style.transform;
        return x.style.transform = "", Ni = x.getBoundingClientRect(), x.style.transform = _, Ni;
      }, ft = document.createElement("div");
      ft.className = "kl-minimap", ft.hidden = !0, ft.setAttribute("role", "navigation"), ft.setAttribute("aria-label", "Zoom navigator — click or drag to pan the image");
      const si = document.createElement("img");
      si.className = "kl-minimap-img", si.alt = "", si.draggable = !1, si.src = M;
      const Mn = document.createElement("div");
      Mn.className = "kl-minimap-vp", ft.append(si, Mn), b.appendChild(ft);
      const xc = () => {
        const _ = x.width, q = x.height;
        if (bt <= 1 || _ < 2 || q < 2) {
          ft.hidden = !0;
          return;
        }
        const G = cs();
        if (!G) {
          ft.hidden = !0;
          return;
        }
        const j = 148, ne = Math.min(j / _, j / q), qe = Math.max(1, Math.round(_ * ne)), Ue = Math.max(1, Math.round(q * ne));
        ft.style.width = qe + "px", ft.style.height = Ue + "px";
        const Pt = b.getBoundingClientRect(), Dr = Eb(
          { left: Pt.left, top: Pt.top, right: Pt.right, bottom: Pt.bottom },
          { left: G.left, top: G.top, width: G.width, height: G.height },
          { panX: Pr, panY: $r },
          bt,
          _,
          q
        );
        Mn.style.left = Dr.x * ne + "px", Mn.style.top = Dr.y * ne + "px", Mn.style.width = Math.max(3, Dr.w * ne) + "px", Mn.style.height = Math.max(3, Dr.h * ne) + "px", ft.hidden = !1;
      }, $i = () => V === "select" ? bt > 1 ? "grab" : "default" : "crosshair", Rn = () => {
        if (bt === 1) {
          Pr = 0, $r = 0, x.style.transform = "", x.style.willChange = "", x.style.cursor = $i(), xc();
          return;
        }
        x.style.transformOrigin = "0 0", x.style.willChange = "transform", x.style.transform = `translate(${Pr}px,${$r}px) scale(${bt})`, x.style.cursor = $i(), xc();
      };
      oe.after = () => {
        x.style.cursor = $i();
      };
      const zi = (_, q, G) => {
        const j = cs();
        if (!j) return;
        const ne = bt;
        if (bt = vb(bt * G), bt === ne) return;
        const qe = Sb(_, q, { left: j.left, top: j.top, width: j.width, height: j.height }, ne, bt, { panX: Pr, panY: $r });
        Pr = qe.panX, $r = qe.panY, x.style.transition = Pi, Rn();
      }, us = () => {
        const _ = b.getBoundingClientRect();
        return { cx: _.left + _.width / 2, cy: _.top + _.height / 2 };
      }, Bf = () => {
        bt = 1, x.style.transition = Pi, Rn();
      };
      (Y = k.querySelector("#kl-hero-zoomin")) == null || Y.addEventListener("click", () => {
        const { cx: _, cy: q } = us();
        zi(_, q, 1.25);
      }), (H = k.querySelector("#kl-hero-zoomout")) == null || H.addEventListener("click", () => {
        const { cx: _, cy: q } = us();
        zi(_, q, 0.8);
      });
      const qf = (_, q) => {
        const G = cs();
        if (!G) return;
        const j = b.getBoundingClientRect(), ne = Mb(_, q, { left: j.left, top: j.top, right: j.right, bottom: j.bottom }, { left: G.left, top: G.top, width: G.width, height: G.height }, bt, x.width);
        Pr = ne.panX, $r = ne.panY, x.style.transition = Pi, Rn();
      };
      let Di = !1;
      const Sc = (_, q) => {
        const G = ft.getBoundingClientRect(), { ix: j, iy: ne } = Cb(_ - G.left, q - G.top, G.width, G.height, x.width, x.height);
        qf(j, ne);
      };
      ft.addEventListener("pointerdown", (_) => {
        Di = !0;
        try {
          ft.setPointerCapture(_.pointerId);
        } catch {
        }
        Sc(_.clientX, _.clientY), _.preventDefault(), _.stopPropagation();
      }), ft.addEventListener("pointermove", (_) => {
        Di && (Sc(_.clientX, _.clientY), _.preventDefault());
      });
      const Ec = (_) => {
        if (Di) {
          Di = !1;
          try {
            ft.releasePointerCapture(_.pointerId);
          } catch {
          }
        }
      };
      ft.addEventListener("pointerup", Ec), ft.addEventListener("pointercancel", Ec), b.addEventListener("wheel", (_) => {
        V !== "crop" && (_.preventDefault(), zi(_.clientX, _.clientY, wb(_.deltaY)));
      }, { passive: !1 }), b.addEventListener("dblclick", () => {
        bt = 1, x.style.transition = Pi, Rn();
      });
      let Wf = R.shapes.reduce((_, q) => q.type === "count" ? Math.max(_, q.n) : _, 0), zr = !1, Et = 0, Ct = 0, sn = [], An = !1, Cc = 0, Mc = 0, Rc = 0, Ac = 0, Tn = 0;
      const Tc = () => {
        An = !1, Tn && (cancelAnimationFrame(Tn), Tn = 0), Rn(), x.style.cursor = $i();
      };
      let Nt = null, ai = { x: 0, y: 0 }, kt = null;
      const Hf = () => Math.max(14, R.computeFontSize() * 0.6), Lc = (_, q) => {
        for (let G = R.shapes.length - 1; G >= 0; G--) {
          const j = R.shapes[G];
          if (j.type !== "text") continue;
          const ne = R.textBounds(j);
          if (!ne) continue;
          const qe = Hf();
          if (_ >= ne.x + ne.w - qe && _ <= ne.x + ne.w + qe && q >= ne.y + ne.h - qe && q <= ne.y + ne.h + qe)
            return { shape: j, mode: "resize" };
          const Ue = 6;
          if (_ >= ne.x - Ue && _ <= ne.x + ne.w + Ue && q >= ne.y - Ue && q <= ne.y + ne.h + Ue)
            return { shape: j, mode: "move" };
        }
        return null;
      };
      let Ze = null;
      const _c = (_) => _ === "nw" || _ === "se" ? "nwse-resize" : _ === "ne" || _ === "sw" ? "nesw-resize" : "move", jf = (_, q, G) => {
        const j = document.createElement("input"), ne = Oi(), qe = _.size ?? R.computeFontSize();
        j.value = _.text, j.style.cssText = `position:fixed;left:${q}px;top:${G}px;padding:0;margin:0;line-height:1;box-sizing:content-box;background:rgba(255,255,255,.92);border:0;color:${_.color};font-size:${Math.max(6, qe * ne)}px;font-family:sans-serif;font-weight:700;outline:1px dashed ${_.color};z-index:2147483647;min-width:120px;`, document.body.appendChild(j), Fe = j, requestAnimationFrame(() => {
          document.body.contains(j) && (j.focus(), j.select());
        }), j.addEventListener("blur", () => {
          Fe = null;
          const Ue = j.value.trim();
          Ue && Ue !== _.text && (Wt(_), X((Pt) => {
            Pt.text = Ue;
          })), Xe(j);
        }, { once: !0 }), j.addEventListener("keydown", (Ue) => {
          Ue.key === "Enter" && j.blur(), Ue.key === "Escape" && (j.value = _.text, j.blur()), Ue.stopPropagation();
        });
      };
      x.addEventListener("dblclick", (_) => {
        if (V !== "select") return;
        const q = R.hitShape(fr(_).x, fr(_).y);
        q && q.type === "text" && (_.stopPropagation(), jf(q, _.clientX, _.clientY));
      });
      const Ic = (_) => {
        An = !0, Cc = _.clientX, Mc = _.clientY, Rc = Pr, Ac = $r, x.style.transition = "none", x.style.cursor = "grabbing";
        try {
          x.setPointerCapture(_.pointerId);
        } catch {
        }
        _.preventDefault();
      };
      x.addEventListener("pointerdown", (_) => {
        if (bt > 1 && (_.shiftKey || _.button === 1)) {
          Ic(_);
          return;
        }
        const q = fr(_);
        if (Et = q.x, Ct = q.y, V === "select") {
          R.uiScale = 1 / Oi();
          const G = R.hitHandle(q.x, q.y), j = G ? R.selected : R.hitShape(q.x, q.y);
          if (!j) {
            Wt(null), bt > 1 && Ic(_);
            return;
          }
          j !== R.selected && Wt(j);
          const ne = R.shapeBounds(j) || { x: q.x, y: q.y, w: 0, h: 0 };
          Ze = { shape: j, orig: $a(j), bounds: ne, mode: G ? "resize" : "move", handle: G, grabX: q.x, grabY: q.y, snap: Jn(m), moved: !1 };
          const qe = j.color;
          qe && (J = qe, wc(k.querySelector(`[data-color="${qe}"]`)));
          try {
            x.setPointerCapture(_.pointerId);
          } catch {
          }
          x.style.cursor = G ? _c(G) : "move", _.preventDefault();
          return;
        }
        if (V === "crop") {
          zr = !0;
          try {
            x.setPointerCapture(_.pointerId);
          } catch {
          }
          ai = { x: _.clientX, y: _.clientY }, Nt = document.createElement("div"), Nt.style.cssText = "position:absolute;border:2px dashed #6366f1;background:rgba(99,102,241,.14);pointer-events:none;z-index:6;left:0;top:0;width:0;height:0;", b.appendChild(Nt);
          return;
        }
        if (V === "text") {
          const G = Lc(q.x, q.y);
          if (G) {
            Lr(m), kt = { shape: G.shape, mode: G.mode, grabX: q.x, grabY: q.y, origX: G.shape.x, origY: G.shape.y, origSize: G.shape.size ?? R.computeFontSize() };
            try {
              x.setPointerCapture(_.pointerId);
            } catch {
            }
            x.style.cursor = G.mode === "resize" ? "nwse-resize" : "move", _.preventDefault();
            return;
          }
          const j = document.createElement("input"), ne = Ee === "none" ? "none" : `0 0 2px ${Ee}, 0 0 2px ${Ee}`, qe = Oi(), Ue = Math.max(6, de * qe), Pt = de, Dr = Ee;
          j.style.cssText = `position:fixed;left:${_.clientX}px;top:${_.clientY}px;padding:0;margin:0;line-height:1;box-sizing:content-box;background:transparent;border:0;color:${J};font-size:${Ue}px;font-family:sans-serif;font-weight:700;text-shadow:${ne};outline:1px dashed ${J};z-index:2147483647;min-width:80px;`, document.body.appendChild(j), Fe = j, requestAnimationFrame(() => {
            document.body.contains(j) && j.focus();
          }), j.addEventListener("blur", () => {
            Fe = null, j.value.trim() && (Lr(m), R.addShape({ type: "text", color: J, x: Et, y: Ct, text: j.value.trim(), size: Pt, outline: Dr }), yt()), Xe(j);
          }, { once: !0 }), j.addEventListener("keydown", (Ln) => {
            Ln.key === "Enter" && j.blur(), Ln.key === "Escape" && (j.value = "", j.blur()), Ln.stopPropagation();
          });
          return;
        }
        if (V === "count") {
          Lr(m), R.addShape({ type: "count", color: J, x: q.x, y: q.y, n: ++Wf }), yt();
          return;
        }
        zr = !0;
        try {
          x.setPointerCapture(_.pointerId);
        } catch {
        }
        V === "pen" && (sn = [q]);
      }), x.addEventListener("pointermove", (_) => {
        if (An) {
          Pr = Rc + (_.clientX - Cc), $r = Ac + (_.clientY - Mc), Tn || (Tn = requestAnimationFrame(() => {
            Tn = 0, An && (Rn(), x.style.cursor = "grabbing");
          }));
          return;
        }
        if (Ze) {
          const j = fr(_);
          if (!Ze.moved) {
            if (Math.hypot(j.x - Ze.grabX, j.y - Ze.grabY) < 2) return;
            Ze.moved = !0, Uo(m, Ze.snap);
          }
          Ze.mode === "move" ? vy(Ze.shape, Ze.orig, j.x - Ze.grabX, j.y - Ze.grabY) : Ze.handle && wy(Ze.shape, Ze.orig, Ze.bounds, Ze.handle, j.x, j.y), R.redraw();
          return;
        }
        if (V === "select") {
          const j = fr(_);
          R.uiScale = 1 / Oi();
          const ne = R.hitHandle(j.x, j.y);
          x.style.cursor = ne ? _c(ne) : R.hitShape(j.x, j.y) ? "move" : "default";
          return;
        }
        if (kt) {
          const j = fr(_);
          kt.mode === "move" ? (kt.shape.x = kt.origX + (j.x - kt.grabX), kt.shape.y = kt.origY + (j.y - kt.grabY)) : kt.shape.size = Math.max(10, Math.min(240, kt.origSize + (j.y - kt.grabY))), R.redraw();
          return;
        }
        if (V === "text" && !zr) {
          const j = fr(_), ne = Lc(j.x, j.y);
          x.style.cursor = ne ? ne.mode === "resize" ? "nwse-resize" : "move" : "crosshair";
        }
        if (!zr) return;
        if (V === "pen") {
          sn.push(fr(_)), sn.length > 1 && R.drawPreview({ type: "pen", color: J, points: sn, sw: R.strokeScale });
          return;
        }
        if (V === "crop" && Nt) {
          const j = b.getBoundingClientRect(), ne = Math.min(ai.x, _.clientX), qe = Math.min(ai.y, _.clientY), Ue = Math.max(ai.x, _.clientX), Pt = Math.max(ai.y, _.clientY);
          Nt.style.left = ne - j.left + "px", Nt.style.top = qe - j.top + "px", Nt.style.width = Ue - ne + "px", Nt.style.height = Pt - qe + "px";
          return;
        }
        const q = fr(_), G = Ff(V, Et, Ct, q.x, q.y, J);
        G && R.drawPreview(G);
      }), x.addEventListener("pointerup", (_) => {
        if (An) {
          Tc();
          try {
            x.releasePointerCapture(_.pointerId);
          } catch {
          }
          return;
        }
        if (Ze) {
          const Pt = Ze.moved;
          Ze = null;
          try {
            x.releasePointerCapture(_.pointerId);
          } catch {
          }
          x.style.cursor = "default", R.redraw(), Pt && yt();
          return;
        }
        if (kt) {
          kt = null;
          try {
            x.releasePointerCapture(_.pointerId);
          } catch {
          }
          x.style.cursor = "crosshair", R.redraw(), yt();
          return;
        }
        if (!zr) return;
        zr = !1;
        try {
          x.releasePointerCapture(_.pointerId);
        } catch {
        }
        const q = fr(_);
        if (V === "crop") {
          Nt && (Xe(Nt), Nt = null);
          const Pt = Math.max(0, Math.min(Et, q.x)), Dr = Math.max(0, Math.min(Ct, q.y)), Ln = Math.abs(q.x - Et), Nc = Math.abs(q.y - Ct);
          Ln > 4 && Nc > 4 && Of(m, Pt, Dr, Ln, Nc);
          return;
        }
        const G = V === "pixelate" && Math.abs(q.x - Et) > 4 && Math.abs(q.y - Ct) > 4, j = Math.abs(q.x - Et) > 3 || Math.abs(q.y - Ct) > 3, ne = (V === "line" || V === "rect" || V === "circle" || V === "arrow") && j;
        (V === "pen" && sn.length > 1 || ne || G) && Lr(m);
        const Ue = R.strokeScale;
        V === "pen" && sn.length > 1 ? R.addShape({ type: "pen", color: J, points: sn, sw: Ue }) : ne && V === "line" ? R.addShape({ type: "line", color: J, x1: Et, y1: Ct, x2: q.x, y2: q.y, sw: Ue }) : ne && V === "rect" ? R.addShape({ type: "rect", color: J, x: Math.min(Et, q.x), y: Math.min(Ct, q.y), w: Math.abs(q.x - Et), h: Math.abs(q.y - Ct), sw: Ue }) : ne && V === "circle" ? R.addShape({ type: "circle", color: J, x: (Et + q.x) / 2, y: (Ct + q.y) / 2, rx: Math.abs(q.x - Et) / 2, ry: Math.abs(q.y - Ct) / 2, sw: Ue }) : ne && V === "arrow" ? R.addShape({ type: "arrow", color: J, x1: Et, y1: Ct, x2: q.x, y2: q.y, sw: Ue }) : G && R.addShape({ type: "pixelate", x: Math.min(Et, q.x), y: Math.min(Ct, q.y), w: Math.abs(q.x - Et), h: Math.abs(q.y - Ct) }), yt();
      }), x.addEventListener("pointercancel", (_) => {
        try {
          x.releasePointerCapture(_.pointerId);
        } catch {
        }
        if (Nt && (Xe(Nt), Nt = null), An && Tc(), kt && (kt = null, x.style.cursor = "crosshair", R.redraw(), yt()), Ze) {
          const q = Ze.moved;
          Ze = null, R.redraw(), q && yt();
        }
        zr && (zr = !1, R.redraw());
      });
      const Oc = { v: "select", p: "pen", l: "line", r: "rect", o: "circle", a: "arrow", t: "text", c: "count", b: "pixelate", k: "crop" };
      Ar = (_) => {
        if (!document.body.contains(o)) {
          oi();
          return;
        }
        if (Fe && document.body.contains(Fe)) return;
        const q = typeof _.composedPath == "function" && _.composedPath()[0] || _.target;
        if (q && (q.tagName === "INPUT" || q.tagName === "TEXTAREA" || q.tagName === "SELECT" || q.isContentEditable)) return;
        if ((_.metaKey || _.ctrlKey) && (_.shiftKey && _.key.toLowerCase() === "z" || !_.shiftKey && _.key.toLowerCase() === "y")) {
          _.preventDefault(), Ll(m);
          return;
        }
        if ((_.metaKey || _.ctrlKey) && _.key.toLowerCase() === "z") {
          _.preventDefault(), Tl(m);
          return;
        }
        if (_.metaKey || _.ctrlKey || _.altKey) return;
        if (R.selected && (_.key === "Delete" || _.key === "Backspace")) {
          _.preventDefault();
          const j = R.selected, ne = R.shapes.indexOf(j);
          ne >= 0 && (Lr(m), R.shapes.splice(ne, 1), Wt(null), yt());
          return;
        }
        if (R.selected && _.key === "Escape") {
          _.preventDefault(), Wt(null);
          return;
        }
        const G = _.key.toLowerCase();
        if (G === "z") {
          if (_.preventDefault(), bt > 1) Bf();
          else {
            const { cx: j, cy: ne } = us();
            zi(j, ne, 2);
          }
          return;
        }
        Oc[G] && (_.preventDefault(), pe(Oc[G]));
      }, document.addEventListener("keydown", Ar, { capture: !0 });
    }
  }
  function $f(m) {
    const b = c[m], k = new Image();
    k.onload = () => {
      const M = document.createElement("canvas");
      M.width = k.naturalWidth, M.height = k.naturalHeight;
      const x = new za(M, b);
      x.redraw();
      const R = document.createElement("div");
      R.style.cssText = "position:fixed;inset:0;background:#000;z-index:2147483647;display:flex;flex-direction:column;pointer-events:all;";
      const L = document.createElement("div");
      L.className = "kl-edtb", L.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px;background:#1e1e2e;flex-wrap:wrap;", L.innerHTML = `
        <button data-tool="rect" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">${te("square", { size: 14 })} Rect</button>
        <button data-tool="arrow" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">↗ Arrow</button>
        <button data-tool="text" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">T Text</button>
        <button data-tool="pen" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">${te("pencil", { size: 14 })} Pen</button>
        <button data-color="#ef4444" style="background:#ef4444;width:24px;height:24px;border:none;border-radius:50%;cursor:pointer;"></button>
        <button data-color="#f97316" style="background:#f97316;width:24px;height:24px;border:none;border-radius:50%;cursor:pointer;"></button>
        <button data-color="#16a34a" style="background:#16a34a;width:24px;height:24px;border:none;border-radius:50%;cursor:pointer;"></button>
        <button data-color="#3b82f6" style="background:#3b82f6;width:24px;height:24px;border:none;border-radius:50%;cursor:pointer;"></button>
        <button data-color="#ffffff" style="background:#ffffff;width:24px;height:24px;border:none;border-radius:50%;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.35);"></button>
        <button data-color="#111827" style="background:#111827;width:24px;height:24px;border:none;border-radius:50%;cursor:pointer;border:1px solid #555;"></button>
        <span style="position:relative;display:inline-flex;">
          <button id="klavity-color-custom" title="Custom colour" aria-label="Choose a custom colour" style="width:24px;height:24px;border:none;border-radius:50%;cursor:pointer;background:conic-gradient(from 0deg,#ef4444,#f59e0b,#facc15,#16a34a,#3b82f6,#a855f7,#ef4444);"></button>
          <input type="color" id="klavity-color-input" value="#ef4444" aria-label="Custom colour value" tabindex="-1" style="position:absolute;left:0;bottom:-2px;width:1px;height:1px;opacity:0;border:0;padding:0;margin:0;pointer-events:none;">
        </span>
        <span style="display:inline-flex;align-items:center;gap:4px;margin-left:6px;">
          <button id="klavity-zoom-out" class="kl-zb" title="Zoom out" aria-label="Zoom out">−</button>
          <span id="klavity-zoom-pct" style="min-width:46px;text-align:center;color:#a6adc8;font-size:12px;font-variant-numeric:tabular-nums;">100%</span>
          <button id="klavity-zoom-in" class="kl-zb" title="Zoom in" aria-label="Zoom in">+</button>
          <button id="klavity-fit-width" class="kl-zb" title="Fit to width (best for tall pages)" style="font-size:11.5px;">Fit&nbsp;W</button>
          <button id="klavity-fit-page" class="kl-zb" title="Fit the whole page" style="font-size:11.5px;">Fit&nbsp;page</button>
        </span>
        <button id="klavity-undo" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;margin-left:auto;">↩ Undo</button>
        <button id="klavity-clear-ann" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">${te("trash-2", { size: 14 })} Clear</button>
        <button id="klavity-save-ann" style="padding:6px 10px;background:#89b4fa;color:#1e1e2e;border:none;border-radius:4px;cursor:pointer;font-weight:700;">${te("check", { label: "Save", size: 14 })} Save</button>
        <button id="klavity-cancel-ann" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">${te("x", { size: 14 })}</button>
      `, M.style.cssText = "cursor:crosshair;display:block;margin:12px auto;touch-action:none;background:#fff;border-radius:4px;outline:1px solid rgba(255,255,255,.12);outline-offset:-1px;box-shadow:0 12px 44px rgba(0,0,0,.55);";
      const N = document.createElement("div");
      N.style.cssText = "flex:1;min-height:0;overflow:auto;display:block;box-shadow:inset 0 1px 0 rgba(255,255,255,.04);", N.appendChild(M);
      const I = document.createElement("style");
      I.textContent = ".kl-edtb button{transition:transform .15s cubic-bezier(.34,1.56,.64,1),background .15s ease;will-change:transform;}.kl-edtb button:hover{transform:translateY(-1px) scale(1.02);background:#45475a;}.kl-edtb button[data-color]:hover{transform:scale(1.14);background:initial;}.kl-edtb button:active{transform:scale(.96);}.kl-edtb button:focus-visible{outline:2px solid #89b4fa;outline-offset:2px;}.kl-edtb .kl-zb{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 9px;background:#313244;color:#cdd6f4;border:none;border-radius:8px;cursor:pointer;font-size:15px;font-weight:600;line-height:1;}.kl-edtb .kl-zb:hover{background:#45475a;}@media (prefers-reduced-motion:reduce){.kl-edtb button{transition:none;}.kl-edtb button:hover,.kl-edtb button:active,.kl-edtb button[data-color]:hover{transform:none;}}", R.append(I, L, N), s.appendChild(R), oi();
      let z = 1;
      const B = (X) => Math.max(0.05, Math.min(5, X || 1));
      function U(X) {
        z = B(X), M.style.width = Math.round(M.width * z) + "px", M.style.height = Math.round(M.height * z) + "px";
        const oe = L.querySelector("#klavity-zoom-pct");
        oe && (oe.textContent = Math.round(z * 100) + "%");
      }
      const Y = () => Math.max(1, N.clientWidth - 24) / M.width, H = () => Math.min(Math.max(1, N.clientWidth - 24) / M.width, Math.max(1, N.clientHeight - 24) / M.height), K = M.height / M.width > Math.max(1, N.clientHeight) / Math.max(1, N.clientWidth);
      U(K ? Y() : H()), L.querySelector("#klavity-zoom-in").addEventListener("click", () => U(z * 1.25)), L.querySelector("#klavity-zoom-out").addEventListener("click", () => U(z / 1.25)), L.querySelector("#klavity-fit-width").addEventListener("click", () => U(Y())), L.querySelector("#klavity-fit-page").addEventListener("click", () => U(H()));
      let V = "arrow", J = "#ef4444", de = !1, Ee = [], Fe = 0, ht = 0;
      function Ot(X) {
        V = X, L.querySelectorAll("[data-tool]").forEach((oe) => {
          const pe = oe.dataset.tool === X;
          oe.style.background = pe ? "#585b70" : "#313244", oe.style.outline = pe ? "2px solid #89b4fa" : "none";
        });
      }
      L.querySelectorAll("[data-tool]").forEach((X) => X.addEventListener("click", () => Ot(X.dataset.tool))), L.querySelectorAll("[data-color]").forEach((X) => X.addEventListener("click", () => {
        J = X.dataset.color;
      }));
      {
        const X = L.querySelector("#klavity-color-custom"), oe = L.querySelector("#klavity-color-input");
        if (X && oe) {
          X.addEventListener("click", () => oe.click());
          const pe = () => {
            X.style.background = oe.value, J = oe.value;
          };
          oe.addEventListener("input", pe), oe.addEventListener("change", pe);
        }
      }
      L.querySelector("#klavity-undo").addEventListener("click", () => x.undo()), L.querySelector("#klavity-clear-ann").addEventListener("click", () => x.clearAll());
      const nr = { p: "pen", r: "rect", c: "circle", a: "arrow", t: "text" };
      function on(X) {
        const oe = X.target;
        if (oe && (oe.tagName === "INPUT" || oe.tagName === "TEXTAREA" || oe.isContentEditable)) return;
        if (X.key === "Escape") {
          X.stopPropagation(), yt();
          return;
        }
        if ((X.metaKey || X.ctrlKey) && X.key.toLowerCase() === "z") {
          X.preventDefault(), x.undo();
          return;
        }
        if (X.metaKey || X.ctrlKey || X.altKey) return;
        const pe = X.key.toLowerCase();
        nr[pe] ? (X.preventDefault(), Ot(nr[pe])) : pe === "u" && (X.preventDefault(), x.undo());
      }
      function yt() {
        document.removeEventListener("keydown", on, { capture: !0 }), Xe(R), pc();
      }
      document.addEventListener("keydown", on, { capture: !0 }), Ot(V), L.querySelector("#klavity-save-ann").addEventListener("click", async () => {
        Lr(m), x.shapes.length ? le[m] = { w: M.width, h: M.height, shapes: x.shapes.map((X) => ({ ...X })) } : delete le[m], Gr(m), yt(), Me();
      }), L.querySelector("#klavity-cancel-ann").addEventListener("click", () => yt());
      function Wt(X) {
        const oe = M.getBoundingClientRect();
        return { x: (X.clientX - oe.left) / oe.width * M.width, y: (X.clientY - oe.top) / oe.height * M.height };
      }
      M.addEventListener("pointerdown", (X) => {
        de = !0;
        const oe = Wt(X);
        if ({ x: Fe, y: ht } = oe, V === "pen" && (Ee = [oe]), V === "text") {
          de = !1;
          const pe = document.createElement("input");
          pe.style.cssText = `position:fixed;left:${X.clientX}px;top:${X.clientY}px;background:transparent;border:1px dashed ${J};color:${J};font-size:16px;outline:none;z-index:9999999;min-width:80px;`, document.body.appendChild(pe), requestAnimationFrame(() => {
            document.body.contains(pe) && pe.focus();
          }), pe.addEventListener("blur", () => {
            pe.value.trim() && x.addShape({ type: "text", color: J, x: Fe, y: ht, text: pe.value.trim() }), Xe(pe);
          }, { once: !0 }), pe.addEventListener("keydown", (Oe) => {
            Oe.key === "Enter" && pe.blur(), Oe.stopPropagation();
          });
        }
      }), M.addEventListener("pointermove", (X) => {
        de && V === "pen" && Ee.push(Wt(X));
      }), M.addEventListener("pointerup", (X) => {
        if (!de) return;
        de = !1;
        const oe = Wt(X);
        V === "pen" && Ee.length > 1 ? x.addShape({ type: "pen", color: J, points: Ee }) : V === "rect" ? x.addShape({ type: "rect", color: J, x: Math.min(Fe, oe.x), y: Math.min(ht, oe.y), w: Math.abs(oe.x - Fe), h: Math.abs(oe.y - ht) }) : V === "circle" ? x.addShape({ type: "circle", color: J, x: (Fe + oe.x) / 2, y: (ht + oe.y) / 2, rx: Math.abs(oe.x - Fe) / 2, ry: Math.abs(oe.y - ht) / 2 }) : V === "arrow" && x.addShape({ type: "arrow", color: J, x1: Fe, y1: ht, x2: oe.x, y2: oe.y });
      });
    }, k.src = b;
  }
  function zf(m, b) {
    const k = document.createElement("div");
    k.style.cssText = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:all;";
    const M = document.createElement("div");
    M.className = "klavity-sent";
    const x = document.createElement("div");
    x.className = "kl-sent-check", x.innerHTML = te("check", { label: "Sent", size: 22 }), M.appendChild(x);
    const R = document.createElement("h2");
    R.textContent = "Report sent", M.appendChild(R);
    const L = document.createElement("p");
    if (L.textContent = n.thankYou || "We filed it and emailed you a copy.", M.appendChild(L), m) {
      const N = document.createElement("div");
      N.className = "klavity-ref";
      const I = document.createElement("span");
      I.textContent = "Filed as";
      const z = document.createElement("code");
      z.textContent = xs(m, b), N.append(I, z);
      const B = Ss(b);
      if (B) {
        const U = document.createElement("a");
        U.href = B, U.target = "_blank", U.rel = "noopener", U.textContent = "Open in Klavity", N.appendChild(U);
      }
      M.appendChild(N);
    }
    k.appendChild(M), Xe(Jr), s.appendChild(k), Jl(M, Qh);
  }
  function Df(m, b, k) {
    const { copy: M, onLead: x } = k;
    ue.innerHTML = "";
    const R = document.createElement("div");
    R.className = "klavity-success";
    const L = document.createElement("h2");
    if (L.innerHTML = M.headline, R.appendChild(L), M.body) {
      const I = document.createElement("p");
      I.textContent = M.body, R.appendChild(I);
    }
    if (m) {
      const I = document.createElement("div");
      I.className = "klavity-ref";
      const z = document.createElement("span");
      z.textContent = "Filed as";
      const B = document.createElement("code");
      B.textContent = xs(m, b), I.append(z, B);
      const U = Ss(b);
      if (U) {
        const Y = document.createElement("a");
        Y.href = U, Y.target = "_blank", Y.rel = "noopener", Y.textContent = "Open in Klavity", I.appendChild(Y);
      }
      R.appendChild(I);
    }
    const N = () => Jl(ue, ef);
    if (M.showEmail) {
      const I = document.createElement("div");
      I.className = "klavity-lead";
      const z = document.createElement("input");
      z.type = "email", z.placeholder = "you@company.com";
      const B = document.createElement("button"), U = M.emailLabel;
      B.textContent = U;
      const Y = document.createElement("div");
      Y.className = "klavity-lead-err", Y.setAttribute("role", "alert"), Y.style.display = "none";
      const H = async () => {
        const K = z.value.trim();
        if (!K || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(K)) {
          Y.textContent = "Please enter a valid email so we can reach you.", Y.style.display = "block", z.focus();
          return;
        }
        B.disabled = !0, B.textContent = "Saving…", Y.style.display = "none";
        try {
          x && await x(m, K);
        } catch (J) {
          try {
            console.warn("[Klavity] lead capture failed:", (J == null ? void 0 : J.message) || J);
          } catch {
          }
          Y.textContent = "Couldn't save your email — please try again.", Y.style.display = "block", B.disabled = !1, B.textContent = "Retry", z.focus();
          return;
        }
        const V = document.createElement("div");
        V.className = "klavity-thanks", V.textContent = "Thanks — we'll be in touch.", Xe(Y), I.replaceWith(V), M.showCta || N();
      };
      B.addEventListener("click", H), z.addEventListener("keydown", (K) => {
        K.key === "Enter" && H();
      }), I.append(z, B), R.appendChild(I), R.appendChild(Y);
    }
    if (M.showCta && M.ctaUrl) {
      const I = document.createElement("a");
      I.className = "klavity-cta", I.href = M.ctaUrl, I.target = "_blank", I.rel = "noopener", I.textContent = M.ctaText, R.appendChild(I);
    }
    if (ue.appendChild(R), !n.whiteLabel) {
      const I = document.createElement("div");
      I.className = "klavity-pb";
      const z = document.createElement("a");
      z.href = Ip("https://klavity.in", {
        campaign: "powered_by",
        medium: n.attributionMedium,
        ref: n.projectId
      }), z.target = "_blank", z.rel = "noopener", z.textContent = "Klavity", I.append("Powered by ", z), ue.appendChild(I);
    }
    !M.showEmail && !M.showCta && N();
  }
  if (ie.length && (be = ie.length - 1, xn()), W.length) {
    if (be == null) {
      for (let m = W.length - 1; m >= 0; m--)
        if (an(W[m]) === "video") {
          Ve = m;
          break;
        }
    }
    Ri(), Me();
  }
  if (t.autoCaptureOnOpen) {
    let m = 0;
    try {
      m = document.getElementsByTagName("*").length;
    } catch {
      m = 0;
    }
    const b = m <= v;
    if (b || uu(t) === "screen") {
      if (l = !0, Me(), uu(t) === "screen")
        return (async () => {
          const x = await ni({ viewport: !0, onOpen: !0 });
          if (x.ok) {
            l = !1, Me();
            return;
          }
          if (x.declined) {
            l = !1, vr({ immediate: !0, reason: "discard" });
            return;
          }
          if (c.length) {
            l = !1, Me();
            return;
          }
          if (!b) {
            y = !0, l = !1, Me();
            return;
          }
          if (l = !0, Me(), t.onCaptureViewport) {
            lc(null).catch(() => {
              l = !1, Me();
            });
            return;
          }
          t.onCaptureFull().then((R) => {
            const { dataUrl: L, quality: N, suggestSharp: I, blank: z } = Jt(R);
            if (l = !1, z && c.length === 0) {
              Mi();
              return;
            }
            Xt(L, N, void 0, !0, !!I), dr(nn);
          }).catch(() => {
            l = !1, Me();
          });
        })(), Pl;
      const k = () => {
        if (t.onCaptureViewport) {
          lc(null).catch(() => {
            l = !1, Me();
          });
          return;
        }
        t.onCaptureFull().then((x) => {
          const { dataUrl: R, quality: L, suggestSharp: N, blank: I } = Jt(x);
          if (l = !1, I && c.length === 0) {
            Mi();
            return;
          }
          Xt(R, L, void 0, !0, !!N), dr(nn);
        }).catch(() => {
          l = !1, Me();
        });
      }, M = window.requestIdleCallback;
      typeof M == "function" ? M(() => k(), { timeout: 1200 }) : requestAnimationFrame(() => setTimeout(k, 0));
    } else
      y = !0, Me();
  }
  return Pl;
}
function Kb(e, t) {
  const r = document.createElement("div");
  r.style.cssText = "position:fixed;inset:0;cursor:crosshair;z-index:2147483646;user-select:none;", r.setAttribute("data-klavity-region-overlay", ""), document.body.appendChild(r);
  const n = document.createElement("div");
  n.textContent = "Drag to select an area · Esc to cancel", n.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);color:#fff;font-family:system-ui;font-size:14px;background:rgba(0,0,0,.7);padding:8px 16px;border-radius:6px;pointer-events:none;z-index:2147483647;", document.body.appendChild(n);
  let i = 0, o = 0, s = !1;
  function c() {
    document.removeEventListener("keydown", l, { capture: !0 }), Xe(r), Xe(n);
  }
  function l(u) {
    u.key === "Escape" && (u.stopPropagation(), c(), t());
  }
  document.addEventListener("keydown", l, { capture: !0 }), r.addEventListener("pointerdown", (u) => {
    s = !0, i = u.clientX, o = u.clientY, Xe(n);
  }), r.addEventListener("pointermove", (u) => {
    if (!s) return;
    const a = Math.min(u.clientX, i), h = Math.min(u.clientY, o), d = Math.abs(u.clientX - i), p = Math.abs(u.clientY - o);
    r.style.background = `
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) 0 0/${a}px 100%,
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) ${a + d}px 0/calc(100% - ${a + d}px) 100%,
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) ${a}px 0/${d}px ${h}px,
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) ${a}px ${h + p}px/${d}px calc(100% - ${h + p}px)
    `, r.style.backgroundRepeat = "no-repeat";
  }), r.addEventListener("pointerup", (u) => {
    if (!s) return;
    s = !1;
    const a = Math.abs(u.clientX - i), h = Math.abs(u.clientY - o);
    if (a < 8 || h < 8) {
      c(), t();
      return;
    }
    const d = { x: Math.min(u.clientX, i), y: Math.min(u.clientY, o), w: a, h };
    c(), e(d);
  });
}
const Xb = 2e4;
async function du(e) {
  if (e.type === "image/heic" || e.type === "image/heif" || e.name.endsWith(".heic") || e.name.endsWith(".heif")) {
    let t;
    try {
      const r = await Promise.race([
        (async () => {
          const n = (await import("./heic2any-D6xzzX7R.js").then((i) => i.h)).default;
          return await n({ blob: e, toType: "image/jpeg", quality: 0.85 });
        })(),
        new Promise((n, i) => {
          t = setTimeout(() => i(new Error("heic-convert-timeout")), Xb);
        })
      ]);
      return pu(r);
    } catch {
    } finally {
      t && clearTimeout(t);
    }
  }
  return pu(e);
}
const Gb = 3e4;
function pu(e) {
  return new Promise((t, r) => {
    const n = new FileReader();
    let i = !1;
    const o = setTimeout(() => {
      if (!i) {
        i = !0;
        try {
          n.abort();
        } catch {
        }
        r(new Error("file read timed out"));
      }
    }, Gb), s = (c) => {
      i || (i = !0, clearTimeout(o), c());
    };
    n.onload = () => s(() => t(n.result)), n.onerror = () => s(() => r(n.error || new Error("file read failed"))), n.onabort = () => s(() => r(n.error || new Error("file read aborted")));
    try {
      n.readAsDataURL(e);
    } catch (c) {
      s(() => r(c instanceof Error ? c : new Error("file read failed")));
    }
  });
}
const Jb = {
  frustrated: { accent: "#e8849a", mark: "vein", label: "Frustrated" },
  confused: { accent: "#e8a24a", mark: "q", label: "Confused" },
  satisfied: { accent: "#7fd1c4", mark: "check", label: "Satisfied" },
  delighted: { accent: "#9fd6a0", mark: "spark", label: "Delighted" },
  neutral: { accent: "#8a8276", mark: "dots", label: "Neutral" },
  inspired: { accent: "#8b8bf5", mark: "bulb", label: "Inspired" },
  alarmed: { accent: "#ef6b6b", mark: "bang", label: "Alarmed" }
};
function Zb(e) {
  const t = (e || "").trim().split(/\s+/).filter(Boolean);
  return t.length === 0 ? "?" : t.length === 1 ? t[0].slice(0, 2).toUpperCase() : (t[0][0] + t[t.length - 1][0]).toUpperCase();
}
function Qb(e) {
  switch (e) {
    case "vein":
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3 L8 6 M11 3 L14 6 M21 11 L18 8 M21 11 L18 14 M13 21 L16 18 M13 21 L10 18 M3 13 L6 16 M3 13 L6 10"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>';
    case "spark":
      return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z"/><path d="M5.5 13c.3 1.9 1.3 2.9 3.2 3.2-1.9.3-2.9 1.3-3.2 3.2-.3-1.9-1.3-2.9-3.2-3.2 1.9-.3 2.9-1.3 3.2-3.2Z" opacity=".85"/></svg>';
    case "bulb":
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17.5h6M9.5 20.5h5"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z"/><path d="M10 9.5c.4-1 1-1.5 2-1.5" opacity=".7"/></svg>';
    case "check":
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4 10-11"/></svg>';
    case "dots":
      return '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2.3"/><circle cx="12" cy="12" r="2.3"/><circle cx="19" cy="12" r="2.3"/></svg>';
    case "bang":
      return '<span class="ksim-glyph">!</span>';
    case "q":
      return '<span class="ksim-glyph">?</span>';
  }
}
const ek = {
  vein: "ksim-m-vein",
  spark: "ksim-m-spark",
  bulb: "ksim-m-bulb",
  bang: "ksim-m-bang",
  q: "ksim-m-q",
  dots: "ksim-m-dots",
  check: "ksim-m-check"
};
function ln(e) {
  return String(e).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function tk(e) {
  const {
    name: t,
    photoUrl: r,
    color: n = "#6f6cf2",
    emotion: i = "none",
    size: o = 58,
    eyes: s = !0,
    legs: c = !0,
    animate: l = !0,
    className: u = ""
  } = e, a = ln(e.initials || Zb(t)), h = i !== "none" ? Jb[i] : null, d = h ? `<span class="ksim-mark ${l ? ek[h.mark] : ""}" style="color:${ln(h.accent)}">${Qb(h.mark)}</span>` : "", g = r ? `<span class="ksim-head ksim-photo"><img src="${ln(r)}" alt="${ln(t)}" loading="lazy" onerror="this.style.display='none';this.parentNode.classList.add('ksim-fallback')"><span class="ksim-ini">${a}</span></span>` : `<span class="ksim-head ksim-mono"><span class="ksim-ini">${a}</span>${s ? '<span class="ksim-eyes"><i></i><i></i></span>' : ""}</span>`, f = c ? '<span class="ksim-legs"><i></i><i></i></span>' : "", y = ["ksim", l ? "is-animated" : "", u].filter(Boolean).join(" "), C = `--ksim-persona:${ln(n)};--ksim-size:${o}px;` + (h ? `--ksim-accent:${ln(h.accent)};` : "");
  return `<span class="${y}" style="${C}" data-emotion="${i}" title="${ln(t)}">${d}${g}${f}</span>`;
}
function rk(e) {
  const t = document.createElement("template");
  return t.innerHTML = tk(e).trim(), t.content.firstElementChild;
}
const nk = `
/* The Sim is a single rigid unit: head + legs must always move together.
   isolation:isolate + transform-style:flat rasterize head and legs into ONE
   compositing layer so the z-indexed head can never split onto its own GPU
   layer and visually detach from the legs when an ancestor is transformed
   (bob), focused (glow), or walked (left/top clone). */
.ksim{--ksim-size:58px;position:relative;display:inline-flex;flex-direction:column;align-items:center;line-height:1;vertical-align:bottom;
  isolation:isolate;transform-style:flat;backface-visibility:hidden}
.ksim.is-animated{animation:ksim-bob 3.1s ease-in-out infinite;will-change:transform}
@keyframes ksim-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
/* z-index:2 keeps the head above the legs WITHIN the .ksim isolation context;
   because .ksim isolates, this no longer promotes the head to its own layer. */
.ksim-head{position:relative;width:var(--ksim-size);height:var(--ksim-size);border-radius:50%;display:grid;place-items:center;
  box-shadow:0 8px 22px -6px rgba(0,0,0,.7);z-index:2}
.ksim-mono{background:radial-gradient(120% 120% at 30% 22%,color-mix(in srgb,var(--ksim-persona) 72%,#fff 14%),var(--ksim-persona) 58%,color-mix(in srgb,var(--ksim-persona) 55%,#000 38%));
  box-shadow:0 8px 22px -6px rgba(0,0,0,.7),inset 0 2px 4px rgba(255,255,255,.25),inset 0 -6px 12px rgba(0,0,0,.28)}
.ksim-ini{font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:700;color:#fff;letter-spacing:.02em;
  font-size:calc(var(--ksim-size)*.31);text-shadow:0 1px 2px rgba(0,0,0,.35)}
/* photo identity — thin persona ring, monogram fallback */
.ksim-photo{background:var(--ksim-persona);box-shadow:0 8px 22px -6px rgba(0,0,0,.7),0 0 0 2px var(--ksim-persona)}
.ksim-photo img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.ksim-photo .ksim-ini{position:absolute;inset:0;display:none;place-items:center;border-radius:50%;
  background:radial-gradient(120% 120% at 30% 22%,color-mix(in srgb,var(--ksim-persona) 72%,#fff 12%),var(--ksim-persona) 60%)}
.ksim-photo.ksim-fallback .ksim-ini{display:grid}
/* character eyes (monogram) */
.ksim-eyes{position:absolute;bottom:calc(var(--ksim-size)*.16);left:50%;transform:translateX(-50%);display:flex;gap:calc(var(--ksim-size)*.1);z-index:3}
.ksim-eyes i{width:calc(var(--ksim-size)*.086);height:calc(var(--ksim-size)*.086);border-radius:50%;background:rgba(12,10,8,.8)}
.ksim-mono:has(.ksim-eyes) .ksim-ini{transform:translateY(calc(var(--ksim-size)*-.1));font-size:calc(var(--ksim-size)*.26)}
/* legs */
.ksim-legs{display:flex;gap:calc(var(--ksim-size)*.12);margin-top:calc(var(--ksim-size)*.07)}
.ksim-legs i{width:calc(var(--ksim-size)*.12);height:calc(var(--ksim-size)*.29);border-radius:calc(var(--ksim-size)*.07);
  background:color-mix(in srgb,var(--ksim-persona) 60%,#000 30%);transform-origin:top center}
.ksim.is-animated .ksim-legs i:nth-child(1){animation:ksim-la 1.6s ease-in-out infinite}
.ksim.is-animated .ksim-legs i:nth-child(2){animation:ksim-lb 1.6s ease-in-out infinite}
@keyframes ksim-la{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(7deg)}}
@keyframes ksim-lb{0%,100%{transform:rotate(6deg)}50%{transform:rotate(-7deg)}}
/* floating emotion mark */
.ksim-mark{position:absolute;top:calc(var(--ksim-size)*-.2);right:calc(var(--ksim-size)*-.2);
  width:calc(var(--ksim-size)*.45);height:calc(var(--ksim-size)*.45);color:var(--ksim-accent);z-index:5;
  display:grid;place-items:center;filter:drop-shadow(0 2px 5px rgba(0,0,0,.55));transform-origin:center}
.ksim-mark svg{width:100%;height:100%;display:block}
.ksim-glyph{font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:700;font-size:calc(var(--ksim-size)*.36);color:var(--ksim-accent)}
.ksim-m-vein{animation:ksim-vein 1.1s ease-in-out infinite}@keyframes ksim-vein{0%,100%{transform:scale(1) rotate(0)}45%{transform:scale(1.22) rotate(-6deg)}}
.ksim-m-spark{animation:ksim-tw 1.5s ease-in-out infinite}@keyframes ksim-tw{0%,100%{transform:scale(1) rotate(0);opacity:1}50%{transform:scale(1.18) rotate(18deg);opacity:.7}}
.ksim-m-bulb{animation:ksim-bulb 1.7s ease-in-out infinite}@keyframes ksim-bulb{0%,100%{filter:drop-shadow(0 0 0 transparent) drop-shadow(0 2px 5px rgba(0,0,0,.55))}50%{filter:drop-shadow(0 0 9px var(--ksim-accent)) drop-shadow(0 2px 5px rgba(0,0,0,.55))}}
.ksim-m-bang{animation:ksim-bang 1.2s ease-in-out infinite}@keyframes ksim-bang{0%,100%{transform:translateX(0) rotate(0)}25%{transform:translateX(-2px) rotate(-7deg)}75%{transform:translateX(2px) rotate(7deg)}}
.ksim-m-q{animation:ksim-q 2.2s ease-in-out infinite}@keyframes ksim-q{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(10deg)}}
.ksim-m-dots{animation:ksim-dots 2s linear infinite}@keyframes ksim-dots{0%,100%{opacity:.45}50%{opacity:1}}
.ksim-m-check{animation:ksim-check 2.4s ease-in-out infinite}@keyframes ksim-check{0%,100%{transform:scale(1)}50%{transform:scale(1.14)}}
@media (prefers-reduced-motion: reduce){.ksim,.ksim *{animation:none !important}}
`;
function ik(e = document) {
  var n;
  const t = e.head ?? e ?? null;
  if (!t || (n = t.querySelector) != null && n.call(t, "style[data-ksim]")) return;
  const r = document.createElement("style");
  r.setAttribute("data-ksim", ""), r.textContent = nk, t.appendChild(r);
}
function Ba(e, t) {
  const r = e.indexOf(","), n = e.slice(0, r), i = e.slice(r + 1), o = /data:([^;,]+)/.exec(n), s = t || (o ? o[1] : "application/octet-stream");
  if (/;base64/i.test(n)) {
    const c = atob(i), l = new Uint8Array(c.length);
    for (let u = 0; u < c.length; u++) l[u] = c.charCodeAt(u);
    return new Blob([l], { type: s });
  }
  return new Blob([decodeURIComponent(i)], { type: s });
}
function ok(e) {
  if (!e || typeof e != "object") return !1;
  if (typeof e.selector == "string" && e.selector.trim() !== "") return !0;
  const t = (r) => r && Array.isArray(r.shapes) && r.shapes.length > 0;
  if (t(e)) return !0;
  if (e.byIndex && typeof e.byIndex == "object") {
    for (const r of Object.keys(e.byIndex)) if (t(e.byIndex[r])) return !0;
  }
  return !1;
}
function sk(e) {
  const t = new FormData();
  if (t.set("type", e.type ?? "bug"), t.set("description", e.description), t.set("page_url", e.pageUrl), e.context && t.set("context", JSON.stringify(e.context)), e.projectId && t.set("project_id", e.projectId), e.replayEvents && e.replayEvents.length && t.set("replay_events", JSON.stringify(e.replayEvents)), e.title && t.set("title", e.title), e.referrer && t.set("referrer", e.referrer), e.reporter && Object.keys(e.reporter).length && t.set("reporter", JSON.stringify(e.reporter)), e.clientInfo && Object.keys(e.clientInfo).length && t.set("client_info", JSON.stringify(e.clientInfo)), e.files)
    for (const r of e.files)
      try {
        t.append("files", r.blob ?? Ba(r.dataUrl, r.type), r.name);
      } catch {
      }
  if (e.fileRefs && e.fileRefs.length && t.set("file_refs", JSON.stringify(e.fileRefs)), e.recordings && e.recordings.length) {
    const r = [];
    for (const n of e.recordings)
      try {
        const i = (n.mime || "").includes("mp4") ? "mp4" : "webm", o = n.mime && /^video\//.test(n.mime) ? n.mime : `video/${i}`;
        t.append("recording", Ba(n.dataUrl, o), `recording-${n.id}.${i}`), r.push({ id: n.id, durationMs: n.durationMs, width: n.width, height: n.height, bytes: n.bytes, mime: n.mime, screenOnly: n.screenOnly });
      } catch {
      }
    r.length && t.set("recording_meta", JSON.stringify(r));
  }
  return ok(e.annotations) && t.set("annotations_json", JSON.stringify(e.annotations)), t;
}
async function ak(e) {
  try {
    const t = e.get("replay_events");
    if (typeof t != "string" || !t || typeof CompressionStream != "function") return;
    const r = await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
    if (!r.size || r.size >= t.length) return;
    e.delete("replay_events"), e.set("replay_events_gz", new Blob([r], { type: "application/gzip" }), "replay.json.gz");
  } catch {
  }
}
async function lk(e) {
  const { settings: t, type: r, description: n, context: i, screenshots: o, projectId: s, replayEvents: c } = e, l = t.connectionMode === "klavity" && !!t.klavToken, { inline: u, refs: a } = await gb(e.files, pb(t.backendUrl, { token: l ? t.klavToken : void 0 }), { projectId: s }), h = [...e.fileRefs || [], ...a], d = sk({
    type: e.kind ?? r,
    description: n,
    pageUrl: i.pageUrl,
    context: i,
    projectId: s,
    replayEvents: c,
    title: e.title,
    referrer: e.referrer,
    reporter: e.reporter,
    clientInfo: e.clientInfo,
    files: u.length ? u : void 0,
    fileRefs: h,
    recordings: e.recordings,
    annotations: e.annotations
  });
  await ak(d), e.reporterEmail && d.set("reporter_email", e.reporterEmail);
  const p = t.connectionMode === "klavity" && !!t.klavToken;
  if (!p) {
    const { plane: C } = t;
    d.append("plane_token", C.token), d.append("plane_workspace", C.workspace), d.append("plane_project_id", C.projectId), d.append("plane_host", C.host);
  }
  for (let C = 0; C < o.length; C++) {
    const w = await (await fetch(o[C])).blob();
    d.append("screenshots", w, `screenshot-${C}.png`);
  }
  if (e.screenshotThumbs)
    for (const C of e.screenshotThumbs)
      try {
        d.append("screenshot_thumbs", Ba(C), "thumb.jpg");
      } catch {
      }
  const g = p ? { Authorization: `Bearer ${t.klavToken}` } : {}, f = await fetch(`${t.backendUrl}/api/feedback`, { method: "POST", headers: g, body: d });
  if (!f.ok) throw new Error(`Klavity backend error ${f.status}: ${await f.text()}`);
  const y = await f.json();
  return {
    issueKey: y.jira_key ?? y.id,
    issueUrl: y.issue_url ?? t.backendUrl
  };
}
const ck = (
  // entrance keyframes: spring scale-in from top-left (cursor anchor)
  "@keyframes klm-in{0%{opacity:0;transform:scale(.9) translateY(-6px)}100%{opacity:1;transform:scale(1) translateY(0)}}@keyframes klm-row-in{0%{opacity:0;transform:translateY(8px) scale(.97)}100%{opacity:1;transform:translateY(0) scale(1)}}@keyframes klm-shine{0%{transform:translateX(-130%)}100%{transform:translateX(240%)}}@keyframes klm-spin{to{transform:rotate(360deg)}}.klm-menu{animation:klm-in .34s cubic-bezier(.34,1.56,.64,1) both}.klm-card{position:relative;display:flex;align-items:center;gap:8px;width:100%;border:0;cursor:pointer;text-align:left;padding:8px 10px;border-radius:12px;color:#2a2342;font-family:inherit;background:linear-gradient(180deg,rgba(255,255,255,.72),rgba(252,250,246,.55));box-shadow:0 1px 2px rgba(40,25,70,.06),inset 0 0 0 1px rgba(99,102,241,.08);transition:scale .14s cubic-bezier(.2,0,0,1),box-shadow .2s ease,background .2s ease;animation:klm-row-in .42s cubic-bezier(.16,1,.3,1) both}.klm-card:hover{scale:1.015;box-shadow:0 5px 14px -3px rgba(99,102,241,.3),inset 0 0 0 1px rgba(99,102,241,.16)}.klm-card:active{scale:.96}.klm-card:focus-visible{outline:2px solid #6366f1;outline-offset:2px}.klm-chip{flex:none;width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:#5b51c9;background:rgba(99,102,241,.12);transition:transform .2s cubic-bezier(.34,1.56,.64,1)}.klm-chip svg{width:16px;height:16px;display:block}.klm-card:hover .klm-chip{transform:scale(1.1) rotate(-5deg)}.klm-body{display:flex;flex-direction:column;gap:2px;min-width:0}.klm-t{font-size:13px;font-weight:650;letter-spacing:-.01em;line-height:1.2}.klm-d{font-size:10.5px;line-height:1.35;color:#7c7793;text-wrap:pretty}.klm-go{margin-left:auto;flex:none;color:#b6afce;display:inline-flex;transition:transform .2s cubic-bezier(.2,0,0,1)}.klm-go svg{width:14px;height:14px;display:block}.klm-card:hover .klm-go{transform:translateX(3px)}.klm-hint{margin-left:auto;flex:none;font-family:ui-monospace,monospace;font-size:10px;color:#9a93a6;background:rgba(40,30,60,.06);padding:3px 8px;border-radius:12px;text-align:center;line-height:1.32}.klm-card.primary{background:linear-gradient(160deg,#6d6bf3,#5b51d8);color:#fff;box-shadow:0 6px 16px -4px rgba(79,70,229,.45),inset 0 1px 0 rgba(255,255,255,.3)}.klm-card.primary:hover{box-shadow:0 9px 22px -4px rgba(79,70,229,.55),inset 0 1px 0 rgba(255,255,255,.35)}.klm-card.primary .klm-chip{background:rgba(255,255,255,.22);color:#fff}.klm-card.primary .klm-d{color:rgba(255,255,255,.85)}.klm-card.primary .klm-go{color:rgba(255,255,255,.72)}.klm-card.muted{background:linear-gradient(180deg,rgba(250,248,244,.62),rgba(243,236,225,.5))}.klm-card.muted .klm-chip{background:rgba(40,30,60,.06);color:#8a8390}.klm-card.muted .klm-t{color:#5d5870}.klm-card.muted .klm-d{color:#9a93a6}.klm-sims-row{display:flex;align-items:center;justify-content:space-between;padding:2px 4px 4px;gap:6px;min-height:30px}.klm-sims-chips{display:flex;align-items:center;gap:0}.klm-sim-chip{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:9px;font-weight:700;color:#fff;flex-shrink:0;border:1.5px solid rgba(255,255,255,.65);margin-left:-3px}.klm-sims-chips .klm-sim-chip:first-child{margin-left:0}.klm-issue-pill{font-size:10px;font-weight:650;color:#ef4444;background:rgba(239,68,68,.1);border-radius:20px;padding:2px 7px;white-space:nowrap;margin-left:auto}.klm-sims-label{font-size:10.5px;color:#9a93a6;margin-left:6px;white-space:nowrap}.klm-foot{text-align:center;font-size:11px;color:#8a8076;padding:4px 0 2px;border:0;background:transparent;width:100%;cursor:pointer;font-family:inherit;border-radius:8px;transition:color .18s ease;animation:klm-row-in .42s cubic-bezier(.16,1,.3,1) both}.klm-foot:hover{color:#5b51c9}.klm-foot:focus-visible{outline:2px solid #6366f1;outline-offset:2px}.klm-shine{position:absolute;top:0;left:0;width:42%;height:100%;pointer-events:none;background:linear-gradient(105deg,transparent,rgba(255,255,255,.6),transparent);transform:translateX(-130%);animation:klm-shine 1s ease-out .15s both}"
), uk = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
function dk(e, t) {
  const r = e.createElement("button");
  r.className = "klm-card" + (t.primary ? " primary" : "") + (t.muted ? " muted" : ""), t.animationDelayMs != null && (r.style.animationDelay = t.animationDelayMs + "ms");
  const n = t.hint ? '<span class="klm-hint">' + t.hint + "</span>" : '<span class="klm-go">' + uk + "</span>";
  return r.innerHTML = '<span class="klm-chip">' + t.iconHtml + '</span><span class="klm-body"><span class="klm-t">' + t.label + "</span>" + (t.desc ? '<span class="klm-d">' + t.desc + "</span>" : "") + "</span>" + n, r;
}
function pk(e) {
  const t = [
    ["Edge", /Edg(?:e|A|iOS)?\/([\d.]+)/],
    ["Opera", /(?:OPR|Opera)\/([\d.]+)/],
    ["Samsung Internet", /SamsungBrowser\/([\d.]+)/],
    ["Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/],
    ["Chrome", /(?:Chrome|CriOS)\/([\d.]+)/],
    ["Safari", /Version\/([\d.]+).*Safari/]
  ];
  for (const [r, n] of t) {
    const i = e.match(n);
    if (i) return { browser: r, version: i[1] };
  }
  return {};
}
function hk(e) {
  if (/Windows NT 10/.test(e)) return "Windows 10/11";
  if (/Windows NT/.test(e)) return "Windows";
  if (/iPhone|iPad|iPod/.test(e)) return "iOS";
  if (/Android/.test(e)) return "Android";
  if (/Mac OS X/.test(e)) return "macOS";
  if (/CrOS/.test(e)) return "ChromeOS";
  if (/Linux/.test(e)) return "Linux";
}
function Es(e = typeof window < "u" ? window : void 0, t = typeof navigator < "u" ? navigator : void 0) {
  const r = {}, n = t && t.userAgent || "";
  n && (r.userAgent = n.slice(0, 500));
  const i = pk(n);
  i.browser && (r.browser = i.browser), i.version && (r.browserVersion = i.version);
  const o = hk(n);
  o && (r.os = o), r.deviceType = /Mobi|Android|iPhone|iPod/i.test(n) && !/iPad|Tablet/i.test(n) ? "mobile" : /iPad|Tablet/i.test(n) ? "tablet" : "desktop";
  try {
    e && (r.viewport = `${e.innerWidth}x${e.innerHeight}`);
  } catch {
  }
  try {
    e && e.screen && (r.screen = `${e.screen.width}x${e.screen.height}`);
  } catch {
  }
  try {
    e && e.devicePixelRatio && (r.devicePixelRatio = Math.round(e.devicePixelRatio * 100) / 100);
  } catch {
  }
  try {
    t && t.language && (r.locale = String(t.language).slice(0, 35));
  } catch {
  }
  try {
    t && Array.isArray(t.languages) && t.languages.length && (r.languages = t.languages.slice(0, 10).join(",").slice(0, 120));
  } catch {
  }
  try {
    const s = Intl.DateTimeFormat().resolvedOptions().timeZone;
    s && (r.timezone = String(s).slice(0, 60));
  } catch {
  }
  return r;
}
function mr(e, t) {
  if (t >= e.length) return null;
  const r = e[t];
  let n = 0;
  for (let s = 7; s >= 0; s--)
    if ((r & 1 << s) !== 0) {
      n = 8 - s;
      break;
    }
  if (n === 0 || t + n > e.length) return null;
  let i = r & (1 << 8 - n) - 1;
  for (let s = 1; s < n; s++)
    i = i * 256 + e[t + s];
  let o = 0;
  for (let s = 0; s < n; s++)
    o = o * 256 + e[t + s];
  return { width: n, value: i, rawId: o };
}
function hu(e, t = 0) {
  let r = t;
  if (!r)
    for (let o = 1; o <= 8; o++) {
      const s = (1 << 7 * o) - 2;
      if (e <= s) {
        r = o;
        break;
      }
    }
  r || (r = 8);
  const n = new Uint8Array(r);
  let i = e;
  for (let o = r - 1; o > 0; o--)
    n[o] = i & 255, i = Math.floor(i / 256);
  return n[0] = i & 255 | 1 << 8 - r, n;
}
function fu(e) {
  const t = new ArrayBuffer(8);
  return new DataView(t).setFloat64(0, e, !1), new Uint8Array(t);
}
function fk(e, t) {
  if (e instanceof Uint8Array || (e = new Uint8Array(e)), e.length < 16 || t <= 0 || e[0] !== 26 || e[1] !== 69 || e[2] !== 223 || e[3] !== 163)
    return e;
  const r = mr(e, 0);
  if (!r) return e;
  const n = mr(e, r.width);
  if (!n) return e;
  const i = r.width + n.width + n.value;
  if (i >= e.length) return e;
  const o = mr(e, i);
  if (!o || o.rawId !== 408125543) return e;
  const s = mr(e, i + o.width);
  if (!s) return e;
  const c = i + o.width + s.width;
  let l = c;
  const u = s.width === 8 && s.value === 72057594037927940, a = u ? e.length : Math.min(e.length, c + s.value);
  let h = -1, d = null, p = 0;
  for (; l < a; ) {
    const ee = mr(e, l);
    if (!ee) break;
    const ae = mr(e, l + ee.width);
    if (!ae) break;
    if (ee.rawId === 357149030) {
      h = l, d = ae, p = ee.width + ae.width;
      break;
    }
    if (ee.rawId === 524531317) break;
    l += ee.width + ae.width + ae.value;
  }
  if (h === -1 || !d) return e;
  const g = h + p, f = g + d.value;
  let y = g, C = 1e6, w = -1, v = 0, T = 0, S = !1;
  for (; y < f; ) {
    const ee = mr(e, y);
    if (!ee) break;
    const ae = mr(e, y + ee.width);
    if (!ae) break;
    const ie = y + ee.width + ae.width, ye = ie + ae.value;
    if (ee.rawId === 2807729) {
      S = !0;
      let Ce = 0;
      for (let le = 0; le < ae.value; le++)
        Ce = Ce * 256 + e[ie + le];
      Ce > 0 && (C = Ce);
    } else ee.rawId === 17545 && (w = y, v = ye - y, T = ae.value);
    y = ye;
  }
  const E = t * 1e6 / C;
  if (w !== -1 && T === 8) {
    const ee = mr(e, w);
    if (ee) {
      const ae = mr(e, w + ee.width);
      if (ae && ae.value === 8) {
        const ie = w + ee.width + ae.width, ye = new Uint8Array(e);
        return ye.set(fu(E), ie), ye;
      }
    }
  }
  const A = new Uint8Array(11);
  A[0] = 68, A[1] = 137, A[2] = 136, A.set(fu(E), 3);
  let O = null;
  S || (O = new Uint8Array([42, 215, 177, 131, 15, 66, 64]));
  let D;
  if (w === -1) {
    const ee = e.subarray(g, f), ae = A.length + (O ? O.length : 0);
    D = new Uint8Array(ee.length + ae);
    let ie = 0;
    O && (D.set(O, ie), ie += O.length), D.set(ee, ie), ie += ee.length, D.set(A, ie);
  } else {
    const ee = e.subarray(g, w), ae = e.subarray(w + v, f), ie = A.length + (O ? O.length : 0);
    D = new Uint8Array(ee.length + ie + ae.length);
    let ye = 0;
    O && (D.set(O, ye), ye += O.length), D.set(ee, ye), ye += ee.length, D.set(A, ye), ye += A.length, D.set(ae, ye);
  }
  const $ = hu(D.length), re = new Uint8Array(4 + $.length);
  re[0] = 21, re[1] = 73, re[2] = 169, re[3] = 102, re.set($, 4);
  const W = new Uint8Array(re.length + D.length);
  W.set(re, 0), W.set(D, re.length);
  const P = p + d.value, Pe = W.length - P;
  let Qe = null;
  u || (Qe = hu(s.value + Pe, s.width));
  const ke = e.subarray(0, i + o.width), ge = Qe || e.subarray(i + o.width, c), Le = e.subarray(c, h), je = W, Be = e.subarray(h + P), ve = ke.length + ge.length + Le.length + je.length + Be.length, et = new Uint8Array(ve);
  let F = 0;
  return et.set(ke, F), F += ke.length, et.set(ge, F), F += ge.length, et.set(Le, F), F += Le.length, et.set(je, F), F += je.length, et.set(Be, F), F += Be.length, et;
}
function mk(e) {
  return typeof e.arrayBuffer == "function" ? e.arrayBuffer() : new Promise((t, r) => {
    try {
      const n = new FileReader();
      n.onload = () => t(n.result), n.onerror = () => r(n.error || new Error("read failed")), n.readAsArrayBuffer(e);
    } catch (n) {
      r(n);
    }
  });
}
async function gk(e, t) {
  if (!e || t <= 0) return e;
  try {
    const r = new Uint8Array(await mk(e)), n = fk(r, t);
    return n === r ? e : new Blob([n], { type: e.type || "video/webm" });
  } catch {
    return e;
  }
}
const yk = 180 * 1e3, bk = 50 * 1024 * 1024, kk = 1e6, vk = 96e3, wk = 15, mu = 1280, zp = {
  maxDurationMs: yk,
  maxBytes: bk
}, xk = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=h264,opus",
  "video/mp4;codecs=avc1,mp4a.40.2",
  "video/webm"
];
function el() {
  const e = globalThis;
  return {
    mediaDevices: typeof navigator < "u" ? navigator.mediaDevices : void 0,
    MediaRecorder: e.MediaRecorder,
    MediaStream: e.MediaStream,
    createElement: (t) => document.createElement(t),
    now: () => typeof performance < "u" ? performance.now() : Date.now(),
    raf: (t) => typeof requestAnimationFrame < "u" ? requestAnimationFrame(t) : setTimeout(() => t(Date.now()), 16),
    caf: (t) => {
      typeof cancelAnimationFrame < "u" ? cancelAnimationFrame(t) : clearTimeout(t);
    },
    setInterval: (t, r) => setInterval(t, r),
    clearInterval: (t) => clearInterval(t)
  };
}
function Sk(e, t = xk) {
  const r = e ?? ((n) => typeof MediaRecorder < "u" && !!MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(n));
  for (const n of t)
    if (r(n)) return n;
  return null;
}
function Dp(e = el()) {
  const t = e.mediaDevices, r = e.MediaRecorder ?? globalThis.MediaRecorder;
  return !!t && typeof t.getDisplayMedia == "function" && typeof r < "u";
}
function Ek() {
  return "rec_" + (typeof crypto < "u" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
}
async function Ck(e = {}, t = el()) {
  var w, v, T, S, E, A, O, D, $, re, W, P, Pe, Qe, ke, ge, Le, je, Be, ve, et;
  const r = { ...zp, ...e.caps || {} }, n = e.wantCamera === !0, i = e.wantMic !== !1, o = Math.max(5, Math.min(60, e.fps ?? wk)), s = Sk(
    (w = t.MediaRecorder) != null && w.isTypeSupported ? (F) => t.MediaRecorder.isTypeSupported(F) : void 0
  );
  if (!s) throw new Error("recording-unsupported: no MediaRecorder codec available in this browser");
  const c = Ek(), l = t.createElement("canvas"), u = l.getContext ? l.getContext("2d") : null, a = t.createElement("video");
  a.muted = !0, a.playsInline = !0, a.autoplay = !0;
  try {
    (v = a.setAttribute) == null || v.call(a, "playsinline", ""), (T = a.setAttribute) == null || T.call(a, "autoplay", ""), (S = a.setAttribute) == null || S.call(a, "muted", "");
  } catch {
  }
  const h = t.createElement("video");
  h.muted = !0, h.playsInline = !0, h.autoplay = !0;
  try {
    (E = h.setAttribute) == null || E.call(h, "playsinline", ""), (A = h.setAttribute) == null || A.call(h, "autoplay", ""), (O = h.setAttribute) == null || O.call(h, "muted", "");
  } catch {
  }
  let d = "idle";
  const p = (F) => {
    var ee;
    d = F;
    try {
      (ee = e.onState) == null || ee.call(e, F);
    } catch {
    }
  };
  let g = null;
  if (e.focusCapturedSurface)
    try {
      const F = globalThis.CaptureController;
      typeof F == "function" && (g = new F(), (D = g.setFocusBehavior) == null || D.call(g, "focus-captured-surface"));
    } catch {
      g = null;
    }
  const f = await t.mediaDevices.getDisplayMedia({
    video: { frameRate: o, displaySurface: e.preferSurface ?? "monitor" },
    audio: !1,
    preferCurrentTab: !1,
    selfBrowserSurface: "exclude",
    surfaceSwitching: "include",
    monitorTypeSurfaces: "include",
    ...g ? { controller: g } : {}
  });
  let y = null;
  const C = () => {
    var F;
    for (const ee of [f, y])
      try {
        (F = ee == null ? void 0 : ee.getTracks) == null || F.call(ee).forEach((ae) => {
          var ie;
          return (ie = ae.stop) == null ? void 0 : ie.call(ae);
        });
      } catch {
      }
  };
  try {
    let F = function() {
      if (!rt) {
        rt = !0;
        try {
          be.state !== "inactive" && be.stop();
        } catch {
        }
      }
    };
    const ee = ($ = f.getVideoTracks) == null ? void 0 : $.call(f)[0], ae = ((re = ee == null ? void 0 : ee.getSettings) == null ? void 0 : re.call(ee)) ?? {}, ie = ae.width && ae.height ? ae.width / ae.height : 16 / 9;
    l.width = mu, l.height = Math.round(mu / ie);
    let ye = null, Ce = !1, le = !0;
    if (n || i)
      try {
        if (y = await t.mediaDevices.getUserMedia({
          video: n ? { width: 640, height: 480, facingMode: "user" } : !1,
          audio: i ? { echoCancellation: !0, noiseSuppression: !0 } : !1
        }), n && ((W = y.getVideoTracks) != null && W.call(y).length)) {
          Ce = !0, le = !1;
          try {
            h.srcObject = y, await (((P = h.play) == null ? void 0 : P.call(h)) ?? Promise.resolve());
          } catch {
          }
        }
        i && (ye = ((Pe = y.getAudioTracks) == null ? void 0 : Pe.call(y)[0]) || null, ye && (le = !1));
      } catch (ce) {
        let fe = !1;
        if (i && n)
          try {
            if (y = await t.mediaDevices.getUserMedia({ video: !1, audio: { echoCancellation: !0, noiseSuppression: !0 } }), ye = ((Qe = y.getAudioTracks) == null ? void 0 : Qe.call(y)[0]) || null, ye) {
              le = !1, fe = !0;
              try {
                (ke = e.onFallback) == null || ke.call(e, "camera-blocked");
              } catch {
              }
            }
          } catch {
          }
        if (!fe) {
          try {
            (ge = e.onFallback) == null || ge.call(e, (ce == null ? void 0 : ce.name) === "NotAllowedError" ? "permissions-policy" : (ce == null ? void 0 : ce.name) || "camera-mic-blocked");
          } catch {
          }
          le = !0;
        }
      }
    const mt = !!ye;
    if (Ce)
      try {
        a.srcObject = f, await (((Le = a.play) == null ? void 0 : Le.call(a)) ?? Promise.resolve());
      } catch {
      }
    let se = 0, $e = 0;
    const Se = () => {
      if (!u) return;
      const ce = l.width, fe = l.height;
      if (a.videoWidth) {
        const he = a.videoWidth, ot = a.videoHeight, st = he / ot, Lt = ce / fe;
        let Ft = ce, dt = fe, Ut = 0, Ke = 0;
        st > Lt ? (dt = ce / st, Ke = (fe - dt) / 2) : (Ft = fe * st, Ut = (ce - Ft) / 2), (Ut > 0 || Ke > 0) && (u.fillStyle = "#000", u.fillRect(0, 0, ce, fe)), u.drawImage(a, Ut, Ke, Ft, dt);
      }
      if (Ce && h.videoWidth) {
        const he = Math.round(ce * 0.22), ot = Math.round(he * (h.videoHeight / h.videoWidth)), st = ce - he - 20, Lt = fe - ot - 20;
        u.drawImage(h, st, Lt, he, ot), u.strokeStyle = "#7c3aed", u.lineWidth = 2, u.strokeRect(st, Lt, he, ot);
      }
      d === "recording" && (u.fillStyle = "#e11", u.beginPath(), u.arc(24, 24, 7, 0, Math.PI * 2), u.fill());
    };
    if (Ce) {
      let ce = 0;
      const fe = Math.floor(1e3 / o), he = () => {
        ce = t.now(), Se();
      }, ot = () => {
        se = t.raf(ot), he();
      };
      ot(), $e = t.setInterval(() => {
        var st;
        if (a.paused && !(ee != null && ee.muted))
          try {
            (st = a.play) == null || st.call(a);
          } catch {
          }
        t.now() - ce >= fe && he();
      }, Math.max(16, fe));
    }
    const ze = [];
    let Ae = null;
    if (Ce) {
      try {
        Ae = l.captureStream ? l.captureStream(o) : null;
      } catch {
      }
      const ce = (je = Ae == null ? void 0 : Ae.getVideoTracks) == null ? void 0 : je.call(Ae)[0];
      ce ? ze.push(ce) : ee && ze.push(ee);
    } else ee && ze.push(ee);
    ye && ze.push(ye);
    const _e = new t.MediaStream(ze);
    try {
      (Be = ee == null ? void 0 : ee.addEventListener) == null || Be.call(ee, "ended", () => F()), (ve = ee == null ? void 0 : ee.addEventListener) == null || ve.call(ee, "mute", () => {
      }), (et = ee == null ? void 0 : ee.addEventListener) == null || et.call(ee, "unmute", () => {
        var ce;
        if (Ce) {
          try {
            (ce = a.play) == null || ce.call(a);
          } catch {
          }
          Se();
        }
      });
    } catch {
    }
    const Tt = () => {
      var ce, fe;
      if (Ce && typeof document < "u" && !document.hidden) {
        try {
          (ce = a.play) == null || ce.call(a);
        } catch {
        }
        try {
          (fe = h.play) == null || fe.call(h);
        } catch {
        }
        Se();
      }
    };
    try {
      typeof document < "u" && document.addEventListener("visibilitychange", Tt);
    } catch {
    }
    const We = Math.max(15e4, Math.floor(e.videoBitsPerSecond ?? kk)), Ve = Math.max(16e3, Math.floor(e.audioBitsPerSecond ?? vk)), be = new t.MediaRecorder(_e, { mimeType: s, videoBitsPerSecond: We, audioBitsPerSecond: Ve }), Ar = [];
    let Tr = 0, Kr = 0, Xr = 0, De = 0, He = 0, rt = !1;
    const tr = () => {
      if (d === "idle") return 0;
      const ce = t.now() - Kr - Xr;
      return Math.max(0, ce - (De ? t.now() - De : 0));
    };
    be.ondataavailable = (ce) => {
      var fe, he;
      if (ce != null && ce.data && ce.data.size) {
        Ar.push(ce.data), Tr += ce.data.size;
        try {
          (fe = e.onChunk) == null || fe.call(e, ce.data);
        } catch {
        }
      }
      try {
        (he = e.onStats) == null || he.call(e, { elapsedMs: tr(), bytes: Tr });
      } catch {
      }
      Tr >= r.maxBytes && F();
    };
    let me;
    const St = new Promise((ce) => {
      me = ce;
    }), Dt = C;
    return be.onstop = async () => {
      se && t.caf(se), $e && (t.clearInterval($e), $e = 0), He && (t.clearInterval(He), He = 0);
      try {
        typeof document < "u" && document.removeEventListener("visibilitychange", Tt);
      } catch {
      }
      const ce = tr();
      Dt();
      try {
        a.srcObject = null;
      } catch {
      }
      try {
        h.srcObject = null;
      } catch {
      }
      p("stopped");
      const fe = new Blob(Ar, { type: s.split(";")[0] });
      let he = fe;
      if (ce > 0 && (fe.type.includes("webm") || s.includes("webm")))
        try {
          he = await gk(fe, ce);
        } catch {
          he = fe;
        }
      const ot = ae.width && ae.width > 0 ? ae.width : l.width, st = ae.height && ae.height > 0 ? ae.height : l.height;
      me({
        id: c,
        blob: he,
        mime: (he.type || s || "video/webm").split(";")[0],
        durationMs: ce,
        bytes: he.size || Tr,
        width: Ce ? l.width : ot,
        height: Ce ? l.height : st,
        screenOnly: le,
        hadCamera: Ce,
        hadAudio: mt
      });
    }, be.start(1e3), Kr = t.now(), p("recording"), He = t.setInterval(() => {
      var fe;
      const ce = tr();
      try {
        (fe = e.onStats) == null || fe.call(e, { elapsedMs: ce, bytes: Tr });
      } catch {
      }
      ce >= r.maxDurationMs && F();
    }, 200), {
      pause() {
        if (d === "recording") {
          try {
            be.pause();
          } catch {
          }
          De = t.now(), p("paused");
        }
      },
      resume() {
        if (d === "paused") {
          try {
            be.resume();
          } catch {
          }
          Xr += t.now() - De, De = 0, p("recording");
        }
      },
      stop() {
        F();
      },
      state() {
        return d;
      },
      screenOnly() {
        return le;
      },
      // KLA-602(b): expose the live camera stream ONLY when the camera is genuinely part of the capture, so the
      // overlay can mount a self-view bubble. Screen-only / audio-only(mic) fallbacks return null → no bubble.
      cameraStream() {
        return Ce && y ? y : null;
      },
      done: St
    };
  } catch (F) {
    throw C(), F;
  }
}
function Mk(e) {
  return new Promise((t, r) => {
    try {
      const n = new FileReader();
      n.onload = () => t(String(n.result)), n.onerror = () => r(n.error || new Error("read failed")), n.readAsDataURL(e);
    } catch (n) {
      r(n);
    }
  });
}
async function Rk(e) {
  return {
    id: e.id,
    dataUrl: await Mk(e.blob),
    blob: e.blob,
    mime: (e.mime || "video/webm").split(";")[0],
    durationMs: Math.round(e.durationMs),
    bytes: e.bytes,
    width: e.width,
    height: e.height,
    screenOnly: e.screenOnly
  };
}
function Ak(e) {
  var h, d;
  if (typeof document > "u" || !e || !((h = e.getVideoTracks) != null && h.call(e).length)) return null;
  const t = document.createElement("div");
  t.setAttribute("data-klavity-ui", "camera-preview"), t.setAttribute("role", "img"), t.setAttribute("aria-label", "Your camera preview"), t.style.cssText = "position:fixed;left:24px;bottom:24px;width:128px;height:128px;border-radius:50%;overflow:hidden;z-index:2147483647;pointer-events:auto;cursor:grab;background:#000;border:3px solid #7c3aed;box-shadow:0 10px 30px rgba(28,22,40,.42);touch-action:none";
  const r = document.createElement("video");
  r.muted = !0, r.playsInline = !0, r.setAttribute("playsinline", ""), r.autoplay = !0, r.setAttribute("aria-hidden", "true"), r.style.cssText = "width:100%;height:100%;object-fit:cover;transform:scaleX(-1);display:block";
  try {
    r.srcObject = e;
  } catch {
  }
  try {
    const p = (d = r.play) == null ? void 0 : d.call(r);
    p && typeof p.catch == "function" && p.catch(() => {
    });
  } catch {
  }
  t.appendChild(r);
  let n = !1, i = 0, o = 0, s = 0, c = 0;
  const l = (p) => {
    var f;
    n = !0, t.style.cursor = "grabbing";
    const g = t.getBoundingClientRect();
    s = g.left, c = g.top, i = p.clientX, o = p.clientY, t.style.right = "auto", t.style.bottom = "auto", t.style.left = s + "px", t.style.top = c + "px";
    try {
      (f = t.setPointerCapture) == null || f.call(t, p.pointerId);
    } catch {
    }
  }, u = (p) => {
    n && (t.style.left = Math.max(0, s + (p.clientX - i)) + "px", t.style.top = Math.max(0, c + (p.clientY - o)) + "px");
  }, a = () => {
    n = !1, t.style.cursor = "grab";
  };
  return t.addEventListener("pointerdown", l), t.addEventListener("pointermove", u), t.addEventListener("pointerup", a), t;
}
async function Tk(e = {}) {
  if (typeof document > "u") return null;
  const t = e.deps ?? el();
  return Dp(t) ? new Promise((r) => {
    const n = document.createElement("div");
    n.setAttribute("data-klavity-ui", "recorder");
    const i = document.createElement("div");
    n.appendChild(i), document.body.appendChild(n);
    const o = 'font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#19140f', s = (E) => {
      E === "bar" ? (n.style.cssText = `position:fixed;inset:0;z-index:2147483647;pointer-events:none;${o}`, i.style.cssText = "position:fixed;right:20px;top:50%;transform:translateY(-50%);pointer-events:auto;background:#f5f3ee;border:1px solid #e3ddd1;border-radius:14px;box-shadow:0 12px 40px rgba(28,22,40,.32);overflow:hidden;max-width:min(240px,80vw)") : (n.style.cssText = `position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:rgba(10,8,14,.55);${o}`, i.style.cssText = "width:360px;max-width:92vw;background:#f5f3ee;border:1px solid #e3ddd1;border-radius:12px;box-shadow:0 20px 60px rgba(28,22,40,.28);overflow:hidden");
    }, c = (E) => {
      var A;
      try {
        (A = e.onPhase) == null || A.call(e, E);
      } catch {
      }
    };
    s("modal");
    let l = !1, u = null, a = !1;
    const h = () => {
      try {
        u == null || u.stop();
      } catch {
      }
    }, d = (E) => {
      E.key === "Escape" && (E.stopPropagation(), E.preventDefault(), f(null));
    }, p = () => {
      h();
    }, g = (E) => {
      a && E.target === n && (E.preventDefault(), E.stopPropagation(), f(null));
    };
    n.addEventListener("pointerdown", g), document.addEventListener("keydown", d, { capture: !0 }), typeof window < "u" && (window.addEventListener("pagehide", p), window.addEventListener("beforeunload", p));
    const f = (E) => {
      if (!l) {
        l = !0, h(), n.removeEventListener("pointerdown", g), document.removeEventListener("keydown", d, { capture: !0 }), typeof window < "u" && (window.removeEventListener("pagehide", p), window.removeEventListener("beforeunload", p));
        try {
          n.remove();
        } catch {
        }
        r(E);
      }
    }, y = (E) => {
      const A = Math.max(0, Math.round(E / 1e3));
      return `${Math.floor(A / 60)}:${String(A % 60).padStart(2, "0")}`;
    }, C = (E) => `${(E / 1048576).toFixed(1)} MB`, w = { ...zp, ...e.caps || {} }, v = () => {
      s("modal"), c("consent"), a = !0, i.setAttribute("role", "dialog"), i.setAttribute("aria-modal", "true"), i.setAttribute("aria-label", "Record a walkthrough");
      const E = e.defaultCamera === !0 ? " checked" : "";
      i.innerHTML = `<div style="padding:14px;border-bottom:1px solid #e3ddd1;font-weight:600">Record a walkthrough</div><div style="padding:14px"><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="klr-screen" checked disabled> Share my <b>screen</b></label><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="klr-cam"${E}> Camera <span style="font-size:9px;font-weight:800;color:#fff;background:#6366f1;padding:1px 5px;border-radius:999px">optional</span></label><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="klr-mic"> Microphone (narration) <span style="font-size:9px;font-weight:800;color:#fff;background:#6366f1;padding:1px 5px;border-radius:999px">optional</span></label><p style="font-size:11px;color:#574f45;margin:2px 0 0">Reporting several issues? Tick Microphone and describe each one. AI writes the tickets from what you say.</p><div style="display:flex;gap:8px;margin-top:10px"><button id="klr-start" style="padding:8px 13px;border-radius:8px;border:1px solid #dc2626;background:#dc2626;color:#fff;font-weight:600;cursor:pointer">Start recording</button><button id="klr-cancel" style="padding:8px 13px;border-radius:8px;border:1px solid #e3ddd1;background:#fffdf8;font-weight:600;cursor:pointer">Cancel</button></div><p style="font-size:11px;color:#574f45;margin-top:8px;padding:8px;background:#efeadf;border-radius:8px;border:1px solid #e3ddd1">` + (e.consentTip ?? "Tip: to capture steps across <b>multiple pages/tabs</b>, choose <b>&quot;Entire Screen&quot;</b> in the next dialog. Sharing a single tab will not follow you when you switch tabs.") + `</p><p style="font-size:11px;color:#574f45;margin-top:8px">Your browser will ask to share a tab/screen. Max ${Math.round(w.maxDurationMs / 6e4)} min. Nothing uploads until you attach it.</p><div id="klr-hint"></div></div>`, i.querySelector("#klr-cancel").onclick = () => f(null), i.querySelector("#klr-start").onclick = () => {
        var $;
        const A = i.querySelector("#klr-cam").checked, O = i.querySelector("#klr-mic").checked, D = ($ = e.handOff) == null ? void 0 : $.call(e, { wantCamera: A, wantMic: O });
        if (D) {
          f(D.catch(() => null));
          return;
        }
        T(A, O);
      };
    }, T = async (E, A) => {
      var D;
      let O = null;
      try {
        u = await Ck({
          wantCamera: E,
          wantMic: A,
          caps: e.caps,
          onFallback: ($) => {
            O = $;
          },
          onStats: ({ elapsedMs: $, bytes: re }) => {
            const W = i.querySelector("#klr-timer");
            W && (W.textContent = "REC " + y($));
            const P = i.querySelector("#klr-meta");
            P && (P.innerHTML = `${y(Math.max(0, w.maxDurationMs - $))} left<br>~${C(re)}`);
          }
        }, t);
      } catch {
        f(null);
        return;
      }
      S(O);
      try {
        const $ = Ak((D = u == null ? void 0 : u.cameraStream) == null ? void 0 : D.call(u));
        $ && n.appendChild($);
      } catch {
      }
      u.done.then(async ($) => {
        f(await Rk($));
      });
    }, S = (E) => {
      const A = E === "camera-blocked", D = A ? '<div style="padding:0 14px 10px;font-size:11px;color:#574f45">Camera blocked by this site — recording <b>screen + mic narration</b>.</div>' : !!E && !A ? '<div style="padding:0 14px 10px;font-size:11px;color:#574f45">Camera/mic blocked — recording <b>screen only</b>. Narrate by typing, or use the extension.</div>' : "";
      s("bar"), c("recording"), a = !1, i.removeAttribute("role"), i.removeAttribute("aria-modal"), i.removeAttribute("aria-label"), i.innerHTML = '<div style="display:flex;flex-direction:column;gap:9px;padding:12px 14px;min-width:180px"><span style="display:inline-flex;align-items:center;gap:7px;font-weight:700;white-space:nowrap"><span aria-hidden="true" style="width:10px;height:10px;border-radius:50%;background:#e11;flex:none"></span><span id="klr-timer">REC 0:00</span></span><button id="klr-stop" aria-label="Stop recording" title="Stop recording" style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:12px 16px;border-radius:10px;border:1px solid #dc2626;background:#dc2626;color:#fff;font-weight:700;font-size:15px;cursor:pointer"><span aria-hidden="true" style="width:12px;height:12px;border-radius:2px;background:#fff;flex:none"></span>Stop recording</button><button id="klr-pause" style="width:100%;padding:8px 12px;border-radius:8px;border:1px solid #e3ddd1;background:#fffdf8;font-weight:600;cursor:pointer">Pause</button><span id="klr-meta" style="font-size:11px;color:#574f45;text-align:center;white-space:nowrap"></span></div>' + D;
      const $ = i.querySelector("#klr-pause");
      $.onclick = () => {
        u && (u.state() === "recording" ? (u.pause(), $.textContent = "Resume") : (u.resume(), $.textContent = "Pause"));
      }, i.querySelector("#klr-stop").onclick = () => u == null ? void 0 : u.stop();
    };
    v();
  }) : null;
}
async function gu(e, t = {}) {
  const r = t.maxWidth ?? 2e3, n = t.quality ?? 0.82;
  if (e.startsWith("data:image/jpeg") || typeof document > "u" || !e.startsWith("data:image/")) return e;
  try {
    const i = await new Promise((g, f) => {
      const y = new Image();
      y.onload = () => g(y), y.onerror = f, y.src = e;
    }), o = i.naturalWidth, s = i.naturalHeight, c = 16e3;
    let l = o > r ? r / o : 1;
    s * l > c && (l = c / s);
    const u = Math.round(o * l), a = Math.round(s * l), h = document.createElement("canvas");
    h.width = u, h.height = a;
    const d = h.getContext("2d");
    if (!d) return e;
    d.fillStyle = "#fff", d.fillRect(0, 0, u, a), d.drawImage(i, 0, 0, u, a);
    const p = h.toDataURL("image/jpeg", n);
    return p.length < e.length ? p : e;
  } catch {
    return e;
  }
}
async function Lk(e, t = {}) {
  const r = t.maxWidth ?? 320, n = t.quality ?? 0.6;
  if (typeof document > "u" || !e.startsWith("data:image/")) return e;
  try {
    const i = await new Promise((p, g) => {
      const f = new Image();
      f.onload = () => p(f), f.onerror = g, f.src = e;
    }), o = i.naturalWidth, s = i.naturalHeight;
    if (!o || !s) return e;
    const c = o > r ? r / o : 1, l = Math.round(o * c), u = Math.round(s * c), a = document.createElement("canvas");
    a.width = l, a.height = u;
    const h = a.getContext("2d");
    if (!h) return e;
    h.fillStyle = "#fff", h.fillRect(0, 0, l, u), h.drawImage(i, 0, 0, l, u);
    const d = a.toDataURL("image/jpeg", n);
    return d.length < e.length ? d : e;
  } catch {
    return e;
  }
}
var _k = Object.defineProperty, Ik = (e, t, r) => t in e ? _k(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r, Z = (e, t, r) => Ik(e, typeof t != "symbol" ? t + "" : t, r), yu, Ok = Object.defineProperty, Nk = (e, t, r) => t in e ? Ok(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r, bu = (e, t, r) => Nk(e, typeof t != "symbol" ? t + "" : t, r), ct = /* @__PURE__ */ ((e) => (e[e.Document = 0] = "Document", e[e.DocumentType = 1] = "DocumentType", e[e.Element = 2] = "Element", e[e.Text = 3] = "Text", e[e.CDATA = 4] = "CDATA", e[e.Comment = 5] = "Comment", e))(ct || {});
const ku = {
  Node: [
    "childNodes",
    "parentNode",
    "parentElement",
    "textContent",
    "ownerDocument"
  ],
  ShadowRoot: ["host", "styleSheets"],
  Element: ["shadowRoot", "querySelector", "querySelectorAll"],
  MutationObserver: []
}, vu = {
  Node: ["contains", "getRootNode"],
  ShadowRoot: ["getSelection"],
  Element: [],
  MutationObserver: ["constructor"]
}, Vi = {}, Fp = {}, Pk = () => !!globalThis.Zone;
function tl(e) {
  if (Vi[e])
    return Vi[e];
  const t = globalThis[e], r = t.prototype, n = e in ku ? ku[e] : void 0, i = !!(n && // @ts-expect-error 2345
  n.every(
    (c) => {
      var l, u;
      return !!((u = (l = Object.getOwnPropertyDescriptor(r, c)) == null ? void 0 : l.get) != null && u.toString().includes("[native code]"));
    }
  )), o = e in vu ? vu[e] : void 0, s = !!(o && o.every(
    // @ts-expect-error 2345
    (c) => {
      var l;
      return typeof r[c] == "function" && ((l = r[c]) == null ? void 0 : l.toString().includes("[native code]"));
    }
  ));
  if (i && s && !Pk())
    return Vi[e] = t.prototype, t.prototype;
  try {
    const c = document.createElement("iframe");
    c.style.display = "none", document.body.appendChild(c);
    const l = c.contentWindow;
    if (!l) return t.prototype;
    const u = l[e].prototype;
    if (!u)
      return c.remove(), r;
    const a = navigator.userAgent;
    return a.includes("Safari") && !a.includes("Chrome") ? (c.classList.add("rr-block"), c.setAttribute("__rrwebUntaintedMutationObserver", ""), Fp[e] = () => c.remove()) : c.remove(), Vi[e] = u;
  } catch {
    return r;
  }
}
const Cs = {};
function Mr(e, t, r) {
  var n;
  const i = `${e}.${String(r)}`;
  if (Cs[i])
    return Cs[i].call(
      t
    );
  const o = tl(e), s = (n = Object.getOwnPropertyDescriptor(
    o,
    r
  )) == null ? void 0 : n.get;
  return s ? (Cs[i] = s, s.call(t)) : t[r];
}
const Ms = {};
function Up(e, t, r) {
  const n = `${e}.${String(r)}`;
  if (Ms[n])
    return Ms[n].bind(
      t
    );
  const o = tl(e)[r];
  return typeof o != "function" ? t[r] : (Ms[n] = o, o.bind(t));
}
function $k(e) {
  return Mr("Node", e, "ownerDocument");
}
function zk(e) {
  return Mr("Node", e, "childNodes");
}
function Dk(e) {
  return Mr("Node", e, "parentNode");
}
function Fk(e) {
  return Mr("Node", e, "parentElement");
}
function Uk(e) {
  return Mr("Node", e, "textContent");
}
function Bk(e, t) {
  return Up("Node", e, "contains")(t);
}
function qk(e) {
  return Up("Node", e, "getRootNode")();
}
function Wk(e) {
  return !e || !("host" in e) ? null : Mr("ShadowRoot", e, "host");
}
function Hk(e) {
  return e.styleSheets;
}
function jk(e) {
  return !e || !("shadowRoot" in e) ? null : Mr("Element", e, "shadowRoot");
}
function Yk(e, t) {
  return Mr("Element", e, "querySelector")(t);
}
function Vk(e, t) {
  return Mr("Element", e, "querySelectorAll")(t);
}
function Kk() {
  return [
    tl("MutationObserver").constructor,
    Fp.MutationObserver ?? (() => {
    })
  ];
}
let Bp = Date.now;
/* @__PURE__ */ /[1-9][0-9]{12}/.test(Date.now().toString()) || (Bp = () => (/* @__PURE__ */ new Date()).getTime());
function Xk(e, t, r) {
  try {
    if (!(t in e))
      return () => {
      };
    const n = e[t], i = r(n);
    return typeof i == "function" && (i.prototype = i.prototype || {}, Object.defineProperties(i, {
      __rrweb_original__: {
        enumerable: !1,
        value: n
      }
    })), e[t] = i, () => {
      e[t] = n;
    };
  } catch {
    return () => {
    };
  }
}
const xt = {
  ownerDocument: $k,
  childNodes: zk,
  parentNode: Dk,
  parentElement: Fk,
  textContent: Uk,
  contains: Bk,
  getRootNode: qk,
  host: Wk,
  styleSheets: Hk,
  shadowRoot: jk,
  querySelector: Yk,
  querySelectorAll: Vk,
  nowTimestamp: Bp,
  mutationObserverCtor: Kk,
  patch: Xk
};
function qp(e) {
  return e.nodeType === e.ELEMENT_NODE;
}
function di(e) {
  const t = (
    // anchor and textarea elements also have a `host` property
    // but only shadow roots have a `mode` property
    e && "host" in e && "mode" in e && xt.host(e) || null
  );
  return !!(t && "shadowRoot" in t && xt.shadowRoot(t) === e);
}
function pi(e) {
  return Object.prototype.toString.call(e) === "[object ShadowRoot]";
}
function Gk(e) {
  return e.includes(" background-clip: text;") && !e.includes(" -webkit-background-clip: text;") && (e = e.replace(
    /\sbackground-clip:\s*text;/g,
    " -webkit-background-clip: text; background-clip: text;"
  )), e;
}
function Jk(e) {
  const { cssText: t } = e;
  if (t.split('"').length < 3) return t;
  const r = ["@import", `url(${JSON.stringify(e.href)})`];
  return e.layerName === "" ? r.push("layer") : e.layerName && r.push(`layer(${e.layerName})`), e.supportsText && r.push(`supports(${e.supportsText})`), e.media.length && r.push(e.media.mediaText), r.join(" ") + ";";
}
function qa(e) {
  try {
    const t = e.rules || e.cssRules;
    if (!t)
      return null;
    let r = e.href;
    !r && e.ownerNode && (r = e.ownerNode.baseURI);
    const n = Array.from(
      t,
      (i) => Wp(i, r)
    ).join("");
    return Gk(n);
  } catch {
    return null;
  }
}
function Wp(e, t) {
  if (Qk(e)) {
    let r;
    try {
      r = // for same-origin stylesheets,
      // we can access the imported stylesheet rules directly
      qa(e.styleSheet) || // work around browser issues with the raw string `@import url(...)` statement
      Jk(e);
    } catch {
      r = e.cssText;
    }
    return e.styleSheet.href ? yo(r, e.styleSheet.href) : r;
  } else {
    let r = e.cssText;
    return ev(e) && e.selectorText.includes(":") && (r = Zk(r)), t ? yo(r, t) : r;
  }
}
function Zk(e) {
  const t = /(\[(?:[\w-]+)[^\\])(:(?:[\w-]+)\])/gm;
  return e.replace(t, "$1\\$2");
}
function Qk(e) {
  return "styleSheet" in e;
}
function ev(e) {
  return "selectorText" in e;
}
class Hp {
  constructor() {
    bu(this, "idNodeMap", /* @__PURE__ */ new Map()), bu(this, "nodeMetaMap", /* @__PURE__ */ new WeakMap());
  }
  getId(t) {
    var r;
    return t ? ((r = this.getMeta(t)) == null ? void 0 : r.id) ?? -1 : -1;
  }
  getNode(t) {
    return this.idNodeMap.get(t) || null;
  }
  getIds() {
    return Array.from(this.idNodeMap.keys());
  }
  getMeta(t) {
    return this.nodeMetaMap.get(t) || null;
  }
  // removes the node from idNodeMap
  // doesn't remove the node from nodeMetaMap
  removeNodeFromMap(t) {
    const r = this.getId(t);
    this.idNodeMap.delete(r), t.childNodes && t.childNodes.forEach(
      (n) => this.removeNodeFromMap(n)
    );
  }
  has(t) {
    return this.idNodeMap.has(t);
  }
  hasNode(t) {
    return this.nodeMetaMap.has(t);
  }
  add(t, r) {
    const n = r.id;
    this.idNodeMap.set(n, t), this.nodeMetaMap.set(t, r);
  }
  replace(t, r) {
    const n = this.getNode(t);
    if (n) {
      const i = this.nodeMetaMap.get(n);
      i && this.nodeMetaMap.set(r, i);
    }
    this.idNodeMap.set(t, r);
  }
  reset() {
    this.idNodeMap = /* @__PURE__ */ new Map(), this.nodeMetaMap = /* @__PURE__ */ new WeakMap();
  }
}
function tv() {
  return new Hp();
}
function mo({
  element: e,
  maskInputOptions: t,
  tagName: r,
  type: n,
  value: i,
  maskInputFn: o
}) {
  let s = i || "";
  const c = n && gn(n);
  return (t[r.toLowerCase()] || c && t[c]) && (o ? s = o(s, e) : s = "*".repeat(s.length)), s;
}
function gn(e) {
  return e.toLowerCase();
}
const wu = "__rrweb_original__";
function rv(e) {
  const t = e.getContext("2d");
  if (!t) return !0;
  const r = 50;
  for (let n = 0; n < e.width; n += r)
    for (let i = 0; i < e.height; i += r) {
      const o = t.getImageData, s = wu in o ? o[wu] : o;
      if (new Uint32Array(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access
        s.call(
          t,
          n,
          i,
          Math.min(r, e.width - n),
          Math.min(r, e.height - i)
        ).data.buffer
      ).some((l) => l !== 0)) return !1;
    }
  return !0;
}
function go(e) {
  const t = e.type;
  return e.hasAttribute("data-rr-is-password") ? "password" : t ? (
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
    gn(t)
  ) : null;
}
function jp(e, t) {
  let r;
  try {
    r = new URL(e, t ?? window.location.href);
  } catch {
    return null;
  }
  const n = /\.([0-9a-z]+)(?:$)/i, i = r.pathname.match(n);
  return (i == null ? void 0 : i[1]) ?? null;
}
function nv(e) {
  let t = "";
  return e.indexOf("//") > -1 ? t = e.split("/").slice(0, 3).join("/") : t = e.split("/")[0], t = t.split("?")[0], t;
}
const iv = /url\((?:(')([^']*)'|(")(.*?)"|([^)]*))\)/gm, ov = /^(?:[a-z+]+:)?\/\//i, sv = /^www\..*/i, av = /^(data:)([^,]*),(.*)/i;
function yo(e, t) {
  return (e || "").replace(
    iv,
    (r, n, i, o, s, c) => {
      const l = i || s || c, u = n || o || "";
      if (!l)
        return r;
      if (ov.test(l) || sv.test(l))
        return `url(${u}${l}${u})`;
      if (av.test(l))
        return `url(${u}${l}${u})`;
      if (l[0] === "/")
        return `url(${u}${nv(t) + l}${u})`;
      const a = t.split("/"), h = l.split("/");
      a.pop();
      for (const d of h)
        d !== "." && (d === ".." ? a.pop() : a.push(d));
      return `url(${u}${a.join("/")}${u})`;
    }
  );
}
function Ki(e, t = !1) {
  return t ? e.replace(/(\/\*[^*]*\*\/)|[\s;]/g, "") : e.replace(/(\/\*[^*]*\*\/)|[\s;]/g, "").replace(/0px/g, "0");
}
function lv(e, t, r = !1) {
  const n = Array.from(t.childNodes), i = [];
  let o = 0;
  if (n.length > 1 && e && typeof e == "string") {
    let s = Ki(e, r);
    const c = s.length / e.length;
    for (let l = 1; l < n.length; l++)
      if (n[l].textContent && typeof n[l].textContent == "string") {
        const u = Ki(
          n[l].textContent,
          r
        ), a = 100;
        let h = 3;
        for (; h < u.length && // keep consuming css identifiers (to get a decent chunk more quickly)
        (u[h].match(/[a-zA-Z0-9]/) || // substring needs to be unique to this section
        u.indexOf(u.substring(0, h), 1) !== -1); h++)
          ;
        for (; h < u.length; h++) {
          let d = u.substring(0, h), p = s.split(d), g = -1;
          if (p.length === 2)
            g = p[0].length;
          else if (p.length > 2 && p[0] === "" && n[l - 1].textContent !== "")
            g = s.indexOf(d, 1);
          else if (p.length === 1) {
            if (d = d.substring(
              0,
              d.length - 1
            ), p = s.split(d), p.length <= 1)
              return i.push(e), i;
            h = a + 1;
          } else h === u.length - 1 && (g = s.indexOf(d));
          if (p.length >= 2 && h > a) {
            const f = n[l - 1].textContent;
            if (f && typeof f == "string") {
              const y = Ki(f).length;
              g = s.indexOf(d, y);
            }
            g === -1 && (g = p[0].length);
          }
          if (g !== -1) {
            let f = Math.floor(g / c);
            for (; f > 0 && f < e.length; ) {
              if (o += 1, o > 50 * n.length)
                return i.push(e), i;
              const y = Ki(
                e.substring(0, f),
                r
              );
              if (y.length === g) {
                i.push(e.substring(0, f)), e = e.substring(f), s = s.substring(g);
                break;
              } else y.length < g ? f += Math.max(
                1,
                Math.floor((g - y.length) / c)
              ) : f -= Math.max(
                1,
                Math.floor((y.length - g) * c)
              );
            }
            break;
          }
        }
      }
  }
  return i.push(e), i;
}
function cv(e, t) {
  return lv(e, t).join("/* rr_split */");
}
let uv = 1;
const dv = new RegExp("[^a-z0-9-_:]"), yi = -2;
function Yp() {
  return uv++;
}
function pv(e) {
  if (e instanceof HTMLFormElement)
    return "form";
  const t = gn(e.tagName);
  return dv.test(t) ? "div" : t;
}
let _n, xu;
const hv = /^[^ \t\n\r\u000c]+/, fv = /^[, \t\n\r\u000c]+/;
function mv(e, t) {
  if (t.trim() === "")
    return t;
  let r = 0;
  function n(o) {
    let s;
    const c = o.exec(t.substring(r));
    return c ? (s = c[0], r += s.length, s) : "";
  }
  const i = [];
  for (; n(fv), !(r >= t.length); ) {
    let o = n(hv);
    if (o.slice(-1) === ",")
      o = $n(e, o.substring(0, o.length - 1)), i.push(o);
    else {
      let s = "";
      o = $n(e, o);
      let c = !1;
      for (; ; ) {
        const l = t.charAt(r);
        if (l === "") {
          i.push((o + s).trim());
          break;
        } else if (c)
          l === ")" && (c = !1);
        else if (l === ",") {
          r += 1, i.push((o + s).trim());
          break;
        } else l === "(" && (c = !0);
        s += l, r += 1;
      }
    }
  }
  return i.join(", ");
}
const Su = /* @__PURE__ */ new WeakMap();
function $n(e, t) {
  return !t || t.trim() === "" ? t : rl(e, t);
}
function gv(e) {
  return !!(e.tagName === "svg" || e.ownerSVGElement);
}
function rl(e, t) {
  let r = Su.get(e);
  if (r || (r = e.createElement("a"), Su.set(e, r)), !t)
    t = "";
  else if (t.startsWith("blob:") || t.startsWith("data:"))
    return t;
  return r.setAttribute("href", t), r.href;
}
function Vp(e, t, r, n) {
  return n && (r === "src" || r === "href" && !(t === "use" && n[0] === "#") || r === "xlink:href" && n[0] !== "#" || r === "background" && ["table", "td", "th"].includes(t) ? $n(e, n) : r === "srcset" ? mv(e, n) : r === "style" ? yo(n, rl(e)) : t === "object" && r === "data" ? $n(e, n) : n);
}
function Kp(e, t, r) {
  return ["video", "audio"].includes(e) && t === "autoplay";
}
function yv(e, t, r) {
  try {
    if (typeof t == "string") {
      if (e.classList.contains(t))
        return !0;
    } else
      for (let n = e.classList.length; n--; ) {
        const i = e.classList[n];
        if (t.test(i))
          return !0;
      }
    if (r)
      return e.matches(r);
  } catch {
  }
  return !1;
}
function bo(e, t, r) {
  if (!e) return !1;
  if (e.nodeType !== e.ELEMENT_NODE)
    return r ? bo(xt.parentNode(e), t, r) : !1;
  for (let n = e.classList.length; n--; ) {
    const i = e.classList[n];
    if (t.test(i))
      return !0;
  }
  return r ? bo(xt.parentNode(e), t, r) : !1;
}
function Xp(e, t, r, n) {
  let i;
  if (qp(e)) {
    if (i = e, !xt.childNodes(i).length)
      return !1;
  } else {
    if (xt.parentElement(e) === null)
      return !1;
    i = xt.parentElement(e);
  }
  try {
    if (typeof t == "string") {
      if (n) {
        if (i.closest(`.${t}`)) return !0;
      } else if (i.classList.contains(t)) return !0;
    } else if (bo(i, t, n)) return !0;
    if (r) {
      if (n) {
        if (i.closest(r)) return !0;
      } else if (i.matches(r)) return !0;
    }
  } catch {
  }
  return !1;
}
function bv(e, t, r) {
  const n = e.contentWindow;
  if (!n)
    return;
  let i = !1, o;
  try {
    o = n.document.readyState;
  } catch {
    return;
  }
  if (o !== "complete") {
    const c = setTimeout(() => {
      i || (t(), i = !0);
    }, r);
    e.addEventListener("load", () => {
      clearTimeout(c), i = !0, t();
    });
    return;
  }
  const s = "about:blank";
  if (n.location.href !== s || e.src === s || e.src === "")
    return setTimeout(t, 0), e.addEventListener("load", t);
  e.addEventListener("load", t);
}
function kv(e, t, r) {
  let n = !1, i;
  try {
    i = e.sheet;
  } catch {
    return;
  }
  if (i) return;
  const o = setTimeout(() => {
    n || (t(), n = !0);
  }, r);
  e.addEventListener("load", () => {
    clearTimeout(o), n = !0, t();
  });
}
function vv(e, t) {
  const {
    doc: r,
    mirror: n,
    blockClass: i,
    blockSelector: o,
    needsMask: s,
    inlineStylesheet: c,
    maskInputOptions: l = {},
    maskTextFn: u,
    maskInputFn: a,
    dataURLOptions: h = {},
    inlineImages: d,
    recordCanvas: p,
    keepIframeSrcFn: g,
    newlyAddedElement: f = !1,
    cssCaptured: y = !1
  } = t, C = wv(r, n);
  switch (e.nodeType) {
    case e.DOCUMENT_NODE:
      return e.compatMode !== "CSS1Compat" ? {
        type: ct.Document,
        childNodes: [],
        compatMode: e.compatMode
        // probably "BackCompat"
      } : {
        type: ct.Document,
        childNodes: []
      };
    case e.DOCUMENT_TYPE_NODE:
      return {
        type: ct.DocumentType,
        name: e.name,
        publicId: e.publicId,
        systemId: e.systemId,
        rootId: C
      };
    case e.ELEMENT_NODE:
      return Sv(e, {
        doc: r,
        blockClass: i,
        blockSelector: o,
        inlineStylesheet: c,
        maskInputOptions: l,
        maskInputFn: a,
        dataURLOptions: h,
        inlineImages: d,
        recordCanvas: p,
        keepIframeSrcFn: g,
        newlyAddedElement: f,
        rootId: C
      });
    case e.TEXT_NODE:
      return xv(e, {
        doc: r,
        needsMask: s,
        maskTextFn: u,
        rootId: C,
        cssCaptured: y
      });
    case e.CDATA_SECTION_NODE:
      return {
        type: ct.CDATA,
        textContent: "",
        rootId: C
      };
    case e.COMMENT_NODE:
      return {
        type: ct.Comment,
        textContent: xt.textContent(e) || "",
        rootId: C
      };
    default:
      return !1;
  }
}
function wv(e, t) {
  if (!t.hasNode(e)) return;
  const r = t.getId(e);
  return r === 1 ? void 0 : r;
}
function xv(e, t) {
  const { needsMask: r, maskTextFn: n, rootId: i, cssCaptured: o } = t, s = xt.parentNode(e), c = s && s.tagName;
  let l = "";
  const u = c === "STYLE" ? !0 : void 0, a = c === "SCRIPT" ? !0 : void 0;
  return a ? l = "SCRIPT_PLACEHOLDER" : o || (l = xt.textContent(e), u && l && (l = yo(l, rl(t.doc)))), !u && !a && l && r && (l = n ? n(l, xt.parentElement(e)) : l.replace(/[\S]/g, "*")), {
    type: ct.Text,
    textContent: l || "",
    rootId: i
  };
}
function Sv(e, t) {
  const {
    doc: r,
    blockClass: n,
    blockSelector: i,
    inlineStylesheet: o,
    maskInputOptions: s = {},
    maskInputFn: c,
    dataURLOptions: l = {},
    inlineImages: u,
    recordCanvas: a,
    keepIframeSrcFn: h,
    newlyAddedElement: d = !1,
    rootId: p
  } = t, g = yv(e, n, i), f = pv(e);
  let y = {};
  const C = e.attributes.length;
  for (let v = 0; v < C; v++) {
    const T = e.attributes[v];
    Kp(f, T.name, T.value) || (y[T.name] = Vp(
      r,
      f,
      gn(T.name),
      T.value
    ));
  }
  if (f === "link" && o) {
    const v = Array.from(r.styleSheets).find((S) => S.href === e.href);
    let T = null;
    v && (T = qa(v)), T && (delete y.rel, delete y.href, y._cssText = T);
  }
  if (f === "style" && e.sheet) {
    let v = qa(
      e.sheet
    );
    v && (e.childNodes.length > 1 && (v = cv(v, e)), y._cssText = v);
  }
  if (["input", "textarea", "select"].includes(f)) {
    const v = e.value, T = e.checked;
    y.type !== "radio" && y.type !== "checkbox" && y.type !== "submit" && y.type !== "button" && v ? y.value = mo({
      element: e,
      type: go(e),
      tagName: f,
      value: v,
      maskInputOptions: s,
      maskInputFn: c
    }) : T && (y.checked = T);
  }
  if (f === "option" && (e.selected && !s.select ? y.selected = !0 : delete y.selected), f === "dialog" && e.open && (y.rr_open_mode = e.matches("dialog:modal") ? "modal" : "non-modal"), f === "canvas" && a) {
    if (e.__context === "2d")
      rv(e) || (y.rr_dataURL = e.toDataURL(
        l.type,
        l.quality
      ));
    else if (!("__context" in e)) {
      const v = e.toDataURL(
        l.type,
        l.quality
      ), T = r.createElement("canvas");
      T.width = e.width, T.height = e.height;
      const S = T.toDataURL(
        l.type,
        l.quality
      );
      v !== S && (y.rr_dataURL = v);
    }
  }
  if (f === "img" && u) {
    _n || (_n = r.createElement("canvas"), xu = _n.getContext("2d"));
    const v = e, T = v.currentSrc || v.getAttribute("src") || "<unknown-src>", S = v.crossOrigin, E = () => {
      v.removeEventListener("load", E);
      try {
        _n.width = v.naturalWidth, _n.height = v.naturalHeight, xu.drawImage(v, 0, 0), y.rr_dataURL = _n.toDataURL(
          l.type,
          l.quality
        );
      } catch (A) {
        if (v.crossOrigin !== "anonymous") {
          v.crossOrigin = "anonymous", v.complete && v.naturalWidth !== 0 ? E() : v.addEventListener("load", E);
          return;
        } else
          console.warn(
            `Cannot inline img src=${T}! Error: ${A}`
          );
      }
      v.crossOrigin === "anonymous" && (S ? y.crossOrigin = S : v.removeAttribute("crossorigin"));
    };
    v.complete && v.naturalWidth !== 0 ? E() : v.addEventListener("load", E);
  }
  if (["audio", "video"].includes(f)) {
    const v = y;
    v.rr_mediaState = e.paused ? "paused" : "played", v.rr_mediaCurrentTime = e.currentTime, v.rr_mediaPlaybackRate = e.playbackRate, v.rr_mediaMuted = e.muted, v.rr_mediaLoop = e.loop, v.rr_mediaVolume = e.volume;
  }
  if (d || (e.scrollLeft && (y.rr_scrollLeft = e.scrollLeft), e.scrollTop && (y.rr_scrollTop = e.scrollTop)), g) {
    const { width: v, height: T } = e.getBoundingClientRect();
    y = {
      class: y.class,
      rr_width: `${v}px`,
      rr_height: `${T}px`
    };
  }
  f === "iframe" && !h(y.src) && (e.contentDocument || (y.rr_src = y.src), delete y.src);
  let w;
  try {
    customElements.get(f) && (w = !0);
  } catch {
  }
  return {
    type: ct.Element,
    tagName: f,
    attributes: y,
    childNodes: [],
    isSVG: gv(e) || void 0,
    needBlock: g,
    rootId: p,
    isCustom: w
  };
}
function Ye(e) {
  return e == null ? "" : e.toLowerCase();
}
function Gp(e) {
  return e === !0 || e === "all" ? {
    script: !0,
    comment: !0,
    headFavicon: !0,
    headWhitespace: !0,
    headMetaSocial: !0,
    headMetaRobots: !0,
    headMetaHttpEquiv: !0,
    headMetaVerification: !0,
    // the following are off for slimDOMOptions === true,
    // as they destroy some (hidden) info:
    headMetaAuthorship: e === "all",
    headMetaDescKeywords: e === "all",
    headTitleMutations: e === "all"
  } : e || {};
}
function Ev(e, t) {
  if (t.comment && e.type === ct.Comment)
    return !0;
  if (e.type === ct.Element) {
    if (t.script && // script tag
    (e.tagName === "script" || // (module)preload link
    e.tagName === "link" && (e.attributes.rel === "preload" && e.attributes.as === "script" || e.attributes.rel === "modulepreload") || // prefetch link
    e.tagName === "link" && e.attributes.rel === "prefetch" && typeof e.attributes.href == "string" && jp(e.attributes.href) === "js"))
      return !0;
    if (t.headFavicon && (e.tagName === "link" && e.attributes.rel === "shortcut icon" || e.tagName === "meta" && (Ye(e.attributes.name).match(
      /^msapplication-tile(image|color)$/
    ) || Ye(e.attributes.name) === "application-name" || Ye(e.attributes.rel) === "icon" || Ye(e.attributes.rel) === "apple-touch-icon" || Ye(e.attributes.rel) === "shortcut icon")))
      return !0;
    if (e.tagName === "meta") {
      if (t.headMetaDescKeywords && Ye(e.attributes.name).match(/^description|keywords$/))
        return !0;
      if (t.headMetaSocial && (Ye(e.attributes.property).match(/^(og|twitter|fb):/) || // og = opengraph (facebook)
      Ye(e.attributes.name).match(/^(og|twitter):/) || Ye(e.attributes.name) === "pinterest"))
        return !0;
      if (t.headMetaRobots && (Ye(e.attributes.name) === "robots" || Ye(e.attributes.name) === "googlebot" || Ye(e.attributes.name) === "bingbot"))
        return !0;
      if (t.headMetaHttpEquiv && e.attributes["http-equiv"] !== void 0)
        return !0;
      if (t.headMetaAuthorship && (Ye(e.attributes.name) === "author" || Ye(e.attributes.name) === "generator" || Ye(e.attributes.name) === "framework" || Ye(e.attributes.name) === "publisher" || Ye(e.attributes.name) === "progid" || Ye(e.attributes.property).match(/^article:/) || Ye(e.attributes.property).match(/^product:/)))
        return !0;
      if (t.headMetaVerification && (Ye(e.attributes.name) === "google-site-verification" || Ye(e.attributes.name) === "yandex-verification" || Ye(e.attributes.name) === "csrf-token" || Ye(e.attributes.name) === "p:domain_verify" || Ye(e.attributes.name) === "verify-v1" || Ye(e.attributes.name) === "verification" || Ye(e.attributes.name) === "shopify-checkout-api-token"))
        return !0;
    }
  }
  return !1;
}
function zn(e, t) {
  const {
    doc: r,
    mirror: n,
    blockClass: i,
    blockSelector: o,
    maskTextClass: s,
    maskTextSelector: c,
    skipChild: l = !1,
    inlineStylesheet: u = !0,
    maskInputOptions: a = {},
    maskTextFn: h,
    maskInputFn: d,
    slimDOMOptions: p,
    dataURLOptions: g = {},
    inlineImages: f = !1,
    recordCanvas: y = !1,
    onSerialize: C,
    onIframeLoad: w,
    iframeLoadTimeout: v = 5e3,
    onStylesheetLoad: T,
    stylesheetLoadTimeout: S = 5e3,
    keepIframeSrcFn: E = () => !1,
    newlyAddedElement: A = !1,
    cssCaptured: O = !1
  } = t;
  let { needsMask: D } = t, { preserveWhiteSpace: $ = !0 } = t;
  D || (D = Xp(
    e,
    s,
    c,
    D === void 0
  ));
  const re = vv(e, {
    doc: r,
    mirror: n,
    blockClass: i,
    blockSelector: o,
    needsMask: D,
    inlineStylesheet: u,
    maskInputOptions: a,
    maskTextFn: h,
    maskInputFn: d,
    dataURLOptions: g,
    inlineImages: f,
    recordCanvas: y,
    keepIframeSrcFn: E,
    newlyAddedElement: A,
    cssCaptured: O
  });
  if (!re)
    return console.warn(e, "not serialized"), null;
  let W;
  n.hasNode(e) ? W = n.getId(e) : Ev(re, p) || !$ && re.type === ct.Text && !re.textContent.replace(/^\s+|\s+$/gm, "").length ? W = yi : W = Yp();
  const P = Object.assign(re, { id: W });
  if (n.add(e, P), W === yi)
    return null;
  C && C(e);
  let Pe = !l;
  if (P.type === ct.Element) {
    Pe = Pe && !P.needBlock, delete P.needBlock;
    const ke = xt.shadowRoot(e);
    ke && pi(ke) && (P.isShadowHost = !0);
  }
  if ((P.type === ct.Document || P.type === ct.Element) && Pe) {
    p.headWhitespace && P.type === ct.Element && P.tagName === "head" && ($ = !1);
    const ke = {
      doc: r,
      mirror: n,
      blockClass: i,
      blockSelector: o,
      needsMask: D,
      maskTextClass: s,
      maskTextSelector: c,
      skipChild: l,
      inlineStylesheet: u,
      maskInputOptions: a,
      maskTextFn: h,
      maskInputFn: d,
      slimDOMOptions: p,
      dataURLOptions: g,
      inlineImages: f,
      recordCanvas: y,
      preserveWhiteSpace: $,
      onSerialize: C,
      onIframeLoad: w,
      iframeLoadTimeout: v,
      onStylesheetLoad: T,
      stylesheetLoadTimeout: S,
      keepIframeSrcFn: E,
      cssCaptured: !1
    };
    if (!(P.type === ct.Element && P.tagName === "textarea" && P.attributes.value !== void 0)) {
      P.type === ct.Element && P.attributes._cssText !== void 0 && typeof P.attributes._cssText == "string" && (ke.cssCaptured = !0);
      for (const Le of Array.from(xt.childNodes(e))) {
        const je = zn(Le, ke);
        je && P.childNodes.push(je);
      }
    }
    let ge = null;
    if (qp(e) && (ge = xt.shadowRoot(e)))
      for (const Le of Array.from(xt.childNodes(ge))) {
        const je = zn(Le, ke);
        je && (pi(ge) && (je.isShadow = !0), P.childNodes.push(je));
      }
  }
  const Qe = xt.parentNode(e);
  return Qe && di(Qe) && pi(Qe) && (P.isShadow = !0), P.type === ct.Element && P.tagName === "iframe" && bv(
    e,
    () => {
      const ke = e.contentDocument;
      if (ke && w) {
        const ge = zn(ke, {
          doc: ke,
          mirror: n,
          blockClass: i,
          blockSelector: o,
          needsMask: D,
          maskTextClass: s,
          maskTextSelector: c,
          skipChild: !1,
          inlineStylesheet: u,
          maskInputOptions: a,
          maskTextFn: h,
          maskInputFn: d,
          slimDOMOptions: p,
          dataURLOptions: g,
          inlineImages: f,
          recordCanvas: y,
          preserveWhiteSpace: $,
          onSerialize: C,
          onIframeLoad: w,
          iframeLoadTimeout: v,
          onStylesheetLoad: T,
          stylesheetLoadTimeout: S,
          keepIframeSrcFn: E
        });
        ge && w(
          e,
          ge
        );
      }
    },
    v
  ), P.type === ct.Element && P.tagName === "link" && typeof P.attributes.rel == "string" && (P.attributes.rel === "stylesheet" || P.attributes.rel === "preload" && typeof P.attributes.href == "string" && jp(P.attributes.href) === "css") && kv(
    e,
    () => {
      if (T) {
        const ke = zn(e, {
          doc: r,
          mirror: n,
          blockClass: i,
          blockSelector: o,
          needsMask: D,
          maskTextClass: s,
          maskTextSelector: c,
          skipChild: !1,
          inlineStylesheet: u,
          maskInputOptions: a,
          maskTextFn: h,
          maskInputFn: d,
          slimDOMOptions: p,
          dataURLOptions: g,
          inlineImages: f,
          recordCanvas: y,
          preserveWhiteSpace: $,
          onSerialize: C,
          onIframeLoad: w,
          iframeLoadTimeout: v,
          onStylesheetLoad: T,
          stylesheetLoadTimeout: S,
          keepIframeSrcFn: E
        });
        ke && T(
          e,
          ke
        );
      }
    },
    S
  ), P;
}
function Cv(e, t) {
  const {
    mirror: r = new Hp(),
    blockClass: n = "rr-block",
    blockSelector: i = null,
    maskTextClass: o = "rr-mask",
    maskTextSelector: s = null,
    inlineStylesheet: c = !0,
    inlineImages: l = !1,
    recordCanvas: u = !1,
    maskAllInputs: a = !1,
    maskTextFn: h,
    maskInputFn: d,
    slimDOM: p = !1,
    dataURLOptions: g,
    preserveWhiteSpace: f,
    onSerialize: y,
    onIframeLoad: C,
    iframeLoadTimeout: w,
    onStylesheetLoad: v,
    stylesheetLoadTimeout: T,
    keepIframeSrcFn: S = () => !1
  } = t, E = a === !0 ? {
    color: !0,
    date: !0,
    "datetime-local": !0,
    email: !0,
    month: !0,
    number: !0,
    range: !0,
    search: !0,
    tel: !0,
    text: !0,
    time: !0,
    url: !0,
    week: !0,
    textarea: !0,
    select: !0,
    password: !0
  } : a === !1 ? {
    password: !0
  } : a, A = Gp(p);
  return zn(e, {
    doc: e,
    mirror: r,
    blockClass: n,
    blockSelector: i,
    maskTextClass: o,
    maskTextSelector: s,
    skipChild: !1,
    inlineStylesheet: c,
    maskInputOptions: E,
    maskTextFn: h,
    maskInputFn: d,
    slimDOMOptions: A,
    dataURLOptions: g,
    inlineImages: l,
    recordCanvas: u,
    preserveWhiteSpace: f,
    onSerialize: y,
    onIframeLoad: C,
    iframeLoadTimeout: w,
    onStylesheetLoad: v,
    stylesheetLoadTimeout: T,
    keepIframeSrcFn: S,
    newlyAddedElement: !1
  });
}
function Mv(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function Rv(e) {
  if (e.__esModule) return e;
  var t = e.default;
  if (typeof t == "function") {
    var r = function n() {
      return this instanceof n ? Reflect.construct(t, arguments, this.constructor) : t.apply(this, arguments);
    };
    r.prototype = t.prototype;
  } else r = {};
  return Object.defineProperty(r, "__esModule", { value: !0 }), Object.keys(e).forEach(function(n) {
    var i = Object.getOwnPropertyDescriptor(e, n);
    Object.defineProperty(r, n, i.get ? i : {
      enumerable: !0,
      get: function() {
        return e[n];
      }
    });
  }), r;
}
var Xi = { exports: {} }, Eu;
function Av() {
  if (Eu) return Xi.exports;
  Eu = 1;
  var e = String, t = function() {
    return { isColorSupported: !1, reset: e, bold: e, dim: e, italic: e, underline: e, inverse: e, hidden: e, strikethrough: e, black: e, red: e, green: e, yellow: e, blue: e, magenta: e, cyan: e, white: e, gray: e, bgBlack: e, bgRed: e, bgGreen: e, bgYellow: e, bgBlue: e, bgMagenta: e, bgCyan: e, bgWhite: e };
  };
  return Xi.exports = t(), Xi.exports.createColors = t, Xi.exports;
}
const Tv = {}, Lv = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: Tv
}, Symbol.toStringTag, { value: "Module" })), lr = /* @__PURE__ */ Rv(Lv);
var Rs, Cu;
function nl() {
  if (Cu) return Rs;
  Cu = 1;
  let e = /* @__PURE__ */ Av(), t = lr;
  class r extends Error {
    constructor(i, o, s, c, l, u) {
      super(i), this.name = "CssSyntaxError", this.reason = i, l && (this.file = l), c && (this.source = c), u && (this.plugin = u), typeof o < "u" && typeof s < "u" && (typeof o == "number" ? (this.line = o, this.column = s) : (this.line = o.line, this.column = o.column, this.endLine = s.line, this.endColumn = s.column)), this.setMessage(), Error.captureStackTrace && Error.captureStackTrace(this, r);
    }
    setMessage() {
      this.message = this.plugin ? this.plugin + ": " : "", this.message += this.file ? this.file : "<css input>", typeof this.line < "u" && (this.message += ":" + this.line + ":" + this.column), this.message += ": " + this.reason;
    }
    showSourceCode(i) {
      if (!this.source) return "";
      let o = this.source;
      i == null && (i = e.isColorSupported), t && i && (o = t(o));
      let s = o.split(/\r?\n/), c = Math.max(this.line - 3, 0), l = Math.min(this.line + 2, s.length), u = String(l).length, a, h;
      if (i) {
        let { bold: d, gray: p, red: g } = e.createColors(!0);
        a = (f) => d(g(f)), h = (f) => p(f);
      } else
        a = h = (d) => d;
      return s.slice(c, l).map((d, p) => {
        let g = c + 1 + p, f = " " + (" " + g).slice(-u) + " | ";
        if (g === this.line) {
          let y = h(f.replace(/\d/g, " ")) + d.slice(0, this.column - 1).replace(/[^\t]/g, " ");
          return a(">") + h(f) + d + `
 ` + y + a("^");
        }
        return " " + h(f) + d;
      }).join(`
`);
    }
    toString() {
      let i = this.showSourceCode();
      return i && (i = `

` + i + `
`), this.name + ": " + this.message + i;
    }
  }
  return Rs = r, r.default = r, Rs;
}
var Gi = {}, Mu;
function il() {
  return Mu || (Mu = 1, Gi.isClean = Symbol("isClean"), Gi.my = Symbol("my")), Gi;
}
var As, Ru;
function Jp() {
  if (Ru) return As;
  Ru = 1;
  const e = {
    after: `
`,
    beforeClose: `
`,
    beforeComment: `
`,
    beforeDecl: `
`,
    beforeOpen: " ",
    beforeRule: `
`,
    colon: ": ",
    commentLeft: " ",
    commentRight: " ",
    emptyBody: "",
    indent: "    ",
    semicolon: !1
  };
  function t(n) {
    return n[0].toUpperCase() + n.slice(1);
  }
  class r {
    constructor(i) {
      this.builder = i;
    }
    atrule(i, o) {
      let s = "@" + i.name, c = i.params ? this.rawValue(i, "params") : "";
      if (typeof i.raws.afterName < "u" ? s += i.raws.afterName : c && (s += " "), i.nodes)
        this.block(i, s + c);
      else {
        let l = (i.raws.between || "") + (o ? ";" : "");
        this.builder(s + c + l, i);
      }
    }
    beforeAfter(i, o) {
      let s;
      i.type === "decl" ? s = this.raw(i, null, "beforeDecl") : i.type === "comment" ? s = this.raw(i, null, "beforeComment") : o === "before" ? s = this.raw(i, null, "beforeRule") : s = this.raw(i, null, "beforeClose");
      let c = i.parent, l = 0;
      for (; c && c.type !== "root"; )
        l += 1, c = c.parent;
      if (s.includes(`
`)) {
        let u = this.raw(i, null, "indent");
        if (u.length)
          for (let a = 0; a < l; a++) s += u;
      }
      return s;
    }
    block(i, o) {
      let s = this.raw(i, "between", "beforeOpen");
      this.builder(o + s + "{", i, "start");
      let c;
      i.nodes && i.nodes.length ? (this.body(i), c = this.raw(i, "after")) : c = this.raw(i, "after", "emptyBody"), c && this.builder(c), this.builder("}", i, "end");
    }
    body(i) {
      let o = i.nodes.length - 1;
      for (; o > 0 && i.nodes[o].type === "comment"; )
        o -= 1;
      let s = this.raw(i, "semicolon");
      for (let c = 0; c < i.nodes.length; c++) {
        let l = i.nodes[c], u = this.raw(l, "before");
        u && this.builder(u), this.stringify(l, o !== c || s);
      }
    }
    comment(i) {
      let o = this.raw(i, "left", "commentLeft"), s = this.raw(i, "right", "commentRight");
      this.builder("/*" + o + i.text + s + "*/", i);
    }
    decl(i, o) {
      let s = this.raw(i, "between", "colon"), c = i.prop + s + this.rawValue(i, "value");
      i.important && (c += i.raws.important || " !important"), o && (c += ";"), this.builder(c, i);
    }
    document(i) {
      this.body(i);
    }
    raw(i, o, s) {
      let c;
      if (s || (s = o), o && (c = i.raws[o], typeof c < "u"))
        return c;
      let l = i.parent;
      if (s === "before" && (!l || l.type === "root" && l.first === i || l && l.type === "document"))
        return "";
      if (!l) return e[s];
      let u = i.root();
      if (u.rawCache || (u.rawCache = {}), typeof u.rawCache[s] < "u")
        return u.rawCache[s];
      if (s === "before" || s === "after")
        return this.beforeAfter(i, s);
      {
        let a = "raw" + t(s);
        this[a] ? c = this[a](u, i) : u.walk((h) => {
          if (c = h.raws[o], typeof c < "u") return !1;
        });
      }
      return typeof c > "u" && (c = e[s]), u.rawCache[s] = c, c;
    }
    rawBeforeClose(i) {
      let o;
      return i.walk((s) => {
        if (s.nodes && s.nodes.length > 0 && typeof s.raws.after < "u")
          return o = s.raws.after, o.includes(`
`) && (o = o.replace(/[^\n]+$/, "")), !1;
      }), o && (o = o.replace(/\S/g, "")), o;
    }
    rawBeforeComment(i, o) {
      let s;
      return i.walkComments((c) => {
        if (typeof c.raws.before < "u")
          return s = c.raws.before, s.includes(`
`) && (s = s.replace(/[^\n]+$/, "")), !1;
      }), typeof s > "u" ? s = this.raw(o, null, "beforeDecl") : s && (s = s.replace(/\S/g, "")), s;
    }
    rawBeforeDecl(i, o) {
      let s;
      return i.walkDecls((c) => {
        if (typeof c.raws.before < "u")
          return s = c.raws.before, s.includes(`
`) && (s = s.replace(/[^\n]+$/, "")), !1;
      }), typeof s > "u" ? s = this.raw(o, null, "beforeRule") : s && (s = s.replace(/\S/g, "")), s;
    }
    rawBeforeOpen(i) {
      let o;
      return i.walk((s) => {
        if (s.type !== "decl" && (o = s.raws.between, typeof o < "u"))
          return !1;
      }), o;
    }
    rawBeforeRule(i) {
      let o;
      return i.walk((s) => {
        if (s.nodes && (s.parent !== i || i.first !== s) && typeof s.raws.before < "u")
          return o = s.raws.before, o.includes(`
`) && (o = o.replace(/[^\n]+$/, "")), !1;
      }), o && (o = o.replace(/\S/g, "")), o;
    }
    rawColon(i) {
      let o;
      return i.walkDecls((s) => {
        if (typeof s.raws.between < "u")
          return o = s.raws.between.replace(/[^\s:]/g, ""), !1;
      }), o;
    }
    rawEmptyBody(i) {
      let o;
      return i.walk((s) => {
        if (s.nodes && s.nodes.length === 0 && (o = s.raws.after, typeof o < "u"))
          return !1;
      }), o;
    }
    rawIndent(i) {
      if (i.raws.indent) return i.raws.indent;
      let o;
      return i.walk((s) => {
        let c = s.parent;
        if (c && c !== i && c.parent && c.parent === i && typeof s.raws.before < "u") {
          let l = s.raws.before.split(`
`);
          return o = l[l.length - 1], o = o.replace(/\S/g, ""), !1;
        }
      }), o;
    }
    rawSemicolon(i) {
      let o;
      return i.walk((s) => {
        if (s.nodes && s.nodes.length && s.last.type === "decl" && (o = s.raws.semicolon, typeof o < "u"))
          return !1;
      }), o;
    }
    rawValue(i, o) {
      let s = i[o], c = i.raws[o];
      return c && c.value === s ? c.raw : s;
    }
    root(i) {
      this.body(i), i.raws.after && this.builder(i.raws.after);
    }
    rule(i) {
      this.block(i, this.rawValue(i, "selector")), i.raws.ownSemicolon && this.builder(i.raws.ownSemicolon, i, "end");
    }
    stringify(i, o) {
      if (!this[i.type])
        throw new Error(
          "Unknown AST node type " + i.type + ". Maybe you need to change PostCSS stringifier."
        );
      this[i.type](i, o);
    }
  }
  return As = r, r.default = r, As;
}
var Ts, Au;
function Ro() {
  if (Au) return Ts;
  Au = 1;
  let e = Jp();
  function t(r, n) {
    new e(n).stringify(r);
  }
  return Ts = t, t.default = t, Ts;
}
var Ls, Tu;
function Ao() {
  if (Tu) return Ls;
  Tu = 1;
  let { isClean: e, my: t } = il(), r = nl(), n = Jp(), i = Ro();
  function o(c, l) {
    let u = new c.constructor();
    for (let a in c) {
      if (!Object.prototype.hasOwnProperty.call(c, a) || a === "proxyCache") continue;
      let h = c[a], d = typeof h;
      a === "parent" && d === "object" ? l && (u[a] = l) : a === "source" ? u[a] = h : Array.isArray(h) ? u[a] = h.map((p) => o(p, u)) : (d === "object" && h !== null && (h = o(h)), u[a] = h);
    }
    return u;
  }
  class s {
    constructor(l = {}) {
      this.raws = {}, this[e] = !1, this[t] = !0;
      for (let u in l)
        if (u === "nodes") {
          this.nodes = [];
          for (let a of l[u])
            typeof a.clone == "function" ? this.append(a.clone()) : this.append(a);
        } else
          this[u] = l[u];
    }
    addToError(l) {
      if (l.postcssNode = this, l.stack && this.source && /\n\s{4}at /.test(l.stack)) {
        let u = this.source;
        l.stack = l.stack.replace(
          /\n\s{4}at /,
          `$&${u.input.from}:${u.start.line}:${u.start.column}$&`
        );
      }
      return l;
    }
    after(l) {
      return this.parent.insertAfter(this, l), this;
    }
    assign(l = {}) {
      for (let u in l)
        this[u] = l[u];
      return this;
    }
    before(l) {
      return this.parent.insertBefore(this, l), this;
    }
    cleanRaws(l) {
      delete this.raws.before, delete this.raws.after, l || delete this.raws.between;
    }
    clone(l = {}) {
      let u = o(this);
      for (let a in l)
        u[a] = l[a];
      return u;
    }
    cloneAfter(l = {}) {
      let u = this.clone(l);
      return this.parent.insertAfter(this, u), u;
    }
    cloneBefore(l = {}) {
      let u = this.clone(l);
      return this.parent.insertBefore(this, u), u;
    }
    error(l, u = {}) {
      if (this.source) {
        let { end: a, start: h } = this.rangeBy(u);
        return this.source.input.error(
          l,
          { column: h.column, line: h.line },
          { column: a.column, line: a.line },
          u
        );
      }
      return new r(l);
    }
    getProxyProcessor() {
      return {
        get(l, u) {
          return u === "proxyOf" ? l : u === "root" ? () => l.root().toProxy() : l[u];
        },
        set(l, u, a) {
          return l[u] === a || (l[u] = a, (u === "prop" || u === "value" || u === "name" || u === "params" || u === "important" || /* c8 ignore next */
          u === "text") && l.markDirty()), !0;
        }
      };
    }
    markDirty() {
      if (this[e]) {
        this[e] = !1;
        let l = this;
        for (; l = l.parent; )
          l[e] = !1;
      }
    }
    next() {
      if (!this.parent) return;
      let l = this.parent.index(this);
      return this.parent.nodes[l + 1];
    }
    positionBy(l, u) {
      let a = this.source.start;
      if (l.index)
        a = this.positionInside(l.index, u);
      else if (l.word) {
        u = this.toString();
        let h = u.indexOf(l.word);
        h !== -1 && (a = this.positionInside(h, u));
      }
      return a;
    }
    positionInside(l, u) {
      let a = u || this.toString(), h = this.source.start.column, d = this.source.start.line;
      for (let p = 0; p < l; p++)
        a[p] === `
` ? (h = 1, d += 1) : h += 1;
      return { column: h, line: d };
    }
    prev() {
      if (!this.parent) return;
      let l = this.parent.index(this);
      return this.parent.nodes[l - 1];
    }
    rangeBy(l) {
      let u = {
        column: this.source.start.column,
        line: this.source.start.line
      }, a = this.source.end ? {
        column: this.source.end.column + 1,
        line: this.source.end.line
      } : {
        column: u.column + 1,
        line: u.line
      };
      if (l.word) {
        let h = this.toString(), d = h.indexOf(l.word);
        d !== -1 && (u = this.positionInside(d, h), a = this.positionInside(d + l.word.length, h));
      } else
        l.start ? u = {
          column: l.start.column,
          line: l.start.line
        } : l.index && (u = this.positionInside(l.index)), l.end ? a = {
          column: l.end.column,
          line: l.end.line
        } : typeof l.endIndex == "number" ? a = this.positionInside(l.endIndex) : l.index && (a = this.positionInside(l.index + 1));
      return (a.line < u.line || a.line === u.line && a.column <= u.column) && (a = { column: u.column + 1, line: u.line }), { end: a, start: u };
    }
    raw(l, u) {
      return new n().raw(this, l, u);
    }
    remove() {
      return this.parent && this.parent.removeChild(this), this.parent = void 0, this;
    }
    replaceWith(...l) {
      if (this.parent) {
        let u = this, a = !1;
        for (let h of l)
          h === this ? a = !0 : a ? (this.parent.insertAfter(u, h), u = h) : this.parent.insertBefore(u, h);
        a || this.remove();
      }
      return this;
    }
    root() {
      let l = this;
      for (; l.parent && l.parent.type !== "document"; )
        l = l.parent;
      return l;
    }
    toJSON(l, u) {
      let a = {}, h = u == null;
      u = u || /* @__PURE__ */ new Map();
      let d = 0;
      for (let p in this) {
        if (!Object.prototype.hasOwnProperty.call(this, p) || p === "parent" || p === "proxyCache") continue;
        let g = this[p];
        if (Array.isArray(g))
          a[p] = g.map((f) => typeof f == "object" && f.toJSON ? f.toJSON(null, u) : f);
        else if (typeof g == "object" && g.toJSON)
          a[p] = g.toJSON(null, u);
        else if (p === "source") {
          let f = u.get(g.input);
          f == null && (f = d, u.set(g.input, d), d++), a[p] = {
            end: g.end,
            inputId: f,
            start: g.start
          };
        } else
          a[p] = g;
      }
      return h && (a.inputs = [...u.keys()].map((p) => p.toJSON())), a;
    }
    toProxy() {
      return this.proxyCache || (this.proxyCache = new Proxy(this, this.getProxyProcessor())), this.proxyCache;
    }
    toString(l = i) {
      l.stringify && (l = l.stringify);
      let u = "";
      return l(this, (a) => {
        u += a;
      }), u;
    }
    warn(l, u, a) {
      let h = { node: this };
      for (let d in a) h[d] = a[d];
      return l.warn(u, h);
    }
    get proxyOf() {
      return this;
    }
  }
  return Ls = s, s.default = s, Ls;
}
var _s, Lu;
function To() {
  if (Lu) return _s;
  Lu = 1;
  let e = Ao();
  class t extends e {
    constructor(n) {
      n && typeof n.value < "u" && typeof n.value != "string" && (n = { ...n, value: String(n.value) }), super(n), this.type = "decl";
    }
    get variable() {
      return this.prop.startsWith("--") || this.prop[0] === "$";
    }
  }
  return _s = t, t.default = t, _s;
}
var Is, _u;
function _v() {
  if (_u) return Is;
  _u = 1;
  let e = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";
  return Is = { nanoid: (n = 21) => {
    let i = "", o = n;
    for (; o--; )
      i += e[Math.random() * 64 | 0];
    return i;
  }, customAlphabet: (n, i = 21) => (o = i) => {
    let s = "", c = o;
    for (; c--; )
      s += n[Math.random() * n.length | 0];
    return s;
  } }, Is;
}
var Os, Iu;
function Zp() {
  if (Iu) return Os;
  Iu = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = lr, { existsSync: r, readFileSync: n } = lr, { dirname: i, join: o } = lr;
  function s(l) {
    return Buffer ? Buffer.from(l, "base64").toString() : window.atob(l);
  }
  class c {
    constructor(u, a) {
      if (a.map === !1) return;
      this.loadAnnotation(u), this.inline = this.startWith(this.annotation, "data:");
      let h = a.map ? a.map.prev : void 0, d = this.loadMap(a.from, h);
      !this.mapFile && a.from && (this.mapFile = a.from), this.mapFile && (this.root = i(this.mapFile)), d && (this.text = d);
    }
    consumer() {
      return this.consumerCache || (this.consumerCache = new e(this.text)), this.consumerCache;
    }
    decodeInline(u) {
      let a = /^data:application\/json;charset=utf-?8;base64,/, h = /^data:application\/json;base64,/, d = /^data:application\/json;charset=utf-?8,/, p = /^data:application\/json,/;
      if (d.test(u) || p.test(u))
        return decodeURIComponent(u.substr(RegExp.lastMatch.length));
      if (a.test(u) || h.test(u))
        return s(u.substr(RegExp.lastMatch.length));
      let g = u.match(/data:application\/json;([^,]+),/)[1];
      throw new Error("Unsupported source map encoding " + g);
    }
    getAnnotationURL(u) {
      return u.replace(/^\/\*\s*# sourceMappingURL=/, "").trim();
    }
    isMap(u) {
      return typeof u != "object" ? !1 : typeof u.mappings == "string" || typeof u._mappings == "string" || Array.isArray(u.sections);
    }
    loadAnnotation(u) {
      let a = u.match(/\/\*\s*# sourceMappingURL=/gm);
      if (!a) return;
      let h = u.lastIndexOf(a.pop()), d = u.indexOf("*/", h);
      h > -1 && d > -1 && (this.annotation = this.getAnnotationURL(u.substring(h, d)));
    }
    loadFile(u) {
      if (this.root = i(u), r(u))
        return this.mapFile = u, n(u, "utf-8").toString().trim();
    }
    loadMap(u, a) {
      if (a === !1) return !1;
      if (a) {
        if (typeof a == "string")
          return a;
        if (typeof a == "function") {
          let h = a(u);
          if (h) {
            let d = this.loadFile(h);
            if (!d)
              throw new Error(
                "Unable to load previous source map: " + h.toString()
              );
            return d;
          }
        } else {
          if (a instanceof e)
            return t.fromSourceMap(a).toString();
          if (a instanceof t)
            return a.toString();
          if (this.isMap(a))
            return JSON.stringify(a);
          throw new Error(
            "Unsupported previous source map format: " + a.toString()
          );
        }
      } else {
        if (this.inline)
          return this.decodeInline(this.annotation);
        if (this.annotation) {
          let h = this.annotation;
          return u && (h = o(i(u), h)), this.loadFile(h);
        }
      }
    }
    startWith(u, a) {
      return u ? u.substr(0, a.length) === a : !1;
    }
    withContent() {
      return !!(this.consumer().sourcesContent && this.consumer().sourcesContent.length > 0);
    }
  }
  return Os = c, c.default = c, Os;
}
var Ns, Ou;
function Lo() {
  if (Ou) return Ns;
  Ou = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = lr, { fileURLToPath: r, pathToFileURL: n } = lr, { isAbsolute: i, resolve: o } = lr, { nanoid: s } = /* @__PURE__ */ _v(), c = lr, l = nl(), u = Zp(), a = Symbol("fromOffsetCache"), h = !!(e && t), d = !!(o && i);
  class p {
    constructor(f, y = {}) {
      if (f === null || typeof f > "u" || typeof f == "object" && !f.toString)
        throw new Error(`PostCSS received ${f} instead of CSS string`);
      if (this.css = f.toString(), this.css[0] === "\uFEFF" || this.css[0] === "￾" ? (this.hasBOM = !0, this.css = this.css.slice(1)) : this.hasBOM = !1, y.from && (!d || /^\w+:\/\//.test(y.from) || i(y.from) ? this.file = y.from : this.file = o(y.from)), d && h) {
        let C = new u(this.css, y);
        if (C.text) {
          this.map = C;
          let w = C.consumer().file;
          !this.file && w && (this.file = this.mapResolve(w));
        }
      }
      this.file || (this.id = "<input css " + s(6) + ">"), this.map && (this.map.file = this.from);
    }
    error(f, y, C, w = {}) {
      let v, T, S;
      if (y && typeof y == "object") {
        let A = y, O = C;
        if (typeof A.offset == "number") {
          let D = this.fromOffset(A.offset);
          y = D.line, C = D.col;
        } else
          y = A.line, C = A.column;
        if (typeof O.offset == "number") {
          let D = this.fromOffset(O.offset);
          T = D.line, S = D.col;
        } else
          T = O.line, S = O.column;
      } else if (!C) {
        let A = this.fromOffset(y);
        y = A.line, C = A.col;
      }
      let E = this.origin(y, C, T, S);
      return E ? v = new l(
        f,
        E.endLine === void 0 ? E.line : { column: E.column, line: E.line },
        E.endLine === void 0 ? E.column : { column: E.endColumn, line: E.endLine },
        E.source,
        E.file,
        w.plugin
      ) : v = new l(
        f,
        T === void 0 ? y : { column: C, line: y },
        T === void 0 ? C : { column: S, line: T },
        this.css,
        this.file,
        w.plugin
      ), v.input = { column: C, endColumn: S, endLine: T, line: y, source: this.css }, this.file && (n && (v.input.url = n(this.file).toString()), v.input.file = this.file), v;
    }
    fromOffset(f) {
      let y, C;
      if (this[a])
        C = this[a];
      else {
        let v = this.css.split(`
`);
        C = new Array(v.length);
        let T = 0;
        for (let S = 0, E = v.length; S < E; S++)
          C[S] = T, T += v[S].length + 1;
        this[a] = C;
      }
      y = C[C.length - 1];
      let w = 0;
      if (f >= y)
        w = C.length - 1;
      else {
        let v = C.length - 2, T;
        for (; w < v; )
          if (T = w + (v - w >> 1), f < C[T])
            v = T - 1;
          else if (f >= C[T + 1])
            w = T + 1;
          else {
            w = T;
            break;
          }
      }
      return {
        col: f - C[w] + 1,
        line: w + 1
      };
    }
    mapResolve(f) {
      return /^\w+:\/\//.test(f) ? f : o(this.map.consumer().sourceRoot || this.map.root || ".", f);
    }
    origin(f, y, C, w) {
      if (!this.map) return !1;
      let v = this.map.consumer(), T = v.originalPositionFor({ column: y, line: f });
      if (!T.source) return !1;
      let S;
      typeof C == "number" && (S = v.originalPositionFor({ column: w, line: C }));
      let E;
      i(T.source) ? E = n(T.source) : E = new URL(
        T.source,
        this.map.consumer().sourceRoot || n(this.map.mapFile)
      );
      let A = {
        column: T.column,
        endColumn: S && S.column,
        endLine: S && S.line,
        line: T.line,
        url: E.toString()
      };
      if (E.protocol === "file:")
        if (r)
          A.file = r(E);
        else
          throw new Error("file: protocol is not available in this PostCSS build");
      let O = v.sourceContentFor(T.source);
      return O && (A.source = O), A;
    }
    toJSON() {
      let f = {};
      for (let y of ["hasBOM", "css", "file", "id"])
        this[y] != null && (f[y] = this[y]);
      return this.map && (f.map = { ...this.map }, f.map.consumerCache && (f.map.consumerCache = void 0)), f;
    }
    get from() {
      return this.file || this.id;
    }
  }
  return Ns = p, p.default = p, c && c.registerInput && c.registerInput(p), Ns;
}
var Ps, Nu;
function Qp() {
  if (Nu) return Ps;
  Nu = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = lr, { dirname: r, relative: n, resolve: i, sep: o } = lr, { pathToFileURL: s } = lr, c = Lo(), l = !!(e && t), u = !!(r && i && n && o);
  class a {
    constructor(d, p, g, f) {
      this.stringify = d, this.mapOpts = g.map || {}, this.root = p, this.opts = g, this.css = f, this.originalCSS = f, this.usesFileUrls = !this.mapOpts.from && this.mapOpts.absolute, this.memoizedFileURLs = /* @__PURE__ */ new Map(), this.memoizedPaths = /* @__PURE__ */ new Map(), this.memoizedURLs = /* @__PURE__ */ new Map();
    }
    addAnnotation() {
      let d;
      this.isInline() ? d = "data:application/json;base64," + this.toBase64(this.map.toString()) : typeof this.mapOpts.annotation == "string" ? d = this.mapOpts.annotation : typeof this.mapOpts.annotation == "function" ? d = this.mapOpts.annotation(this.opts.to, this.root) : d = this.outputFile() + ".map";
      let p = `
`;
      this.css.includes(`\r
`) && (p = `\r
`), this.css += p + "/*# sourceMappingURL=" + d + " */";
    }
    applyPrevMaps() {
      for (let d of this.previous()) {
        let p = this.toUrl(this.path(d.file)), g = d.root || r(d.file), f;
        this.mapOpts.sourcesContent === !1 ? (f = new e(d.text), f.sourcesContent && (f.sourcesContent = null)) : f = d.consumer(), this.map.applySourceMap(f, p, this.toUrl(this.path(g)));
      }
    }
    clearAnnotation() {
      if (this.mapOpts.annotation !== !1)
        if (this.root) {
          let d;
          for (let p = this.root.nodes.length - 1; p >= 0; p--)
            d = this.root.nodes[p], d.type === "comment" && d.text.indexOf("# sourceMappingURL=") === 0 && this.root.removeChild(p);
        } else this.css && (this.css = this.css.replace(/\n*?\/\*#[\S\s]*?\*\/$/gm, ""));
    }
    generate() {
      if (this.clearAnnotation(), u && l && this.isMap())
        return this.generateMap();
      {
        let d = "";
        return this.stringify(this.root, (p) => {
          d += p;
        }), [d];
      }
    }
    generateMap() {
      if (this.root)
        this.generateString();
      else if (this.previous().length === 1) {
        let d = this.previous()[0].consumer();
        d.file = this.outputFile(), this.map = t.fromSourceMap(d, {
          ignoreInvalidMapping: !0
        });
      } else
        this.map = new t({
          file: this.outputFile(),
          ignoreInvalidMapping: !0
        }), this.map.addMapping({
          generated: { column: 0, line: 1 },
          original: { column: 0, line: 1 },
          source: this.opts.from ? this.toUrl(this.path(this.opts.from)) : "<no source>"
        });
      return this.isSourcesContent() && this.setSourcesContent(), this.root && this.previous().length > 0 && this.applyPrevMaps(), this.isAnnotation() && this.addAnnotation(), this.isInline() ? [this.css] : [this.css, this.map];
    }
    generateString() {
      this.css = "", this.map = new t({
        file: this.outputFile(),
        ignoreInvalidMapping: !0
      });
      let d = 1, p = 1, g = "<no source>", f = {
        generated: { column: 0, line: 0 },
        original: { column: 0, line: 0 },
        source: ""
      }, y, C;
      this.stringify(this.root, (w, v, T) => {
        if (this.css += w, v && T !== "end" && (f.generated.line = d, f.generated.column = p - 1, v.source && v.source.start ? (f.source = this.sourcePath(v), f.original.line = v.source.start.line, f.original.column = v.source.start.column - 1, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, this.map.addMapping(f))), y = w.match(/\n/g), y ? (d += y.length, C = w.lastIndexOf(`
`), p = w.length - C) : p += w.length, v && T !== "start") {
          let S = v.parent || { raws: {} };
          (!(v.type === "decl" || v.type === "atrule" && !v.nodes) || v !== S.last || S.raws.semicolon) && (v.source && v.source.end ? (f.source = this.sourcePath(v), f.original.line = v.source.end.line, f.original.column = v.source.end.column - 1, f.generated.line = d, f.generated.column = p - 2, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, f.generated.line = d, f.generated.column = p - 1, this.map.addMapping(f)));
        }
      });
    }
    isAnnotation() {
      return this.isInline() ? !0 : typeof this.mapOpts.annotation < "u" ? this.mapOpts.annotation : this.previous().length ? this.previous().some((d) => d.annotation) : !0;
    }
    isInline() {
      if (typeof this.mapOpts.inline < "u")
        return this.mapOpts.inline;
      let d = this.mapOpts.annotation;
      return typeof d < "u" && d !== !0 ? !1 : this.previous().length ? this.previous().some((p) => p.inline) : !0;
    }
    isMap() {
      return typeof this.opts.map < "u" ? !!this.opts.map : this.previous().length > 0;
    }
    isSourcesContent() {
      return typeof this.mapOpts.sourcesContent < "u" ? this.mapOpts.sourcesContent : this.previous().length ? this.previous().some((d) => d.withContent()) : !0;
    }
    outputFile() {
      return this.opts.to ? this.path(this.opts.to) : this.opts.from ? this.path(this.opts.from) : "to.css";
    }
    path(d) {
      if (this.mapOpts.absolute || d.charCodeAt(0) === 60 || /^\w+:\/\//.test(d)) return d;
      let p = this.memoizedPaths.get(d);
      if (p) return p;
      let g = this.opts.to ? r(this.opts.to) : ".";
      typeof this.mapOpts.annotation == "string" && (g = r(i(g, this.mapOpts.annotation)));
      let f = n(g, d);
      return this.memoizedPaths.set(d, f), f;
    }
    previous() {
      if (!this.previousMaps)
        if (this.previousMaps = [], this.root)
          this.root.walk((d) => {
            if (d.source && d.source.input.map) {
              let p = d.source.input.map;
              this.previousMaps.includes(p) || this.previousMaps.push(p);
            }
          });
        else {
          let d = new c(this.originalCSS, this.opts);
          d.map && this.previousMaps.push(d.map);
        }
      return this.previousMaps;
    }
    setSourcesContent() {
      let d = {};
      if (this.root)
        this.root.walk((p) => {
          if (p.source) {
            let g = p.source.input.from;
            if (g && !d[g]) {
              d[g] = !0;
              let f = this.usesFileUrls ? this.toFileUrl(g) : this.toUrl(this.path(g));
              this.map.setSourceContent(f, p.source.input.css);
            }
          }
        });
      else if (this.css) {
        let p = this.opts.from ? this.toUrl(this.path(this.opts.from)) : "<no source>";
        this.map.setSourceContent(p, this.css);
      }
    }
    sourcePath(d) {
      return this.mapOpts.from ? this.toUrl(this.mapOpts.from) : this.usesFileUrls ? this.toFileUrl(d.source.input.from) : this.toUrl(this.path(d.source.input.from));
    }
    toBase64(d) {
      return Buffer ? Buffer.from(d).toString("base64") : window.btoa(unescape(encodeURIComponent(d)));
    }
    toFileUrl(d) {
      let p = this.memoizedFileURLs.get(d);
      if (p) return p;
      if (s) {
        let g = s(d).toString();
        return this.memoizedFileURLs.set(d, g), g;
      } else
        throw new Error(
          "`map.absolute` option is not available in this PostCSS build"
        );
    }
    toUrl(d) {
      let p = this.memoizedURLs.get(d);
      if (p) return p;
      o === "\\" && (d = d.replace(/\\/g, "/"));
      let g = encodeURI(d).replace(/[#?]/g, encodeURIComponent);
      return this.memoizedURLs.set(d, g), g;
    }
  }
  return Ps = a, Ps;
}
var $s, Pu;
function _o() {
  if (Pu) return $s;
  Pu = 1;
  let e = Ao();
  class t extends e {
    constructor(n) {
      super(n), this.type = "comment";
    }
  }
  return $s = t, t.default = t, $s;
}
var zs, $u;
function bn() {
  if ($u) return zs;
  $u = 1;
  let { isClean: e, my: t } = il(), r = To(), n = _o(), i = Ao(), o, s, c, l;
  function u(d) {
    return d.map((p) => (p.nodes && (p.nodes = u(p.nodes)), delete p.source, p));
  }
  function a(d) {
    if (d[e] = !1, d.proxyOf.nodes)
      for (let p of d.proxyOf.nodes)
        a(p);
  }
  class h extends i {
    append(...p) {
      for (let g of p) {
        let f = this.normalize(g, this.last);
        for (let y of f) this.proxyOf.nodes.push(y);
      }
      return this.markDirty(), this;
    }
    cleanRaws(p) {
      if (super.cleanRaws(p), this.nodes)
        for (let g of this.nodes) g.cleanRaws(p);
    }
    each(p) {
      if (!this.proxyOf.nodes) return;
      let g = this.getIterator(), f, y;
      for (; this.indexes[g] < this.proxyOf.nodes.length && (f = this.indexes[g], y = p(this.proxyOf.nodes[f], f), y !== !1); )
        this.indexes[g] += 1;
      return delete this.indexes[g], y;
    }
    every(p) {
      return this.nodes.every(p);
    }
    getIterator() {
      this.lastEach || (this.lastEach = 0), this.indexes || (this.indexes = {}), this.lastEach += 1;
      let p = this.lastEach;
      return this.indexes[p] = 0, p;
    }
    getProxyProcessor() {
      return {
        get(p, g) {
          return g === "proxyOf" ? p : p[g] ? g === "each" || typeof g == "string" && g.startsWith("walk") ? (...f) => p[g](
            ...f.map((y) => typeof y == "function" ? (C, w) => y(C.toProxy(), w) : y)
          ) : g === "every" || g === "some" ? (f) => p[g](
            (y, ...C) => f(y.toProxy(), ...C)
          ) : g === "root" ? () => p.root().toProxy() : g === "nodes" ? p.nodes.map((f) => f.toProxy()) : g === "first" || g === "last" ? p[g].toProxy() : p[g] : p[g];
        },
        set(p, g, f) {
          return p[g] === f || (p[g] = f, (g === "name" || g === "params" || g === "selector") && p.markDirty()), !0;
        }
      };
    }
    index(p) {
      return typeof p == "number" ? p : (p.proxyOf && (p = p.proxyOf), this.proxyOf.nodes.indexOf(p));
    }
    insertAfter(p, g) {
      let f = this.index(p), y = this.normalize(g, this.proxyOf.nodes[f]).reverse();
      f = this.index(p);
      for (let w of y) this.proxyOf.nodes.splice(f + 1, 0, w);
      let C;
      for (let w in this.indexes)
        C = this.indexes[w], f < C && (this.indexes[w] = C + y.length);
      return this.markDirty(), this;
    }
    insertBefore(p, g) {
      let f = this.index(p), y = f === 0 ? "prepend" : !1, C = this.normalize(g, this.proxyOf.nodes[f], y).reverse();
      f = this.index(p);
      for (let v of C) this.proxyOf.nodes.splice(f, 0, v);
      let w;
      for (let v in this.indexes)
        w = this.indexes[v], f <= w && (this.indexes[v] = w + C.length);
      return this.markDirty(), this;
    }
    normalize(p, g) {
      if (typeof p == "string")
        p = u(o(p).nodes);
      else if (typeof p > "u")
        p = [];
      else if (Array.isArray(p)) {
        p = p.slice(0);
        for (let y of p)
          y.parent && y.parent.removeChild(y, "ignore");
      } else if (p.type === "root" && this.type !== "document") {
        p = p.nodes.slice(0);
        for (let y of p)
          y.parent && y.parent.removeChild(y, "ignore");
      } else if (p.type)
        p = [p];
      else if (p.prop) {
        if (typeof p.value > "u")
          throw new Error("Value field is missed in node creation");
        typeof p.value != "string" && (p.value = String(p.value)), p = [new r(p)];
      } else if (p.selector)
        p = [new s(p)];
      else if (p.name)
        p = [new c(p)];
      else if (p.text)
        p = [new n(p)];
      else
        throw new Error("Unknown node type in node creation");
      return p.map((y) => (y[t] || h.rebuild(y), y = y.proxyOf, y.parent && y.parent.removeChild(y), y[e] && a(y), typeof y.raws.before > "u" && g && typeof g.raws.before < "u" && (y.raws.before = g.raws.before.replace(/\S/g, "")), y.parent = this.proxyOf, y));
    }
    prepend(...p) {
      p = p.reverse();
      for (let g of p) {
        let f = this.normalize(g, this.first, "prepend").reverse();
        for (let y of f) this.proxyOf.nodes.unshift(y);
        for (let y in this.indexes)
          this.indexes[y] = this.indexes[y] + f.length;
      }
      return this.markDirty(), this;
    }
    push(p) {
      return p.parent = this, this.proxyOf.nodes.push(p), this;
    }
    removeAll() {
      for (let p of this.proxyOf.nodes) p.parent = void 0;
      return this.proxyOf.nodes = [], this.markDirty(), this;
    }
    removeChild(p) {
      p = this.index(p), this.proxyOf.nodes[p].parent = void 0, this.proxyOf.nodes.splice(p, 1);
      let g;
      for (let f in this.indexes)
        g = this.indexes[f], g >= p && (this.indexes[f] = g - 1);
      return this.markDirty(), this;
    }
    replaceValues(p, g, f) {
      return f || (f = g, g = {}), this.walkDecls((y) => {
        g.props && !g.props.includes(y.prop) || g.fast && !y.value.includes(g.fast) || (y.value = y.value.replace(p, f));
      }), this.markDirty(), this;
    }
    some(p) {
      return this.nodes.some(p);
    }
    walk(p) {
      return this.each((g, f) => {
        let y;
        try {
          y = p(g, f);
        } catch (C) {
          throw g.addToError(C);
        }
        return y !== !1 && g.walk && (y = g.walk(p)), y;
      });
    }
    walkAtRules(p, g) {
      return g ? p instanceof RegExp ? this.walk((f, y) => {
        if (f.type === "atrule" && p.test(f.name))
          return g(f, y);
      }) : this.walk((f, y) => {
        if (f.type === "atrule" && f.name === p)
          return g(f, y);
      }) : (g = p, this.walk((f, y) => {
        if (f.type === "atrule")
          return g(f, y);
      }));
    }
    walkComments(p) {
      return this.walk((g, f) => {
        if (g.type === "comment")
          return p(g, f);
      });
    }
    walkDecls(p, g) {
      return g ? p instanceof RegExp ? this.walk((f, y) => {
        if (f.type === "decl" && p.test(f.prop))
          return g(f, y);
      }) : this.walk((f, y) => {
        if (f.type === "decl" && f.prop === p)
          return g(f, y);
      }) : (g = p, this.walk((f, y) => {
        if (f.type === "decl")
          return g(f, y);
      }));
    }
    walkRules(p, g) {
      return g ? p instanceof RegExp ? this.walk((f, y) => {
        if (f.type === "rule" && p.test(f.selector))
          return g(f, y);
      }) : this.walk((f, y) => {
        if (f.type === "rule" && f.selector === p)
          return g(f, y);
      }) : (g = p, this.walk((f, y) => {
        if (f.type === "rule")
          return g(f, y);
      }));
    }
    get first() {
      if (this.proxyOf.nodes)
        return this.proxyOf.nodes[0];
    }
    get last() {
      if (this.proxyOf.nodes)
        return this.proxyOf.nodes[this.proxyOf.nodes.length - 1];
    }
  }
  return h.registerParse = (d) => {
    o = d;
  }, h.registerRule = (d) => {
    s = d;
  }, h.registerAtRule = (d) => {
    c = d;
  }, h.registerRoot = (d) => {
    l = d;
  }, zs = h, h.default = h, h.rebuild = (d) => {
    d.type === "atrule" ? Object.setPrototypeOf(d, c.prototype) : d.type === "rule" ? Object.setPrototypeOf(d, s.prototype) : d.type === "decl" ? Object.setPrototypeOf(d, r.prototype) : d.type === "comment" ? Object.setPrototypeOf(d, n.prototype) : d.type === "root" && Object.setPrototypeOf(d, l.prototype), d[t] = !0, d.nodes && d.nodes.forEach((p) => {
      h.rebuild(p);
    });
  }, zs;
}
var Ds, zu;
function ol() {
  if (zu) return Ds;
  zu = 1;
  let e = bn(), t, r;
  class n extends e {
    constructor(o) {
      super({ type: "document", ...o }), this.nodes || (this.nodes = []);
    }
    toResult(o = {}) {
      return new t(new r(), this, o).stringify();
    }
  }
  return n.registerLazyResult = (i) => {
    t = i;
  }, n.registerProcessor = (i) => {
    r = i;
  }, Ds = n, n.default = n, Ds;
}
var Fs, Du;
function eh() {
  if (Du) return Fs;
  Du = 1;
  let e = {};
  return Fs = function(r) {
    e[r] || (e[r] = !0, typeof console < "u" && console.warn && console.warn(r));
  }, Fs;
}
var Us, Fu;
function th() {
  if (Fu) return Us;
  Fu = 1;
  class e {
    constructor(r, n = {}) {
      if (this.type = "warning", this.text = r, n.node && n.node.source) {
        let i = n.node.rangeBy(n);
        this.line = i.start.line, this.column = i.start.column, this.endLine = i.end.line, this.endColumn = i.end.column;
      }
      for (let i in n) this[i] = n[i];
    }
    toString() {
      return this.node ? this.node.error(this.text, {
        index: this.index,
        plugin: this.plugin,
        word: this.word
      }).message : this.plugin ? this.plugin + ": " + this.text : this.text;
    }
  }
  return Us = e, e.default = e, Us;
}
var Bs, Uu;
function sl() {
  if (Uu) return Bs;
  Uu = 1;
  let e = th();
  class t {
    constructor(n, i, o) {
      this.processor = n, this.messages = [], this.root = i, this.opts = o, this.css = void 0, this.map = void 0;
    }
    toString() {
      return this.css;
    }
    warn(n, i = {}) {
      i.plugin || this.lastPlugin && this.lastPlugin.postcssPlugin && (i.plugin = this.lastPlugin.postcssPlugin);
      let o = new e(n, i);
      return this.messages.push(o), o;
    }
    warnings() {
      return this.messages.filter((n) => n.type === "warning");
    }
    get content() {
      return this.css;
    }
  }
  return Bs = t, t.default = t, Bs;
}
var qs, Bu;
function Iv() {
  if (Bu) return qs;
  Bu = 1;
  const e = 39, t = 34, r = 92, n = 47, i = 10, o = 32, s = 12, c = 9, l = 13, u = 91, a = 93, h = 40, d = 41, p = 123, g = 125, f = 59, y = 42, C = 58, w = 64, v = /[\t\n\f\r "#'()/;[\\\]{}]/g, T = /[\t\n\f\r !"#'():;@[\\\]{}]|\/(?=\*)/g, S = /.[\r\n"'(/\\]/, E = /[\da-f]/i;
  return qs = function(O, D = {}) {
    let $ = O.css.valueOf(), re = D.ignoreErrors, W, P, Pe, Qe, ke, ge, Le, je, Be, ve, et = $.length, F = 0, ee = [], ae = [];
    function ie() {
      return F;
    }
    function ye(se) {
      throw O.error("Unclosed " + se, F);
    }
    function Ce() {
      return ae.length === 0 && F >= et;
    }
    function le(se) {
      if (ae.length) return ae.pop();
      if (F >= et) return;
      let $e = se ? se.ignoreUnclosed : !1;
      switch (W = $.charCodeAt(F), W) {
        case i:
        case o:
        case c:
        case l:
        case s: {
          P = F;
          do
            P += 1, W = $.charCodeAt(P);
          while (W === o || W === i || W === c || W === l || W === s);
          ve = ["space", $.slice(F, P)], F = P - 1;
          break;
        }
        case u:
        case a:
        case p:
        case g:
        case C:
        case f:
        case d: {
          let Se = String.fromCharCode(W);
          ve = [Se, Se, F];
          break;
        }
        case h: {
          if (je = ee.length ? ee.pop()[1] : "", Be = $.charCodeAt(F + 1), je === "url" && Be !== e && Be !== t && Be !== o && Be !== i && Be !== c && Be !== s && Be !== l) {
            P = F;
            do {
              if (ge = !1, P = $.indexOf(")", P + 1), P === -1)
                if (re || $e) {
                  P = F;
                  break;
                } else
                  ye("bracket");
              for (Le = P; $.charCodeAt(Le - 1) === r; )
                Le -= 1, ge = !ge;
            } while (ge);
            ve = ["brackets", $.slice(F, P + 1), F, P], F = P;
          } else
            P = $.indexOf(")", F + 1), Qe = $.slice(F, P + 1), P === -1 || S.test(Qe) ? ve = ["(", "(", F] : (ve = ["brackets", Qe, F, P], F = P);
          break;
        }
        case e:
        case t: {
          Pe = W === e ? "'" : '"', P = F;
          do {
            if (ge = !1, P = $.indexOf(Pe, P + 1), P === -1)
              if (re || $e) {
                P = F + 1;
                break;
              } else
                ye("string");
            for (Le = P; $.charCodeAt(Le - 1) === r; )
              Le -= 1, ge = !ge;
          } while (ge);
          ve = ["string", $.slice(F, P + 1), F, P], F = P;
          break;
        }
        case w: {
          v.lastIndex = F + 1, v.test($), v.lastIndex === 0 ? P = $.length - 1 : P = v.lastIndex - 2, ve = ["at-word", $.slice(F, P + 1), F, P], F = P;
          break;
        }
        case r: {
          for (P = F, ke = !0; $.charCodeAt(P + 1) === r; )
            P += 1, ke = !ke;
          if (W = $.charCodeAt(P + 1), ke && W !== n && W !== o && W !== i && W !== c && W !== l && W !== s && (P += 1, E.test($.charAt(P)))) {
            for (; E.test($.charAt(P + 1)); )
              P += 1;
            $.charCodeAt(P + 1) === o && (P += 1);
          }
          ve = ["word", $.slice(F, P + 1), F, P], F = P;
          break;
        }
        default: {
          W === n && $.charCodeAt(F + 1) === y ? (P = $.indexOf("*/", F + 2) + 1, P === 0 && (re || $e ? P = $.length : ye("comment")), ve = ["comment", $.slice(F, P + 1), F, P], F = P) : (T.lastIndex = F + 1, T.test($), T.lastIndex === 0 ? P = $.length - 1 : P = T.lastIndex - 2, ve = ["word", $.slice(F, P + 1), F, P], ee.push(ve), F = P);
          break;
        }
      }
      return F++, ve;
    }
    function mt(se) {
      ae.push(se);
    }
    return {
      back: mt,
      endOfFile: Ce,
      nextToken: le,
      position: ie
    };
  }, qs;
}
var Ws, qu;
function al() {
  if (qu) return Ws;
  qu = 1;
  let e = bn();
  class t extends e {
    constructor(n) {
      super(n), this.type = "atrule";
    }
    append(...n) {
      return this.proxyOf.nodes || (this.nodes = []), super.append(...n);
    }
    prepend(...n) {
      return this.proxyOf.nodes || (this.nodes = []), super.prepend(...n);
    }
  }
  return Ws = t, t.default = t, e.registerAtRule(t), Ws;
}
var Hs, Wu;
function wi() {
  if (Wu) return Hs;
  Wu = 1;
  let e = bn(), t, r;
  class n extends e {
    constructor(o) {
      super(o), this.type = "root", this.nodes || (this.nodes = []);
    }
    normalize(o, s, c) {
      let l = super.normalize(o);
      if (s) {
        if (c === "prepend")
          this.nodes.length > 1 ? s.raws.before = this.nodes[1].raws.before : delete s.raws.before;
        else if (this.first !== s)
          for (let u of l)
            u.raws.before = s.raws.before;
      }
      return l;
    }
    removeChild(o, s) {
      let c = this.index(o);
      return !s && c === 0 && this.nodes.length > 1 && (this.nodes[1].raws.before = this.nodes[c].raws.before), super.removeChild(o);
    }
    toResult(o = {}) {
      return new t(new r(), this, o).stringify();
    }
  }
  return n.registerLazyResult = (i) => {
    t = i;
  }, n.registerProcessor = (i) => {
    r = i;
  }, Hs = n, n.default = n, e.registerRoot(n), Hs;
}
var js, Hu;
function rh() {
  if (Hu) return js;
  Hu = 1;
  let e = {
    comma(t) {
      return e.split(t, [","], !0);
    },
    space(t) {
      let r = [" ", `
`, "	"];
      return e.split(t, r);
    },
    split(t, r, n) {
      let i = [], o = "", s = !1, c = 0, l = !1, u = "", a = !1;
      for (let h of t)
        a ? a = !1 : h === "\\" ? a = !0 : l ? h === u && (l = !1) : h === '"' || h === "'" ? (l = !0, u = h) : h === "(" ? c += 1 : h === ")" ? c > 0 && (c -= 1) : c === 0 && r.includes(h) && (s = !0), s ? (o !== "" && i.push(o.trim()), o = "", s = !1) : o += h;
      return (n || o !== "") && i.push(o.trim()), i;
    }
  };
  return js = e, e.default = e, js;
}
var Ys, ju;
function ll() {
  if (ju) return Ys;
  ju = 1;
  let e = bn(), t = rh();
  class r extends e {
    constructor(i) {
      super(i), this.type = "rule", this.nodes || (this.nodes = []);
    }
    get selectors() {
      return t.comma(this.selector);
    }
    set selectors(i) {
      let o = this.selector ? this.selector.match(/,\s*/) : null, s = o ? o[0] : "," + this.raw("between", "beforeOpen");
      this.selector = i.join(s);
    }
  }
  return Ys = r, r.default = r, e.registerRule(r), Ys;
}
var Vs, Yu;
function Ov() {
  if (Yu) return Vs;
  Yu = 1;
  let e = To(), t = Iv(), r = _o(), n = al(), i = wi(), o = ll();
  const s = {
    empty: !0,
    space: !0
  };
  function c(u) {
    for (let a = u.length - 1; a >= 0; a--) {
      let h = u[a], d = h[3] || h[2];
      if (d) return d;
    }
  }
  class l {
    constructor(a) {
      this.input = a, this.root = new i(), this.current = this.root, this.spaces = "", this.semicolon = !1, this.createTokenizer(), this.root.source = { input: a, start: { column: 1, line: 1, offset: 0 } };
    }
    atrule(a) {
      let h = new n();
      h.name = a[1].slice(1), h.name === "" && this.unnamedAtrule(h, a), this.init(h, a[2]);
      let d, p, g, f = !1, y = !1, C = [], w = [];
      for (; !this.tokenizer.endOfFile(); ) {
        if (a = this.tokenizer.nextToken(), d = a[0], d === "(" || d === "[" ? w.push(d === "(" ? ")" : "]") : d === "{" && w.length > 0 ? w.push("}") : d === w[w.length - 1] && w.pop(), w.length === 0)
          if (d === ";") {
            h.source.end = this.getPosition(a[2]), h.source.end.offset++, this.semicolon = !0;
            break;
          } else if (d === "{") {
            y = !0;
            break;
          } else if (d === "}") {
            if (C.length > 0) {
              for (g = C.length - 1, p = C[g]; p && p[0] === "space"; )
                p = C[--g];
              p && (h.source.end = this.getPosition(p[3] || p[2]), h.source.end.offset++);
            }
            this.end(a);
            break;
          } else
            C.push(a);
        else
          C.push(a);
        if (this.tokenizer.endOfFile()) {
          f = !0;
          break;
        }
      }
      h.raws.between = this.spacesAndCommentsFromEnd(C), C.length ? (h.raws.afterName = this.spacesAndCommentsFromStart(C), this.raw(h, "params", C), f && (a = C[C.length - 1], h.source.end = this.getPosition(a[3] || a[2]), h.source.end.offset++, this.spaces = h.raws.between, h.raws.between = "")) : (h.raws.afterName = "", h.params = ""), y && (h.nodes = [], this.current = h);
    }
    checkMissedSemicolon(a) {
      let h = this.colon(a);
      if (h === !1) return;
      let d = 0, p;
      for (let g = h - 1; g >= 0 && (p = a[g], !(p[0] !== "space" && (d += 1, d === 2))); g--)
        ;
      throw this.input.error(
        "Missed semicolon",
        p[0] === "word" ? p[3] + 1 : p[2]
      );
    }
    colon(a) {
      let h = 0, d, p, g;
      for (let [f, y] of a.entries()) {
        if (d = y, p = d[0], p === "(" && (h += 1), p === ")" && (h -= 1), h === 0 && p === ":")
          if (!g)
            this.doubleColon(d);
          else {
            if (g[0] === "word" && g[1] === "progid")
              continue;
            return f;
          }
        g = d;
      }
      return !1;
    }
    comment(a) {
      let h = new r();
      this.init(h, a[2]), h.source.end = this.getPosition(a[3] || a[2]), h.source.end.offset++;
      let d = a[1].slice(2, -2);
      if (/^\s*$/.test(d))
        h.text = "", h.raws.left = d, h.raws.right = "";
      else {
        let p = d.match(/^(\s*)([^]*\S)(\s*)$/);
        h.text = p[2], h.raws.left = p[1], h.raws.right = p[3];
      }
    }
    createTokenizer() {
      this.tokenizer = t(this.input);
    }
    decl(a, h) {
      let d = new e();
      this.init(d, a[0][2]);
      let p = a[a.length - 1];
      for (p[0] === ";" && (this.semicolon = !0, a.pop()), d.source.end = this.getPosition(
        p[3] || p[2] || c(a)
      ), d.source.end.offset++; a[0][0] !== "word"; )
        a.length === 1 && this.unknownWord(a), d.raws.before += a.shift()[1];
      for (d.source.start = this.getPosition(a[0][2]), d.prop = ""; a.length; ) {
        let w = a[0][0];
        if (w === ":" || w === "space" || w === "comment")
          break;
        d.prop += a.shift()[1];
      }
      d.raws.between = "";
      let g;
      for (; a.length; )
        if (g = a.shift(), g[0] === ":") {
          d.raws.between += g[1];
          break;
        } else
          g[0] === "word" && /\w/.test(g[1]) && this.unknownWord([g]), d.raws.between += g[1];
      (d.prop[0] === "_" || d.prop[0] === "*") && (d.raws.before += d.prop[0], d.prop = d.prop.slice(1));
      let f = [], y;
      for (; a.length && (y = a[0][0], !(y !== "space" && y !== "comment")); )
        f.push(a.shift());
      this.precheckMissedSemicolon(a);
      for (let w = a.length - 1; w >= 0; w--) {
        if (g = a[w], g[1].toLowerCase() === "!important") {
          d.important = !0;
          let v = this.stringFrom(a, w);
          v = this.spacesFromEnd(a) + v, v !== " !important" && (d.raws.important = v);
          break;
        } else if (g[1].toLowerCase() === "important") {
          let v = a.slice(0), T = "";
          for (let S = w; S > 0; S--) {
            let E = v[S][0];
            if (T.trim().indexOf("!") === 0 && E !== "space")
              break;
            T = v.pop()[1] + T;
          }
          T.trim().indexOf("!") === 0 && (d.important = !0, d.raws.important = T, a = v);
        }
        if (g[0] !== "space" && g[0] !== "comment")
          break;
      }
      a.some((w) => w[0] !== "space" && w[0] !== "comment") && (d.raws.between += f.map((w) => w[1]).join(""), f = []), this.raw(d, "value", f.concat(a), h), d.value.includes(":") && !h && this.checkMissedSemicolon(a);
    }
    doubleColon(a) {
      throw this.input.error(
        "Double colon",
        { offset: a[2] },
        { offset: a[2] + a[1].length }
      );
    }
    emptyRule(a) {
      let h = new o();
      this.init(h, a[2]), h.selector = "", h.raws.between = "", this.current = h;
    }
    end(a) {
      this.current.nodes && this.current.nodes.length && (this.current.raws.semicolon = this.semicolon), this.semicolon = !1, this.current.raws.after = (this.current.raws.after || "") + this.spaces, this.spaces = "", this.current.parent ? (this.current.source.end = this.getPosition(a[2]), this.current.source.end.offset++, this.current = this.current.parent) : this.unexpectedClose(a);
    }
    endFile() {
      this.current.parent && this.unclosedBlock(), this.current.nodes && this.current.nodes.length && (this.current.raws.semicolon = this.semicolon), this.current.raws.after = (this.current.raws.after || "") + this.spaces, this.root.source.end = this.getPosition(this.tokenizer.position());
    }
    freeSemicolon(a) {
      if (this.spaces += a[1], this.current.nodes) {
        let h = this.current.nodes[this.current.nodes.length - 1];
        h && h.type === "rule" && !h.raws.ownSemicolon && (h.raws.ownSemicolon = this.spaces, this.spaces = "");
      }
    }
    // Helpers
    getPosition(a) {
      let h = this.input.fromOffset(a);
      return {
        column: h.col,
        line: h.line,
        offset: a
      };
    }
    init(a, h) {
      this.current.push(a), a.source = {
        input: this.input,
        start: this.getPosition(h)
      }, a.raws.before = this.spaces, this.spaces = "", a.type !== "comment" && (this.semicolon = !1);
    }
    other(a) {
      let h = !1, d = null, p = !1, g = null, f = [], y = a[1].startsWith("--"), C = [], w = a;
      for (; w; ) {
        if (d = w[0], C.push(w), d === "(" || d === "[")
          g || (g = w), f.push(d === "(" ? ")" : "]");
        else if (y && p && d === "{")
          g || (g = w), f.push("}");
        else if (f.length === 0)
          if (d === ";")
            if (p) {
              this.decl(C, y);
              return;
            } else
              break;
          else if (d === "{") {
            this.rule(C);
            return;
          } else if (d === "}") {
            this.tokenizer.back(C.pop()), h = !0;
            break;
          } else d === ":" && (p = !0);
        else d === f[f.length - 1] && (f.pop(), f.length === 0 && (g = null));
        w = this.tokenizer.nextToken();
      }
      if (this.tokenizer.endOfFile() && (h = !0), f.length > 0 && this.unclosedBracket(g), h && p) {
        if (!y)
          for (; C.length && (w = C[C.length - 1][0], !(w !== "space" && w !== "comment")); )
            this.tokenizer.back(C.pop());
        this.decl(C, y);
      } else
        this.unknownWord(C);
    }
    parse() {
      let a;
      for (; !this.tokenizer.endOfFile(); )
        switch (a = this.tokenizer.nextToken(), a[0]) {
          case "space":
            this.spaces += a[1];
            break;
          case ";":
            this.freeSemicolon(a);
            break;
          case "}":
            this.end(a);
            break;
          case "comment":
            this.comment(a);
            break;
          case "at-word":
            this.atrule(a);
            break;
          case "{":
            this.emptyRule(a);
            break;
          default:
            this.other(a);
            break;
        }
      this.endFile();
    }
    precheckMissedSemicolon() {
    }
    raw(a, h, d, p) {
      let g, f, y = d.length, C = "", w = !0, v, T;
      for (let S = 0; S < y; S += 1)
        g = d[S], f = g[0], f === "space" && S === y - 1 && !p ? w = !1 : f === "comment" ? (T = d[S - 1] ? d[S - 1][0] : "empty", v = d[S + 1] ? d[S + 1][0] : "empty", !s[T] && !s[v] ? C.slice(-1) === "," ? w = !1 : C += g[1] : w = !1) : C += g[1];
      if (!w) {
        let S = d.reduce((E, A) => E + A[1], "");
        a.raws[h] = { raw: S, value: C };
      }
      a[h] = C;
    }
    rule(a) {
      a.pop();
      let h = new o();
      this.init(h, a[0][2]), h.raws.between = this.spacesAndCommentsFromEnd(a), this.raw(h, "selector", a), this.current = h;
    }
    spacesAndCommentsFromEnd(a) {
      let h, d = "";
      for (; a.length && (h = a[a.length - 1][0], !(h !== "space" && h !== "comment")); )
        d = a.pop()[1] + d;
      return d;
    }
    // Errors
    spacesAndCommentsFromStart(a) {
      let h, d = "";
      for (; a.length && (h = a[0][0], !(h !== "space" && h !== "comment")); )
        d += a.shift()[1];
      return d;
    }
    spacesFromEnd(a) {
      let h, d = "";
      for (; a.length && (h = a[a.length - 1][0], h === "space"); )
        d = a.pop()[1] + d;
      return d;
    }
    stringFrom(a, h) {
      let d = "";
      for (let p = h; p < a.length; p++)
        d += a[p][1];
      return a.splice(h, a.length - h), d;
    }
    unclosedBlock() {
      let a = this.current.source.start;
      throw this.input.error("Unclosed block", a.line, a.column);
    }
    unclosedBracket(a) {
      throw this.input.error(
        "Unclosed bracket",
        { offset: a[2] },
        { offset: a[2] + 1 }
      );
    }
    unexpectedClose(a) {
      throw this.input.error(
        "Unexpected }",
        { offset: a[2] },
        { offset: a[2] + 1 }
      );
    }
    unknownWord(a) {
      throw this.input.error(
        "Unknown word",
        { offset: a[0][2] },
        { offset: a[0][2] + a[0][1].length }
      );
    }
    unnamedAtrule(a, h) {
      throw this.input.error(
        "At-rule without name",
        { offset: h[2] },
        { offset: h[2] + h[1].length }
      );
    }
  }
  return Vs = l, Vs;
}
var Ks, Vu;
function cl() {
  if (Vu) return Ks;
  Vu = 1;
  let e = bn(), t = Ov(), r = Lo();
  function n(i, o) {
    let s = new r(i, o), c = new t(s);
    try {
      c.parse();
    } catch (l) {
      throw process.env.NODE_ENV !== "production" && l.name === "CssSyntaxError" && o && o.from && (/\.scss$/i.test(o.from) ? l.message += `
You tried to parse SCSS with the standard CSS parser; try again with the postcss-scss parser` : /\.sass/i.test(o.from) ? l.message += `
You tried to parse Sass with the standard CSS parser; try again with the postcss-sass parser` : /\.less$/i.test(o.from) && (l.message += `
You tried to parse Less with the standard CSS parser; try again with the postcss-less parser`)), l;
    }
    return c.root;
  }
  return Ks = n, n.default = n, e.registerParse(n), Ks;
}
var Xs, Ku;
function nh() {
  if (Ku) return Xs;
  Ku = 1;
  let { isClean: e, my: t } = il(), r = Qp(), n = Ro(), i = bn(), o = ol(), s = eh(), c = sl(), l = cl(), u = wi();
  const a = {
    atrule: "AtRule",
    comment: "Comment",
    decl: "Declaration",
    document: "Document",
    root: "Root",
    rule: "Rule"
  }, h = {
    AtRule: !0,
    AtRuleExit: !0,
    Comment: !0,
    CommentExit: !0,
    Declaration: !0,
    DeclarationExit: !0,
    Document: !0,
    DocumentExit: !0,
    Once: !0,
    OnceExit: !0,
    postcssPlugin: !0,
    prepare: !0,
    Root: !0,
    RootExit: !0,
    Rule: !0,
    RuleExit: !0
  }, d = {
    Once: !0,
    postcssPlugin: !0,
    prepare: !0
  }, p = 0;
  function g(T) {
    return typeof T == "object" && typeof T.then == "function";
  }
  function f(T) {
    let S = !1, E = a[T.type];
    return T.type === "decl" ? S = T.prop.toLowerCase() : T.type === "atrule" && (S = T.name.toLowerCase()), S && T.append ? [
      E,
      E + "-" + S,
      p,
      E + "Exit",
      E + "Exit-" + S
    ] : S ? [E, E + "-" + S, E + "Exit", E + "Exit-" + S] : T.append ? [E, p, E + "Exit"] : [E, E + "Exit"];
  }
  function y(T) {
    let S;
    return T.type === "document" ? S = ["Document", p, "DocumentExit"] : T.type === "root" ? S = ["Root", p, "RootExit"] : S = f(T), {
      eventIndex: 0,
      events: S,
      iterator: 0,
      node: T,
      visitorIndex: 0,
      visitors: []
    };
  }
  function C(T) {
    return T[e] = !1, T.nodes && T.nodes.forEach((S) => C(S)), T;
  }
  let w = {};
  class v {
    constructor(S, E, A) {
      this.stringified = !1, this.processed = !1;
      let O;
      if (typeof E == "object" && E !== null && (E.type === "root" || E.type === "document"))
        O = C(E);
      else if (E instanceof v || E instanceof c)
        O = C(E.root), E.map && (typeof A.map > "u" && (A.map = {}), A.map.inline || (A.map.inline = !1), A.map.prev = E.map);
      else {
        let D = l;
        A.syntax && (D = A.syntax.parse), A.parser && (D = A.parser), D.parse && (D = D.parse);
        try {
          O = D(E, A);
        } catch ($) {
          this.processed = !0, this.error = $;
        }
        O && !O[t] && i.rebuild(O);
      }
      this.result = new c(S, O, A), this.helpers = { ...w, postcss: w, result: this.result }, this.plugins = this.processor.plugins.map((D) => typeof D == "object" && D.prepare ? { ...D, ...D.prepare(this.result) } : D);
    }
    async() {
      return this.error ? Promise.reject(this.error) : this.processed ? Promise.resolve(this.result) : (this.processing || (this.processing = this.runAsync()), this.processing);
    }
    catch(S) {
      return this.async().catch(S);
    }
    finally(S) {
      return this.async().then(S, S);
    }
    getAsyncError() {
      throw new Error("Use process(css).then(cb) to work with async plugins");
    }
    handleError(S, E) {
      let A = this.result.lastPlugin;
      try {
        if (E && E.addToError(S), this.error = S, S.name === "CssSyntaxError" && !S.plugin)
          S.plugin = A.postcssPlugin, S.setMessage();
        else if (A.postcssVersion && process.env.NODE_ENV !== "production") {
          let O = A.postcssPlugin, D = A.postcssVersion, $ = this.result.processor.version, re = D.split("."), W = $.split(".");
          (re[0] !== W[0] || parseInt(re[1]) > parseInt(W[1])) && console.error(
            "Unknown error from PostCSS plugin. Your current PostCSS version is " + $ + ", but " + O + " uses " + D + ". Perhaps this is the source of the error below."
          );
        }
      } catch (O) {
        console && console.error && console.error(O);
      }
      return S;
    }
    prepareVisitors() {
      this.listeners = {};
      let S = (E, A, O) => {
        this.listeners[A] || (this.listeners[A] = []), this.listeners[A].push([E, O]);
      };
      for (let E of this.plugins)
        if (typeof E == "object")
          for (let A in E) {
            if (!h[A] && /^[A-Z]/.test(A))
              throw new Error(
                `Unknown event ${A} in ${E.postcssPlugin}. Try to update PostCSS (${this.processor.version} now).`
              );
            if (!d[A])
              if (typeof E[A] == "object")
                for (let O in E[A])
                  O === "*" ? S(E, A, E[A][O]) : S(
                    E,
                    A + "-" + O.toLowerCase(),
                    E[A][O]
                  );
              else typeof E[A] == "function" && S(E, A, E[A]);
          }
      this.hasListener = Object.keys(this.listeners).length > 0;
    }
    async runAsync() {
      this.plugin = 0;
      for (let S = 0; S < this.plugins.length; S++) {
        let E = this.plugins[S], A = this.runOnRoot(E);
        if (g(A))
          try {
            await A;
          } catch (O) {
            throw this.handleError(O);
          }
      }
      if (this.prepareVisitors(), this.hasListener) {
        let S = this.result.root;
        for (; !S[e]; ) {
          S[e] = !0;
          let E = [y(S)];
          for (; E.length > 0; ) {
            let A = this.visitTick(E);
            if (g(A))
              try {
                await A;
              } catch (O) {
                let D = E[E.length - 1].node;
                throw this.handleError(O, D);
              }
          }
        }
        if (this.listeners.OnceExit)
          for (let [E, A] of this.listeners.OnceExit) {
            this.result.lastPlugin = E;
            try {
              if (S.type === "document") {
                let O = S.nodes.map(
                  (D) => A(D, this.helpers)
                );
                await Promise.all(O);
              } else
                await A(S, this.helpers);
            } catch (O) {
              throw this.handleError(O);
            }
          }
      }
      return this.processed = !0, this.stringify();
    }
    runOnRoot(S) {
      this.result.lastPlugin = S;
      try {
        if (typeof S == "object" && S.Once) {
          if (this.result.root.type === "document") {
            let E = this.result.root.nodes.map(
              (A) => S.Once(A, this.helpers)
            );
            return g(E[0]) ? Promise.all(E) : E;
          }
          return S.Once(this.result.root, this.helpers);
        } else if (typeof S == "function")
          return S(this.result.root, this.result);
      } catch (E) {
        throw this.handleError(E);
      }
    }
    stringify() {
      if (this.error) throw this.error;
      if (this.stringified) return this.result;
      this.stringified = !0, this.sync();
      let S = this.result.opts, E = n;
      S.syntax && (E = S.syntax.stringify), S.stringifier && (E = S.stringifier), E.stringify && (E = E.stringify);
      let O = new r(E, this.result.root, this.result.opts).generate();
      return this.result.css = O[0], this.result.map = O[1], this.result;
    }
    sync() {
      if (this.error) throw this.error;
      if (this.processed) return this.result;
      if (this.processed = !0, this.processing)
        throw this.getAsyncError();
      for (let S of this.plugins) {
        let E = this.runOnRoot(S);
        if (g(E))
          throw this.getAsyncError();
      }
      if (this.prepareVisitors(), this.hasListener) {
        let S = this.result.root;
        for (; !S[e]; )
          S[e] = !0, this.walkSync(S);
        if (this.listeners.OnceExit)
          if (S.type === "document")
            for (let E of S.nodes)
              this.visitSync(this.listeners.OnceExit, E);
          else
            this.visitSync(this.listeners.OnceExit, S);
      }
      return this.result;
    }
    then(S, E) {
      return process.env.NODE_ENV !== "production" && ("from" in this.opts || s(
        "Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning."
      )), this.async().then(S, E);
    }
    toString() {
      return this.css;
    }
    visitSync(S, E) {
      for (let [A, O] of S) {
        this.result.lastPlugin = A;
        let D;
        try {
          D = O(E, this.helpers);
        } catch ($) {
          throw this.handleError($, E.proxyOf);
        }
        if (E.type !== "root" && E.type !== "document" && !E.parent)
          return !0;
        if (g(D))
          throw this.getAsyncError();
      }
    }
    visitTick(S) {
      let E = S[S.length - 1], { node: A, visitors: O } = E;
      if (A.type !== "root" && A.type !== "document" && !A.parent) {
        S.pop();
        return;
      }
      if (O.length > 0 && E.visitorIndex < O.length) {
        let [$, re] = O[E.visitorIndex];
        E.visitorIndex += 1, E.visitorIndex === O.length && (E.visitors = [], E.visitorIndex = 0), this.result.lastPlugin = $;
        try {
          return re(A.toProxy(), this.helpers);
        } catch (W) {
          throw this.handleError(W, A);
        }
      }
      if (E.iterator !== 0) {
        let $ = E.iterator, re;
        for (; re = A.nodes[A.indexes[$]]; )
          if (A.indexes[$] += 1, !re[e]) {
            re[e] = !0, S.push(y(re));
            return;
          }
        E.iterator = 0, delete A.indexes[$];
      }
      let D = E.events;
      for (; E.eventIndex < D.length; ) {
        let $ = D[E.eventIndex];
        if (E.eventIndex += 1, $ === p) {
          A.nodes && A.nodes.length && (A[e] = !0, E.iterator = A.getIterator());
          return;
        } else if (this.listeners[$]) {
          E.visitors = this.listeners[$];
          return;
        }
      }
      S.pop();
    }
    walkSync(S) {
      S[e] = !0;
      let E = f(S);
      for (let A of E)
        if (A === p)
          S.nodes && S.each((O) => {
            O[e] || this.walkSync(O);
          });
        else {
          let O = this.listeners[A];
          if (O && this.visitSync(O, S.toProxy()))
            return;
        }
    }
    warnings() {
      return this.sync().warnings();
    }
    get content() {
      return this.stringify().content;
    }
    get css() {
      return this.stringify().css;
    }
    get map() {
      return this.stringify().map;
    }
    get messages() {
      return this.sync().messages;
    }
    get opts() {
      return this.result.opts;
    }
    get processor() {
      return this.result.processor;
    }
    get root() {
      return this.sync().root;
    }
    get [Symbol.toStringTag]() {
      return "LazyResult";
    }
  }
  return v.registerPostcss = (T) => {
    w = T;
  }, Xs = v, v.default = v, u.registerLazyResult(v), o.registerLazyResult(v), Xs;
}
var Gs, Xu;
function Nv() {
  if (Xu) return Gs;
  Xu = 1;
  let e = Qp(), t = Ro(), r = eh(), n = cl();
  const i = sl();
  class o {
    constructor(c, l, u) {
      l = l.toString(), this.stringified = !1, this._processor = c, this._css = l, this._opts = u, this._map = void 0;
      let a, h = t;
      this.result = new i(this._processor, a, this._opts), this.result.css = l;
      let d = this;
      Object.defineProperty(this.result, "root", {
        get() {
          return d.root;
        }
      });
      let p = new e(h, a, this._opts, l);
      if (p.isMap()) {
        let [g, f] = p.generate();
        g && (this.result.css = g), f && (this.result.map = f);
      } else
        p.clearAnnotation(), this.result.css = p.css;
    }
    async() {
      return this.error ? Promise.reject(this.error) : Promise.resolve(this.result);
    }
    catch(c) {
      return this.async().catch(c);
    }
    finally(c) {
      return this.async().then(c, c);
    }
    sync() {
      if (this.error) throw this.error;
      return this.result;
    }
    then(c, l) {
      return process.env.NODE_ENV !== "production" && ("from" in this._opts || r(
        "Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning."
      )), this.async().then(c, l);
    }
    toString() {
      return this._css;
    }
    warnings() {
      return [];
    }
    get content() {
      return this.result.css;
    }
    get css() {
      return this.result.css;
    }
    get map() {
      return this.result.map;
    }
    get messages() {
      return [];
    }
    get opts() {
      return this.result.opts;
    }
    get processor() {
      return this.result.processor;
    }
    get root() {
      if (this._root)
        return this._root;
      let c, l = n;
      try {
        c = l(this._css, this._opts);
      } catch (u) {
        this.error = u;
      }
      if (this.error)
        throw this.error;
      return this._root = c, c;
    }
    get [Symbol.toStringTag]() {
      return "NoWorkResult";
    }
  }
  return Gs = o, o.default = o, Gs;
}
var Js, Gu;
function Pv() {
  if (Gu) return Js;
  Gu = 1;
  let e = Nv(), t = nh(), r = ol(), n = wi();
  class i {
    constructor(s = []) {
      this.version = "8.4.38", this.plugins = this.normalize(s);
    }
    normalize(s) {
      let c = [];
      for (let l of s)
        if (l.postcss === !0 ? l = l() : l.postcss && (l = l.postcss), typeof l == "object" && Array.isArray(l.plugins))
          c = c.concat(l.plugins);
        else if (typeof l == "object" && l.postcssPlugin)
          c.push(l);
        else if (typeof l == "function")
          c.push(l);
        else if (typeof l == "object" && (l.parse || l.stringify)) {
          if (process.env.NODE_ENV !== "production")
            throw new Error(
              "PostCSS syntaxes cannot be used as plugins. Instead, please use one of the syntax/parser/stringifier options as outlined in your PostCSS runner documentation."
            );
        } else
          throw new Error(l + " is not a PostCSS plugin");
      return c;
    }
    process(s, c = {}) {
      return !this.plugins.length && !c.parser && !c.stringifier && !c.syntax ? new e(this, s, c) : new t(this, s, c);
    }
    use(s) {
      return this.plugins = this.plugins.concat(this.normalize([s])), this;
    }
  }
  return Js = i, i.default = i, n.registerProcessor(i), r.registerProcessor(i), Js;
}
var Zs, Ju;
function $v() {
  if (Ju) return Zs;
  Ju = 1;
  let e = To(), t = Zp(), r = _o(), n = al(), i = Lo(), o = wi(), s = ll();
  function c(l, u) {
    if (Array.isArray(l)) return l.map((d) => c(d));
    let { inputs: a, ...h } = l;
    if (a) {
      u = [];
      for (let d of a) {
        let p = { ...d, __proto__: i.prototype };
        p.map && (p.map = {
          ...p.map,
          __proto__: t.prototype
        }), u.push(p);
      }
    }
    if (h.nodes && (h.nodes = l.nodes.map((d) => c(d, u))), h.source) {
      let { inputId: d, ...p } = h.source;
      h.source = p, d != null && (h.source.input = u[d]);
    }
    if (h.type === "root")
      return new o(h);
    if (h.type === "decl")
      return new e(h);
    if (h.type === "rule")
      return new s(h);
    if (h.type === "comment")
      return new r(h);
    if (h.type === "atrule")
      return new n(h);
    throw new Error("Unknown node type: " + l.type);
  }
  return Zs = c, c.default = c, Zs;
}
var Qs, Zu;
function zv() {
  if (Zu) return Qs;
  Zu = 1;
  let e = nl(), t = To(), r = nh(), n = bn(), i = Pv(), o = Ro(), s = $v(), c = ol(), l = th(), u = _o(), a = al(), h = sl(), d = Lo(), p = cl(), g = rh(), f = ll(), y = wi(), C = Ao();
  function w(...v) {
    return v.length === 1 && Array.isArray(v[0]) && (v = v[0]), new i(v);
  }
  return w.plugin = function(T, S) {
    let E = !1;
    function A(...D) {
      console && console.warn && !E && (E = !0, console.warn(
        T + `: postcss.plugin was deprecated. Migration guide:
https://evilmartians.com/chronicles/postcss-8-plugin-migration`
      ), process.env.LANG && process.env.LANG.startsWith("cn") && console.warn(
        T + `: 里面 postcss.plugin 被弃用. 迁移指南:
https://www.w3ctech.com/topic/2226`
      ));
      let $ = S(...D);
      return $.postcssPlugin = T, $.postcssVersion = new i().version, $;
    }
    let O;
    return Object.defineProperty(A, "postcss", {
      get() {
        return O || (O = A()), O;
      }
    }), A.process = function(D, $, re) {
      return w([A(re)]).process(D, $);
    }, A;
  }, w.stringify = o, w.parse = p, w.fromJSON = s, w.list = g, w.comment = (v) => new u(v), w.atRule = (v) => new a(v), w.decl = (v) => new t(v), w.rule = (v) => new f(v), w.root = (v) => new y(v), w.document = (v) => new c(v), w.CssSyntaxError = e, w.Declaration = t, w.Container = n, w.Processor = i, w.Document = c, w.Comment = u, w.Warning = l, w.AtRule = a, w.Result = h, w.Input = d, w.Rule = f, w.Root = y, w.Node = C, r.registerPostcss(w), Qs = w, w.default = w, Qs;
}
var Dv = zv();
const Ge = /* @__PURE__ */ Mv(Dv);
Ge.stringify;
Ge.fromJSON;
Ge.plugin;
Ge.parse;
Ge.list;
Ge.document;
Ge.comment;
Ge.atRule;
Ge.rule;
Ge.decl;
Ge.root;
Ge.CssSyntaxError;
Ge.Declaration;
Ge.Container;
Ge.Processor;
Ge.Document;
Ge.Comment;
Ge.Warning;
Ge.AtRule;
Ge.Result;
Ge.Input;
Ge.Rule;
Ge.Root;
Ge.Node;
var Fv = Object.defineProperty, Uv = (e, t, r) => t in e ? Fv(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r, Zt = (e, t, r) => Uv(e, typeof t != "symbol" ? t + "" : t, r);
Date.now().toString();
function Bv(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function qv(e) {
  if (e.__esModule) return e;
  var t = e.default;
  if (typeof t == "function") {
    var r = function n() {
      return this instanceof n ? Reflect.construct(t, arguments, this.constructor) : t.apply(this, arguments);
    };
    r.prototype = t.prototype;
  } else r = {};
  return Object.defineProperty(r, "__esModule", { value: !0 }), Object.keys(e).forEach(function(n) {
    var i = Object.getOwnPropertyDescriptor(e, n);
    Object.defineProperty(r, n, i.get ? i : {
      enumerable: !0,
      get: function() {
        return e[n];
      }
    });
  }), r;
}
var Ji = { exports: {} }, Qu;
function Wv() {
  if (Qu) return Ji.exports;
  Qu = 1;
  var e = String, t = function() {
    return { isColorSupported: !1, reset: e, bold: e, dim: e, italic: e, underline: e, inverse: e, hidden: e, strikethrough: e, black: e, red: e, green: e, yellow: e, blue: e, magenta: e, cyan: e, white: e, gray: e, bgBlack: e, bgRed: e, bgGreen: e, bgYellow: e, bgBlue: e, bgMagenta: e, bgCyan: e, bgWhite: e };
  };
  return Ji.exports = t(), Ji.exports.createColors = t, Ji.exports;
}
const Hv = {}, jv = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: Hv
}, Symbol.toStringTag, { value: "Module" })), cr = /* @__PURE__ */ qv(jv);
var ea, ed;
function ul() {
  if (ed) return ea;
  ed = 1;
  let e = /* @__PURE__ */ Wv(), t = cr;
  class r extends Error {
    constructor(i, o, s, c, l, u) {
      super(i), this.name = "CssSyntaxError", this.reason = i, l && (this.file = l), c && (this.source = c), u && (this.plugin = u), typeof o < "u" && typeof s < "u" && (typeof o == "number" ? (this.line = o, this.column = s) : (this.line = o.line, this.column = o.column, this.endLine = s.line, this.endColumn = s.column)), this.setMessage(), Error.captureStackTrace && Error.captureStackTrace(this, r);
    }
    setMessage() {
      this.message = this.plugin ? this.plugin + ": " : "", this.message += this.file ? this.file : "<css input>", typeof this.line < "u" && (this.message += ":" + this.line + ":" + this.column), this.message += ": " + this.reason;
    }
    showSourceCode(i) {
      if (!this.source) return "";
      let o = this.source;
      i == null && (i = e.isColorSupported), t && i && (o = t(o));
      let s = o.split(/\r?\n/), c = Math.max(this.line - 3, 0), l = Math.min(this.line + 2, s.length), u = String(l).length, a, h;
      if (i) {
        let { bold: d, gray: p, red: g } = e.createColors(!0);
        a = (f) => d(g(f)), h = (f) => p(f);
      } else
        a = h = (d) => d;
      return s.slice(c, l).map((d, p) => {
        let g = c + 1 + p, f = " " + (" " + g).slice(-u) + " | ";
        if (g === this.line) {
          let y = h(f.replace(/\d/g, " ")) + d.slice(0, this.column - 1).replace(/[^\t]/g, " ");
          return a(">") + h(f) + d + `
 ` + y + a("^");
        }
        return " " + h(f) + d;
      }).join(`
`);
    }
    toString() {
      let i = this.showSourceCode();
      return i && (i = `

` + i + `
`), this.name + ": " + this.message + i;
    }
  }
  return ea = r, r.default = r, ea;
}
var Zi = {}, td;
function dl() {
  return td || (td = 1, Zi.isClean = Symbol("isClean"), Zi.my = Symbol("my")), Zi;
}
var ta, rd;
function ih() {
  if (rd) return ta;
  rd = 1;
  const e = {
    after: `
`,
    beforeClose: `
`,
    beforeComment: `
`,
    beforeDecl: `
`,
    beforeOpen: " ",
    beforeRule: `
`,
    colon: ": ",
    commentLeft: " ",
    commentRight: " ",
    emptyBody: "",
    indent: "    ",
    semicolon: !1
  };
  function t(n) {
    return n[0].toUpperCase() + n.slice(1);
  }
  class r {
    constructor(i) {
      this.builder = i;
    }
    atrule(i, o) {
      let s = "@" + i.name, c = i.params ? this.rawValue(i, "params") : "";
      if (typeof i.raws.afterName < "u" ? s += i.raws.afterName : c && (s += " "), i.nodes)
        this.block(i, s + c);
      else {
        let l = (i.raws.between || "") + (o ? ";" : "");
        this.builder(s + c + l, i);
      }
    }
    beforeAfter(i, o) {
      let s;
      i.type === "decl" ? s = this.raw(i, null, "beforeDecl") : i.type === "comment" ? s = this.raw(i, null, "beforeComment") : o === "before" ? s = this.raw(i, null, "beforeRule") : s = this.raw(i, null, "beforeClose");
      let c = i.parent, l = 0;
      for (; c && c.type !== "root"; )
        l += 1, c = c.parent;
      if (s.includes(`
`)) {
        let u = this.raw(i, null, "indent");
        if (u.length)
          for (let a = 0; a < l; a++) s += u;
      }
      return s;
    }
    block(i, o) {
      let s = this.raw(i, "between", "beforeOpen");
      this.builder(o + s + "{", i, "start");
      let c;
      i.nodes && i.nodes.length ? (this.body(i), c = this.raw(i, "after")) : c = this.raw(i, "after", "emptyBody"), c && this.builder(c), this.builder("}", i, "end");
    }
    body(i) {
      let o = i.nodes.length - 1;
      for (; o > 0 && i.nodes[o].type === "comment"; )
        o -= 1;
      let s = this.raw(i, "semicolon");
      for (let c = 0; c < i.nodes.length; c++) {
        let l = i.nodes[c], u = this.raw(l, "before");
        u && this.builder(u), this.stringify(l, o !== c || s);
      }
    }
    comment(i) {
      let o = this.raw(i, "left", "commentLeft"), s = this.raw(i, "right", "commentRight");
      this.builder("/*" + o + i.text + s + "*/", i);
    }
    decl(i, o) {
      let s = this.raw(i, "between", "colon"), c = i.prop + s + this.rawValue(i, "value");
      i.important && (c += i.raws.important || " !important"), o && (c += ";"), this.builder(c, i);
    }
    document(i) {
      this.body(i);
    }
    raw(i, o, s) {
      let c;
      if (s || (s = o), o && (c = i.raws[o], typeof c < "u"))
        return c;
      let l = i.parent;
      if (s === "before" && (!l || l.type === "root" && l.first === i || l && l.type === "document"))
        return "";
      if (!l) return e[s];
      let u = i.root();
      if (u.rawCache || (u.rawCache = {}), typeof u.rawCache[s] < "u")
        return u.rawCache[s];
      if (s === "before" || s === "after")
        return this.beforeAfter(i, s);
      {
        let a = "raw" + t(s);
        this[a] ? c = this[a](u, i) : u.walk((h) => {
          if (c = h.raws[o], typeof c < "u") return !1;
        });
      }
      return typeof c > "u" && (c = e[s]), u.rawCache[s] = c, c;
    }
    rawBeforeClose(i) {
      let o;
      return i.walk((s) => {
        if (s.nodes && s.nodes.length > 0 && typeof s.raws.after < "u")
          return o = s.raws.after, o.includes(`
`) && (o = o.replace(/[^\n]+$/, "")), !1;
      }), o && (o = o.replace(/\S/g, "")), o;
    }
    rawBeforeComment(i, o) {
      let s;
      return i.walkComments((c) => {
        if (typeof c.raws.before < "u")
          return s = c.raws.before, s.includes(`
`) && (s = s.replace(/[^\n]+$/, "")), !1;
      }), typeof s > "u" ? s = this.raw(o, null, "beforeDecl") : s && (s = s.replace(/\S/g, "")), s;
    }
    rawBeforeDecl(i, o) {
      let s;
      return i.walkDecls((c) => {
        if (typeof c.raws.before < "u")
          return s = c.raws.before, s.includes(`
`) && (s = s.replace(/[^\n]+$/, "")), !1;
      }), typeof s > "u" ? s = this.raw(o, null, "beforeRule") : s && (s = s.replace(/\S/g, "")), s;
    }
    rawBeforeOpen(i) {
      let o;
      return i.walk((s) => {
        if (s.type !== "decl" && (o = s.raws.between, typeof o < "u"))
          return !1;
      }), o;
    }
    rawBeforeRule(i) {
      let o;
      return i.walk((s) => {
        if (s.nodes && (s.parent !== i || i.first !== s) && typeof s.raws.before < "u")
          return o = s.raws.before, o.includes(`
`) && (o = o.replace(/[^\n]+$/, "")), !1;
      }), o && (o = o.replace(/\S/g, "")), o;
    }
    rawColon(i) {
      let o;
      return i.walkDecls((s) => {
        if (typeof s.raws.between < "u")
          return o = s.raws.between.replace(/[^\s:]/g, ""), !1;
      }), o;
    }
    rawEmptyBody(i) {
      let o;
      return i.walk((s) => {
        if (s.nodes && s.nodes.length === 0 && (o = s.raws.after, typeof o < "u"))
          return !1;
      }), o;
    }
    rawIndent(i) {
      if (i.raws.indent) return i.raws.indent;
      let o;
      return i.walk((s) => {
        let c = s.parent;
        if (c && c !== i && c.parent && c.parent === i && typeof s.raws.before < "u") {
          let l = s.raws.before.split(`
`);
          return o = l[l.length - 1], o = o.replace(/\S/g, ""), !1;
        }
      }), o;
    }
    rawSemicolon(i) {
      let o;
      return i.walk((s) => {
        if (s.nodes && s.nodes.length && s.last.type === "decl" && (o = s.raws.semicolon, typeof o < "u"))
          return !1;
      }), o;
    }
    rawValue(i, o) {
      let s = i[o], c = i.raws[o];
      return c && c.value === s ? c.raw : s;
    }
    root(i) {
      this.body(i), i.raws.after && this.builder(i.raws.after);
    }
    rule(i) {
      this.block(i, this.rawValue(i, "selector")), i.raws.ownSemicolon && this.builder(i.raws.ownSemicolon, i, "end");
    }
    stringify(i, o) {
      if (!this[i.type])
        throw new Error(
          "Unknown AST node type " + i.type + ". Maybe you need to change PostCSS stringifier."
        );
      this[i.type](i, o);
    }
  }
  return ta = r, r.default = r, ta;
}
var ra, nd;
function Io() {
  if (nd) return ra;
  nd = 1;
  let e = ih();
  function t(r, n) {
    new e(n).stringify(r);
  }
  return ra = t, t.default = t, ra;
}
var na, id;
function Oo() {
  if (id) return na;
  id = 1;
  let { isClean: e, my: t } = dl(), r = ul(), n = ih(), i = Io();
  function o(c, l) {
    let u = new c.constructor();
    for (let a in c) {
      if (!Object.prototype.hasOwnProperty.call(c, a) || a === "proxyCache") continue;
      let h = c[a], d = typeof h;
      a === "parent" && d === "object" ? l && (u[a] = l) : a === "source" ? u[a] = h : Array.isArray(h) ? u[a] = h.map((p) => o(p, u)) : (d === "object" && h !== null && (h = o(h)), u[a] = h);
    }
    return u;
  }
  class s {
    constructor(l = {}) {
      this.raws = {}, this[e] = !1, this[t] = !0;
      for (let u in l)
        if (u === "nodes") {
          this.nodes = [];
          for (let a of l[u])
            typeof a.clone == "function" ? this.append(a.clone()) : this.append(a);
        } else
          this[u] = l[u];
    }
    addToError(l) {
      if (l.postcssNode = this, l.stack && this.source && /\n\s{4}at /.test(l.stack)) {
        let u = this.source;
        l.stack = l.stack.replace(
          /\n\s{4}at /,
          `$&${u.input.from}:${u.start.line}:${u.start.column}$&`
        );
      }
      return l;
    }
    after(l) {
      return this.parent.insertAfter(this, l), this;
    }
    assign(l = {}) {
      for (let u in l)
        this[u] = l[u];
      return this;
    }
    before(l) {
      return this.parent.insertBefore(this, l), this;
    }
    cleanRaws(l) {
      delete this.raws.before, delete this.raws.after, l || delete this.raws.between;
    }
    clone(l = {}) {
      let u = o(this);
      for (let a in l)
        u[a] = l[a];
      return u;
    }
    cloneAfter(l = {}) {
      let u = this.clone(l);
      return this.parent.insertAfter(this, u), u;
    }
    cloneBefore(l = {}) {
      let u = this.clone(l);
      return this.parent.insertBefore(this, u), u;
    }
    error(l, u = {}) {
      if (this.source) {
        let { end: a, start: h } = this.rangeBy(u);
        return this.source.input.error(
          l,
          { column: h.column, line: h.line },
          { column: a.column, line: a.line },
          u
        );
      }
      return new r(l);
    }
    getProxyProcessor() {
      return {
        get(l, u) {
          return u === "proxyOf" ? l : u === "root" ? () => l.root().toProxy() : l[u];
        },
        set(l, u, a) {
          return l[u] === a || (l[u] = a, (u === "prop" || u === "value" || u === "name" || u === "params" || u === "important" || /* c8 ignore next */
          u === "text") && l.markDirty()), !0;
        }
      };
    }
    markDirty() {
      if (this[e]) {
        this[e] = !1;
        let l = this;
        for (; l = l.parent; )
          l[e] = !1;
      }
    }
    next() {
      if (!this.parent) return;
      let l = this.parent.index(this);
      return this.parent.nodes[l + 1];
    }
    positionBy(l, u) {
      let a = this.source.start;
      if (l.index)
        a = this.positionInside(l.index, u);
      else if (l.word) {
        u = this.toString();
        let h = u.indexOf(l.word);
        h !== -1 && (a = this.positionInside(h, u));
      }
      return a;
    }
    positionInside(l, u) {
      let a = u || this.toString(), h = this.source.start.column, d = this.source.start.line;
      for (let p = 0; p < l; p++)
        a[p] === `
` ? (h = 1, d += 1) : h += 1;
      return { column: h, line: d };
    }
    prev() {
      if (!this.parent) return;
      let l = this.parent.index(this);
      return this.parent.nodes[l - 1];
    }
    rangeBy(l) {
      let u = {
        column: this.source.start.column,
        line: this.source.start.line
      }, a = this.source.end ? {
        column: this.source.end.column + 1,
        line: this.source.end.line
      } : {
        column: u.column + 1,
        line: u.line
      };
      if (l.word) {
        let h = this.toString(), d = h.indexOf(l.word);
        d !== -1 && (u = this.positionInside(d, h), a = this.positionInside(d + l.word.length, h));
      } else
        l.start ? u = {
          column: l.start.column,
          line: l.start.line
        } : l.index && (u = this.positionInside(l.index)), l.end ? a = {
          column: l.end.column,
          line: l.end.line
        } : typeof l.endIndex == "number" ? a = this.positionInside(l.endIndex) : l.index && (a = this.positionInside(l.index + 1));
      return (a.line < u.line || a.line === u.line && a.column <= u.column) && (a = { column: u.column + 1, line: u.line }), { end: a, start: u };
    }
    raw(l, u) {
      return new n().raw(this, l, u);
    }
    remove() {
      return this.parent && this.parent.removeChild(this), this.parent = void 0, this;
    }
    replaceWith(...l) {
      if (this.parent) {
        let u = this, a = !1;
        for (let h of l)
          h === this ? a = !0 : a ? (this.parent.insertAfter(u, h), u = h) : this.parent.insertBefore(u, h);
        a || this.remove();
      }
      return this;
    }
    root() {
      let l = this;
      for (; l.parent && l.parent.type !== "document"; )
        l = l.parent;
      return l;
    }
    toJSON(l, u) {
      let a = {}, h = u == null;
      u = u || /* @__PURE__ */ new Map();
      let d = 0;
      for (let p in this) {
        if (!Object.prototype.hasOwnProperty.call(this, p) || p === "parent" || p === "proxyCache") continue;
        let g = this[p];
        if (Array.isArray(g))
          a[p] = g.map((f) => typeof f == "object" && f.toJSON ? f.toJSON(null, u) : f);
        else if (typeof g == "object" && g.toJSON)
          a[p] = g.toJSON(null, u);
        else if (p === "source") {
          let f = u.get(g.input);
          f == null && (f = d, u.set(g.input, d), d++), a[p] = {
            end: g.end,
            inputId: f,
            start: g.start
          };
        } else
          a[p] = g;
      }
      return h && (a.inputs = [...u.keys()].map((p) => p.toJSON())), a;
    }
    toProxy() {
      return this.proxyCache || (this.proxyCache = new Proxy(this, this.getProxyProcessor())), this.proxyCache;
    }
    toString(l = i) {
      l.stringify && (l = l.stringify);
      let u = "";
      return l(this, (a) => {
        u += a;
      }), u;
    }
    warn(l, u, a) {
      let h = { node: this };
      for (let d in a) h[d] = a[d];
      return l.warn(u, h);
    }
    get proxyOf() {
      return this;
    }
  }
  return na = s, s.default = s, na;
}
var ia, od;
function No() {
  if (od) return ia;
  od = 1;
  let e = Oo();
  class t extends e {
    constructor(n) {
      n && typeof n.value < "u" && typeof n.value != "string" && (n = { ...n, value: String(n.value) }), super(n), this.type = "decl";
    }
    get variable() {
      return this.prop.startsWith("--") || this.prop[0] === "$";
    }
  }
  return ia = t, t.default = t, ia;
}
var oa, sd;
function Yv() {
  if (sd) return oa;
  sd = 1;
  let e = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";
  return oa = { nanoid: (n = 21) => {
    let i = "", o = n;
    for (; o--; )
      i += e[Math.random() * 64 | 0];
    return i;
  }, customAlphabet: (n, i = 21) => (o = i) => {
    let s = "", c = o;
    for (; c--; )
      s += n[Math.random() * n.length | 0];
    return s;
  } }, oa;
}
var sa, ad;
function oh() {
  if (ad) return sa;
  ad = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = cr, { existsSync: r, readFileSync: n } = cr, { dirname: i, join: o } = cr;
  function s(l) {
    return Buffer ? Buffer.from(l, "base64").toString() : window.atob(l);
  }
  class c {
    constructor(u, a) {
      if (a.map === !1) return;
      this.loadAnnotation(u), this.inline = this.startWith(this.annotation, "data:");
      let h = a.map ? a.map.prev : void 0, d = this.loadMap(a.from, h);
      !this.mapFile && a.from && (this.mapFile = a.from), this.mapFile && (this.root = i(this.mapFile)), d && (this.text = d);
    }
    consumer() {
      return this.consumerCache || (this.consumerCache = new e(this.text)), this.consumerCache;
    }
    decodeInline(u) {
      let a = /^data:application\/json;charset=utf-?8;base64,/, h = /^data:application\/json;base64,/, d = /^data:application\/json;charset=utf-?8,/, p = /^data:application\/json,/;
      if (d.test(u) || p.test(u))
        return decodeURIComponent(u.substr(RegExp.lastMatch.length));
      if (a.test(u) || h.test(u))
        return s(u.substr(RegExp.lastMatch.length));
      let g = u.match(/data:application\/json;([^,]+),/)[1];
      throw new Error("Unsupported source map encoding " + g);
    }
    getAnnotationURL(u) {
      return u.replace(/^\/\*\s*# sourceMappingURL=/, "").trim();
    }
    isMap(u) {
      return typeof u != "object" ? !1 : typeof u.mappings == "string" || typeof u._mappings == "string" || Array.isArray(u.sections);
    }
    loadAnnotation(u) {
      let a = u.match(/\/\*\s*# sourceMappingURL=/gm);
      if (!a) return;
      let h = u.lastIndexOf(a.pop()), d = u.indexOf("*/", h);
      h > -1 && d > -1 && (this.annotation = this.getAnnotationURL(u.substring(h, d)));
    }
    loadFile(u) {
      if (this.root = i(u), r(u))
        return this.mapFile = u, n(u, "utf-8").toString().trim();
    }
    loadMap(u, a) {
      if (a === !1) return !1;
      if (a) {
        if (typeof a == "string")
          return a;
        if (typeof a == "function") {
          let h = a(u);
          if (h) {
            let d = this.loadFile(h);
            if (!d)
              throw new Error(
                "Unable to load previous source map: " + h.toString()
              );
            return d;
          }
        } else {
          if (a instanceof e)
            return t.fromSourceMap(a).toString();
          if (a instanceof t)
            return a.toString();
          if (this.isMap(a))
            return JSON.stringify(a);
          throw new Error(
            "Unsupported previous source map format: " + a.toString()
          );
        }
      } else {
        if (this.inline)
          return this.decodeInline(this.annotation);
        if (this.annotation) {
          let h = this.annotation;
          return u && (h = o(i(u), h)), this.loadFile(h);
        }
      }
    }
    startWith(u, a) {
      return u ? u.substr(0, a.length) === a : !1;
    }
    withContent() {
      return !!(this.consumer().sourcesContent && this.consumer().sourcesContent.length > 0);
    }
  }
  return sa = c, c.default = c, sa;
}
var aa, ld;
function Po() {
  if (ld) return aa;
  ld = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = cr, { fileURLToPath: r, pathToFileURL: n } = cr, { isAbsolute: i, resolve: o } = cr, { nanoid: s } = /* @__PURE__ */ Yv(), c = cr, l = ul(), u = oh(), a = Symbol("fromOffsetCache"), h = !!(e && t), d = !!(o && i);
  class p {
    constructor(f, y = {}) {
      if (f === null || typeof f > "u" || typeof f == "object" && !f.toString)
        throw new Error(`PostCSS received ${f} instead of CSS string`);
      if (this.css = f.toString(), this.css[0] === "\uFEFF" || this.css[0] === "￾" ? (this.hasBOM = !0, this.css = this.css.slice(1)) : this.hasBOM = !1, y.from && (!d || /^\w+:\/\//.test(y.from) || i(y.from) ? this.file = y.from : this.file = o(y.from)), d && h) {
        let C = new u(this.css, y);
        if (C.text) {
          this.map = C;
          let w = C.consumer().file;
          !this.file && w && (this.file = this.mapResolve(w));
        }
      }
      this.file || (this.id = "<input css " + s(6) + ">"), this.map && (this.map.file = this.from);
    }
    error(f, y, C, w = {}) {
      let v, T, S;
      if (y && typeof y == "object") {
        let A = y, O = C;
        if (typeof A.offset == "number") {
          let D = this.fromOffset(A.offset);
          y = D.line, C = D.col;
        } else
          y = A.line, C = A.column;
        if (typeof O.offset == "number") {
          let D = this.fromOffset(O.offset);
          T = D.line, S = D.col;
        } else
          T = O.line, S = O.column;
      } else if (!C) {
        let A = this.fromOffset(y);
        y = A.line, C = A.col;
      }
      let E = this.origin(y, C, T, S);
      return E ? v = new l(
        f,
        E.endLine === void 0 ? E.line : { column: E.column, line: E.line },
        E.endLine === void 0 ? E.column : { column: E.endColumn, line: E.endLine },
        E.source,
        E.file,
        w.plugin
      ) : v = new l(
        f,
        T === void 0 ? y : { column: C, line: y },
        T === void 0 ? C : { column: S, line: T },
        this.css,
        this.file,
        w.plugin
      ), v.input = { column: C, endColumn: S, endLine: T, line: y, source: this.css }, this.file && (n && (v.input.url = n(this.file).toString()), v.input.file = this.file), v;
    }
    fromOffset(f) {
      let y, C;
      if (this[a])
        C = this[a];
      else {
        let v = this.css.split(`
`);
        C = new Array(v.length);
        let T = 0;
        for (let S = 0, E = v.length; S < E; S++)
          C[S] = T, T += v[S].length + 1;
        this[a] = C;
      }
      y = C[C.length - 1];
      let w = 0;
      if (f >= y)
        w = C.length - 1;
      else {
        let v = C.length - 2, T;
        for (; w < v; )
          if (T = w + (v - w >> 1), f < C[T])
            v = T - 1;
          else if (f >= C[T + 1])
            w = T + 1;
          else {
            w = T;
            break;
          }
      }
      return {
        col: f - C[w] + 1,
        line: w + 1
      };
    }
    mapResolve(f) {
      return /^\w+:\/\//.test(f) ? f : o(this.map.consumer().sourceRoot || this.map.root || ".", f);
    }
    origin(f, y, C, w) {
      if (!this.map) return !1;
      let v = this.map.consumer(), T = v.originalPositionFor({ column: y, line: f });
      if (!T.source) return !1;
      let S;
      typeof C == "number" && (S = v.originalPositionFor({ column: w, line: C }));
      let E;
      i(T.source) ? E = n(T.source) : E = new URL(
        T.source,
        this.map.consumer().sourceRoot || n(this.map.mapFile)
      );
      let A = {
        column: T.column,
        endColumn: S && S.column,
        endLine: S && S.line,
        line: T.line,
        url: E.toString()
      };
      if (E.protocol === "file:")
        if (r)
          A.file = r(E);
        else
          throw new Error("file: protocol is not available in this PostCSS build");
      let O = v.sourceContentFor(T.source);
      return O && (A.source = O), A;
    }
    toJSON() {
      let f = {};
      for (let y of ["hasBOM", "css", "file", "id"])
        this[y] != null && (f[y] = this[y]);
      return this.map && (f.map = { ...this.map }, f.map.consumerCache && (f.map.consumerCache = void 0)), f;
    }
    get from() {
      return this.file || this.id;
    }
  }
  return aa = p, p.default = p, c && c.registerInput && c.registerInput(p), aa;
}
var la, cd;
function sh() {
  if (cd) return la;
  cd = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = cr, { dirname: r, relative: n, resolve: i, sep: o } = cr, { pathToFileURL: s } = cr, c = Po(), l = !!(e && t), u = !!(r && i && n && o);
  class a {
    constructor(d, p, g, f) {
      this.stringify = d, this.mapOpts = g.map || {}, this.root = p, this.opts = g, this.css = f, this.originalCSS = f, this.usesFileUrls = !this.mapOpts.from && this.mapOpts.absolute, this.memoizedFileURLs = /* @__PURE__ */ new Map(), this.memoizedPaths = /* @__PURE__ */ new Map(), this.memoizedURLs = /* @__PURE__ */ new Map();
    }
    addAnnotation() {
      let d;
      this.isInline() ? d = "data:application/json;base64," + this.toBase64(this.map.toString()) : typeof this.mapOpts.annotation == "string" ? d = this.mapOpts.annotation : typeof this.mapOpts.annotation == "function" ? d = this.mapOpts.annotation(this.opts.to, this.root) : d = this.outputFile() + ".map";
      let p = `
`;
      this.css.includes(`\r
`) && (p = `\r
`), this.css += p + "/*# sourceMappingURL=" + d + " */";
    }
    applyPrevMaps() {
      for (let d of this.previous()) {
        let p = this.toUrl(this.path(d.file)), g = d.root || r(d.file), f;
        this.mapOpts.sourcesContent === !1 ? (f = new e(d.text), f.sourcesContent && (f.sourcesContent = null)) : f = d.consumer(), this.map.applySourceMap(f, p, this.toUrl(this.path(g)));
      }
    }
    clearAnnotation() {
      if (this.mapOpts.annotation !== !1)
        if (this.root) {
          let d;
          for (let p = this.root.nodes.length - 1; p >= 0; p--)
            d = this.root.nodes[p], d.type === "comment" && d.text.indexOf("# sourceMappingURL=") === 0 && this.root.removeChild(p);
        } else this.css && (this.css = this.css.replace(/\n*?\/\*#[\S\s]*?\*\/$/gm, ""));
    }
    generate() {
      if (this.clearAnnotation(), u && l && this.isMap())
        return this.generateMap();
      {
        let d = "";
        return this.stringify(this.root, (p) => {
          d += p;
        }), [d];
      }
    }
    generateMap() {
      if (this.root)
        this.generateString();
      else if (this.previous().length === 1) {
        let d = this.previous()[0].consumer();
        d.file = this.outputFile(), this.map = t.fromSourceMap(d, {
          ignoreInvalidMapping: !0
        });
      } else
        this.map = new t({
          file: this.outputFile(),
          ignoreInvalidMapping: !0
        }), this.map.addMapping({
          generated: { column: 0, line: 1 },
          original: { column: 0, line: 1 },
          source: this.opts.from ? this.toUrl(this.path(this.opts.from)) : "<no source>"
        });
      return this.isSourcesContent() && this.setSourcesContent(), this.root && this.previous().length > 0 && this.applyPrevMaps(), this.isAnnotation() && this.addAnnotation(), this.isInline() ? [this.css] : [this.css, this.map];
    }
    generateString() {
      this.css = "", this.map = new t({
        file: this.outputFile(),
        ignoreInvalidMapping: !0
      });
      let d = 1, p = 1, g = "<no source>", f = {
        generated: { column: 0, line: 0 },
        original: { column: 0, line: 0 },
        source: ""
      }, y, C;
      this.stringify(this.root, (w, v, T) => {
        if (this.css += w, v && T !== "end" && (f.generated.line = d, f.generated.column = p - 1, v.source && v.source.start ? (f.source = this.sourcePath(v), f.original.line = v.source.start.line, f.original.column = v.source.start.column - 1, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, this.map.addMapping(f))), y = w.match(/\n/g), y ? (d += y.length, C = w.lastIndexOf(`
`), p = w.length - C) : p += w.length, v && T !== "start") {
          let S = v.parent || { raws: {} };
          (!(v.type === "decl" || v.type === "atrule" && !v.nodes) || v !== S.last || S.raws.semicolon) && (v.source && v.source.end ? (f.source = this.sourcePath(v), f.original.line = v.source.end.line, f.original.column = v.source.end.column - 1, f.generated.line = d, f.generated.column = p - 2, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, f.generated.line = d, f.generated.column = p - 1, this.map.addMapping(f)));
        }
      });
    }
    isAnnotation() {
      return this.isInline() ? !0 : typeof this.mapOpts.annotation < "u" ? this.mapOpts.annotation : this.previous().length ? this.previous().some((d) => d.annotation) : !0;
    }
    isInline() {
      if (typeof this.mapOpts.inline < "u")
        return this.mapOpts.inline;
      let d = this.mapOpts.annotation;
      return typeof d < "u" && d !== !0 ? !1 : this.previous().length ? this.previous().some((p) => p.inline) : !0;
    }
    isMap() {
      return typeof this.opts.map < "u" ? !!this.opts.map : this.previous().length > 0;
    }
    isSourcesContent() {
      return typeof this.mapOpts.sourcesContent < "u" ? this.mapOpts.sourcesContent : this.previous().length ? this.previous().some((d) => d.withContent()) : !0;
    }
    outputFile() {
      return this.opts.to ? this.path(this.opts.to) : this.opts.from ? this.path(this.opts.from) : "to.css";
    }
    path(d) {
      if (this.mapOpts.absolute || d.charCodeAt(0) === 60 || /^\w+:\/\//.test(d)) return d;
      let p = this.memoizedPaths.get(d);
      if (p) return p;
      let g = this.opts.to ? r(this.opts.to) : ".";
      typeof this.mapOpts.annotation == "string" && (g = r(i(g, this.mapOpts.annotation)));
      let f = n(g, d);
      return this.memoizedPaths.set(d, f), f;
    }
    previous() {
      if (!this.previousMaps)
        if (this.previousMaps = [], this.root)
          this.root.walk((d) => {
            if (d.source && d.source.input.map) {
              let p = d.source.input.map;
              this.previousMaps.includes(p) || this.previousMaps.push(p);
            }
          });
        else {
          let d = new c(this.originalCSS, this.opts);
          d.map && this.previousMaps.push(d.map);
        }
      return this.previousMaps;
    }
    setSourcesContent() {
      let d = {};
      if (this.root)
        this.root.walk((p) => {
          if (p.source) {
            let g = p.source.input.from;
            if (g && !d[g]) {
              d[g] = !0;
              let f = this.usesFileUrls ? this.toFileUrl(g) : this.toUrl(this.path(g));
              this.map.setSourceContent(f, p.source.input.css);
            }
          }
        });
      else if (this.css) {
        let p = this.opts.from ? this.toUrl(this.path(this.opts.from)) : "<no source>";
        this.map.setSourceContent(p, this.css);
      }
    }
    sourcePath(d) {
      return this.mapOpts.from ? this.toUrl(this.mapOpts.from) : this.usesFileUrls ? this.toFileUrl(d.source.input.from) : this.toUrl(this.path(d.source.input.from));
    }
    toBase64(d) {
      return Buffer ? Buffer.from(d).toString("base64") : window.btoa(unescape(encodeURIComponent(d)));
    }
    toFileUrl(d) {
      let p = this.memoizedFileURLs.get(d);
      if (p) return p;
      if (s) {
        let g = s(d).toString();
        return this.memoizedFileURLs.set(d, g), g;
      } else
        throw new Error(
          "`map.absolute` option is not available in this PostCSS build"
        );
    }
    toUrl(d) {
      let p = this.memoizedURLs.get(d);
      if (p) return p;
      o === "\\" && (d = d.replace(/\\/g, "/"));
      let g = encodeURI(d).replace(/[#?]/g, encodeURIComponent);
      return this.memoizedURLs.set(d, g), g;
    }
  }
  return la = a, la;
}
var ca, ud;
function $o() {
  if (ud) return ca;
  ud = 1;
  let e = Oo();
  class t extends e {
    constructor(n) {
      super(n), this.type = "comment";
    }
  }
  return ca = t, t.default = t, ca;
}
var ua, dd;
function kn() {
  if (dd) return ua;
  dd = 1;
  let { isClean: e, my: t } = dl(), r = No(), n = $o(), i = Oo(), o, s, c, l;
  function u(d) {
    return d.map((p) => (p.nodes && (p.nodes = u(p.nodes)), delete p.source, p));
  }
  function a(d) {
    if (d[e] = !1, d.proxyOf.nodes)
      for (let p of d.proxyOf.nodes)
        a(p);
  }
  class h extends i {
    append(...p) {
      for (let g of p) {
        let f = this.normalize(g, this.last);
        for (let y of f) this.proxyOf.nodes.push(y);
      }
      return this.markDirty(), this;
    }
    cleanRaws(p) {
      if (super.cleanRaws(p), this.nodes)
        for (let g of this.nodes) g.cleanRaws(p);
    }
    each(p) {
      if (!this.proxyOf.nodes) return;
      let g = this.getIterator(), f, y;
      for (; this.indexes[g] < this.proxyOf.nodes.length && (f = this.indexes[g], y = p(this.proxyOf.nodes[f], f), y !== !1); )
        this.indexes[g] += 1;
      return delete this.indexes[g], y;
    }
    every(p) {
      return this.nodes.every(p);
    }
    getIterator() {
      this.lastEach || (this.lastEach = 0), this.indexes || (this.indexes = {}), this.lastEach += 1;
      let p = this.lastEach;
      return this.indexes[p] = 0, p;
    }
    getProxyProcessor() {
      return {
        get(p, g) {
          return g === "proxyOf" ? p : p[g] ? g === "each" || typeof g == "string" && g.startsWith("walk") ? (...f) => p[g](
            ...f.map((y) => typeof y == "function" ? (C, w) => y(C.toProxy(), w) : y)
          ) : g === "every" || g === "some" ? (f) => p[g](
            (y, ...C) => f(y.toProxy(), ...C)
          ) : g === "root" ? () => p.root().toProxy() : g === "nodes" ? p.nodes.map((f) => f.toProxy()) : g === "first" || g === "last" ? p[g].toProxy() : p[g] : p[g];
        },
        set(p, g, f) {
          return p[g] === f || (p[g] = f, (g === "name" || g === "params" || g === "selector") && p.markDirty()), !0;
        }
      };
    }
    index(p) {
      return typeof p == "number" ? p : (p.proxyOf && (p = p.proxyOf), this.proxyOf.nodes.indexOf(p));
    }
    insertAfter(p, g) {
      let f = this.index(p), y = this.normalize(g, this.proxyOf.nodes[f]).reverse();
      f = this.index(p);
      for (let w of y) this.proxyOf.nodes.splice(f + 1, 0, w);
      let C;
      for (let w in this.indexes)
        C = this.indexes[w], f < C && (this.indexes[w] = C + y.length);
      return this.markDirty(), this;
    }
    insertBefore(p, g) {
      let f = this.index(p), y = f === 0 ? "prepend" : !1, C = this.normalize(g, this.proxyOf.nodes[f], y).reverse();
      f = this.index(p);
      for (let v of C) this.proxyOf.nodes.splice(f, 0, v);
      let w;
      for (let v in this.indexes)
        w = this.indexes[v], f <= w && (this.indexes[v] = w + C.length);
      return this.markDirty(), this;
    }
    normalize(p, g) {
      if (typeof p == "string")
        p = u(o(p).nodes);
      else if (typeof p > "u")
        p = [];
      else if (Array.isArray(p)) {
        p = p.slice(0);
        for (let y of p)
          y.parent && y.parent.removeChild(y, "ignore");
      } else if (p.type === "root" && this.type !== "document") {
        p = p.nodes.slice(0);
        for (let y of p)
          y.parent && y.parent.removeChild(y, "ignore");
      } else if (p.type)
        p = [p];
      else if (p.prop) {
        if (typeof p.value > "u")
          throw new Error("Value field is missed in node creation");
        typeof p.value != "string" && (p.value = String(p.value)), p = [new r(p)];
      } else if (p.selector)
        p = [new s(p)];
      else if (p.name)
        p = [new c(p)];
      else if (p.text)
        p = [new n(p)];
      else
        throw new Error("Unknown node type in node creation");
      return p.map((y) => (y[t] || h.rebuild(y), y = y.proxyOf, y.parent && y.parent.removeChild(y), y[e] && a(y), typeof y.raws.before > "u" && g && typeof g.raws.before < "u" && (y.raws.before = g.raws.before.replace(/\S/g, "")), y.parent = this.proxyOf, y));
    }
    prepend(...p) {
      p = p.reverse();
      for (let g of p) {
        let f = this.normalize(g, this.first, "prepend").reverse();
        for (let y of f) this.proxyOf.nodes.unshift(y);
        for (let y in this.indexes)
          this.indexes[y] = this.indexes[y] + f.length;
      }
      return this.markDirty(), this;
    }
    push(p) {
      return p.parent = this, this.proxyOf.nodes.push(p), this;
    }
    removeAll() {
      for (let p of this.proxyOf.nodes) p.parent = void 0;
      return this.proxyOf.nodes = [], this.markDirty(), this;
    }
    removeChild(p) {
      p = this.index(p), this.proxyOf.nodes[p].parent = void 0, this.proxyOf.nodes.splice(p, 1);
      let g;
      for (let f in this.indexes)
        g = this.indexes[f], g >= p && (this.indexes[f] = g - 1);
      return this.markDirty(), this;
    }
    replaceValues(p, g, f) {
      return f || (f = g, g = {}), this.walkDecls((y) => {
        g.props && !g.props.includes(y.prop) || g.fast && !y.value.includes(g.fast) || (y.value = y.value.replace(p, f));
      }), this.markDirty(), this;
    }
    some(p) {
      return this.nodes.some(p);
    }
    walk(p) {
      return this.each((g, f) => {
        let y;
        try {
          y = p(g, f);
        } catch (C) {
          throw g.addToError(C);
        }
        return y !== !1 && g.walk && (y = g.walk(p)), y;
      });
    }
    walkAtRules(p, g) {
      return g ? p instanceof RegExp ? this.walk((f, y) => {
        if (f.type === "atrule" && p.test(f.name))
          return g(f, y);
      }) : this.walk((f, y) => {
        if (f.type === "atrule" && f.name === p)
          return g(f, y);
      }) : (g = p, this.walk((f, y) => {
        if (f.type === "atrule")
          return g(f, y);
      }));
    }
    walkComments(p) {
      return this.walk((g, f) => {
        if (g.type === "comment")
          return p(g, f);
      });
    }
    walkDecls(p, g) {
      return g ? p instanceof RegExp ? this.walk((f, y) => {
        if (f.type === "decl" && p.test(f.prop))
          return g(f, y);
      }) : this.walk((f, y) => {
        if (f.type === "decl" && f.prop === p)
          return g(f, y);
      }) : (g = p, this.walk((f, y) => {
        if (f.type === "decl")
          return g(f, y);
      }));
    }
    walkRules(p, g) {
      return g ? p instanceof RegExp ? this.walk((f, y) => {
        if (f.type === "rule" && p.test(f.selector))
          return g(f, y);
      }) : this.walk((f, y) => {
        if (f.type === "rule" && f.selector === p)
          return g(f, y);
      }) : (g = p, this.walk((f, y) => {
        if (f.type === "rule")
          return g(f, y);
      }));
    }
    get first() {
      if (this.proxyOf.nodes)
        return this.proxyOf.nodes[0];
    }
    get last() {
      if (this.proxyOf.nodes)
        return this.proxyOf.nodes[this.proxyOf.nodes.length - 1];
    }
  }
  return h.registerParse = (d) => {
    o = d;
  }, h.registerRule = (d) => {
    s = d;
  }, h.registerAtRule = (d) => {
    c = d;
  }, h.registerRoot = (d) => {
    l = d;
  }, ua = h, h.default = h, h.rebuild = (d) => {
    d.type === "atrule" ? Object.setPrototypeOf(d, c.prototype) : d.type === "rule" ? Object.setPrototypeOf(d, s.prototype) : d.type === "decl" ? Object.setPrototypeOf(d, r.prototype) : d.type === "comment" ? Object.setPrototypeOf(d, n.prototype) : d.type === "root" && Object.setPrototypeOf(d, l.prototype), d[t] = !0, d.nodes && d.nodes.forEach((p) => {
      h.rebuild(p);
    });
  }, ua;
}
var da, pd;
function pl() {
  if (pd) return da;
  pd = 1;
  let e = kn(), t, r;
  class n extends e {
    constructor(o) {
      super({ type: "document", ...o }), this.nodes || (this.nodes = []);
    }
    toResult(o = {}) {
      return new t(new r(), this, o).stringify();
    }
  }
  return n.registerLazyResult = (i) => {
    t = i;
  }, n.registerProcessor = (i) => {
    r = i;
  }, da = n, n.default = n, da;
}
var pa, hd;
function ah() {
  if (hd) return pa;
  hd = 1;
  let e = {};
  return pa = function(r) {
    e[r] || (e[r] = !0, typeof console < "u" && console.warn && console.warn(r));
  }, pa;
}
var ha, fd;
function lh() {
  if (fd) return ha;
  fd = 1;
  class e {
    constructor(r, n = {}) {
      if (this.type = "warning", this.text = r, n.node && n.node.source) {
        let i = n.node.rangeBy(n);
        this.line = i.start.line, this.column = i.start.column, this.endLine = i.end.line, this.endColumn = i.end.column;
      }
      for (let i in n) this[i] = n[i];
    }
    toString() {
      return this.node ? this.node.error(this.text, {
        index: this.index,
        plugin: this.plugin,
        word: this.word
      }).message : this.plugin ? this.plugin + ": " + this.text : this.text;
    }
  }
  return ha = e, e.default = e, ha;
}
var fa, md;
function hl() {
  if (md) return fa;
  md = 1;
  let e = lh();
  class t {
    constructor(n, i, o) {
      this.processor = n, this.messages = [], this.root = i, this.opts = o, this.css = void 0, this.map = void 0;
    }
    toString() {
      return this.css;
    }
    warn(n, i = {}) {
      i.plugin || this.lastPlugin && this.lastPlugin.postcssPlugin && (i.plugin = this.lastPlugin.postcssPlugin);
      let o = new e(n, i);
      return this.messages.push(o), o;
    }
    warnings() {
      return this.messages.filter((n) => n.type === "warning");
    }
    get content() {
      return this.css;
    }
  }
  return fa = t, t.default = t, fa;
}
var ma, gd;
function Vv() {
  if (gd) return ma;
  gd = 1;
  const e = 39, t = 34, r = 92, n = 47, i = 10, o = 32, s = 12, c = 9, l = 13, u = 91, a = 93, h = 40, d = 41, p = 123, g = 125, f = 59, y = 42, C = 58, w = 64, v = /[\t\n\f\r "#'()/;[\\\]{}]/g, T = /[\t\n\f\r !"#'():;@[\\\]{}]|\/(?=\*)/g, S = /.[\r\n"'(/\\]/, E = /[\da-f]/i;
  return ma = function(O, D = {}) {
    let $ = O.css.valueOf(), re = D.ignoreErrors, W, P, Pe, Qe, ke, ge, Le, je, Be, ve, et = $.length, F = 0, ee = [], ae = [];
    function ie() {
      return F;
    }
    function ye(se) {
      throw O.error("Unclosed " + se, F);
    }
    function Ce() {
      return ae.length === 0 && F >= et;
    }
    function le(se) {
      if (ae.length) return ae.pop();
      if (F >= et) return;
      let $e = se ? se.ignoreUnclosed : !1;
      switch (W = $.charCodeAt(F), W) {
        case i:
        case o:
        case c:
        case l:
        case s: {
          P = F;
          do
            P += 1, W = $.charCodeAt(P);
          while (W === o || W === i || W === c || W === l || W === s);
          ve = ["space", $.slice(F, P)], F = P - 1;
          break;
        }
        case u:
        case a:
        case p:
        case g:
        case C:
        case f:
        case d: {
          let Se = String.fromCharCode(W);
          ve = [Se, Se, F];
          break;
        }
        case h: {
          if (je = ee.length ? ee.pop()[1] : "", Be = $.charCodeAt(F + 1), je === "url" && Be !== e && Be !== t && Be !== o && Be !== i && Be !== c && Be !== s && Be !== l) {
            P = F;
            do {
              if (ge = !1, P = $.indexOf(")", P + 1), P === -1)
                if (re || $e) {
                  P = F;
                  break;
                } else
                  ye("bracket");
              for (Le = P; $.charCodeAt(Le - 1) === r; )
                Le -= 1, ge = !ge;
            } while (ge);
            ve = ["brackets", $.slice(F, P + 1), F, P], F = P;
          } else
            P = $.indexOf(")", F + 1), Qe = $.slice(F, P + 1), P === -1 || S.test(Qe) ? ve = ["(", "(", F] : (ve = ["brackets", Qe, F, P], F = P);
          break;
        }
        case e:
        case t: {
          Pe = W === e ? "'" : '"', P = F;
          do {
            if (ge = !1, P = $.indexOf(Pe, P + 1), P === -1)
              if (re || $e) {
                P = F + 1;
                break;
              } else
                ye("string");
            for (Le = P; $.charCodeAt(Le - 1) === r; )
              Le -= 1, ge = !ge;
          } while (ge);
          ve = ["string", $.slice(F, P + 1), F, P], F = P;
          break;
        }
        case w: {
          v.lastIndex = F + 1, v.test($), v.lastIndex === 0 ? P = $.length - 1 : P = v.lastIndex - 2, ve = ["at-word", $.slice(F, P + 1), F, P], F = P;
          break;
        }
        case r: {
          for (P = F, ke = !0; $.charCodeAt(P + 1) === r; )
            P += 1, ke = !ke;
          if (W = $.charCodeAt(P + 1), ke && W !== n && W !== o && W !== i && W !== c && W !== l && W !== s && (P += 1, E.test($.charAt(P)))) {
            for (; E.test($.charAt(P + 1)); )
              P += 1;
            $.charCodeAt(P + 1) === o && (P += 1);
          }
          ve = ["word", $.slice(F, P + 1), F, P], F = P;
          break;
        }
        default: {
          W === n && $.charCodeAt(F + 1) === y ? (P = $.indexOf("*/", F + 2) + 1, P === 0 && (re || $e ? P = $.length : ye("comment")), ve = ["comment", $.slice(F, P + 1), F, P], F = P) : (T.lastIndex = F + 1, T.test($), T.lastIndex === 0 ? P = $.length - 1 : P = T.lastIndex - 2, ve = ["word", $.slice(F, P + 1), F, P], ee.push(ve), F = P);
          break;
        }
      }
      return F++, ve;
    }
    function mt(se) {
      ae.push(se);
    }
    return {
      back: mt,
      endOfFile: Ce,
      nextToken: le,
      position: ie
    };
  }, ma;
}
var ga, yd;
function fl() {
  if (yd) return ga;
  yd = 1;
  let e = kn();
  class t extends e {
    constructor(n) {
      super(n), this.type = "atrule";
    }
    append(...n) {
      return this.proxyOf.nodes || (this.nodes = []), super.append(...n);
    }
    prepend(...n) {
      return this.proxyOf.nodes || (this.nodes = []), super.prepend(...n);
    }
  }
  return ga = t, t.default = t, e.registerAtRule(t), ga;
}
var ya, bd;
function xi() {
  if (bd) return ya;
  bd = 1;
  let e = kn(), t, r;
  class n extends e {
    constructor(o) {
      super(o), this.type = "root", this.nodes || (this.nodes = []);
    }
    normalize(o, s, c) {
      let l = super.normalize(o);
      if (s) {
        if (c === "prepend")
          this.nodes.length > 1 ? s.raws.before = this.nodes[1].raws.before : delete s.raws.before;
        else if (this.first !== s)
          for (let u of l)
            u.raws.before = s.raws.before;
      }
      return l;
    }
    removeChild(o, s) {
      let c = this.index(o);
      return !s && c === 0 && this.nodes.length > 1 && (this.nodes[1].raws.before = this.nodes[c].raws.before), super.removeChild(o);
    }
    toResult(o = {}) {
      return new t(new r(), this, o).stringify();
    }
  }
  return n.registerLazyResult = (i) => {
    t = i;
  }, n.registerProcessor = (i) => {
    r = i;
  }, ya = n, n.default = n, e.registerRoot(n), ya;
}
var ba, kd;
function ch() {
  if (kd) return ba;
  kd = 1;
  let e = {
    comma(t) {
      return e.split(t, [","], !0);
    },
    space(t) {
      let r = [" ", `
`, "	"];
      return e.split(t, r);
    },
    split(t, r, n) {
      let i = [], o = "", s = !1, c = 0, l = !1, u = "", a = !1;
      for (let h of t)
        a ? a = !1 : h === "\\" ? a = !0 : l ? h === u && (l = !1) : h === '"' || h === "'" ? (l = !0, u = h) : h === "(" ? c += 1 : h === ")" ? c > 0 && (c -= 1) : c === 0 && r.includes(h) && (s = !0), s ? (o !== "" && i.push(o.trim()), o = "", s = !1) : o += h;
      return (n || o !== "") && i.push(o.trim()), i;
    }
  };
  return ba = e, e.default = e, ba;
}
var ka, vd;
function ml() {
  if (vd) return ka;
  vd = 1;
  let e = kn(), t = ch();
  class r extends e {
    constructor(i) {
      super(i), this.type = "rule", this.nodes || (this.nodes = []);
    }
    get selectors() {
      return t.comma(this.selector);
    }
    set selectors(i) {
      let o = this.selector ? this.selector.match(/,\s*/) : null, s = o ? o[0] : "," + this.raw("between", "beforeOpen");
      this.selector = i.join(s);
    }
  }
  return ka = r, r.default = r, e.registerRule(r), ka;
}
var va, wd;
function Kv() {
  if (wd) return va;
  wd = 1;
  let e = No(), t = Vv(), r = $o(), n = fl(), i = xi(), o = ml();
  const s = {
    empty: !0,
    space: !0
  };
  function c(u) {
    for (let a = u.length - 1; a >= 0; a--) {
      let h = u[a], d = h[3] || h[2];
      if (d) return d;
    }
  }
  class l {
    constructor(a) {
      this.input = a, this.root = new i(), this.current = this.root, this.spaces = "", this.semicolon = !1, this.createTokenizer(), this.root.source = { input: a, start: { column: 1, line: 1, offset: 0 } };
    }
    atrule(a) {
      let h = new n();
      h.name = a[1].slice(1), h.name === "" && this.unnamedAtrule(h, a), this.init(h, a[2]);
      let d, p, g, f = !1, y = !1, C = [], w = [];
      for (; !this.tokenizer.endOfFile(); ) {
        if (a = this.tokenizer.nextToken(), d = a[0], d === "(" || d === "[" ? w.push(d === "(" ? ")" : "]") : d === "{" && w.length > 0 ? w.push("}") : d === w[w.length - 1] && w.pop(), w.length === 0)
          if (d === ";") {
            h.source.end = this.getPosition(a[2]), h.source.end.offset++, this.semicolon = !0;
            break;
          } else if (d === "{") {
            y = !0;
            break;
          } else if (d === "}") {
            if (C.length > 0) {
              for (g = C.length - 1, p = C[g]; p && p[0] === "space"; )
                p = C[--g];
              p && (h.source.end = this.getPosition(p[3] || p[2]), h.source.end.offset++);
            }
            this.end(a);
            break;
          } else
            C.push(a);
        else
          C.push(a);
        if (this.tokenizer.endOfFile()) {
          f = !0;
          break;
        }
      }
      h.raws.between = this.spacesAndCommentsFromEnd(C), C.length ? (h.raws.afterName = this.spacesAndCommentsFromStart(C), this.raw(h, "params", C), f && (a = C[C.length - 1], h.source.end = this.getPosition(a[3] || a[2]), h.source.end.offset++, this.spaces = h.raws.between, h.raws.between = "")) : (h.raws.afterName = "", h.params = ""), y && (h.nodes = [], this.current = h);
    }
    checkMissedSemicolon(a) {
      let h = this.colon(a);
      if (h === !1) return;
      let d = 0, p;
      for (let g = h - 1; g >= 0 && (p = a[g], !(p[0] !== "space" && (d += 1, d === 2))); g--)
        ;
      throw this.input.error(
        "Missed semicolon",
        p[0] === "word" ? p[3] + 1 : p[2]
      );
    }
    colon(a) {
      let h = 0, d, p, g;
      for (let [f, y] of a.entries()) {
        if (d = y, p = d[0], p === "(" && (h += 1), p === ")" && (h -= 1), h === 0 && p === ":")
          if (!g)
            this.doubleColon(d);
          else {
            if (g[0] === "word" && g[1] === "progid")
              continue;
            return f;
          }
        g = d;
      }
      return !1;
    }
    comment(a) {
      let h = new r();
      this.init(h, a[2]), h.source.end = this.getPosition(a[3] || a[2]), h.source.end.offset++;
      let d = a[1].slice(2, -2);
      if (/^\s*$/.test(d))
        h.text = "", h.raws.left = d, h.raws.right = "";
      else {
        let p = d.match(/^(\s*)([^]*\S)(\s*)$/);
        h.text = p[2], h.raws.left = p[1], h.raws.right = p[3];
      }
    }
    createTokenizer() {
      this.tokenizer = t(this.input);
    }
    decl(a, h) {
      let d = new e();
      this.init(d, a[0][2]);
      let p = a[a.length - 1];
      for (p[0] === ";" && (this.semicolon = !0, a.pop()), d.source.end = this.getPosition(
        p[3] || p[2] || c(a)
      ), d.source.end.offset++; a[0][0] !== "word"; )
        a.length === 1 && this.unknownWord(a), d.raws.before += a.shift()[1];
      for (d.source.start = this.getPosition(a[0][2]), d.prop = ""; a.length; ) {
        let w = a[0][0];
        if (w === ":" || w === "space" || w === "comment")
          break;
        d.prop += a.shift()[1];
      }
      d.raws.between = "";
      let g;
      for (; a.length; )
        if (g = a.shift(), g[0] === ":") {
          d.raws.between += g[1];
          break;
        } else
          g[0] === "word" && /\w/.test(g[1]) && this.unknownWord([g]), d.raws.between += g[1];
      (d.prop[0] === "_" || d.prop[0] === "*") && (d.raws.before += d.prop[0], d.prop = d.prop.slice(1));
      let f = [], y;
      for (; a.length && (y = a[0][0], !(y !== "space" && y !== "comment")); )
        f.push(a.shift());
      this.precheckMissedSemicolon(a);
      for (let w = a.length - 1; w >= 0; w--) {
        if (g = a[w], g[1].toLowerCase() === "!important") {
          d.important = !0;
          let v = this.stringFrom(a, w);
          v = this.spacesFromEnd(a) + v, v !== " !important" && (d.raws.important = v);
          break;
        } else if (g[1].toLowerCase() === "important") {
          let v = a.slice(0), T = "";
          for (let S = w; S > 0; S--) {
            let E = v[S][0];
            if (T.trim().indexOf("!") === 0 && E !== "space")
              break;
            T = v.pop()[1] + T;
          }
          T.trim().indexOf("!") === 0 && (d.important = !0, d.raws.important = T, a = v);
        }
        if (g[0] !== "space" && g[0] !== "comment")
          break;
      }
      a.some((w) => w[0] !== "space" && w[0] !== "comment") && (d.raws.between += f.map((w) => w[1]).join(""), f = []), this.raw(d, "value", f.concat(a), h), d.value.includes(":") && !h && this.checkMissedSemicolon(a);
    }
    doubleColon(a) {
      throw this.input.error(
        "Double colon",
        { offset: a[2] },
        { offset: a[2] + a[1].length }
      );
    }
    emptyRule(a) {
      let h = new o();
      this.init(h, a[2]), h.selector = "", h.raws.between = "", this.current = h;
    }
    end(a) {
      this.current.nodes && this.current.nodes.length && (this.current.raws.semicolon = this.semicolon), this.semicolon = !1, this.current.raws.after = (this.current.raws.after || "") + this.spaces, this.spaces = "", this.current.parent ? (this.current.source.end = this.getPosition(a[2]), this.current.source.end.offset++, this.current = this.current.parent) : this.unexpectedClose(a);
    }
    endFile() {
      this.current.parent && this.unclosedBlock(), this.current.nodes && this.current.nodes.length && (this.current.raws.semicolon = this.semicolon), this.current.raws.after = (this.current.raws.after || "") + this.spaces, this.root.source.end = this.getPosition(this.tokenizer.position());
    }
    freeSemicolon(a) {
      if (this.spaces += a[1], this.current.nodes) {
        let h = this.current.nodes[this.current.nodes.length - 1];
        h && h.type === "rule" && !h.raws.ownSemicolon && (h.raws.ownSemicolon = this.spaces, this.spaces = "");
      }
    }
    // Helpers
    getPosition(a) {
      let h = this.input.fromOffset(a);
      return {
        column: h.col,
        line: h.line,
        offset: a
      };
    }
    init(a, h) {
      this.current.push(a), a.source = {
        input: this.input,
        start: this.getPosition(h)
      }, a.raws.before = this.spaces, this.spaces = "", a.type !== "comment" && (this.semicolon = !1);
    }
    other(a) {
      let h = !1, d = null, p = !1, g = null, f = [], y = a[1].startsWith("--"), C = [], w = a;
      for (; w; ) {
        if (d = w[0], C.push(w), d === "(" || d === "[")
          g || (g = w), f.push(d === "(" ? ")" : "]");
        else if (y && p && d === "{")
          g || (g = w), f.push("}");
        else if (f.length === 0)
          if (d === ";")
            if (p) {
              this.decl(C, y);
              return;
            } else
              break;
          else if (d === "{") {
            this.rule(C);
            return;
          } else if (d === "}") {
            this.tokenizer.back(C.pop()), h = !0;
            break;
          } else d === ":" && (p = !0);
        else d === f[f.length - 1] && (f.pop(), f.length === 0 && (g = null));
        w = this.tokenizer.nextToken();
      }
      if (this.tokenizer.endOfFile() && (h = !0), f.length > 0 && this.unclosedBracket(g), h && p) {
        if (!y)
          for (; C.length && (w = C[C.length - 1][0], !(w !== "space" && w !== "comment")); )
            this.tokenizer.back(C.pop());
        this.decl(C, y);
      } else
        this.unknownWord(C);
    }
    parse() {
      let a;
      for (; !this.tokenizer.endOfFile(); )
        switch (a = this.tokenizer.nextToken(), a[0]) {
          case "space":
            this.spaces += a[1];
            break;
          case ";":
            this.freeSemicolon(a);
            break;
          case "}":
            this.end(a);
            break;
          case "comment":
            this.comment(a);
            break;
          case "at-word":
            this.atrule(a);
            break;
          case "{":
            this.emptyRule(a);
            break;
          default:
            this.other(a);
            break;
        }
      this.endFile();
    }
    precheckMissedSemicolon() {
    }
    raw(a, h, d, p) {
      let g, f, y = d.length, C = "", w = !0, v, T;
      for (let S = 0; S < y; S += 1)
        g = d[S], f = g[0], f === "space" && S === y - 1 && !p ? w = !1 : f === "comment" ? (T = d[S - 1] ? d[S - 1][0] : "empty", v = d[S + 1] ? d[S + 1][0] : "empty", !s[T] && !s[v] ? C.slice(-1) === "," ? w = !1 : C += g[1] : w = !1) : C += g[1];
      if (!w) {
        let S = d.reduce((E, A) => E + A[1], "");
        a.raws[h] = { raw: S, value: C };
      }
      a[h] = C;
    }
    rule(a) {
      a.pop();
      let h = new o();
      this.init(h, a[0][2]), h.raws.between = this.spacesAndCommentsFromEnd(a), this.raw(h, "selector", a), this.current = h;
    }
    spacesAndCommentsFromEnd(a) {
      let h, d = "";
      for (; a.length && (h = a[a.length - 1][0], !(h !== "space" && h !== "comment")); )
        d = a.pop()[1] + d;
      return d;
    }
    // Errors
    spacesAndCommentsFromStart(a) {
      let h, d = "";
      for (; a.length && (h = a[0][0], !(h !== "space" && h !== "comment")); )
        d += a.shift()[1];
      return d;
    }
    spacesFromEnd(a) {
      let h, d = "";
      for (; a.length && (h = a[a.length - 1][0], h === "space"); )
        d = a.pop()[1] + d;
      return d;
    }
    stringFrom(a, h) {
      let d = "";
      for (let p = h; p < a.length; p++)
        d += a[p][1];
      return a.splice(h, a.length - h), d;
    }
    unclosedBlock() {
      let a = this.current.source.start;
      throw this.input.error("Unclosed block", a.line, a.column);
    }
    unclosedBracket(a) {
      throw this.input.error(
        "Unclosed bracket",
        { offset: a[2] },
        { offset: a[2] + 1 }
      );
    }
    unexpectedClose(a) {
      throw this.input.error(
        "Unexpected }",
        { offset: a[2] },
        { offset: a[2] + 1 }
      );
    }
    unknownWord(a) {
      throw this.input.error(
        "Unknown word",
        { offset: a[0][2] },
        { offset: a[0][2] + a[0][1].length }
      );
    }
    unnamedAtrule(a, h) {
      throw this.input.error(
        "At-rule without name",
        { offset: h[2] },
        { offset: h[2] + h[1].length }
      );
    }
  }
  return va = l, va;
}
var wa, xd;
function gl() {
  if (xd) return wa;
  xd = 1;
  let e = kn(), t = Kv(), r = Po();
  function n(i, o) {
    let s = new r(i, o), c = new t(s);
    try {
      c.parse();
    } catch (l) {
      throw process.env.NODE_ENV !== "production" && l.name === "CssSyntaxError" && o && o.from && (/\.scss$/i.test(o.from) ? l.message += `
You tried to parse SCSS with the standard CSS parser; try again with the postcss-scss parser` : /\.sass/i.test(o.from) ? l.message += `
You tried to parse Sass with the standard CSS parser; try again with the postcss-sass parser` : /\.less$/i.test(o.from) && (l.message += `
You tried to parse Less with the standard CSS parser; try again with the postcss-less parser`)), l;
    }
    return c.root;
  }
  return wa = n, n.default = n, e.registerParse(n), wa;
}
var xa, Sd;
function uh() {
  if (Sd) return xa;
  Sd = 1;
  let { isClean: e, my: t } = dl(), r = sh(), n = Io(), i = kn(), o = pl(), s = ah(), c = hl(), l = gl(), u = xi();
  const a = {
    atrule: "AtRule",
    comment: "Comment",
    decl: "Declaration",
    document: "Document",
    root: "Root",
    rule: "Rule"
  }, h = {
    AtRule: !0,
    AtRuleExit: !0,
    Comment: !0,
    CommentExit: !0,
    Declaration: !0,
    DeclarationExit: !0,
    Document: !0,
    DocumentExit: !0,
    Once: !0,
    OnceExit: !0,
    postcssPlugin: !0,
    prepare: !0,
    Root: !0,
    RootExit: !0,
    Rule: !0,
    RuleExit: !0
  }, d = {
    Once: !0,
    postcssPlugin: !0,
    prepare: !0
  }, p = 0;
  function g(T) {
    return typeof T == "object" && typeof T.then == "function";
  }
  function f(T) {
    let S = !1, E = a[T.type];
    return T.type === "decl" ? S = T.prop.toLowerCase() : T.type === "atrule" && (S = T.name.toLowerCase()), S && T.append ? [
      E,
      E + "-" + S,
      p,
      E + "Exit",
      E + "Exit-" + S
    ] : S ? [E, E + "-" + S, E + "Exit", E + "Exit-" + S] : T.append ? [E, p, E + "Exit"] : [E, E + "Exit"];
  }
  function y(T) {
    let S;
    return T.type === "document" ? S = ["Document", p, "DocumentExit"] : T.type === "root" ? S = ["Root", p, "RootExit"] : S = f(T), {
      eventIndex: 0,
      events: S,
      iterator: 0,
      node: T,
      visitorIndex: 0,
      visitors: []
    };
  }
  function C(T) {
    return T[e] = !1, T.nodes && T.nodes.forEach((S) => C(S)), T;
  }
  let w = {};
  class v {
    constructor(S, E, A) {
      this.stringified = !1, this.processed = !1;
      let O;
      if (typeof E == "object" && E !== null && (E.type === "root" || E.type === "document"))
        O = C(E);
      else if (E instanceof v || E instanceof c)
        O = C(E.root), E.map && (typeof A.map > "u" && (A.map = {}), A.map.inline || (A.map.inline = !1), A.map.prev = E.map);
      else {
        let D = l;
        A.syntax && (D = A.syntax.parse), A.parser && (D = A.parser), D.parse && (D = D.parse);
        try {
          O = D(E, A);
        } catch ($) {
          this.processed = !0, this.error = $;
        }
        O && !O[t] && i.rebuild(O);
      }
      this.result = new c(S, O, A), this.helpers = { ...w, postcss: w, result: this.result }, this.plugins = this.processor.plugins.map((D) => typeof D == "object" && D.prepare ? { ...D, ...D.prepare(this.result) } : D);
    }
    async() {
      return this.error ? Promise.reject(this.error) : this.processed ? Promise.resolve(this.result) : (this.processing || (this.processing = this.runAsync()), this.processing);
    }
    catch(S) {
      return this.async().catch(S);
    }
    finally(S) {
      return this.async().then(S, S);
    }
    getAsyncError() {
      throw new Error("Use process(css).then(cb) to work with async plugins");
    }
    handleError(S, E) {
      let A = this.result.lastPlugin;
      try {
        if (E && E.addToError(S), this.error = S, S.name === "CssSyntaxError" && !S.plugin)
          S.plugin = A.postcssPlugin, S.setMessage();
        else if (A.postcssVersion && process.env.NODE_ENV !== "production") {
          let O = A.postcssPlugin, D = A.postcssVersion, $ = this.result.processor.version, re = D.split("."), W = $.split(".");
          (re[0] !== W[0] || parseInt(re[1]) > parseInt(W[1])) && console.error(
            "Unknown error from PostCSS plugin. Your current PostCSS version is " + $ + ", but " + O + " uses " + D + ". Perhaps this is the source of the error below."
          );
        }
      } catch (O) {
        console && console.error && console.error(O);
      }
      return S;
    }
    prepareVisitors() {
      this.listeners = {};
      let S = (E, A, O) => {
        this.listeners[A] || (this.listeners[A] = []), this.listeners[A].push([E, O]);
      };
      for (let E of this.plugins)
        if (typeof E == "object")
          for (let A in E) {
            if (!h[A] && /^[A-Z]/.test(A))
              throw new Error(
                `Unknown event ${A} in ${E.postcssPlugin}. Try to update PostCSS (${this.processor.version} now).`
              );
            if (!d[A])
              if (typeof E[A] == "object")
                for (let O in E[A])
                  O === "*" ? S(E, A, E[A][O]) : S(
                    E,
                    A + "-" + O.toLowerCase(),
                    E[A][O]
                  );
              else typeof E[A] == "function" && S(E, A, E[A]);
          }
      this.hasListener = Object.keys(this.listeners).length > 0;
    }
    async runAsync() {
      this.plugin = 0;
      for (let S = 0; S < this.plugins.length; S++) {
        let E = this.plugins[S], A = this.runOnRoot(E);
        if (g(A))
          try {
            await A;
          } catch (O) {
            throw this.handleError(O);
          }
      }
      if (this.prepareVisitors(), this.hasListener) {
        let S = this.result.root;
        for (; !S[e]; ) {
          S[e] = !0;
          let E = [y(S)];
          for (; E.length > 0; ) {
            let A = this.visitTick(E);
            if (g(A))
              try {
                await A;
              } catch (O) {
                let D = E[E.length - 1].node;
                throw this.handleError(O, D);
              }
          }
        }
        if (this.listeners.OnceExit)
          for (let [E, A] of this.listeners.OnceExit) {
            this.result.lastPlugin = E;
            try {
              if (S.type === "document") {
                let O = S.nodes.map(
                  (D) => A(D, this.helpers)
                );
                await Promise.all(O);
              } else
                await A(S, this.helpers);
            } catch (O) {
              throw this.handleError(O);
            }
          }
      }
      return this.processed = !0, this.stringify();
    }
    runOnRoot(S) {
      this.result.lastPlugin = S;
      try {
        if (typeof S == "object" && S.Once) {
          if (this.result.root.type === "document") {
            let E = this.result.root.nodes.map(
              (A) => S.Once(A, this.helpers)
            );
            return g(E[0]) ? Promise.all(E) : E;
          }
          return S.Once(this.result.root, this.helpers);
        } else if (typeof S == "function")
          return S(this.result.root, this.result);
      } catch (E) {
        throw this.handleError(E);
      }
    }
    stringify() {
      if (this.error) throw this.error;
      if (this.stringified) return this.result;
      this.stringified = !0, this.sync();
      let S = this.result.opts, E = n;
      S.syntax && (E = S.syntax.stringify), S.stringifier && (E = S.stringifier), E.stringify && (E = E.stringify);
      let O = new r(E, this.result.root, this.result.opts).generate();
      return this.result.css = O[0], this.result.map = O[1], this.result;
    }
    sync() {
      if (this.error) throw this.error;
      if (this.processed) return this.result;
      if (this.processed = !0, this.processing)
        throw this.getAsyncError();
      for (let S of this.plugins) {
        let E = this.runOnRoot(S);
        if (g(E))
          throw this.getAsyncError();
      }
      if (this.prepareVisitors(), this.hasListener) {
        let S = this.result.root;
        for (; !S[e]; )
          S[e] = !0, this.walkSync(S);
        if (this.listeners.OnceExit)
          if (S.type === "document")
            for (let E of S.nodes)
              this.visitSync(this.listeners.OnceExit, E);
          else
            this.visitSync(this.listeners.OnceExit, S);
      }
      return this.result;
    }
    then(S, E) {
      return process.env.NODE_ENV !== "production" && ("from" in this.opts || s(
        "Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning."
      )), this.async().then(S, E);
    }
    toString() {
      return this.css;
    }
    visitSync(S, E) {
      for (let [A, O] of S) {
        this.result.lastPlugin = A;
        let D;
        try {
          D = O(E, this.helpers);
        } catch ($) {
          throw this.handleError($, E.proxyOf);
        }
        if (E.type !== "root" && E.type !== "document" && !E.parent)
          return !0;
        if (g(D))
          throw this.getAsyncError();
      }
    }
    visitTick(S) {
      let E = S[S.length - 1], { node: A, visitors: O } = E;
      if (A.type !== "root" && A.type !== "document" && !A.parent) {
        S.pop();
        return;
      }
      if (O.length > 0 && E.visitorIndex < O.length) {
        let [$, re] = O[E.visitorIndex];
        E.visitorIndex += 1, E.visitorIndex === O.length && (E.visitors = [], E.visitorIndex = 0), this.result.lastPlugin = $;
        try {
          return re(A.toProxy(), this.helpers);
        } catch (W) {
          throw this.handleError(W, A);
        }
      }
      if (E.iterator !== 0) {
        let $ = E.iterator, re;
        for (; re = A.nodes[A.indexes[$]]; )
          if (A.indexes[$] += 1, !re[e]) {
            re[e] = !0, S.push(y(re));
            return;
          }
        E.iterator = 0, delete A.indexes[$];
      }
      let D = E.events;
      for (; E.eventIndex < D.length; ) {
        let $ = D[E.eventIndex];
        if (E.eventIndex += 1, $ === p) {
          A.nodes && A.nodes.length && (A[e] = !0, E.iterator = A.getIterator());
          return;
        } else if (this.listeners[$]) {
          E.visitors = this.listeners[$];
          return;
        }
      }
      S.pop();
    }
    walkSync(S) {
      S[e] = !0;
      let E = f(S);
      for (let A of E)
        if (A === p)
          S.nodes && S.each((O) => {
            O[e] || this.walkSync(O);
          });
        else {
          let O = this.listeners[A];
          if (O && this.visitSync(O, S.toProxy()))
            return;
        }
    }
    warnings() {
      return this.sync().warnings();
    }
    get content() {
      return this.stringify().content;
    }
    get css() {
      return this.stringify().css;
    }
    get map() {
      return this.stringify().map;
    }
    get messages() {
      return this.sync().messages;
    }
    get opts() {
      return this.result.opts;
    }
    get processor() {
      return this.result.processor;
    }
    get root() {
      return this.sync().root;
    }
    get [Symbol.toStringTag]() {
      return "LazyResult";
    }
  }
  return v.registerPostcss = (T) => {
    w = T;
  }, xa = v, v.default = v, u.registerLazyResult(v), o.registerLazyResult(v), xa;
}
var Sa, Ed;
function Xv() {
  if (Ed) return Sa;
  Ed = 1;
  let e = sh(), t = Io(), r = ah(), n = gl();
  const i = hl();
  class o {
    constructor(c, l, u) {
      l = l.toString(), this.stringified = !1, this._processor = c, this._css = l, this._opts = u, this._map = void 0;
      let a, h = t;
      this.result = new i(this._processor, a, this._opts), this.result.css = l;
      let d = this;
      Object.defineProperty(this.result, "root", {
        get() {
          return d.root;
        }
      });
      let p = new e(h, a, this._opts, l);
      if (p.isMap()) {
        let [g, f] = p.generate();
        g && (this.result.css = g), f && (this.result.map = f);
      } else
        p.clearAnnotation(), this.result.css = p.css;
    }
    async() {
      return this.error ? Promise.reject(this.error) : Promise.resolve(this.result);
    }
    catch(c) {
      return this.async().catch(c);
    }
    finally(c) {
      return this.async().then(c, c);
    }
    sync() {
      if (this.error) throw this.error;
      return this.result;
    }
    then(c, l) {
      return process.env.NODE_ENV !== "production" && ("from" in this._opts || r(
        "Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning."
      )), this.async().then(c, l);
    }
    toString() {
      return this._css;
    }
    warnings() {
      return [];
    }
    get content() {
      return this.result.css;
    }
    get css() {
      return this.result.css;
    }
    get map() {
      return this.result.map;
    }
    get messages() {
      return [];
    }
    get opts() {
      return this.result.opts;
    }
    get processor() {
      return this.result.processor;
    }
    get root() {
      if (this._root)
        return this._root;
      let c, l = n;
      try {
        c = l(this._css, this._opts);
      } catch (u) {
        this.error = u;
      }
      if (this.error)
        throw this.error;
      return this._root = c, c;
    }
    get [Symbol.toStringTag]() {
      return "NoWorkResult";
    }
  }
  return Sa = o, o.default = o, Sa;
}
var Ea, Cd;
function Gv() {
  if (Cd) return Ea;
  Cd = 1;
  let e = Xv(), t = uh(), r = pl(), n = xi();
  class i {
    constructor(s = []) {
      this.version = "8.4.38", this.plugins = this.normalize(s);
    }
    normalize(s) {
      let c = [];
      for (let l of s)
        if (l.postcss === !0 ? l = l() : l.postcss && (l = l.postcss), typeof l == "object" && Array.isArray(l.plugins))
          c = c.concat(l.plugins);
        else if (typeof l == "object" && l.postcssPlugin)
          c.push(l);
        else if (typeof l == "function")
          c.push(l);
        else if (typeof l == "object" && (l.parse || l.stringify)) {
          if (process.env.NODE_ENV !== "production")
            throw new Error(
              "PostCSS syntaxes cannot be used as plugins. Instead, please use one of the syntax/parser/stringifier options as outlined in your PostCSS runner documentation."
            );
        } else
          throw new Error(l + " is not a PostCSS plugin");
      return c;
    }
    process(s, c = {}) {
      return !this.plugins.length && !c.parser && !c.stringifier && !c.syntax ? new e(this, s, c) : new t(this, s, c);
    }
    use(s) {
      return this.plugins = this.plugins.concat(this.normalize([s])), this;
    }
  }
  return Ea = i, i.default = i, n.registerProcessor(i), r.registerProcessor(i), Ea;
}
var Ca, Md;
function Jv() {
  if (Md) return Ca;
  Md = 1;
  let e = No(), t = oh(), r = $o(), n = fl(), i = Po(), o = xi(), s = ml();
  function c(l, u) {
    if (Array.isArray(l)) return l.map((d) => c(d));
    let { inputs: a, ...h } = l;
    if (a) {
      u = [];
      for (let d of a) {
        let p = { ...d, __proto__: i.prototype };
        p.map && (p.map = {
          ...p.map,
          __proto__: t.prototype
        }), u.push(p);
      }
    }
    if (h.nodes && (h.nodes = l.nodes.map((d) => c(d, u))), h.source) {
      let { inputId: d, ...p } = h.source;
      h.source = p, d != null && (h.source.input = u[d]);
    }
    if (h.type === "root")
      return new o(h);
    if (h.type === "decl")
      return new e(h);
    if (h.type === "rule")
      return new s(h);
    if (h.type === "comment")
      return new r(h);
    if (h.type === "atrule")
      return new n(h);
    throw new Error("Unknown node type: " + l.type);
  }
  return Ca = c, c.default = c, Ca;
}
var Ma, Rd;
function Zv() {
  if (Rd) return Ma;
  Rd = 1;
  let e = ul(), t = No(), r = uh(), n = kn(), i = Gv(), o = Io(), s = Jv(), c = pl(), l = lh(), u = $o(), a = fl(), h = hl(), d = Po(), p = gl(), g = ch(), f = ml(), y = xi(), C = Oo();
  function w(...v) {
    return v.length === 1 && Array.isArray(v[0]) && (v = v[0]), new i(v);
  }
  return w.plugin = function(T, S) {
    let E = !1;
    function A(...D) {
      console && console.warn && !E && (E = !0, console.warn(
        T + `: postcss.plugin was deprecated. Migration guide:
https://evilmartians.com/chronicles/postcss-8-plugin-migration`
      ), process.env.LANG && process.env.LANG.startsWith("cn") && console.warn(
        T + `: 里面 postcss.plugin 被弃用. 迁移指南:
https://www.w3ctech.com/topic/2226`
      ));
      let $ = S(...D);
      return $.postcssPlugin = T, $.postcssVersion = new i().version, $;
    }
    let O;
    return Object.defineProperty(A, "postcss", {
      get() {
        return O || (O = A()), O;
      }
    }), A.process = function(D, $, re) {
      return w([A(re)]).process(D, $);
    }, A;
  }, w.stringify = o, w.parse = p, w.fromJSON = s, w.list = g, w.comment = (v) => new u(v), w.atRule = (v) => new a(v), w.decl = (v) => new t(v), w.rule = (v) => new f(v), w.root = (v) => new y(v), w.document = (v) => new c(v), w.CssSyntaxError = e, w.Declaration = t, w.Container = n, w.Processor = i, w.Document = c, w.Comment = u, w.Warning = l, w.AtRule = a, w.Result = h, w.Input = d, w.Rule = f, w.Root = y, w.Node = C, r.registerPostcss(w), Ma = w, w.default = w, Ma;
}
var Qv = Zv();
const Je = /* @__PURE__ */ Bv(Qv);
Je.stringify;
Je.fromJSON;
Je.plugin;
Je.parse;
Je.list;
Je.document;
Je.comment;
Je.atRule;
Je.rule;
Je.decl;
Je.root;
Je.CssSyntaxError;
Je.Declaration;
Je.Container;
Je.Processor;
Je.Document;
Je.Comment;
Je.Warning;
Je.AtRule;
Je.Result;
Je.Input;
Je.Rule;
Je.Root;
Je.Node;
class yl {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any
  constructor(...t) {
    Zt(this, "parentElement", null), Zt(this, "parentNode", null), Zt(this, "ownerDocument"), Zt(this, "firstChild", null), Zt(this, "lastChild", null), Zt(this, "previousSibling", null), Zt(this, "nextSibling", null), Zt(this, "ELEMENT_NODE", 1), Zt(this, "TEXT_NODE", 3), Zt(this, "nodeType"), Zt(this, "nodeName"), Zt(this, "RRNodeType");
  }
  get childNodes() {
    const t = [];
    let r = this.firstChild;
    for (; r; )
      t.push(r), r = r.nextSibling;
    return t;
  }
  contains(t) {
    if (t instanceof yl) {
      if (t.ownerDocument !== this.ownerDocument) return !1;
      if (t === this) return !0;
    } else return !1;
    for (; t.parentNode; ) {
      if (t.parentNode === this) return !0;
      t = t.parentNode;
    }
    return !1;
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  appendChild(t) {
    throw new Error(
      "RRDomException: Failed to execute 'appendChild' on 'RRNode': This RRNode type does not support this method."
    );
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  insertBefore(t, r) {
    throw new Error(
      "RRDomException: Failed to execute 'insertBefore' on 'RRNode': This RRNode type does not support this method."
    );
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  removeChild(t) {
    throw new Error(
      "RRDomException: Failed to execute 'removeChild' on 'RRNode': This RRNode type does not support this method."
    );
  }
  toString() {
    return "RRNode";
  }
}
const Ad = {
  Node: [
    "childNodes",
    "parentNode",
    "parentElement",
    "textContent",
    "ownerDocument"
  ],
  ShadowRoot: ["host", "styleSheets"],
  Element: ["shadowRoot", "querySelector", "querySelectorAll"],
  MutationObserver: []
}, Td = {
  Node: ["contains", "getRootNode"],
  ShadowRoot: ["getSelection"],
  Element: [],
  MutationObserver: ["constructor"]
}, Qi = {}, dh = {}, e0 = () => !!globalThis.Zone;
function bl(e) {
  if (Qi[e])
    return Qi[e];
  const t = globalThis[e], r = t.prototype, n = e in Ad ? Ad[e] : void 0, i = !!(n && // @ts-expect-error 2345
  n.every(
    (c) => {
      var l, u;
      return !!((u = (l = Object.getOwnPropertyDescriptor(r, c)) == null ? void 0 : l.get) != null && u.toString().includes("[native code]"));
    }
  )), o = e in Td ? Td[e] : void 0, s = !!(o && o.every(
    // @ts-expect-error 2345
    (c) => {
      var l;
      return typeof r[c] == "function" && ((l = r[c]) == null ? void 0 : l.toString().includes("[native code]"));
    }
  ));
  if (i && s && !e0())
    return Qi[e] = t.prototype, t.prototype;
  try {
    const c = document.createElement("iframe");
    c.style.display = "none", document.body.appendChild(c);
    const l = c.contentWindow;
    if (!l) return t.prototype;
    const u = l[e].prototype;
    if (!u)
      return c.remove(), r;
    const a = navigator.userAgent;
    return a.includes("Safari") && !a.includes("Chrome") ? (c.classList.add("rr-block"), c.setAttribute("__rrwebUntaintedMutationObserver", ""), dh[e] = () => c.remove()) : c.remove(), Qi[e] = u;
  } catch {
    return r;
  }
}
const Ra = {};
function Rr(e, t, r) {
  var n;
  const i = `${e}.${String(r)}`;
  if (Ra[i])
    return Ra[i].call(
      t
    );
  const o = bl(e), s = (n = Object.getOwnPropertyDescriptor(
    o,
    r
  )) == null ? void 0 : n.get;
  return s ? (Ra[i] = s, s.call(t)) : t[r];
}
const Aa = {};
function ph(e, t, r) {
  const n = `${e}.${String(r)}`;
  if (Aa[n])
    return Aa[n].bind(
      t
    );
  const o = bl(e)[r];
  return typeof o != "function" ? t[r] : (Aa[n] = o, o.bind(t));
}
function t0(e) {
  return Rr("Node", e, "ownerDocument");
}
function r0(e) {
  return Rr("Node", e, "childNodes");
}
function n0(e) {
  return Rr("Node", e, "parentNode");
}
function i0(e) {
  return Rr("Node", e, "parentElement");
}
function o0(e) {
  return Rr("Node", e, "textContent");
}
function s0(e, t) {
  return ph("Node", e, "contains")(t);
}
function a0(e) {
  return ph("Node", e, "getRootNode")();
}
function l0(e) {
  return !e || !("host" in e) ? null : Rr("ShadowRoot", e, "host");
}
function c0(e) {
  return e.styleSheets;
}
function u0(e) {
  return !e || !("shadowRoot" in e) ? null : Rr("Element", e, "shadowRoot");
}
function d0(e, t) {
  return Rr("Element", e, "querySelector")(t);
}
function p0(e, t) {
  return Rr("Element", e, "querySelectorAll")(t);
}
function hh() {
  return [
    bl("MutationObserver").constructor,
    dh.MutationObserver ?? (() => {
    })
  ];
}
let bi = Date.now;
/* @__PURE__ */ /[1-9][0-9]{12}/.test(Date.now().toString()) || (bi = () => (/* @__PURE__ */ new Date()).getTime());
function vn(e, t, r) {
  try {
    if (!(t in e))
      return () => {
      };
    const n = e[t], i = r(n);
    return typeof i == "function" && (i.prototype = i.prototype || {}, Object.defineProperties(i, {
      __rrweb_original__: {
        enumerable: !1,
        value: n
      }
    })), e[t] = i, () => {
      e[t] = n;
    };
  } catch {
    return () => {
    };
  }
}
const xe = {
  ownerDocument: t0,
  childNodes: r0,
  parentNode: n0,
  parentElement: i0,
  textContent: o0,
  contains: s0,
  getRootNode: a0,
  host: l0,
  styleSheets: c0,
  shadowRoot: u0,
  querySelector: d0,
  querySelectorAll: p0,
  nowTimestamp: bi,
  mutationObserverCtor: hh,
  patch: vn
};
function Rt(e, t, r = document) {
  const n = { capture: !0, passive: !0 };
  return r.addEventListener(e, t, n), () => r.removeEventListener(e, t, n);
}
const Nn = `Please stop import mirror directly. Instead of that,\r
now you can use replayer.getMirror() to access the mirror instance of a replayer,\r
or you can use record.mirror to access the mirror instance during recording.`;
let Ld = {
  map: {},
  getId() {
    return console.error(Nn), -1;
  },
  getNode() {
    return console.error(Nn), null;
  },
  removeNodeFromMap() {
    console.error(Nn);
  },
  has() {
    return console.error(Nn), !1;
  },
  reset() {
    console.error(Nn);
  }
};
typeof window < "u" && window.Proxy && window.Reflect && (Ld = new Proxy(Ld, {
  get(e, t, r) {
    return t === "map" && console.error(Nn), Reflect.get(e, t, r);
  }
}));
function ki(e, t, r = {}) {
  let n = null, i = 0;
  return function(...o) {
    const s = Date.now();
    !i && r.leading === !1 && (i = s);
    const c = t - (s - i), l = this;
    c <= 0 || c > t ? (n && (clearTimeout(n), n = null), i = s, e.apply(l, o)) : !n && r.trailing !== !1 && (n = setTimeout(() => {
      i = r.leading === !1 ? 0 : Date.now(), n = null, e.apply(l, o);
    }, c));
  };
}
function zo(e, t, r, n, i = window) {
  const o = i.Object.getOwnPropertyDescriptor(e, t);
  return i.Object.defineProperty(
    e,
    t,
    n ? r : {
      set(s) {
        setTimeout(() => {
          r.set.call(this, s);
        }, 0), o && o.set && o.set.call(this, s);
      }
    }
  ), () => zo(e, t, o || {}, !0);
}
function fh(e) {
  var t, r, n, i;
  const o = e.document;
  return {
    left: o.scrollingElement ? o.scrollingElement.scrollLeft : e.pageXOffset !== void 0 ? e.pageXOffset : o.documentElement.scrollLeft || (o == null ? void 0 : o.body) && ((t = xe.parentElement(o.body)) == null ? void 0 : t.scrollLeft) || ((r = o == null ? void 0 : o.body) == null ? void 0 : r.scrollLeft) || 0,
    top: o.scrollingElement ? o.scrollingElement.scrollTop : e.pageYOffset !== void 0 ? e.pageYOffset : (o == null ? void 0 : o.documentElement.scrollTop) || (o == null ? void 0 : o.body) && ((n = xe.parentElement(o.body)) == null ? void 0 : n.scrollTop) || ((i = o == null ? void 0 : o.body) == null ? void 0 : i.scrollTop) || 0
  };
}
function mh() {
  return window.innerHeight || document.documentElement && document.documentElement.clientHeight || document.body && document.body.clientHeight;
}
function gh() {
  return window.innerWidth || document.documentElement && document.documentElement.clientWidth || document.body && document.body.clientWidth;
}
function yh(e) {
  return e ? e.nodeType === e.ELEMENT_NODE ? e : xe.parentElement(e) : null;
}
function At(e, t, r, n) {
  if (!e)
    return !1;
  const i = yh(e);
  if (!i)
    return !1;
  try {
    if (typeof t == "string") {
      if (i.classList.contains(t) || n && i.closest("." + t) !== null) return !0;
    } else if (bo(i, t, n)) return !0;
  } catch {
  }
  return !!(r && (i.matches(r) || n && i.closest(r) !== null));
}
function h0(e, t) {
  return t.getId(e) !== -1;
}
function Ta(e, t, r) {
  return e.tagName === "TITLE" && r.headTitleMutations ? !0 : t.getId(e) === yi;
}
function bh(e, t) {
  if (di(e))
    return !1;
  const r = t.getId(e);
  if (!t.has(r))
    return !0;
  const n = xe.parentNode(e);
  return n && n.nodeType === e.DOCUMENT_NODE ? !1 : n ? bh(n, t) : !0;
}
function Wa(e) {
  return !!e.changedTouches;
}
function f0(e = window) {
  "NodeList" in e && !e.NodeList.prototype.forEach && (e.NodeList.prototype.forEach = Array.prototype.forEach), "DOMTokenList" in e && !e.DOMTokenList.prototype.forEach && (e.DOMTokenList.prototype.forEach = Array.prototype.forEach);
}
function kh(e, t) {
  return !!(e.nodeName === "IFRAME" && t.getMeta(e));
}
function vh(e, t) {
  return !!(e.nodeName === "LINK" && e.nodeType === e.ELEMENT_NODE && e.getAttribute && e.getAttribute("rel") === "stylesheet" && t.getMeta(e));
}
function Ha(e) {
  return e ? e instanceof yl && "shadowRoot" in e ? !!e.shadowRoot : !!xe.shadowRoot(e) : !1;
}
class m0 {
  constructor() {
    Z(this, "id", 1), Z(this, "styleIDMap", /* @__PURE__ */ new WeakMap()), Z(this, "idStyleMap", /* @__PURE__ */ new Map());
  }
  getId(t) {
    return this.styleIDMap.get(t) ?? -1;
  }
  has(t) {
    return this.styleIDMap.has(t);
  }
  /**
   * @returns If the stylesheet is in the mirror, returns the id of the stylesheet. If not, return the new assigned id.
   */
  add(t, r) {
    if (this.has(t)) return this.getId(t);
    let n;
    return r === void 0 ? n = this.id++ : n = r, this.styleIDMap.set(t, n), this.idStyleMap.set(n, t), n;
  }
  getStyle(t) {
    return this.idStyleMap.get(t) || null;
  }
  reset() {
    this.styleIDMap = /* @__PURE__ */ new WeakMap(), this.idStyleMap = /* @__PURE__ */ new Map(), this.id = 1;
  }
  generateId() {
    return this.id++;
  }
}
function wh(e) {
  var t;
  let r = null;
  return "getRootNode" in e && ((t = xe.getRootNode(e)) == null ? void 0 : t.nodeType) === Node.DOCUMENT_FRAGMENT_NODE && xe.host(xe.getRootNode(e)) && (r = xe.host(xe.getRootNode(e))), r;
}
function g0(e) {
  let t = e, r;
  for (; r = wh(t); )
    t = r;
  return t;
}
function y0(e) {
  const t = xe.ownerDocument(e);
  if (!t) return !1;
  const r = g0(e);
  return xe.contains(t, r);
}
function xh(e) {
  const t = xe.ownerDocument(e);
  return t ? xe.contains(t, e) || y0(e) : !1;
}
var Ie = /* @__PURE__ */ ((e) => (e[e.DomContentLoaded = 0] = "DomContentLoaded", e[e.Load = 1] = "Load", e[e.FullSnapshot = 2] = "FullSnapshot", e[e.IncrementalSnapshot = 3] = "IncrementalSnapshot", e[e.Meta = 4] = "Meta", e[e.Custom = 5] = "Custom", e[e.Plugin = 6] = "Plugin", e[e.Asset = 7] = "Asset", e))(Ie || {}), Re = /* @__PURE__ */ ((e) => (e[e.Mutation = 0] = "Mutation", e[e.MouseMove = 1] = "MouseMove", e[e.MouseInteraction = 2] = "MouseInteraction", e[e.Scroll = 3] = "Scroll", e[e.ViewportResize = 4] = "ViewportResize", e[e.Input = 5] = "Input", e[e.TouchMove = 6] = "TouchMove", e[e.MediaInteraction = 7] = "MediaInteraction", e[e.StyleSheetRule = 8] = "StyleSheetRule", e[e.CanvasMutation = 9] = "CanvasMutation", e[e.Font = 10] = "Font", e[e.Log = 11] = "Log", e[e.Drag = 12] = "Drag", e[e.StyleDeclaration = 13] = "StyleDeclaration", e[e.Selection = 14] = "Selection", e[e.AdoptedStyleSheet = 15] = "AdoptedStyleSheet", e[e.CustomElement = 16] = "CustomElement", e))(Re || {}), $t = /* @__PURE__ */ ((e) => (e[e.MouseUp = 0] = "MouseUp", e[e.MouseDown = 1] = "MouseDown", e[e.Click = 2] = "Click", e[e.ContextMenu = 3] = "ContextMenu", e[e.DblClick = 4] = "DblClick", e[e.Focus = 5] = "Focus", e[e.Blur = 6] = "Blur", e[e.TouchStart = 7] = "TouchStart", e[e.TouchMove_Departed = 8] = "TouchMove_Departed", e[e.TouchEnd = 9] = "TouchEnd", e[e.TouchCancel = 10] = "TouchCancel", e))($t || {}), Sr = /* @__PURE__ */ ((e) => (e[e.Mouse = 0] = "Mouse", e[e.Pen = 1] = "Pen", e[e.Touch = 2] = "Touch", e))(Sr || {}), Kn = /* @__PURE__ */ ((e) => (e[e["2D"] = 0] = "2D", e[e.WebGL = 1] = "WebGL", e[e.WebGL2 = 2] = "WebGL2", e))(Kn || {}), Pn = /* @__PURE__ */ ((e) => (e[e.Play = 0] = "Play", e[e.Pause = 1] = "Pause", e[e.Seeked = 2] = "Seeked", e[e.VolumeChange = 3] = "VolumeChange", e[e.RateChange = 4] = "RateChange", e))(Pn || {}), Sh = /* @__PURE__ */ ((e) => (e[e.Document = 0] = "Document", e[e.DocumentType = 1] = "DocumentType", e[e.Element = 2] = "Element", e[e.Text = 3] = "Text", e[e.CDATA = 4] = "CDATA", e[e.Comment = 5] = "Comment", e))(Sh || {});
function _d(e) {
  return "__ln" in e;
}
class b0 {
  constructor() {
    Z(this, "length", 0), Z(this, "head", null), Z(this, "tail", null);
  }
  get(t) {
    if (t >= this.length)
      throw new Error("Position outside of list range");
    let r = this.head;
    for (let n = 0; n < t; n++)
      r = (r == null ? void 0 : r.next) || null;
    return r;
  }
  addNode(t) {
    const r = {
      value: t,
      previous: null,
      next: null
    };
    if (t.__ln = r, t.previousSibling && _d(t.previousSibling)) {
      const n = t.previousSibling.__ln.next;
      r.next = n, r.previous = t.previousSibling.__ln, t.previousSibling.__ln.next = r, n && (n.previous = r);
    } else if (t.nextSibling && _d(t.nextSibling) && t.nextSibling.__ln.previous) {
      const n = t.nextSibling.__ln.previous;
      r.previous = n, r.next = t.nextSibling.__ln, t.nextSibling.__ln.previous = r, n && (n.next = r);
    } else
      this.head && (this.head.previous = r), r.next = this.head, this.head = r;
    r.next === null && (this.tail = r), this.length++;
  }
  removeNode(t) {
    const r = t.__ln;
    this.head && (r.previous ? (r.previous.next = r.next, r.next ? r.next.previous = r.previous : this.tail = r.previous) : (this.head = r.next, this.head ? this.head.previous = null : this.tail = null), t.__ln && delete t.__ln, this.length--);
  }
}
const Id = (e, t) => `${e}@${t}`;
class k0 {
  constructor() {
    Z(this, "frozen", !1), Z(this, "locked", !1), Z(this, "texts", []), Z(this, "attributes", []), Z(this, "attributeMap", /* @__PURE__ */ new WeakMap()), Z(this, "removes", []), Z(this, "mapRemoves", []), Z(this, "movedMap", {}), Z(this, "addedSet", /* @__PURE__ */ new Set()), Z(this, "movedSet", /* @__PURE__ */ new Set()), Z(this, "droppedSet", /* @__PURE__ */ new Set()), Z(this, "removesSubTreeCache", /* @__PURE__ */ new Set()), Z(this, "mutationCb"), Z(this, "blockClass"), Z(this, "blockSelector"), Z(this, "maskTextClass"), Z(this, "maskTextSelector"), Z(this, "inlineStylesheet"), Z(this, "maskInputOptions"), Z(this, "maskTextFn"), Z(this, "maskInputFn"), Z(this, "keepIframeSrcFn"), Z(this, "recordCanvas"), Z(this, "inlineImages"), Z(this, "slimDOMOptions"), Z(this, "dataURLOptions"), Z(this, "doc"), Z(this, "mirror"), Z(this, "iframeManager"), Z(this, "stylesheetManager"), Z(this, "shadowDomManager"), Z(this, "canvasManager"), Z(this, "processedNodeManager"), Z(this, "unattachedDoc"), Z(this, "processMutations", (t) => {
      t.forEach(this.processMutation), this.emit();
    }), Z(this, "emit", () => {
      if (this.frozen || this.locked)
        return;
      const t = [], r = /* @__PURE__ */ new Set(), n = new b0(), i = (l) => {
        let u = l, a = yi;
        for (; a === yi; )
          u = u && u.nextSibling, a = u && this.mirror.getId(u);
        return a;
      }, o = (l) => {
        const u = xe.parentNode(l);
        if (!u || !xh(l))
          return;
        let a = !1;
        if (l.nodeType === Node.TEXT_NODE) {
          const g = u.tagName;
          if (g === "TEXTAREA")
            return;
          g === "STYLE" && this.addedSet.has(u) && (a = !0);
        }
        const h = di(u) ? this.mirror.getId(wh(l)) : this.mirror.getId(u), d = i(l);
        if (h === -1 || d === -1)
          return n.addNode(l);
        const p = zn(l, {
          doc: this.doc,
          mirror: this.mirror,
          blockClass: this.blockClass,
          blockSelector: this.blockSelector,
          maskTextClass: this.maskTextClass,
          maskTextSelector: this.maskTextSelector,
          skipChild: !0,
          newlyAddedElement: !0,
          inlineStylesheet: this.inlineStylesheet,
          maskInputOptions: this.maskInputOptions,
          maskTextFn: this.maskTextFn,
          maskInputFn: this.maskInputFn,
          slimDOMOptions: this.slimDOMOptions,
          dataURLOptions: this.dataURLOptions,
          recordCanvas: this.recordCanvas,
          inlineImages: this.inlineImages,
          onSerialize: (g) => {
            kh(g, this.mirror) && this.iframeManager.addIframe(g), vh(g, this.mirror) && this.stylesheetManager.trackLinkElement(
              g
            ), Ha(l) && this.shadowDomManager.addShadowRoot(xe.shadowRoot(l), this.doc);
          },
          onIframeLoad: (g, f) => {
            this.iframeManager.attachIframe(g, f), this.shadowDomManager.observeAttachShadow(g);
          },
          onStylesheetLoad: (g, f) => {
            this.stylesheetManager.attachLinkElement(g, f);
          },
          cssCaptured: a
        });
        p && (t.push({
          parentId: h,
          nextId: d,
          node: p
        }), r.add(p.id));
      };
      for (; this.mapRemoves.length; )
        this.mirror.removeNodeFromMap(this.mapRemoves.shift());
      for (const l of this.movedSet)
        Od(this.removesSubTreeCache, l, this.mirror) && !this.movedSet.has(xe.parentNode(l)) || o(l);
      for (const l of this.addedSet)
        !Nd(this.droppedSet, l) && !Od(this.removesSubTreeCache, l, this.mirror) || Nd(this.movedSet, l) ? o(l) : this.droppedSet.add(l);
      let s = null;
      for (; n.length; ) {
        let l = null;
        if (s) {
          const u = this.mirror.getId(xe.parentNode(s.value)), a = i(s.value);
          u !== -1 && a !== -1 && (l = s);
        }
        if (!l) {
          let u = n.tail;
          for (; u; ) {
            const a = u;
            if (u = u.previous, a) {
              const h = this.mirror.getId(xe.parentNode(a.value));
              if (i(a.value) === -1) continue;
              if (h !== -1) {
                l = a;
                break;
              } else {
                const p = a.value, g = xe.parentNode(p);
                if (g && g.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
                  const f = xe.host(g);
                  if (this.mirror.getId(f) !== -1) {
                    l = a;
                    break;
                  }
                }
              }
            }
          }
        }
        if (!l) {
          for (; n.head; )
            n.removeNode(n.head.value);
          break;
        }
        s = l.previous, n.removeNode(l.value), o(l.value);
      }
      const c = {
        texts: this.texts.map((l) => {
          const u = l.node, a = xe.parentNode(u);
          return a && a.tagName === "TEXTAREA" && this.genTextAreaValueMutation(a), {
            id: this.mirror.getId(u),
            value: l.value
          };
        }).filter((l) => !r.has(l.id)).filter((l) => this.mirror.has(l.id)),
        attributes: this.attributes.map((l) => {
          const { attributes: u } = l;
          if (typeof u.style == "string") {
            const a = JSON.stringify(l.styleDiff), h = JSON.stringify(l._unchangedStyles);
            a.length < u.style.length && (a + h).split("var(").length === u.style.split("var(").length && (u.style = l.styleDiff);
          }
          return {
            id: this.mirror.getId(l.node),
            attributes: u
          };
        }).filter((l) => !r.has(l.id)).filter((l) => this.mirror.has(l.id)),
        removes: this.removes,
        adds: t
      };
      !c.texts.length && !c.attributes.length && !c.removes.length && !c.adds.length || (this.texts = [], this.attributes = [], this.attributeMap = /* @__PURE__ */ new WeakMap(), this.removes = [], this.addedSet = /* @__PURE__ */ new Set(), this.movedSet = /* @__PURE__ */ new Set(), this.droppedSet = /* @__PURE__ */ new Set(), this.removesSubTreeCache = /* @__PURE__ */ new Set(), this.movedMap = {}, this.mutationCb(c));
    }), Z(this, "genTextAreaValueMutation", (t) => {
      let r = this.attributeMap.get(t);
      r || (r = {
        node: t,
        attributes: {},
        styleDiff: {},
        _unchangedStyles: {}
      }, this.attributes.push(r), this.attributeMap.set(t, r));
      const n = Array.from(
        xe.childNodes(t),
        (i) => xe.textContent(i) || ""
      ).join("");
      r.attributes.value = mo({
        element: t,
        maskInputOptions: this.maskInputOptions,
        tagName: t.tagName,
        type: go(t),
        value: n,
        maskInputFn: this.maskInputFn
      });
    }), Z(this, "processMutation", (t) => {
      if (!Ta(t.target, this.mirror, this.slimDOMOptions))
        switch (t.type) {
          case "characterData": {
            const r = xe.textContent(t.target);
            !At(t.target, this.blockClass, this.blockSelector, !1) && r !== t.oldValue && this.texts.push({
              value: Xp(
                t.target,
                this.maskTextClass,
                this.maskTextSelector,
                !0
                // checkAncestors
              ) && r ? this.maskTextFn ? this.maskTextFn(r, yh(t.target)) : r.replace(/[\S]/g, "*") : r,
              node: t.target
            });
            break;
          }
          case "attributes": {
            const r = t.target;
            let n = t.attributeName, i = t.target.getAttribute(n);
            if (n === "value") {
              const s = go(r);
              i = mo({
                element: r,
                maskInputOptions: this.maskInputOptions,
                tagName: r.tagName,
                type: s,
                value: i,
                maskInputFn: this.maskInputFn
              });
            }
            if (At(t.target, this.blockClass, this.blockSelector, !1) || i === t.oldValue)
              return;
            let o = this.attributeMap.get(t.target);
            if (r.tagName === "IFRAME" && n === "src" && !this.keepIframeSrcFn(i))
              if (!r.contentDocument)
                n = "rr_src";
              else
                return;
            if (o || (o = {
              node: t.target,
              attributes: {},
              styleDiff: {},
              _unchangedStyles: {}
            }, this.attributes.push(o), this.attributeMap.set(t.target, o)), n === "type" && r.tagName === "INPUT" && (t.oldValue || "").toLowerCase() === "password" && r.setAttribute("data-rr-is-password", "true"), !Kp(r.tagName, n))
              if (o.attributes[n] = Vp(
                this.doc,
                gn(r.tagName),
                gn(n),
                i
              ), n === "style") {
                if (!this.unattachedDoc)
                  try {
                    this.unattachedDoc = document.implementation.createHTMLDocument();
                  } catch {
                    this.unattachedDoc = this.doc;
                  }
                const s = this.unattachedDoc.createElement("span");
                t.oldValue && s.setAttribute("style", t.oldValue);
                for (const c of Array.from(r.style)) {
                  const l = r.style.getPropertyValue(c), u = r.style.getPropertyPriority(c);
                  l !== s.style.getPropertyValue(c) || u !== s.style.getPropertyPriority(c) ? u === "" ? o.styleDiff[c] = l : o.styleDiff[c] = [l, u] : o._unchangedStyles[c] = [l, u];
                }
                for (const c of Array.from(s.style))
                  r.style.getPropertyValue(c) === "" && (o.styleDiff[c] = !1);
              } else n === "open" && r.tagName === "DIALOG" && (r.matches("dialog:modal") ? o.attributes.rr_open_mode = "modal" : o.attributes.rr_open_mode = "non-modal");
            break;
          }
          case "childList": {
            if (At(t.target, this.blockClass, this.blockSelector, !0))
              return;
            if (t.target.tagName === "TEXTAREA") {
              this.genTextAreaValueMutation(t.target);
              return;
            }
            t.addedNodes.forEach((r) => this.genAdds(r, t.target)), t.removedNodes.forEach((r) => {
              const n = this.mirror.getId(r), i = di(t.target) ? this.mirror.getId(xe.host(t.target)) : this.mirror.getId(t.target);
              At(t.target, this.blockClass, this.blockSelector, !1) || Ta(r, this.mirror, this.slimDOMOptions) || !h0(r, this.mirror) || (this.addedSet.has(r) ? (ja(this.addedSet, r), this.droppedSet.add(r)) : this.addedSet.has(t.target) && n === -1 || bh(t.target, this.mirror) || (this.movedSet.has(r) && this.movedMap[Id(n, i)] ? ja(this.movedSet, r) : (this.removes.push({
                parentId: i,
                id: n,
                isShadow: di(t.target) && pi(t.target) ? !0 : void 0
              }), v0(r, this.removesSubTreeCache))), this.mapRemoves.push(r));
            });
            break;
          }
        }
    }), Z(this, "genAdds", (t, r) => {
      if (!this.processedNodeManager.inOtherBuffer(t, this) && !(this.addedSet.has(t) || this.movedSet.has(t))) {
        if (this.mirror.hasNode(t)) {
          if (Ta(t, this.mirror, this.slimDOMOptions))
            return;
          this.movedSet.add(t);
          let n = null;
          r && this.mirror.hasNode(r) && (n = this.mirror.getId(r)), n && n !== -1 && (this.movedMap[Id(this.mirror.getId(t), n)] = !0);
        } else
          this.addedSet.add(t), this.droppedSet.delete(t);
        At(t, this.blockClass, this.blockSelector, !1) || (xe.childNodes(t).forEach((n) => this.genAdds(n)), Ha(t) && xe.childNodes(xe.shadowRoot(t)).forEach((n) => {
          this.processedNodeManager.add(n, this), this.genAdds(n, t);
        }));
      }
    });
  }
  init(t) {
    [
      "mutationCb",
      "blockClass",
      "blockSelector",
      "maskTextClass",
      "maskTextSelector",
      "inlineStylesheet",
      "maskInputOptions",
      "maskTextFn",
      "maskInputFn",
      "keepIframeSrcFn",
      "recordCanvas",
      "inlineImages",
      "slimDOMOptions",
      "dataURLOptions",
      "doc",
      "mirror",
      "iframeManager",
      "stylesheetManager",
      "shadowDomManager",
      "canvasManager",
      "processedNodeManager"
    ].forEach((r) => {
      this[r] = t[r];
    });
  }
  freeze() {
    this.frozen = !0, this.canvasManager.freeze();
  }
  unfreeze() {
    this.frozen = !1, this.canvasManager.unfreeze(), this.emit();
  }
  isFrozen() {
    return this.frozen;
  }
  lock() {
    this.locked = !0, this.canvasManager.lock();
  }
  unlock() {
    this.locked = !1, this.canvasManager.unlock(), this.emit();
  }
  reset() {
    this.shadowDomManager.reset(), this.canvasManager.reset();
  }
}
function ja(e, t) {
  e.delete(t), xe.childNodes(t).forEach((r) => ja(e, r));
}
function v0(e, t) {
  const r = [e];
  for (; r.length; ) {
    const n = r.pop();
    t.has(n) || (t.add(n), xe.childNodes(n).forEach((i) => r.push(i)));
  }
}
function Od(e, t, r) {
  return e.size === 0 ? !1 : w0(e, t);
}
function w0(e, t, r) {
  const n = xe.parentNode(t);
  return n ? e.has(n) : !1;
}
function Nd(e, t) {
  return e.size === 0 ? !1 : Eh(e, t);
}
function Eh(e, t) {
  const r = xe.parentNode(t);
  return r ? e.has(r) ? !0 : Eh(e, r) : !1;
}
let hi;
function x0(e) {
  hi = e;
}
function S0() {
  hi = void 0;
}
const Te = (e) => hi ? (...r) => {
  try {
    return e(...r);
  } catch (n) {
    if (hi && hi(n) === !0)
      return;
    throw n;
  }
} : e, pn = [];
function Si(e) {
  try {
    if ("composedPath" in e) {
      const t = e.composedPath();
      if (t.length)
        return t[0];
    } else if ("path" in e && e.path.length)
      return e.path[0];
  } catch {
  }
  return e && e.target;
}
function Ch(e, t) {
  const r = new k0();
  pn.push(r), r.init(e);
  const [n, i] = hh(), o = new n(
    Te(r.processMutations.bind(r))
  );
  return o.observe(t, {
    attributes: !0,
    attributeOldValue: !0,
    characterData: !0,
    characterDataOldValue: !0,
    childList: !0,
    subtree: !0
  }), [o, i];
}
function E0({
  mousemoveCb: e,
  sampling: t,
  doc: r,
  mirror: n
}) {
  if (t.mousemove === !1)
    return () => {
    };
  const i = typeof t.mousemove == "number" ? t.mousemove : 50, o = typeof t.mousemoveCallback == "number" ? t.mousemoveCallback : 500;
  let s = [], c;
  const l = ki(
    Te(
      (h) => {
        const d = Date.now() - c;
        e(
          s.map((p) => (p.timeOffset -= d, p)),
          h
        ), s = [], c = null;
      }
    ),
    o
  ), u = Te(
    ki(
      Te((h) => {
        const d = Si(h), { clientX: p, clientY: g } = Wa(h) ? h.changedTouches[0] : h;
        c || (c = bi()), s.push({
          x: p,
          y: g,
          id: n.getId(d),
          timeOffset: bi() - c
        }), l(
          typeof DragEvent < "u" && h instanceof DragEvent ? Re.Drag : h instanceof MouseEvent ? Re.MouseMove : Re.TouchMove
        );
      }),
      i,
      {
        trailing: !1
      }
    )
  ), a = [
    Rt("mousemove", u, r),
    Rt("touchmove", u, r),
    Rt("drag", u, r)
  ];
  return Te(() => {
    a.forEach((h) => h());
  });
}
function C0({
  mouseInteractionCb: e,
  doc: t,
  mirror: r,
  blockClass: n,
  blockSelector: i,
  sampling: o
}) {
  if (o.mouseInteraction === !1)
    return () => {
    };
  const s = o.mouseInteraction === !0 || o.mouseInteraction === void 0 ? {} : o.mouseInteraction, c = [];
  let l = null;
  const u = (a) => (h) => {
    const d = Si(h);
    if (At(d, n, i, !0))
      return;
    let p = null, g = a;
    if ("pointerType" in h) {
      switch (h.pointerType) {
        case "mouse":
          p = Sr.Mouse;
          break;
        case "touch":
          p = Sr.Touch;
          break;
        case "pen":
          p = Sr.Pen;
          break;
      }
      p === Sr.Touch ? $t[a] === $t.MouseDown ? g = "TouchStart" : $t[a] === $t.MouseUp && (g = "TouchEnd") : Sr.Pen;
    } else Wa(h) && (p = Sr.Touch);
    p !== null ? (l = p, (g.startsWith("Touch") && p === Sr.Touch || g.startsWith("Mouse") && p === Sr.Mouse) && (p = null)) : $t[a] === $t.Click && (p = l, l = null);
    const f = Wa(h) ? h.changedTouches[0] : h;
    if (!f)
      return;
    const y = r.getId(d), { clientX: C, clientY: w } = f;
    Te(e)({
      type: $t[g],
      id: y,
      x: C,
      y: w,
      ...p !== null && { pointerType: p }
    });
  };
  return Object.keys($t).filter(
    (a) => Number.isNaN(Number(a)) && !a.endsWith("_Departed") && s[a] !== !1
  ).forEach((a) => {
    let h = gn(a);
    const d = u(a);
    if (window.PointerEvent)
      switch ($t[a]) {
        case $t.MouseDown:
        case $t.MouseUp:
          h = h.replace(
            "mouse",
            "pointer"
          );
          break;
        case $t.TouchStart:
        case $t.TouchEnd:
          return;
      }
    c.push(Rt(h, d, t));
  }), Te(() => {
    c.forEach((a) => a());
  });
}
function Mh({
  scrollCb: e,
  doc: t,
  mirror: r,
  blockClass: n,
  blockSelector: i,
  sampling: o
}) {
  const s = Te(
    ki(
      Te((c) => {
        const l = Si(c);
        if (!l || At(l, n, i, !0))
          return;
        const u = r.getId(l);
        if (l === t && t.defaultView) {
          const a = fh(t.defaultView);
          e({
            id: u,
            x: a.left,
            y: a.top
          });
        } else
          e({
            id: u,
            x: l.scrollLeft,
            y: l.scrollTop
          });
      }),
      o.scroll || 100
    )
  );
  return Rt("scroll", s, t);
}
function M0({ viewportResizeCb: e }, { win: t }) {
  let r = -1, n = -1;
  const i = Te(
    ki(
      Te(() => {
        const o = mh(), s = gh();
        (r !== o || n !== s) && (e({
          width: Number(s),
          height: Number(o)
        }), r = o, n = s);
      }),
      200
    )
  );
  return Rt("resize", i, t);
}
const R0 = ["INPUT", "TEXTAREA", "SELECT"], Pd = /* @__PURE__ */ new WeakMap();
function A0({
  inputCb: e,
  doc: t,
  mirror: r,
  blockClass: n,
  blockSelector: i,
  ignoreClass: o,
  ignoreSelector: s,
  maskInputOptions: c,
  maskInputFn: l,
  sampling: u,
  userTriggeredOnInput: a
}) {
  function h(w) {
    let v = Si(w);
    const T = w.isTrusted, S = v && v.tagName;
    if (v && S === "OPTION" && (v = xe.parentElement(v)), !v || !S || R0.indexOf(S) < 0 || At(v, n, i, !0) || v.classList.contains(o) || s && v.matches(s))
      return;
    let E = v.value, A = !1;
    const O = go(v) || "";
    O === "radio" || O === "checkbox" ? A = v.checked : (c[S.toLowerCase()] || c[O]) && (E = mo({
      element: v,
      maskInputOptions: c,
      tagName: S,
      type: O,
      value: E,
      maskInputFn: l
    })), d(
      v,
      a ? { text: E, isChecked: A, userTriggered: T } : { text: E, isChecked: A }
    );
    const D = v.name;
    O === "radio" && D && A && t.querySelectorAll(`input[type="radio"][name="${D}"]`).forEach(($) => {
      if ($ !== v) {
        const re = $.value;
        d(
          $,
          a ? { text: re, isChecked: !A, userTriggered: !1 } : { text: re, isChecked: !A }
        );
      }
    });
  }
  function d(w, v) {
    const T = Pd.get(w);
    if (!T || T.text !== v.text || T.isChecked !== v.isChecked) {
      Pd.set(w, v);
      const S = r.getId(w);
      Te(e)({
        ...v,
        id: S
      });
    }
  }
  const g = (u.input === "last" ? ["change"] : ["input", "change"]).map(
    (w) => Rt(w, Te(h), t)
  ), f = t.defaultView;
  if (!f)
    return () => {
      g.forEach((w) => w());
    };
  const y = f.Object.getOwnPropertyDescriptor(
    f.HTMLInputElement.prototype,
    "value"
  ), C = [
    [f.HTMLInputElement.prototype, "value"],
    [f.HTMLInputElement.prototype, "checked"],
    [f.HTMLSelectElement.prototype, "value"],
    [f.HTMLTextAreaElement.prototype, "value"],
    // Some UI library use selectedIndex to set select value
    [f.HTMLSelectElement.prototype, "selectedIndex"],
    [f.HTMLOptionElement.prototype, "selected"]
  ];
  return y && y.set && g.push(
    ...C.map(
      (w) => zo(
        w[0],
        w[1],
        {
          set() {
            Te(h)({
              target: this,
              isTrusted: !1
              // userTriggered to false as this could well be programmatic
            });
          }
        },
        !1,
        f
      )
    )
  ), Te(() => {
    g.forEach((w) => w());
  });
}
function ko(e) {
  const t = [];
  function r(n, i) {
    if (eo("CSSGroupingRule") && n.parentRule instanceof CSSGroupingRule || eo("CSSMediaRule") && n.parentRule instanceof CSSMediaRule || eo("CSSSupportsRule") && n.parentRule instanceof CSSSupportsRule || eo("CSSConditionRule") && n.parentRule instanceof CSSConditionRule) {
      const s = Array.from(
        n.parentRule.cssRules
      ).indexOf(n);
      return i.unshift(s), r(n.parentRule, i);
    } else if (n.parentStyleSheet) {
      const s = Array.from(n.parentStyleSheet.cssRules).indexOf(n);
      i.unshift(s);
    }
    return i;
  }
  return r(e, t);
}
function Fr(e, t, r) {
  let n, i;
  return e ? (e.ownerNode ? n = t.getId(e.ownerNode) : i = r.getId(e), {
    styleId: i,
    id: n
  }) : {};
}
function T0({ styleSheetRuleCb: e, mirror: t, stylesheetManager: r }, { win: n }) {
  if (!n.CSSStyleSheet || !n.CSSStyleSheet.prototype)
    return () => {
    };
  const i = n.CSSStyleSheet.prototype.insertRule;
  n.CSSStyleSheet.prototype.insertRule = new Proxy(i, {
    apply: Te(
      (a, h, d) => {
        const [p, g] = d, { id: f, styleId: y } = Fr(
          h,
          t,
          r.styleMirror
        );
        return (f && f !== -1 || y && y !== -1) && e({
          id: f,
          styleId: y,
          adds: [{ rule: p, index: g }]
        }), a.apply(h, d);
      }
    )
  }), n.CSSStyleSheet.prototype.addRule = function(a, h, d = this.cssRules.length) {
    const p = `${a} { ${h} }`;
    return n.CSSStyleSheet.prototype.insertRule.apply(this, [p, d]);
  };
  const o = n.CSSStyleSheet.prototype.deleteRule;
  n.CSSStyleSheet.prototype.deleteRule = new Proxy(o, {
    apply: Te(
      (a, h, d) => {
        const [p] = d, { id: g, styleId: f } = Fr(
          h,
          t,
          r.styleMirror
        );
        return (g && g !== -1 || f && f !== -1) && e({
          id: g,
          styleId: f,
          removes: [{ index: p }]
        }), a.apply(h, d);
      }
    )
  }), n.CSSStyleSheet.prototype.removeRule = function(a) {
    return n.CSSStyleSheet.prototype.deleteRule.apply(this, [a]);
  };
  let s;
  n.CSSStyleSheet.prototype.replace && (s = n.CSSStyleSheet.prototype.replace, n.CSSStyleSheet.prototype.replace = new Proxy(s, {
    apply: Te(
      (a, h, d) => {
        const [p] = d, { id: g, styleId: f } = Fr(
          h,
          t,
          r.styleMirror
        );
        return (g && g !== -1 || f && f !== -1) && e({
          id: g,
          styleId: f,
          replace: p
        }), a.apply(h, d);
      }
    )
  }));
  let c;
  n.CSSStyleSheet.prototype.replaceSync && (c = n.CSSStyleSheet.prototype.replaceSync, n.CSSStyleSheet.prototype.replaceSync = new Proxy(c, {
    apply: Te(
      (a, h, d) => {
        const [p] = d, { id: g, styleId: f } = Fr(
          h,
          t,
          r.styleMirror
        );
        return (g && g !== -1 || f && f !== -1) && e({
          id: g,
          styleId: f,
          replaceSync: p
        }), a.apply(h, d);
      }
    )
  }));
  const l = {};
  to("CSSGroupingRule") ? l.CSSGroupingRule = n.CSSGroupingRule : (to("CSSMediaRule") && (l.CSSMediaRule = n.CSSMediaRule), to("CSSConditionRule") && (l.CSSConditionRule = n.CSSConditionRule), to("CSSSupportsRule") && (l.CSSSupportsRule = n.CSSSupportsRule));
  const u = {};
  return Object.entries(l).forEach(([a, h]) => {
    u[a] = {
      // eslint-disable-next-line @typescript-eslint/unbound-method
      insertRule: h.prototype.insertRule,
      // eslint-disable-next-line @typescript-eslint/unbound-method
      deleteRule: h.prototype.deleteRule
    }, h.prototype.insertRule = new Proxy(
      u[a].insertRule,
      {
        apply: Te(
          (d, p, g) => {
            const [f, y] = g, { id: C, styleId: w } = Fr(
              p.parentStyleSheet,
              t,
              r.styleMirror
            );
            return (C && C !== -1 || w && w !== -1) && e({
              id: C,
              styleId: w,
              adds: [
                {
                  rule: f,
                  index: [
                    ...ko(p),
                    y || 0
                    // defaults to 0
                  ]
                }
              ]
            }), d.apply(p, g);
          }
        )
      }
    ), h.prototype.deleteRule = new Proxy(
      u[a].deleteRule,
      {
        apply: Te(
          (d, p, g) => {
            const [f] = g, { id: y, styleId: C } = Fr(
              p.parentStyleSheet,
              t,
              r.styleMirror
            );
            return (y && y !== -1 || C && C !== -1) && e({
              id: y,
              styleId: C,
              removes: [
                { index: [...ko(p), f] }
              ]
            }), d.apply(p, g);
          }
        )
      }
    );
  }), Te(() => {
    n.CSSStyleSheet.prototype.insertRule = i, n.CSSStyleSheet.prototype.deleteRule = o, s && (n.CSSStyleSheet.prototype.replace = s), c && (n.CSSStyleSheet.prototype.replaceSync = c), Object.entries(l).forEach(([a, h]) => {
      h.prototype.insertRule = u[a].insertRule, h.prototype.deleteRule = u[a].deleteRule;
    });
  });
}
function Rh({
  mirror: e,
  stylesheetManager: t
}, r) {
  var n, i, o;
  let s = null;
  r.nodeName === "#document" ? s = e.getId(r) : s = e.getId(xe.host(r));
  const c = r.nodeName === "#document" ? (n = r.defaultView) == null ? void 0 : n.Document : (o = (i = r.ownerDocument) == null ? void 0 : i.defaultView) == null ? void 0 : o.ShadowRoot, l = c != null && c.prototype ? Object.getOwnPropertyDescriptor(
    c == null ? void 0 : c.prototype,
    "adoptedStyleSheets"
  ) : void 0;
  return s === null || s === -1 || !c || !l ? () => {
  } : (Object.defineProperty(r, "adoptedStyleSheets", {
    configurable: l.configurable,
    enumerable: l.enumerable,
    get() {
      var u;
      return (u = l.get) == null ? void 0 : u.call(this);
    },
    set(u) {
      var a;
      const h = (a = l.set) == null ? void 0 : a.call(this, u);
      if (s !== null && s !== -1)
        try {
          t.adoptStyleSheets(u, s);
        } catch {
        }
      return h;
    }
  }), Te(() => {
    Object.defineProperty(r, "adoptedStyleSheets", {
      configurable: l.configurable,
      enumerable: l.enumerable,
      // eslint-disable-next-line @typescript-eslint/unbound-method
      get: l.get,
      // eslint-disable-next-line @typescript-eslint/unbound-method
      set: l.set
    });
  }));
}
function L0({
  styleDeclarationCb: e,
  mirror: t,
  ignoreCSSAttributes: r,
  stylesheetManager: n
}, { win: i }) {
  const o = i.CSSStyleDeclaration.prototype.setProperty;
  i.CSSStyleDeclaration.prototype.setProperty = new Proxy(o, {
    apply: Te(
      (c, l, u) => {
        var a;
        const [h, d, p] = u;
        if (r.has(h))
          return o.apply(l, [h, d, p]);
        const { id: g, styleId: f } = Fr(
          (a = l.parentRule) == null ? void 0 : a.parentStyleSheet,
          t,
          n.styleMirror
        );
        return (g && g !== -1 || f && f !== -1) && e({
          id: g,
          styleId: f,
          set: {
            property: h,
            value: d,
            priority: p
          },
          // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          index: ko(l.parentRule)
        }), c.apply(l, u);
      }
    )
  });
  const s = i.CSSStyleDeclaration.prototype.removeProperty;
  return i.CSSStyleDeclaration.prototype.removeProperty = new Proxy(s, {
    apply: Te(
      (c, l, u) => {
        var a;
        const [h] = u;
        if (r.has(h))
          return s.apply(l, [h]);
        const { id: d, styleId: p } = Fr(
          (a = l.parentRule) == null ? void 0 : a.parentStyleSheet,
          t,
          n.styleMirror
        );
        return (d && d !== -1 || p && p !== -1) && e({
          id: d,
          styleId: p,
          remove: {
            property: h
          },
          // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          index: ko(l.parentRule)
        }), c.apply(l, u);
      }
    )
  }), Te(() => {
    i.CSSStyleDeclaration.prototype.setProperty = o, i.CSSStyleDeclaration.prototype.removeProperty = s;
  });
}
function _0({
  mediaInteractionCb: e,
  blockClass: t,
  blockSelector: r,
  mirror: n,
  sampling: i,
  doc: o
}) {
  const s = Te(
    (l) => ki(
      Te((u) => {
        const a = Si(u);
        if (!a || At(a, t, r, !0))
          return;
        const { currentTime: h, volume: d, muted: p, playbackRate: g, loop: f } = a;
        e({
          type: l,
          id: n.getId(a),
          currentTime: h,
          volume: d,
          muted: p,
          playbackRate: g,
          loop: f
        });
      }),
      i.media || 500
    )
  ), c = [
    Rt("play", s(Pn.Play), o),
    Rt("pause", s(Pn.Pause), o),
    Rt("seeked", s(Pn.Seeked), o),
    Rt("volumechange", s(Pn.VolumeChange), o),
    Rt("ratechange", s(Pn.RateChange), o)
  ];
  return Te(() => {
    c.forEach((l) => l());
  });
}
function I0({ fontCb: e, doc: t }) {
  const r = t.defaultView;
  if (!r)
    return () => {
    };
  const n = [], i = /* @__PURE__ */ new WeakMap(), o = r.FontFace;
  r.FontFace = function(l, u, a) {
    const h = new o(l, u, a);
    return i.set(h, {
      family: l,
      buffer: typeof u != "string",
      descriptors: a,
      fontSource: typeof u == "string" ? u : JSON.stringify(Array.from(new Uint8Array(u)))
    }), h;
  };
  const s = vn(
    t.fonts,
    "add",
    function(c) {
      return function(l) {
        return setTimeout(
          Te(() => {
            const u = i.get(l);
            u && (e(u), i.delete(l));
          }),
          0
        ), c.apply(this, [l]);
      };
    }
  );
  return n.push(() => {
    r.FontFace = o;
  }), n.push(s), Te(() => {
    n.forEach((c) => c());
  });
}
function O0(e) {
  const { doc: t, mirror: r, blockClass: n, blockSelector: i, selectionCb: o } = e;
  let s = !0;
  const c = Te(() => {
    const l = t.getSelection();
    if (!l || s && (l != null && l.isCollapsed)) return;
    s = l.isCollapsed || !1;
    const u = [], a = l.rangeCount || 0;
    for (let h = 0; h < a; h++) {
      const d = l.getRangeAt(h), { startContainer: p, startOffset: g, endContainer: f, endOffset: y } = d;
      At(p, n, i, !0) || At(f, n, i, !0) || u.push({
        start: r.getId(p),
        startOffset: g,
        end: r.getId(f),
        endOffset: y
      });
    }
    o({ ranges: u });
  });
  return c(), Rt("selectionchange", c);
}
function N0({
  doc: e,
  customElementCb: t
}) {
  const r = e.defaultView;
  return !r || !r.customElements ? () => {
  } : vn(
    r.customElements,
    "define",
    function(i) {
      return function(o, s, c) {
        try {
          t({
            define: {
              name: o
            }
          });
        } catch {
          console.warn(`Custom element callback failed for ${o}`);
        }
        return i.apply(this, [o, s, c]);
      };
    }
  );
}
function P0(e, t) {
  const {
    mutationCb: r,
    mousemoveCb: n,
    mouseInteractionCb: i,
    scrollCb: o,
    viewportResizeCb: s,
    inputCb: c,
    mediaInteractionCb: l,
    styleSheetRuleCb: u,
    styleDeclarationCb: a,
    canvasMutationCb: h,
    fontCb: d,
    selectionCb: p,
    customElementCb: g
  } = e;
  e.mutationCb = (...f) => {
    t.mutation && t.mutation(...f), r(...f);
  }, e.mousemoveCb = (...f) => {
    t.mousemove && t.mousemove(...f), n(...f);
  }, e.mouseInteractionCb = (...f) => {
    t.mouseInteraction && t.mouseInteraction(...f), i(...f);
  }, e.scrollCb = (...f) => {
    t.scroll && t.scroll(...f), o(...f);
  }, e.viewportResizeCb = (...f) => {
    t.viewportResize && t.viewportResize(...f), s(...f);
  }, e.inputCb = (...f) => {
    t.input && t.input(...f), c(...f);
  }, e.mediaInteractionCb = (...f) => {
    t.mediaInteaction && t.mediaInteaction(...f), l(...f);
  }, e.styleSheetRuleCb = (...f) => {
    t.styleSheetRule && t.styleSheetRule(...f), u(...f);
  }, e.styleDeclarationCb = (...f) => {
    t.styleDeclaration && t.styleDeclaration(...f), a(...f);
  }, e.canvasMutationCb = (...f) => {
    t.canvasMutation && t.canvasMutation(...f), h(...f);
  }, e.fontCb = (...f) => {
    t.font && t.font(...f), d(...f);
  }, e.selectionCb = (...f) => {
    t.selection && t.selection(...f), p(...f);
  }, e.customElementCb = (...f) => {
    t.customElement && t.customElement(...f), g(...f);
  };
}
function $0(e, t = {}) {
  const r = e.doc.defaultView;
  if (!r)
    return () => {
    };
  P0(e, t);
  let n, i = () => {
  };
  e.recordDOM && ([n, i] = Ch(e, e.doc));
  const o = E0(e), s = C0(e), c = Mh(e), l = M0(e, {
    win: r
  }), u = A0(e), a = _0(e);
  let h = () => {
  }, d = () => {
  }, p = () => {
  }, g = () => {
  };
  e.recordDOM && (h = T0(e, { win: r }), d = Rh(e, e.doc), p = L0(e, {
    win: r
  }), e.collectFonts && (g = I0(e)));
  const f = O0(e), y = N0(e), C = [];
  for (const w of e.plugins)
    C.push(
      w.observer(w.callback, r, w.options)
    );
  return Te(() => {
    pn.forEach((w) => w.reset()), n == null || n.disconnect(), i(), o(), s(), c(), l(), u(), a(), h(), d(), p(), g(), f(), y(), C.forEach((w) => w());
  });
}
function eo(e) {
  return typeof window[e] < "u";
}
function to(e) {
  return !!(typeof window[e] < "u" && // Note: Generally, this check _shouldn't_ be necessary
  // However, in some scenarios (e.g. jsdom) this can sometimes fail, so we check for it here
  window[e].prototype && "insertRule" in window[e].prototype && "deleteRule" in window[e].prototype);
}
class $d {
  constructor(t) {
    Z(this, "iframeIdToRemoteIdMap", /* @__PURE__ */ new WeakMap()), Z(this, "iframeRemoteIdToIdMap", /* @__PURE__ */ new WeakMap()), this.generateIdFn = t;
  }
  getId(t, r, n, i) {
    const o = n || this.getIdToRemoteIdMap(t), s = i || this.getRemoteIdToIdMap(t);
    let c = o.get(r);
    return c || (c = this.generateIdFn(), o.set(r, c), s.set(c, r)), c;
  }
  getIds(t, r) {
    const n = this.getIdToRemoteIdMap(t), i = this.getRemoteIdToIdMap(t);
    return r.map(
      (o) => this.getId(t, o, n, i)
    );
  }
  getRemoteId(t, r, n) {
    const i = n || this.getRemoteIdToIdMap(t);
    if (typeof r != "number") return r;
    const o = i.get(r);
    return o || -1;
  }
  getRemoteIds(t, r) {
    const n = this.getRemoteIdToIdMap(t);
    return r.map((i) => this.getRemoteId(t, i, n));
  }
  reset(t) {
    if (!t) {
      this.iframeIdToRemoteIdMap = /* @__PURE__ */ new WeakMap(), this.iframeRemoteIdToIdMap = /* @__PURE__ */ new WeakMap();
      return;
    }
    this.iframeIdToRemoteIdMap.delete(t), this.iframeRemoteIdToIdMap.delete(t);
  }
  getIdToRemoteIdMap(t) {
    let r = this.iframeIdToRemoteIdMap.get(t);
    return r || (r = /* @__PURE__ */ new Map(), this.iframeIdToRemoteIdMap.set(t, r)), r;
  }
  getRemoteIdToIdMap(t) {
    let r = this.iframeRemoteIdToIdMap.get(t);
    return r || (r = /* @__PURE__ */ new Map(), this.iframeRemoteIdToIdMap.set(t, r)), r;
  }
}
class z0 {
  constructor(t) {
    Z(this, "iframes", /* @__PURE__ */ new WeakMap()), Z(this, "crossOriginIframeMap", /* @__PURE__ */ new WeakMap()), Z(this, "crossOriginIframeMirror", new $d(Yp)), Z(this, "crossOriginIframeStyleMirror"), Z(this, "crossOriginIframeRootIdMap", /* @__PURE__ */ new WeakMap()), Z(this, "mirror"), Z(this, "mutationCb"), Z(this, "wrappedEmit"), Z(this, "loadListener"), Z(this, "stylesheetManager"), Z(this, "recordCrossOriginIframes"), this.mutationCb = t.mutationCb, this.wrappedEmit = t.wrappedEmit, this.stylesheetManager = t.stylesheetManager, this.recordCrossOriginIframes = t.recordCrossOriginIframes, this.crossOriginIframeStyleMirror = new $d(
      this.stylesheetManager.styleMirror.generateId.bind(
        this.stylesheetManager.styleMirror
      )
    ), this.mirror = t.mirror, this.recordCrossOriginIframes && window.addEventListener("message", this.handleMessage.bind(this));
  }
  addIframe(t) {
    this.iframes.set(t, !0), t.contentWindow && this.crossOriginIframeMap.set(t.contentWindow, t);
  }
  addLoadListener(t) {
    this.loadListener = t;
  }
  attachIframe(t, r) {
    var n, i;
    this.mutationCb({
      adds: [
        {
          parentId: this.mirror.getId(t),
          nextId: null,
          node: r
        }
      ],
      removes: [],
      texts: [],
      attributes: [],
      isAttachIframe: !0
    }), this.recordCrossOriginIframes && ((n = t.contentWindow) == null || n.addEventListener(
      "message",
      this.handleMessage.bind(this)
    )), (i = this.loadListener) == null || i.call(this, t), t.contentDocument && t.contentDocument.adoptedStyleSheets && t.contentDocument.adoptedStyleSheets.length > 0 && this.stylesheetManager.adoptStyleSheets(
      t.contentDocument.adoptedStyleSheets,
      this.mirror.getId(t.contentDocument)
    );
  }
  handleMessage(t) {
    const r = t;
    if (r.data.type !== "rrweb" || // To filter out the rrweb messages which are forwarded by some sites.
    r.origin !== r.data.origin || !t.source) return;
    const i = this.crossOriginIframeMap.get(t.source);
    if (!i) return;
    const o = this.transformCrossOriginEvent(
      i,
      r.data.event
    );
    o && this.wrappedEmit(
      o,
      r.data.isCheckout
    );
  }
  transformCrossOriginEvent(t, r) {
    var n;
    switch (r.type) {
      case Ie.FullSnapshot: {
        this.crossOriginIframeMirror.reset(t), this.crossOriginIframeStyleMirror.reset(t), this.replaceIdOnNode(r.data.node, t);
        const i = r.data.node.id;
        return this.crossOriginIframeRootIdMap.set(t, i), this.patchRootIdOnNode(r.data.node, i), {
          timestamp: r.timestamp,
          type: Ie.IncrementalSnapshot,
          data: {
            source: Re.Mutation,
            adds: [
              {
                parentId: this.mirror.getId(t),
                nextId: null,
                node: r.data.node
              }
            ],
            removes: [],
            texts: [],
            attributes: [],
            isAttachIframe: !0
          }
        };
      }
      case Ie.Meta:
      case Ie.Load:
      case Ie.DomContentLoaded:
        return !1;
      case Ie.Plugin:
        return r;
      case Ie.Custom:
        return this.replaceIds(
          r.data.payload,
          t,
          ["id", "parentId", "previousId", "nextId"]
        ), r;
      case Ie.IncrementalSnapshot:
        switch (r.data.source) {
          case Re.Mutation:
            return r.data.adds.forEach((i) => {
              this.replaceIds(i, t, [
                "parentId",
                "nextId",
                "previousId"
              ]), this.replaceIdOnNode(i.node, t);
              const o = this.crossOriginIframeRootIdMap.get(t);
              o && this.patchRootIdOnNode(i.node, o);
            }), r.data.removes.forEach((i) => {
              this.replaceIds(i, t, ["parentId", "id"]);
            }), r.data.attributes.forEach((i) => {
              this.replaceIds(i, t, ["id"]);
            }), r.data.texts.forEach((i) => {
              this.replaceIds(i, t, ["id"]);
            }), r;
          case Re.Drag:
          case Re.TouchMove:
          case Re.MouseMove:
            return r.data.positions.forEach((i) => {
              this.replaceIds(i, t, ["id"]);
            }), r;
          case Re.ViewportResize:
            return !1;
          case Re.MediaInteraction:
          case Re.MouseInteraction:
          case Re.Scroll:
          case Re.CanvasMutation:
          case Re.Input:
            return this.replaceIds(r.data, t, ["id"]), r;
          case Re.StyleSheetRule:
          case Re.StyleDeclaration:
            return this.replaceIds(r.data, t, ["id"]), this.replaceStyleIds(r.data, t, ["styleId"]), r;
          case Re.Font:
            return r;
          case Re.Selection:
            return r.data.ranges.forEach((i) => {
              this.replaceIds(i, t, ["start", "end"]);
            }), r;
          case Re.AdoptedStyleSheet:
            return this.replaceIds(r.data, t, ["id"]), this.replaceStyleIds(r.data, t, ["styleIds"]), (n = r.data.styles) == null || n.forEach((i) => {
              this.replaceStyleIds(i, t, ["styleId"]);
            }), r;
        }
    }
    return !1;
  }
  replace(t, r, n, i) {
    for (const o of i)
      !Array.isArray(r[o]) && typeof r[o] != "number" || (Array.isArray(r[o]) ? r[o] = t.getIds(
        n,
        r[o]
      ) : r[o] = t.getId(n, r[o]));
    return r;
  }
  replaceIds(t, r, n) {
    return this.replace(this.crossOriginIframeMirror, t, r, n);
  }
  replaceStyleIds(t, r, n) {
    return this.replace(this.crossOriginIframeStyleMirror, t, r, n);
  }
  replaceIdOnNode(t, r) {
    this.replaceIds(t, r, ["id", "rootId"]), "childNodes" in t && t.childNodes.forEach((n) => {
      this.replaceIdOnNode(n, r);
    });
  }
  patchRootIdOnNode(t, r) {
    t.type !== Sh.Document && !t.rootId && (t.rootId = r), "childNodes" in t && t.childNodes.forEach((n) => {
      this.patchRootIdOnNode(n, r);
    });
  }
}
class D0 {
  constructor(t) {
    Z(this, "shadowDoms", /* @__PURE__ */ new WeakSet()), Z(this, "mutationCb"), Z(this, "scrollCb"), Z(this, "bypassOptions"), Z(this, "mirror"), Z(this, "restoreHandlers", []), this.mutationCb = t.mutationCb, this.scrollCb = t.scrollCb, this.bypassOptions = t.bypassOptions, this.mirror = t.mirror, this.init();
  }
  init() {
    this.reset(), this.patchAttachShadow(Element, document);
  }
  addShadowRoot(t, r) {
    if (!pi(t) || this.shadowDoms.has(t)) return;
    this.shadowDoms.add(t);
    const [n] = Ch(
      {
        ...this.bypassOptions,
        doc: r,
        mutationCb: this.mutationCb,
        mirror: this.mirror,
        shadowDomManager: this
      },
      t
    );
    this.restoreHandlers.push(() => n.disconnect()), this.restoreHandlers.push(
      Mh({
        ...this.bypassOptions,
        scrollCb: this.scrollCb,
        // https://gist.github.com/praveenpuglia/0832da687ed5a5d7a0907046c9ef1813
        // scroll is not allowed to pass the boundary, so we need to listen the shadow document
        doc: t,
        mirror: this.mirror
      })
    ), setTimeout(() => {
      t.adoptedStyleSheets && t.adoptedStyleSheets.length > 0 && this.bypassOptions.stylesheetManager.adoptStyleSheets(
        t.adoptedStyleSheets,
        this.mirror.getId(xe.host(t))
      ), this.restoreHandlers.push(
        Rh(
          {
            mirror: this.mirror,
            stylesheetManager: this.bypassOptions.stylesheetManager
          },
          t
        )
      );
    }, 0);
  }
  /**
   * Monkey patch 'attachShadow' of an IFrameElement to observe newly added shadow doms.
   */
  observeAttachShadow(t) {
    !t.contentWindow || !t.contentDocument || this.patchAttachShadow(
      t.contentWindow.Element,
      t.contentDocument
    );
  }
  /**
   * Patch 'attachShadow' to observe newly added shadow doms.
   */
  patchAttachShadow(t, r) {
    const n = this;
    this.restoreHandlers.push(
      vn(
        t.prototype,
        "attachShadow",
        function(i) {
          return function(o) {
            const s = i.call(this, o), c = xe.shadowRoot(this);
            return c && xh(this) && n.addShadowRoot(c, r), s;
          };
        }
      )
    );
  }
  reset() {
    this.restoreHandlers.forEach((t) => {
      try {
        t();
      } catch {
      }
    }), this.restoreHandlers = [], this.shadowDoms = /* @__PURE__ */ new WeakSet();
  }
}
var Dn = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", F0 = typeof Uint8Array > "u" ? [] : new Uint8Array(256);
for (var ro = 0; ro < Dn.length; ro++)
  F0[Dn.charCodeAt(ro)] = ro;
var U0 = function(e) {
  var t = new Uint8Array(e), r, n = t.length, i = "";
  for (r = 0; r < n; r += 3)
    i += Dn[t[r] >> 2], i += Dn[(t[r] & 3) << 4 | t[r + 1] >> 4], i += Dn[(t[r + 1] & 15) << 2 | t[r + 2] >> 6], i += Dn[t[r + 2] & 63];
  return n % 3 === 2 ? i = i.substring(0, i.length - 1) + "=" : n % 3 === 1 && (i = i.substring(0, i.length - 2) + "=="), i;
};
const zd = /* @__PURE__ */ new Map();
function B0(e, t) {
  let r = zd.get(e);
  return r || (r = /* @__PURE__ */ new Map(), zd.set(e, r)), r.has(t) || r.set(t, []), r.get(t);
}
const Ah = (e, t, r) => {
  if (!e || !(Lh(e, t) || typeof e == "object"))
    return;
  const n = e.constructor.name, i = B0(r, n);
  let o = i.indexOf(e);
  return o === -1 && (o = i.length, i.push(e)), o;
};
function so(e, t, r) {
  if (e instanceof Array)
    return e.map((n) => so(n, t, r));
  if (e === null)
    return e;
  if (e instanceof Float32Array || e instanceof Float64Array || e instanceof Int32Array || e instanceof Uint32Array || e instanceof Uint8Array || e instanceof Uint16Array || e instanceof Int16Array || e instanceof Int8Array || e instanceof Uint8ClampedArray)
    return {
      rr_type: e.constructor.name,
      args: [Object.values(e)]
    };
  if (
    // SharedArrayBuffer disabled on most browsers due to spectre.
    // More info: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer/SharedArrayBuffer
    // value instanceof SharedArrayBuffer ||
    e instanceof ArrayBuffer
  ) {
    const n = e.constructor.name, i = U0(e);
    return {
      rr_type: n,
      base64: i
    };
  } else {
    if (e instanceof DataView)
      return {
        rr_type: e.constructor.name,
        args: [
          so(e.buffer, t, r),
          e.byteOffset,
          e.byteLength
        ]
      };
    if (e instanceof HTMLImageElement) {
      const n = e.constructor.name, { src: i } = e;
      return {
        rr_type: n,
        src: i
      };
    } else if (e instanceof HTMLCanvasElement) {
      const n = "HTMLImageElement", i = e.toDataURL();
      return {
        rr_type: n,
        src: i
      };
    } else {
      if (e instanceof ImageData)
        return {
          rr_type: e.constructor.name,
          args: [so(e.data, t, r), e.width, e.height]
        };
      if (Lh(e, t) || typeof e == "object") {
        const n = e.constructor.name, i = Ah(e, t, r);
        return {
          rr_type: n,
          index: i
        };
      }
    }
  }
  return e;
}
const Th = (e, t, r) => e.map((n) => so(n, t, r)), Lh = (e, t) => !![
  "WebGLActiveInfo",
  "WebGLBuffer",
  "WebGLFramebuffer",
  "WebGLProgram",
  "WebGLRenderbuffer",
  "WebGLShader",
  "WebGLShaderPrecisionFormat",
  "WebGLTexture",
  "WebGLUniformLocation",
  "WebGLVertexArrayObject",
  // In old Chrome versions, value won't be an instanceof WebGLVertexArrayObject.
  "WebGLVertexArrayObjectOES"
].filter(
  (i) => typeof t[i] == "function"
).find(
  (i) => e instanceof t[i]
);
function q0(e, t, r, n) {
  const i = [], o = Object.getOwnPropertyNames(
    t.CanvasRenderingContext2D.prototype
  );
  for (const s of o)
    try {
      if (typeof t.CanvasRenderingContext2D.prototype[s] != "function")
        continue;
      const c = vn(
        t.CanvasRenderingContext2D.prototype,
        s,
        function(l) {
          return function(...u) {
            return At(this.canvas, r, n, !0) || setTimeout(() => {
              const a = Th(u, t, this);
              e(this.canvas, {
                type: Kn["2D"],
                property: s,
                args: a
              });
            }, 0), l.apply(this, u);
          };
        }
      );
      i.push(c);
    } catch {
      const c = zo(
        t.CanvasRenderingContext2D.prototype,
        s,
        {
          set(l) {
            e(this.canvas, {
              type: Kn["2D"],
              property: s,
              args: [l],
              setter: !0
            });
          }
        }
      );
      i.push(c);
    }
  return () => {
    i.forEach((s) => s());
  };
}
function W0(e) {
  return e === "experimental-webgl" ? "webgl" : e;
}
function Dd(e, t, r, n) {
  const i = [];
  try {
    const o = vn(
      e.HTMLCanvasElement.prototype,
      "getContext",
      function(s) {
        return function(c, ...l) {
          if (!At(this, t, r, !0)) {
            const u = W0(c);
            if ("__context" in this || (this.__context = u), n && ["webgl", "webgl2"].includes(u))
              if (l[0] && typeof l[0] == "object") {
                const a = l[0];
                a.preserveDrawingBuffer || (a.preserveDrawingBuffer = !0);
              } else
                l.splice(0, 1, {
                  preserveDrawingBuffer: !0
                });
          }
          return s.apply(this, [c, ...l]);
        };
      }
    );
    i.push(o);
  } catch {
    console.error("failed to patch HTMLCanvasElement.prototype.getContext");
  }
  return () => {
    i.forEach((o) => o());
  };
}
function Fd(e, t, r, n, i, o) {
  const s = [], c = Object.getOwnPropertyNames(e);
  for (const l of c)
    if (
      //prop.startsWith('get') ||  // e.g. getProgramParameter, but too risky
      ![
        "isContextLost",
        "canvas",
        "drawingBufferWidth",
        "drawingBufferHeight"
      ].includes(l)
    )
      try {
        if (typeof e[l] != "function")
          continue;
        const u = vn(
          e,
          l,
          function(a) {
            return function(...h) {
              const d = a.apply(this, h);
              if (Ah(d, o, this), "tagName" in this.canvas && !At(this.canvas, n, i, !0)) {
                const p = Th(h, o, this), g = {
                  type: t,
                  property: l,
                  args: p
                };
                r(this.canvas, g);
              }
              return d;
            };
          }
        );
        s.push(u);
      } catch {
        const u = zo(e, l, {
          set(a) {
            r(this.canvas, {
              type: t,
              property: l,
              args: [a],
              setter: !0
            });
          }
        });
        s.push(u);
      }
  return s;
}
function H0(e, t, r, n) {
  const i = [];
  return typeof t.WebGLRenderingContext < "u" && i.push(
    ...Fd(
      t.WebGLRenderingContext.prototype,
      Kn.WebGL,
      e,
      r,
      n,
      t
    )
  ), typeof t.WebGL2RenderingContext < "u" && i.push(
    ...Fd(
      t.WebGL2RenderingContext.prototype,
      Kn.WebGL2,
      e,
      r,
      n,
      t
    )
  ), () => {
    i.forEach((o) => o());
  };
}
const _h = `(function() {
  "use strict";
  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var lookup = typeof Uint8Array === "undefined" ? [] : new Uint8Array(256);
  for (var i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i;
  }
  var encode = function(arraybuffer) {
    var bytes = new Uint8Array(arraybuffer), i2, len = bytes.length, base64 = "";
    for (i2 = 0; i2 < len; i2 += 3) {
      base64 += chars[bytes[i2] >> 2];
      base64 += chars[(bytes[i2] & 3) << 4 | bytes[i2 + 1] >> 4];
      base64 += chars[(bytes[i2 + 1] & 15) << 2 | bytes[i2 + 2] >> 6];
      base64 += chars[bytes[i2 + 2] & 63];
    }
    if (len % 3 === 2) {
      base64 = base64.substring(0, base64.length - 1) + "=";
    } else if (len % 3 === 1) {
      base64 = base64.substring(0, base64.length - 2) + "==";
    }
    return base64;
  };
  const lastBlobMap = /* @__PURE__ */ new Map();
  const transparentBlobMap = /* @__PURE__ */ new Map();
  async function getTransparentBlobFor(width, height, dataURLOptions) {
    const id = \`\${width}-\${height}\`;
    if ("OffscreenCanvas" in globalThis) {
      if (transparentBlobMap.has(id)) return transparentBlobMap.get(id);
      const offscreen = new OffscreenCanvas(width, height);
      offscreen.getContext("2d");
      const blob = await offscreen.convertToBlob(dataURLOptions);
      const arrayBuffer = await blob.arrayBuffer();
      const base64 = encode(arrayBuffer);
      transparentBlobMap.set(id, base64);
      return base64;
    } else {
      return "";
    }
  }
  const worker = self;
  worker.onmessage = async function(e) {
    if ("OffscreenCanvas" in globalThis) {
      const { id, bitmap, width, height, dataURLOptions } = e.data;
      const transparentBase64 = getTransparentBlobFor(
        width,
        height,
        dataURLOptions
      );
      const offscreen = new OffscreenCanvas(width, height);
      const ctx = offscreen.getContext("2d");
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      const blob = await offscreen.convertToBlob(dataURLOptions);
      const type = blob.type;
      const arrayBuffer = await blob.arrayBuffer();
      const base64 = encode(arrayBuffer);
      if (!lastBlobMap.has(id) && await transparentBase64 === base64) {
        lastBlobMap.set(id, base64);
        return worker.postMessage({ id });
      }
      if (lastBlobMap.get(id) === base64) return worker.postMessage({ id });
      worker.postMessage({
        id,
        type,
        base64,
        width,
        height
      });
      lastBlobMap.set(id, base64);
    } else {
      return worker.postMessage({ id: e.data.id });
    }
  };
})();
//# sourceMappingURL=image-bitmap-data-url-worker-IJpC7g_b.js.map
`, Ud = typeof self < "u" && self.Blob && new Blob([_h], { type: "text/javascript;charset=utf-8" });
function j0(e) {
  let t;
  try {
    if (t = Ud && (self.URL || self.webkitURL).createObjectURL(Ud), !t) throw "";
    const r = new Worker(t, {
      name: e == null ? void 0 : e.name
    });
    return r.addEventListener("error", () => {
      (self.URL || self.webkitURL).revokeObjectURL(t);
    }), r;
  } catch {
    return new Worker(
      "data:text/javascript;charset=utf-8," + encodeURIComponent(_h),
      {
        name: e == null ? void 0 : e.name
      }
    );
  } finally {
    t && (self.URL || self.webkitURL).revokeObjectURL(t);
  }
}
class Y0 {
  constructor(t) {
    Z(this, "pendingCanvasMutations", /* @__PURE__ */ new Map()), Z(this, "rafStamps", { latestId: 0, invokeId: null }), Z(this, "mirror"), Z(this, "mutationCb"), Z(this, "resetObservers"), Z(this, "frozen", !1), Z(this, "locked", !1), Z(this, "processMutation", (l, u) => {
      (this.rafStamps.invokeId && this.rafStamps.latestId !== this.rafStamps.invokeId || !this.rafStamps.invokeId) && (this.rafStamps.invokeId = this.rafStamps.latestId), this.pendingCanvasMutations.has(l) || this.pendingCanvasMutations.set(l, []), this.pendingCanvasMutations.get(l).push(u);
    });
    const {
      sampling: r = "all",
      win: n,
      blockClass: i,
      blockSelector: o,
      recordCanvas: s,
      dataURLOptions: c
    } = t;
    this.mutationCb = t.mutationCb, this.mirror = t.mirror, s && r === "all" && this.initCanvasMutationObserver(n, i, o), s && typeof r == "number" && this.initCanvasFPSObserver(r, n, i, o, {
      dataURLOptions: c
    });
  }
  reset() {
    this.pendingCanvasMutations.clear(), this.resetObservers && this.resetObservers();
  }
  freeze() {
    this.frozen = !0;
  }
  unfreeze() {
    this.frozen = !1;
  }
  lock() {
    this.locked = !0;
  }
  unlock() {
    this.locked = !1;
  }
  initCanvasFPSObserver(t, r, n, i, o) {
    const s = Dd(
      r,
      n,
      i,
      !0
    ), c = /* @__PURE__ */ new Map(), l = new j0();
    l.onmessage = (g) => {
      const { id: f } = g.data;
      if (c.set(f, !1), !("base64" in g.data)) return;
      const { base64: y, type: C, width: w, height: v } = g.data;
      this.mutationCb({
        id: f,
        type: Kn["2D"],
        commands: [
          {
            property: "clearRect",
            // wipe canvas
            args: [0, 0, w, v]
          },
          {
            property: "drawImage",
            // draws (semi-transparent) image
            args: [
              {
                rr_type: "ImageBitmap",
                args: [
                  {
                    rr_type: "Blob",
                    data: [{ rr_type: "ArrayBuffer", base64: y }],
                    type: C
                  }
                ]
              },
              0,
              0
            ]
          }
        ]
      });
    };
    const u = 1e3 / t;
    let a = 0, h;
    const d = () => {
      const g = [];
      return r.document.querySelectorAll("canvas").forEach((f) => {
        At(f, n, i, !0) || g.push(f);
      }), g;
    }, p = (g) => {
      if (a && g - a < u) {
        h = requestAnimationFrame(p);
        return;
      }
      a = g, d().forEach(async (f) => {
        var y;
        const C = this.mirror.getId(f);
        if (c.get(C) || f.width === 0 || f.height === 0) return;
        if (c.set(C, !0), ["webgl", "webgl2"].includes(f.__context)) {
          const v = f.getContext(f.__context);
          ((y = v == null ? void 0 : v.getContextAttributes()) == null ? void 0 : y.preserveDrawingBuffer) === !1 && v.clear(v.COLOR_BUFFER_BIT);
        }
        const w = await createImageBitmap(f);
        l.postMessage(
          {
            id: C,
            bitmap: w,
            width: f.width,
            height: f.height,
            dataURLOptions: o.dataURLOptions
          },
          [w]
        );
      }), h = requestAnimationFrame(p);
    };
    h = requestAnimationFrame(p), this.resetObservers = () => {
      s(), cancelAnimationFrame(h);
    };
  }
  initCanvasMutationObserver(t, r, n) {
    this.startRAFTimestamping(), this.startPendingCanvasMutationFlusher();
    const i = Dd(
      t,
      r,
      n,
      !1
    ), o = q0(
      this.processMutation.bind(this),
      t,
      r,
      n
    ), s = H0(
      this.processMutation.bind(this),
      t,
      r,
      n
    );
    this.resetObservers = () => {
      i(), o(), s();
    };
  }
  startPendingCanvasMutationFlusher() {
    requestAnimationFrame(() => this.flushPendingCanvasMutations());
  }
  startRAFTimestamping() {
    const t = (r) => {
      this.rafStamps.latestId = r, requestAnimationFrame(t);
    };
    requestAnimationFrame(t);
  }
  flushPendingCanvasMutations() {
    this.pendingCanvasMutations.forEach(
      (t, r) => {
        const n = this.mirror.getId(r);
        this.flushPendingCanvasMutationFor(r, n);
      }
    ), requestAnimationFrame(() => this.flushPendingCanvasMutations());
  }
  flushPendingCanvasMutationFor(t, r) {
    if (this.frozen || this.locked)
      return;
    const n = this.pendingCanvasMutations.get(t);
    if (!n || r === -1) return;
    const i = n.map((s) => {
      const { type: c, ...l } = s;
      return l;
    }), { type: o } = n[0];
    this.mutationCb({ id: r, type: o, commands: i }), this.pendingCanvasMutations.delete(t);
  }
}
class V0 {
  constructor(t) {
    Z(this, "trackedLinkElements", /* @__PURE__ */ new WeakSet()), Z(this, "mutationCb"), Z(this, "adoptedStyleSheetCb"), Z(this, "styleMirror", new m0()), this.mutationCb = t.mutationCb, this.adoptedStyleSheetCb = t.adoptedStyleSheetCb;
  }
  attachLinkElement(t, r) {
    "_cssText" in r.attributes && this.mutationCb({
      adds: [],
      removes: [],
      texts: [],
      attributes: [
        {
          id: r.id,
          attributes: r.attributes
        }
      ]
    }), this.trackLinkElement(t);
  }
  trackLinkElement(t) {
    this.trackedLinkElements.has(t) || (this.trackedLinkElements.add(t), this.trackStylesheetInLinkElement(t));
  }
  adoptStyleSheets(t, r) {
    if (t.length === 0) return;
    const n = {
      id: r,
      styleIds: []
    }, i = [];
    for (const o of t) {
      let s;
      this.styleMirror.has(o) ? s = this.styleMirror.getId(o) : (s = this.styleMirror.add(o), i.push({
        styleId: s,
        rules: Array.from(o.rules || CSSRule, (c, l) => ({
          rule: Wp(c, o.href),
          index: l
        }))
      })), n.styleIds.push(s);
    }
    i.length > 0 && (n.styles = i), this.adoptedStyleSheetCb(n);
  }
  reset() {
    this.styleMirror.reset(), this.trackedLinkElements = /* @__PURE__ */ new WeakSet();
  }
  // TODO: take snapshot on stylesheet reload by applying event listener
  trackStylesheetInLinkElement(t) {
  }
}
class K0 {
  constructor() {
    Z(this, "nodeMap", /* @__PURE__ */ new WeakMap()), Z(this, "active", !1);
  }
  inOtherBuffer(t, r) {
    const n = this.nodeMap.get(t);
    return n && Array.from(n).some((i) => i !== r);
  }
  add(t, r) {
    this.active || (this.active = !0, requestAnimationFrame(() => {
      this.nodeMap = /* @__PURE__ */ new WeakMap(), this.active = !1;
    })), this.nodeMap.set(t, (this.nodeMap.get(t) || /* @__PURE__ */ new Set()).add(r));
  }
  destroy() {
  }
}
let tt, ao, La, vo = !1;
try {
  if (Array.from([1], (e) => e * 2)[0] !== 2) {
    const e = document.createElement("iframe");
    document.body.appendChild(e), Array.from = ((yu = e.contentWindow) == null ? void 0 : yu.Array.from) || Array.from, document.body.removeChild(e);
  }
} catch (e) {
  console.debug("Unable to override Array.from", e);
}
const ir = tv();
function Vr(e = {}) {
  const {
    emit: t,
    checkoutEveryNms: r,
    checkoutEveryNth: n,
    blockClass: i = "rr-block",
    blockSelector: o = null,
    ignoreClass: s = "rr-ignore",
    ignoreSelector: c = null,
    maskTextClass: l = "rr-mask",
    maskTextSelector: u = null,
    inlineStylesheet: a = !0,
    maskAllInputs: h,
    maskInputOptions: d,
    slimDOMOptions: p,
    maskInputFn: g,
    maskTextFn: f,
    hooks: y,
    packFn: C,
    sampling: w = {},
    dataURLOptions: v = {},
    mousemoveWait: T,
    recordDOM: S = !0,
    recordCanvas: E = !1,
    recordCrossOriginIframes: A = !1,
    recordAfter: O = e.recordAfter === "DOMContentLoaded" ? e.recordAfter : "load",
    userTriggeredOnInput: D = !1,
    collectFonts: $ = !1,
    inlineImages: re = !1,
    plugins: W,
    keepIframeSrcFn: P = () => !1,
    ignoreCSSAttributes: Pe = /* @__PURE__ */ new Set([]),
    errorHandler: Qe
  } = e;
  x0(Qe);
  const ke = A ? window.parent === window : !0;
  let ge = !1;
  if (!ke)
    try {
      window.parent.document && (ge = !1);
    } catch {
      ge = !0;
    }
  if (ke && !t)
    throw new Error("emit function is required");
  if (!ke && !ge)
    return () => {
    };
  T !== void 0 && w.mousemove === void 0 && (w.mousemove = T), ir.reset();
  const Le = h === !0 ? {
    color: !0,
    date: !0,
    "datetime-local": !0,
    email: !0,
    month: !0,
    number: !0,
    range: !0,
    search: !0,
    tel: !0,
    text: !0,
    time: !0,
    url: !0,
    week: !0,
    textarea: !0,
    select: !0,
    password: !0
  } : d !== void 0 ? d : { password: !0 }, je = Gp(p);
  f0();
  let Be, ve = 0;
  const et = (se) => {
    for (const $e of W || [])
      $e.eventProcessor && (se = $e.eventProcessor(se));
    return C && // Disable packing events which will be emitted to parent frames.
    !ge && (se = C(se)), se;
  };
  tt = (se, $e) => {
    var Se;
    const ze = se;
    if (ze.timestamp = bi(), (Se = pn[0]) != null && Se.isFrozen() && ze.type !== Ie.FullSnapshot && !(ze.type === Ie.IncrementalSnapshot && ze.data.source === Re.Mutation) && pn.forEach((Ae) => Ae.unfreeze()), ke)
      t == null || t(et(ze), $e);
    else if (ge) {
      const Ae = {
        type: "rrweb",
        event: et(ze),
        origin: window.location.origin,
        isCheckout: $e
      };
      window.parent.postMessage(Ae, "*");
    }
    if (ze.type === Ie.FullSnapshot)
      Be = ze, ve = 0;
    else if (ze.type === Ie.IncrementalSnapshot) {
      if (ze.data.source === Re.Mutation && ze.data.isAttachIframe)
        return;
      ve++;
      const Ae = n && ve >= n, _e = r && ze.timestamp - Be.timestamp > r;
      (Ae || _e) && ao(!0);
    }
  };
  const F = (se) => {
    tt({
      type: Ie.IncrementalSnapshot,
      data: {
        source: Re.Mutation,
        ...se
      }
    });
  }, ee = (se) => tt({
    type: Ie.IncrementalSnapshot,
    data: {
      source: Re.Scroll,
      ...se
    }
  }), ae = (se) => tt({
    type: Ie.IncrementalSnapshot,
    data: {
      source: Re.CanvasMutation,
      ...se
    }
  }), ie = (se) => tt({
    type: Ie.IncrementalSnapshot,
    data: {
      source: Re.AdoptedStyleSheet,
      ...se
    }
  }), ye = new V0({
    mutationCb: F,
    adoptedStyleSheetCb: ie
  }), Ce = new z0({
    mirror: ir,
    mutationCb: F,
    stylesheetManager: ye,
    recordCrossOriginIframes: A,
    wrappedEmit: tt
  });
  for (const se of W || [])
    se.getMirror && se.getMirror({
      nodeMirror: ir,
      crossOriginIframeMirror: Ce.crossOriginIframeMirror,
      crossOriginIframeStyleMirror: Ce.crossOriginIframeStyleMirror
    });
  const le = new K0();
  La = new Y0({
    recordCanvas: E,
    mutationCb: ae,
    win: window,
    blockClass: i,
    blockSelector: o,
    mirror: ir,
    sampling: w.canvas,
    dataURLOptions: v
  });
  const mt = new D0({
    mutationCb: F,
    scrollCb: ee,
    bypassOptions: {
      blockClass: i,
      blockSelector: o,
      maskTextClass: l,
      maskTextSelector: u,
      inlineStylesheet: a,
      maskInputOptions: Le,
      dataURLOptions: v,
      maskTextFn: f,
      maskInputFn: g,
      recordCanvas: E,
      inlineImages: re,
      sampling: w,
      slimDOMOptions: je,
      iframeManager: Ce,
      stylesheetManager: ye,
      canvasManager: La,
      keepIframeSrcFn: P,
      processedNodeManager: le
    },
    mirror: ir
  });
  ao = (se = !1) => {
    if (!S)
      return;
    tt(
      {
        type: Ie.Meta,
        data: {
          href: window.location.href,
          width: gh(),
          height: mh()
        }
      },
      se
    ), ye.reset(), mt.init(), pn.forEach((Se) => Se.lock());
    const $e = Cv(document, {
      mirror: ir,
      blockClass: i,
      blockSelector: o,
      maskTextClass: l,
      maskTextSelector: u,
      inlineStylesheet: a,
      maskAllInputs: Le,
      maskTextFn: f,
      maskInputFn: g,
      slimDOM: je,
      dataURLOptions: v,
      recordCanvas: E,
      inlineImages: re,
      onSerialize: (Se) => {
        kh(Se, ir) && Ce.addIframe(Se), vh(Se, ir) && ye.trackLinkElement(Se), Ha(Se) && mt.addShadowRoot(xe.shadowRoot(Se), document);
      },
      onIframeLoad: (Se, ze) => {
        Ce.attachIframe(Se, ze), mt.observeAttachShadow(Se);
      },
      onStylesheetLoad: (Se, ze) => {
        ye.attachLinkElement(Se, ze);
      },
      keepIframeSrcFn: P
    });
    if (!$e)
      return console.warn("Failed to snapshot the document");
    tt(
      {
        type: Ie.FullSnapshot,
        data: {
          node: $e,
          initialOffset: fh(window)
        }
      },
      se
    ), pn.forEach((Se) => Se.unlock()), document.adoptedStyleSheets && document.adoptedStyleSheets.length > 0 && ye.adoptStyleSheets(
      document.adoptedStyleSheets,
      ir.getId(document)
    );
  };
  try {
    const se = [], $e = (ze) => {
      var Ae;
      return Te($0)(
        {
          mutationCb: F,
          mousemoveCb: (_e, Tt) => tt({
            type: Ie.IncrementalSnapshot,
            data: {
              source: Tt,
              positions: _e
            }
          }),
          mouseInteractionCb: (_e) => tt({
            type: Ie.IncrementalSnapshot,
            data: {
              source: Re.MouseInteraction,
              ..._e
            }
          }),
          scrollCb: ee,
          viewportResizeCb: (_e) => tt({
            type: Ie.IncrementalSnapshot,
            data: {
              source: Re.ViewportResize,
              ..._e
            }
          }),
          inputCb: (_e) => tt({
            type: Ie.IncrementalSnapshot,
            data: {
              source: Re.Input,
              ..._e
            }
          }),
          mediaInteractionCb: (_e) => tt({
            type: Ie.IncrementalSnapshot,
            data: {
              source: Re.MediaInteraction,
              ..._e
            }
          }),
          styleSheetRuleCb: (_e) => tt({
            type: Ie.IncrementalSnapshot,
            data: {
              source: Re.StyleSheetRule,
              ..._e
            }
          }),
          styleDeclarationCb: (_e) => tt({
            type: Ie.IncrementalSnapshot,
            data: {
              source: Re.StyleDeclaration,
              ..._e
            }
          }),
          canvasMutationCb: ae,
          fontCb: (_e) => tt({
            type: Ie.IncrementalSnapshot,
            data: {
              source: Re.Font,
              ..._e
            }
          }),
          selectionCb: (_e) => {
            tt({
              type: Ie.IncrementalSnapshot,
              data: {
                source: Re.Selection,
                ..._e
              }
            });
          },
          customElementCb: (_e) => {
            tt({
              type: Ie.IncrementalSnapshot,
              data: {
                source: Re.CustomElement,
                ..._e
              }
            });
          },
          blockClass: i,
          ignoreClass: s,
          ignoreSelector: c,
          maskTextClass: l,
          maskTextSelector: u,
          maskInputOptions: Le,
          inlineStylesheet: a,
          sampling: w,
          recordDOM: S,
          recordCanvas: E,
          inlineImages: re,
          userTriggeredOnInput: D,
          collectFonts: $,
          doc: ze,
          maskInputFn: g,
          maskTextFn: f,
          keepIframeSrcFn: P,
          blockSelector: o,
          slimDOMOptions: je,
          dataURLOptions: v,
          mirror: ir,
          iframeManager: Ce,
          stylesheetManager: ye,
          shadowDomManager: mt,
          processedNodeManager: le,
          canvasManager: La,
          ignoreCSSAttributes: Pe,
          plugins: ((Ae = W == null ? void 0 : W.filter((_e) => _e.observer)) == null ? void 0 : Ae.map((_e) => ({
            observer: _e.observer,
            options: _e.options,
            callback: (Tt) => tt({
              type: Ie.Plugin,
              data: {
                plugin: _e.name,
                payload: Tt
              }
            })
          }))) || []
        },
        y
      );
    };
    Ce.addLoadListener((ze) => {
      try {
        se.push($e(ze.contentDocument));
      } catch (Ae) {
        console.warn(Ae);
      }
    });
    const Se = () => {
      ao(), se.push($e(document)), vo = !0;
    };
    return ["interactive", "complete"].includes(document.readyState) ? Se() : (se.push(
      Rt("DOMContentLoaded", () => {
        tt({
          type: Ie.DomContentLoaded,
          data: {}
        }), O === "DOMContentLoaded" && Se();
      })
    ), se.push(
      Rt(
        "load",
        () => {
          tt({
            type: Ie.Load,
            data: {}
          }), O === "load" && Se();
        },
        window
      )
    )), () => {
      se.forEach((ze) => {
        try {
          ze();
        } catch (Ae) {
          String(Ae).toLowerCase().includes("cross-origin") || console.warn(Ae);
        }
      }), le.destroy(), vo = !1, S0();
    };
  } catch (se) {
    console.warn(se);
  }
}
Vr.addCustomEvent = (e, t) => {
  if (!vo)
    throw new Error("please add custom event after start recording");
  tt({
    type: Ie.Custom,
    data: {
      tag: e,
      payload: t
    }
  });
};
Vr.freezePage = () => {
  pn.forEach((e) => e.freeze());
};
Vr.takeFullSnapshot = (e) => {
  if (!vo)
    throw new Error("please take full snapshot after start recording");
  ao(e);
};
Vr.mirror = ir;
var Bd;
(function(e) {
  e[e.NotStarted = 0] = "NotStarted", e[e.Running = 1] = "Running", e[e.Stopped = 2] = "Stopped";
})(Bd || (Bd = {}));
const { addCustomEvent: Gw } = Vr, { freezePage: Jw } = Vr, { takeFullSnapshot: Zw } = Vr, no = 2, _a = 4;
class X0 {
  constructor(t) {
    Fi(this, "events", []);
    Fi(this, "lastMeta", null);
    Fi(this, "lastFull", null);
    this.opts = t;
  }
  push(t) {
    t.type === _a && (this.lastMeta = t), t.type === no && (this.lastFull = t, this.events = []), this.events.push(t), this.prune();
  }
  prune() {
    if (!this.events.length) return;
    const r = this.events[this.events.length - 1].timestamp - this.opts.windowMs;
    let n = 0;
    for (; n < this.events.length && this.events[n].timestamp < r; ) n++;
    n > 0 && (this.events = this.events.slice(n)), this.events.length > this.opts.maxEvents && (this.events = this.events.slice(this.events.length - this.opts.maxEvents));
  }
  /** A playable, head-anchored copy: [meta, fullSnapshot, ...trailing incrementals]. */
  snapshot() {
    const t = [], r = this.events.some((i) => i.type === no), n = this.events.some((i) => i.type === _a);
    return !r && this.lastFull ? (this.lastMeta && t.push(this.lastMeta), t.push(this.lastFull)) : r && !n && this.lastMeta && t.push(this.lastMeta), [...t, ...this.events];
  }
  /** True when the buffer can produce a scrubbable replay: a full snapshot + at least one event to
   *  play beyond the meta+full pair (a lone meta+full renders a single static frame, not a replay). */
  isPlayable() {
    const t = this.snapshot(), r = t.some((i) => i.type === no), n = t.some((i) => i.type !== no && i.type !== _a);
    return r && n;
  }
  clear() {
    this.events = [], this.lastMeta = null, this.lastFull = null;
  }
}
function G0(e, t = {}) {
  const r = t.windowMs ?? 6e4, n = new X0({
    windowMs: r,
    maxEvents: t.maxEvents ?? 2e3
  }), i = t.maskAllInputs !== !1, o = t.maskText !== !1, s = Math.max(15e3, Math.round(r / 2));
  let c;
  try {
    c = e({
      emit(l) {
        try {
          n.push(l);
        } catch {
        }
      },
      // Fresh full snapshot every ~half-window so the retained snapshot reflects the live DOM.
      checkoutEveryNms: s,
      maskAllInputs: i,
      // Mask every text node by default. rrweb calls maskTextFn(text) per node; '*' keeps layout.
      maskTextFn: o ? (l) => "*".repeat(l.length) : void 0,
      // Capture same-origin CSS inline so the replay renders styled (rrweb default; set explicitly so
      // a blank/unstyled replay can't regress silently). Privacy masking above is unaffected.
      inlineStylesheet: !0,
      // Don't record <script>/<noscript> contents and obvious secrets.
      blockClass: "klavity-no-record",
      ignoreClass: "klavity-no-record",
      recordCanvas: !1,
      collectFonts: !1
    });
  } catch {
  }
  return {
    getEvents: () => n.isPlayable() ? n.snapshot() : [],
    hasRecording: () => n.isPlayable(),
    stop: () => {
      try {
        c == null || c();
      } catch {
      }
      n.clear();
    }
  };
}
const Ih = "klav-sims-live", Oh = "klav-sims-overlay", qd = "klav-sims-ext-css";
let zt = null, un = null, jt = null, Fn = null;
const Hr = /* @__PURE__ */ new Map(), er = /* @__PURE__ */ new Map();
let Do = 0, ur = !1, hn = null, Wn = null, Ei = !1, Cr = null, kl = 0, dn = 0, jr = /* @__PURE__ */ new Set(), Mt = null, Yr = null, Yt = null, gr = [];
const yr = /* @__PURE__ */ new Set();
let Hn = !1, br = "", ut = null, fn = null, Er = null, Br = null, wt = null, mn = null, ar = null, or = null, sr = null, Vt = null, Un = null;
const Fo = /* @__PURE__ */ new Set();
function J0(e) {
  return String(e || "").trim().toLowerCase().replace(/\s+/g, " ");
}
function Xn(e) {
  const t = String(e ?? "") || (typeof location < "u" ? location.href : "");
  try {
    const r = new URL(t, typeof location < "u" ? location.href : "http://localhost/"), n = r.hash && r.hash !== "#" ? r.hash : "";
    return (r.pathname || "/") + (r.search || "") + n;
  } catch {
    return t || "/";
  }
}
function Z0(e) {
  const t = Xn(e), r = t.indexOf("#"), n = r >= 0 && r < t.length - 1 ? t.slice(r + 1) : (t.split("#")[0].split("?")[0] || "/").split("/").filter(Boolean).pop();
  if (!n) return "Home";
  const i = decodeURIComponent(n).replace(/\.[a-z0-9]{1,5}$/i, "").replace(/[-_+]+/g, " ").trim();
  return i ? i.replace(/\b\w/g, (o) => o.toUpperCase()).slice(0, 48) : "Home";
}
function vl(e, t) {
  return `${Xn(t.pageUrl)}::${e}::${J0(t.text)}`;
}
const Q0 = 0.55, ew = 0.8, wl = [];
function Nh(e) {
  const t = String(e || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(), r = /* @__PURE__ */ new Set();
  if (!t) return r;
  const n = `  ${t} `;
  for (let i = 0; i < n.length - 2; i++) r.add(n.slice(i, i + 3));
  return r;
}
function tw(e, t) {
  if (e.size === 0 || t.size === 0) return 0;
  let r = 0;
  for (const n of e) t.has(n) && r++;
  return r / Math.sqrt(e.size * t.size);
}
function rw(e, t) {
  const r = Nh(t.text), n = Xn(t.pageUrl);
  return wl.some((i) => i.page === n && tw(r, i.grams) >= (i.simId === e ? Q0 : ew));
}
function nw(e, t) {
  Fo.add(vl(e, t)), wl.push({ simId: e, page: Xn(t.pageUrl), grams: Nh(t.text) });
}
function Ph(e) {
  try {
    document.dispatchEvent(new CustomEvent("klavity:sims-live", { detail: { active: e } }));
  } catch {
  }
}
const iw = `
  :host { all: initial; font-family: system-ui, -apple-system, sans-serif; }

  .ksl-sr {
    position: absolute; width: 1px; height: 1px;
    overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; pointer-events: none;
  }

  /* ── design tokens (mirror packages/core/demo/sims-feedback-panel.html) ── */
  .ksl-root {
    --surface:   #16110c;
    --surface-2: #1c1610;
    --surface-3: #221b13;
    --line:      #3a332b;
    --line-soft: #2a231b;
    --fg:   #f5f3ee;
    --fg-2: #cec6bd;
    --fg-3: #8a8276;
    --fg-4: #5e5852;
    --accent:   #8b5cf6;
    --accent-2: #a78bfa;
    --accent-3: #c4b5fd;
    --accent-glow: rgba(139,92,246,.28);
    --sev-h-bg: rgba(233,79,55,.22);  --sev-h-fg:#e8849a;
    --sev-m-bg: rgba(244,169,60,.20); --sev-m-fg:#e8a24a;
    --sev-l-bg: rgba(127,209,196,.15);--sev-l-fg:#7fd1c4;
    --mono: ui-monospace,'JetBrains Mono',monospace;
    --ease: cubic-bezier(.34,1.36,.64,1);
    pointer-events: none;   /* only interactive children capture events */
  }
  .ksl-root button { font-family: inherit; }

  /* ═══════════════ launcher pill ═══════════════ */
  /* KD-2870: the group IS the pill (one control). Inside it, two sibling buttons: the label (opens the panel) and, on the
     right, a red "Stop" (stops every Sim). Siblings — never a button nested in a button. */
  .ksl-launch-group {
    position: fixed; right: 20px; bottom: 20px;
    display: flex; align-items: center; gap: 0;
    background: linear-gradient(168deg, var(--surface-2), var(--surface));
    border: 1px solid var(--accent-glow); border-radius: 999px;
    box-shadow: 0 18px 46px -14px rgba(0,0,0,.7), 0 0 0 4px rgba(139,92,246,.1);
    transition: transform .15s var(--ease), border-color .15s;
    pointer-events: auto;
  }
  .ksl-launch-group[hidden] { display: none; }
  .ksl-launch-group:hover { transform: translateY(-2px); border-color: var(--accent-2); }
  .ksl-launcher {
    position: relative;
    display: inline-flex; align-items: center; gap: 0;
    border: 0; cursor: pointer; background: transparent; padding: 0;
    pointer-events: auto;
  }
  .ksl-launcher[hidden] { display: none; }
  .ksl-pill {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 14px 8px 10px; border-radius: 999px;
  }
  .ksl-launcher:active .ksl-pill { transform: scale(.97); }
  .ksl-launcher:focus-visible { outline: none; }
  .ksl-launcher:focus-visible .ksl-pill { box-shadow: 0 0 0 2px var(--accent-2); }
  .ksl-pill-txt { font-size: 13px; font-weight: 600; color: var(--fg); white-space: nowrap; }
  .ksl-pill-txt b { color: var(--accent-3); }
  .ksl-pill-avatars { display: flex; }
  .ksl-pill-avatars .ksim { margin-left: -10px; }
  .ksl-pill-avatars .ksim:first-child { margin-left: 0; }
  .ksl-pill-badge {
    position: absolute; top: -4px; right: -4px;
    background: var(--sev-h-fg); color: #2a0e12;
    font: 700 10px/1 var(--mono); border-radius: 20px; padding: 3px 6px;
    box-shadow: 0 4px 10px rgba(0,0,0,.5);
  }
  .ksl-pill-badge[hidden] { display: none; }
  .ksl-stop-all {
    position: relative; display: inline-flex; align-items: center; gap: 6px;
    margin: 4px 6px 4px 12px; padding: 5px 12px; border: 0; border-radius: 999px;
    background: rgba(233,79,55,.18); color: #ff9aa8;
    font-size: 12px; font-weight: 600; cursor: pointer;
    transition: background .15s, color .15s, transform .15s var(--ease);
  }
  .ksl-stop-all::before { content: ''; position: absolute; left: -7px; top: 50%; width: 1px; height: 18px; margin-top: -9px; background: var(--accent-glow); }
  .ksl-stop-all:hover { background: #d93a4f; color: #fff; }
  .ksl-stop-all:active { transform: scale(.96); }
  .ksl-stop-all:focus-visible { outline: 2px solid #ff9aa8; outline-offset: 2px; }

  /* reviewing shimmer inside the launcher */
  .ksl-launch-group:has(.ksl-launcher.is-reviewing) { border-color: var(--accent-2); }
  .ksl-launcher.is-reviewing .ksl-pill-txt::after {
    content: ''; display: inline-block; width: 7px; height: 7px; margin-left: 7px;
    border-radius: 50%; background: var(--accent-2); vertical-align: middle;
    box-shadow: 0 0 0 0 rgba(167,139,250,.55);
    animation: ksl-pulse 1.4s ease-out infinite;
  }
  @keyframes ksl-pulse {
    0%   { box-shadow: 0 0 0 0 rgba(167,139,250,.55); opacity: 1; }
    70%  { box-shadow: 0 0 0 7px rgba(167,139,250,0); opacity: .85; }
    100% { box-shadow: 0 0 0 0 rgba(167,139,250,0); opacity: 1; }
  }

  /* ═══════════════ floating chat panel ═══════════════ */
  .ksl-panel {
    position: fixed; right: 20px; bottom: 20px; z-index: 1;
    width: 378px; max-width: calc(100vw - 32px);
    height: min(620px, calc(100vh - 96px));
    display: none; flex-direction: column; overflow: hidden;
    background: linear-gradient(168deg, var(--surface-2), var(--surface));
    border: 1px solid var(--line); border-radius: 18px;
    box-shadow: 0 30px 70px -20px rgba(0,0,0,.8), 0 0 0 4px rgba(139,92,246,.08);
    transform-origin: bottom right;
    color: var(--fg); pointer-events: auto;
  }
  .ksl-panel.is-open { display: flex; animation: ksl-panel-in .34s var(--ease) both; }
  @keyframes ksl-panel-in { 0% { transform: translateY(24px) scale(.9); opacity: 0; } 100% { transform: none; opacity: 1; } }

  .ksl-head { padding: 16px 16px 12px; border-bottom: 1px solid var(--line-soft); flex-shrink: 0; }
  .ksl-title-row { display: flex; align-items: center; gap: 10px; margin-bottom: 3px; }
  .ksl-title { font-size: 14.5px; font-weight: 700; }
  .ksl-count { font-size: 12.5px; color: var(--fg-3); }
  .ksl-count b { color: var(--accent-3); }
  .ksl-count .ksl-hi { color: var(--sev-h-fg); }
  /* KD-1465: Sim run status line */
  .ksl-status { display: flex; align-items: center; gap: 7px; margin-top: 6px; font-size: 12px; color: var(--fg-2); }
  .ksl-status[hidden] { display: none; }
  .ksl-status-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; background: var(--accent-2); }
  .ksl-status.is-analysing .ksl-status-dot,
  .ksl-status.is-running .ksl-status-dot { animation: ksl-pulse 1.4s ease-out infinite; }
  .ksl-status.is-completed .ksl-status-dot { background: var(--sev-l-fg); }
  .ksl-status.is-failed .ksl-status-dot { background: var(--sev-h-fg); }
  .ksl-icon-btn {
    margin-left: auto; width: 30px; height: 30px; border-radius: 8px;
    border: 1px solid var(--line); background: transparent; color: var(--fg-3);
    cursor: pointer; display: grid; place-items: center;
    transition: transform .15s var(--ease), background .15s, color .15s;
  }
  .ksl-icon-btn:hover { transform: translateY(-1px); background: rgba(255,255,255,.06); color: var(--fg); }
  .ksl-head-btns { margin-left: auto; display: inline-flex; gap: 6px; }
  .ksl-head-btns .ksl-icon-btn { margin-left: 0; }
  .ksl-close-btn:hover { color: #f87171; }

  /* ── header "Sims" button + menu (Run / Stop each Sim, multi-select) ── */
  .ksl-sims-btn {
    height: 30px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--line); background: transparent;
    color: var(--fg-2); font-size: 12px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
    transition: background .15s, color .15s, border-color .15s;
  }
  .ksl-sims-btn:hover, .ksl-sims-btn[aria-expanded="true"] { background: rgba(139,92,246,.14); border-color: rgba(139,92,246,.4); color: var(--accent-3); }
  .ksl-sims-btn:focus-visible, .ksl-sm-row:focus-visible, .ksl-sm-act:focus-visible, .ksl-sm-bulk:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  /* The Sims menu is a full view INSIDE the card (slides over the findings) — not a floating popover. */
  .ksl-simmenu {
    position: absolute; inset: 0; z-index: 5; display: flex; flex-direction: column;
    background: linear-gradient(168deg, var(--surface-2), var(--surface)); border-radius: inherit;
    animation: ksl-sm-in .22s var(--ease) both;
  }
  @keyframes ksl-sm-in { from { opacity: 0; transform: translateX(18px); } to { opacity: 1; transform: none; } }
  .ksl-sm-head { display: flex; align-items: center; gap: 10px; padding: 16px 16px 14px; border-bottom: 1px solid var(--line-soft); flex-shrink: 0; }
  .ksl-sm-back { width: 30px; height: 30px; flex: none; display: grid; place-items: center; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--fg-2); cursor: pointer; transition: background .15s, color .15s; }
  .ksl-sm-back:hover { background: rgba(255,255,255,.06); color: var(--fg); }
  .ksl-sm-back:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-sm-titles { min-width: 0; }
  .ksl-sm-title { font-size: 15px; font-weight: 700; color: var(--fg); letter-spacing: -.01em; }
  .ksl-sm-sub { font-size: 12px; color: var(--fg-3); margin-top: 2px; }
  .ksl-sm-list { flex: 1; overflow-y: auto; padding: 8px 12px 12px; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
  /* Thin dark scrollbar (matches the findings list) instead of the browser's default white one. */
  .ksl-sm-list::-webkit-scrollbar { width: 9px; }
  .ksl-sm-list::-webkit-scrollbar-track { background: transparent; }
  .ksl-sm-list::-webkit-scrollbar-thumb { background: var(--line); border-radius: 6px; border: 2px solid var(--surface); }
  .ksl-sm-list::-webkit-scrollbar-button { display: none; height: 0; }
  .ksl-sm-head .ksl-head-btns { margin-left: auto; }
  .ksl-sm-empty { padding: 28px 16px; text-align: center; font-size: 12.5px; color: var(--fg-3); }
  .ksl-sm-all { display: flex; align-items: center; gap: 10px; margin: 4px 0 2px; padding: 9px 10px; border-radius: 10px; cursor: pointer; font-size: 12.5px; font-weight: 600; color: var(--fg-2); }
  .ksl-sm-all:hover { background: rgba(255,255,255,.04); }
  .ksl-sm-all:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-sm-group { margin: 14px 4px 6px; font-family: var(--mono); font-size: 10px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--fg-4); display: flex; align-items: center; gap: 8px; }
  .ksl-sm-group::after { content: ""; flex: 1; height: 1px; background: var(--line-soft); }
  .ksl-sm-group-note { margin: -2px 4px 8px; font-size: 11.5px; color: var(--fg-3); line-height: 1.4; }
  .ksl-sm-row { display: flex; align-items: center; gap: 10px; padding: 10px; margin-bottom: 6px; border-radius: 12px; border: 1px solid var(--line-soft); background: rgba(255,255,255,.02); cursor: pointer; transition: background .15s, border-color .15s; }
  .ksl-sm-row:hover { background: rgba(255,255,255,.045); }
  .ksl-sm-row.is-running { border-color: rgba(52,211,153,.24); background: rgba(52,211,153,.05); }
  .ksl-sm-row.is-sel { border-color: rgba(139,92,246,.5); background: rgba(139,92,246,.09); }
  .ksl-sm-row.is-off { border-color: transparent; background: transparent; opacity: .6; cursor: help; padding: 7px 10px; margin-bottom: 2px; }
  .ksl-sm-chk { width: 17px; height: 17px; flex: none; display: grid; place-items: center; border-radius: 5px; border: 1.5px solid var(--fg-4); color: #fff; transition: background .14s, border-color .14s; }
  .ksl-sm-chk.on, .ksl-sm-chk.mixed { background: var(--accent); border-color: var(--accent); }
  .ksl-sm-av { width: 32px; height: 32px; flex: none; border-radius: 50%; display: grid; place-items: center; font-size: 11px; font-weight: 700; color: #fff; }
  .ksl-sm-row.is-off .ksl-sm-av { width: 26px; height: 26px; font-size: 9.5px; filter: grayscale(1); }
  .ksl-sm-meta { flex: 1; min-width: 0; }
  .ksl-sm-name { font-size: 13px; font-weight: 600; color: var(--fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ksl-sm-st { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: var(--fg-3); margin-top: 2px; }
  .ksl-sm-st::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: .85; }
  .ksl-sm-row.is-running .ksl-sm-st { color: #6ee7b7; }
  .ksl-sm-row.is-off .ksl-sm-st { color: #f87171; }
  .ksl-sm-row.is-off .ksl-sm-name { font-size: 12.5px; color: var(--fg-2); }
  .ksl-sm-act, .ksl-sm-bulk {
    flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: 8px;
    border: 1px solid rgba(52,211,153,.45); background: rgba(52,211,153,.08); color: #6ee7b7; font-size: 12px; font-weight: 700; cursor: pointer;
    transition: background .15s, transform .15s;
  }
  .ksl-sm-act.is-stop, .ksl-sm-bulk.is-stop { border-color: rgba(248,113,113,.42); background: rgba(248,113,113,.07); color: #fca5a5; }
  .ksl-sm-act:hover:not(:disabled), .ksl-sm-bulk:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.12); }
  .ksl-sm-act:disabled, .ksl-sm-bulk:disabled { opacity: .35; cursor: default; }
  .ksl-sm-note { margin: 0 12px 10px; padding: 9px 11px; border-radius: 10px; background: rgba(139,92,246,.13); border: 1px solid rgba(139,92,246,.25); color: var(--accent-3); font-size: 12px; line-height: 1.45; flex-shrink: 0; }
  .ksl-sm-foot { display: flex; align-items: center; gap: 8px; padding: 12px 14px; border-top: 1px solid var(--line-soft); background: rgba(0,0,0,.18); flex-shrink: 0; }
  .ksl-sm-cnt { margin-right: auto; font-size: 11.5px; color: var(--fg-3); }
  .ksl-icon-btn:active { transform: scale(.94); }
  .ksl-icon-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-icon-btn svg { width: 15px; height: 15px; }

  .ksl-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 11px; }
  .ksl-chips[hidden] { display: none; }
  .ksl-chip {
    font: 600 11px/1 system-ui,sans-serif; border-radius: 20px; padding: 6px 10px; cursor: pointer;
    border: 1px solid var(--line); background: var(--surface-2); color: var(--fg-3);
    display: inline-flex; align-items: center; gap: 5px;
    transition: transform .15s var(--ease), background .15s, border-color .15s, color .15s;
  }
  .ksl-chip:hover { transform: translateY(-1px); color: var(--fg); }
  .ksl-chip:active { transform: scale(.96); }
  .ksl-chip:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-chip .ksl-dot { width: 8px; height: 8px; border-radius: 50%; }
  .ksl-chip.is-on { background: rgba(139,92,246,.16); border-color: rgba(139,92,246,.5); color: var(--accent-3); }
  .ksl-chip.sev-on-h { background: var(--sev-h-bg); border-color: var(--sev-h-fg); color: var(--sev-h-fg); }
  .ksl-chip.sev-on-m { background: var(--sev-m-bg); border-color: var(--sev-m-fg); color: var(--sev-m-fg); }
  .ksl-chip.sev-on-l { background: var(--sev-l-bg); border-color: var(--sev-l-fg); color: var(--sev-l-fg); }
  .ksl-chips-label {
    font: 700 9.5px/1 var(--mono); letter-spacing: .08em; text-transform: uppercase;
    color: var(--fg-4); align-self: center; margin-right: 2px;
  }

  .ksl-list { flex: 1; overflow-y: auto; padding: 12px 14px 22px; display: flex; flex-direction: column; gap: 10px; }
  .ksl-list::-webkit-scrollbar { width: 9px; }
  .ksl-list::-webkit-scrollbar-thumb { background: var(--line); border-radius: 6px; border: 2px solid var(--surface); }

  /* ── empty / reviewing state ── */
  .ksl-empty { color: var(--fg-4); font-size: 13px; text-align: center; padding: 40px 18px; line-height: 1.5; }
  .ksl-empty .ksl-empty-title { color: var(--fg-2); font-size: 14px; font-weight: 600; margin-bottom: 6px; }
  /* Page group header: findings stay grouped under the page they were found on. Styled as a section divider, not a card,
     so it never competes with the finding rows. Opaque (--surface) because it is sticky — rows must not show through. */
  .ksl-pagegroup {
    position: sticky; top: -12px; z-index: 2; display: flex; align-items: center; gap: 8px;
    margin: 4px -14px 0; padding: 7px 14px 6px;
    background: var(--surface); border-bottom: 1px solid var(--line-soft);
    font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase;
  }
  .ksl-pagegroup:first-child { margin-top: -4px; }
  .ksl-pagegroup-name { color: var(--fg-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ksl-pagegroup-count {
    flex: none; min-width: 16px; padding: 1px 6px; border-radius: 999px;
    background: var(--surface-3); color: var(--fg-2); text-align: center; letter-spacing: 0;
  }
  .ksl-pagegroup-here {
    flex: none; margin-left: auto; color: var(--accent-3); font-weight: 600;
    text-transform: none; letter-spacing: 0; opacity: .85;
  }
  .ksl-pagegroup.is-current .ksl-pagegroup-name { color: var(--accent-3); }
  .ksl-shimmer {
    display: inline-block; margin-top: 12px; height: 8px; width: 70%; border-radius: 6px;
    background: linear-gradient(90deg, var(--surface-2) 0%, var(--surface-3) 40%, var(--accent-glow) 50%, var(--surface-3) 60%, var(--surface-2) 100%);
    background-size: 200% 100%; animation: ksl-shimmer 1.4s linear infinite;
  }
  @keyframes ksl-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

  /* ── severity pill ── */
  .ksl-sev {
    display: inline-block; font: 700 9px/1 var(--mono); letter-spacing: .05em; text-transform: uppercase;
    padding: 3px 6px; border-radius: 5px; flex-shrink: 0;
  }
  .ksl-sev.h { background: var(--sev-h-bg); color: var(--sev-h-fg); }
  .ksl-sev.m { background: var(--sev-m-bg); color: var(--sev-m-fg); }
  .ksl-sev.l { background: var(--sev-l-bg); color: var(--sev-l-fg); }

  /* ── finding row ── */
  .ksl-row {
    position: relative; border: 1px solid var(--line-soft); border-left-width: 3px;
    border-radius: 12px; background: var(--surface-2); padding: 12px 13px 11px;
    text-align: left; width: 100%; display: block;
    transition: transform .15s var(--ease), background .15s, box-shadow .15s;
  }
  .ksl-row:hover { transform: translateY(-2px) scale(1.012); background: var(--surface-3); box-shadow: 0 12px 30px -12px rgba(0,0,0,.7); }
  .ksl-row .ksl-r-head { display: flex; align-items: center; gap: 9px; margin-bottom: 8px; }
  .ksl-r-name { font: 700 9.5px/1 var(--mono); letter-spacing: .09em; text-transform: uppercase;
    color: var(--fg-2); flex: 1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .ksl-r-sent { font: 600 10px/1 system-ui,sans-serif; color: var(--fg-4); text-transform: capitalize; white-space: nowrap; }
  .ksl-r-obs { font-size: 13px; line-height: 1.5; color: var(--fg-2);
    display: -webkit-box; -webkit-line-clamp: 4; line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
  .ksl-row.is-expanded .ksl-r-obs { -webkit-line-clamp: unset; line-clamp: unset; overflow: visible; }
  .ksl-r-expand { font: 600 11px/1 system-ui,sans-serif; color: var(--accent-3); margin-top: 6px;
    background: none; border: 0; padding: 2px 0; cursor: pointer; display: none; }
  .ksl-row.is-clamped .ksl-r-expand { display: inline-block; }
  .ksl-r-expand:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-r-actions { display: flex; gap: 7px; margin-top: 11px; flex-wrap: wrap; }
  .ksl-r-act {
    font: 600 11px/1 system-ui,sans-serif; border-radius: 7px; padding: 6px 9px; cursor: pointer;
    display: inline-flex; align-items: center; gap: 5px;
    transition: transform .15s var(--ease), background .15s, border-color .15s, color .15s;
  }
  .ksl-r-act:hover { transform: translateY(-1px); }
  .ksl-r-act:active { transform: scale(.96); }
  .ksl-r-act:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ksl-r-act svg { width: 12px; height: 12px; }
  .ksl-r-act.track { background: rgba(139,92,246,.18); border: 1px solid rgba(139,92,246,.38); color: var(--accent-3); }
  .ksl-r-act.track:hover { background: rgba(139,92,246,.32); border-color: rgba(139,92,246,.6); }
  .ksl-r-act.jump { background: transparent; border: 1px solid var(--line); color: var(--fg-2); }
  .ksl-r-act.jump:hover { background: rgba(255,255,255,.06); border-color: #5a5248; color: var(--fg); }
  .ksl-r-act.dismiss { background: transparent; border: 1px solid var(--line); color: var(--fg-4); margin-left: auto; }
  .ksl-r-act.dismiss:hover { background: rgba(255,255,255,.06); color: var(--fg-2); }
  .ksl-row.is-removing { opacity: 0; transform: translateX(18px) scale(.96); pointer-events: none;
    transition: opacity .28s ease, transform .28s var(--ease); }

  @media (max-width:480px) {
    .ksl-panel { right: 12px; bottom: 12px; width: calc(100vw - 24px); }
    .ksl-launch-group { right: 12px; bottom: 12px; }
  }
  @media (prefers-reduced-motion:reduce) {
    .ksl-panel.is-open,.ksl-row,.ksl-shimmer,.ksl-launcher.is-reviewing .ksl-pill-txt::after,.ksl-status-dot { animation: none !important; }
    .ksl-panel, .ksl-row, .ksl-pill, .ksl-chip, .ksl-r-act, .ksl-icon-btn { transition: none !important; }
  }
`, ow = `
  /* ── Halo box — TRANSIENT highlight drawn around a flagged element on "Jump to" ── */
  .klav-halo {
    position: fixed;
    pointer-events: none;
    border-radius: 8px;
    z-index: 2147483640;
    border-width: 2px;
    border-style: solid;
    animation: klav-halo-in .38s cubic-bezier(.34,1.36,.64,1) both,
               klav-halo-pulse 2.4s ease-in-out .4s infinite;
    transition: opacity .18s ease, transform .18s ease;
  }
  @keyframes klav-halo-in {
    from { transform: scale(.84); opacity: 0; }
    to   { transform: scale(1);   opacity: 1; }
  }
  @keyframes klav-halo-pulse {
    0%,100% { opacity: .75; }
    50%     { opacity: 1; }
  }
  @media (prefers-reduced-motion:reduce) {
    .klav-halo { animation: none !important; opacity: 1; transform: none; }
  }
`;
function Wd(e, t) {
  const r = e.replace("#", ""), n = (c) => parseInt(c, 16), [i, o, s] = r.length === 3 ? [n(r[0] + r[0]), n(r[1] + r[1]), n(r[2] + r[2])] : [n(r.slice(0, 2)), n(r.slice(2, 4)), n(r.slice(4, 6))];
  return `rgba(${i},${o},${s},${t})`;
}
function sw(e) {
  if (e.suggestedBug) return !0;
  const t = String(e.priority ?? "").trim().toLowerCase();
  if (t && t !== "none") return !0;
  const r = String(e.sentiment ?? "").trim().toLowerCase();
  return r ? !(/* @__PURE__ */ new Set(["positive", "satisfied", "delighted", "neutral", "none"])).has(r) : !1;
}
function Ya() {
  var e, t;
  try {
    return ((t = (e = window.matchMedia) == null ? void 0 : e.call(window, "(prefers-reduced-motion: reduce)")) == null ? void 0 : t.matches) ?? !1;
  } catch {
    return !1;
  }
}
function aw(e) {
  return new Promise((t) => setTimeout(t, e));
}
function jn(e) {
  const t = String(e.priority ?? "").trim().toLowerCase();
  return t === "high" || t === "critical" || t === "urgent" ? "HIGH" : t === "medium" || t === "med" ? "MED" : t === "low" ? "LOW" : e.suggestedBug ? "HIGH" : null;
}
const $h = { HIGH: "h", MED: "m", LOW: "l" }, Hd = { HIGH: 0, MED: 1, LOW: 2 };
function lw(e) {
  if (!e) return !1;
  if (e === jt || e === zt || e.id === Oh || e.id === Ih || e.id === "klavity-widget-host") return !0;
  const t = e.classList;
  return !!t && t.contains("klav-halo");
}
function cw(e) {
  const t = [];
  for (const r of [jt, zt])
    r && (t.push({ el: r, vis: r.style.visibility }), r.style.visibility = "hidden");
  try {
    return e();
  } finally {
    for (const { el: r, vis: n } of t) r.style.visibility = n;
  }
}
function zh(e) {
  const t = e.targetViewport;
  return {
    scrollX: Number.isFinite(t == null ? void 0 : t.scrollX) ? Number(t.scrollX) : window.scrollX,
    scrollY: Number.isFinite(t == null ? void 0 : t.scrollY) ? Number(t.scrollY) : window.scrollY,
    width: Math.max(1, Number.isFinite(t == null ? void 0 : t.width) ? Number(t.width) : window.innerWidth),
    height: Math.max(1, Number.isFinite(t == null ? void 0 : t.height) ? Number(t.height) : window.innerHeight)
  };
}
function Dh(e, t) {
  return new DOMRect(
    t.scrollX + e.x * t.width,
    t.scrollY + e.y * t.height,
    Math.max(1, e.w * t.width),
    Math.max(1, e.h * t.height)
  );
}
function jd(e) {
  return Math.max(0, e.width) * Math.max(0, e.height);
}
function uw(e, t) {
  const r = Math.max(e.left, t.left), n = Math.min(e.right, t.right), i = Math.max(e.top, t.top), o = Math.min(e.bottom, t.bottom);
  return Math.max(0, n - r) * Math.max(0, o - i);
}
function dw(e) {
  return new DOMRect(e.left + window.scrollX, e.top + window.scrollY, e.width, e.height);
}
function Fh(e) {
  if (!e || !(e instanceof HTMLElement) || e === document.body || e === document.documentElement || lw(e)) return !1;
  const t = e.getBoundingClientRect();
  if (t.width < 8 || t.height < 8) return !1;
  try {
    const r = getComputedStyle(e);
    if (r.display === "none" || r.visibility === "hidden" || Number(r.opacity) === 0) return !1;
  } catch {
  }
  return !0;
}
function pw(e, t) {
  return cw(() => {
    const r = /* @__PURE__ */ new Set(), n = [], i = (s) => {
      let c = s;
      for (; c && c !== document.body && c !== document.documentElement; )
        !r.has(c) && Fh(c) && (r.add(c), n.push(c)), c = c.parentElement;
    }, o = typeof document.elementsFromPoint == "function" ? document.elementsFromPoint(e, t) : [document.elementFromPoint(e, t)].filter(Boolean);
    for (const s of o) i(s);
    return n;
  });
}
function hw(e, t) {
  const r = zh(t), n = Dh(e, r), i = Math.max(2, Math.min(window.innerWidth - 2, n.left + n.width / 2 - window.scrollX)), o = Math.max(2, Math.min(window.innerHeight - 2, n.top + n.height / 2 - window.scrollY)), s = pw(i, o);
  if (!s.length) return null;
  const c = Math.max(1, jd(n));
  let l = null, u = -1 / 0;
  for (const a of s) {
    const h = dw(a.getBoundingClientRect()), d = uw(h, n);
    if (d <= 0) continue;
    const p = Math.max(1, jd(h)), g = d / c, f = Math.max(0, (p - d) / p), y = a.tagName.toLowerCase(), C = /^(button|a|input|textarea|select|label|section|article|nav|header|footer|main|form)$/.test(y) ? 0.18 : 0, w = p > window.innerWidth * window.innerHeight * 0.92 ? 0.8 : 0, v = g - f * 0.35 + C - w;
    v > u && (l = a, u = v);
  }
  return l ?? s[0] ?? null;
}
async function fw(e, t) {
  if (e >= window.scrollX + 80 && e <= window.scrollX + window.innerWidth - 80 && t >= window.scrollY + 80 && t <= window.scrollY + window.innerHeight - 80) return;
  const i = Math.max(0, document.documentElement.scrollHeight - window.innerHeight), o = Math.max(0, document.documentElement.scrollWidth - window.innerWidth), s = Math.max(0, Math.min(i, t - window.innerHeight * 0.38)), c = Math.max(0, Math.min(o, e - window.innerWidth * 0.45));
  try {
    window.scrollTo({ top: s, left: c, behavior: Ya() ? "auto" : "smooth" });
  } catch {
    window.scrollTo(c, s);
  }
  await aw(Ya() ? 80 : 520);
}
const mw = /* @__PURE__ */ new Set([
  "about",
  "after",
  "again",
  "also",
  "because",
  "being",
  "button",
  "clear",
  "could",
  "easy",
  "element",
  "feels",
  "from",
  "have",
  "into",
  "just",
  "like",
  "more",
  "page",
  "section",
  "that",
  "the",
  "their",
  "there",
  "this",
  "with",
  "would",
  "where",
  "while",
  "your"
]);
function gw(e) {
  const t = /* @__PURE__ */ new Set();
  return String(e || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((r) => r.length < 4 || mw.has(r) || t.has(r) ? !1 : (t.add(r), !0));
}
function yw(e) {
  const t = gw(e.text);
  if (!t.length) return null;
  const r = [
    "button",
    "a",
    "input",
    "textarea",
    "select",
    "label",
    "h1",
    "h2",
    "h3",
    "h4",
    "p",
    "li",
    "nav",
    "header",
    "footer",
    "main",
    "section",
    "article",
    "form",
    "[role]",
    "[aria-label]",
    "[data-testid]",
    "div"
  ].join(",");
  let n = null, i = 0;
  const o = Array.from(document.querySelectorAll(r)).slice(0, 700);
  for (const s of o) {
    if (!Fh(s)) continue;
    const c = s.getBoundingClientRect(), l = [
      s.textContent || "",
      s.getAttribute("aria-label") || "",
      s.getAttribute("title") || "",
      s.getAttribute("placeholder") || "",
      s.getAttribute("data-testid") || "",
      s.id || "",
      typeof s.className == "string" ? s.className : ""
    ].join(" ").toLowerCase();
    if (!l.trim()) continue;
    const u = t.reduce((f, y) => f + (l.includes(y) ? 1 : 0), 0);
    if (!u) continue;
    const a = s.tagName.toLowerCase(), h = /^(button|a|input|textarea|select|label|h1|h2|h3|section|article|nav|header|footer|main|form)$/.test(a) ? 0.6 : 0, p = Math.max(1, c.width * c.height) > window.innerWidth * window.innerHeight * 0.85 ? 1.1 : 0, g = u / t.length + h - p;
    g > i && (n = s, i = g);
  }
  return n;
}
async function bw(e, t = {}) {
  if (e.region) {
    const r = zh(e), n = Dh(e.region, r);
    t.scroll !== !1 && await fw(n.left + n.width / 2, n.top + n.height / 2);
    const i = hw(e.region, e);
    if (i) return i;
  }
  return yw(e);
}
function kw() {
  if (zt && un) return un;
  zt = document.createElement("div"), zt.id = Ih, zt.setAttribute("data-klavity-ui", "sims-live"), zt.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;", un = zt.attachShadow({ mode: "open" }), ik(un);
  const e = document.createElement("style");
  return e.textContent = iw, un.appendChild(e), document.body.appendChild(zt), un;
}
function Uh() {
  if (jt) return jt;
  if (!document.getElementById(qd)) {
    const e = document.createElement("style");
    e.id = qd, e.textContent = ow, document.head.appendChild(e);
  }
  return jt = document.createElement("div"), jt.id = Oh, jt.setAttribute("data-klavity-ui", "sims-live-overlay"), jt.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;z-index:2147483640;pointer-events:none;overflow:visible;", document.body.appendChild(jt), jt;
}
function Bh(e, t) {
  return rk({
    name: e.name,
    initials: e.initials,
    photoUrl: e.photoUrl,
    color: e.accent,
    animate: !1,
    legs: !0,
    size: t
  });
}
function qh() {
  fn && (fn.textContent = "", [...jr].slice(0, 3).forEach((e) => {
    const t = Hr.get(e);
    t && fn.appendChild(Bh(t, 26));
  }));
}
function vw(e, t = {}) {
  if (!(typeof document > "u")) {
    if (!zt || !zt.isConnected) {
      Wh(e.map((r) => r.id), e, t);
      return;
    }
    t.onClose && (Mt = t.onClose), t.simControls && (Yr = t.simControls);
    for (const r of e.slice(0, 8))
      Hr.has(r.id) || Hr.set(r.id, { simId: r.id, accent: r.accent || "#6366f1", initials: r.initials || r.name.slice(0, 2).toUpperCase(), name: r.name, photoUrl: r.photoUrl });
    jr = new Set(e.slice(0, 8).map((r) => r.id)), qh(), wn(), ur && yn();
  }
}
function wo() {
  var e;
  Xe(Yt), Yt = null, yr.clear(), br = "", (e = wt == null ? void 0 : wt.querySelector(".ksl-sims-btn")) == null || e.setAttribute("aria-expanded", "false");
}
function ww(e) {
  if (Yt) {
    wo();
    return;
  }
  !wt || !Yr || (Yt = document.createElement("div"), Yt.className = "ksl-simmenu", Yt.setAttribute("role", "dialog"), Yt.setAttribute("aria-label", "Run or stop Sims"), wt.appendChild(Yt), e.setAttribute("aria-expanded", "true"), gr = [], qr(!0), Yr.list().then((t) => {
    gr = t, qr();
  }).catch((t) => {
    br = (t == null ? void 0 : t.message) || "Couldn't load your Sims.", qr();
  }));
}
function xw(e) {
  const t = document.createElement("div"), r = yr.has(e.id);
  t.className = "ksl-sm-row" + (e.active ? e.running ? " is-running" : "" : " is-off") + (r ? " is-sel" : ""), t.dataset.simId = e.id;
  const n = document.createElement("span");
  n.className = "ksl-sm-av", n.style.background = Sw(e.accent) || "#6366f1", n.textContent = (e.initials || e.name.slice(0, 2)).slice(0, 2).toUpperCase();
  const i = document.createElement("div");
  i.className = "ksl-sm-meta";
  const o = document.createElement("div");
  o.className = "ksl-sm-name", o.textContent = e.name;
  const s = document.createElement("div");
  if (s.className = "ksl-sm-st", s.textContent = e.active ? e.running ? "Running" : "Not running" : "Deactivated", s.dataset.kind = "run", i.append(o, s), !e.active) {
    t.setAttribute("aria-disabled", "true"), t.tabIndex = 0;
    const a = () => {
      br = `${e.name} is deactivated. Activate this Sim on the Sims tab to run it.`, qr();
    };
    return t.addEventListener("click", a), t.addEventListener("keydown", (h) => {
      (h.key === " " || h.key === "Enter") && (h.preventDefault(), a());
    }), t.append(n, i), t;
  }
  const c = document.createElement("span");
  c.className = "ksl-sm-chk" + (r ? " on" : ""), c.innerHTML = r ? te("check", { size: 11 }) : "", t.setAttribute("role", "checkbox"), t.setAttribute("aria-checked", String(r)), t.tabIndex = 0;
  const l = () => {
    Hn || (r ? yr.delete(e.id) : yr.add(e.id), br = "", qr());
  };
  t.addEventListener("click", l), t.addEventListener("keydown", (a) => {
    a.target === t && (a.key === " " || a.key === "Enter") && (a.preventDefault(), l());
  });
  const u = document.createElement("button");
  return u.type = "button", u.className = "ksl-sm-act" + (e.running ? " is-stop" : ""), u.dataset.action = e.running ? "stop" : "run", u.disabled = Hn, u.setAttribute("aria-label", `${e.running ? "Stop" : "Run"} ${e.name}`), u.innerHTML = te(e.running ? "square" : "play", { size: 11 }) + `<span>${e.running ? "Stop" : "Run"}</span>`, u.addEventListener("click", (a) => {
    a.stopPropagation(), Va(e.running ? "stop" : "run", [e.id]);
  }), u.addEventListener("keydown", (a) => a.stopPropagation()), t.append(c, n, i, u), t;
}
function qr(e = !1) {
  var E;
  const t = Yt;
  if (!t) return;
  const r = ((E = t.querySelector(".ksl-sm-list")) == null ? void 0 : E.scrollTop) ?? 0;
  t.textContent = "";
  const n = gr.filter((A) => A.active), i = n.filter((A) => A.running), o = n.filter((A) => !A.running), s = gr.filter((A) => !A.active), c = document.createElement("div");
  c.className = "ksl-sm-head";
  const l = document.createElement("button");
  l.type = "button", l.className = "ksl-sm-back", l.setAttribute("aria-label", "Back to findings"), l.title = "Back to findings", l.innerHTML = te("chevron-left", { size: 16 }), l.addEventListener("click", () => wo());
  const u = document.createElement("div");
  u.className = "ksl-sm-titles";
  const a = document.createElement("div");
  a.className = "ksl-sm-title", a.textContent = "Sims on this page";
  const h = document.createElement("div");
  h.className = "ksl-sm-sub", h.textContent = e ? "Loading…" : n.length ? `${i.length} of ${n.length} running` : "No activated Sims yet", u.append(a, h);
  const d = document.createElement("span");
  d.className = "ksl-head-btns";
  const p = document.createElement("button");
  if (p.type = "button", p.className = "ksl-icon-btn ksl-sm-min", p.title = "Minimize", p.setAttribute("aria-label", "Minimize Sims feedback panel"), p.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>', p.addEventListener("click", () => {
    wo(), lo();
  }), d.appendChild(p), Mt) {
    const A = document.createElement("button");
    A.type = "button", A.className = "ksl-icon-btn ksl-close-btn ksl-sm-close", A.title = "Close and stop all Sims", A.setAttribute("aria-label", "Close Sims feedback and stop all Sims"), A.innerHTML = te("x", { size: 15 }), A.addEventListener("click", () => {
      try {
        Mt == null || Mt();
      } catch {
      }
    }), d.appendChild(A);
  }
  c.append(l, u, d), t.appendChild(c);
  const g = document.createElement("div");
  if (g.className = "ksl-sm-list", e) g.innerHTML = '<div class="ksl-sm-empty">Loading Sims…</div>';
  else if (!gr.length) g.innerHTML = '<div class="ksl-sm-empty">No Sims in this project yet.</div>';
  else {
    if (n.length > 1) {
      const O = n.filter((Pe) => yr.has(Pe.id)).length, D = O === n.length, $ = document.createElement("div");
      $.className = "ksl-sm-all", $.setAttribute("role", "checkbox"), $.setAttribute("aria-checked", D ? "true" : O ? "mixed" : "false"), $.tabIndex = 0;
      const re = document.createElement("span");
      re.className = "ksl-sm-chk" + (D ? " on" : O ? " mixed" : ""), re.innerHTML = D ? te("check", { size: 11 }) : O ? '<span style="width:8px;height:2px;background:#fff;border-radius:2px"></span>' : "";
      const W = document.createElement("span");
      W.textContent = "Select all", $.append(re, W);
      const P = () => {
        Hn || (n.forEach((Pe) => D ? yr.delete(Pe.id) : yr.add(Pe.id)), br = "", qr());
      };
      $.addEventListener("click", P), $.addEventListener("keydown", (Pe) => {
        (Pe.key === " " || Pe.key === "Enter") && (Pe.preventDefault(), P());
      }), g.appendChild($);
    }
    const A = (O, D, $) => {
      if (!D.length) return;
      const re = document.createElement("div");
      if (re.className = "ksl-sm-group", re.textContent = `${O} · ${D.length}`, g.appendChild(re), $) {
        const W = document.createElement("div");
        W.className = "ksl-sm-group-note", W.textContent = $, g.appendChild(W);
      }
      for (const W of D) g.appendChild(xw(W));
    };
    A("Running", i), A("Not running", o), A("Deactivated", s, "Activate these on the Sims tab to run them here.");
  }
  if (t.appendChild(g), g.scrollTop = r, br) {
    const A = document.createElement("div");
    A.className = "ksl-sm-note", A.setAttribute("role", "status"), A.textContent = br, t.appendChild(A);
  }
  const f = n.filter((A) => yr.has(A.id)), y = f.filter((A) => !A.running).map((A) => A.id), C = f.filter((A) => A.running).map((A) => A.id), w = document.createElement("div");
  w.className = "ksl-sm-foot";
  const v = document.createElement("span");
  v.className = "ksl-sm-cnt", v.textContent = f.length ? `${f.length} selected` : "Tick Sims to run or stop several";
  const T = document.createElement("button");
  T.type = "button", T.className = "ksl-sm-bulk", T.dataset.action = "run-selected", T.disabled = Hn || !y.length, T.innerHTML = te("play", { size: 11 }) + `<span>Run${y.length ? " " + y.length : ""}</span>`, T.addEventListener("click", () => void Va("run", y));
  const S = document.createElement("button");
  S.type = "button", S.className = "ksl-sm-bulk is-stop", S.dataset.action = "stop-selected", S.disabled = Hn || !C.length, S.innerHTML = te("square", { size: 11 }) + `<span>Stop${C.length ? " " + C.length : ""}</span>`, S.addEventListener("click", () => void Va("stop", C)), w.append(v, T, S), t.appendChild(w);
}
let Ia = Promise.resolve(), io = 0;
async function Va(e, t) {
  if (!Yr || !t.length) return;
  const r = Yr, n = new Set(t);
  gr = gr.map((o) => o.active && n.has(o.id) ? { ...o, running: e === "run" } : o);
  for (const o of t) yr.delete(o);
  const i = t.length;
  br = e === "run" ? `${i === 1 ? "Sim is" : `${i} Sims are`} running.` : `${i === 1 ? "Sim" : `${i} Sims`} stopped. Reported issues stay here and in Sim Reports.`, qr(), io++, Ia = Ia.then(async () => {
    try {
      const o = await (e === "run" ? r.run(t) : r.stop(t));
      io--, io || (gr = o);
    } catch (o) {
      io--, br = (o == null ? void 0 : o.message) || "Couldn't update the Sims — please try again.";
      try {
        gr = await r.list();
      } catch {
      }
    }
    Yt && Yt.isConnected && qr();
  }), await Ia;
}
function Sw(e) {
  return /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(String(e || "")) ? String(e) : null;
}
function Wh(e, t = [], r = {}) {
  if (typeof document > "u") return;
  Xa(), Mt = r.onClose ?? null, Yr = r.simControls ?? null;
  const n = kw();
  Uh(), Fn = new AbortController();
  const i = e === "all" ? t : t.filter((d) => e.includes(d.id));
  if (!i.length) {
    console.warn("[KlavitySims] deploy(): no matching Sims — panel not mounted."), Xa();
    return;
  }
  i.slice(0, 8).forEach((d) => {
    const p = d.accent || "#6366f1", g = d.initials || d.name.slice(0, 2).toUpperCase();
    Hr.set(d.id, { simId: d.id, accent: p, initials: g, name: d.name, photoUrl: d.photoUrl });
  });
  const o = document.createElement("div");
  o.className = "ksl-root", n.appendChild(o), Vt = document.createElement("div"), Vt.className = "ksl-sr", Vt.id = "ksl-announcer", Vt.setAttribute("aria-live", "polite"), Vt.setAttribute("aria-atomic", "true"), o.appendChild(Vt), ut = document.createElement("button"), ut.type = "button", ut.className = "ksl-launcher", ut.setAttribute("aria-label", "Open Sims feedback panel"), ut.addEventListener("click", () => Mw());
  const s = document.createElement("span");
  s.className = "ksl-pill", fn = document.createElement("span"), fn.className = "ksl-pill-avatars", Er = document.createElement("span"), Er.className = "ksl-pill-txt", s.append(fn, Er), Br = document.createElement("span"), Br.className = "ksl-pill-badge", Br.hidden = !0, ut.append(s, Br);
  const c = document.createElement("div");
  if (c.className = "ksl-launch-group", c.appendChild(ut), Mt) {
    const d = document.createElement("button");
    d.type = "button", d.className = "ksl-stop-all", d.title = "Stop all Sims", d.setAttribute("aria-label", "Stop all Sims"), d.textContent = "Stop", d.addEventListener("click", (p) => {
      p.stopPropagation();
      try {
        Mt == null || Mt();
      } catch {
      }
    }), c.appendChild(d);
  }
  o.appendChild(c), jr = new Set(i.slice(0, 8).map((d) => d.id)), qh(), wt = document.createElement("section"), wt.className = "ksl-panel", wt.setAttribute("aria-label", "Sims feedback"), wt.setAttribute("role", "dialog");
  const l = document.createElement("div");
  l.className = "ksl-head";
  const u = document.createElement("div");
  u.className = "ksl-title-row";
  const a = document.createElement("div");
  a.className = "ksl-title", a.textContent = "Sims feedback";
  const h = document.createElement("button");
  if (h.type = "button", h.className = "ksl-icon-btn", h.title = "Minimize", h.setAttribute("aria-label", "Minimize Sims feedback panel"), Mt) {
    h.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>', h.addEventListener("click", () => lo());
    const d = document.createElement("button");
    d.type = "button", d.className = "ksl-icon-btn ksl-close-btn", d.title = "Close and stop all Sims", d.setAttribute("aria-label", "Close Sims feedback and stop all Sims"), d.innerHTML = te("x", { size: 15 }), d.addEventListener("click", () => {
      try {
        Mt == null || Mt();
      } catch {
      }
    });
    const p = document.createElement("span");
    if (p.className = "ksl-head-btns", Yr) {
      const g = document.createElement("button");
      g.type = "button", g.className = "ksl-sims-btn", g.setAttribute("aria-haspopup", "dialog"), g.setAttribute("aria-expanded", "false"), g.title = "Run or stop Sims", g.innerHTML = te("users", { size: 14 }) + "<span>Sims</span>", g.addEventListener("click", () => ww(g)), p.append(g);
    }
    p.append(h, d), u.append(a, p);
  } else
    h.innerHTML = te("x", { size: 15 }), h.addEventListener("click", () => lo()), u.append(a, h);
  mn = document.createElement("div"), mn.className = "ksl-count", ar = document.createElement("div"), ar.className = "ksl-status", ar.hidden = !0, ar.setAttribute("role", "status"), or = document.createElement("div"), or.className = "ksl-chips", l.append(u, mn, ar, or), sr = document.createElement("div"), sr.className = "ksl-list", sr.setAttribute("role", "list"), wt.append(l, sr), o.appendChild(wt), document.addEventListener("keydown", (d) => {
    if (d.key === "Escape" && Yt) {
      wo();
      return;
    }
    d.key === "Escape" && ur && lo();
  }, { signal: Fn.signal }), Ph(!0), wn();
}
function xl(e) {
  Ei = e, ut == null || ut.classList.toggle("is-reviewing", e), wn(), ur && yn();
}
function Sl() {
  const e = jr.size || Hr.size, t = e === 1 ? "Sim is" : "Sims are";
  switch (Cr) {
    case "analysing":
      return `${e === 1 ? "Sim is" : `${e} Sims are`} analysing this page…`;
    case "running":
      return `${t} running on this page…`;
    case "completed": {
      const r = Do - kl;
      return `Sim run completed · ${r ? `${r} new finding${r === 1 ? "" : "s"}` : "no new findings"}`;
    }
    case "failed":
      return "Sim run didn't finish — it will retry on the next change.";
    default:
      return "";
  }
}
function Ew(e) {
  e === "analysing" ? (dn === 0 && (kl = Do), dn++) : e === "completed" || e === "failed" ? (dn = Math.max(0, dn - 1), dn > 0 && (e = "running")) : e === null && (dn = 0), Cr = e, xl(e === "analysing" || e === "running"), Vt && e && (Vt.textContent = Sl());
}
function Cw() {
  if (!ar || (ar.hidden = !Cr, ar.className = "ksl-status" + (Cr ? ` is-${Cr}` : ""), ar.textContent = "", !Cr)) return;
  const e = document.createElement("span");
  e.className = "ksl-status-dot";
  const t = document.createElement("span");
  t.className = "ksl-status-txt", t.textContent = Sl(), ar.append(e, t);
}
function Mw() {
  !wt || !ut || (ur = !0, wt.classList.add("is-open"), ut.hidden = !0, ut.parentElement && (ut.parentElement.hidden = !0), yn());
}
function lo() {
  !wt || !ut || (ur = !1, wt.classList.remove("is-open"), ut.hidden = !1, ut.parentElement && (ut.parentElement.hidden = !1), wn());
}
function Hh() {
  const e = Array.from(er.values()), t = new Set(e.map((n) => n.entry.simId)), r = e.filter((n) => jn(n.obs) === "HIGH").length;
  return { total: e.length, sims: t.size, high: r };
}
function wn() {
  const e = Hh();
  if (Er)
    if (Cr === "analysing" || Cr === "running")
      Er.textContent = Sl();
    else if (Ei && e.total === 0)
      Er.innerHTML = "Your Sims are reviewing…";
    else if (e.total === 0) {
      const t = jr.size || Hr.size;
      Er.innerHTML = `${t} Sim${t === 1 ? " is" : "s are"} running on this page`;
    } else
      Er.innerHTML = `<b>${e.total}</b> finding${e.total === 1 ? "" : "s"} from your Sims`;
  Br && (Br.hidden = e.high === 0, Br.textContent = `${e.high} high`), Cw(), ur && jh(e);
}
function jh(e) {
  mn && (e.total === 0 ? mn.innerHTML = Ei ? "Your Sims are reviewing this page…" : "No findings yet — your Sims are watching." : mn.innerHTML = `<b>${e.total}</b> finding${e.total === 1 ? "" : "s"} from <b>${e.sims}</b> Sim${e.sims === 1 ? "" : "s"}` + (e.high > 0 ? ` · <span class="ksl-hi">${e.high} high</span>` : "")), Rw();
}
function Rw() {
  if (!or) return;
  const e = Array.from(er.values());
  if (or.hidden = e.length === 0, or.textContent = "", !e.length) return;
  const t = document.createElement("span");
  t.className = "ksl-chips-label", t.textContent = "Sim", or.appendChild(t);
  const r = /* @__PURE__ */ new Map();
  e.forEach((i) => {
    const o = r.get(i.entry.simId) ?? { entry: i.entry, n: 0 };
    o.n += 1, r.set(i.entry.simId, o);
  }), r.forEach(({ entry: i, n: o }) => {
    const s = document.createElement("button");
    s.type = "button", s.className = "ksl-chip" + (hn === i.simId ? " is-on" : ""), s.setAttribute("aria-pressed", String(hn === i.simId));
    const c = document.createElement("span");
    c.className = "ksl-dot", c.style.background = i.accent, s.append(c, document.createTextNode(`${i.initials} · ${o}`)), s.addEventListener("click", () => {
      hn = hn === i.simId ? null : i.simId, yn();
    }), or.appendChild(s);
  });
  const n = document.createElement("span");
  n.className = "ksl-chips-label", n.style.marginLeft = "6px", n.textContent = "Priority", or.appendChild(n), ["HIGH", "MED", "LOW"].forEach((i) => {
    const o = e.filter((l) => jn(l.obs) === i).length;
    if (!o) return;
    const s = document.createElement("button");
    s.type = "button";
    const c = Wn === i;
    s.className = "ksl-chip" + (c ? ` sev-on-${$h[i]}` : ""), s.setAttribute("aria-pressed", String(c)), s.textContent = `${i} · ${o}`, s.addEventListener("click", () => {
      Wn = Wn === i ? null : i, yn();
    }), or.appendChild(s);
  });
}
function Aw() {
  return Array.from(er.values()).filter((e) => !hn || e.entry.simId === hn).filter((e) => !Wn || jn(e.obs) === Wn).sort((e, t) => {
    const r = jn(e.obs), n = jn(t.obs), i = r ? Hd[r] : 3, o = n ? Hd[n] : 3;
    return i - o;
  });
}
function Tw(e) {
  const { entry: t, obs: r } = e, n = jn(r), i = document.createElement("div");
  i.className = "ksl-row", i.setAttribute("role", "listitem"), i.dataset.id = e.id, i.style.borderLeftColor = t.accent;
  const o = document.createElement("div");
  o.className = "ksl-r-head", o.appendChild(Bh(t, 26));
  const s = document.createElement("span");
  s.className = "ksl-r-name", s.style.color = t.accent, s.textContent = t.name, o.appendChild(s);
  const c = String(r.sentiment ?? "").trim();
  if (c) {
    const g = document.createElement("span");
    g.className = "ksl-r-sent", g.textContent = c, o.appendChild(g);
  }
  if (n) {
    const g = document.createElement("span");
    g.className = `ksl-sev ${$h[n]}`, g.setAttribute("aria-label", `Priority: ${n}`), g.textContent = n, o.appendChild(g);
  }
  i.appendChild(o);
  const l = document.createElement("div");
  l.className = "ksl-r-obs", l.textContent = r.text || "", i.appendChild(l);
  const u = document.createElement("button");
  u.type = "button", u.className = "ksl-r-expand", u.textContent = "Show more", u.addEventListener("click", () => {
    const g = i.classList.toggle("is-expanded");
    u.textContent = g ? "Show less" : "Show more";
  }), i.appendChild(u);
  const a = document.createElement("div");
  a.className = "ksl-r-actions";
  const h = document.createElement("button");
  h.type = "button", h.className = "ksl-r-act track", h.innerHTML = te("bug", { size: 12 }) + " Track as Bug", h.setAttribute("aria-label", `Track feedback from ${t.name} as a bug`), h.addEventListener("click", () => {
    var g;
    (g = co.onTriage) == null || g.call(co, r, t.name), Yd(e.id);
  });
  const d = document.createElement("button");
  d.type = "button", d.className = "ksl-r-act jump", d.innerHTML = te("map-pin", { size: 12 }) + " Jump to on page", d.setAttribute("aria-label", `Jump to where ${t.name} flagged this`), d.addEventListener("click", () => {
    _w(e.id);
  });
  const p = document.createElement("button");
  return p.type = "button", p.className = "ksl-r-act dismiss", p.textContent = "Dismiss", p.setAttribute("aria-label", `Dismiss feedback from ${t.name}`), p.addEventListener("click", () => {
    Yd(e.id);
  }), a.append(h, d, p), i.appendChild(a), i;
}
function Lw(e) {
  e.querySelectorAll(".ksl-row").forEach((t) => {
    const r = t.querySelector(".ksl-r-obs");
    r && r.scrollHeight - r.clientHeight > 4 && t.classList.add("is-clamped");
  });
}
function yn() {
  if (!sr || !ur) {
    wn();
    return;
  }
  const e = Hh();
  jh(e);
  const t = Aw();
  if (sr.textContent = "", !t.length) {
    const c = document.createElement("div");
    c.className = "ksl-empty";
    const l = er.size > 0;
    if (Ei && !l) {
      const u = document.createElement("div");
      u.className = "ksl-empty-title", u.textContent = "Your Sims are reviewing this page…";
      const a = document.createElement("div");
      a.textContent = "Findings will appear here as they spot things.";
      const h = document.createElement("div");
      h.className = "ksl-shimmer", c.append(u, a, h);
    } else if (l)
      c.textContent = "No findings match these filters.";
    else {
      const u = document.createElement("div");
      u.className = "ksl-empty-title", u.textContent = "No findings yet";
      const a = document.createElement("div");
      a.textContent = "Your Sims are watching this page as a first-time customer would.", c.append(u, a);
    }
    sr.appendChild(c), er.forEach((u) => {
      u.rowEl = null;
    });
    return;
  }
  const r = [], n = /* @__PURE__ */ new Map();
  for (const c of t) {
    let l = n.get(c.page);
    l || (l = { page: c.page, label: c.pageLabel, items: [] }, n.set(c.page, l), r.push(l)), l.items.push(c);
  }
  const i = Xn(typeof location < "u" ? location.href : ""), o = r.length > 1;
  for (const c of r) {
    if (o || c.page !== i) {
      const l = document.createElement("div");
      l.className = "ksl-pagegroup" + (c.page === i ? " is-current" : ""), l.setAttribute("role", "presentation");
      const u = document.createElement("span");
      u.className = "ksl-pagegroup-name", u.textContent = c.label, u.title = c.page;
      const a = document.createElement("span");
      if (a.className = "ksl-pagegroup-count", a.textContent = String(c.items.length), l.append(u, a), c.page === i) {
        const h = document.createElement("span");
        h.className = "ksl-pagegroup-here", h.textContent = "this page", l.appendChild(h);
      }
      sr.appendChild(l);
    }
    for (const l of c.items) {
      const u = Tw(l);
      l.rowEl = u, sr.appendChild(u);
    }
  }
  const s = new Set(t.map((c) => c.id));
  er.forEach((c) => {
    s.has(c.id) || (c.rowEl = null);
  }), Lw(sr);
}
function Ka() {
  Un == null || Un(), Un = null;
}
async function _w(e) {
  const t = er.get(e);
  if (!t) return;
  const r = await bw(t.obs, { scroll: !0 });
  !r || !jt || Iw(r, t.entry.accent);
}
function Iw(e, t) {
  Ka();
  const r = Uh(), n = document.createElement("div");
  n.className = "klav-halo", n.style.borderColor = t, n.style.boxShadow = `0 0 0 4px ${Wd(t, 0.16)},0 0 24px ${Wd(t, 0.2)}`, r.appendChild(n);
  const i = new AbortController(), o = () => {
    const u = e.getBoundingClientRect(), a = u.width > 0 && u.height > 0 && u.bottom > 0 && u.right > 0 && u.top < window.innerHeight && u.left < window.innerWidth;
    n.style.display = a ? "" : "none", a && (n.style.left = `${u.left - 5}px`, n.style.top = `${u.top - 5}px`, n.style.width = `${u.width + 10}px`, n.style.height = `${u.height + 10}px`);
  }, s = () => requestAnimationFrame(o);
  o(), window.addEventListener("scroll", s, { passive: !0, signal: i.signal }), window.addEventListener("resize", s, { signal: i.signal });
  const c = setTimeout(() => {
    n.style.opacity = "0", n.style.transition = "opacity .3s ease", setTimeout(() => {
      Un === l && Ka();
    }, 320);
  }, 3200), l = () => {
    clearTimeout(c), i.abort(), Xe(n);
  };
  Un = l;
}
function Ow(e, t) {
  const r = `f_${e.simId}_${++Do}`;
  er.set(r, { id: r, entry: e, obs: t, rowEl: null, page: Xn(t.pageUrl), pageLabel: Z0(t.pageUrl) }), ur ? yn() : wn(), Vt && (Vt.textContent = "", requestAnimationFrame(() => {
    Vt && (Vt.textContent = `${e.name}: ${t.text || ""}`);
  }));
}
function Nw(e) {
  const t = er.get(e);
  if (!t) return;
  const r = () => {
    er.delete(e), ur ? yn() : wn();
  };
  t.rowEl && ur ? (t.rowEl.classList.add("is-removing"), setTimeout(r, Ya() ? 0 : 300)) : r();
}
function Yd(e) {
  const t = er.get(e);
  t && (Fo.add(vl(t.entry.simId, t.obs)), Nw(e));
}
function Pw(e, t, r) {
  if (!zt) return;
  const n = Hr.get(e);
  if (!n) {
    console.warn(`[KlavitySims] renderFeedback: simId "${e}" not registered`);
    return;
  }
  if (r.length && !(jr.size && !jr.has(e))) {
    xl(!1);
    for (const i of r) {
      if (!sw(i)) continue;
      const o = vl(e, i);
      Fo.has(o) || rw(e, i) || (nw(e, i), Ow(n, i));
    }
  }
}
function Xa() {
  Ka(), er.clear(), Do = 0, Hr.clear(), Fo.clear(), wl.length = 0, ur = !1, hn = null, Wn = null, Ei = !1, Cr = null, kl = 0, dn = 0, jr = /* @__PURE__ */ new Set(), Mt = null, Yr = null, Yt = null, gr = [], yr.clear(), Hn = !1, br = "", Fn == null || Fn.abort(), Fn = null, ut = null, fn = null, Er = null, Br = null, wt = null, mn = null, ar = null, or = null, sr = null, Vt = null, Xe(jt), jt = null, Xe(zt), zt = null, un = null, Ph(!1);
}
const co = {
  deploy: Wh,
  updateSims: vw,
  setReviewing: xl,
  setRunStatus: Ew,
  renderFeedback: Pw,
  undeploy: Xa,
  onTriage: null
};
function $w() {
  typeof window > "u" || window.KlavitySims || (window.KlavitySims = co);
}
typeof window < "u" && $w();
const Vd = "klav-ao-css", zw = "klav-ao-overlay";
function Dw(e, t, r, n, i, o = 10) {
  const l = !(e.y - r - 14 >= o), u = l ? e.y + e.h + 14 : e.y - r - 14, a = Math.max(o, Math.min(u, i - r - o));
  return { left: Math.max(o, Math.min(e.x, n - t - o)), top: a, below: l };
}
const Fw = `
  .klav-ao-halo {
    position: fixed;
    border-radius: 8px;
    border-width: 2px;
    border-style: solid;
    pointer-events: none;
    z-index: 2147483640;
    animation: klav-ao-in .38s cubic-bezier(.34,1.36,.64,1) both,
               klav-ao-pulse 2.4s ease-in-out .4s infinite;
  }
  @keyframes klav-ao-in {
    from { transform: scale(.84); opacity: 0; }
    to   { transform: scale(1);   opacity: 1; }
  }
  @keyframes klav-ao-pulse {
    0%,100% { opacity: .75; }
    50%     { opacity: 1; }
  }

  .klav-ao-pin {
    position: fixed;
    z-index: 2147483642;
    width: 224px;
    background: linear-gradient(168deg, rgba(22,17,12,.98), rgba(14,11,8,.99));
    border: 1px solid #3a332b;
    border-left-width: 3px;
    border-radius: 13px;
    padding: 11px 11px 10px 12px;
    font-family: system-ui, -apple-system, sans-serif;
    box-shadow: 0 20px 52px rgba(0,0,0,.68), 0 6px 18px rgba(0,0,0,.42), inset 0 1px 0 rgba(255,255,255,.07);
    -webkit-backdrop-filter: blur(12px) saturate(140%);
    backdrop-filter: blur(12px) saturate(140%);
    pointer-events: auto;
    animation: klav-ao-pin-in .36s cubic-bezier(.34,1.36,.64,1) both;
  }
  @keyframes klav-ao-pin-in {
    from { transform: scale(.86) translateY(10px); opacity: 0; }
    60%  { transform: scale(1.02) translateY(-2px); opacity: 1; }
    to   { transform: scale(1)   translateY(0);    opacity: 1; }
  }
  .klav-ao-pin.is-out {
    animation: klav-ao-pin-out .22s ease-in forwards;
    pointer-events: none;
  }
  @keyframes klav-ao-pin-out {
    to { transform: scale(.88) translateY(-8px); opacity: 0; }
  }
  /* Tail pointing down toward the halo (default: pin is above the halo) */
  .klav-ao-pin::after  { content:''; position:absolute; bottom:-8px; left:18px; border:7px solid transparent; border-top-color:#3a332b; border-bottom:none; pointer-events:none; }
  .klav-ao-pin::before { content:''; position:absolute; bottom:-6px; left:19px; border:6px solid transparent; border-top-color:#16110c;  border-bottom:none; z-index:1; pointer-events:none; }
  /* Tail flipped to top when the pin is placed below the halo */
  .klav-ao-pin.tail-top::after  { bottom:auto; top:-8px; border-top:none; border-bottom:7px solid #3a332b; }
  .klav-ao-pin.tail-top::before { bottom:auto; top:-6px; border-top:none; border-bottom:6px solid #16110c; z-index:1; }

  .klav-ao-hd   { display:flex; align-items:center; gap:6px; margin-bottom:7px; }
  .klav-ao-lbl  { font-family:ui-monospace,'JetBrains Mono',monospace; font-size:10px; letter-spacing:.08em; text-transform:uppercase; font-weight:700; flex:1; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
  .klav-ao-sev  { font-family:ui-monospace,monospace; font-size:9px; letter-spacing:.05em; text-transform:uppercase; padding:1px 5px; border-radius:4px; background:rgba(233,79,55,.22); color:#e8849a; flex-shrink:0; }
  .klav-ao-sev.sev-m { background:rgba(244,169,60,.2);   color:#e8a24a; }
  .klav-ao-sev.sev-l { background:rgba(127,209,196,.15); color:#7fd1c4; }

  .klav-ao-dismiss {
    background:none; border:1px solid #3a332b; color:#6e6560; font-size:11.5px;
    border-radius:7px; padding:5px 8px; cursor:pointer; font-family:system-ui,sans-serif;
    transition:background .15s,color .15s,border-color .15s; width:100%; margin-top:8px;
  }
  .klav-ao-dismiss:hover { background:rgba(255,255,255,.08); color:#f5f3ee; border-color:#5a5248; }
  .klav-ao-dismiss:focus-visible { outline:2px solid #8b5cf6; outline-offset:2px; }

  @media (prefers-reduced-motion:reduce) {
    .klav-ao-halo { animation:none !important; opacity:1; transform:none; }
    .klav-ao-pin,.klav-ao-pin.is-out { animation:none !important; opacity:1; transform:none; }
  }
`;
let cn = null, Uw = 1;
const xo = /* @__PURE__ */ new Map();
function Kd(e, t) {
  const r = e.replace("#", ""), n = (c) => parseInt(c, 16), [i, o, s] = r.length === 3 ? [n(r[0] + r[0]), n(r[1] + r[1]), n(r[2] + r[2])] : [n(r.slice(0, 2)), n(r.slice(2, 4)), n(r.slice(4, 6))];
  return `rgba(${i},${o},${s},${t})`;
}
function Bw() {
  if (cn) return cn;
  if (!document.getElementById(Vd)) {
    const e = document.createElement("style");
    e.id = Vd, e.textContent = Fw, document.head.appendChild(e);
  }
  return cn = document.createElement("div"), cn.id = zw, cn.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;pointer-events:none;overflow:visible;z-index:2147483640;", document.body.appendChild(cn), cn;
}
function Qw(e, t, r = {}) {
  const n = Bw(), i = r.color ?? "#6366f1", o = `klav-ao-${Uw++}`, s = 5, c = document.createElement("div");
  c.className = "klav-ao-halo", c.dataset.aoId = o, c.style.left = e.x - s + "px", c.style.top = e.y - s + "px", c.style.width = e.w + s * 2 + "px", c.style.height = e.h + s * 2 + "px", c.style.borderColor = i, c.style.boxShadow = `0 0 0 4px ${Kd(i, 0.14)},0 0 24px ${Kd(i, 0.18)}`, n.appendChild(c);
  let l = null;
  if (t) {
    const h = { x: e.x - s, y: e.y - s, w: e.w + s * 2, h: e.h + s * 2 }, { left: d, top: p, below: g } = Dw(
      h,
      224,
      96,
      window.innerWidth,
      window.innerHeight
    );
    l = document.createElement("div"), l.className = "klav-ao-pin" + (g ? " tail-top" : ""), l.dataset.aoId = o, l.style.borderLeftColor = i, l.style.left = d + "px", l.style.top = p + "px", l.setAttribute("role", "status"), l.setAttribute("aria-label", `Annotation: ${t}`);
    const f = document.createElement("div");
    f.className = "klav-ao-hd";
    const y = document.createElement("span");
    y.className = "klav-ao-lbl", y.style.color = i, y.textContent = t, f.appendChild(y);
    const C = r.priority ?? r.severity;
    if (C) {
      const v = C === "medium" ? " sev-m" : C === "low" ? " sev-l" : "", T = document.createElement("span");
      T.className = `klav-ao-sev${v}`, T.textContent = C, f.appendChild(T);
    }
    const w = document.createElement("button");
    w.className = "klav-ao-dismiss", w.textContent = "Dismiss", w.addEventListener("click", () => Yh(o)), l.appendChild(f), l.appendChild(w), n.appendChild(l);
  }
  return xo.set(o, { halo: c, pin: l }), o;
}
function Yh(e) {
  const t = xo.get(e);
  if (!t) return;
  xo.delete(e);
  const { halo: r, pin: n } = t;
  n ? (n.classList.add("is-out"), r.style.animation = "klav-ao-pin-out .22s ease-in forwards", setTimeout(() => {
    Xe(n), Xe(r);
  }, 240)) : Xe(r);
}
function e1() {
  for (const e of [...xo.keys()]) Yh(e);
}
let El = On, Ur = "";
const Vh = { consoleErrors: [], networkFailures: [] };
let Cl, Kh, Yn = null;
function In() {
  return El.backendUrl || Ep;
}
const qw = 15e3;
function li(e, t = {}, r = qw) {
  const n = new AbortController(), i = setTimeout(() => n.abort(), r);
  return fetch(e, { ...t, signal: n.signal }).finally(() => clearTimeout(i));
}
function Xh(e) {
  const t = {};
  for (const [r, n] of Object.entries(e))
    n != null && (t[String(r).slice(0, 64)] = String(n).slice(0, 1e3));
  return t;
}
async function Xd() {
  return py(document.body, {
    filter: (e) => e.id !== "klavity-sdk-host"
  });
}
function Ww() {
  return Ly(Vh, { identity: Cl, metadata: Kh });
}
async function Hw(e) {
  return Ey(
    {
      type: e.type,
      kind: e.kind,
      title: e.title,
      description: e.description,
      context: e.context,
      screenshots: e.screenshots,
      screenshotThumbs: e.screenshotThumbs,
      files: e.files,
      recordings: e.recordings,
      annotations: e.annotations,
      reporter: e.reporter,
      clientInfo: e.clientInfo,
      reporterEmail: e.reporterEmail,
      referrer: e.referrer,
      projectId: Ur || void 0,
      replayEvents: e.replayEvents
    },
    El,
    { backend: lk }
  );
}
function Ml(e = "bug") {
  const t = Vb(e, {
    onCaptureFull: Xd,
    // KD-3151: "Report Multiple Issues" records; where the browser can't, it is a walkthrough of marked issues.
    // This host keeps no saved report, so that walkthrough lives within one page.
    allowWalkthrough: !0,
    onCaptureViewport: () => fy({ filter: (r) => {
      var n;
      return !((n = r.hasAttribute) != null && n.call(r, "data-klavity-ui"));
    } }),
    // #638: render the "Attach console logs" toggle (default OFF). Console errors ride the report only when
    // the reporter opts in (p.attachConsole) — parity with the widget's privacy-preserving default.
    consoleAttachToggle: !0,
    // Pre-compress each screenshot as it's captured (runs while the reporter types), same as the widget —
    // by submit time the promise is settled so there's zero compression delay before upload.
    compressImage: gu,
    // ── KLA-729 composer AI-assist (parity with widget.ts) — all best-effort, all resolve null on failure ──
    // KLAVITYKLA-241 pre-submit known-issue check: as the reporter types, ask the backend whether this
    // project already tracks a matching issue so they don't file a blind duplicate.
    onCheckKnown: async (r) => {
      try {
        const n = await li(In() + "/api/widget/known-check", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ project: Ur, text: r, url: location.href })
        });
        if (!n.ok) return null;
        const i = await n.json().catch(() => null);
        return i && i.match ? i.match : null;
      } catch {
        return null;
      }
    },
    // Report-clarity coach (POST /api/report/clarity): a single short tip for the in-progress description.
    onClarityTip: async (r, n) => {
      try {
        const i = await li(In() + "/api/report/clarity", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ projectId: Ur, text: r, pageUrl: location.href, images: (n == null ? void 0 : n.images) ?? 0, client: Es() })
        });
        if (!i.ok) return null;
        const o = await i.json().catch(() => null);
        return o && typeof o.tip == "string" && o.tip ? { tip: o.tip } : null;
      } catch {
        return null;
      }
    },
    // KLA-586 AI "Enhance" (POST /api/report/enhance): the reporter's one-liner + the primary shot + picked
    onEnhance: async (r, n) => {
      try {
        const i = await li(In() + "/api/report/enhance", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            projectId: Ur,
            text: r,
            pageUrl: location.href,
            shot: (n == null ? void 0 : n.shot) || "",
            annotations: (n == null ? void 0 : n.annotations) || null,
            annotationTexts: (n == null ? void 0 : n.annotationTexts) || [],
            picked: (n == null ? void 0 : n.picked) || null,
            images: (n == null ? void 0 : n.images) ?? 0,
            client: Es()
          })
        }, 3e4);
        if (!i.ok) return null;
        const o = await i.json().catch(() => null);
        return o && o.draft ? o.draft : null;
      } catch {
        return null;
      }
    },
    // KD-995: split a "Record me" walkthrough into separate tickets (POST /api/report/split → the issues the
    // reporter narrated). Resolve null on any failure so the composer keeps the single ticket.
    onSplitRecording: async (r, n) => {
      var i;
      try {
        const o = new FormData();
        o.append("projectId", Ur), o.append("audio", r, "recording.webm"), r.type && o.append("mime", r.type), o.append("pageUrl", location.href), n != null && n.text && o.append("text", n.text), (i = n == null ? void 0 : n.frames) != null && i.length && o.append("frames", JSON.stringify(n.frames));
        const s = await li(In() + "/api/report/split", { method: "POST", body: o }, 9e4);
        if (!s.ok) return null;
        const c = await s.json().catch(() => null);
        return c && Array.isArray(c.issues) ? c.issues : null;
      } catch {
        return null;
      }
    },
    // KLA-505 server-side dictation (POST /api/voice/transcribe): the Voice button hands each mic clip here;
    // resolve null on any failure so the composer falls back to Web Speech.
    onDictate: async (r) => {
      try {
        const n = new FormData();
        n.append("projectId", Ur), n.append("audio", r, "dictation.webm"), r.type && n.append("mime", r.type);
        const i = await li(In() + "/api/voice/transcribe", { method: "POST", body: n });
        if (!i.ok) return null;
        const o = await i.json().catch(() => null);
        return o && typeof o.text == "string" ? { text: o.text } : null;
      } catch {
        return null;
      }
    },
    // #647 LIVE streaming dictation: ws(s)://…/api/voice/stream?project=… — the composer PREFERS this and
    // falls back to onDictate then Web Speech on any connect failure.
    dictationStreamUrl: (() => {
      try {
        const r = new URL(In() + "/api/voice/stream");
        return r.protocol = r.protocol === "https:" ? "wss:" : "ws:", r.searchParams.set("project", Ur), r.toString();
      } catch {
        return;
      }
    })(),
    // KLAVITYKLA-438 "Record me": expose the button when the browser can screen-record, driving the
    // consent → record overlay from the shared sdk recorder (same as the widget).
    allowRecording: (() => {
      try {
        return Dp();
      } catch {
        return !1;
      }
    })(),
    onRecord: (r) => Tk({ onPhase: r }),
    // PX4 #425: allow non-image file attachments through the unified attach control (parity with widget).
    allowFileAttachments: !0,
    // Files over the single-request caps upload in chunks first (core submitReport → large-upload).
    largeFileUploads: !0,
    onSubmit: async (r) => {
      const n = await Promise.all(r.screenshots.map((s) => gu(s))), i = await Promise.all(n.map((s) => Lk(s))), o = Ww();
      return r.attachConsole !== !0 && (o.consoleErrors = []), Hw({
        type: r.type,
        kind: r.kind,
        title: r.title,
        description: r.description,
        context: o,
        screenshots: n,
        screenshotThumbs: i,
        files: r.files,
        recordings: r.recordings,
        annotations: r.annotations,
        reporterEmail: r.reporterEmail,
        reporter: Cl,
        clientInfo: Es(),
        referrer: typeof document < "u" && document.referrer || void 0,
        replayEvents: (Yn == null ? void 0 : Yn.getEvents()) ?? []
      });
    }
  });
  setTimeout(async () => {
    try {
      const r = await Xd();
      t.addScreenshot(r);
    } catch {
    }
  }, 200);
}
function jw() {
  if (typeof document > "u" || !document.body) return;
  let e = document.getElementById("klavity-sdk-host");
  e || (e = document.createElement("div"), e.id = "klavity-sdk-host", e.style.cssText = "display:none!important;position:fixed;width:0;height:0;pointer-events:none;", document.body.appendChild(e)), e.setAttribute("data-klavity-ui", "sdk");
}
function Yw() {
  _y(Vh, { consoleLevels: !0 });
}
function Gh(e) {
  Cl = e ? Xh(e) : void 0;
}
function Jh(e) {
  Kh = e ? Xh(e) : void 0;
}
function Vw() {
  if (typeof document > "u" || document.getElementById("klavity-sdk-menu-anim")) return;
  const e = document.createElement("style");
  e.id = "klavity-sdk-menu-anim", e.textContent = ck, (document.head || document.documentElement).appendChild(e);
}
function Kw() {
  document.addEventListener("contextmenu", (e) => {
    if (Ab(e.target)) return;
    e.preventDefault(), Vw();
    const t = document.createElement("div");
    t.className = "klm-menu", t.style.cssText = "position:fixed;z-index:2147483647;width:200px;max-width:calc(100vw - 16px);border-radius:20px;overflow:hidden;font-family:system-ui,-apple-system,sans-serif;transform-origin:top left;padding:8px;display:flex;flex-direction:column;gap:7px;box-sizing:border-box;pointer-events:auto;background:radial-gradient(135% 90% at 50% -12%, rgba(139,92,246,.18), rgba(139,92,246,0) 55%), linear-gradient(180deg, rgba(250,247,240,.95), rgba(243,236,225,.96));border:1px solid rgba(255,255,255,.55);box-shadow:0 24px 60px -12px rgba(76,40,130,.32), 0 8px 22px rgba(99,102,241,.16), 0 1.5px 4px rgba(25,20,15,.10), inset 0 1px 0 rgba(255,255,255,.75);";
    const r = (u, a, h, d, p = {}) => {
      const g = dk(document, { iconHtml: te(u), label: a, desc: h, primary: p.primary });
      return g.addEventListener("click", () => {
        s(), Ml(d);
      }), g;
    };
    t.appendChild(r("zap", "Report a Bug", "Snap the page and tell us what broke.", "bug", { primary: !0 })), t.appendChild(r("lightbulb", "Request a Feature", "Suggest something you'd love to see.", "feature")), t.style.left = e.clientX + "px", t.style.top = "-9999px", document.body.appendChild(t);
    const n = 8, i = Math.max(n, Math.min(e.clientX, window.innerWidth - t.offsetWidth - n)), o = Math.max(n, Math.min(e.clientY, window.innerHeight - t.offsetHeight - n));
    t.style.left = i + "px", t.style.top = o + "px";
    const s = () => {
      Xe(t), document.removeEventListener("click", c), document.removeEventListener("keydown", l, !0);
    }, c = (u) => {
      (!u || !t.contains(u.target)) && s();
    }, l = (u) => {
      u.key === "Escape" && s();
    };
    setTimeout(() => {
      document.addEventListener("click", c), document.addEventListener("keydown", l, !0);
    }, 0);
  });
}
function Zh(e = {}) {
  if (El = {
    ...On,
    ...e,
    jira: { ...On.jira, ...e.jira },
    linear: { ...On.linear, ...e.linear },
    github: { ...On.github, ...e.github },
    plane: { ...On.plane, ...e.plane }
  }, typeof e.projectId == "string" && (Ur = e.projectId), Yw(), jw(), Kw(), !Yn)
    try {
      Yn = G0(Vr);
    } catch {
      Yn = null;
    }
}
typeof window < "u" && (window.KlavitySnap = { init: Zh, openModal: Ml, identify: Gh, setMetadata: Jh });
const t1 = { init: Zh, openModal: Ml, identify: Gh, setMetadata: Jh };
export {
  co as KlavitySims,
  co as SimsLive,
  Yh as clearAnnotation,
  e1 as clearAnnotations,
  t1 as default,
  Gh as identify,
  Zh as init,
  $w as installKlavitySims,
  Ml as openModal,
  Jh as setMetadata,
  Qw as showAnnotation
};
