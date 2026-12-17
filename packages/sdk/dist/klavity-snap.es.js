var Uf = Object.defineProperty;
var Bf = (e, t, r) => t in e ? Uf(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r;
var $i = (e, t, r) => Bf(e, typeof t != "symbol" ? t + "" : t, r);
function qf(e, t) {
  return e[13] = 1, e[14] = t >> 8, e[15] = t & 255, e[16] = t >> 8, e[17] = t & 255, e;
}
const Vd = 112, Kd = 72, Xd = 89, Gd = 115;
let uo;
function Wf() {
  const e = new Int32Array(256);
  for (let t = 0; t < 256; t++) {
    let r = t;
    for (let n = 0; n < 8; n++)
      r = r & 1 ? 3988292384 ^ r >>> 1 : r >>> 1;
    e[t] = r;
  }
  return e;
}
function Hf(e) {
  let t = -1;
  uo || (uo = Wf());
  for (let r = 0; r < e.length; r++)
    t = uo[(t ^ e[r]) & 255] ^ t >>> 8;
  return t ^ -1;
}
function jf(e) {
  const t = e.length - 1;
  for (let r = t; r >= 4; r--)
    if (e[r - 4] === 9 && e[r - 3] === Vd && e[r - 2] === Kd && e[r - 1] === Xd && e[r] === Gd)
      return r - 3;
  return 0;
}
function Yf(e, t, r = !1) {
  const n = new Uint8Array(13);
  t *= 39.3701, n[0] = Vd, n[1] = Kd, n[2] = Xd, n[3] = Gd, n[4] = t >>> 24, n[5] = t >>> 16, n[6] = t >>> 8, n[7] = t & 255, n[8] = n[4], n[9] = n[5], n[10] = n[6], n[11] = n[7], n[12] = 1;
  const i = Hf(n), s = new Uint8Array(4);
  if (s[0] = i >>> 24, s[1] = i >>> 16, s[2] = i >>> 8, s[3] = i & 255, r) {
    const o = jf(e);
    return e.set(n, o), e.set(s, o + 13), e;
  } else {
    const o = new Uint8Array(4);
    o[0] = 0, o[1] = 0, o[2] = 0, o[3] = 9;
    const c = new Uint8Array(54);
    return c.set(e, 0), c.set(o, 33), c.set(n, 37), c.set(s, 50), c;
  }
}
const Vf = "AAlwSFlz", Kf = "AAAJcEhZ", Xf = "AAAACXBI";
function Gf(e) {
  let t = e.indexOf(Vf);
  return t === -1 && (t = e.indexOf(Kf)), t === -1 && (t = e.indexOf(Xf)), t;
}
const Jd = "[modern-screenshot]", Wr = typeof window < "u", Jf = Wr && "Worker" in window, Zf = Wr && "atob" in window, Qf = Wr && "btoa" in window;
var Yd;
const Xa = Wr ? (Yd = window.navigator) == null ? void 0 : Yd.userAgent : "", Zd = Xa.includes("Chrome"), ls = Xa.includes("AppleWebKit") && !Zd, Ga = Xa.includes("Firefox"), em = (e) => e && "__CONTEXT__" in e, tm = (e) => e.constructor.name === "CSSFontFaceRule", rm = (e) => e.constructor.name === "CSSImportRule", nm = (e) => e.constructor.name === "CSSLayerBlockRule", kr = (e) => e.nodeType === 1, ki = (e) => typeof e.className == "object", Qd = (e) => e.tagName === "image", im = (e) => e.tagName === "use", hi = (e) => kr(e) && typeof e.style < "u" && !ki(e), sm = (e) => e.nodeType === 8, om = (e) => e.nodeType === 3, Kn = (e) => e.tagName === "IMG", ks = (e) => e.tagName === "VIDEO", am = (e) => e.tagName === "CANVAS", lm = (e) => e.tagName === "TEXTAREA", cm = (e) => e.tagName === "INPUT", um = (e) => e.tagName === "STYLE", dm = (e) => e.tagName === "SCRIPT", pm = (e) => e.tagName === "SELECT", hm = (e) => e.tagName === "SLOT", fm = (e) => e.tagName === "IFRAME", mm = (...e) => console.warn(Jd, ...e);
function gm(e) {
  var r;
  const t = (r = e == null ? void 0 : e.createElement) == null ? void 0 : r.call(e, "canvas");
  return t && (t.height = t.width = 1), !!t && "toDataURL" in t && !!t.toDataURL("image/webp").includes("image/webp");
}
const Oa = (e) => e.startsWith("data:");
function ep(e, t) {
  if (e.match(/^[a-z]+:\/\//i))
    return e;
  if (Wr && e.match(/^\/\//))
    return window.location.protocol + e;
  if (e.match(/^[a-z]+:/i) || !Wr)
    return e;
  const r = vs().implementation.createHTMLDocument(), n = r.createElement("base"), i = r.createElement("a");
  return r.head.appendChild(n), r.body.appendChild(i), t && (n.href = t), i.href = e, i.href;
}
function vs(e) {
  return (e && kr(e) ? e == null ? void 0 : e.ownerDocument : e) ?? window.document;
}
const ws = "http://www.w3.org/2000/svg";
function ym(e, t, r) {
  const n = vs(r).createElementNS(ws, "svg");
  return n.setAttributeNS(null, "width", e.toString()), n.setAttributeNS(null, "height", t.toString()), n.setAttributeNS(null, "viewBox", `0 0 ${e} ${t}`), n;
}
function bm(e, t) {
  let r = new XMLSerializer().serializeToString(e);
  return t && (r = r.replace(/[\u0000-\u0008\v\f\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu, "")), `data:image/svg+xml;charset=utf-8,${encodeURIComponent(r)}`;
}
function km(e, t) {
  return new Promise((r, n) => {
    const i = new FileReader();
    i.onload = () => r(i.result), i.onerror = () => n(i.error), i.onabort = () => n(new Error(`Failed read blob to ${t}`)), i.readAsDataURL(e);
  });
}
const vm = (e) => km(e, "dataUrl");
function Wn(e, t) {
  const r = vs(t).createElement("img");
  return r.decoding = "sync", r.loading = "eager", r.src = e, r;
}
function fi(e, t) {
  return new Promise((r) => {
    const { timeout: n, ownerDocument: i, onError: s, onWarn: o } = t ?? {}, c = typeof e == "string" ? Wn(e, vs(i)) : e;
    let l = null, d = null;
    function a() {
      r(c), l && clearTimeout(l), d == null || d();
    }
    if (n && (l = setTimeout(a, n)), ks(c)) {
      const h = c.currentSrc || c.src;
      if (!h)
        return c.poster ? fi(c.poster, t).then(r) : a();
      if (c.readyState >= 2)
        return a();
      const u = a, p = (g) => {
        o == null || o(
          "Failed video load",
          h,
          g
        ), s == null || s(g), a();
      };
      d = () => {
        c.removeEventListener("loadeddata", u), c.removeEventListener("error", p);
      }, c.addEventListener("loadeddata", u, { once: !0 }), c.addEventListener("error", p, { once: !0 });
    } else {
      const h = Qd(c) ? c.href.baseVal : c.currentSrc || c.src;
      if (!h)
        return a();
      const u = async () => {
        if (Kn(c) && "decode" in c)
          try {
            await c.decode();
          } catch (g) {
            o == null || o(
              "Failed to decode image, trying to render anyway",
              c.dataset.originalSrc || h,
              g
            );
          }
        a();
      }, p = (g) => {
        o == null || o(
          "Failed image load",
          c.dataset.originalSrc || h,
          g
        ), a();
      };
      if (Kn(c) && c.complete)
        return u();
      d = () => {
        c.removeEventListener("load", u), c.removeEventListener("error", p);
      }, c.addEventListener("load", u, { once: !0 }), c.addEventListener("error", p, { once: !0 });
    }
  });
}
async function wm(e, t) {
  hi(e) && (Kn(e) || ks(e) ? await fi(e, t) : await Promise.all(
    ["img", "video"].flatMap((r) => Array.from(e.querySelectorAll(r)).map((n) => fi(n, t)))
  ));
}
const tp = /* @__PURE__ */ (function() {
  let t = 0;
  const r = () => `0000${(Math.random() * 36 ** 4 << 0).toString(36)}`.slice(-4);
  return () => (t += 1, `u${r()}${t}`);
})();
function rp(e) {
  return e == null ? void 0 : e.split(",").map((t) => t.trim().replace(/"|'/g, "").toLowerCase()).filter(Boolean);
}
let Nc = 0;
function xm(e) {
  const t = `${Jd}[#${Nc}]`;
  return Nc++, {
    // eslint-disable-next-line no-console
    time: (r) => e && console.time(`${t} ${r}`),
    // eslint-disable-next-line no-console
    timeEnd: (r) => e && console.timeEnd(`${t} ${r}`),
    warn: (...r) => e && mm(...r)
  };
}
function Sm(e) {
  return {
    cache: e ? "no-cache" : "force-cache"
  };
}
async function xs(e, t) {
  return em(e) ? e : Em(e, { ...t, autoDestruct: !0 });
}
async function Em(e, t) {
  var p, g;
  const { scale: r = 1, workerUrl: n, workerNumber: i = 1 } = t || {}, s = !!(t != null && t.debug), o = (t == null ? void 0 : t.features) ?? !0, c = e.ownerDocument ?? (Wr ? window.document : void 0), l = ((p = e.ownerDocument) == null ? void 0 : p.defaultView) ?? (Wr ? window : void 0), d = /* @__PURE__ */ new Map(), a = {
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
    debug: s,
    fetch: {
      requestInit: Sm((g = t == null ? void 0 : t.fetch) == null ? void 0 : g.bypassingCache),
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
    log: xm(s),
    node: e,
    ownerDocument: c,
    ownerWindow: l,
    dpi: r === 1 ? null : 96 * r,
    svgStyleElement: np(c),
    svgDefsElement: c == null ? void 0 : c.createElementNS(ws, "defs"),
    svgStyles: /* @__PURE__ */ new Map(),
    defaultComputedStyles: /* @__PURE__ */ new Map(),
    workers: [
      ...Array.from({
        length: Jf && n && i ? i : 0
      })
    ].map(() => {
      try {
        const f = new Worker(n);
        return f.onmessage = async (y) => {
          var w, L, E, S;
          const { url: M, result: v } = y.data;
          v ? (L = (w = d.get(M)) == null ? void 0 : w.resolve) == null || L.call(w, v) : (S = (E = d.get(M)) == null ? void 0 : E.reject) == null || S.call(E, new Error(`Error receiving message from worker: ${M}`));
        }, f.onmessageerror = (y) => {
          var v, w;
          const { url: M } = y.data;
          (w = (v = d.get(M)) == null ? void 0 : v.reject) == null || w.call(v, new Error(`Error receiving message from worker: ${M}`));
        }, f;
      } catch (f) {
        return a.log.warn("Failed to new Worker", f), null;
      }
    }).filter(Boolean),
    fontFamilies: /* @__PURE__ */ new Map(),
    fontCssTexts: /* @__PURE__ */ new Map(),
    acceptOfImage: `${[
      gm(c) && "image/webp",
      "image/svg+xml",
      "image/*",
      "*/*"
    ].filter(Boolean).join(",")};q=0.8`,
    requests: d,
    drawImageCount: 0,
    tasks: [],
    features: o,
    isEnable: (f) => f === "restoreScrollPosition" ? typeof o == "boolean" ? !1 : o[f] ?? !1 : typeof o == "boolean" ? o : o[f] ?? !0,
    shadowRoots: []
  };
  a.log.time("wait until load"), await wm(e, { timeout: a.timeout, onWarn: a.log.warn }), a.log.timeEnd("wait until load");
  const { width: h, height: u } = Cm(e, a);
  return a.width = h, a.height = u, a;
}
function np(e) {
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
function Cm(e, t) {
  let { width: r, height: n } = t;
  if (kr(e) && (!r || !n)) {
    const i = e.getBoundingClientRect();
    r = r || i.width || Number(e.getAttribute("width")) || 0, n = n || i.height || Number(e.getAttribute("height")) || 0;
  }
  return { width: r, height: n };
}
async function Mm(e, t) {
  const {
    log: r,
    timeout: n,
    drawImageCount: i,
    drawImageInterval: s
  } = t;
  r.time("image to canvas");
  const o = await fi(e, { timeout: n, onWarn: t.log.warn }), { canvas: c, context2d: l } = Rm(e.ownerDocument, t), d = () => {
    try {
      l == null || l.drawImage(o, 0, 0, c.width, c.height);
    } catch (a) {
      t.log.warn("Failed to drawImage", a);
    }
  };
  if (d(), t.isEnable("fixSvgXmlDecode"))
    for (let a = 0; a < i; a++)
      await new Promise((h) => {
        setTimeout(() => {
          l == null || l.clearRect(0, 0, c.width, c.height), d(), h();
        }, a + s);
      });
  return t.drawImageCount = 0, r.timeEnd("image to canvas"), c;
}
function Rm(e, t) {
  const { width: r, height: n, scale: i, backgroundColor: s, maximumCanvasSize: o } = t, c = e.createElement("canvas");
  c.width = Math.floor(r * i), c.height = Math.floor(n * i), c.style.width = `${r}px`, c.style.height = `${n}px`, o && (c.width > o || c.height > o) && (c.width > o && c.height > o ? c.width > c.height ? (c.height *= o / c.width, c.width = o) : (c.width *= o / c.height, c.height = o) : c.width > o ? (c.height *= o / c.width, c.width = o) : (c.width *= o / c.height, c.height = o));
  const l = c.getContext("2d");
  return l && s && (l.fillStyle = s, l.fillRect(0, 0, c.width, c.height)), { canvas: c, context2d: l };
}
function ip(e, t) {
  if (e.ownerDocument)
    try {
      const s = e.toDataURL();
      if (s !== "data:,")
        return Wn(s, e.ownerDocument);
    } catch (s) {
      t.log.warn("Failed to clone canvas", s);
    }
  const r = e.cloneNode(!1), n = e.getContext("2d"), i = r.getContext("2d");
  try {
    return n && i && i.putImageData(
      n.getImageData(0, 0, e.width, e.height),
      0,
      0
    ), r;
  } catch (s) {
    t.log.warn("Failed to clone canvas", s);
  }
  return r;
}
function Tm(e, t) {
  var r;
  try {
    if ((r = e == null ? void 0 : e.contentDocument) != null && r.documentElement)
      return Ja(e.contentDocument.documentElement, t);
  } catch (n) {
    t.log.warn("Failed to clone iframe", n);
  }
  return e.cloneNode(!1);
}
function Am(e) {
  const t = e.cloneNode(!1);
  return e.currentSrc && e.currentSrc !== e.src && (t.src = e.currentSrc, t.srcset = ""), t.loading === "lazy" && (t.loading = "eager"), t;
}
async function Lm(e, t) {
  if (e.ownerDocument && !e.currentSrc && e.poster)
    return Wn(e.poster, e.ownerDocument);
  const r = e.cloneNode(!1);
  r.crossOrigin = "anonymous", e.currentSrc && e.currentSrc !== e.src && (r.src = e.currentSrc);
  const n = r.ownerDocument;
  if (n) {
    let i = !0;
    if (await fi(r, { onError: () => i = !1, onWarn: t.log.warn }), !i)
      return e.poster ? Wn(e.poster, e.ownerDocument) : r;
    r.currentTime = e.currentTime, await new Promise((o) => {
      r.addEventListener("seeked", o, { once: !0 });
    });
    const s = n.createElement("canvas");
    s.width = e.offsetWidth, s.height = e.offsetHeight;
    try {
      const o = s.getContext("2d");
      o && o.drawImage(r, 0, 0, s.width, s.height);
    } catch (o) {
      return t.log.warn("Failed to clone video", o), e.poster ? Wn(e.poster, e.ownerDocument) : r;
    }
    return ip(s, t);
  }
  return r;
}
function _m(e, t) {
  return am(e) ? ip(e, t) : fm(e) ? Tm(e, t) : Kn(e) ? Am(e) : ks(e) ? Lm(e, t) : e.cloneNode(!1);
}
function Im(e) {
  let t = e.sandbox;
  if (!t) {
    const { ownerDocument: r } = e;
    try {
      r && (t = r.createElement("iframe"), t.id = `__SANDBOX__${tp()}`, t.width = "0", t.height = "0", t.style.visibility = "hidden", t.style.position = "fixed", r.body.appendChild(t), t.srcdoc = '<!DOCTYPE html><meta charset="UTF-8"><title></title><body>', e.sandbox = t);
    } catch (n) {
      e.log.warn("Failed to getSandBox", n);
    }
  }
  return t;
}
const Om = [
  "width",
  "height",
  "-webkit-text-fill-color"
], Nm = [
  "stroke",
  "fill"
];
function sp(e, t, r) {
  const { defaultComputedStyles: n } = r, i = e.nodeName.toLowerCase(), s = ki(e) && i !== "svg", o = s ? Nm.map((f) => [f, e.getAttribute(f)]).filter(([, f]) => f !== null) : [], c = [
    s && "svg",
    i,
    o.map((f, y) => `${f}=${y}`).join(","),
    t
  ].filter(Boolean).join(":");
  if (n.has(c))
    return n.get(c);
  const l = Im(r), d = l == null ? void 0 : l.contentWindow;
  if (!d)
    return /* @__PURE__ */ new Map();
  const a = d == null ? void 0 : d.document;
  let h, u;
  s ? (h = a.createElementNS(ws, "svg"), u = h.ownerDocument.createElementNS(h.namespaceURI, i), o.forEach(([f, y]) => {
    u.setAttributeNS(null, f, y);
  }), h.appendChild(u)) : h = u = a.createElement(i), u.textContent = " ", a.body.appendChild(h);
  const p = d.getComputedStyle(u, t), g = /* @__PURE__ */ new Map();
  for (let f = p.length, y = 0; y < f; y++) {
    const M = p.item(y);
    Om.includes(M) || g.set(M, p.getPropertyValue(M));
  }
  return a.body.removeChild(h), n.set(c, g), g;
}
function op(e, t, r) {
  var c;
  const n = /* @__PURE__ */ new Map(), i = [], s = /* @__PURE__ */ new Map();
  if (r)
    for (const l of r)
      o(l);
  else
    for (let l = e.length, d = 0; d < l; d++) {
      const a = e.item(d);
      o(a);
    }
  for (let l = i.length, d = 0; d < l; d++)
    (c = s.get(i[d])) == null || c.forEach((a, h) => n.set(h, a));
  function o(l) {
    const d = e.getPropertyValue(l), a = e.getPropertyPriority(l), h = l.lastIndexOf("-"), u = h > -1 ? l.substring(0, h) : void 0;
    if (u) {
      let p = s.get(u);
      p || (p = /* @__PURE__ */ new Map(), s.set(u, p)), p.set(l, [d, a]);
    }
    t.get(l) === d && !a || (u ? i.push(u) : n.set(l, [d, a]));
  }
  return n;
}
function Pm(e, t, r, n) {
  var h, u, p, g;
  const { ownerWindow: i, includeStyleProperties: s, currentParentNodeStyle: o } = n, c = t.style, l = i.getComputedStyle(e), d = sp(e, null, n);
  o == null || o.forEach((f, y) => {
    d.delete(y);
  });
  const a = op(l, d, s);
  a.delete("transition-property"), a.delete("all"), a.delete("d"), a.delete("content"), r && (a.delete("position"), a.delete("margin-top"), a.delete("margin-right"), a.delete("margin-bottom"), a.delete("margin-left"), a.delete("margin-block-start"), a.delete("margin-block-end"), a.delete("margin-inline-start"), a.delete("margin-inline-end"), a.set("box-sizing", ["border-box", ""])), ((h = a.get("background-clip")) == null ? void 0 : h[0]) === "text" && t.classList.add("______background-clip--text"), Zd && (a.has("font-kerning") || a.set("font-kerning", ["normal", ""]), (((u = a.get("overflow-x")) == null ? void 0 : u[0]) === "hidden" || ((p = a.get("overflow-y")) == null ? void 0 : p[0]) === "hidden") && ((g = a.get("text-overflow")) == null ? void 0 : g[0]) === "ellipsis" && e.scrollWidth === e.clientWidth && a.set("text-overflow", ["clip", ""]));
  for (let f = c.length, y = 0; y < f; y++)
    c.removeProperty(c.item(y));
  return a.forEach(([f, y], M) => {
    c.setProperty(M, f, y);
  }), a;
}
function zm(e, t) {
  (lm(e) || cm(e) || pm(e)) && t.setAttribute("value", e.value);
}
const $m = [
  "::before",
  "::after"
  // '::placeholder', TODO
], Dm = [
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
function Fm(e, t, r, n, i) {
  const { ownerWindow: s, svgStyleElement: o, svgStyles: c, currentNodeStyle: l } = n;
  if (!o || !s)
    return;
  function d(a) {
    var w;
    const h = s.getComputedStyle(e, a);
    let u = h.getPropertyValue("content");
    if (!u || u === "none")
      return;
    i == null || i(u), u = u.replace(/(')|(")|(counter\(.+\))/g, "");
    const p = [tp()], g = sp(e, a, n);
    l == null || l.forEach((L, E) => {
      g.delete(E);
    });
    const f = op(h, g, n.includeStyleProperties);
    f.delete("content"), f.delete("-webkit-locale"), ((w = f.get("background-clip")) == null ? void 0 : w[0]) === "text" && t.classList.add("______background-clip--text");
    const y = [
      `content: '${u}';`
    ];
    if (f.forEach(([L, E], S) => {
      y.push(`${S}: ${L}${E ? " !important" : ""};`);
    }), y.length === 1)
      return;
    try {
      t.className = [t.className, ...p].join(" ");
    } catch (L) {
      n.log.warn("Failed to copyPseudoClass", L);
      return;
    }
    const M = y.join(`
  `);
    let v = c.get(M);
    v || (v = [], c.set(M, v)), v.push(`.${p[0]}${a}`);
  }
  $m.forEach(d), r && Dm.forEach(d);
}
const Pc = /* @__PURE__ */ new Set([
  "symbol"
  // test/fixtures/svg.symbol.html
]);
async function zc(e, t, r, n, i) {
  if (kr(r) && (um(r) || dm(r)) || n.filter && !n.filter(r))
    return;
  Pc.has(t.nodeName) || Pc.has(r.nodeName) ? n.currentParentNodeStyle = void 0 : n.currentParentNodeStyle = n.currentNodeStyle;
  const s = await Ja(r, n, !1, i);
  n.isEnable("restoreScrollPosition") && Um(e, s), t.appendChild(s);
}
async function $c(e, t, r, n) {
  var s;
  let i = e.firstChild;
  kr(e) && e.shadowRoot && (i = (s = e.shadowRoot) == null ? void 0 : s.firstChild, r.shadowRoots.push(e.shadowRoot));
  for (let o = i; o; o = o.nextSibling)
    if (!sm(o))
      if (kr(o) && hm(o) && typeof o.assignedNodes == "function") {
        const c = o.assignedNodes();
        for (let l = 0; l < c.length; l++)
          await zc(e, t, c[l], r, n);
      } else
        await zc(e, t, o, r, n);
}
function Um(e, t) {
  if (!hi(e) || !hi(t))
    return;
  const { scrollTop: r, scrollLeft: n } = e;
  if (!r && !n)
    return;
  const { transform: i } = t.style, s = new DOMMatrix(i), { a: o, b: c, c: l, d } = s;
  s.a = 1, s.b = 0, s.c = 0, s.d = 1, s.translateSelf(-n, -r), s.a = o, s.b = c, s.c = l, s.d = d, t.style.transform = s.toString();
}
function Bm(e, t) {
  const { backgroundColor: r, width: n, height: i, style: s } = t, o = e.style;
  if (r && o.setProperty("background-color", r, "important"), n && o.setProperty("width", `${n}px`, "important"), i && o.setProperty("height", `${i}px`, "important"), s)
    for (const c in s) o[c] = s[c];
}
const qm = /^[\w-:]+$/;
async function Ja(e, t, r = !1, n) {
  var d, a, h, u;
  const { ownerDocument: i, ownerWindow: s, fontFamilies: o, onCloneEachNode: c } = t;
  if (i && om(e))
    return n && /\S/.test(e.data) && n(e.data), i.createTextNode(e.data);
  if (i && s && kr(e) && (hi(e) || ki(e))) {
    const p = await _m(e, t);
    if (t.isEnable("removeAbnormalAttributes")) {
      const w = p.getAttributeNames();
      for (let L = w.length, E = 0; E < L; E++) {
        const S = w[E];
        qm.test(S) || p.removeAttribute(S);
      }
    }
    const g = t.currentNodeStyle = Pm(e, p, r, t);
    r && Bm(p, t);
    let f = !1;
    if (t.isEnable("copyScrollbar")) {
      const w = [
        (d = g.get("overflow-x")) == null ? void 0 : d[0],
        (a = g.get("overflow-y")) == null ? void 0 : a[0]
      ];
      f = w.includes("scroll") || (w.includes("auto") || w.includes("overlay")) && (e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth);
    }
    const y = (h = g.get("text-transform")) == null ? void 0 : h[0], M = rp((u = g.get("font-family")) == null ? void 0 : u[0]), v = M ? (w) => {
      y === "uppercase" ? w = w.toUpperCase() : y === "lowercase" ? w = w.toLowerCase() : y === "capitalize" && (w = w[0].toUpperCase() + w.substring(1)), M.forEach((L) => {
        let E = o.get(L);
        E || o.set(L, E = /* @__PURE__ */ new Set()), w.split("").forEach((S) => E.add(S));
      });
    } : void 0;
    return Fm(
      e,
      p,
      f,
      t,
      v
    ), zm(e, p), ks(e) || await $c(
      e,
      p,
      t,
      v
    ), await (c == null ? void 0 : c(p)), p;
  }
  const l = e.cloneNode(!1);
  return await $c(e, l, t), await (c == null ? void 0 : c(l)), l;
}
function Wm(e) {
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
function Hm(e) {
  const { url: t, timeout: r, responseType: n, ...i } = e, s = new AbortController(), o = r ? setTimeout(() => s.abort(), r) : void 0;
  return fetch(t, { signal: s.signal, ...i }).then((c) => {
    if (!c.ok)
      throw new Error("Failed fetch, not 2xx response", { cause: c });
    switch (n) {
      case "arrayBuffer":
        return c.arrayBuffer();
      case "dataUrl":
        return c.blob().then(vm);
      case "text":
      default:
        return c.text();
    }
  }).finally(() => clearTimeout(o));
}
function mi(e, t) {
  const { url: r, requestType: n = "text", responseType: i = "text", imageDom: s } = t;
  let o = r;
  const {
    timeout: c,
    acceptOfImage: l,
    requests: d,
    fetchFn: a,
    fetch: {
      requestInit: h,
      bypassingCache: u,
      placeholderImage: p
    },
    font: g,
    workers: f,
    fontFamilies: y
  } = e;
  n === "image" && (ls || Ga) && e.drawImageCount++;
  let M = d.get(r);
  if (!M) {
    u && u instanceof RegExp && u.test(o) && (o += (/\?/.test(o) ? "&" : "?") + (/* @__PURE__ */ new Date()).getTime());
    const v = n.startsWith("font") && g && g.minify, w = /* @__PURE__ */ new Set();
    v && n.split(";")[1].split(",").forEach((T) => {
      y.has(T) && y.get(T).forEach((P) => w.add(P));
    });
    const L = v && w.size, E = {
      url: o,
      timeout: c,
      responseType: L ? "arrayBuffer" : i,
      headers: n === "image" ? { accept: l } : void 0,
      ...h
    };
    M = {
      type: n,
      resolve: void 0,
      reject: void 0,
      response: null
    }, M.response = (async () => {
      if (a && n === "image") {
        const S = await a(r);
        if (S)
          return S;
      }
      return !ls && r.startsWith("http") && f.length ? new Promise((S, T) => {
        f[d.size & f.length - 1].postMessage({ rawUrl: r, ...E }), M.resolve = S, M.reject = T;
      }) : Hm(E);
    })().catch((S) => {
      if (d.delete(r), n === "image" && p)
        return e.log.warn("Failed to fetch image base64, trying to use placeholder image", o), typeof p == "string" ? p : p(s);
      throw S;
    }), d.set(r, M);
  }
  return M.response;
}
async function ap(e, t, r, n) {
  if (!lp(e))
    return e;
  for (const [i, s] of jm(e, t))
    try {
      const o = await mi(
        r,
        {
          url: s,
          requestType: n ? "image" : "text",
          responseType: "dataUrl"
        }
      );
      e = e.replace(Ym(i), `$1${o}$3`);
    } catch (o) {
      r.log.warn("Failed to fetch css data url", i, o);
    }
  return e;
}
function lp(e) {
  return /url\((['"]?)([^'"]+?)\1\)/.test(e);
}
const cp = /url\((['"]?)([^'"]+?)\1\)/g;
function jm(e, t) {
  const r = [];
  return e.replace(cp, (n, i, s) => (r.push([s, ep(s, t)]), n)), r.filter(([n]) => !Oa(n));
}
function Ym(e) {
  const t = e.replace(/([.*+?^${}()|\[\]\/\\])/g, "\\$1");
  return new RegExp(`(url\\(['"]?)(${t})(['"]?\\))`, "g");
}
const Vm = [
  "background-image",
  "border-image-source",
  "-webkit-border-image",
  "-webkit-mask-image",
  "list-style-image"
];
function Km(e, t) {
  return Vm.map((r) => {
    const n = e.getPropertyValue(r);
    return !n || n === "none" ? null : ((ls || Ga) && t.drawImageCount++, ap(n, null, t, !0).then((i) => {
      !i || n === i || e.setProperty(
        r,
        i,
        e.getPropertyPriority(r)
      );
    }));
  }).filter(Boolean);
}
function Xm(e, t) {
  if (Kn(e)) {
    const r = e.currentSrc || e.src;
    if (!Oa(r))
      return [
        mi(t, {
          url: r,
          imageDom: e,
          requestType: "image",
          responseType: "dataUrl"
        }).then((n) => {
          n && (e.srcset = "", e.dataset.originalSrc = r, e.src = n || "");
        })
      ];
    (ls || Ga) && t.drawImageCount++;
  } else if (ki(e) && !Oa(e.href.baseVal)) {
    const r = e.href.baseVal;
    return [
      mi(t, {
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
function Gm(e, t) {
  const { ownerDocument: r, svgDefsElement: n } = t, i = e.getAttribute("href") ?? e.getAttribute("xlink:href");
  if (!i)
    return [];
  const [s, o] = i.split("#");
  if (o) {
    const c = `#${o}`, l = t.shadowRoots.reduce(
      (d, a) => d ?? a.querySelector(`svg ${c}`),
      r == null ? void 0 : r.querySelector(`svg ${c}`)
    );
    if (s && e.setAttribute("href", c), n != null && n.querySelector(c))
      return [];
    if (l)
      return n == null || n.appendChild(l.cloneNode(!0)), [];
    if (s)
      return [
        mi(t, {
          url: s,
          responseType: "text"
        }).then((d) => {
          n == null || n.insertAdjacentHTML("beforeend", d);
        })
      ];
  }
  return [];
}
function up(e, t) {
  const { tasks: r } = t;
  kr(e) && ((Kn(e) || Qd(e)) && r.push(...Xm(e, t)), im(e) && r.push(...Gm(e, t))), hi(e) && r.push(...Km(e.style, t)), e.childNodes.forEach((n) => {
    up(n, t);
  });
}
async function Jm(e, t) {
  const {
    ownerDocument: r,
    svgStyleElement: n,
    fontFamilies: i,
    fontCssTexts: s,
    tasks: o,
    font: c
  } = t;
  if (!(!r || !n || !i.size))
    if (c && c.cssText) {
      const l = Fc(c.cssText, t);
      n.appendChild(r.createTextNode(`${l}
`));
    } else {
      const l = Array.from(r.styleSheets).filter((p) => {
        try {
          return "cssRules" in p && !!p.cssRules.length;
        } catch (g) {
          return t.log.warn(`Error while reading CSS rules from ${p.href}`, g), !1;
        }
      }), d = r.implementation.createHTMLDocument(""), a = d.createElement("style");
      d.head.appendChild(a);
      const h = a.sheet;
      await Promise.all(
        l.flatMap((p) => Array.from(p.cssRules).map(async (g) => {
          if (rm(g)) {
            const f = g.href;
            let y = "";
            try {
              y = await mi(t, {
                url: f,
                requestType: "text",
                responseType: "text"
              });
            } catch (v) {
              t.log.warn(`Error fetch remote css import from ${f}`, v);
            }
            const M = y.replace(
              cp,
              (v, w, L) => v.replace(L, ep(L, f))
            );
            for (const v of Qm(M))
              try {
                h.insertRule(v, h.cssRules.length);
              } catch (w) {
                t.log.warn("Error inserting rule from remote css import", { rule: v, error: w });
              }
          }
        }))
      ), h.cssRules.length && l.push(h);
      const u = [];
      l.forEach((p) => {
        Na(p.cssRules, u);
      }), u.filter((p) => {
        var g;
        return tm(p) && lp(p.style.getPropertyValue("src")) && ((g = rp(p.style.getPropertyValue("font-family"))) == null ? void 0 : g.some((f) => i.has(f)));
      }).forEach((p) => {
        const g = p, f = s.get(g.cssText);
        f ? n.appendChild(r.createTextNode(`${f}
`)) : o.push(
          ap(
            g.cssText,
            g.parentStyleSheet ? g.parentStyleSheet.href : null,
            t
          ).then((y) => {
            y = Fc(y, t), s.set(g.cssText, y), n.appendChild(r.createTextNode(`${y}
`));
          })
        );
      });
    }
}
const Zm = /(\/\*[\s\S]*?\*\/)/g, Dc = /((@.*?keyframes [\s\S]*?){([\s\S]*?}\s*?)})/gi;
function Qm(e) {
  if (e == null)
    return [];
  const t = [];
  let r = e.replace(Zm, "");
  for (; ; ) {
    const s = Dc.exec(r);
    if (!s)
      break;
    t.push(s[0]);
  }
  r = r.replace(Dc, "");
  const n = /@import[\s\S]*?url\([^)]*\)[\s\S]*?;/gi, i = new RegExp(
    // eslint-disable-next-line
    "((\\s*?(?:\\/\\*[\\s\\S]*?\\*\\/)?\\s*?@media[\\s\\S]*?){([\\s\\S]*?)}\\s*?})|(([\\s\\S]*?){([\\s\\S]*?)})",
    "gi"
  );
  for (; ; ) {
    let s = n.exec(r);
    if (s)
      i.lastIndex = n.lastIndex;
    else if (s = i.exec(r), s)
      n.lastIndex = i.lastIndex;
    else
      break;
    t.push(s[0]);
  }
  return t;
}
const eg = /url\([^)]+\)\s*format\((["']?)([^"']+)\1\)/g, tg = /src:\s*(?:url\([^)]+\)\s*format\([^)]+\)[,;]\s*)+/g;
function Fc(e, t) {
  const { font: r } = t, n = r ? r == null ? void 0 : r.preferredFormat : void 0;
  return n ? e.replace(tg, (i) => {
    for (; ; ) {
      const [s, , o] = eg.exec(i) || [];
      if (!o)
        return "";
      if (o === n)
        return `src: ${s};`;
    }
  }) : e;
}
function Na(e, t = []) {
  for (const r of Array.from(e))
    nm(r) ? t.push(...Na(r.cssRules)) : "cssRules" in r ? Na(r.cssRules, t) : t.push(r);
  return t;
}
const rg = /\bx?link:?href\s*=\s*["'](?!data:)[^"']+["']/i;
function ng(e) {
  return rg.test(e.innerHTML);
}
async function ig(e, t) {
  const r = await xs(e, t);
  if (kr(r.node) && ki(r.node) && !ng(r.node))
    return r.node;
  const {
    ownerDocument: n,
    log: i,
    tasks: s,
    svgStyleElement: o,
    svgDefsElement: c,
    svgStyles: l,
    font: d,
    progress: a,
    autoDestruct: h,
    onCloneNode: u,
    onEmbedNode: p,
    onCreateForeignObjectSvg: g
  } = r;
  i.time("clone node");
  const f = await Ja(r.node, r, !0);
  if (o && n) {
    let L = "";
    l.forEach((E, S) => {
      L += `${E.join(`,
`)} {
  ${S}
}
`;
    }), o.appendChild(n.createTextNode(L));
  }
  i.timeEnd("clone node"), await (u == null ? void 0 : u(f)), d !== !1 && kr(f) && (i.time("embed web font"), await Jm(f, r), i.timeEnd("embed web font")), i.time("embed node"), up(f, r);
  const y = s.length;
  let M = 0;
  const v = async () => {
    for (; ; ) {
      const L = s.pop();
      if (!L)
        break;
      try {
        await L;
      } catch (E) {
        r.log.warn("Failed to run task", E);
      }
      a == null || a(++M, y);
    }
  };
  a == null || a(M, y), await Promise.all([...Array.from({ length: 4 })].map(v)), i.timeEnd("embed node"), await (p == null ? void 0 : p(f));
  const w = sg(f, r);
  return c && w.insertBefore(c, w.children[0]), o && w.insertBefore(o, w.children[0]), h && Wm(r), await (g == null ? void 0 : g(w)), w;
}
function sg(e, t) {
  const { width: r, height: n } = t, i = ym(r, n, e.ownerDocument), s = i.ownerDocument.createElementNS(i.namespaceURI, "foreignObject");
  return s.setAttributeNS(null, "x", "0%"), s.setAttributeNS(null, "y", "0%"), s.setAttributeNS(null, "width", "100%"), s.setAttributeNS(null, "height", "100%"), s.append(e), i.appendChild(s), i;
}
async function og(e, t) {
  var o;
  const r = await xs(e, t), n = await ig(r), i = bm(n, r.isEnable("removeControlCharacter"));
  r.autoDestruct || (r.svgStyleElement = np(r.ownerDocument), r.svgDefsElement = (o = r.ownerDocument) == null ? void 0 : o.createElementNS(ws, "defs"), r.svgStyles.clear());
  const s = Wn(i, n.ownerDocument);
  return await Mm(s, r);
}
async function ag(e, t) {
  const r = await xs(e, t), { log: n, quality: i, type: s, dpi: o } = r, c = await og(r);
  n.time("canvas to data url");
  let l = c.toDataURL(s, i);
  if (["image/png", "image/jpeg"].includes(s) && o && Zf && Qf) {
    const [d, a] = l.split(",");
    let h = 0, u = !1;
    if (s === "image/png") {
      const w = Gf(a);
      w >= 0 ? (h = Math.ceil((w + 28) / 3) * 4, u = !0) : h = 33 / 3 * 4;
    } else s === "image/jpeg" && (h = 18 / 3 * 4);
    const p = a.substring(0, h), g = a.substring(h), f = window.atob(p), y = new Uint8Array(f.length);
    for (let w = 0; w < y.length; w++)
      y[w] = f.charCodeAt(w);
    const M = s === "image/png" ? Yf(y, o, u) : qf(y, o), v = window.btoa(String.fromCharCode(...M));
    l = [d, ",", v, g].join("");
  }
  return n.timeEnd("canvas to data url"), l;
}
async function lg(e, t) {
  return ag(
    await xs(e, { ...t, type: "image/png" })
  );
}
const cg = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", ug = 8e3, dg = 16384, Uc = 4096, pg = 16e6, hg = 500, fg = 1e4, po = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z4kwAAAAASUVORK5CYII=", dp = 600, mg = 1200, gg = 24, yg = 1024, Zt = 32, bg = 4, pp = 1500, kg = 0.985, vg = 250;
function hp(e, t) {
  if (!e || e.startsWith("data:") || e.startsWith("blob:")) return !1;
  try {
    return new URL(e, t).origin !== t;
  } catch {
    return !1;
  }
}
function wg(e) {
  const t = e;
  if (!t || t.tagName !== "IMG") return !1;
  const r = t.currentSrc || t.src || "";
  return hp(r, location.origin);
}
function xg(e) {
  const t = e;
  if (!t || t.nodeType !== 1) return !1;
  const r = t.tagName;
  if (r === "SCRIPT" || r === "STYLE" || r === "NOSCRIPT" || r === "TEMPLATE" || r === "IFRAME" && hp(t.src || "", location.origin)) return !0;
  let n;
  try {
    n = getComputedStyle(t);
  } catch {
    return !1;
  }
  if (n.display === "none" || Number(n.opacity) === 0) return !0;
  let i;
  try {
    i = t.getBoundingClientRect();
  } catch {
    return !1;
  }
  const s = window.scrollX || window.pageXOffset || 0, o = window.scrollY || window.pageYOffset || 0;
  return i.right + s <= 0 || i.bottom + o <= 0;
}
function ho(e) {
  try {
    console.warn(e);
  } catch {
  }
}
function Bc(e) {
  return !e || e === "transparent" || e === "rgba(0, 0, 0, 0)";
}
function Sg(e, t, r = 1) {
  try {
    const n = e.getBoundingClientRect(), i = Math.max(1, Math.ceil(Math.max(e.scrollWidth, e.clientWidth, n.width))), s = Math.max(1, Math.ceil(Math.max(e.scrollHeight, e.clientHeight, n.height))), o = Math.max(0.1, r), c = Math.min(Uc / i, Uc / s), l = Math.min(o, c, Math.sqrt(pg / (i * s))), d = document.createElement("canvas");
    d.width = Math.max(1, Math.floor(i * l)), d.height = Math.max(1, Math.floor(s * l));
    const a = d.getContext("2d");
    if (!a) return { dataUrl: po, scale: 1 };
    a.scale(l, l), a.fillStyle = "#ffffff", a.fillRect(0, 0, i, s);
    const h = Date.now() + hg;
    let u = 0;
    const p = () => u >= fg || Date.now() >= h, g = (y, M = !1) => {
      var S;
      if (p() || (u++, !M && t && !t(y))) return;
      const v = getComputedStyle(y);
      if (v.display === "none" || v.visibility === "hidden" || Number(v.opacity) === 0) return;
      const w = y.getBoundingClientRect(), L = w.left - n.left, E = w.top - n.top;
      if (w.width > 0 && w.height > 0) {
        Bc(v.backgroundColor) || (a.fillStyle = v.backgroundColor, a.fillRect(L, E, w.width, w.height));
        const T = parseFloat(v.borderTopWidth);
        T > 0 && v.borderTopStyle !== "none" && !Bc(v.borderTopColor) && (a.strokeStyle = v.borderTopColor, a.lineWidth = T, a.strokeRect(L, E, w.width, w.height)), y.tagName === "IMG" && (a.fillStyle = "#f1f5f9", a.fillRect(L, E, w.width, w.height), a.strokeStyle = "#cbd5e1", a.lineWidth = 1, a.strokeRect(L, E, w.width, w.height));
      }
      for (const T of Array.from(y.childNodes)) {
        if (p()) break;
        if (T instanceof HTMLElement) {
          g(T);
          continue;
        }
        if (!(T.nodeType !== Node.TEXT_NODE || !((S = T.textContent) != null && S.trim())))
          try {
            const P = document.createRange();
            P.selectNodeContents(T);
            const D = P.getBoundingClientRect();
            if (D.width <= 0 || D.height <= 0) continue;
            a.save(), a.beginPath(), a.rect(D.left - n.left, D.top - n.top, D.width, D.height), a.clip(), a.fillStyle = v.color, a.font = `${v.fontStyle} ${v.fontWeight} ${v.fontSize} ${v.fontFamily}`, a.textBaseline = "top", a.fillText(T.textContent.trim(), D.left - n.left, D.top - n.top), a.restore();
          } catch {
          }
      }
    };
    g(e, !0);
    const f = d.toDataURL("image/png");
    return f.startsWith("data:image/png") ? { dataUrl: f, scale: l } : { dataUrl: po, scale: 1 };
  } catch {
    return { dataUrl: po, scale: 1 };
  }
}
function Eg() {
  return new Promise((e) => {
    typeof requestAnimationFrame == "function" ? requestAnimationFrame(() => e()) : setTimeout(e, 16);
  });
}
function fo(e, t) {
  return Promise.race([
    Promise.resolve(e).then(() => {
    }, () => {
    }),
    new Promise((r) => setTimeout(r, Math.max(0, t)))
  ]);
}
function Cg(e) {
  if (!e || typeof e.querySelectorAll != "function") return [];
  const t = typeof window < "u" && window.innerWidth || 0, r = typeof window < "u" && window.innerHeight || 0, n = [];
  let i;
  try {
    i = e.querySelectorAll("img");
  } catch {
    return [];
  }
  for (let s = 0; s < i.length && n.length < gg; s++) {
    const o = i[s];
    if (!o || o.complete) continue;
    let c;
    try {
      c = o.getBoundingClientRect();
    } catch {
      continue;
    }
    c.bottom < 0 || c.right < 0 || c.top > r || c.left > t || n.push(o);
  }
  return n;
}
async function qc(e, t = dp) {
  if (typeof document > "u") return;
  const r = Date.now() + Math.max(0, t), n = () => Math.max(0, r - Date.now());
  try {
    const i = document.fonts;
    i && i.status !== "loaded" && i.ready && typeof i.ready.then == "function" && await fo(i.ready, n());
    const s = Cg(e);
    s.length && await fo(
      Promise.allSettled(s.map((o) => typeof o.decode == "function" ? o.decode() : Promise.resolve())),
      n()
    ), await fo(Eg(), Math.min(n(), 50));
  } catch {
  }
}
function fp(e, t) {
  return new Promise((r) => {
    if (typeof Image > "u") {
      r(null);
      return;
    }
    let n = !1;
    const i = new Image(), s = (c) => {
      n || (n = !0, r(c ? i : null));
    }, o = setTimeout(() => s(!1), Math.max(0, t));
    i.onload = () => {
      clearTimeout(o), s(!0);
    }, i.onerror = () => {
      clearTimeout(o), s(!1);
    };
    try {
      i.src = e;
    } catch {
      clearTimeout(o), s(!1);
    }
  });
}
async function Mg(e) {
  if (typeof document > "u") return null;
  const t = await fp(e, pp);
  if (!t) return null;
  let r;
  try {
    r = document.createElement("canvas");
  } catch {
    return null;
  }
  r.width = Zt, r.height = Zt;
  const n = r.getContext("2d");
  if (!n) return null;
  try {
    n.drawImage(t, 0, 0, Zt, Zt);
    const { data: i } = n.getImageData(0, 0, Zt, Zt);
    let s = 0, o = 0, c = 0;
    for (let d = 0; d < i.length; d += 4) {
      const a = i[d + 3] / 255, h = i[d] * a + 255 * (1 - a), u = i[d + 1] * a + 255 * (1 - a), p = i[d + 2] * a + 255 * (1 - a), g = 0.299 * h + 0.587 * u + 0.114 * p;
      o += g, c += g * g, s++;
    }
    if (!s) return null;
    const l = o / s;
    return c / s - l * l;
  } catch {
    return null;
  }
}
async function mo(e) {
  if (!e || !e.startsWith("data:image/png")) return !0;
  const t = e.indexOf(","), r = t >= 0 ? e.slice(t + 1) : "";
  if (Math.floor(r.length * 3 / 4) <= yg) return !0;
  try {
    const i = await Mg(e);
    if (i !== null && i <= bg) return !0;
  } catch {
  }
  return !1;
}
async function Rg(e) {
  if (typeof document > "u") return null;
  const t = await fp(e, pp);
  if (!t) return null;
  let r;
  try {
    r = document.createElement("canvas");
  } catch {
    return null;
  }
  r.width = Zt, r.height = Zt;
  const n = r.getContext("2d");
  if (!n) return null;
  try {
    n.drawImage(t, 0, 0, Zt, Zt);
    const { data: i } = n.getImageData(0, 0, Zt, Zt);
    let s = 0, o = 0;
    for (let c = 0; c < i.length; c += 4) {
      const l = i[c + 3] / 255, d = i[c] * l + 255 * (1 - l), a = i[c + 1] * l + 255 * (1 - l), h = i[c + 2] * l + 255 * (1 - l);
      0.299 * d + 0.587 * a + 0.114 * h >= vg && o++, s++;
    }
    return s ? o / s : null;
  } catch {
    return null;
  }
}
async function Tg(e, t = {}) {
  if ((t.skippedImages ?? 0) > 0) return !0;
  try {
    const r = await Rg(e);
    if (r !== null && r >= kg) return !0;
  } catch {
  }
  return !1;
}
const Ag = [
  "material icons",
  "material symbols",
  "fontawesome",
  "font awesome",
  "icomoon",
  "glyphicons",
  "ionicons"
], Lg = /* @__PURE__ */ new Set([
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
function _g(e) {
  return ((e || "").split(",")[0] || "").trim().replace(/^['"]+|['"]+$/g, "").toLowerCase();
}
function Ig(e) {
  const t = (e || "").toLowerCase();
  return Ag.some((r) => t.includes(r));
}
const Og = /^[a-z0-9]+(?:[_-][a-z0-9]+)+$/i;
function Ng(e) {
  const t = (e || "").trim();
  return !t || t.length > 40 || /\s/.test(t) ? !1 : Og.test(t);
}
function Pg(e) {
  const t = (e.text || "").trim();
  if (!t) return !1;
  const r = e.fontFamily || "", n = _g(r);
  return e.embeddedFamilies && n && e.embeddedFamilies.has(n) ? !1 : !!(Ig(r) || n && !Lg.has(n) && t.includes("_") && Ng(t));
}
function zg(e, t) {
  var r;
  try {
    if (!e || e.nodeType !== 1) return;
    const n = e;
    if (n.childElementCount > 0) return;
    const i = n.textContent || "";
    if (!i.trim()) return;
    const s = ((r = n.style) == null ? void 0 : r.fontFamily) || "";
    if (!s) return;
    Pg({ fontFamily: s, text: i, embeddedFamilies: t }) && (n.textContent = "");
  } catch {
  }
}
const ns = { cssText: "", embeddedFamilies: /* @__PURE__ */ new Set() }, $g = 3e3, Dg = 4e3, Wc = 24, Hc = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
async function Fg(e, t = Dg) {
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
    const s = await i.blob();
    return await new Promise((o) => {
      try {
        const c = new FileReader();
        c.onload = () => o(typeof c.result == "string" ? c.result : null), c.onerror = () => o(null), c.readAsDataURL(s);
      } catch {
        o(null);
      }
    });
  } catch {
    return null;
  } finally {
    n && clearTimeout(n);
  }
}
function Ug(e) {
  var n, i, s;
  const t = [];
  let r;
  try {
    r = e.styleSheets;
  } catch {
    return t;
  }
  for (let o = 0; o < r.length && t.length < Wc; o++) {
    let c = null;
    try {
      c = r[o].cssRules;
    } catch {
      continue;
    }
    if (c)
      for (let l = 0; l < c.length && t.length < Wc; l++) {
        const d = c[l];
        if (!(d && (((n = d.constructor) == null ? void 0 : n.name) === "CSSFontFaceRule" || d.type === 5))) continue;
        let h = "", u = "";
        try {
          h = (((i = d.style) == null ? void 0 : i.getPropertyValue("font-family")) || "").trim().replace(/^['"]+|['"]+$/g, ""), u = ((s = d.style) == null ? void 0 : s.getPropertyValue("src")) || "";
        } catch {
          continue;
        }
        !h || !u || t.push({ cssText: d.cssText, family: h, src: u });
      }
  }
  return t;
}
function Bg(e) {
  return e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function qg(e, t, r) {
  const n = new RegExp(`url\\(\\s*(['"]?)${Bg(t)}\\1\\s*\\)`, "g");
  return e.replace(n, `url("${r}")`);
}
async function Wg(e = {}) {
  const t = /* @__PURE__ */ new Set(), r = e.doc ?? (typeof document < "u" ? document : null), n = e.faces ?? (r ? Ug(r) : []);
  if (!n.length) return { cssText: "", embeddedFamilies: t };
  const i = e.baseUrl ?? (typeof location < "u" ? location.href : ""), s = e.fetchAsDataUrl ?? ((c) => Fg(c)), o = [];
  for (const c of n) {
    const l = [];
    Hc.lastIndex = 0;
    let d;
    for (; (d = Hc.exec(c.src)) !== null; ) {
      const p = d[2];
      p && !p.startsWith("data:") && l.push(p);
    }
    if (!l.length) {
      o.push(c.cssText), t.add(c.family.toLowerCase());
      continue;
    }
    let a = c.cssText, h = !1;
    const u = await Promise.all(l.map(async (p) => {
      let g = p;
      try {
        g = new URL(p, i).href;
      } catch {
      }
      return { rawUrl: p, dataUrl: await s(g) };
    }));
    for (const { rawUrl: p, dataUrl: g } of u)
      g && (a = qg(a, p, g), h = !0);
    h && (o.push(a), t.add(c.family.toLowerCase()));
  }
  return { cssText: o.join(`
`), embeddedFamilies: t };
}
async function Hg() {
  try {
    return await Promise.race([
      Wg({}).catch(() => ns),
      new Promise((e) => setTimeout(() => e(ns), $g))
    ]);
  } catch {
    return ns;
  }
}
function jg(e, t) {
  return new Promise((r, n) => {
    const i = setTimeout(() => n(new Error(`capture timed out after ${t}ms`)), t);
    e.then(
      (s) => {
        clearTimeout(i), r(s);
      },
      (s) => {
        clearTimeout(i), n(s);
      }
    );
  });
}
async function Yg(e, t = {}) {
  return (await mp(e, t)).dataUrl;
}
async function mp(e, t = {}) {
  let r = 0;
  const n = t.filter, i = typeof window < "u" && Number(window.devicePixelRatio) || 1, s = t.skipFonts ? 1 : Math.min(Math.max(i, 1), 2), o = t.pixelRatio ?? s, c = t.skipFonts ? ns : await Hg(), l = t.width && t.height ? { width: t.width, height: t.height } : void 0, d = async () => {
    r = 0;
    const a = !t.skipFonts && c.cssText ? { cssText: c.cssText } : !1, h = await jg(lg(e, {
      scale: o,
      ...l ?? {},
      font: a,
      onCloneEachNode: (u) => zg(u, c.embeddedFamilies),
      maximumCanvasSize: dg,
      fetch: { placeholderImage: cg },
      filter: (u) => n && !n(u) || xg(u) ? !1 : wg(u) ? (r++, !1) : !0
    }), ug);
    if (!h.startsWith("data:image/png")) throw new Error("capture returned a non-PNG result");
    return h;
  };
  await qc(e, dp);
  try {
    let a = await d(), h = await mo(a);
    if (h) {
      await qc(e, mg);
      try {
        const p = await d();
        await mo(p) || (a = p, h = !1);
      } catch {
      }
    }
    r && ho(`[Klavity] capture: omitted ${r} cross-origin image(s) the page's CSP/CORS blocks — captured the rest`), h && ho("[Klavity] capture: DOM render came back blank after retry — caller may retake with the sharp path");
    const u = h ? !1 : await Tg(a, { skippedImages: r });
    return { dataUrl: a, scale: o, quality: "rendered", blank: h, partial: u, skippedImages: r };
  } catch (a) {
    const h = a instanceof Error ? a.message : String(a);
    ho(`[Klavity] capture: renderer unavailable (${h}); using fetch-free fallback`);
    const u = Sg(e, n, o), p = await mo(u.dataUrl);
    return { ...u, quality: "wireframe", blank: p, partial: !1, skippedImages: 0 };
  }
}
function Vg() {
  const e = typeof window < "u" && window.innerWidth || 0, t = typeof window < "u" && window.innerHeight || 0, r = typeof document < "u" ? document.documentElement : null;
  return {
    width: Math.max(e, (r == null ? void 0 : r.clientWidth) ?? 0, 1),
    height: Math.max(t, (r == null ? void 0 : r.clientHeight) ?? 0, 1)
  };
}
async function Kg(e = {}) {
  const t = typeof document < "u" ? document.documentElement ?? document.body : null, { width: r, height: n } = Vg(), { dataUrl: i, quality: s, blank: o, partial: c } = await mp(t, { ...e, width: r, height: n, skipFonts: !0 });
  return { dataUrl: i, quality: s, blank: o, partial: c };
}
const Xg = {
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
function Gg(e) {
  return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function ee(e, t = {}) {
  const r = Xg[e];
  if (!r)
    return console.warn("[Klavity] unknown icon: " + e), "";
  const n = t.size ?? 18, i = t.class ? `icon ${t.class}` : "icon", s = t.label ? 'role="img"' : 'aria-hidden="true"', o = t.label ? `<title>${Gg(t.label)}</title>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${i}" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-0.125em" ${s}>${o}${r}</svg>`;
}
const gp = "https://klavity.in", Nn = {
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
function go(e, t, r) {
  const n = r > 0 && Number.isFinite(r) ? r : 1 / 0, i = [];
  for (const s of String(t ?? "").split(`
`)) {
    if (!s.length) {
      i.push("");
      continue;
    }
    let o = "";
    for (const c of s.split(" ")) {
      let l = c;
      const d = o ? " " : "";
      if (o && e(o + d + l) <= n) {
        o += d + l;
        continue;
      }
      for (o && (i.push(o), o = ""); l.length > 1 && e(l) > n; ) {
        let a = 1, h = l.length, u = 1;
        for (; a <= h; ) {
          const p = a + h >> 1;
          e(l.slice(0, p)) <= n ? (u = p, a = p + 1) : h = p - 1;
        }
        i.push(l.slice(0, u)), l = l.slice(u);
      }
      o = l;
    }
    i.push(o);
  }
  return i.length ? i : [""];
}
function Di(e, t) {
  try {
    if (typeof e.measureText != "function") return 0;
    const r = e.measureText(t), n = r && r.width;
    return typeof n == "number" && Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}
function Jg(e) {
  const t = (e || "").trim(), r = t.replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(r))
    return [parseInt(r[0] + r[0], 16), parseInt(r[1] + r[1], 16), parseInt(r[2] + r[2], 16)];
  if (/^[0-9a-fA-F]{6}$/.test(r))
    return [parseInt(r.slice(0, 2), 16), parseInt(r.slice(2, 4), 16), parseInt(r.slice(4, 6), 16)];
  const n = t.match(/rgba?\(([^)]+)\)/i);
  if (n) {
    const i = n[1].split(",").map((s) => parseFloat(s));
    if (i.length >= 3 && i.every((s) => !Number.isNaN(s))) return [i[0], i[1], i[2]];
  }
  return null;
}
function Zg(e) {
  const t = Jg(e);
  if (!t) return 0;
  const [r, n, i] = t.map((s) => s / 255);
  return 0.2126 * r + 0.7152 * n + 0.0722 * i;
}
function yo(e) {
  return Zg(e) > 0.55 ? "rgba(17,17,17,0.92)" : "rgba(255,255,255,0.92)";
}
function yp(e, t, r, n) {
  return { x: Math.min(e, e + r), y: Math.min(t, t + n), w: Math.abs(r), h: Math.abs(n) };
}
function jc(e, t, r, n, i, s) {
  const o = i - r, c = s - n, l = o * o + c * c, d = l ? Math.max(0, Math.min(1, ((e - r) * o + (t - n) * c) / l)) : 0;
  return Math.hypot(e - (r + d * o), t - (n + d * c));
}
function Qg(e, t, r, n, i) {
  if (e.type === "line" || e.type === "arrow") return jc(t, r, e.x1, e.y1, e.x2, e.y2) <= n + i.computeLineWidth(e);
  if (e.type === "pen") {
    const o = n + i.computeLineWidth(e);
    if (e.points.length === 1) return Math.hypot(t - e.points[0].x, r - e.points[0].y) <= o;
    for (let c = 1; c < e.points.length; c++) {
      const l = e.points[c - 1], d = e.points[c];
      if (jc(t, r, l.x, l.y, d.x, d.y) <= o) return !0;
    }
    return !1;
  }
  if (e.type === "circle") {
    const o = Math.abs(e.rx) + n, c = Math.abs(e.ry) + n;
    return ((t - e.x) / o) ** 2 + ((r - e.y) / c) ** 2 <= 1;
  }
  if (e.type === "count") return Math.hypot(t - e.x, r - e.y) <= i.countRadius(e) + n;
  const s = i.shapeBounds(e);
  return !!s && t >= s.x - n && t <= s.x + s.w + n && r >= s.y - n && r <= s.y + s.h + n;
}
function Pa(e) {
  return JSON.parse(JSON.stringify(e));
}
function bp(e, t) {
  Object.assign(e, Pa(t));
}
function ey(e, t, r, n) {
  bp(e, t);
  const i = e;
  i.type === "pen" ? i.points = i.points.map((s) => ({ x: s.x + r, y: s.y + n })) : i.type === "line" || i.type === "arrow" ? (i.x1 += r, i.y1 += n, i.x2 += r, i.y2 += n) : (i.x += r, i.y += n);
}
function ty(e, t, r, n, i, s) {
  bp(e, t);
  const o = e;
  if (o.type === "line" || o.type === "arrow") {
    n === "p1" ? (o.x1 = i, o.y1 = s) : n === "p2" && (o.x2 = i, o.y2 = s);
    return;
  }
  const c = r;
  if (o.type === "text") {
    const u = Math.max(0.2, (s - c.y) / Math.max(1, c.h));
    o.size = Math.max(10, Math.min(240, Math.round(t.size * u)));
    return;
  }
  if (o.type === "count") {
    o.size = Math.max(8, Math.min(400, Math.max(i - o.x, s - o.y)));
    return;
  }
  const l = n === "nw" || n === "sw" ? c.x + c.w : c.x, d = n === "nw" || n === "ne" ? c.y + c.h : c.y, a = yp(l, d, i - l, s - d), h = 4;
  if (a.w < h && (a.w = h), a.h < h && (a.h = h), o.type === "rect" || o.type === "pixelate")
    o.x = a.x, o.y = a.y, o.w = a.w, o.h = a.h;
  else if (o.type === "circle")
    o.x = a.x + a.w / 2, o.y = a.y + a.h / 2, o.rx = a.w / 2, o.ry = a.h / 2;
  else if (o.type === "pen") {
    const u = c.w ? a.w / c.w : 1, p = c.h ? a.h / c.h : 1;
    o.points = o.points.map((g) => ({ x: a.x + (g.x - c.x) * u, y: a.y + (g.y - c.y) * p }));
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
        let r = 1 / 0, n = 1 / 0, i = -1 / 0, s = -1 / 0;
        for (const o of t.points)
          r = Math.min(r, o.x), n = Math.min(n, o.y), i = Math.max(i, o.x), s = Math.max(s, o.y);
        return { x: r, y: n, w: i - r, h: s - n };
      }
      case "rect":
      case "pixelate":
        return yp(t.x, t.y, t.w, t.h);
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
      const s = this.shapes[i];
      if (Qg(s, t, r, n, this)) return s;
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
    const i = Math.max(4, 5 * this.uiScale), s = Math.max(1.5, 1.5 * this.uiScale);
    t.save(), (c = t.setLineDash) == null || c.call(t, [6 * this.uiScale, 4 * this.uiScale]), t.lineWidth = s + 2 * this.uiScale, t.strokeStyle = "rgba(255,255,255,.9)", t.strokeRect(n.x - i, n.y - i, n.w + i * 2, n.h + i * 2), t.lineWidth = s, t.strokeStyle = "#6366f1", t.strokeRect(n.x - i, n.y - i, n.w + i * 2, n.h + i * 2), (l = t.setLineDash) == null || l.call(t, []);
    const o = this.handleSize();
    for (const d of this.handlesFor(r))
      t.fillStyle = "#ffffff", t.fillRect(d.x - o / 2, d.y - o / 2, o, o), t.lineWidth = s, t.strokeStyle = "#6366f1", t.strokeRect(d.x - o / 2, d.y - o / 2, o, o);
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
    const s = yo(r);
    t.lineWidth = n + this.haloPad(n), t.strokeStyle = s, i(), t.stroke(), t.lineWidth = n, t.strokeStyle = r, i(), t.stroke();
  }
  drawShape(t, r) {
    if (t.strokeStyle = r.color, t.fillStyle = r.color, t.lineWidth = this.computeLineWidth(r), t.lineCap = "round", t.lineJoin = "round", r.type === "pen") {
      const n = this.computeLineWidth(r);
      this.strokeWithHalo(t, r.color, n, () => {
        t.beginPath(), r.points.forEach(
          (i, s) => s === 0 ? t.moveTo(i.x, i.y) : t.lineTo(i.x, i.y)
        );
      });
    } else if (r.type === "rect") {
      const n = this.computeLineWidth(r);
      t.lineWidth = n + this.haloPad(n), t.strokeStyle = yo(r.color), t.strokeRect(r.x, r.y, r.w, r.h), t.lineWidth = n, t.strokeStyle = r.color, t.strokeRect(r.x, r.y, r.w, r.h);
    } else if (r.type === "arrow") {
      const n = this.computeLineWidth(r) * 1.7, i = Math.atan2(r.y2 - r.y1, r.x2 - r.x1), s = Math.max(16, n * 4);
      this.strokeWithHalo(t, r.color, n, () => {
        t.beginPath(), t.moveTo(r.x1, r.y1), t.lineTo(r.x2, r.y2), t.lineTo(
          r.x2 - s * Math.cos(i - Math.PI / 6),
          r.y2 - s * Math.sin(i - Math.PI / 6)
        ), t.moveTo(r.x2, r.y2), t.lineTo(
          r.x2 - s * Math.cos(i + Math.PI / 6),
          r.y2 - s * Math.sin(i + Math.PI / 6)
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
      t.beginPath(), t.arc(r.x, r.y, n, 0, Math.PI * 2), t.fill(), t.lineWidth = this.haloPad(this.computeLineWidth(r)), t.strokeStyle = yo(r.color), t.stroke(), t.fillStyle = "#fff", t.font = `bold ${Math.round(n * 1.05)}px sans-serif`, t.textAlign = "center", t.textBaseline = "middle", t.fillText(String(r.n), r.x, r.y), t.textAlign = "start", t.textBaseline = "alphabetic";
    } else if (r.type === "text") {
      const { x: n, y: i, size: s, maxW: o } = this.textAnchor(r, t);
      t.font = `bold ${s}px sans-serif`, t.textBaseline = "top";
      const c = go((a) => Di(t, a), r.text, o), l = s * 1.25, d = r.outline ?? "none";
      c.forEach((a, h) => {
        const u = i + h * l;
        d !== "none" && (t.lineJoin = "round", t.lineWidth = Math.max(3, s * 0.18), t.strokeStyle = d === "white" ? "#ffffff" : "#111111", t.strokeText(a, n, u)), t.fillStyle = r.color, t.fillText(a, n, u);
      }), t.textBaseline = "alphabetic";
    } else r.type === "pixelate" && this.drawPixelate(t, r);
  }
  /** Redaction: replace the pixels inside the region with a coarse mosaic (block-averaged colours). Reads
   *  back what's already painted (base image + any earlier shapes) so the redaction bakes into save()/export.
   *  No-ops safely on headless/tainted canvases (getImageData throws) — the region just isn't redacted. */
  drawPixelate(t, r) {
    const n = Math.max(0, Math.floor(Math.min(r.x, r.x + r.w))), i = Math.max(0, Math.floor(Math.min(r.y, r.y + r.h))), s = Math.min(this.canvas.width - n, Math.ceil(Math.abs(r.w))), o = Math.min(this.canvas.height - i, Math.ceil(Math.abs(r.h)));
    if (s <= 0 || o <= 0) return;
    const c = Math.max(8, Math.round(this.canvas.width / 90));
    let l;
    try {
      l = t.getImageData(n, i, s, o);
    } catch {
      l = void 0;
    }
    if (!l || !l.data) {
      t.fillStyle = "rgba(30,30,40,1)", t.fillRect(n, i, s, o);
      return;
    }
    const d = l.data;
    for (let a = 0; a < o; a += c)
      for (let h = 0; h < s; h += c) {
        let u = 0, p = 0, g = 0, f = 0;
        const y = Math.min(a + c, o), M = Math.min(h + c, s);
        for (let v = a; v < y; v++)
          for (let w = h; w < M; w++) {
            const L = (v * s + w) * 4;
            u += d[L], p += d[L + 1], g += d[L + 2], f++;
          }
        f && (t.fillStyle = `rgb(${Math.round(u / f)},${Math.round(p / f)},${Math.round(g / f)})`, t.fillRect(n + h, i + a, M - h, y - a));
      }
  }
  /** KLA-770: the clamped top-left anchor + wrap width for a text shape. The anchor is kept inside the image
   *  (so a dragged label can't be parked off-canvas) and `maxW` is the room from the anchor to the right edge
   *  (so long text wraps rather than spilling past the bounds). Shared by drawShape + textBounds so the
   *  rendered glyphs and the hit-test box always agree. */
  textAnchor(t, r) {
    const n = t.size ?? this.computeFontSize(), i = Math.max(2, n * 0.15), s = Math.max(i, Math.min(t.x, Math.max(i, this.canvas.width - i))), o = Math.max(1, this.canvas.width - s - i), c = n * 1.25;
    let l = 1;
    r && typeof r.measureText == "function" && (r.font = `bold ${n}px sans-serif`, l = Math.max(1, go((h) => Di(r, h), t.text, o).length));
    const d = l * c, a = Math.max(0, Math.min(t.y, Math.max(0, this.canvas.height - d)));
    return { x: s, y: a, size: n, maxW: o };
  }
  /** KLA-770: the image-pixel bounding box of a committed text shape (accounting for the clamp + wrap), used
   *  by the inline annotator to hit-test a click for drag/resize. Returns null for non-text shapes or when no
   *  2D context is available (headless envs). */
  textBounds(t) {
    if (t.type !== "text") return null;
    const r = this.canvas.getContext("2d");
    if (!r || typeof r.measureText != "function") return null;
    const { x: n, y: i, size: s, maxW: o } = this.textAnchor(t, r);
    r.font = `bold ${s}px sans-serif`;
    const c = go((u) => Di(r, u), t.text, o);
    let l = 0;
    for (const u of c) l = Math.max(l, Di(r, u));
    const d = s * 1.25, a = Math.min(Math.max(s, l), Math.max(1, this.canvas.width - n)), h = Math.min(Math.max(d, c.length * d), Math.max(1, this.canvas.height - i));
    return { x: n, y: i, w: a, h };
  }
  async save() {
    const t = this.canvas.toDataURL("image/png");
    return t.length > 5 * 1024 * 1024 ? this.canvas.toDataURL("image/jpeg", 0.85) : t;
  }
}
function ry(e) {
  if (!Array.isArray(e)) return [];
  const t = [];
  for (const r of e)
    r && r.type === "text" && typeof r.text == "string" && r.text.trim() && t.push(r.text.trim());
  return t;
}
async function ny(e, t, r, n) {
  return !e || !e.startsWith("data:image/") ? e || "" : !Array.isArray(t) || t.length === 0 || typeof document > "u" || typeof Image > "u" ? e : new Promise((i) => {
    try {
      const s = new Image();
      s.onload = () => {
        try {
          const o = s.naturalWidth || r || 1, c = s.naturalHeight || n || 1, l = document.createElement("canvas");
          l.width = o, l.height = c;
          const d = l.getContext("2d");
          if (!d) {
            i(e);
            return;
          }
          const a = new za(l, e);
          t.forEach((h) => a.shapes.push({ ...h })), d.drawImage(s, 0, 0), a.redraw(), a.save().then((h) => {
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
      }, s.onerror = () => i(e), s.src = e;
    } catch {
      i(e);
    }
  });
}
async function iy(e, t, r) {
  const n = t.backendUrl ? t : { ...t, backendUrl: gp }, i = {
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
const sy = 50, oy = 2e3, ay = 1e3, ly = 500, Yc = /^(?:token|access_token|refresh_token|api[_-]?key|apikey|key|secret|password|passwd|pwd|auth|authorization|session|sid|jwt|code|otp)$/i;
function Fi(e, t) {
  e.push(t), e.length > sy && e.shift();
}
function Za(e, t) {
  return e.length <= t ? e : e.slice(0, t) + "…[truncated]";
}
function bo(e) {
  let t = String(e || "");
  try {
    const r = new URL(t, typeof location < "u" ? location.href : "http://localhost");
    let n = !1;
    r.searchParams.forEach((i, s) => {
      Yc.test(s) && (r.searchParams.set(s, "REDACTED"), n = !0);
    }), n && (t = r.toString());
  } catch {
    t = t.replace(/([?&])([^=&]+)=([^&]*)/g, (r, n, i, s) => Yc.test(i) ? `${n}${i}=REDACTED` : r);
  }
  return Za(t, ay);
}
function cy(e) {
  if (typeof e == "string") return e;
  if (e instanceof Error) return e.message;
  try {
    return Za(JSON.stringify(e), ly);
  } catch {
    return String(e);
  }
}
function uy(e, t = {}) {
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
function dy(e, t = {}) {
  if (typeof window > "u") return e;
  const r = window;
  if (r.__klavityCaptureInstalled) return e;
  r.__klavityCaptureInstalled = !0;
  const n = () => t.isContextValid ? t.isContextValid() : !0, i = (l, d, a) => {
    Fi(e.consoleErrors, { message: Za(d, oy), stack: a, timestamp: Date.now(), level: l });
  }, s = window.onerror;
  if (window.onerror = (l, d, a, h, u) => {
    var p;
    if (n()) {
      const g = String(l);
      i("error", g, u == null ? void 0 : u.stack), (p = t.onError) == null || p.call(t, g, u == null ? void 0 : u.stack);
    }
    return typeof s == "function" ? s.call(window, l, d, a, h, u) : !1;
  }, window.addEventListener("unhandledrejection", (l) => {
    var h;
    if (!n()) return;
    const d = l.reason, a = String((d == null ? void 0 : d.message) ?? d);
    i("error", a, d == null ? void 0 : d.stack), (h = t.onError) == null || h.call(t, a, d == null ? void 0 : d.stack);
  }), t.consoleLevels) {
    const l = ["log", "info", "warn", "error"];
    for (const d of l) {
      const a = console[d];
      typeof a == "function" && (console[d] = (...h) => {
        try {
          n() && i(d, h.map(cy).join(" "));
        } catch {
        }
        return a.apply(console, h);
      });
    }
  }
  const o = window.fetch;
  window.fetch = async (...l) => {
    var u;
    if (!n()) return o(...l);
    const d = Date.now(), a = typeof l[0] == "string" ? l[0] : l[0] instanceof URL ? l[0].href : l[0].url, h = (typeof l[0] == "object" && l[0] && "method" in l[0] ? l[0].method : (u = l[1]) == null ? void 0 : u.method) || "GET";
    try {
      const p = await o(...l);
      return Fi(e.networkFailures, { url: bo(a), status: p.status, method: String(h).toUpperCase(), timestamp: d, durationMs: Date.now() - d }), p;
    } catch (p) {
      throw Fi(e.networkFailures, { url: bo(a), status: 0, method: String(h).toUpperCase(), timestamp: d, durationMs: Date.now() - d }), p;
    }
  };
  const c = window.XMLHttpRequest;
  if (c && c.prototype) {
    const l = c.prototype.open, d = c.prototype.send;
    c.prototype.open = function(a, h, ...u) {
      return this.__klav = { method: String(a || "GET").toUpperCase(), url: String(h || "") }, l.call(this, a, h, ...u);
    }, c.prototype.send = function(...a) {
      const h = this.__klav;
      if (h && n()) {
        const u = Date.now();
        this.addEventListener("loadend", () => {
          try {
            Fi(e.networkFailures, {
              url: bo(h.url),
              status: Number(this.status) || 0,
              method: h.method,
              timestamp: u,
              durationMs: Date.now() - u
            });
          } catch {
          }
        });
      }
      return d.apply(this, a);
    };
  }
  return e;
}
const py = ["light", "dark", "glass", "neon", "custom", "liquid"], hy = ["hidden", "icon", "full", "custom"], fy = ["lightbulb", "bug"], my = ["full", "reportOnly", "off"], gy = /^#[0-9a-fA-F]{3,8}$/, yy = /^[\w \-,'"().]+$/, Vc = (e) => typeof e == "object" && e !== null, Ui = (e) => typeof e == "string" && gy.test(e.trim()) ? e.trim() : void 0, Bi = (e, t) => typeof e == "string" && e.trim() ? e.trim().slice(0, t) : void 0, by = (e) => {
  if (typeof e != "string") return;
  const t = e.trim().slice(0, 120);
  return t && yy.test(t) ? t : void 0;
}, Kc = {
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
function Xc(e) {
  let t = e.replace("#", "");
  t.length === 3 && (t = t.split("").map((o) => o + o).join(""));
  const r = parseInt(t.slice(0, 6), 16), n = r >> 16 & 255, i = r >> 8 & 255, s = r & 255;
  return 0.299 * n + 0.587 * i + 0.114 * s;
}
function kp(e) {
  const t = Vc(e) ? e : {}, n = { theme: typeof t.theme == "string" && py.includes(t.theme) ? t.theme : "light" }, i = Ui(t.primary), s = Ui(t.secondary), o = Ui(t.background), c = Bi(t.thankYou, 140), l = by(t.font);
  i && (n.primary = i), s && (n.secondary = s), o && (n.background = o), l && (n.font = l), c && (n.thankYou = c), typeof t.launcherMode == "string" && hy.includes(t.launcherMode) && (n.launcherMode = t.launcherMode);
  const d = Bi(t.launcherText, 60);
  d && (n.launcherText = d);
  const a = Ui(t.launcherIconColor);
  a && (n.launcherIconColor = a), typeof t.launcherIcon == "string" && fy.includes(t.launcherIcon) && (n.launcherIcon = t.launcherIcon), typeof t.rightClickMode == "string" && my.includes(t.rightClickMode) && (n.rightClickMode = t.rightClickMode), t.maskNumbers === !0 && (n.maskNumbers = !0), t.reportClarity === !0 ? n.reportClarity = !0 : t.reportClarity === !1 && (n.reportClarity = !1), t.preSubmitNudge === !1 ? n.preSubmitNudge = !1 : t.preSubmitNudge === !0 && (n.preSubmitNudge = !0), t.debug === !0 && (n.debug = !0), t.submitTargetToggle === !1 ? n.submitTargetToggle = !1 : t.submitTargetToggle === !0 && (n.submitTargetToggle = !0);
  const h = Bi(t.projectDisplayName, 60);
  h && (n.projectDisplayName = h);
  const u = Vc(t.agency_branding) ? t.agency_branding : {};
  (t.whiteLabel === !0 || u.whiteLabel === !0) && (n.whiteLabel = !0);
  const p = Bi(t.projectId, 200);
  return p && (n.projectId = p), (t.attributionMedium === "extension" || t.attributionMedium === "widget") && (n.attributionMedium = t.attributionMedium), n;
}
function ky(e) {
  const t = kp(e), r = t.theme === "custom" ? { ...Kc.light } : { ...Kc[t.theme] };
  if (t.theme === "custom" && (t.primary && (r["--kl-accent"] = t.primary), t.secondary && (r["--kl-accent2"] = t.secondary), t.background)) {
    r["--kl-bg"] = t.background;
    const i = Xc(t.background) < 140;
    r["--kl-fg"] = i ? "#f4f4f7" : "#1d1d24", r["--kl-muted"] = i ? "rgba(255,255,255,.6)" : "#706560", r["--kl-border"] = i ? "rgba(255,255,255,.16)" : "#e6e6ec", r["--kl-chip"] = i ? "rgba(255,255,255,.08)" : "#f4f4f7", r["--kl-input-bg"] = i ? "rgba(255,255,255,.05)" : "#fafafb";
  }
  return t.font && (r["--kl-font"] = t.font), t.theme === "dark" || t.theme === "neon" || t.theme === "glass" || t.theme === "liquid" || t.theme === "custom" && t.background && Xc(t.background) < 140, r["--kl-img-outline"] = "var(--kl-img-outline-val, color-mix(in srgb, var(--kl-fg) 10%, transparent))", r["--kl-glow"] = "radial-gradient(120% 80% at 50% -10%, color-mix(in srgb, var(--kl-accent) 12%, transparent), transparent 60%), radial-gradient(80% 60% at 100% 110%, color-mix(in srgb, var(--kl-accent2) 6%, transparent), transparent 60%)", `:host{${Object.entries(r).map(([i, s]) => `${i}:${s};`).join("")}}`;
}
function vy(e, t = !1, r = !1) {
  if (!e) return "";
  let n = e;
  return n = n.replace(/\s*\b(?:new paragraph|next paragraph)\b\s*/gi, `

`), n = n.replace(/\s*\b(?:new line|next line)\b\s*/gi, `
`), n = n.replace(/\b(?:full stop|period)\b/gi, "."), n = n.replace(/\bquestion mark\b/gi, "?"), n = n.replace(/\b(?:exclamation mark|exclamation point)\b/gi, "!"), n = n.replace(/\bcomma\b/gi, ","), n = n.replace(/\bsemicolon\b/gi, ";"), n = n.replace(/\bcolon\b/gi, ":"), n = n.replace(/\s+([,.:;!?])/g, "$1"), n = n.replace(/([,.:;!?])[^\S\r\n]+/g, "$1 "), n = n.replace(/([,.:;!?])\1+/g, "$1"), n = n.replace(/([,.:;!?])([^\s\d\n,.:;!?])/g, "$1 $2"), n = n.replace(/\b(i)('m|'ve|'ll|'d)?\b/gi, (i, s, o) => "I" + (o ? o.toLowerCase() : "")), n = n.replace(/(^|[.!?\n]\s*)([a-z])/g, (i, s, o) => s + o.toUpperCase()), (r || t) && n.trim() && (n = n.trim(), r && !/[.!?:]$/.test(n) && (n += ".")), n;
}
function qi(e, t) {
  if (!e) return t;
  if (!t) return e;
  const r = e.trimEnd(), n = t.trimStart();
  return r ? n ? r + " " + n : r : n;
}
function Gc(e) {
  if (!e) return "";
  let t = e.trim();
  return t ? (t = vy(t, !0, !0), t = t.replace(/^\s*([a-z])/, (r, n) => n.toUpperCase()), t = t.replace(/([.!?\n]\s*)([a-z])/g, (r, n, i) => n + i.toUpperCase()), /[.!?:]$/.test(t) || (t += "."), t) : "";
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
      var s;
      this._recovered();
      let i = "";
      for (let o = n.resultIndex; o < n.results.length; o++) {
        const c = n.results[o], l = ((s = c[0]) == null ? void 0 : s.transcript) || "";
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
let ci = vt;
function wy() {
  const t = globalThis.MediaRecorder;
  return {
    getUserMedia: (r) => navigator.mediaDevices.getUserMedia(r),
    MediaRecorder: t,
    isTypeSupported: (r) => !!(t && t.isTypeSupported && t.isTypeSupported(r)),
    setTimeout: (r, n) => setTimeout(r, n),
    clearTimeout: (r) => clearTimeout(r)
  };
}
const xy = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
function vp(e) {
  for (const t of xy)
    if (e.isTypeSupported(t)) return t;
  return null;
}
const qn = class qn {
  constructor(t) {
    this.onTranscript = (r) => {
    }, this.onError = (r, n) => {
    }, this.onStatus = (r, n) => {
    }, this.onStop = () => {
    }, this.onUnavailable = () => {
    }, this._recording = !1, this._stream = null, this._recorder = null, this._chunks = [], this._segTimer = null, this._sessTimer = null, this._mime = null, this._firstSegment = !0, this._transcribe = t.transcribe, this._deps = { ...wy(), ...t.deps || {} };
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
    this._stream = t, this._mime = vp(this._deps);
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
    }, this._sessTimer = this._deps.setTimeout(() => this.stop(), qn.MAX_SESSION_MS), this._beginSegment();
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
      }, qn.SEGMENT_MS);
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
      let s = null;
      try {
        s = await this._transcribe(i);
      } catch {
        s = null;
      }
      if (s === null) {
        if (r) {
          this._teardown(!1), this.onUnavailable();
          return;
        }
        this.onStatus("retrying", "Reconnecting dictation…");
      } else {
        this._firstSegment === !1 && this.onStatus("idle", "");
        const o = (s.text || "").trim();
        o && this.onTranscript(o);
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
        var s;
        return (s = i.stop) == null ? void 0 : s.call(i);
      });
    } catch {
    }
    this._stream = null, this._recorder && (this._recorder.ondataavailable = null, this._recorder.onstop = null, this._recorder = null), t && this.onStop();
  }
};
qn.SEGMENT_MS = 2500, qn.MAX_SESSION_MS = 18e4;
let cs = qn;
function Sy() {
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
    }, this._recording = !1, this._stream = null, this._recorder = null, this._ws = null, this._mime = null, this._connected = !1, this._everConnected = !1, this._connectTimer = null, this._sessTimer = null, this._reconnects = 0, this._stopped = !1, this._awaitingFinal = !1, this._graceTimer = null, this._flushFallbackTimer = null, this._torn = !1, this._statusShown = !1, this._stopFired = !1, this._url = t.url, this._deps = { ...Sy(), ...t.deps || {} };
  }
  // Feature-detect: WebSocket + MediaRecorder + getUserMedia. False on anything missing one.
  static isSupported(t = {}) {
    const r = globalThis, n = typeof navigator < "u" ? navigator.mediaDevices : void 0, i = !!(t.getUserMedia || n && typeof n.getUserMedia == "function"), s = t.MediaRecorder ?? r.MediaRecorder, o = t.WebSocket ?? r.WebSocket;
    return i && typeof s < "u" && typeof o < "u";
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
    this._stream = t, this._mime = vp(this._deps), this._sessTimer = this._deps.setTimeout(() => this.stop(), lt.MAX_SESSION_MS), this._openSocket();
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
      const s = t, o = () => {
        if (!(i || this._torn || this._ws !== s)) {
          i = !0, this._flushFallbackTimer != null && (this._deps.clearTimeout(this._flushFallbackTimer), this._flushFallbackTimer = null);
          try {
            s.send(JSON.stringify({ type: "stop" }));
          } catch {
          }
          this._awaitingFinal = !0;
        }
      }, c = this._recorder;
      if (c && c.state !== "inactive") {
        try {
          c.onstop = () => o();
        } catch {
        }
        this._stopRecorder(), this._flushFallbackTimer = this._deps.setTimeout(o, lt.STOP_FLUSH_FALLBACK_MS);
      } else
        this._stopRecorder(), o();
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
        var s;
        return (s = i.stop) == null ? void 0 : s.call(i);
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
let us = lt;
function Ey(e) {
  return e.hasEndpoint && e.mediaRecorderSupported ? "server" : e.webSpeechSupported ? "webspeech" : "none";
}
function Je(e) {
  try {
    e && e.parentNode && e.parentNode.removeChild(e);
  } catch {
  }
}
const Cy = /* @__PURE__ */ new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA"]);
function My(e) {
  const t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, {
    acceptNode(i) {
      let s = i.parentElement;
      for (; s && s !== e; ) {
        if (Cy.has(s.tagName)) return NodeFilter.FILTER_REJECT;
        s = s.parentElement;
      }
      return /\d/.test(i.textContent ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  }), r = [];
  let n;
  for (; n = t.nextNode(); ) r.push(n);
  return r;
}
function Jc(e) {
  const t = [], r = window.innerWidth, n = window.innerHeight, i = (a) => !!(a.closest && a.closest("[data-klavity-ui], #klavity-widget-host")), s = (a, h) => {
    if (!h || typeof document.elementsFromPoint != "function") return !1;
    const u = Math.min(2, a.width / 4), p = Math.min(2, a.height / 4), g = [
      [a.left + a.width / 2, a.top + a.height / 2],
      [a.left + u, a.top + p],
      [a.left + a.width - u, a.top + p],
      [a.left + u, a.top + a.height - p],
      [a.left + a.width - u, a.top + a.height - p]
    ];
    for (const [f, y] of g) {
      if (f < 0 || y < 0 || f >= r || y >= n) return !1;
      let M = null;
      try {
        M = document.elementsFromPoint(f, y).find((v) => !i(v)) || null;
      } catch {
        return !1;
      }
      if (!M || M === h || h.contains(M) || M.contains(h)) return !1;
    }
    return !0;
  }, o = (a, h, u) => {
    !(a.width > 0 && a.height > 0) || s(a, u) || t.push(h ? { x: a.left, y: a.top, w: a.width, h: a.height, fixed: h } : { x: a.left, y: a.top, w: a.width, h: a.height });
  }, c = /* @__PURE__ */ new Map(), l = (a) => {
    if (!a || a === document.documentElement) return !1;
    const h = c.get(a);
    if (h !== void 0) return h;
    let u = !1;
    try {
      u = getComputedStyle(a).position === "fixed";
    } catch {
      u = !1;
    }
    return u || (u = l(a.parentElement)), c.set(a, u), u;
  };
  for (const a of My(e)) {
    const h = l(a.parentElement), u = a.textContent ?? "", p = /\d+/g;
    let g;
    for (; g = p.exec(u); )
      try {
        const f = document.createRange();
        f.setStart(a, g.index), f.setEnd(a, g.index + g[0].length);
        const y = f.getClientRects ? f.getClientRects() : null;
        if (y) for (let M = 0; M < y.length; M++) o(y[M], h, a.parentElement);
      } catch {
      }
  }
  e.querySelectorAll("input, select").forEach((a) => {
    /\d/.test(a.value) && o(a.getBoundingClientRect(), l(a), a);
  });
  const d = document.documentElement;
  return {
    rects: t,
    vw: window.innerWidth,
    vh: window.innerHeight,
    sx: window.scrollX || 0,
    sy: window.scrollY || 0,
    dw: Math.max(d.scrollWidth, window.innerWidth),
    dh: Math.max(d.scrollHeight, window.innerHeight)
  };
}
function Zc(e, t, r, n) {
  if (!(t > 0 && r > 0)) return null;
  const i = (g, f) => f > 0 && Math.abs(g - f) / f < 0.04;
  let s, o, c, l = !1;
  const d = (n == null ? void 0 : n.kind) === "region" || (n == null ? void 0 : n.kind) === "element" ? n.rect : void 0, a = t / r, h = i(a, e.vw / e.vh);
  if (d && d.w > 0 && d.h > 0)
    s = t / d.w, o = d.x, c = d.y;
  else if ((n == null ? void 0 : n.kind) === "full")
    s = t / e.dw, o = -e.sx, c = -e.sy, l = !0;
  else if ((n == null ? void 0 : n.kind) === "viewport") {
    if (!h) return null;
    s = t / e.vw, o = 0, c = 0;
  } else if (i(a, e.dw / e.dh) && !h)
    s = t / e.dw, o = -e.sx, c = -e.sy, l = !0;
  else if (h)
    s = t / e.vw, o = 0, c = 0;
  else return null;
  const u = 2 * s, p = [];
  for (const g of e.rects) {
    const f = l && g.fixed ? { x: g.x - e.sx, y: g.y - e.sy, w: g.w, h: g.h } : g, y = Math.max(0, (f.x - o) * s - u), M = Math.max(0, (f.y - c) * s - u), v = Math.min(t, (f.x - o + f.w) * s + u), w = Math.min(r, (f.y - c + f.h) * s + u);
    v > y && w > M && p.push({ x: y, y: M, w: v - y, h: w - M });
  }
  return p;
}
function Qc(e, t) {
  return new Promise((r) => {
    const n = new Image();
    n.onload = () => {
      try {
        const i = n.naturalWidth, s = n.naturalHeight, o = t(i, s);
        if (!o || !o.length) return r(null);
        const c = document.createElement("canvas");
        c.width = i, c.height = s;
        const l = c.getContext("2d");
        if (!l) return r(null);
        l.drawImage(n, 0, 0), l.fillStyle = "#111";
        for (const d of o) l.fillRect(d.x, d.y, d.w, d.h);
        r({ url: c.toDataURL("image/png"), rects: o });
      } catch {
        r(null);
      }
    }, n.onerror = () => r(null), n.src = e;
  });
}
const wp = [
  "not working",
  "doesn't work",
  "does not work",
  "doesnt work",
  "broken",
  "pls fix",
  "please fix",
  "fix it",
  "help"
], Ry = /\b(when i|steps?|click|clicked|clicking|tap|tapped|then|go to|navigate|reload|refresh|press|select|enter)\b/i, Ty = /(https?:\/\/|\s\/[a-z0-9]|^\/[a-z0-9])/i, Ay = /\b(expected?|should|instead|supposed to|meant to|i wanted)\b/i, Ly = /* @__PURE__ */ new Set([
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
]), _y = { needs: "Needs detail", good: "Good", great: "Great" };
function Iy(e) {
  let t = e;
  for (const r of wp) t = t.split(r).join(" ");
  return t;
}
function Oy(e) {
  const t = e.split(/[^a-z0-9]+/i).filter(Boolean);
  let r = 0;
  for (const n of t)
    n.length < 3 || Ly.has(n) || r++;
  return r;
}
function xp(e) {
  const t = (e || "").trim(), r = t.toLowerCase(), n = Iy(r), i = Oy(n), s = t.length > 0 && wp.some((u) => r.includes(u)) && i < 3, o = i >= 3 && t.length >= 12, c = Ay.test(r), l = Ry.test(r) || Ty.test(t), d = { problem: o, expected: c, repro: l }, a = (o ? 1 : 0) + (c ? 1 : 0) + (l ? 1 : 0), h = a >= 3 ? "great" : a === 2 ? "good" : "needs";
  return { score: a, coverage: d, level: h, label: _y[h], vague: s };
}
function Ny(e) {
  const t = (e || "").trim();
  return t.length <= 15 ? !1 : xp(t).level !== "great";
}
const Py = [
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
function zy(e) {
  const t = (e || "").toLowerCase();
  return t ? Py.some((r) => t.includes(r)) : !1;
}
const ko = 8, $y = 1500, eu = "klavity_walk";
function tu(e) {
  try {
    e ? sessionStorage.setItem(eu, "1") : sessionStorage.removeItem(eu);
  } catch {
  }
}
const Dy = ':host{all:initial}*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}.bar{position:fixed;right:20px;top:50%;transform:translateY(-50%);width:210px;pointer-events:auto;background:#fff;color:#19140f;border:1px solid #e0ddf2;border-radius:14px;box-shadow:0 12px 40px rgba(28,22,40,.28);padding:14px;display:flex;flex-direction:column;gap:9px}.t{font-size:14px;font-weight:700}.s{font-size:12px;color:#574f45;line-height:1.4}button{border-radius:9px;padding:9px 12px;font-size:13.5px;font-weight:600;cursor:pointer;border:1px solid #d8d4ea;background:#fff;color:#19140f}button:focus-visible,textarea:focus-visible{outline:2px solid #4f46e5;outline-offset:2px}button:disabled{opacity:.5;cursor:default}.p{background:#4f46e5;border-color:#4f46e5;color:#fff}.row{display:flex;gap:8px}.row button{flex:1}.dim{position:fixed;inset:0;pointer-events:auto;background:rgba(10,8,14,.45);display:grid;place-items:center}.box{width:440px;max-width:92vw;background:#fff;color:#19140f;border-radius:14px;box-shadow:0 20px 60px rgba(28,22,40,.32);padding:16px;display:flex;flex-direction:column;gap:10px}.box img{width:100%;max-height:210px;object-fit:contain;background:#f1f0f7;border:1px solid #e0ddf2;border-radius:9px}textarea{width:100%;min-height:84px;resize:vertical;border:1px solid #c9c4e0;border-radius:9px;padding:10px;font-size:14px;color:#19140f;background:#fff}';
function Fy(e) {
  const t = (e.initial || []).slice(0, ko), r = document.createElement("div");
  r.setAttribute("data-klavity-ui", "walkthrough"), r.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none";
  const n = r.attachShadow({ mode: "open" });
  n.innerHTML = `<style>${Dy}</style><div id="ui"></div>`;
  const i = n.getElementById("ui"), s = (f) => n.getElementById(f);
  for (const f of ["keydown", "keyup", "keypress"]) r.addEventListener(f, (y) => y.stopPropagation());
  let o = !1, c;
  const l = new Promise((f) => {
    c = f;
  }), d = (f) => {
    o || (o = !0, tu(!1), Je(r), c(f));
  }, a = () => {
    var f;
    try {
      (f = e.onChange) == null || f.call(e, t.slice());
    } catch {
    }
  }, h = (f) => `${f} issue${f === 1 ? "" : "s"}`;
  function u() {
    const f = t.length, y = f >= ko;
    i.innerHTML = `<div class="bar" role="region" aria-label="Walkthrough"><div class="t" id="count" role="status">${f ? `${h(f)} marked` : "Walkthrough"}</div><div class="s">${y ? `That's the limit of ${ko}. Finish to review them.` : "Use your app as normal. Mark each problem you find."}</div><button class="p" id="mark"${y ? " disabled" : ""}>Mark issue</button><div class="row"><button id="finish"${f ? "" : " disabled"}>Finish</button><button id="cancel">Cancel</button></div></div>`, s("mark").onclick = () => {
      g();
    }, s("finish").onclick = () => d(t.slice()), s("cancel").onclick = () => {
      t.length ? p() : d(null);
    };
  }
  function p() {
    i.innerHTML = `<div class="bar" role="alertdialog" aria-label="Cancel walkthrough"><div class="t">Discard ${h(t.length)}?</div><div class="s">The pictures and notes you marked will be deleted.</div><div class="row"><button class="p" id="keep">Keep</button><button id="discard">Discard</button></div></div>`, s("keep").onclick = u, s("discard").onclick = () => d(null), s("keep").focus();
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
    if (o) return;
    r.style.display = "", i.innerHTML = `<div class="dim"><div class="box" role="dialog" aria-modal="true" aria-label="Describe this issue"><div class="t">What's wrong here?</div><div id="pic"></div><textarea id="note" maxlength="${$y}" aria-label="Describe the issue" placeholder="For example: the total doesn't match the rows"></textarea><div class="row"><button id="back">Cancel</button><button class="p" id="save" disabled>Add issue</button></div></div></div>`;
    const M = s("pic");
    if (y) {
      const E = document.createElement("img");
      E.alt = "Picture of the page", E.src = y, M.appendChild(E);
    } else
      M.className = "s", M.textContent = "This page couldn't be pictured. Your note will still be saved.";
    const v = s("note"), w = s("save"), L = () => {
      const E = v.value.trim();
      E && (t.push({ id: `wk_${Date.now().toString(36)}_${t.length}`, note: E, shot: y, pageUrl: f }), a(), u());
    };
    v.oninput = () => {
      w.disabled = !v.value.trim();
    }, v.onkeydown = (E) => {
      E.key === "Escape" ? (E.preventDefault(), u()) : E.key === "Enter" && (E.ctrlKey || E.metaKey) && (E.preventDefault(), L());
    }, w.onclick = L, s("back").onclick = u, v.focus();
  }
  return tu(!0), document.body.appendChild(r), u(), a(), { done: l, dispose: () => {
    o || (o = !0, Je(r));
  } };
}
function Sp(e) {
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
function Ep(e, t) {
  let r;
  try {
    r = new URL(e);
  } catch {
    return e;
  }
  const n = [
    ["utm_source", Sp(t.source)],
    ["utm_medium", t.medium || "widget"],
    ["utm_campaign", t.campaign]
  ];
  t.ref && n.push(["utm_content", t.ref]);
  try {
    for (const [i, s] of n)
      s && !r.searchParams.has(i) && r.searchParams.set(i, s);
    return r.toString();
  } catch {
    return e;
  }
}
async function Uy() {
  try {
    const e = navigator.permissions;
    if (!(e != null && e.query)) return !1;
    const t = await e.query({ name: "display-capture" });
    return (t == null ? void 0 : t.state) === "granted";
  } catch {
    return !1;
  }
}
function By() {
  try {
    return location.host || location.hostname || "this site";
  } catch {
    return "this site";
  }
}
let qy = 0;
function Wy(e) {
  const t = e.host || By(), r = "kl-shp-" + ++qy, n = document.createElement("div");
  n.className = "kl-shp " + r, n.setAttribute("role", "status");
  const i = document.createElement("style");
  i.textContent = `
    .kl-shp{position:absolute;width:288px;max-width:calc(100vw - 24px);box-sizing:border-box;background:#fff;color:#2a2f3a;
      border:1px solid #e6e3f5;border-radius:16px;padding:13px 13px 14px;box-shadow:0 26px 60px -20px rgba(40,30,80,.5);
      font-family:system-ui,-apple-system,"Segoe UI",sans-serif;z-index:2147483647;opacity:0;transform:translateY(6px);
      transition:opacity .18s ease,transform .18s cubic-bezier(.2,.7,.2,1);pointer-events:none;}
    .kl-shp.kl-show{opacity:1;transform:translateY(0);pointer-events:auto;}
    .kl-shp .kl-shp-hd{display:flex;align-items:center;gap:8px;margin:2px 0 10px;}
    .kl-shp .kl-shp-k{flex:0 0 auto;width:22px;height:22px;border-radius:6px;background:#6366f1;color:#fff;display:grid;place-items:center;font-weight:800;font-size:12px;}
    .kl-shp .kl-shp-hd b{font-size:13px;font-weight:800;letter-spacing:-.01em;line-height:1.2;}
    .kl-shp .kl-shp-dlg{border:1px solid #33383f;border-radius:12px;overflow:hidden;background:#202124;color:#e8eaed;box-shadow:0 6px 18px -6px rgba(0,0,0,.55);}
    .kl-shp .kl-shp-dh{padding:11px 12px 2px;}
    .kl-shp .kl-shp-dt{font-size:12px;font-weight:700;color:#e8eaed;line-height:1.25;}
    .kl-shp .kl-shp-ds{font-size:10.5px;color:#9aa0a6;margin-top:3px;line-height:1.3;}
    .kl-shp .kl-shp-prev{margin:10px 12px 6px;border:1.5px solid #1a73e8;border-radius:8px;overflow:hidden;background:#fff;}
    .kl-shp .kl-shp-shot{height:74px;background:linear-gradient(180deg,#fff,#f3f5f8);position:relative;}
    .kl-shp .kl-shp-shot:before{content:"";position:absolute;left:0;top:0;bottom:0;width:26px;background:#f7f8fa;border-right:1px solid #eceef2;}
    .kl-shp .kl-shp-shot:after{content:"";position:absolute;left:36px;right:10px;top:12px;height:8px;border-radius:3px;background:#e7ebf1;box-shadow:0 16px 0 -2px #eef1f5,0 30px 0 -2px #eef1f5,0 44px 0 -2px #eef1f5;}
    .kl-shp .kl-shp-cap{display:flex;align-items:center;gap:7px;padding:6px 8px;background:#fff;border-top:1px solid #eef1f5;}
    .kl-shp .kl-shp-fav{flex:0 0 auto;width:15px;height:15px;border-radius:4px;background:linear-gradient(135deg,#ef4444,#f97316);display:grid;place-items:center;color:#fff;font-size:8px;font-weight:800;}
    .kl-shp .kl-shp-rt{font-size:10.5px;color:#3c4043;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
    .kl-shp .kl-shp-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:8px 12px 11px;}
    .kl-shp .kl-shp-cancel{font-size:11px;font-weight:700;color:#c9ccd1;background:#33373d;border-radius:999px;padding:6px 14px;}
    .kl-shp .kl-shp-allow{position:relative;font-size:11px;font-weight:800;color:#fff;background:#1a73e8;border-radius:999px;padding:6px 18px;box-shadow:0 4px 12px -3px rgba(26,115,232,.7);}
    .kl-shp .kl-shp-allow:after{content:"";position:absolute;inset:-3px;border-radius:999px;border:2px solid #1a73e8;opacity:0;animation:kl-shp-ring 1.8s ease-out infinite;}
    .kl-shp .kl-shp-steer{display:flex;gap:7px;align-items:flex-start;margin-top:11px;font-size:12px;line-height:1.45;color:#4b5160;}
    .kl-shp .kl-shp-n{flex:0 0 auto;width:16px;height:16px;border-radius:50%;background:#6366f1;color:#fff;font-size:10px;font-weight:800;display:grid;place-items:center;margin-top:1px;}
    .kl-shp .kl-shp-steer b{color:#2a2f3a;font-weight:800;}
    .kl-shp .kl-shp-tail{position:absolute;width:13px;height:13px;background:#fff;border-right:1px solid #e6e3f5;border-bottom:1px solid #e6e3f5;}
    @keyframes kl-shp-ring{0%{opacity:.6;transform:scale(1)}70%{opacity:0;transform:scale(1.14)}100%{opacity:0}}
    @media (prefers-reduced-motion: reduce){.kl-shp{transition:none!important}.kl-shp .kl-shp-allow:after{animation:none!important}}
  `;
  const s = document.createElement("div");
  s.className = "kl-shp-hd";
  const o = document.createElement("span");
  o.className = "kl-shp-k", o.textContent = "K";
  const c = document.createElement("b");
  c.textContent = e.title, s.append(o, c);
  const l = document.createElement("div");
  l.className = "kl-shp-dlg";
  const d = document.createElement("div");
  d.className = "kl-shp-dh";
  const a = document.createElement("div");
  a.className = "kl-shp-dt", a.textContent = `Allow ${t} to see this tab?`;
  const h = document.createElement("div");
  h.className = "kl-shp-ds", h.textContent = "The site will be able to see the contents of this tab", d.append(a, h);
  const u = document.createElement("div");
  u.className = "kl-shp-prev";
  const p = document.createElement("div");
  p.className = "kl-shp-shot";
  const g = document.createElement("div");
  g.className = "kl-shp-cap";
  const f = document.createElement("span");
  f.className = "kl-shp-fav", f.textContent = (t[0] || "K").toUpperCase();
  const y = document.createElement("span");
  y.className = "kl-shp-rt", y.textContent = "This tab", g.append(f, y), u.append(p, g);
  const M = document.createElement("div");
  M.className = "kl-shp-foot";
  const v = document.createElement("span");
  v.className = "kl-shp-cancel", v.textContent = "Cancel", v.style.cursor = "pointer", v.addEventListener("click", (T) => {
    var P;
    T.stopPropagation(), n.classList.remove("kl-show");
    try {
      (P = e.onCancel) == null || P.call(e);
    } catch {
    }
  });
  const w = document.createElement("span");
  w.className = "kl-shp-allow", w.textContent = "Allow", M.append(v, w), l.append(d, u, M);
  const L = document.createElement("div");
  L.className = "kl-shp-steer";
  const E = document.createElement("span");
  E.className = "kl-shp-n", E.textContent = "1";
  const S = document.createElement("span");
  return S.textContent = e.steer, L.append(E, S), n.append(i, s, l, L), n;
}
const Hy = 100 * 1024 * 1024, jy = 8 * 1024 * 1024, Yy = 110 * 1024 * 1024, ru = 5 * 1024 * 1024 * 1024, Vy = /\.(mp4|m4v|mov|webm|avi|mkv|ogv|3gp)$/i;
function Ky(e) {
  return /^video\//i.test(e.type || "") ? !0 : (!e.type || e.type === "application/octet-stream") && Vy.test(e.name || "");
}
function Cp(e) {
  return e.size > (Ky(e) ? Hy : jy);
}
function Xy(e) {
  const t = [], r = [];
  for (const i of e || []) (Cp(i) ? r : t).push(i);
  let n = t.reduce((i, s) => i + s.size, 0);
  for (; n > Yy && t.length; ) {
    let i = 0;
    for (let o = 1; o < t.length; o++) t[o].size > t[i].size && (i = o);
    const [s] = t.splice(i, 1);
    n -= s.size, r.push(s);
  }
  return { inline: t, large: r };
}
function Gy(e, t = {}, r = fetch) {
  const n = e.replace(/\/+$/, "");
  return async (i) => {
    const s = i.query ? "?" + new URLSearchParams(i.query).toString() : "", o = {};
    !t.firstParty && t.token && (o.authorization = "Bearer " + t.token);
    let c;
    i.bytes ? (o["content-type"] = "application/octet-stream", c = i.bytes) : i.json !== void 0 && (o["content-type"] = "application/json", c = JSON.stringify(i.json));
    const l = await r(n + i.path + s, { method: "POST", headers: o, body: c, ...t.firstParty ? { credentials: "include" } : {} });
    return { status: l.status, text: await l.text().catch(() => "") };
  };
}
class li extends Error {
  constructor(t, r) {
    super(t), this.name = "LargeUploadError", this.retryable = r;
  }
}
function vo(e) {
  try {
    return JSON.parse(e.trim() || "{}");
  } catch {
    return {};
  }
}
const Jy = (e) => new Promise((t) => setTimeout(t, e)), Wi = [1e3, 2e3, 4e3, 8e3, 15e3, 3e4];
async function Zy(e) {
  var t;
  if (e.blob) return e.blob;
  if (e.dataUrl) {
    const r = e.dataUrl.indexOf(","), n = e.dataUrl.slice(0, r), i = e.dataUrl.slice(r + 1), s = e.type || ((t = /data:([^;,]+)/.exec(n)) == null ? void 0 : t[1]) || "application/octet-stream";
    if (/;base64/i.test(n)) {
      const o = atob(i), c = new Uint8Array(o.length);
      for (let l = 0; l < o.length; l++) c[l] = o.charCodeAt(l);
      return new Blob([c], { type: s });
    }
    return new Blob([decodeURIComponent(i)], { type: s });
  }
  throw new li(`"${e.name}" has no data to upload.`, !1);
}
async function Qy(e, t, r = {}) {
  var g;
  const n = r.sleep ?? Jy, i = await Zy(t), s = i.size, o = t.type || i.type || "application/octet-stream", c = async (f, y = [200]) => {
    let M = "";
    for (let v = 0; ; v++) {
      let w = null;
      try {
        w = await e(f);
      } catch (L) {
        M = String((L == null ? void 0 : L.message) || L);
      }
      if (w) {
        if (y.includes(w.status)) return w;
        const L = vo(w.text).error;
        if (!(w.status === 0 || w.status === 429 || w.status >= 500)) throw new li(L || `Upload of "${t.name}" failed (${w.status}).`, w.status === 410);
        M = L || `HTTP ${w.status}`;
      }
      if (v >= Wi.length) throw new li(`Couldn't upload "${t.name}" — check your connection and try again. (${M})`, !0);
      await n(Wi[v]);
    }
  }, l = vo((await c({ path: "/api/uploads/start", json: { project_id: r.projectId || "", filename: t.name, content_type: o, size: s } })).text), d = String(l.token || ""), a = Number(l.chunk_bytes), h = Number(l.chunks);
  if (!d || !(a > 0) || !(h > 0)) throw new li(`Upload of "${t.name}" could not start.`, !0);
  let u = 0;
  const p = async (f) => {
    const y = new Uint8Array(await i.slice(f * a, Math.min(s, (f + 1) * a)).arrayBuffer());
    return await c({ path: "/api/uploads/chunk", query: { token: d, n: String(f) }, bytes: y }), y.byteLength;
  };
  for (let f = 0; f < h; f++) {
    u += await p(f);
    try {
      (g = r.onProgress) == null || g.call(r, u, s);
    } catch {
    }
  }
  for (let f = 0; f < 4; f++) {
    const y = await c({ path: "/api/uploads/complete", json: { token: d } }, [200, 409]), M = vo(y.text);
    if (y.status === 200 && typeof M.ref == "string" && M.ref) return M.ref;
    if (y.status === 409 && Array.isArray(M.missing) && M.missing.length) {
      for (const v of M.missing) Number.isInteger(v) && v >= 0 && v < h && await p(v);
      continue;
    }
    await n(Wi[Math.min(f, Wi.length - 1)]);
  }
  throw new li(`Couldn't finish uploading "${t.name}". Please try again.`, !0);
}
async function eb(e, t, r = {}) {
  const { inline: n, large: i } = Xy(e);
  if (!i.length) return { inline: e ? e.slice() : [], refs: [] };
  const s = i.reduce((l, d) => l + d.size, 0);
  let o = 0;
  const c = [];
  for (const l of i)
    c.push(await Qy(t, l, { ...r, onProgress: (d) => {
      var a;
      return (a = r.onProgress) == null ? void 0 : a.call(r, o + d, s);
    } })), o += l.size;
  return { inline: n, refs: c };
}
const tb = 1, rb = 6, nb = 1.08;
function ib(e, t = tb, r = rb) {
  return Number.isFinite(e) ? Math.min(r, Math.max(t, e)) : t;
}
function sb(e, t = nb) {
  return e < 0 ? t : 1 / t;
}
function ob(e) {
  return e ? "transform .1s ease-out" : "transform .34s cubic-bezier(.22,1.24,.32,1)";
}
function Mp(e, t) {
  return t > 0 ? e.width / t : 1;
}
function ab(e, t, r, n, i, s) {
  const o = (e - r.left - s.panX) / n, c = (t - r.top - s.panY) / n;
  return { panX: e - r.left - i * o, panY: t - r.top - i * c };
}
function lb(e, t, r, n, i, s) {
  const o = Mp(t, i) * n, c = (p) => Math.min(i, Math.max(0, p)), l = (p) => Math.min(s, Math.max(0, p)), d = o > 0 ? c((e.left - t.left - r.panX) / o) : 0, a = o > 0 ? c((e.right - t.left - r.panX) / o) : i, h = o > 0 ? l((e.top - t.top - r.panY) / o) : 0, u = o > 0 ? l((e.bottom - t.top - r.panY) / o) : s;
  return { x: d, y: h, w: Math.max(0, a - d), h: Math.max(0, u - h) };
}
function cb(e, t, r, n, i, s) {
  const o = r > 0 ? e / r * i : 0, c = n > 0 ? t / n * s : 0;
  return { ix: Math.min(i, Math.max(0, o)), iy: Math.min(s, Math.max(0, c)) };
}
function ub(e, t, r, n, i, s) {
  const o = Mp(n, s) * i, c = (r.left + r.right) / 2, l = (r.top + r.bottom) / 2;
  return { panX: c - n.left - o * e, panY: l - n.top - o * t };
}
function db(e) {
  return Ep("https://klavity.in", {
    campaign: "powered-by",
    medium: "annotation-editor",
    source: "snap-widget",
    // utm_content = the customer project id, or (when we don't have one) the embedding host, so we can still
    // see who clicked.
    ref: e || Sp()
  });
}
function pb(e) {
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
function hb(e, t, r) {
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
function nu(e) {
  let t = Ne(String(e ?? ""));
  return t = t.replace(/`([^`\n]+)`/g, (r, n) => `<span class="kl-mk">\`</span><code>${n}</code><span class="kl-mk">\`</span>`), t = t.replace(/\*([^*\n]+)\*/g, (r, n) => `<span class="kl-mk">*</span><b>${n}</b><span class="kl-mk">*</span>`), t = t.replace(/_([^_\n]+)_/g, (r, n) => `<span class="kl-mk">_</span><i>${n}</i><span class="kl-mk">_</span>`), t = t.replace(/~([^~\n]+)~/g, (r, n) => `<span class="kl-mk">~</span><s>${n}</s><span class="kl-mk">~</span>`), t = t.replace(/\n/g, "<br>"), t;
}
function wo(e) {
  let t = "";
  const r = (n) => {
    for (const i of Array.from(n.childNodes))
      if (i.nodeType === 3)
        t += i.textContent || "";
      else if (i.nodeName === "BR")
        t += `
`;
      else if (i.nodeType === 1) {
        const s = i;
        /^(DIV|P)$/.test(s.nodeName) && t && !t.endsWith(`
`) && (t += `
`), r(s);
      }
  };
  return r(e), t;
}
const $a = [
  { label: "High", priority: "P1", severity: "C1" },
  { label: "Medium", priority: "P2", severity: "C2" },
  { label: "Low", priority: "P3", severity: "C3" }
];
function fb(e) {
  var t;
  return ((t = $a.find((r) => r.priority === String(e || "").toUpperCase())) == null ? void 0 : t.label) || "";
}
function mb(e) {
  const t = (o) => {
    const c = /^\s*(?:(\d+):)?(\d{1,2}):(\d{2})\s*$/.exec(o) || /^\s*()(\d+)\s*$/.exec(o);
    return c ? c[3] === void 0 ? Number(c[2]) : Number(c[1] || 0) * 3600 + Number(c[2]) * 60 + Number(c[3]) : null;
  }, [r, n] = String(e || "").split(/\s*[–—-]\s*/), i = r ? t(r) : null, s = n ? t(n) : null;
  return { startSec: i, endSec: i != null && s != null && s <= i ? null : s };
}
function gb(e, t) {
  const r = String(e || "").split(`
`).map((n) => n.replace(/\*/g, "").trim()).filter(Boolean);
  return r.length && r[0] === String(t || "").trim() && r.shift(), r.join(" ").replace(/\s+/g, " ").trim();
}
function Rp(e, t, r = 960, n = 6e3) {
  return new Promise((i) => {
    let s = !1;
    const o = document.createElement("video"), c = (d) => {
      if (!s) {
        s = !0, clearTimeout(l);
        try {
          o.removeAttribute("src"), o.load();
        } catch {
        }
        i(d);
      }
    }, l = setTimeout(() => c(null), n);
    o.muted = !0, o.preload = "auto", o.setAttribute("playsinline", ""), o.onerror = () => c(null), o.onloadedmetadata = () => {
      const d = isFinite(o.duration) && o.duration > 0 ? o.duration : t + 1;
      try {
        o.currentTime = Math.max(0, Math.min(t, d - 0.1));
      } catch {
        c(null);
      }
    }, o.onseeked = () => {
      try {
        const d = o.videoWidth, a = o.videoHeight;
        if (!d || !a) return c(null);
        const h = Math.min(1, r / d), u = document.createElement("canvas");
        u.width = Math.round(d * h), u.height = Math.round(a * h);
        const p = u.getContext("2d");
        if (!p) return c(null);
        p.drawImage(o, 0, 0, u.width, u.height), c(u.toDataURL("image/jpeg", 0.82));
      } catch {
        c(null);
      }
    };
    try {
      o.src = e;
    } catch {
      c(null);
    }
  });
}
const yb = 8;
function bb(e, t = yb) {
  const r = Number(e);
  if (!isFinite(r) || r <= 0) return [];
  const n = Math.max(2, Math.min(t, Math.ceil(r / 10)));
  return Array.from({ length: n }, (i, s) => Math.round((s + 0.5) * r / n * 10) / 10);
}
async function kb(e, t) {
  const r = [];
  for (const n of bb(t)) {
    const i = await Rp(e, n, 768, 4e3);
    if (!i) break;
    r.push({ atSec: n, dataUrl: i });
  }
  return r;
}
function iu(e) {
  const t = Array.isArray(e.stepsToReproduce) ? e.stepsToReproduce : [];
  return !e.actualResult && !e.expectedResult && !t.length ? String(e.description || "").trim() : Tp({
    summary: String(e.title || "").trim(),
    actualResult: e.actualResult || "",
    expectedResult: e.expectedResult || "",
    stepsToReproduce: t,
    suggestedSeverity: e.suggestedSeverity || "",
    suggestedPriority: e.suggestedPriority || ""
  });
}
function Da(e, t) {
  const r = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`, n = typeof e == "number" && isFinite(e) && e >= 0 ? e : null, i = typeof t == "number" && isFinite(t) && t >= 0 ? t : null;
  return n == null ? i == null ? "" : r(i) : i == null || i <= n ? r(n) : `${r(n)}–${r(i)}`;
}
function su(e, t) {
  const r = String(e.description || "").trim(), n = String(t.reporterNote || "").trim(), i = Da(e.startSec, e.endSec), s = i ? ` — this issue is at ${i} of the attached recording` : "";
  if (t.primary) {
    const c = n && n !== r ? `${r}

Reporter note:
${n}` : r;
    return s ? `${c}

—
Split from a Record me walkthrough${s}.` : c;
  }
  const o = t.videoKey ? `${t.videoKey}${t.videoTitle ? ` (“${t.videoTitle}”)` : ""}` : t.videoTitle ? `“${t.videoTitle}”` : "";
  return `${r}

—
Split from a Record me walkthrough${s}.${o ? ` Related: ${o}.` : ""}`;
}
function Tp(e) {
  const t = [];
  e.summary && t.push(`*${e.summary}*`);
  const r = [];
  if (e.actualResult && r.push(`*Actual:* ${e.actualResult}`), e.expectedResult && r.push(`*Expected:* ${e.expectedResult}`), r.length && t.push(r.join(`
`)), e.stepsToReproduce && e.stepsToReproduce.length) {
    const n = e.stepsToReproduce.map((i, s) => `${s + 1}. ${i}`).join(`
`);
    t.push(`*Steps to reproduce:*
${n}`);
  }
  return (e.suggestedSeverity || e.suggestedPriority) && t.push(`*Severity: ${e.suggestedSeverity}* · Priority: ${e.suggestedPriority}`), t.join(`

`);
}
function vb(e) {
  const t = /^fb_([0-9a-f]{8})[0-9a-f-]+$/i.exec(e);
  return t ? "fb_" + t[1] : e;
}
const wb = /^[A-Za-z][A-Za-z0-9]{1,9}-\d+$/;
function xb(e) {
  if (!e) return "";
  try {
    const t = new URL(e);
    if (t.protocol !== "https:" && t.protocol !== "http:") return "";
    const r = t.pathname.split("/").filter(Boolean).pop() || "";
    return wb.test(r) ? r : "";
  } catch {
    return "";
  }
}
function xo(e, t) {
  return xb(t) || vb(e);
}
function So(e) {
  if (!e) return "";
  try {
    const t = new URL(e);
    return t.protocol === "https:" || t.protocol === "http:" ? t.href : "";
  } catch {
    return "";
  }
}
function Gt(e) {
  return typeof e == "string" ? { dataUrl: e } : { dataUrl: e.dataUrl, quality: e.quality, suggestSharp: e.suggestSharp, blank: e.blank };
}
function ou(e) {
  return e.screenCaptureDefault && typeof e.onCaptureSharp == "function" ? "screen" : typeof e.onCaptureViewport == "function" ? "viewport" : typeof e.onCaptureFull == "function" ? "full" : "none";
}
function Sb(e) {
  const t = e && typeof e == "object" && "name" in e ? String(e.name) : "";
  return t === "NotAllowedError" || t === "AbortError" || t === "NotFoundError" || t === "InvalidStateError";
}
const Eb = {
  "real-pixel": { label: "Sharp", iconName: "check-circle", degraded: !1 },
  rendered: { label: "Rendered", iconName: "image", degraded: !0 },
  wireframe: { label: "Wireframe", iconName: "triangle-alert", degraded: !0 }
};
function Fa(e) {
  return (e.type || "").toLowerCase().startsWith("video/") || /\.(mp4|m4v|mov|webm|avi|mkv|ogv|3gp)$/i.test(e.name || "");
}
function Cb(e) {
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
const Mb = "image/*,.heic,.heif,video/*,.pdf,.log,.har,.txt,.json,.csv,.zip,.xml,.yml,.yaml", Rb = 100, Tb = Rb * 1024 * 1024;
function Ab(e) {
  return (e.type || "").toLowerCase().startsWith("image/") || /\.(heic|heif|png|jpe?g|gif|webp|bmp|avif|svg)$/i.test(e.name || "");
}
function an(e) {
  return Fa(e) ? "video" : Ab(e) ? "image" : "file";
}
function Lb(e, t) {
  if (e.size <= t.capBytes) return { overCap: !1 };
  const r = Math.round(t.capBytes / 1024 / 1024), n = t.role === "owner" || t.role === "admin" || t.role === "member", s = `${e.name ? `"${e.name}"` : "This file"} is over the ${r}MB limit on your plan.`, o = n ? { kind: "upgrade", label: "Request upgrade", url: t.upgradeUrl, reason: "storage_over_cap", hint: "or attach a smaller file" } : { kind: "ask-team", label: "Request upgrade", reason: "storage_over_cap", hint: "or attach a smaller file" };
  return { overCap: !0, message: s, cta: o };
}
function Hi(e) {
  return e == null || typeof e != "number" || !isFinite(e) ? null : Math.max(0, Math.min(100, Math.round(e)));
}
function _b(e, t, r = {}) {
  var hc, fc, mc, gc, yc, bc, kc;
  const n = kp(r);
  let i = !!n.maskNumbers;
  const s = document.createElement("div");
  s.setAttribute("data-klavity-ui", "composer"), s.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;";
  const o = s.attachShadow({ mode: "open" });
  document.body.appendChild(s);
  let c = [], l = !1, d = [], a = [], h = [], u = null, p = [], g = !1, f = !1, y = !1, M = !1;
  const v = !!t.onMinimize, w = v ? 8 : 5, L = 3e4, E = 10 * 1024 * 1024, S = !!t.allowFileAttachments, T = 5, P = !!t.largeFileUploads && !(t.maxFileBytes && t.maxFileBytes > 0), D = t.maxFileBytes && t.maxFileBytes > 0 ? t.maxFileBytes : P ? ru : Tb, z = t.reporterRole ?? "anon", re = t.upgradeUrl, G = P ? ru * T : Math.max(120 * 1024 * 1024, D + 20 * 1024 * 1024);
  let _ = Array.isArray(t.initialFiles) ? t.initialFiles.filter(Boolean) : [], qe = _.slice();
  const Xe = /* @__PURE__ */ new WeakMap(), ve = () => typeof URL < "u" && typeof URL.createObjectURL == "function", ye = (m) => Xe.get(m) || m.dataUrl, Pe = (m) => {
    const b = Xe.get(m);
    if (b) {
      try {
        URL.revokeObjectURL(b);
      } catch {
      }
      Xe.delete(m);
    }
  };
  for (const m of _)
    if (m.blob && ve())
      try {
        Xe.set(m, URL.createObjectURL(m.blob));
      } catch {
      }
  let We = null;
  const Ue = !!(t.allowRecording && t.onRecord), me = t.allowWalkthrough === !0, tt = me || Ue && !!t.onSplitRecording, U = Ey({
    hasEndpoint: !!t.onDictate,
    mediaRecorderSupported: cs.isSupported(),
    webSpeechSupported: ci.isSupported()
  }), te = U !== "none", ae = 2;
  let ie = t.initialRecordings && Array.isArray(t.initialRecordings) ? [...t.initialRecordings] : [], be = ie.map((m) => m.id || m.dataUrl).join("|");
  const Ce = t.issueTypes && t.issueTypes.length ? t.issueTypes : null, le = {}, mt = /* @__PURE__ */ new Map(), oe = /* @__PURE__ */ new Map(), ze = /* @__PURE__ */ new Map(), Se = /* @__PURE__ */ new Map();
  let $e = 0, Te = null;
  const Le = () => {
    const m = Object.keys(le);
    if (!m.length && !Te) return null;
    const b = {};
    if (m.length) {
      const k = {};
      for (const x of m) k[x] = le[x];
      const C = le[0] ?? le[Number(m[0])] ?? {};
      Object.assign(b, C, { byIndex: k });
    }
    return Te && (b.selector = Te.selector, b.selectorText = Te.text), b;
  };
  let At = e, Ve = 0, Ge = null, ke = null, Tr = null, Ar = t.replayState === "attached", Kr = null, Xr = null, Ie = "idle", je = null, nt = null, er = null, ge = null, St = null, Dt = !1, ce = "", fe = 0, he = null, st = !1, ot = "", Lt = null, Ft = null, dt = null, Ut = null, Ye = !1;
  const Ml = [];
  function Rl(m) {
    if (typeof window > "u") return;
    const b = () => {
      Ye || m();
    };
    window.addEventListener("beforeunload", b), window.addEventListener("pagehide", b), Ml.push(() => {
      window.removeEventListener("beforeunload", b), window.removeEventListener("pagehide", b);
    });
  }
  const jh = 4e3, Yh = 5e3, it = {}, gt = {}, Gn = (m) => m ? JSON.parse(JSON.stringify(m)) : null, Gr = (m) => {
    var b;
    try {
      (b = t.onAnnotationsChanged) == null || b.call(t, m, Gn(le[m]));
    } catch {
    }
  }, Vh = () => {
    const m = {};
    for (const b of Object.keys(le)) {
      const k = le[b];
      k && (m[Number(b)] = Gn(k));
    }
    return m;
  }, Jn = (m) => ({
    url: c[m],
    compressed: d[m],
    ann: Gn(le[m])
  }), _t = {}, Lr = (m) => {
    zs(m, Jn(m));
  }, zs = (m, b) => {
    (it[m] ?? (it[m] = [])).push(b), delete _t[m];
  }, $s = (m, b) => {
    const k = i ? Se.get(b.url) : ze.get(b.url);
    k ? (c[m] = k, d[m] = t.compressImage ? t.compressImage(k) : Promise.resolve(k)) : (c[m] = b.url, d[m] = b.compressed), b.ann ? le[m] = Gn(b.ann) : delete le[m];
  }, Tl = (m) => {
    const b = it[m];
    if (!b || !b.length) return !1;
    const k = b.pop(), C = gt[m];
    let x = !1;
    for (; C && C.length && C[C.length - 1].mark >= b.length; )
      C.pop(), x = !0;
    return (_t[m] ?? (_t[m] = [])).push({ snap: Jn(m), cropped: x }), $s(m, k), Gr(m), Me(), !0;
  }, Al = (m) => {
    const b = _t[m];
    if (!b || !b.length) return !1;
    const { snap: k, cropped: C } = b.pop(), x = Jn(m);
    return (it[m] ?? (it[m] = [])).push(x), C && (gt[m] ?? (gt[m] = [])).push({ snap: x, mark: it[m].length - 1 }), $s(m, k), Gr(m), Me(), !0;
  }, Ll = (m) => {
    var b;
    return !!((b = it[m]) != null && b.length);
  }, _l = (m) => {
    var b;
    return !!((b = _t[m]) != null && b.length);
  }, Kh = (m) => {
    const b = gt[m];
    if (!b || !b.length) return !1;
    const { snap: k, mark: C } = b.pop();
    return it[m] && (it[m].length = Math.min(it[m].length, C)), delete _t[m], $s(m, k), Gr(m), Me(), !0;
  }, Il = document.createElement("style");
  Il.textContent = `
    ${ky(n)}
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
    /* KLA-601: the Screen-decline NUDGE — an action-oriented callout anchored to the Screen button after the
       reporter cancels the share picker (we keep the rendered fallback). It reuses the floating-tip shell but
       is DISMISSIBLE (its own close affordance / auto-hide), captures pointer events, and gets an accent hairline
       + a small arrow so it reads as a proactive tip, not the passive hover tooltip. Shown at most once/session. */
    .kl-float-tip.kl-nudge{pointer-events:auto;box-shadow:0 0 0 1.5px var(--kl-accent),0 12px 30px rgba(20,16,40,.26);}
    .kl-float-tip.kl-nudge .kl-nudge-row{display:flex;align-items:flex-start;gap:8px;}
    .kl-float-tip.kl-nudge .kl-nudge-x{flex:none;margin:-2px -2px 0 auto;width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;padding:0;border:none;border-radius:6px;background:transparent;color:var(--kl-muted);cursor:pointer;transition:background .15s ease,color .15s ease;}
    .kl-float-tip.kl-nudge .kl-nudge-x:hover{background:color-mix(in srgb,var(--kl-accent) 14%,transparent);color:var(--kl-accent);}
    .kl-float-tip.kl-nudge .kl-nudge-x:focus-visible{outline:2px solid var(--kl-accent);outline-offset:1px;}
    /* Gently pulse the Screen button to draw the eye toward the one-tap retry. */
    @keyframes kl-screen-pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--kl-accent) 60%,transparent);}70%{box-shadow:0 0 0 8px rgba(124,58,237,0);}100%{box-shadow:0 0 0 0 rgba(124,58,237,0);}}
    #klavity-sharp.kl-pulse{animation:kl-screen-pulse 1.4s cubic-bezier(.4,0,.2,1) 3;}
    @media (prefers-reduced-motion:reduce){#klavity-sharp.kl-pulse{animation:none;}}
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
  `, o.appendChild(Il);
  const Jr = document.createElement("div");
  Jr.className = "klavity-overlay";
  const ue = document.createElement("div");
  ue.className = "klavity-modal", ue.innerHTML = `
    ${v ? '<button class="klavity-min" id="klavity-min" type="button" aria-label="Minimize" title="Minimize (keeps your evidence)"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-0.125em" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/></svg></button>' : ""}
    <button class="klavity-x" id="klavity-x" type="button" aria-label="Close" title="Close (Esc)">${ee("x", { size: 16 })}</button>
    <div class="kl-side-head" id="klavity-side-head" aria-hidden="true">New report</div>
    <div class="kl-hero" id="klavity-hero">
      <div class="kl-hero-tools" id="klavity-hero-tools"></div>
      <div class="kl-hero-stage" id="klavity-hero-stage">
        <div class="kl-hero-empty" id="klavity-hero-empty">${ee("image", { size: 34 })}<span id="klavity-hero-empty-txt">Capture or upload a screenshot to start marking it up</span></div>
      </div>
      <div class="klavity-strip" id="klavity-strip"></div>
      ${t.onCaptureSharp ? '<div class="klavity-sharphint" id="klavity-sharphint" role="status" aria-live="polite" hidden></div>' : ""}
    </div>
    <div class="kl-side" id="klavity-side">
      ${t.showTitleField ? '<label class="klavity-title-label" for="klavity-title">Title<input type="text" class="klavity-title" id="klavity-title" maxlength="200" placeholder="One line summarising the issue"></label>' : ""}
      ${Ce ? `<div class="klavity-types" id="klavity-types" role="radiogroup" aria-label="Issue type">${Ce.map((m) => `<button type="button" class="kl-type-chip${m.value === e ? " active" : ""}" data-kind="${Ne(m.value)}" role="radio" aria-checked="${m.value === e ? "true" : "false"}">${Ne(m.label)}${m.mappingLabel ? `<span class="kl-type-map">${Ne(m.mappingLabel)}</span>` : ""}</button>`).join("")}</div>` : `<div class="klavity-toggle">
        <button class="kl-toggle-bug ${e === "bug" ? "active" : ""}"><span class="kl-cap-ic">${ee("bug")}</span>Bug</button>
        <button class="kl-toggle-feat ${e === "feature" ? "active" : ""}"><span class="kl-cap-ic">${ee("lightbulb")}</span>Feature</button>
      </div>`}
      
      
      ${tt ? `<div class="kl-multi" id="klavity-multi">
        <div class="kl-multi-head"><span class="kl-multi-ic">${ee("monitor", { size: 18 })}</span><span class="kl-multi-name">Report Multiple Issues</span><span class="kl-multi-badge">${ee("sparkles", { size: 10 })} AI Powered</span></div>
        <p class="kl-multi-copy">${me ? "Walk through your app and mark each problem. AI writes a separate ticket for every one." : "Record your screen with voice narration. AI will analyse it, identify multiple issues and create separate tickets for you."}</p>
        <button type="button" class="kl-multi-start" id="klavity-multi-start"></button>
        <p class="kl-multi-status" id="klavity-multi-status" role="status" aria-live="polite" hidden></p>
      </div>` : ""}
      <div class="klavity-actions">
        ${t.onCaptureSharp ? `<button id="klavity-sharp" class="kl-cap-primary" aria-label="Snap capture" title="Snap capture" aria-describedby="klavity-sharp-tip"><span class="kl-cap-main"><span class="kl-cap-ic">${ee("app-window")}</span><span class="kl-sharp-label">Snap</span></span><span class="kl-info-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:block"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg></span><span id="klavity-sharp-tip" class="klavity-info-pop" role="tooltip"><b>Snap</b> grabs the <b>whole page — every image, embedded frame, and web font, pixel-perfect</b>${t.snapWithoutSharePrompt ? "." : " using your browser's screen-share. Your browser will ask you to <b>share this tab</b>."}</span></button>` : ""}
        <button id="klavity-full" title="Full Page — capture the whole page, top to bottom"><span class="kl-cap-ic">${ee("camera")}</span><span class="kl-full-label">Full Page</span></button>
        
        <button id="klavity-upload" title="${S ? "Add a screenshot, video, or file (images, MP4, PDF, .log, .har, ...)" : "Upload a screenshot"}"><span class="kl-cap-ic">${ee(S ? "paperclip" : "image")}</span><span class="kl-upload-label">${S ? "Attach" : "Upload"}</span></button>
        ${Ue ? `<button id="klavity-record" title="Record your screen, camera and narration"><span class="kl-cap-ic">${ee("monitor")}</span><span class="kl-record-label">Record me</span></button>` : ""}
        ${t.onRegionCapture ? `<button id="klavity-region"><span class="kl-cap-ic">${ee("scissors")}</span><span class="kl-region-label">Region</span></button>` : ""}
        ${t.onPickElement ? `<button id="klavity-pick" title="Pick the exact element that's broken"><span class="kl-cap-ic">${ee("mouse-pointer-2")}</span><span class="kl-pick-label">Pick element</span></button>` : ""}
      </div>
      ${t.onPickElement ? '<div class="klavity-pickinfo" id="klavity-pickinfo" role="status" aria-live="polite" hidden></div>' : ""}
      
      
      <input type="file" id="klavity-file" accept="${S ? Mb : "image/*,.heic,.heif"}" multiple style="display:none">
      ${S ? `<div class="klavity-attach-hint" id="klavity-attach-hint"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg><span>Images, video, PDF or logs — up to ${D >= 1024 * 1024 * 1024 ? Math.round(D / 1024 / 1024 / 1024) + "GB" : Math.round(D / 1024 / 1024) + "MB"} each</span></div>` : ""}
      
      <div class="klavity-descbar">
        <div class="klavity-counter" id="klavity-counter" hidden>0/${w} images</div>
        ${te ? `<button id="klavity-voice" class="kl-voice-circle" type="button" title="Voice dictation" aria-label="Voice dictation" aria-pressed="false"><span class="kl-cap-ic">${ee("mic")}<span class="kl-vdot"></span><span class="kl-vstop" aria-hidden="true"></span></span><svg class="kl-vring" viewBox="0 0 32 32" aria-hidden="true"><circle class="kl-vring-bg" cx="16" cy="16" r="13" fill="none" stroke-width="2"/><circle class="kl-vring-prog" cx="16" cy="16" r="13" fill="none" stroke-width="2" stroke-dasharray="81.68" stroke-dashoffset="81.68" stroke-linecap="round" transform="rotate(-90 16 16)"/></svg></button>` : ""}
      </div>
      ${S ? '<div class="klavity-capmsg" id="klavity-capmsg" role="alert" hidden></div>' : ""}
      ${S ? '<div class="klavity-files" id="klavity-files" hidden></div>' : ""}
      
      <div class="klavity-error" id="klavity-err"></div>
      <div class="klavity-desc" id="klavity-desc" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Description" data-ph="${e === "feature" ? "Describe the feature you'd like..." : "Describe the bug..."}"></div>
      <div class="klavity-desc-hint" id="klavity-desc-hint" hidden>${ee("sparkles", { size: 13 })}<span>No title needed — we'll auto-generate one for you</span></div>
      ${t.onEnhance ? `<div class="klavity-enhance-row" id="klavity-enhance-row">
        <button type="button" class="klavity-enhance-btn" id="klavity-enhance">${ee("sparkles", { size: 14 })}<span>Enhance with AI</span></button>
        <button type="button" class="klavity-enhance-undo" id="klavity-enhance-undo" hidden>${ee("rotate-cw", { size: 13 })}<span>Undo</span></button>
        <button type="button" class="klavity-enhance-regen" id="klavity-enhance-regen" hidden>${ee("refresh-cw", { size: 13 })}<span>Regenerate</span></button>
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
          <span class="klavity-remail-sugg-check" aria-hidden="true" hidden>${ee("check", { size: 13 })}</span>
        </button>
        <div class="klavity-remail-sugg-hint" id="klavity-remail-sugg-hint">Add it as a contact so the team can reply and tag you. Contacts don't get project access.</div>
      </div>
      
      </div>
      ${te ? '<div class="klavity-voice-status" id="klavity-voice-status" role="status" aria-live="polite" hidden></div>' : ""}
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
          <input type="checkbox" id="klavity-conlog-cb" checked>${ee("file-text", { size: 14 })}<span>Attach console logs</span>
        </label>
      </div>` : ""}
      <button type="button" class="klavity-submit" id="klavity-submit" disabled>Submit</button>
      <div class="klavity-progress" id="klavity-progress" role="progressbar" aria-label="Uploading report"><div class="klavity-progress-fill" id="klavity-progress-fill"></div></div>
    </div>
  `, Jr.appendChild(ue), o.appendChild(Jr);
  const Be = o.getElementById("klavity-sharp"), Ol = o.querySelector(".klavity-info-pop");
  if (Be && Ol) {
    const m = document.createElement("div");
    m.className = "kl-float-tip", m.setAttribute("role", "tooltip"), m.innerHTML = Ol.innerHTML, o.appendChild(m);
    const b = Wy({
      title: "One click to snap this tab",
      steer: "When the dialog appears, just click Allow — we'll grab a pixel-perfect screenshot of the issue."
    });
    b.style.position = "fixed", o.appendChild(b);
    let k = !1;
    Uy().then((A) => {
      k = A;
    }).catch(() => {
    });
    const C = (A, N) => {
      const O = Be.getBoundingClientRect(), $ = Math.min(N, window.innerWidth - 16), F = 8, B = window.innerWidth, V = window.innerHeight;
      A.style.left = Math.max(F, Math.min(O.left + O.width / 2 - $ / 2, B - $ - F)) + "px", A.style.top = "-9999px", A.style.visibility = "hidden", A.style.display = "block";
      const W = A.offsetHeight;
      A.style.display = "";
      let j = O.bottom + 8;
      j + W + F > V && (j = O.top - W - 8), A.style.top = Math.max(F, Math.min(j, V - W - F)) + "px", A.style.visibility = "";
    }, x = () => {
      !t.snapWithoutSharePrompt && !M && !k ? (m.classList.remove("kl-show"), C(b, 288), b.classList.add("kl-show")) : (b.classList.remove("kl-show"), C(m, 228), m.classList.add("kl-show"));
    }, R = () => {
      m.classList.remove("kl-show"), b.classList.remove("kl-show");
    };
    Be.addEventListener("mouseenter", x), Be.addEventListener("mouseleave", R), Be.addEventListener("focus", x), Be.addEventListener("blur", R);
  }
  let Nl = !1, xn = null;
  function Ds() {
    try {
      xn == null || xn.remove();
    } catch {
    }
    xn = null;
    try {
      Be == null || Be.classList.remove("kl-pulse");
    } catch {
    }
  }
  function Xh() {
    var R;
    if (Nl || !Be || Ye) return;
    Nl = !0;
    const m = document.createElement("div");
    m.className = "kl-float-tip kl-nudge", m.setAttribute("role", "status"), m.setAttribute("aria-live", "polite"), m.innerHTML = `<div class="kl-nudge-row"><span><b>This screenshot may be missing images or detail.</b> Share your screen for a pixel-perfect shot.</span><button type="button" class="kl-nudge-x" aria-label="Dismiss">${ee("x", { size: 13 })}</button></div>`, o.appendChild(m), xn = m, m.style.visibility = "hidden", m.style.left = "-9999px", m.style.top = "-9999px", m.style.display = "block";
    const b = 8, k = Math.min(228, window.innerWidth - 16);
    let C = 0;
    const x = () => {
      if (!xn || Ye) return;
      const A = Be.getBoundingClientRect();
      if ((A.width === 0 || A.height === 0) && C++ < 20) {
        requestAnimationFrame(x);
        return;
      }
      const N = window.innerWidth, O = window.innerHeight;
      m.style.visibility = "hidden", m.style.display = "block";
      const $ = m.offsetHeight;
      m.style.left = Math.max(b, Math.min(A.right - k, N - k - b)) + "px";
      let F = A.bottom + 8;
      F + $ + b > O && (F = A.top - $ - 8), m.style.top = Math.max(b, Math.min(F, O - $ - b)) + "px", m.style.visibility = "", m.classList.add("kl-show");
    };
    requestAnimationFrame(x), (R = m.querySelector(".kl-nudge-x")) == null || R.addEventListener("click", Ds);
    try {
      Be.classList.add("kl-pulse");
    } catch {
    }
    try {
      setTimeout(() => Ds(), 9e3);
    } catch {
    }
    Be.addEventListener("click", Ds, { once: !0 });
  }
  function Gh(m) {
    Ar = m === "attached", pt();
  }
  const Pl = {
    shadowRoot: o,
    // Host seeds shots it already tracks (evidence-session restore, region-initial): fireAdded=false so
    // onShotAdded does NOT re-fire (which would double-persist). Page metadata is carried through as-is.
    addScreenshot: (m, b, k, C, x, R, A) => Kt(m, b, k, !1, !!C, x, R, A),
    // fireAdded=true: select the new shot as the active hero + fire onShotAdded (persist). See interface doc.
    addCapturedShot: (m, b, k, C, x) => Kt(m, b, k, !0, !!C, x),
    close: vr,
    // KLA-772: expose the full per-image overlay map so the host can persist it on minimize.
    getAnnotations: Vh,
    setReplayState: Gh,
    // KLA-591: mirror the aggregate upload percent onto every video tile + file chip while a submit is in
    // flight. Re-renders the strip + chips so the bars paint; passing null clears them.
    setUploadProgress: (m) => {
      if (We = Hi(m), !Ye)
        try {
          Me(), Ci();
        } catch {
        }
    },
    addRecording: (m) => {
      if (!m || Ye) return;
      const b = ie.findIndex((k) => k.id && m.id && k.id === m.id || k.dataUrl && m.dataUrl && k.dataUrl === m.dataUrl);
      b >= 0 ? (ie[b] = m, ke = b) : (ie.push(m), ke = ie.length - 1), Ge = null, Sn();
    }
  };
  function Me() {
    const m = o.getElementById("klavity-strip"), b = o.getElementById("klavity-counter");
    m.innerHTML = "", c.forEach((k, C) => {
      const x = document.createElement("div");
      x.className = "klavity-thumb", C === Ve && x.classList.add("kl-thumb-active");
      const R = document.createElement("img");
      R.src = k, R.title = "Click to select + mark up", R.addEventListener("load", () => {
        R.naturalHeight > R.naturalWidth * 1.4 && x.classList.add("kl-tall");
      }, { once: !0 }), R.addEventListener("click", () => {
        Ve = C, Ge = null, ke = null, Me();
      });
      const A = document.createElement("button");
      A.className = "klavity-rm", A.innerHTML = ee("x", { size: 13 }), A.title = "Remove", A.addEventListener("click", (F) => {
        F.stopPropagation(), Bs(C), Me();
      });
      const N = document.createElement("button");
      N.className = "klavity-mk", N.innerHTML = ee("pencil", { size: 13 }), N.title = "Mark up", N.addEventListener("click", (F) => {
        F.stopPropagation(), Lf(C);
      });
      const O = document.createElement("div");
      O.className = "klavity-thumb-media", O.append(R, A, N), x.append(O);
      const $ = a[C];
      if ($) {
        const F = Eb[$], B = document.createElement("span");
        if (B.className = "klavity-qb kl-q-" + $, B.title = $ === "real-pixel" ? "Pixel-perfect capture (every image included)" : $ === "wireframe" ? 'Wireframe fallback — layout only, images not captured. This shot may contain defects; share your screen with Snap (or "Retake sharp") for a pixel-perfect capture.' : 'Rendered screenshot — may be missing images or detail. This shot can contain defects; share your screen with Snap (or "Retake sharp") for a pixel-perfect capture.', B.innerHTML = ee(F.iconName, { size: 10 }) + '<span class="klavity-qb-t">' + Ne(F.label) + "</span>", O.appendChild(B), F.degraded && t.onRetakeSharp) {
          const V = document.createElement("button");
          V.type = "button", V.className = "klavity-retake", V.innerHTML = ee("zap", { size: 11 }) + "<span>Retake sharp</span>", V.title = "Recapture this shot at full pixel quality", V.addEventListener("click", (W) => {
            W.stopPropagation(), Zh(C, V);
          }), x.appendChild(V);
        }
      }
      if (Bl.has(C)) {
        const F = document.createElement("div");
        F.className = "klavity-retake-note", F.textContent = "Markup cleared for the retake.", x.appendChild(F);
      }
      m.appendChild(x);
    }), _.forEach((k, C) => {
      if (an(k) !== "video") return;
      const x = document.createElement("div");
      x.className = "klavity-thumb kl-video-thumb", Ge === C && x.classList.add("kl-thumb-active");
      const R = document.createElement("video");
      R.src = ye(k), R.muted = !0, R.preload = "metadata", R.setAttribute("playsinline", ""), R.tabIndex = -1;
      const A = document.createElement("span");
      A.className = "kl-video-play", A.setAttribute("aria-hidden", "true"), A.innerHTML = ee("play", { size: 16 });
      const N = document.createElement("span");
      N.className = "kl-video-badge", N.innerHTML = ee("play", { size: 9 }) + "<span>Video</span>", x.title = "Click to play " + k.name, x.addEventListener("click", () => {
        Ge = C, ke = null, Me();
      });
      const O = document.createElement("button");
      O.className = "klavity-rm", O.innerHTML = ee("x", { size: 13 }), O.title = "Remove", O.addEventListener("click", (F) => {
        F.stopPropagation(), Wl(C);
      }), x.append(R, A, N, O);
      const $ = Hi(We);
      if ($ != null) {
        const F = document.createElement("div");
        F.className = "kl-att-prog";
        const B = document.createElement("i");
        B.style.width = $ + "%", F.appendChild(B), x.appendChild(F);
      }
      m.appendChild(x);
    }), ie.forEach((k, C) => {
      const x = document.createElement("div");
      x.className = "klavity-thumb kl-video-thumb kl-rec-tile", ke === C && x.classList.add("kl-thumb-active");
      const R = document.createElement("video");
      let A = k.dataUrl;
      k.blob && typeof URL < "u" && typeof URL.createObjectURL == "function" && (A = k._previewUrl || (k._previewUrl = URL.createObjectURL(k.blob))), R.src = A, R.muted = !0, R.preload = "metadata", R.setAttribute("playsinline", ""), R.tabIndex = -1;
      const N = document.createElement("span");
      N.className = "kl-video-play", N.setAttribute("aria-hidden", "true"), N.innerHTML = ee("play", { size: 16 });
      const O = Math.round(k.durationMs / 1e3), $ = document.createElement("span");
      $.className = "kl-video-badge", $.innerHTML = ee("play", { size: 9 }) + `<span>${Math.floor(O / 60)}:${String(O % 60).padStart(2, "0")}${k.screenOnly ? " · screen" : ""}</span>`, x.title = "Click to play your recording", x.addEventListener("click", () => {
        ke = C, Ge = null, Me();
      });
      const F = document.createElement("button");
      F.type = "button", F.className = "kl-rerec", F.innerHTML = ee("refresh-cw", { size: 12 }), F.title = "Re-record", F.setAttribute("aria-label", "Re-record"), F.addEventListener("click", (W) => {
        var Y;
        W.stopPropagation();
        const j = ie.splice(C, 1)[0];
        if (j && j._previewUrl)
          try {
            URL.revokeObjectURL(j._previewUrl);
          } catch {
          }
        ke === C ? ke = null : ke != null && ke > C && (ke -= 1), Sn();
        try {
          (Y = o.getElementById("klavity-record")) == null || Y.click();
        } catch {
        }
      });
      const B = document.createElement("button");
      B.className = "klavity-rm", B.innerHTML = ee("x", { size: 13 }), B.title = "Remove", B.addEventListener("click", (W) => {
        W.stopPropagation();
        const j = ie.splice(C, 1)[0];
        if (j && j._previewUrl)
          try {
            URL.revokeObjectURL(j._previewUrl);
          } catch {
          }
        ke === C ? ke = null : ke != null && ke > C && (ke -= 1), Sn();
      }), x.append(R, N, $, F, B);
      const V = Hi(We);
      if (V != null) {
        const W = document.createElement("div");
        W.className = "kl-att-prog";
        const j = document.createElement("i");
        j.style.width = V + "%", W.appendChild(j), x.appendChild(W);
      }
      m.appendChild(x);
    });
    try {
      const k = m.children[Ve];
      k && typeof k.scrollIntoView == "function" && k.scrollIntoView({ block: "nearest", inline: "nearest" });
    } catch {
    }
    if (l) {
      const k = document.createElement("div");
      k.className = "kl-thumb-skel kl-loading", k.setAttribute("role", "status"), k.setAttribute("aria-label", "Capturing screenshot"), k.innerHTML = '<span class="kl-skel-spin" aria-hidden="true"></span><span>Capturing…</span>', m.appendChild(k);
    }
    b.textContent = `${c.length}/${w} images`, b instanceof HTMLElement && (b.hidden = c.length === 0), pt(), Ei(), dc();
  }
  function Ei() {
    const m = o.getElementById("klavity-sharphint");
    if (!m) return;
    if (c.length > 0 && Ve >= 0 && Ve < c.length && !!h[Ve] && !g && !!t.onCaptureSharp && !qt) {
      if (!m.dataset.built) {
        m.dataset.built = "1", m.innerHTML = "";
        const C = document.createElement("span");
        C.className = "kl-sh-ic", C.innerHTML = ee("triangle-alert", { size: 15 });
        const x = document.createElement("span");
        x.className = "kl-sh-txt", x.textContent = "This screenshot may be missing images or detail. Share your screen with Snap for a pixel-perfect shot.";
        const R = document.createElement("button");
        R.type = "button", R.className = "kl-sh-use", R.textContent = "Use Snap", R.addEventListener("click", () => {
          g = !0, Ei(), Be == null || Be.click();
        });
        const A = document.createElement("button");
        A.type = "button", A.className = "kl-sh-x", A.setAttribute("aria-label", "Dismiss"), A.title = "Dismiss", A.innerHTML = ee("x", { size: 12 }), A.addEventListener("click", () => {
          g = !0, Ei();
        }), m.append(C, x, R, A);
      }
      m.hidden = !1, Be == null || Be.classList.add("kl-suggest");
    } else
      m.hidden = !0, Be == null || Be.classList.remove("kl-suggest");
  }
  function Fs() {
    f = !0, l = !1, Me();
  }
  function Jh() {
    return f ? t.onCaptureSharp && t.snapWithoutSharePrompt ? "Couldn't grab this page automatically — click Snap for a pixel-perfect shot, or attach an image." : t.onCaptureSharp ? "Couldn't grab this page automatically — click Snap to share your tab for a pixel-perfect shot, or attach an image." : "Couldn't grab this page automatically — try Full Page, or attach an image." : y ? t.onCaptureSharp ? "This page is too large to capture automatically — click Snap for a pixel-perfect shot, or Full Page." : "This page is too large to capture automatically — click Full Page to capture it, or attach an image." : "Capture or upload a screenshot to start marking it up";
  }
  function tr(m) {
    const b = o.getElementById("klavity-err");
    b && (b.textContent = m, b.style.display = "block");
  }
  function Us() {
    const m = o.getElementById("klavity-err");
    m && (m.style.display = "none");
  }
  function Bs(m) {
    var b;
    if (!(m < 0 || m >= c.length)) {
      c.splice(m, 1), d.splice(m, 1), a.splice(m, 1), h.splice(m, 1), p.splice(m, 1), delete le[m];
      for (const k of Object.keys(le).map(Number).filter((C) => C > m).sort((C, x) => C - x))
        le[k - 1] = le[k], delete le[k];
      try {
        (b = t.onShotRemoved) == null || b.call(t, m);
      } catch {
      }
      delete it[m], delete gt[m], delete _t[m];
      for (const k of Object.keys(it).map(Number).filter((C) => C > m).sort((C, x) => C - x))
        it[k - 1] = it[k], delete it[k];
      for (const k of Object.keys(_t).map(Number).filter((C) => C > m).sort((C, x) => C - x))
        _t[k - 1] = _t[k], delete _t[k];
      for (const k of Object.keys(gt).map(Number).filter((C) => C > m).sort((C, x) => C - x))
        gt[k - 1] = gt[k], delete gt[k];
      c.length === 0 && ur(null);
    }
  }
  function Kt(m, b, k, C = !0, x = !1, R, A, N) {
    var $;
    if (c.length >= w) {
      tr(`You can attach up to ${w} images.`);
      return;
    }
    Us(), y = !1, f = !1, c.push(m);
    const O = c.length - 1;
    if (A && Array.isArray(A.shapes) && A.shapes.length && (le[O] = Gn(A)), d.push(t.compressImage ? t.compressImage(m) : Promise.resolve(m)), a.push(b), h.push(x && b !== "real-pixel"), p.push(R), C && (Ve = c.length - 1, Ge = null, ke = null), Me(), N && N.geo && Array.isArray(N.geo.rects) && !mt.has(m) && (mt.set(m, { geo: N.geo, capture: N.capture }), i && !C && $l()), C)
      try {
        ($ = t.onShotAdded) == null || $.call(t, m, b, mt.get(m));
      } catch {
      }
  }
  function Zr() {
    return { restore: null, geo: null };
  }
  function Qr(m, b, k) {
    if (m) {
      try {
        const C = Jc(document.body);
        C.rects.length && mt.set(m, { geo: C, capture: k });
      } catch {
      }
      i && $l();
    }
  }
  let qs = Promise.resolve(), Zn = 0;
  function zl(m) {
    Zn++, qs = m.then(() => {
      Zn--;
    }, () => {
      Zn--;
    });
  }
  function $l() {
    zl(new Promise((m) => setTimeout(() => {
      Ul().then(m, m);
    }, 0)));
  }
  function Dl(m, b, k) {
    const C = oe.get(m);
    if (C) return C;
    const x = mt.get(m);
    if (!x) return null;
    const R = Zc(x.geo, b, k, x.capture);
    return R && oe.set(m, R), R;
  }
  function Fl(m, b) {
    var k;
    c[m] = b, d[m] = t.compressImage ? t.compressImage(b) : Promise.resolve(b), Me();
    try {
      (k = t.onShotReplaced) == null || k.call(t, m, b, a[m]);
    } catch {
    }
  }
  async function Ul() {
    const m = ++$e;
    for (let b = 0; b < c.length; b++) {
      const k = c[b];
      if (!k) continue;
      if (!i) {
        const R = ze.get(k);
        R && Fl(b, R);
        continue;
      }
      if (ze.has(k)) continue;
      let C = Se.get(k);
      if (!C) {
        const R = await Qc(k, (A, N) => Dl(k, A, N));
        if (!R) continue;
        C = R.url, Se.set(k, C), ze.set(C, k), oe.set(C, R.rects);
      }
      if (m !== $e) return;
      const x = c.indexOf(k);
      x >= 0 && Fl(x, C);
    }
  }
  const Bl = /* @__PURE__ */ new Set();
  async function Zh(m, b) {
    if (!(qt || !t.onRetakeSharp)) {
      at(!0), b.classList.add("kl-loading"), s.style.display = "none";
      try {
        const { restore: k, geo: C } = Zr();
        let x;
        try {
          x = await t.onRetakeSharp(p[m]);
        } finally {
          k == null || k();
        }
        if (x) {
          const { dataUrl: R, quality: A } = Gt(x);
          Qr(R, C, p[m]), R && (c[m] = R, d[m] = t.compressImage ? t.compressImage(R) : Promise.resolve(R), a[m] = A ?? "real-pixel", h[m] = !1, le[m] && (delete le[m], Bl.add(m), Gr(m)), delete it[m], delete gt[m], delete _t[m]);
        }
      } catch {
      } finally {
        s.style.display = "", at(!1), Me();
      }
    }
  }
  function ql(m) {
    return m.type.startsWith("image/") || /\.(heic|heif|png|jpe?g|gif|webp|bmp|avif|svg)$/i.test(m.name);
  }
  async function Ws(m) {
    Us();
    for (const b of m) {
      if (c.length >= w) {
        tr(`You can attach up to ${w} images.`);
        break;
      }
      if (!ql(b)) {
        tr(`"${b.name}" isn't an image — only image files can be attached.`);
        continue;
      }
      if (b.size > E) {
        tr(`"${b.name}" is too large — images must be under ${Math.round(E / 1024 / 1024)} MB.`);
        continue;
      }
      try {
        Kt(await au(b));
      } catch {
        tr(`Couldn't add "${b.name}". Please try a different image.`);
      }
    }
  }
  function Ci() {
    const m = o.getElementById("klavity-files");
    if (!m) return;
    m.innerHTML = "";
    const b = _.filter((k) => an(k) === "file");
    m.hidden = b.length === 0, _.forEach((k, C) => {
      if (an(k) !== "file") return;
      const x = document.createElement("div");
      x.className = "kl-file-chip";
      const R = document.createElement("span");
      R.className = "kl-file-ic", R.innerHTML = ee("file-text", { size: 14 });
      const A = document.createElement("span");
      A.className = "kl-file-nm", A.textContent = k.name, A.title = k.name;
      const N = document.createElement("span");
      N.className = "kl-file-sz", N.textContent = k.size < 1024 ? `${k.size} B` : k.size < 1024 * 1024 ? `${Math.round(k.size / 1024)} KB` : `${(k.size / 1024 / 1024).toFixed(1)} MB`;
      const O = document.createElement("button");
      O.type = "button", O.className = "kl-file-rm", O.setAttribute("aria-label", `Remove ${k.name}`), O.title = "Remove", O.innerHTML = ee("x", { size: 11 }), O.addEventListener("click", () => {
        Wl(C);
      }), x.append(R, A, N, O);
      const $ = Hi(We);
      if ($ != null) {
        const F = document.createElement("div");
        F.className = "kl-att-prog";
        const B = document.createElement("i");
        B.style.width = $ + "%", F.appendChild(B), x.appendChild(F);
      }
      m.appendChild(x);
    }), pt(), Qh();
  }
  function Qh() {
    var m;
    if (!Ye && !(qe.length === _.length && qe.every((b, k) => b === _[k]))) {
      qe = _.slice();
      try {
        (m = t.onFilesChange) == null || m.call(t, _.slice());
      } catch {
      }
    }
  }
  function Wl(m) {
    const b = _[m] && an(_[m]) === "video";
    _[m] && Pe(_[m]), _.splice(m, 1), Ge != null && (b && Ge === m ? Ge = null : Ge > m && (Ge -= 1)), Ci(), Me();
  }
  function ef(m, b) {
    if (m.kind === "upgrade") {
      if (!m.url) return null;
      const C = document.createElement("a");
      return C.className = "kl-capmsg-cta", C.href = m.url, C.target = "_blank", C.rel = "noopener noreferrer", C.textContent = m.label, C;
    }
    if (!t.onRequestUpgrade) return null;
    const k = document.createElement("button");
    return k.type = "button", k.className = "kl-capmsg-cta kl-capmsg-req", k.textContent = m.label, k.addEventListener("click", async () => {
      if (k.disabled) return;
      const C = k.textContent || m.label;
      k.disabled = !0, k.textContent = "Requesting…";
      let x = !1;
      try {
        x = await t.onRequestUpgrade({ reason: m.reason || "upgrade", context: b });
      } catch {
        x = !1;
      }
      if (x) {
        const R = document.createElement("span");
        R.className = "kl-capmsg-sent", R.innerHTML = `<span class="kl-capmsg-sent-ic">${ee("check")}</span>Request sent to your team`, k.replaceWith(R);
      } else
        k.disabled = !1, k.textContent = C;
    }), k;
  }
  function tf(m, b) {
    const k = o.getElementById("klavity-capmsg");
    if (!k || !m.overCap) return;
    k.innerHTML = "";
    const C = document.createElement("span");
    if (C.className = "kl-capmsg-t", C.textContent = m.message || "", k.appendChild(C), m.cta) {
      const x = ef(m.cta, b);
      if (x && k.appendChild(x), m.cta.hint) {
        const R = document.createElement("span");
        R.className = "kl-capmsg-hint", R.textContent = m.cta.hint, k.appendChild(R);
      }
    }
    k.hidden = !1;
  }
  function rf() {
    const m = o.getElementById("klavity-capmsg");
    m && (m.hidden = !0, m.innerHTML = "");
  }
  async function nf(m) {
    Us(), rf();
    for (const b of m) {
      if (ql(b)) {
        await Ws([b]);
        continue;
      }
      if (_.length >= T) {
        tr(`You can attach up to ${T} files.`);
        break;
      }
      const k = Lb(b, { capBytes: D, role: z, upgradeUrl: re });
      if (k.overCap) {
        tf(k, {
          page: (typeof location < "u" ? location.href : "") || "",
          fileMeta: { name: b.name, sizeMb: Math.round(b.size / 1024 / 1024 * 10) / 10 }
        });
        continue;
      }
      if (_.reduce((x, R) => x + R.size, 0) + b.size > G) {
        tr(`Attachments exceed the ${Math.round(G / 1024 / 1024)} MB total limit.`);
        break;
      }
      try {
        const x = b.type || (Fa(b) ? Cb(b.name) : ""), R = Fa(b) && ve() || P && Cp(b), A = R ? { name: b.name, type: x, size: b.size, dataUrl: "", blob: b } : { name: b.name, type: x, size: b.size, dataUrl: await au(b) };
        if (R)
          try {
            Xe.set(A, URL.createObjectURL(b));
          } catch {
          }
        const N = _.push(A) - 1;
        Ci(), an(_[N]) === "video" && (Ge = N), Me();
      } catch {
        tr(`Couldn't add "${b.name}". Please try a different file.`);
      }
    }
  }
  function Sn() {
    Ye || (Me(), pt(), uf(), sf());
  }
  function sf() {
    var b;
    const m = ie.map((k) => k.id || k.dataUrl).join("|");
    if (m !== be) {
      be = m;
      try {
        (b = t.onRecordingsChange) == null || b.call(t, ie.slice());
      } catch {
      }
    }
  }
  let Hs = "";
  function Hl() {
    if (Ie !== "done" || !ge || !ge.length || !(nt || je != null && je.id) || dt) return null;
    const m = (b) => {
      const { thumb: k, enhancing: C, ...x } = b;
      return { ...x, ...C ? { pendingEnhance: !0 } : {} };
    };
    return JSON.parse(JSON.stringify({
      recordingId: (je == null ? void 0 : je.id) || "",
      items: ge.map(m),
      original: St ? St.map(m) : null,
      ...he ? { reviewOpen: !0 } : {}
    }));
  }
  let js = !1;
  function Ys() {
    if (Ye || js || !t.onMultiIssuesChange) return;
    const m = Hl(), b = m ? JSON.stringify(m) : "";
    if (b !== Hs) {
      Hs = b;
      try {
        t.onMultiIssuesChange(m);
      } catch {
      }
    }
  }
  function of(m) {
    var A, N, O;
    const b = ie.find(($) => $.id === m.recordingId) || null, k = !b && ((N = (A = t.initialWalk) == null ? void 0 : A.issues) != null && N.length) ? t.initialWalk.issues : null;
    if (!(b || k) || !Array.isArray(m.items) || !m.items.length || Ie !== "idle") return;
    const C = ++fe, x = ($) => {
      var V;
      const { pendingEnhance: F, ...B } = $;
      return { ...B, thumb: ((V = k == null ? void 0 : k.find((W) => W.id === $.id)) == null ? void 0 : V.shot) ?? null };
    };
    je = b, nt = k, ge = m.items.map(x), St = (m.original && m.original.length ? m.original : m.items).map(x), Dt = !1, dt = null, ot = "", Ie = "done", js = !0;
    try {
      Xt(), m.reviewOpen && Mi();
    } finally {
      js = !1;
    }
    Hs = JSON.stringify(Hl());
    const R = new Set(m.items.filter(($) => $.pendingEnhance).map(($) => $.id));
    if (k)
      for (const $ of R) Vs($, ((O = k.find((F) => F.id === $)) == null ? void 0 : O.shot) ?? null, C);
    else Kl(C, ($) => R.has($));
  }
  function Xt() {
    var C;
    Ys();
    const m = o.getElementById("klavity-multi-start"), b = o.getElementById("klavity-multi-status");
    if (!m || !b) return;
    const k = Ie === "recording" ? "Stop &amp; analyse recording" : Ie === "processing" ? "AI is analysing…" : me ? Ie === "done" ? "Start a new walkthrough" : "Start walkthrough" : Ie === "done" ? "Record another walkthrough" : "Start Recording";
    if (m.innerHTML = `${Ie === "processing" ? '<span class="kl-enh-loader"></span>' : ee(me ? "mouse-pointer-2" : "monitor", { size: 15 })}<span>${k}</span>`, m.disabled = Ie === "processing" || Ie === "recording", b.classList.toggle("kl-rec", Ie === "recording"), b.classList.toggle("kl-ok", Ie === "done"), Ie === "recording")
      b.hidden = !1, b.textContent = "Recording screen and microphone…";
    else if (Ie === "done" && ge) {
      const x = ge.length;
      b.hidden = !1, b.innerHTML = `${x} issue${x === 1 ? "" : "s"} identified and ready for review.<button type="button" class="kl-multi-reopen" id="klavity-multi-reopen">Review</button>`, (C = b.querySelector("#klavity-multi-reopen")) == null || C.addEventListener("click", () => Mi());
    } else ce ? (b.hidden = !1, b.textContent = ce) : (b.hidden = !0, b.textContent = "");
  }
  async function jl(m = []) {
    if (qt || Ye || er) return;
    const b = ++fe, k = (x) => {
      var R;
      try {
        (R = t.onWalkChange) == null || R.call(t, x);
      } catch {
      }
    };
    at(!0), s.style.display = "none", document.removeEventListener("keydown", wr, { capture: !0 }), document.removeEventListener("paste", Ri), er = Fy({ initial: m, capture: af, onChange: (x) => k({ active: !0, issues: x }) });
    const C = await er.done;
    if (er = null, document.addEventListener("keydown", wr, { capture: !0 }), document.addEventListener("paste", Ri), s.style.display = "", at(!1), !(b !== fe || Ye)) {
      if (!C) {
        k(nt ? { active: !1, issues: nt } : null);
        return;
      }
      k({ active: !1, issues: C }), Yl(C, b);
    }
  }
  function Yl(m, b = ++fe) {
    var k, C;
    for (let x = c.length - 1; x >= 0; x--)
      (C = (k = le[x]) == null ? void 0 : k.shapes) != null && C.length || Bs(x);
    Me(), nt = m, je = null, ge = m.map((x) => ({ id: x.id, title: x.note.split(`
`)[0].slice(0, 120), description: x.note, narration: x.note, kind: "bug", selected: !0, thumb: x.shot })), St = ge.map((x) => ({ ...x })), Dt = !1, dt = null, ot = "", Ie = "done", Xt(), Mi();
    for (const x of m) Vs(x.id, x.shot, b);
  }
  async function af() {
    await new Promise((C) => requestAnimationFrame(() => requestAnimationFrame(() => C())));
    const { dataUrl: m, blank: b } = Gt(await (t.onCaptureViewport ?? t.onCaptureFull)());
    if (!m || b) return null;
    let k = m;
    if (i) {
      const C = Jc(document.body);
      if (C.rects.length) {
        let x = null;
        const R = await Qc(k, (A, N) => x = Zc(C, A, N, { kind: t.onCaptureViewport ? "viewport" : "full" }));
        if (R) k = R.url;
        else if ((x == null ? void 0 : x.length) !== 0) return null;
      }
    }
    return t.compressImage ? await t.compressImage(k) : k;
  }
  async function lf() {
    if (me) return jl();
    if (qt || Ie === "processing" || Ie === "recording" || !t.onRecord || !t.onSplitRecording) return;
    if (!!!(je && ie.includes(je)) && ie.length >= ae) {
      tr(`You can attach up to ${ae} recordings.`);
      return;
    }
    const b = ++fe;
    ce = "", at(!0);
    const k = (x) => {
      s.style.display = x === "recording" ? "none" : "", x === "recording" && b === fe && (Ie = "recording", Xt());
    };
    let C = null;
    try {
      C = await t.onRecord(k, { purpose: "multi" });
    } catch {
      C = null;
    } finally {
      s.style.display = "", at(!1);
    }
    if (!(b !== fe || Ye)) {
      if (!C) {
        Ie = ge ? "done" : "idle", Xt();
        return;
      }
      await Vl(C, b);
    }
  }
  function cf(m) {
    const b = ie.find((C) => C.id === m);
    if (!b || !t.onSplitRecording || Ie !== "idle") return;
    const k = ++fe;
    Ie = "processing", Promise.resolve().then(() => {
      if (k === fe && !Ye) return Vl(b, k);
    });
  }
  async function Vl(m, b) {
    var A, N;
    ce = "";
    for (let O = c.length - 1; O >= 0; O--)
      (N = (A = le[O]) == null ? void 0 : A.shapes) != null && N.length || Bs(O);
    const k = ie.indexOf(m), C = k >= 0 ? k : je ? ie.indexOf(je) : -1;
    C >= 0 ? ie[C] = m : ie.push(m), ke = C >= 0 ? C : ie.length - 1, Ge = null, je = m, nt = null, ge = null, St = null, Qn(), Ie = "processing", Sn(), Xt();
    let x = null;
    try {
      const O = m.blob || await (await fetch(m.dataUrl)).blob();
      let $ = [], F = null;
      try {
        if (m.blob)
          try {
            F = URL.createObjectURL(m.blob);
          } catch {
            F = null;
          }
        $ = await kb(F || m.dataUrl, (m.durationMs || 0) / 1e3);
      } catch {
        $ = [];
      } finally {
        if (F)
          try {
            URL.revokeObjectURL(F);
          } catch {
          }
      }
      if (b !== fe || Ye) return;
      x = await t.onSplitRecording(O, { text: Q.value.trim(), ...$.length ? { frames: $ } : {} });
    } catch {
      x = null;
    }
    if (b !== fe || Ye) return;
    const R = (x || []).filter((O) => O && (String(O.title || "").trim() || String(O.description || "").trim()));
    if (!R.length) {
      je = null, ge = null, St = null, Ie = "idle", ce = "We couldn't pick out separate issues in this recording — it's attached, so you can describe it and submit it as one report.", Xt();
      return;
    }
    ge = R.map((O, $) => ({
      ...O,
      id: `mi${b}_${$}`,
      title: String(O.title || "").trim() || `Issue ${$ + 1}`,
      kind: O.kind === "feature" ? "feature" : "bug",
      description: iu(O),
      selected: !0,
      thumb: null
    })), St = ge.map((O) => ({ ...O })), Dt = !1, dt = null, ot = "", Ie = "done", Xt(), Mi(), Kl(b);
  }
  async function Kl(m, b = () => !0) {
    const k = je;
    if (!k || !ge) return;
    let C = k.dataUrl, x = null;
    if (k.blob)
      try {
        x = URL.createObjectURL(k.blob), C = x;
      } catch {
      }
    try {
      for (const R of [...ge]) {
        if (m !== fe || Ye) return;
        const A = typeof R.startSec == "number" ? R.startSec : 0, N = typeof R.endSec == "number" && R.endSec > A ? R.endSec : A + 2, O = C ? await Rp(C, A + Math.min(1, (N - A) / 2)) : null;
        if (m !== fe) return;
        if (O) {
          for (const $ of [ge, St]) {
            const F = $ == null ? void 0 : $.find((B) => B.id === R.id);
            F && (F.thumb = O);
          }
          Bt();
        }
        b(R.id) && Vs(R.id, O, m);
      }
    } finally {
      if (x)
        try {
          URL.revokeObjectURL(x);
        } catch {
        }
    }
  }
  async function Vs(m, b, k) {
    const C = t.onEnhance, x = ge == null ? void 0 : ge.find((W) => W.id === m);
    if (!C || !x) return;
    const R = (W) => String(W || "").trim().toLowerCase().replace(/\s+/g, " "), A = R(x.narration), N = !!A && (ge || []).some((W) => {
      const j = W.id === m ? "" : R(W.narration);
      return !!j && (j === A || j.includes(A) || A.includes(j));
    }), O = [x.title, x.actualResult, x.expectedResult ? `Expected: ${x.expectedResult}` : ""].map((W) => String(W || "").trim()).filter(Boolean).join(`
`), $ = !N && String(x.narration || "").trim() || O || x.title, F = (W) => {
      for (const j of [ge, St]) {
        const Y = j == null ? void 0 : j.find((J) => J.id === m);
        Y && (Y.enhancing = W);
      }
    };
    F(!0), Bt();
    let B = null;
    try {
      B = await C($, { images: b ? 1 : 0, ...b ? { shot: b } : {} });
    } catch {
      B = null;
    }
    if (k !== fe || Ye) return;
    F(!1);
    const V = R(B == null ? void 0 : B.summary);
    if (V && (ge || []).some((W) => W.id !== m && R(W.title) === V) && (B = null), B)
      for (const W of [ge, St]) {
        const j = W == null ? void 0 : W.find((Y) => Y.id === m);
        !j || W === ge && j.edited || (j.title = String(B.summary || "").trim() || j.title, j.actualResult = B.actualResult || "", j.expectedResult = B.expectedResult || "", j.stepsToReproduce = Array.isArray(B.stepsToReproduce) ? B.stepsToReproduce : [], B.suggestedSeverity && (j.suggestedSeverity = B.suggestedSeverity), B.suggestedPriority && (j.suggestedPriority = B.suggestedPriority), j.description = iu(j));
      }
    Bt();
  }
  function Mi() {
    if (!ge || Ye) return;
    const m = o.getElementById("klavity-side");
    he || (he = document.createElement("div"), he.className = "kl-mr", he.id = "klavity-mr", he.setAttribute("role", "dialog"), he.setAttribute("aria-label", nt ? "Review your issues" : "AI Analysis Complete"), (m || ue).appendChild(he)), m && (m.scrollTop = 0, m.classList.add("kl-mr-open")), Bt();
  }
  function Qn() {
    var m;
    Lt = null, Ft = null, he == null || he.remove(), he = null, (m = o.getElementById("klavity-side")) == null || m.classList.remove("kl-mr-open"), Ys();
  }
  function uf() {
    !je || ie.includes(je) || (fe++, je = null, ge = null, St = null, Dt = !1, Ie = "idle", ce = "", Qn(), Xt());
  }
  function df(m) {
    if (!je) return;
    const b = ie.indexOf(je);
    if (b < 0) return;
    (ke !== b || !o.querySelector(".kl-hero-video")) && (ke = b, Ge = null, Me());
    const k = o.querySelector(".kl-hero-video");
    if (!k) return;
    const C = () => {
      try {
        k.currentTime = Math.max(0, m);
        const x = k.play();
        x && typeof x.catch == "function" && x.catch(() => {
        });
      } catch {
      }
    };
    k.readyState >= 1 ? C() : k.addEventListener("loadedmetadata", C, { once: !0 });
  }
  function Xl() {
    if (Dt && !dt && typeof window.confirm == "function") {
      let m = !0;
      try {
        m = window.confirm("Leave this review? Your ticket selections and edits will be discarded.");
      } catch {
        m = !0;
      }
      if (!m) return !1;
    }
    return St && (ge = St.map((m) => ({ ...m }))), Dt = !1, !0;
  }
  function pf(m) {
    return gb(m.description, m.title);
  }
  function Bt() {
    if (Ys(), !he || !ge) return;
    if (dt) {
      gf();
      return;
    }
    const m = ge, b = m.filter((A) => A.selected), k = m.length > 0 && b.length === m.length, C = m.length, x = b.length, R = m.map((A) => {
      const N = Da(A.startSec, A.endSec), O = fb(A.suggestedPriority), $ = typeof A.confidence == "number" && isFinite(A.confidence) ? Math.round(A.confidence * 100) : null, F = A.kind === "feature";
      return `<div class="kl-mr-card${A.selected ? "" : " kl-off"}" data-id="${Ne(A.id)}"><input type="checkbox" class="kl-mr-cb" ${A.selected ? "checked" : ""} aria-label="${A.selected ? "Deselect" : "Select"} ${Ne(A.title)}"><div class="kl-mr-thumb">${A.thumb ? `<img src="${Ne(A.thumb)}" alt="">` : ee(nt ? "image" : "play", { size: 18 })}</div><div class="kl-mr-main"><div class="kl-mr-row"><p class="kl-mr-t">${Ne(A.title)}</p><button type="button" class="kl-mr-edit" aria-label="Edit ${Ne(A.title)}">${ee("pencil", { size: 15 })}</button></div><div class="kl-mr-badges"><span class="${F ? "kl-mr-feat" : "kl-mr-bug"}">${ee(F ? "lightbulb" : "bug", { size: 10 })}${F ? "Feature" : "Bug"}</span>${O ? `<span class="kl-mr-p${O === "High" ? 1 : O === "Medium" ? 2 : 3}">${O}</span>` : ""}${$ != null && $ < 85 ? `<span class="kl-mr-conf">${$}% · review</span>` : ""}${A.possibleDuplicate ? '<span class="kl-mr-dup">Possible duplicate</span>' : ""}${A.enhancing ? '<span class="kl-mr-enh"><span class="kl-enh-loader"></span>Enhancing…</span>' : ""}</div><p class="kl-mr-d">${Ne(pf(A))}</p>${N ? `<button type="button" class="kl-mr-ts" title="Open recording at this timestamp">${ee("clock", { size: 11 })} ${Ne(N)}</button>` : ""}</div></div>`;
    }).join("");
    he.innerHTML = `<div class="kl-mr-head"><button type="button" class="kl-mr-icon" id="kl-mr-back" aria-label="Back to new report">${ee("chevron-left", { size: 20 })}</button><p class="kl-mr-title">${nt ? "Review your issues" : "AI Analysis Complete"}</p><button type="button" class="kl-mr-icon kl-mr-x" id="kl-mr-close" aria-label="Close">${ee("x", { size: 18 })}</button></div><div class="kl-mr-body"><div class="kl-mr-inner"><div class="kl-mr-banner"><span class="kl-mr-ok">${ee("check", { size: 14 })}</span><div><p class="kl-mr-b1">${nt ? `${C} ticket${C === 1 ? "" : "s"} from your walkthrough` : `We've identified ${C} report${C === 1 ? "" : "s"} from your recording`}</p><p class="kl-mr-b2">Review, select and submit the tickets you want to create.</p></div></div><div class="kl-mr-counts"><p>${C} report${C === 1 ? "" : "s"} ${nt ? "marked" : "detected"}</p><p class="kl-mr-sel">${x} selected</p></div><label class="kl-mr-all"><input type="checkbox" id="kl-mr-all" ${k ? "checked" : ""} aria-label="${k ? "Deselect all tickets" : "Select all tickets"}"><span>Select all</span><span class="kl-mr-kept">${nt ? "Pictures and notes saved" : "Recording and transcript preserved"}</span></label><div class="kl-mr-list">${R}</div></div></div><div class="kl-mr-foot"><p>${x} of ${C} tickets selected</p>${ot ? `<p class="kl-mr-err" role="alert">${Ne(ot)}</p>` : ""}<button type="button" class="kl-mr-submit" id="kl-mr-submit" ${x === 0 || st ? "disabled" : ""}>${st ? '<span class="kl-enh-loader"></span> Creating tickets…' : `Submit ${x} ${x === 1 ? "Ticket" : "Tickets"}`}</button></div>` + (Lt && Ft ? hf() : ""), ff();
  }
  function hf() {
    const m = Ft, b = (k, C) => `<div class="kl-mr-seg" style="grid-template-columns:repeat(${C.length},1fr)">${C.map(([x, R, A]) => `<button type="button" class="${k}${(k === "kl-mr-kind" ? m.kind : m.priority) === x ? " kl-on" : ""}" data-v="${x}">${A}${R}</button>`).join("")}</div>`;
    return `<div class="kl-mr-layer" id="kl-mr-editor"><div class="kl-mr-dlg" role="dialog" aria-label="Edit generated ticket"><div class="kl-mr-dlg-h"><div><h3>Edit generated ticket</h3><p>Update the AI-generated details before submission.</p></div><button type="button" class="kl-mr-icon kl-mr-x" id="kl-mr-ed-x" aria-label="Close editor">${ee("x", { size: 15 })}</button></div><label class="kl-mr-f"><span>Ticket title</span><input type="text" class="kl-mr-in" id="kl-mr-ed-title" maxlength="160" value="${Ne(m.title)}"></label><div class="kl-mr-f"><span>Type</span>${b("kl-mr-kind", [["bug", "Bug", ee("bug", { size: 13 })], ["feature", "Feature", ee("lightbulb", { size: 13 })]])}</div><div class="kl-mr-f"><span>Priority</span>${b("kl-mr-pri", $a.map((k) => [k.priority, k.label, ""]))}</div><label class="kl-mr-f"><span>Description</span><textarea class="kl-mr-ta" id="kl-mr-ed-desc">${Ne(m.description)}</textarea></label>` + (nt ? "" : `<label class="kl-mr-f"><span>Recording timestamp</span><input type="text" class="kl-mr-in" id="kl-mr-ed-ts" placeholder="0:42–1:10" value="${Ne(m.ts)}"></label>`) + `<div class="kl-mr-dlg-f"><button type="button" class="kl-mr-btn kl-danger" id="kl-mr-ed-rm">${ee("trash-2", { size: 13 })} Remove</button><button type="button" class="kl-mr-btn kl-ghost" id="kl-mr-ed-cancel">Cancel</button><button type="button" class="kl-mr-btn kl-primary" id="kl-mr-ed-save" ${m.title.trim() && m.description.trim() ? "" : "disabled"}>Save changes</button></div></div></div>`;
  }
  function ff() {
    var b, k, C, x;
    if (!he || !ge) return;
    const m = (R) => he.querySelector(R);
    (b = m("#kl-mr-back")) == null || b.addEventListener("click", () => {
      st || !Xl() || (Qn(), Xt());
    }), (k = m("#kl-mr-close")) == null || k.addEventListener("click", () => {
      st || !Xl() || (Qn(), vr());
    }), (C = m("#kl-mr-all")) == null || C.addEventListener("change", (R) => {
      const A = R.target.checked;
      ge.forEach((N) => {
        N.selected = A;
      }), Dt = !0, Bt();
    }), (x = m("#kl-mr-submit")) == null || x.addEventListener("click", () => {
      yf();
    }), he.querySelectorAll(".kl-mr-card").forEach((R) => {
      var N, O, $;
      const A = ge.find((F) => F.id === R.dataset.id);
      A && ((N = R.querySelector(".kl-mr-cb")) == null || N.addEventListener("change", (F) => {
        A.selected = F.target.checked, Dt = !0, Bt();
      }), (O = R.querySelector(".kl-mr-edit")) == null || O.addEventListener("click", () => {
        var F;
        Lt = A.id, Ft = { title: A.title, kind: A.kind === "feature" ? "feature" : "bug", priority: String(A.suggestedPriority || "").toUpperCase(), description: A.description, ts: Da(A.startSec, A.endSec) }, Bt(), (F = he == null ? void 0 : he.querySelector("#kl-mr-ed-title")) == null || F.focus();
      }), ($ = R.querySelector(".kl-mr-ts")) == null || $.addEventListener("click", () => df(typeof A.startSec == "number" ? A.startSec : 0)));
    }), Lt && Ft && mf();
  }
  function mf() {
    var R, A, N, O, $, F;
    const m = Ft, b = (B) => he.querySelector(B), k = b("#kl-mr-ed-save"), C = () => {
      k && (k.disabled = !(m.title.trim() && m.description.trim()));
    }, x = () => {
      Lt = null, Ft = null, Bt();
    };
    (R = b("#kl-mr-ed-title")) == null || R.addEventListener("input", (B) => {
      m.title = B.target.value, C();
    }), (A = b("#kl-mr-ed-desc")) == null || A.addEventListener("input", (B) => {
      m.description = B.target.value, C();
    }), (N = b("#kl-mr-ed-ts")) == null || N.addEventListener("input", (B) => {
      m.ts = B.target.value;
    }), he.querySelectorAll(".kl-mr-kind,.kl-mr-pri").forEach((B) => B.addEventListener("click", () => {
      B.classList.contains("kl-mr-kind") ? m.kind = B.dataset.v === "feature" ? "feature" : "bug" : m.priority = B.dataset.v || "";
      const V = B.classList.contains("kl-mr-kind") ? ".kl-mr-kind" : ".kl-mr-pri";
      he.querySelectorAll(V).forEach((W) => W.classList.toggle("kl-on", W === B));
    })), (O = b("#kl-mr-ed-x")) == null || O.addEventListener("click", x), ($ = b("#kl-mr-ed-cancel")) == null || $.addEventListener("click", x), (F = b("#kl-mr-ed-rm")) == null || F.addEventListener("click", () => {
      var B;
      if (ge = ge.filter((V) => V.id !== Lt), Dt = !0, Lt = null, Ft = null, !ge.length) {
        ge = null, nt = null, Ie = "idle", (B = t.onWalkChange) == null || B.call(t, null), Qn(), Xt();
        return;
      }
      Bt(), Xt();
    }), k == null || k.addEventListener("click", () => {
      const B = ge.find((j) => j.id === Lt);
      if (!B || !m.title.trim() || !m.description.trim()) return;
      B.title = m.title.trim(), B.edited = !0, B.kind = m.kind, B.description = m.description.trim();
      const V = $a.find((j) => j.priority === m.priority);
      V && (B.suggestedPriority = V.priority, B.suggestedSeverity = V.severity);
      const W = mb(m.ts);
      B.startSec = W.startSec, B.endSec = W.endSec, Dt = !0, Lt = null, Ft = null, Bt();
    });
  }
  function gf() {
    var C, x;
    if (!he || !dt) return;
    const m = dt.refs.length, b = dt.refs.filter((R) => R.key).map((R) => {
      const A = So(R.url), N = Ne(xo(R.key, R.url));
      return A ? `<a href="${Ne(A)}" target="_blank" rel="noopener">${N}</a>` : `<span>${N}</span>`;
    }).join("");
    he.innerHTML = `<div class="kl-mr-head"><p class="kl-mr-title" style="padding-left:6px">Tickets created</p><button type="button" class="kl-mr-icon kl-mr-x" id="kl-mr-close" aria-label="Close">${ee("x", { size: 18 })}</button></div><div class="kl-mr-done"><span class="kl-mr-done-ic">${ee("check", { size: 25 })}</span><h3>${m} ticket${m === 1 ? "" : "s"} created</h3><p>${Ne(n.thankYou || "Your AI-generated reports have been filed.")}</p>${dt.failed ? `<p role="alert">${dt.failed} ticket${dt.failed === 1 ? "" : "s"} couldn't be created — please report ${dt.failed === 1 ? "it" : "them"} again.</p>` : ""}${b ? `<div class="kl-mr-keys">${b}</div>` : ""}<button type="button" class="kl-mr-btn kl-primary" id="kl-mr-done">Done</button></div>`;
    const k = () => vr({ reason: "submitted" });
    (C = he.querySelector("#kl-mr-close")) == null || C.addEventListener("click", k), (x = he.querySelector("#kl-mr-done")) == null || x.addEventListener("click", k);
  }
  async function yf() {
    var N;
    if (!ge || !(je || nt) || st) return;
    const m = ge.filter((O) => O.selected).map((O) => ({ ...O, title: O.title.trim(), description: O.description.trim() }));
    if (!m.length) return;
    const b = oc(), k = n.submitTargetToggle !== !1 ? { feedbackTarget: Gs } : {}, C = (O) => O.kind === "feature" ? "feature" : "bug", x = (O) => ({
      ...O.suggestedSeverity ? { suggestedSeverity: O.suggestedSeverity } : {},
      ...O.suggestedPriority ? { suggestedPriority: O.suggestedPriority } : {}
    }), R = m[0], A = m.slice(1);
    st = !0, ot = "", Bt();
    try {
      Zn && await qs;
      const O = await Promise.all(d.slice()), $ = je, F = (J, de, Ee) => {
        var ht;
        if (!nt) return su(J, de ? { primary: de, reporterNote: Q.value.trim() } : { primary: de, videoTitle: m[0].title, videoKey: Ee });
        const De = (ht = nt.find((Ot) => Ot.id === J.id)) == null ? void 0 : ht.pageUrl;
        return su(J, { primary: !0, reporterNote: de ? Q.value.trim() : "" }) + (De && De !== location.href ? `

Page: ${De}` : "");
      }, B = {
        type: C(R),
        ...Ce ? { kind: C(R) } : {},
        title: R.title,
        description: F(R, !0),
        // A marked issue's own picture goes last: annotations are matched to the composer's shots by position.
        screenshots: nt ? [...O, ...R.thumb ? [R.thumb] : []] : O.length ? O : R.thumb ? [R.thumb] : [],
        ..._.length ? { files: _.slice() } : {},
        recordings: $ ? [$, ...ie.filter((J) => J !== $)] : ie.slice(),
        ...O.length ? { annotations: Le() } : {},
        reporterEmail: b.email,
        createContact: b.createContact,
        ...k,
        ...x(R),
        ...t.consoleAttachToggle ? { attachConsole: !!((N = o.getElementById("klavity-conlog-cb")) != null && N.checked) } : {}
      }, V = (J, de) => ({
        type: C(J),
        ...Ce ? { kind: C(J) } : {},
        title: J.title,
        description: F(J, !1, de),
        screenshots: J.thumb ? [J.thumb] : [],
        ...$ ? { recordings: [$] } : {},
        reporterEmail: b.email,
        createContact: !1,
        ...k,
        ...x(J)
      });
      if (t.backgroundUpload) {
        const J = t.onSubmit;
        J(B), (async () => {
          for (const de of A)
            try {
              await J(V(de));
            } catch (Ee) {
              try {
                console.error("[Klavity] multi-issue ticket failed:", Ee);
              } catch {
              }
            }
        })(), vr({ immediate: !0, reason: "submitted" });
        return;
      }
      const W = await t.onSubmit(B), j = [{ key: W.issueKey, url: W.issueUrl }];
      let Y = 0;
      for (const J of A)
        try {
          const de = await t.onSubmit(V(J, W.issueKey || void 0));
          j.push({ key: de.issueKey, url: de.issueUrl });
        } catch (de) {
          Y++;
          try {
            console.error("[Klavity] multi-issue ticket failed:", de);
          } catch {
          }
        }
      if (Ye) return;
      st = !1, dt = { refs: j, failed: Y }, Dt = !1, Bt();
    } catch (O) {
      try {
        console.error("[Klavity] multi-issue submit failed:", O);
      } catch {
      }
      if (Ye) return;
      st = !1, ot = n.debug ? `Couldn't create the tickets — ${(O == null ? void 0 : O.message) || "Unknown error"}` : "Couldn't create the tickets. Please check your connection and try again.", Bt();
    }
  }
  let en = null, Ks = null, tn = null;
  function vr(m) {
    var C;
    if (Ye) return;
    Ye = !0;
    for (const x of Ml.splice(0))
      try {
        x();
      } catch {
      }
    fe++, er == null || er.dispose();
    for (const x of _) Pe(x);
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
    en == null || en(), Ut && (clearTimeout(Ut), Ut = null), document.removeEventListener("keydown", wr, { capture: !0 }), document.removeEventListener("paste", Ri);
    try {
      (C = t.onClose) == null || C.call(t, m == null ? void 0 : m.reason);
    } catch {
    }
    const b = o.querySelector(".klavity-modal");
    if (m != null && m.immediate || !b) {
      Je(s);
      return;
    }
    b.classList.add("kl-closing");
    const k = () => Je(s);
    b.addEventListener("animationend", k, { once: !0 }), setTimeout(k, 700);
  }
  function Gl(m, b) {
    if (Ut || Ye) return;
    const k = document.createElement("div");
    k.className = "klavity-toast-progress", k.style.animationDuration = b + "ms", m.appendChild(k);
    let C = b, x = Date.now();
    const R = () => {
      x = Date.now(), Ut = setTimeout(() => {
        vr();
      }, C);
    }, A = () => {
      Ut && (clearTimeout(Ut), Ut = null, C = Math.max(0, C - (Date.now() - x)), k.style.animationPlayState = "paused");
    }, N = () => {
      Ut || m.classList.contains("kl-closing") || (k.style.animationPlayState = "running", R());
    };
    m.addEventListener("mouseenter", A), m.addEventListener("mouseleave", N), m.addEventListener("focusin", A), m.addEventListener("focusout", (O) => {
      m.contains(O.relatedTarget) || N();
    }), R();
  }
  function wr(m) {
    var b;
    if (Ai) {
      m.key === "Escape" ? (m.stopPropagation(), Ai()) : (m.key === "s" || m.key === "S") && m.stopPropagation();
      return;
    }
    if (m.key === "Escape") {
      m.stopPropagation(), Zs();
      return;
    }
    if ((m.key === "s" || m.key === "S") && !m.metaKey && !m.ctrlKey && !m.altKey) {
      const k = typeof m.composedPath == "function" && m.composedPath()[0] || m.target;
      if (k && (k.tagName === "INPUT" || k.tagName === "TEXTAREA" || k.tagName === "SELECT" || k.isContentEditable || ((b = k.getAttribute) == null ? void 0 : b.call(k, "contenteditable")) === "true") || o.querySelector(".kl-edtb")) return;
      const C = o.getElementById("klavity-submit");
      C && !C.disabled && (m.preventDefault(), m.stopPropagation(), C.click());
    }
  }
  document.addEventListener("keydown", wr, { capture: !0 });
  const Ri = (m) => {
    if (!m.clipboardData) return;
    const b = Array.from(m.clipboardData.items).filter((k) => k.type.startsWith("image/")).map((k) => k.getAsFile()).filter((k) => !!k);
    b.length && Ws(b);
  };
  document.addEventListener("paste", Ri);
  const Xs = () => {
    const m = ue.querySelector("#klavity-desc");
    m && (m.placeholder = At === "feature" ? "Describe the feature you'd like..." : At === "bug" ? "Describe the bug..." : "Describe the issue...");
  };
  if (Ce) {
    const m = Array.from(ue.querySelectorAll(".kl-type-chip"));
    m.forEach((b) => {
      b.addEventListener("click", () => {
        At = b.getAttribute("data-kind") || "bug", m.forEach((k) => {
          const C = k === b;
          k.classList.toggle("active", C), k.setAttribute("aria-checked", C ? "true" : "false");
        }), Xs();
      });
    });
  } else {
    const m = ue.querySelector(".kl-toggle-bug"), b = ue.querySelector(".kl-toggle-feat");
    m.addEventListener("click", () => {
      At = "bug", m.classList.add("active"), b.classList.remove("active"), Xs();
    }), b.addEventListener("click", () => {
      At = "feature", b.classList.add("active"), m.classList.remove("active"), Xs();
    });
  }
  let Gs = "project";
  {
    const m = ue.querySelector("#klavity-target");
    if (m) {
      const b = Array.from(m.querySelectorAll(".kl-tgt-opt"));
      for (const k of b)
        k.addEventListener("click", () => {
          Gs = k.dataset.target === "klavity" ? "klavity" : "project";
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
        return o.getSelection ? o.getSelection() : typeof window < "u" ? window.getSelection() : null;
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
        const A = R.cloneRange();
        return A.selectNodeContents(Q), A.setEnd(R.endContainer, R.endOffset), wo(A.cloneContents()).length;
      } catch {
        return -1;
      }
    }, k = (x) => {
      const R = m();
      if (R)
        try {
          const A = document.createRange(), N = document.createTreeWalker(Q, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
          let O, $ = x, F = !1;
          for (; O = N.nextNode(); ) {
            if (O.nodeName === "BR") {
              if ($ === 0) {
                A.setStartBefore(O), F = !0;
                break;
              }
              $ -= 1;
              continue;
            }
            if (O.nodeType === 3) {
              const B = (O.textContent || "").length;
              if ($ <= B) {
                A.setStart(O, $), F = !0;
                break;
              }
              $ -= B;
            }
          }
          F ? A.collapse(!0) : (A.selectNodeContents(Q), A.collapse(!1)), R.removeAllRanges(), R.addRange(A);
        } catch {
        }
    }, C = () => {
      const x = b(), R = wo(Q).replace(/\n$/, "");
      Q.innerHTML = R ? nu(R) : "", x >= 0 && k(x);
    };
    Q.addEventListener("input", C), Object.defineProperty(Q, "value", {
      configurable: !0,
      get() {
        return wo(Q);
      },
      set(x) {
        const R = String(x ?? "").replace(/\n$/, "");
        Q.innerHTML = R ? nu(R) : "";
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
  const Jl = ue.querySelector("#klavity-desc-hint"), bf = () => !t.requireEmail || !!we && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(we.value.trim()), Js = () => {
    var m;
    return c.length > 0 || Ar || _.length > 0 || ie.length > 0 || Q.value.trim().length > 0 || (((m = ue.querySelector("#klavity-title")) == null ? void 0 : m.value.trim().length) ?? 0) > 0;
  };
  let Ti = null, Ai = null;
  const Zs = () => {
    var C, x, R;
    if (!Js()) {
      vr();
      return;
    }
    if (Ti) return;
    const m = document.createElement("div");
    Ti = m, m.setAttribute("role", "alertdialog"), m.setAttribute("aria-modal", "true"), m.setAttribute("aria-labelledby", "kl-cc-title"), m.style.cssText = "position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(12,10,8,.55);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)", m.innerHTML = '<div style="max-width:340px;background:var(--kl-bg,#1c1712);color:var(--kl-fg,#f5f3ee);border:1px solid var(--kl-border,#574f45);border-radius:14px;padding:20px 20px 16px;box-shadow:0 18px 48px rgba(0,0,0,.45);font-family:var(--kl-font,system-ui,sans-serif)"><div id="kl-cc-title" style="font-size:15px;font-weight:600;margin-bottom:6px">Discard this capture?</div><div style="font-size:13px;opacity:.8;line-height:1.45;margin-bottom:16px">Your screenshot and any annotations, recording or attached files will be lost.</div><div style="display:flex;gap:8px;justify-content:flex-end"><button id="kl-cc-keep" style="padding:8px 14px;border-radius:9px;border:1px solid var(--kl-border,#574f45);background:transparent;color:inherit;font-size:13px;font-weight:600;cursor:pointer">Keep editing</button><button id="kl-cc-discard" style="padding:8px 14px;border-radius:9px;border:none;background:#c0392b;color:#fff;font-size:13px;font-weight:600;cursor:pointer">Discard</button></div></div>';
    const b = () => {
      Je(m), Ti === m && (Ti = null, Ai = null);
    };
    Ai = b, m.addEventListener("click", (A) => {
      A.target === m && b();
    }), (C = m.querySelector("#kl-cc-keep")) == null || C.addEventListener("click", b), (x = m.querySelector("#kl-cc-discard")) == null || x.addEventListener("click", () => {
      b(), vr({ reason: "discard" });
    }), (o.querySelector(".klavity-modal") || Jr).appendChild(m);
    try {
      (R = m.querySelector("#kl-cc-keep")) == null || R.focus();
    } catch {
    }
  }, kf = () => {
  };
  let ti = !1;
  const pt = () => {
    if (ti) {
      xr.disabled = !0;
      return;
    }
    const m = Q.value.trim() === "";
    xr.disabled = m && !Js() || !bf(), Jl && (Jl.hidden = !(m && Js()));
  };
  if (Q.addEventListener("input", kf), Q.addEventListener("input", pt), we == null || we.addEventListener("input", pt), t.onDescriptionChange) {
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
    }), Q.addEventListener("blur", k), Q.addEventListener("change", k), Rl(k);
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
    }), ri.addEventListener("blur", k), ri.addEventListener("change", k), Rl(k);
  }
  const rn = ue.querySelector("#klavity-remail-sugg"), Qs = ue.querySelector("#klavity-remail-matches"), Zl = ue.querySelector("#klavity-remail-sugg-hint"), Ir = ue.querySelector("#klavity-remail-addcontact"), Ql = ue.querySelector(".klavity-remail-sugg-em"), ec = ue.querySelector(".klavity-remail-sugg-check");
  let rr = !1, En = "", Li = [], eo = "", to = !1, tc = 0;
  const rc = (m) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m), vf = (m) => {
    var C, x;
    const b = (m.name || m.email).trim(), k = b.split(/[\s._-]+/).filter(Boolean);
    return ((((C = k[0]) == null ? void 0 : C[0]) || "") + (((x = k[1]) == null ? void 0 : x[0]) || "")).toUpperCase() || b.slice(0, 1).toUpperCase();
  }, wf = (m) => {
    let b = 0;
    for (let k = 0; k < m.length; k++) b = b * 31 + m.charCodeAt(k) >>> 0;
    return `hsl(${b % 360} 58% 42%)`;
  };
  async function nc(m) {
    if (!t.onLookupPeople) {
      Li = [], eo = m, to = !0;
      return;
    }
    const b = ++tc;
    try {
      const k = await t.onLookupPeople(m);
      if (b !== tc) return;
      Li = Array.isArray(k) ? k : [];
    } catch {
      Li = [];
    }
    eo = m, to = !0, Or();
  }
  function Or() {
    if (!rn || !we) return;
    const m = we.value.trim(), b = m.toLowerCase();
    rr && b !== En && (rr = !1, En = "");
    const k = ei ? Li.filter((A) => !b || A.email.toLowerCase().includes(b)) : [], C = k.some((A) => A.email.toLowerCase() === b), x = ei && rc(m) && !C;
    Qs && (Qs.innerHTML = k.map((A) => `
        <button type="button" class="klavity-remail-person" role="option" data-email="${Ne(A.email)}">
          <span class="klavity-remail-av" style="background:${Ne(wf(A.email))}">${Ne(vf(A))}</span>
          <span class="klavity-remail-who">${A.name ? `${Ne(A.name)} <i>(${Ne(A.email)})</i>` : Ne(A.email)}</span>
        </button>`).join(""), Qs.querySelectorAll(".klavity-remail-person").forEach((A) => {
      A.addEventListener("click", () => {
        var N;
        we.value = A.getAttribute("data-email") || "", rr = !1, En = "", _r = we.value.trim().toLowerCase(), (N = t.onRememberEmail) == null || N.call(t, _r), Or(), pt();
      });
    }));
    const R = we.parentElement;
    R && R.classList.contains("klavity-remail-wrap") && R.classList.toggle("is-open", !!(k.length || x)), we.setAttribute("aria-expanded", k.length || x ? "true" : "false"), Ir && (Ir.hidden = !x), Zl && (Zl.hidden = !x), rn.hidden = !(k.length || x), Ql && (Ql.textContent = m), ec && (ec.hidden = !rr), Ir == null || Ir.setAttribute("aria-selected", rr ? "true" : "false");
  }
  Ir == null || Ir.addEventListener("click", () => {
    var b;
    const m = (we == null ? void 0 : we.value.trim()) || "";
    rc(m) && (rr = !rr, En = rr ? m.toLowerCase() : "", _r = rr ? m.toLowerCase() : "", _r && ((b = t.onRememberEmail) == null || b.call(t, _r)), Or(), pt());
  });
  function xf() {
    if (!we || t.requireEmail) return;
    const m = we.value.trim();
    m && m.toLowerCase() !== _r && (we.value = "", rr = !1, En = "", _r = "", Or(), pt());
  }
  function ic() {
    setTimeout(() => {
      var C;
      const b = ue.getRootNode().activeElement;
      b === we || rn && b && rn.contains(b) || (ei = !1, we && !we.value.trim() && ((C = t.onRememberEmail) == null || C.call(t, "")), xf(), Or());
    }, 0);
  }
  we == null || we.addEventListener("blur", ic), rn == null || rn.addEventListener("focusout", ic);
  let ro = null;
  if (we == null || we.addEventListener("focus", () => {
    ei = !0, Or(), to || nc("");
  }), we == null || we.addEventListener("input", () => {
    ei = !0, Or();
    const m = we.value.trim().toLowerCase();
    m !== eo && (ro && clearTimeout(ro), ro = setTimeout(() => {
      nc(m);
    }, 180));
  }), Or(), t.onEnhance) {
    const m = t.onEnhance, b = ue.querySelector("#klavity-enhance"), k = ue.querySelector("#klavity-enhance-undo"), C = ue.querySelector("#klavity-enhance-regen"), x = ue.querySelector("#klavity-enhance-spin");
    let R = 0, A = null;
    const N = () => c[Ve] || c[0] || "", O = () => {
      const F = N();
      if (!F) return "";
      const B = Ve >= 0 && Ve < c.length ? Ve : 0, V = le[B] ?? (B === 0 ? le[0] : null);
      if (!V || !Array.isArray(V.shapes) || !V.shapes.length) return F;
      const W = o.getElementById("klavity-hero-stage"), j = W == null ? void 0 : W.querySelector("canvas");
      if (j && Ve === B && j.width > 1 && j.height > 1) {
        const Y = j._klvAnnotator, J = (Y == null ? void 0 : Y.selected) ?? null;
        Y && J && (Y.selected = null, Y.redraw());
        try {
          const de = j.toDataURL("image/png");
          if (de && de.length > 64) return de;
        } catch {
        } finally {
          Y && J && (Y.selected = J, Y.redraw());
        }
      }
      return null;
    }, $ = async () => {
      if (qt) return;
      const F = ++R;
      b && (b.disabled = !0), x && (x.hidden = !1), tn == null || tn(!0);
      try {
        if (Ks && await Ks(), F !== R) return;
        const B = Q.value.trim();
        A = Q.value;
        const V = Te ? { selector: Te.selector, text: Te.text } : null, W = Ve >= 0 && Ve < c.length ? Ve : 0, j = le[W] ?? (W === 0 ? le[0] : null), Y = ry(j == null ? void 0 : j.shapes), J = N();
        let de = O();
        de === null && (de = await ny(J, j.shapes, j.w, j.h));
        const Ee = await m(B, {
          images: c.length,
          shot: de,
          annotations: j,
          annotationTexts: Y,
          picked: V
        });
        if (F !== R || !Ee) return;
        Q.value = Tp(Ee), Q.dispatchEvent(new Event("input", { bubbles: !0 })), Kr = Ee.suggestedSeverity || null, Xr = Ee.suggestedPriority || null, Q.classList.add("kl-just-enhanced"), setTimeout(() => Q.classList.remove("kl-just-enhanced"), 700), k && (k.hidden = !1), C && (C.hidden = !1), pt();
      } catch {
      } finally {
        F === R && (b && (b.disabled = !1), x && (x.hidden = !0), tn == null || tn(!1));
      }
    };
    b == null || b.addEventListener("click", () => {
      $();
    }), C == null || C.addEventListener("click", () => {
      $();
    }), k == null || k.addEventListener("click", () => {
      A !== null && (Q.value = A, Q.dispatchEvent(new Event("input", { bubbles: !0 })), pt()), A = null, Kr = null, Xr = null, k && (k.hidden = !0), C && (C.hidden = !0);
    });
  }
  if (t.onCheckKnown) {
    const m = ue.querySelector("#klavity-known"), b = t.onCheckKnown;
    let k = null, C = 0, x = "";
    const R = () => {
      m && (m.hidden = !0, m.textContent = "");
    }, A = (O) => {
      var F;
      if (!m) return;
      const $ = O.headline ? Ne(O.headline) : "Already reported";
      m.innerHTML = `<span class="kl-known-ic">${ee("check-circle", { size: 15 })}</span><div class="kl-known-body"><span class="kl-known-title">${$}</span> — status: <span class="kl-known-status">${Ne(O.statusLabel)}</span>. We're already tracking "${Ne(O.title)}". Add your note and submit anyway — it'll be linked.</div><button type="button" class="kl-known-dismiss" id="klavity-known-dismiss">Dismiss</button>`, m.hidden = !1, (F = m.querySelector("#klavity-known-dismiss")) == null || F.addEventListener("click", () => {
        x = Q.value.trim(), R();
      });
    }, N = async () => {
      const O = Q.value.trim();
      if (O.length < 12 || O === x) {
        R();
        return;
      }
      const $ = ++C;
      try {
        const F = await b(O);
        if ($ !== C) return;
        if (Q.value.trim() === x) {
          R();
          return;
        }
        F ? A(F) : R();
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
    }, C = ue.querySelector("#klavity-clarity-tip"), x = ue.querySelector("#klavity-clarity-tip-text"), R = ue.querySelector("#klavity-nudge"), A = t.onClarityTip, N = /* @__PURE__ */ new Map();
    let O = null, $ = 0;
    const F = (Y, J, de) => {
      if (!Y) return;
      Y.classList.toggle("done", J);
      const Ee = Y.querySelector(".kl-clr-mark");
      Ee && (Ee.innerHTML = J ? ee("check", { size: 12 }) : "○"), Y.setAttribute("aria-label", (J ? "covered: " : "missing: ") + de);
    }, B = () => {
      C && (C.hidden = !0);
    }, V = (Y) => {
      !C || !x || zy(Y) || (x.innerHTML = Ne(Y) + '<span class="kl-clr-aitag">AI</span>', C.hidden = !1);
    }, W = () => {
      const Y = Q.value, J = xp(Y);
      m && (m.hidden = Y.trim().length === 0, m.classList.remove("l1", "l2", "l3"), m.classList.add(J.level === "great" ? "l3" : J.level === "good" ? "l2" : "l1")), b && (b.textContent = J.label), F(k.problem, J.coverage.problem, "What's broken"), F(k.expected, J.coverage.expected, "What you expected"), F(k.repro, J.coverage.repro, "How to reproduce"), R && !R.hidden && (R.hidden = !0), J.level === "great" && B();
    }, j = () => {
      !A || !C || (O && clearTimeout(O), O = setTimeout(async () => {
        const Y = Q.value.trim();
        if (!Ny(Y)) {
          B();
          return;
        }
        if (N.has(Y)) {
          V(N.get(Y));
          return;
        }
        const J = ++$;
        try {
          const de = await A(Y, { images: c.length });
          if (J !== $ || Q.value.trim() !== Y) return;
          de && de.tip && (N.set(Y, de.tip), V(de.tip));
        } catch {
        }
      }, 1e3));
    };
    Q.addEventListener("input", () => {
      W(), j();
    }), W(), (hc = ue.querySelector("#klavity-nudge-add")) == null || hc.addEventListener("click", () => {
      R && (R.hidden = !0);
      try {
        Q.focus();
      } catch {
      }
    }), (fc = ue.querySelector("#klavity-nudge-anyway")) == null || fc.addEventListener("click", () => {
      R && (R.hidden = !0), xr.click();
    });
  }
  Jr.addEventListener("click", (m) => {
    m.target === Jr && Zs();
  }), (mc = ue.querySelector("#klavity-x")) == null || mc.addEventListener("click", () => Zs()), (gc = ue.querySelector("#klavity-min")) == null || gc.addEventListener("click", () => {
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
    }), o.querySelectorAll("#klavity-title,#klavity-remail,.kl-type-chip,.klavity-toggle button,#klavity-mask-numbers,.kl-file-rm,.klavity-rm,.klavity-mk,.klavity-retake").forEach((k) => {
      k.disabled = m;
    }), m ? (en == null || en(), xr.disabled = !0) : (pt(), Ei());
  }, ur = (m) => {
    sc().forEach((b) => {
      b.classList.remove("kl-active"), b.removeAttribute("aria-pressed");
    }), m && (m.classList.add("kl-active"), m.setAttribute("aria-pressed", "true"));
  }, dr = ue.querySelector("#klavity-voice");
  if (dr) {
    const k = dr.querySelector(".kl-vring-prog");
    let C = 0, x = 0, R = !1, A, N = "", O = !1;
    const $ = [], F = () => {
      $.splice(0).forEach((K) => {
        try {
          K();
        } catch {
        }
      });
    }, B = () => {
      x = Date.now();
      const K = () => {
        const se = Date.now() - x, pe = Math.min(se / 18e4, 1);
        if (k == null || k.setAttribute("stroke-dashoffset", String(pe * 81.68)), se >= 165e3 && dr.classList.add("kl-voice-warn"), se >= 18e4) {
          A.stop();
          return;
        }
        C = requestAnimationFrame(K);
      };
      C = requestAnimationFrame(K);
    }, V = () => {
      cancelAnimationFrame(C), k == null || k.setAttribute("stroke-dashoffset", String(81.68)), dr.classList.remove("kl-voice-warn");
    }, W = ue.querySelector("#klavity-voice-status");
    let j = null;
    const Y = () => {
      j && (clearTimeout(j), j = null), W && (W.hidden = !0, W.textContent = "", W.classList.remove("kl-vs-info", "kl-vs-err"));
    }, J = (K, se, pe) => {
      !W || !se || (j && (clearTimeout(j), j = null), W.classList.remove("kl-vs-info", "kl-vs-err"), W.classList.add(K === "err" ? "kl-vs-err" : "kl-vs-info"), W.textContent = se, W.hidden = !1, pe && (j = setTimeout(Y, pe)));
    }, de = "Recording — tap to stop", Ee = () => {
      W && W.classList.contains("kl-vs-info") && Y();
    }, De = (K) => {
      dr.classList.toggle("kl-voice-rec", K), dr.setAttribute("aria-pressed", K ? "true" : "false"), dr.setAttribute("aria-label", K ? "Stop recording" : "Voice dictation"), dr.title = K ? de : "Voice dictation";
    }, ht = (K) => {
      let se = "";
      K.onTranscript = (pe) => {
        if (!O) {
          se = "", N = qi(N, pe), Q.value = N;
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
      }, K.onInterim = (pe) => {
        if (O) return;
        se = pe || "";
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
      }, K.onStatus = (pe, Oe) => {
        pe === "idle" ? Ee() : J("info", Oe);
      }, K.onError = (pe, Oe) => {
        Oe && J("err", Oe, 4e3);
      }, K.onStop = () => {
        if (!O) {
          se && (N = qi(N, se), se = ""), N && (N = Gc(N), Q.value = N);
          try {
            Q.scrollTop = Q.scrollHeight;
          } catch {
          }
          try {
            Q.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
        }
        R = !1, De(!1), V(), Ee(), pt(), F();
      };
    }, Ot = () => {
      const K = new ci();
      return ht(K), K;
    }, nr = () => {
      if (!R) {
        De(!1), V(), Ee();
        return;
      }
      ci.isSupported() ? (N = Q.value, A = Ot(), J("info", "Reconnecting dictation…"), A.start()) : (R = !1, De(!1), V(), J("err", "Voice dictation is unavailable right now", 4e3));
    }, sn = () => {
      if (!(U === "server" && t.onDictate)) return null;
      const K = new cs({ transcribe: (se) => t.onDictate(se) });
      return ht(K), K.onUnavailable = nr, K;
    }, yt = (K) => {
      const se = () => N.length > 0 && !/\s$/.test(N) ? " " : "";
      let pe = "";
      K.onTranscript = (Oe) => {
        if (!O) {
          pe = "", N = qi(N, Oe), Q.value = N;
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
      }, K.onInterim = (Oe) => {
        if (!O) {
          pe = Oe || "", Q.value = N + se() + Oe;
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
      }, K.onStatus = (Oe, Ht) => {
        Oe === "idle" ? Ee() : J("info", Ht);
      }, K.onError = (Oe, Ht) => {
        Ht && J("err", Ht, 4e3);
      }, K.onStop = () => {
        if (!O) {
          pe && (N = qi(N, pe), pe = ""), N && (N = Gc(N)), Q.value = N;
          try {
            Q.scrollTop = Q.scrollHeight;
          } catch {
          }
          try {
            Q.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
        }
        R = !1, De(!1), V(), Ee(), pt(), F();
      }, K.onUnavailable = () => {
        if (!O) {
          Q.value = N;
          try {
            Q.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
        }
        if (!R) {
          De(!1), V(), Ee();
          return;
        }
        const Oe = sn();
        if (Oe) {
          A = Oe, J("info", "Reconnecting dictation…"), A.start();
          return;
        }
        nr();
      };
    }, Wt = () => {
      if (U === "server" && t.dictationStreamUrl && us.isSupported()) {
        const K = new us({ url: t.dictationStreamUrl });
        return yt(K), K;
      }
      return sn() ?? Ot();
    };
    A = Wt(), dr.addEventListener("click", () => {
      R ? A.stop() : (Y(), O = !1, N = Q.value, A = Wt(), R = !0, De(!0), A.start(), B());
    }), en = () => {
      R && A.stop();
    }, Ks = (K = 2500) => R ? new Promise((se) => {
      let pe = !1;
      const Oe = () => {
        pe || (pe = !0, clearTimeout(Ht), O = !0, R && (R = !1, De(!1), V(), Ee()), se());
      }, Ht = setTimeout(Oe, K);
      $.push(Oe);
      try {
        A.stop();
      } catch {
        Oe();
      }
    }) : (O = !0, Promise.resolve()), tn = (K) => {
      dr.disabled = K || ti;
    };
  }
  function oc() {
    var k;
    const m = (we == null ? void 0 : we.value.trim()) || "", b = m && (t.requireEmail || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) ? m : void 0;
    return b && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b) && ((k = t.onRememberEmail) == null || k.call(t, b.toLowerCase())), { email: b, createContact: !!(b && rr && b.toLowerCase() === En) };
  }
  xr.addEventListener("click", async () => {
    var J;
    if (ti || qt || xr.disabled) return;
    ti = !0, xr.disabled = !0;
    const m = Q.value.trim(), b = ue.querySelector("#klavity-title"), k = b ? b.value.trim() : "", C = At === "feature" ? "feature" : "bug";
    u && await Promise.race([u, Promise.resolve()]), Zn && await qs;
    const x = d.slice(), R = Le(), A = _.slice(), N = ie.slice(), O = At, { email: $, createContact: F } = oc();
    at(!0), xr.textContent = "Uploading…";
    const B = o.getElementById("klavity-err");
    B.style.display = "none";
    const V = o.getElementById("klavity-progress"), W = o.getElementById("klavity-progress-fill");
    V && W && (V.classList.add("show"), W.style.transition = "none", W.style.width = "8%", W.offsetWidth, W.style.transition = "width 10s cubic-bezier(.05,.7,.2,1)", requestAnimationFrame(() => {
      W.style.width = "90%";
    }));
    const j = () => {
      W && (W.style.transition = "width .25s ease", W.style.width = "100%");
    }, Y = () => {
      V && W && (V.classList.remove("show"), W.style.transition = "none", W.style.width = "0");
    };
    try {
      const de = await Promise.all(x), Ee = {
        type: C,
        ...Ce ? { kind: O } : {},
        ...k ? { title: k } : {},
        description: m,
        screenshots: de,
        ...A.length ? { files: A } : {},
        ...N.length ? { recordings: N } : {},
        annotations: R,
        reporterEmail: $,
        createContact: F,
        // KLA submit-target: ride the reporter's destination choice through onSubmit. Only present when the
        // segmented control was rendered (cfg.submitTargetToggle !== false); default 'project' (never surprise-
        // route to Klavity). The server resolves the real Klavity intake project — the client only says 'klavity'.
        ...n.submitTargetToggle !== !1 ? { feedbackTarget: Gs } : {},
        // KLA-586: ride the accepted AI-Enhance draft's severity/priority as structured fields (cleared on Undo).
        ...Kr ? { suggestedSeverity: Kr } : {},
        ...Xr ? { suggestedPriority: Xr } : {},
        // #638: only when the toggle was rendered — the reporter's console-logs opt-in (DEFAULT false). Read
        // live from the checkbox so the current state travels; the host attaches console logs only when true.
        ...t.consoleAttachToggle ? { attachConsole: !!((J = o.getElementById("klavity-conlog-cb")) != null && J.checked) } : {}
      };
      if (t.backgroundUpload) {
        t.onSubmit(Ee), vr({ immediate: !0, reason: "submitted" });
        return;
      }
      const De = await t.onSubmit(Ee);
      if (Ye) return;
      j(), t.success ? If(De.issueKey, De.issueUrl, t.success) : _f(De.issueKey, De.issueUrl);
    } catch (de) {
      Y();
      const Ee = (de == null ? void 0 : de.message) || "Unknown error";
      try {
        console.error("[Klavity] submit failed:", de);
      } catch {
      }
      B.textContent = n.debug ? `Couldn't submit your report — ${Ee}` : "Couldn't submit your report. Please check your connection and try again.", B.style.display = "block", xr.textContent = "Submit", ti = !1, at(!1);
    }
  });
  function Sf(m, b) {
    var N;
    const { dataUrl: k, quality: C, suggestSharp: x, blank: R } = Gt(b);
    if (!k) return;
    const A = c.lastIndexOf(m);
    if (!(A < 0)) {
      if (R) {
        h[A] = !0, Me();
        return;
      }
      c[A] = k, d[A] = t.compressImage ? t.compressImage(k) : Promise.resolve(k), a[A] = C, h[A] = !!x && C !== "real-pixel", le[A] && delete le[A], delete it[A], delete gt[A], delete _t[A], Me();
      try {
        (N = t.onShotReplaced) == null || N.call(t, A, k, C);
      } catch {
      }
    }
  }
  async function Ef(m) {
    if (!t.onCaptureViewport) return !1;
    let b = null;
    const { geo: k } = Zr();
    try {
      const { dataUrl: x } = Gt(await t.onCaptureViewport());
      Qr(x, k, { kind: "viewport" }), x && (b = x, l = !1, Kt(x, "rendered", void 0, !0, !1), m && ur(m));
    } catch {
    } finally {
    }
    const C = (async () => {
      const { geo: x } = Zr();
      try {
        const R = await t.onCaptureFull();
        if (Qr(Gt(R).dataUrl, x, { kind: "full" }), b) Sf(b, R);
        else {
          l = !1;
          const { dataUrl: A, quality: N, suggestSharp: O } = Gt(R);
          A && (Kt(A, N, void 0, !0, !!O), m && ur(m));
        }
      } catch {
        l = !1, Me();
      } finally {
        u === C && (u = null);
      }
    })();
    return u = C, !0;
  }
  async function ac(m) {
    if (!t.onCaptureViewport) return !1;
    const { geo: b } = Zr();
    try {
      const { dataUrl: k, blank: C } = Gt(await t.onCaptureViewport());
      C || Qr(k, b, { kind: "viewport" }), C && c.length === 0 ? Fs() : k ? (l = !1, Kt(k, "rendered", void 0, !0, !1)) : (l = !1, Me());
    } catch {
      l = !1, Me();
    } finally {
    }
    return !0;
  }
  const nn = ue.querySelector("#klavity-full");
  nn.addEventListener("click", async () => {
    if (!qt && !(t.onCaptureSharp && t.snapWithoutSharePrompt && (await no()).ok)) {
      at(!0), nn.classList.add("kl-loading");
      try {
        if (t.onCaptureViewport) {
          await Ef(nn);
          return;
        }
        const { restore: m, geo: b } = Zr();
        try {
          const { dataUrl: k, quality: C, suggestSharp: x } = Gt(await t.onCaptureFull());
          Qr(k, b, { kind: "full" }), Kt(k, C, void 0, !0, !!x), ur(nn);
        } finally {
          m == null || m();
        }
      } catch {
      } finally {
        nn.classList.remove("kl-loading"), at(!1);
      }
    }
  });
  async function no(m) {
    const b = m != null && m.viewport && t.onCaptureSharpViewport ? t.onCaptureSharpViewport : t.onCaptureSharp;
    if (qt || !b || !Be) return { ok: !1, declined: !1 };
    const k = Be.querySelector(".kl-sharp-label");
    at(!0), Be.classList.add("kl-loading"), s.style.display = "none";
    const C = k ?? Be, x = C.textContent;
    C.textContent = "Capturing…";
    let R = !1, A = !1;
    try {
      const { restore: N, geo: O } = Zr();
      let $;
      try {
        $ = await b();
      } finally {
        N == null || N();
      }
      if ($) {
        const { dataUrl: F, quality: B } = Gt($);
        Qr(F, O, { kind: m != null && m.viewport ? "viewport" : "full" }), F && (Kt(F, B ?? "real-pixel", void 0, !0, !1, { kind: m != null && m.viewport ? "viewport" : "full" }), ur(Be), R = !0, M = !0);
      }
    } catch (N) {
      if (Sb(N)) {
        if (A = !0, !(m != null && m.onOpen))
          try {
            Xh();
          } catch {
          }
      } else
        try {
          console.warn("[Klavity] Screen capture failed; using rendered fallback:", N);
        } catch {
        }
    } finally {
      m != null && m.onOpen && A || (s.style.display = "", C.textContent = x, Be.classList.remove("kl-loading"), at(!1));
    }
    return { ok: R, declined: A };
  }
  Be && t.onCaptureSharp && Be.addEventListener("click", () => {
    no();
  });
  const lc = ue.querySelector("#klavity-file"), cc = ue.querySelector("#klavity-upload");
  cc.addEventListener("click", () => {
    if (!qt) {
      if (!S && c.length >= w) {
        tr(`You can attach up to ${w} images.`);
        return;
      }
      lc.click();
    }
  }), lc.addEventListener("change", async (m) => {
    const b = m.target, k = b.files ? Array.from(b.files) : [];
    if (b.value = "", !k.length) return;
    const C = c.length, x = _.length;
    S ? await nf(k) : await Ws(k), (c.length > C || _.length > x) && ur(cc);
  });
  const ni = o.getElementById("klavity-record");
  ni && t.onRecord && ni.addEventListener("click", async () => {
    if (qt) return;
    if (ie.length >= ae) {
      tr(`You can attach up to ${ae} recordings.`);
      return;
    }
    at(!0), ni.classList.add("kl-loading");
    const m = (b) => {
      s.style.display = b === "recording" ? "none" : "";
    };
    try {
      const b = await t.onRecord(m);
      if (b) {
        const k = ie.findIndex((C) => C.id && b.id && C.id === b.id || C.dataUrl && b.dataUrl && C.dataUrl === b.dataUrl);
        k >= 0 ? (ie[k] = b, ke = k) : (ie.push(b), ke = ie.length - 1), Ge = null, Sn(), ur(ni);
      }
    } catch {
    } finally {
      s.style.display = "", ni.classList.remove("kl-loading"), at(!1);
    }
  }), tt && (Xt(), (yc = o.getElementById("klavity-multi-start")) == null || yc.addEventListener("click", () => {
    lf();
  }), me && ((bc = t.initialWalk) != null && bc.active) ? jl(t.initialWalk.issues) : t.initialMultiRecordingId ? cf(t.initialMultiRecordingId) : tt && t.initialMultiIssues ? of(t.initialMultiIssues) : me && ((kc = t.initialWalk) != null && kc.issues.length) && Yl(t.initialWalk.issues));
  const io = o.getElementById("klavity-region");
  io && t.onRegionCapture && (io.onclick = () => {
    qt || (at(!0), document.removeEventListener("keydown", wr, { capture: !0 }), s.style.display = "none", Ib(async (m) => {
      document.addEventListener("keydown", wr, { capture: !0 });
      try {
        const { restore: b, geo: k } = Zr();
        let C;
        try {
          C = await t.onRegionCapture(m);
        } finally {
          b == null || b();
        }
        if (C) {
          const { dataUrl: x, quality: R, suggestSharp: A } = Gt(C);
          Qr(x, k, { kind: "region", rect: m }), x && (Kt(x, R, void 0, !0, !!A, { kind: "region", rect: m }), ur(io));
        }
      } finally {
        s.style.display = "", at(!1);
      }
    }, () => {
      document.addEventListener("keydown", wr, { capture: !0 }), s.style.display = "", at(!1);
    }));
  });
  const Cn = o.getElementById("klavity-pick"), Mn = o.getElementById("klavity-pickinfo"), uc = () => {
    var k;
    if (Cn && (Cn.classList.toggle("kl-active", !!Te), Te ? Cn.setAttribute("aria-pressed", "true") : Cn.removeAttribute("aria-pressed")), !Mn) return;
    if (!Te) {
      Mn.hidden = !0, Mn.innerHTML = "";
      return;
    }
    Mn.hidden = !1;
    const { text: m } = Te, b = m ? `: <span class="kl-pick-txt">${Ne(m)}</span>` : "";
    Mn.innerHTML = `<span class="kl-pick-ic">${ee("mouse-pointer-2", { size: 13 })}</span><span>Element pinned${b}</span><button type="button" class="kl-pick-clear" id="klavity-pick-clear">Clear</button>`, (k = Mn.querySelector("#klavity-pick-clear")) == null || k.addEventListener("click", () => {
      Te = null, uc();
    });
  };
  Cn && t.onPickElement && (Cn.onclick = async () => {
    if (!qt) {
      at(!0), document.removeEventListener("keydown", wr, { capture: !0 }), s.style.display = "none";
      try {
        const m = await t.onPickElement();
        m && (Te = m, uc(), m.shot && Kt(m.shot, m.shotQuality, void 0, !0, !1, { kind: "element", selector: m.selector, rect: m.rect }));
      } catch {
      } finally {
        document.addEventListener("keydown", wr, { capture: !0 }), s.style.display = "", at(!1);
      }
    }
  });
  function It(m, b = 15) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${b}" height="${b}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-0.125em">${m}</svg>`;
  }
  const pr = 20;
  function Cf(m) {
    const b = (R, A, N, O) => `<button type="button" class="kl-htool" data-tool="${R}" title="${A} (${O.toUpperCase()})" aria-label="${A}">${N}<span class="kl-hk">${O.toUpperCase()}</span></button>`, k = (R) => {
      const A = R.replace("#", "");
      if (!/^[0-9a-fA-F]{6}$/.test(A)) return !1;
      const N = parseInt(A.slice(0, 2), 16), O = parseInt(A.slice(2, 4), 16), $ = parseInt(A.slice(4, 6), 16);
      return (0.2126 * N + 0.7152 * O + 0.0722 * $) / 255 > 0.7;
    }, C = (R) => `<button type="button" class="kl-hcolor${k(R) ? " kl-hcolor-light" : ""}" data-color="${R}" style="background:${R}" title="${R}" aria-label="Colour ${R}"></button>`;
    return (
      // Klavity logo, TOP-LEFT of the editor toolbar. It links to the homepage (UTM-stamped so clicks are
      // attributable to WHICH project/site) — the href is assigned in JS (never innerHTML) per this file's
      // XSS guards. See heroLogoHref + the #kl-hero-logo wiring in mountHeroAnnotator.
      '<a class="kl-hlogo" id="kl-hero-logo" target="_blank" rel="noopener" title="Powered by Klavity — visit klavity.in" aria-label="Klavity homepage (opens in a new tab)"><svg width="20" height="20" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g fill="#818cf8"><circle cx="15" cy="9" r="2"/><circle cx="11" cy="16" r="2"/><circle cx="10" cy="24" r="2"/><circle cx="11" cy="32" r="2"/><circle cx="15" cy="39" r="2"/><circle cx="33" cy="9" r="2"/><circle cx="37" cy="16" r="2"/><circle cx="38" cy="24" r="2"/><circle cx="37" cy="32" r="2"/><circle cx="33" cy="39" r="2"/></g><g stroke="#818cf8" stroke-width="1.6" stroke-linecap="round" opacity="0.4"><line x1="15" y1="9" x2="33" y2="9"/><line x1="11" y1="16" x2="37" y2="16"/><line x1="10" y1="24" x2="38" y2="24"/><line x1="11" y1="32" x2="37" y2="32"/><line x1="15" y1="39" x2="33" y2="39"/></g></svg><span class="kl-hlogo-word">Klavity</span></a><span class="kl-hsep"></span>' + // Select: pick an added annotation to move / resize it, recolour it, change its stroke/size, edit a
      // text's words (double-click) or delete it (Delete key).
      b("select", "Select & edit", It('<path d="M5 3l14 8-6 1.5L9.5 19z"/>', pr), "v") + '<span class="kl-hsep"></span>' + // Annotation tools, in the product-specified order: Rectangle, Arrow, Text, Counter,
      // Pencil, Line, Circle — larger glyphs (TOOL_ICON) so they're easy to tell apart and select.
      b("rect", "Rectangle", It('<rect x="4" y="5" width="16" height="14" rx="1.5"/>', pr), "r") + b("arrow", "Arrow", It('<line x1="5" y1="19" x2="19" y2="5"/><polyline points="10 5 19 5 19 14"/>', pr), "a") + b("text", "Text", It('<path d="M5 6h14M12 6v13M9 19h6"/>', pr), "t") + b("count", "Counter", It('<circle cx="12" cy="12" r="9"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor" stroke="none">1</text>', pr), "c") + b("pen", "Pencil", ee("pencil", { size: pr }), "p") + b("line", "Line", It('<line x1="5" y1="19" x2="19" y2="5"/>', pr), "l") + b("circle", "Circle", It('<circle cx="12" cy="12" r="9"/>', pr), "o") + `<span class="kl-hsep"></span><label class="kl-hmask" title="Black out numbers in your screenshots"><input type="checkbox" class="kl-hmask-cb"${i ? " checked" : ""}>${ee("eye-off", { size: 13 })}<span>Mask numbers</span></label>` + b("pixelate", "Redact (pixelate)", It('<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>', pr), "b") + b("crop", "Crop", It('<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>', pr), "k") + // Undo / Redo / Clear — pushed to the TOP-RIGHT of the Screenshot tab (end of the tools row). They cover
      // every annotation tool, edits, crop and clear. The break after them starts the colour/stroke/zoom row.
      `<span class="kl-hgrow"></span><span class="kl-hgroup kl-hhist"><button type="button" class="kl-htbtn kl-hhistbtn" id="kl-hero-undo" title="Undo (Cmd+Z / Ctrl+Z)" aria-label="Undo"${Ll(Ve) ? "" : " disabled"}>${It('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>', 17)}<span class="kl-hk">Undo</span></button><button type="button" class="kl-htbtn kl-hhistbtn" id="kl-hero-redo" title="Redo (Cmd+Shift+Z / Ctrl+Y)" aria-label="Redo"${_l(Ve) ? "" : " disabled"}>${It('<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 15-6.7L21 13"/>', 17)}<span class="kl-hk">Redo</span></button><button type="button" class="kl-htbtn kl-hhistbtn" id="kl-hero-clear" title="Clear all annotations" aria-label="Clear">${ee("trash-2", { size: 17 })}<span class="kl-hk">Clear</span></button></span><span class="kl-hbreak" aria-hidden="true"></span><span class="kl-hcolors">` + C("#ef4444") + C("#f97316") + C("#16a34a") + C("#3b82f6") + C("#ffffff") + C("#111827") + // Custom colour picker — a rainbow swatch that opens a native <input type="color">. The chosen colour
      // becomes the active colour and shows as the selected swatch. Input is visually hidden but focusable
      // via the button (kept inside the shadow root so its styling stays scoped).
      '<span class="kl-hcolor-cwrap"><button type="button" class="kl-hcolor kl-hcolor-custom" title="Custom colour" aria-label="Choose a custom colour"></button><input type="color" class="kl-hcolor-input" value="#ef4444" aria-label="Custom colour value" tabindex="-1"></span></span><span class="kl-hsep"></span><span class="kl-hgroup"><span class="kl-hlabel">Stroke</span><button type="button" class="kl-hopt" data-stroke="0.6" title="Thin stroke" aria-label="Thin stroke">S</button><button type="button" class="kl-hopt kl-on" data-stroke="1" title="Medium stroke" aria-label="Medium stroke">M</button><button type="button" class="kl-hopt" data-stroke="1.8" title="Thick stroke" aria-label="Thick stroke">L</button><button type="button" class="kl-hopt" data-stroke="2.8" title="Extra-thick stroke" aria-label="Extra-thick stroke">XL</button></span><span class="kl-htextopts" id="kl-hero-textopts" hidden><span class="kl-hsep"></span><span class="kl-hlabel">Outline</span><button type="button" class="kl-hopt kl-on" data-outline="black" title="Black outline"><span class="kl-osq" style="background:#111"></span></button><button type="button" class="kl-hopt" data-outline="white" title="White outline"><span class="kl-osq" style="background:#fff;border:1px solid #999"></span></button><button type="button" class="kl-hopt" data-outline="none" title="No outline">None</button><span class="kl-hlabel">Size</span><button type="button" class="kl-hopt" data-size="18" title="Small">S</button><button type="button" class="kl-hopt kl-on" data-size="26" title="Medium">M</button><button type="button" class="kl-hopt" data-size="40" title="Large">L</button></span><span class="kl-hsep"></span>' + // #449: explicit "Revert crop" — shown only after a crop on this image (visibility driven by the
      // per-image crop stack). Reverts the most recent crop to its pre-crop image + original markup.
      (m ? `<button type="button" class="kl-htbtn kl-hrevert" id="kl-hero-revert" title="Revert crop to original" aria-label="Revert crop">${It('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 5 5v2"/>', 14)}<span class="kl-hk kl-hrevert-lbl">Revert</span></button>` : "") + `<span class="kl-hgrow"></span><span class="kl-hgroup kl-hzoom"><button type="button" class="kl-htbtn" id="kl-hero-zoomout" title="Zoom out (Z toggles fit / 2×)" aria-label="Zoom out">${It('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16" y2="16"/><line x1="8" y1="11" x2="14" y2="11"/>', 14)}</button><button type="button" class="kl-htbtn" id="kl-hero-zoomin" title="Zoom in (Z toggles fit / 2×)" aria-label="Zoom in">${It('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16" y2="16"/><line x1="8" y1="11" x2="14" y2="11"/><line x1="11" y1="8" x2="11" y2="14"/>', 14)}</button></span>`
    );
  }
  function ii() {
    Tr && (document.removeEventListener("keydown", Tr, { capture: !0 }), Tr = null);
  }
  function so() {
    const m = o.getElementById("klavity-hero-stage"), b = o.getElementById("klavity-hero-tools");
    b && (b.innerHTML = ""), m && (m.innerHTML = `<div class="kl-hero-empty" id="klavity-hero-empty"><span class="kl-hero-empty-ic">${ee("image", { size: 34 })}</span><span id="klavity-hero-empty-txt">${Ne(Jh())}</span></div>`), ii();
  }
  function dc() {
    if (Ge != null && !(_[Ge] && an(_[Ge]) === "video") && (Ge = null), ke != null && !ie[ke] && (ke = null), ke != null) {
      pc(ie[ke].dataUrl);
      return;
    }
    if (Ge != null) {
      pc(_[Ge] ? ye(_[Ge]) : void 0);
      return;
    }
    if (c.length === 0) {
      Ve = 0, so();
      return;
    }
    Ve >= c.length && (Ve = c.length - 1), Ve < 0 && (Ve = 0), Af(Ve);
  }
  let Nr = null;
  function pc(m) {
    const b = o.getElementById("klavity-hero-stage"), k = o.getElementById("klavity-hero-tools");
    if (!b || !m) {
      so();
      return;
    }
    if (ii(), k && (k.innerHTML = ""), b.innerHTML = "", Nr) {
      try {
        URL.revokeObjectURL(Nr);
      } catch {
      }
      Nr = null;
    }
    let C = m;
    const x = ke != null && ie[ke] ? ie[ke] : null;
    if (x && x.blob instanceof Blob && typeof URL < "u" && typeof URL.createObjectURL == "function")
      try {
        C = URL.createObjectURL(x.blob), Nr = C;
      } catch {
      }
    else if (m.startsWith("data:") && typeof URL < "u" && typeof URL.createObjectURL == "function")
      try {
        const $ = m.split(",");
        if ($.length >= 2) {
          const F = $[0].match(/:(.*?);/), B = (F ? F[1] : "video/webm").split(";")[0], V = atob($[1]);
          let W = V.length;
          const j = new Uint8Array(W);
          for (; W--; )
            j[W] = V.charCodeAt(W);
          const Y = new Blob([j], { type: B });
          C = URL.createObjectURL(Y), Nr = C;
        }
      } catch {
      }
    const R = document.createElement("div");
    R.className = "kl-hero-vwrap", R.style.cssText = "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;max-width:100%;max-height:100%;";
    const A = document.createElement("video");
    A.src = C, A.controls = !0, A.setAttribute("playsinline", ""), A.preload = "metadata", A.className = "kl-hero-video", A.style.cssText = "display:block;max-width:100%;max-height:100%;border-radius:8px;background:#000;box-shadow:0 12px 40px rgba(0,0,0,.5);";
    const N = document.createElement("div");
    N.className = "kl-hero-verror", N.style.cssText = "display:none;flex-direction:column;align-items:center;gap:6px;color:#fff;font-size:13px;text-align:center;";
    const O = document.createElement("a");
    O.href = C || m, O.setAttribute("download", "recording.webm"), O.setAttribute("target", "_blank"), O.setAttribute("rel", "noopener"), O.textContent = "Download recording", O.style.cssText = "color:#a5b4fc;font-size:12px;text-decoration:underline;", N.innerHTML = "<span>This recording couldn’t play here.</span>", N.appendChild(O), R.appendChild(A), R.appendChild(N), b.appendChild(R), Mf(A, N);
  }
  function Mf(m, b) {
    let k = !1, C = null;
    m.addEventListener("loadedmetadata", () => {
      if (!isFinite(m.duration) || isNaN(m.duration) || m.duration <= 0) {
        k = !0;
        try {
          m.currentTime = 1e101;
        } catch {
        }
        C = setTimeout(() => {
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
        k = !1, C && clearTimeout(C);
        try {
          m.currentTime = 0;
        } catch {
        }
      }
    }), m.addEventListener("error", () => {
      if (k) {
        k = !1, C && clearTimeout(C);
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
  function Rf(m, b, k, C, x) {
    const R = c[m];
    if (!R) return;
    const A = new Image();
    A.onload = () => {
      var W, j;
      if (c[m] !== R) return;
      const N = document.createElement("canvas");
      N.width = Math.max(1, Math.round(C)), N.height = Math.max(1, Math.round(x));
      const O = N.getContext("2d");
      if (!O) return;
      O.drawImage(A, b, k, C, x, 0, 0, N.width, N.height);
      let $;
      try {
        $ = N.toDataURL("image/png");
      } catch {
        return;
      }
      const F = ((W = it[m]) == null ? void 0 : W.length) ?? 0, B = Jn(m);
      c[m] = $, d[m] = t.compressImage ? t.compressImage($) : Promise.resolve($);
      const V = (j = le[m]) == null ? void 0 : j.shapes;
      Array.isArray(V) && V.length ? le[m] = { w: N.width, h: N.height, shapes: hb(V, -b, -k) } : delete le[m], zs(m, B), (gt[m] ?? (gt[m] = [])).push({ snap: B, mark: F }), Gr(m), Me(), Tf(R, $, A.naturalWidth, A.naturalHeight, b, k, N.width, N.height);
    }, A.src = R;
  }
  function Tf(m, b, k, C, x, R, A, N) {
    const $ = ((V) => (V || []).map((W) => ({ x: Math.max(0, W.x - x), y: Math.max(0, W.y - R), w: Math.min(A, W.x - x + W.w) - Math.max(0, W.x - x), h: Math.min(N, W.y - R + W.h) - Math.max(0, W.y - R) })).filter((W) => W.w > 0 && W.h > 0))(Dl(m, k, C));
    $.length && oe.set(b, $);
    const F = ze.get(m);
    if (!F) return;
    const B = new Image();
    B.onload = () => {
      const V = document.createElement("canvas");
      V.width = A, V.height = N;
      const W = V.getContext("2d");
      if (!W) return;
      W.drawImage(B, x, R, A, N, 0, 0, A, N);
      let j;
      try {
        j = V.toDataURL("image/png");
      } catch {
        return;
      }
      ze.set(b, j), Se.set(j, b), $.length && oe.set(j, $);
    }, B.src = F;
  }
  function Af(m) {
    var O, $, F, B, V, W;
    const b = o.getElementById("klavity-hero-stage"), k = o.getElementById("klavity-hero-tools");
    if (!b || !k) return;
    const C = c[m];
    if (!C) {
      so();
      return;
    }
    ii(), b.innerHTML = "";
    const x = document.createElement("canvas");
    x.width = 1, x.height = 1, x.style.cssText = "display:block;max-width:100%;max-height:100%;object-fit:contain;cursor:crosshair;touch-action:none;background:#fff;border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,.5);";
    const R = new za(x, C), A = (O = le[m]) == null ? void 0 : O.shapes;
    Array.isArray(A) && A.forEach((j) => R.shapes.push({ ...j })), b.appendChild(x);
    const N = new Image();
    N.onload = () => {
      !document.body.contains(s) || Ve !== m || c[m] !== C || (x.width = N.naturalWidth || 1, x.height = N.naturalHeight || 1, R.redraw());
    }, N.src = C, R.redraw();
    {
      k.innerHTML = Cf(((($ = gt[m]) == null ? void 0 : $.length) ?? 0) > 0);
      const j = k.querySelector("#kl-hero-logo");
      j && (j.href = db(n.projectId));
      let Y = "select", J = "#ef4444", de = 26, Ee = "black", De = null;
      const ht = k.querySelector("#kl-hero-textopts");
      x._klvAnnotator = R;
      const Ot = k.querySelector("#kl-hero-undo"), nr = k.querySelector("#kl-hero-redo"), sn = () => {
        Ot && (Ot.disabled = !Ll(m)), nr && (nr.disabled = !_l(m));
      }, yt = () => {
        R.shapes.length ? le[m] = { w: x.width, h: x.height, shapes: R.shapes.map((I) => Pa(I)) } : delete le[m], Gr(m), sn();
      }, Wt = (I) => {
        R.selected = I, ht && (ht.hidden = !(Y === "text" || I && I.type === "text")), R.redraw();
      }, K = (I) => {
        const q = R.selected;
        return !q || !R.shapes.includes(q) ? !1 : (Lr(m), I(q), R.redraw(), yt(), !0);
      }, se = { after: null }, pe = (I) => {
        var q;
        Y = I, k.querySelectorAll("[data-tool]").forEach((X) => X.classList.toggle("kl-on", X.dataset.tool === I)), I !== "select" && R.selected && Wt(null), ht && (ht.hidden = !(I === "text" || R.selected && R.selected.type === "text")), x.style.cursor = I === "select" ? "default" : "crosshair", (q = se.after) == null || q.call(se);
      }, Oe = k.querySelector(".kl-hcolor-custom"), Ht = k.querySelector(".kl-hcolor-input"), vc = (I) => {
        k.querySelectorAll("[data-color]").forEach((q) => q.classList.toggle("kl-on", q === I)), Oe && Oe.classList.toggle("kl-on", Oe === I);
      }, oo = (I, q) => {
        J = I, vc(q);
        const X = R.selected;
        X && X.type !== "pixelate" && X.color !== I && K((H) => {
          H.color = I;
        });
      };
      if (k.querySelectorAll("[data-tool]").forEach((I) => I.addEventListener("click", () => pe(I.dataset.tool))), k.querySelectorAll("[data-color]").forEach((I) => I.addEventListener("click", () => oo(I.dataset.color, I))), Oe && Ht) {
        Oe.addEventListener("click", () => Ht.click());
        const I = () => {
          Oe.style.background = Ht.value, oo(Ht.value, Oe);
        };
        Ht.addEventListener("input", I), Ht.addEventListener("change", I);
      }
      const ao = k.querySelector(".kl-hmask-cb");
      ao && ao.addEventListener("change", () => {
        var I;
        i = ao.checked, zl(Ul());
        try {
          (I = t.onMaskNumbersChange) == null || I.call(t, i);
        } catch {
        }
      }), k.querySelectorAll("[data-outline]").forEach((I) => I.addEventListener("click", () => {
        var q;
        Ee = I.dataset.outline, k.querySelectorAll("[data-outline]").forEach((X) => X.classList.toggle("kl-on", X === I)), ((q = R.selected) == null ? void 0 : q.type) === "text" && K((X) => {
          X.outline = Ee;
        });
      })), k.querySelectorAll("[data-size]").forEach((I) => I.addEventListener("click", () => {
        var q;
        de = Number(I.dataset.size), k.querySelectorAll("[data-size]").forEach((X) => X.classList.toggle("kl-on", X === I)), ((q = R.selected) == null ? void 0 : q.type) === "text" && K((X) => {
          X.size = de;
        });
      })), k.querySelectorAll("[data-stroke]").forEach((I) => I.addEventListener("click", () => {
        R.strokeScale = Number(I.dataset.stroke) || 1, k.querySelectorAll("[data-stroke]").forEach((X) => X.classList.toggle("kl-on", X === I));
        const q = R.selected;
        q && ["pen", "line", "rect", "circle", "arrow"].includes(q.type) ? K((X) => {
          X.sw = R.strokeScale;
        }) : R.redraw();
      })), Ot == null || Ot.addEventListener("click", () => {
        Tl(m);
      }), nr == null || nr.addEventListener("click", () => {
        Al(m);
      }), (F = k.querySelector("#kl-hero-revert")) == null || F.addEventListener("click", () => {
        Kh(m);
      }), (B = k.querySelector("#kl-hero-clear")) == null || B.addEventListener("click", () => {
        Lr(m), R.clearAll(), yt();
      }), pe(Y), oo(J, k.querySelector("[data-color]"));
      const hr = (I) => {
        const q = x.getBoundingClientRect(), X = Math.min(q.width / x.width, q.height / x.height) || 1, H = x.width * X, ne = x.height * X, He = (q.width - H) / 2, Fe = (q.height - ne) / 2;
        return { x: (I.clientX - q.left - He) / X, y: (I.clientY - q.top - Fe) / X };
      }, _i = () => {
        const I = x.getBoundingClientRect();
        return Math.min(I.width / x.width, I.height / x.height) || 1;
      }, Of = (I, q, X, H, ne, He) => {
        const Fe = R.strokeScale;
        return I === "line" ? { type: "line", color: He, x1: q, y1: X, x2: H, y2: ne, sw: Fe } : I === "arrow" ? { type: "arrow", color: He, x1: q, y1: X, x2: H, y2: ne, sw: Fe } : I === "rect" ? { type: "rect", color: He, x: Math.min(q, H), y: Math.min(X, ne), w: Math.abs(H - q), h: Math.abs(ne - X), sw: Fe } : I === "circle" ? { type: "circle", color: He, x: (q + H) / 2, y: (X + ne) / 2, rx: Math.abs(H - q) / 2, ry: Math.abs(ne - X) / 2, sw: Fe } : I === "pixelate" ? { type: "pixelate", x: Math.min(q, H), y: Math.min(X, ne), w: Math.abs(H - q), h: Math.abs(ne - X) } : null;
      };
      let bt = 1, Pr = 0, zr = 0, Ii = null;
      const Nf = (() => {
        try {
          return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        } catch {
          return !1;
        }
      })(), Oi = ob(Nf), lo = () => {
        if (Ii) return Ii;
        const I = x.style.transform;
        return x.style.transform = "", Ii = x.getBoundingClientRect(), x.style.transform = I, Ii;
      }, ft = document.createElement("div");
      ft.className = "kl-minimap", ft.hidden = !0, ft.setAttribute("role", "navigation"), ft.setAttribute("aria-label", "Zoom navigator — click or drag to pan the image");
      const si = document.createElement("img");
      si.className = "kl-minimap-img", si.alt = "", si.draggable = !1, si.src = C;
      const Rn = document.createElement("div");
      Rn.className = "kl-minimap-vp", ft.append(si, Rn), b.appendChild(ft);
      const wc = () => {
        const I = x.width, q = x.height;
        if (bt <= 1 || I < 2 || q < 2) {
          ft.hidden = !0;
          return;
        }
        const X = lo();
        if (!X) {
          ft.hidden = !0;
          return;
        }
        const H = 148, ne = Math.min(H / I, H / q), He = Math.max(1, Math.round(I * ne)), Fe = Math.max(1, Math.round(q * ne));
        ft.style.width = He + "px", ft.style.height = Fe + "px";
        const Pt = b.getBoundingClientRect(), Dr = lb(
          { left: Pt.left, top: Pt.top, right: Pt.right, bottom: Pt.bottom },
          { left: X.left, top: X.top, width: X.width, height: X.height },
          { panX: Pr, panY: zr },
          bt,
          I,
          q
        );
        Rn.style.left = Dr.x * ne + "px", Rn.style.top = Dr.y * ne + "px", Rn.style.width = Math.max(3, Dr.w * ne) + "px", Rn.style.height = Math.max(3, Dr.h * ne) + "px", ft.hidden = !1;
      }, Ni = () => Y === "select" ? bt > 1 ? "grab" : "default" : "crosshair", Tn = () => {
        if (bt === 1) {
          Pr = 0, zr = 0, x.style.transform = "", x.style.willChange = "", x.style.cursor = Ni(), wc();
          return;
        }
        x.style.transformOrigin = "0 0", x.style.willChange = "transform", x.style.transform = `translate(${Pr}px,${zr}px) scale(${bt})`, x.style.cursor = Ni(), wc();
      };
      se.after = () => {
        x.style.cursor = Ni();
      };
      const Pi = (I, q, X) => {
        const H = lo();
        if (!H) return;
        const ne = bt;
        if (bt = ib(bt * X), bt === ne) return;
        const He = ab(I, q, { left: H.left, top: H.top, width: H.width, height: H.height }, ne, bt, { panX: Pr, panY: zr });
        Pr = He.panX, zr = He.panY, x.style.transition = Oi, Tn();
      }, co = () => {
        const I = b.getBoundingClientRect();
        return { cx: I.left + I.width / 2, cy: I.top + I.height / 2 };
      }, Pf = () => {
        bt = 1, x.style.transition = Oi, Tn();
      };
      (V = k.querySelector("#kl-hero-zoomin")) == null || V.addEventListener("click", () => {
        const { cx: I, cy: q } = co();
        Pi(I, q, 1.25);
      }), (W = k.querySelector("#kl-hero-zoomout")) == null || W.addEventListener("click", () => {
        const { cx: I, cy: q } = co();
        Pi(I, q, 0.8);
      });
      const zf = (I, q) => {
        const X = lo();
        if (!X) return;
        const H = b.getBoundingClientRect(), ne = ub(I, q, { left: H.left, top: H.top, right: H.right, bottom: H.bottom }, { left: X.left, top: X.top, width: X.width, height: X.height }, bt, x.width);
        Pr = ne.panX, zr = ne.panY, x.style.transition = Oi, Tn();
      };
      let zi = !1;
      const xc = (I, q) => {
        const X = ft.getBoundingClientRect(), { ix: H, iy: ne } = cb(I - X.left, q - X.top, X.width, X.height, x.width, x.height);
        zf(H, ne);
      };
      ft.addEventListener("pointerdown", (I) => {
        zi = !0;
        try {
          ft.setPointerCapture(I.pointerId);
        } catch {
        }
        xc(I.clientX, I.clientY), I.preventDefault(), I.stopPropagation();
      }), ft.addEventListener("pointermove", (I) => {
        zi && (xc(I.clientX, I.clientY), I.preventDefault());
      });
      const Sc = (I) => {
        if (zi) {
          zi = !1;
          try {
            ft.releasePointerCapture(I.pointerId);
          } catch {
          }
        }
      };
      ft.addEventListener("pointerup", Sc), ft.addEventListener("pointercancel", Sc), b.addEventListener("wheel", (I) => {
        Y !== "crop" && (I.preventDefault(), Pi(I.clientX, I.clientY, sb(I.deltaY)));
      }, { passive: !1 }), b.addEventListener("dblclick", () => {
        bt = 1, x.style.transition = Oi, Tn();
      });
      let $f = R.shapes.reduce((I, q) => q.type === "count" ? Math.max(I, q.n) : I, 0), $r = !1, Et = 0, Ct = 0, on = [], An = !1, Ec = 0, Cc = 0, Mc = 0, Rc = 0, Ln = 0;
      const Tc = () => {
        An = !1, Ln && (cancelAnimationFrame(Ln), Ln = 0), Tn(), x.style.cursor = Ni();
      };
      let Nt = null, oi = { x: 0, y: 0 }, kt = null;
      const Df = () => Math.max(14, R.computeFontSize() * 0.6), Ac = (I, q) => {
        for (let X = R.shapes.length - 1; X >= 0; X--) {
          const H = R.shapes[X];
          if (H.type !== "text") continue;
          const ne = R.textBounds(H);
          if (!ne) continue;
          const He = Df();
          if (I >= ne.x + ne.w - He && I <= ne.x + ne.w + He && q >= ne.y + ne.h - He && q <= ne.y + ne.h + He)
            return { shape: H, mode: "resize" };
          const Fe = 6;
          if (I >= ne.x - Fe && I <= ne.x + ne.w + Fe && q >= ne.y - Fe && q <= ne.y + ne.h + Fe)
            return { shape: H, mode: "move" };
        }
        return null;
      };
      let et = null;
      const Lc = (I) => I === "nw" || I === "se" ? "nwse-resize" : I === "ne" || I === "sw" ? "nesw-resize" : "move", Ff = (I, q, X) => {
        const H = document.createElement("input"), ne = _i(), He = I.size ?? R.computeFontSize();
        H.value = I.text, H.style.cssText = `position:fixed;left:${q}px;top:${X}px;padding:0;margin:0;line-height:1;box-sizing:content-box;background:rgba(255,255,255,.92);border:0;color:${I.color};font-size:${Math.max(6, He * ne)}px;font-family:sans-serif;font-weight:700;outline:1px dashed ${I.color};z-index:2147483647;min-width:120px;`, document.body.appendChild(H), De = H, requestAnimationFrame(() => {
          document.body.contains(H) && (H.focus(), H.select());
        }), H.addEventListener("blur", () => {
          De = null;
          const Fe = H.value.trim();
          Fe && Fe !== I.text && (Wt(I), K((Pt) => {
            Pt.text = Fe;
          })), Je(H);
        }, { once: !0 }), H.addEventListener("keydown", (Fe) => {
          Fe.key === "Enter" && H.blur(), Fe.key === "Escape" && (H.value = I.text, H.blur()), Fe.stopPropagation();
        });
      };
      x.addEventListener("dblclick", (I) => {
        if (Y !== "select") return;
        const q = R.hitShape(hr(I).x, hr(I).y);
        q && q.type === "text" && (I.stopPropagation(), Ff(q, I.clientX, I.clientY));
      });
      const _c = (I) => {
        An = !0, Ec = I.clientX, Cc = I.clientY, Mc = Pr, Rc = zr, x.style.transition = "none", x.style.cursor = "grabbing";
        try {
          x.setPointerCapture(I.pointerId);
        } catch {
        }
        I.preventDefault();
      };
      x.addEventListener("pointerdown", (I) => {
        if (bt > 1 && (I.shiftKey || I.button === 1)) {
          _c(I);
          return;
        }
        const q = hr(I);
        if (Et = q.x, Ct = q.y, Y === "select") {
          R.uiScale = 1 / _i();
          const X = R.hitHandle(q.x, q.y), H = X ? R.selected : R.hitShape(q.x, q.y);
          if (!H) {
            Wt(null), bt > 1 && _c(I);
            return;
          }
          H !== R.selected && Wt(H);
          const ne = R.shapeBounds(H) || { x: q.x, y: q.y, w: 0, h: 0 };
          et = { shape: H, orig: Pa(H), bounds: ne, mode: X ? "resize" : "move", handle: X, grabX: q.x, grabY: q.y, snap: Jn(m), moved: !1 };
          const He = H.color;
          He && (J = He, vc(k.querySelector(`[data-color="${He}"]`)));
          try {
            x.setPointerCapture(I.pointerId);
          } catch {
          }
          x.style.cursor = X ? Lc(X) : "move", I.preventDefault();
          return;
        }
        if (Y === "crop") {
          $r = !0;
          try {
            x.setPointerCapture(I.pointerId);
          } catch {
          }
          oi = { x: I.clientX, y: I.clientY }, Nt = document.createElement("div"), Nt.style.cssText = "position:absolute;border:2px dashed #6366f1;background:rgba(99,102,241,.14);pointer-events:none;z-index:6;left:0;top:0;width:0;height:0;", b.appendChild(Nt);
          return;
        }
        if (Y === "text") {
          const X = Ac(q.x, q.y);
          if (X) {
            Lr(m), kt = { shape: X.shape, mode: X.mode, grabX: q.x, grabY: q.y, origX: X.shape.x, origY: X.shape.y, origSize: X.shape.size ?? R.computeFontSize() };
            try {
              x.setPointerCapture(I.pointerId);
            } catch {
            }
            x.style.cursor = X.mode === "resize" ? "nwse-resize" : "move", I.preventDefault();
            return;
          }
          const H = document.createElement("input"), ne = Ee === "none" ? "none" : `0 0 2px ${Ee}, 0 0 2px ${Ee}`, He = _i(), Fe = Math.max(6, de * He), Pt = de, Dr = Ee;
          H.style.cssText = `position:fixed;left:${I.clientX}px;top:${I.clientY}px;padding:0;margin:0;line-height:1;box-sizing:content-box;background:transparent;border:0;color:${J};font-size:${Fe}px;font-family:sans-serif;font-weight:700;text-shadow:${ne};outline:1px dashed ${J};z-index:2147483647;min-width:80px;`, document.body.appendChild(H), De = H, requestAnimationFrame(() => {
            document.body.contains(H) && H.focus();
          }), H.addEventListener("blur", () => {
            De = null, H.value.trim() && (Lr(m), R.addShape({ type: "text", color: J, x: Et, y: Ct, text: H.value.trim(), size: Pt, outline: Dr }), yt()), Je(H);
          }, { once: !0 }), H.addEventListener("keydown", (_n) => {
            _n.key === "Enter" && H.blur(), _n.key === "Escape" && (H.value = "", H.blur()), _n.stopPropagation();
          });
          return;
        }
        if (Y === "count") {
          Lr(m), R.addShape({ type: "count", color: J, x: q.x, y: q.y, n: ++$f }), yt();
          return;
        }
        $r = !0;
        try {
          x.setPointerCapture(I.pointerId);
        } catch {
        }
        Y === "pen" && (on = [q]);
      }), x.addEventListener("pointermove", (I) => {
        if (An) {
          Pr = Mc + (I.clientX - Ec), zr = Rc + (I.clientY - Cc), Ln || (Ln = requestAnimationFrame(() => {
            Ln = 0, An && (Tn(), x.style.cursor = "grabbing");
          }));
          return;
        }
        if (et) {
          const H = hr(I);
          if (!et.moved) {
            if (Math.hypot(H.x - et.grabX, H.y - et.grabY) < 2) return;
            et.moved = !0, zs(m, et.snap);
          }
          et.mode === "move" ? ey(et.shape, et.orig, H.x - et.grabX, H.y - et.grabY) : et.handle && ty(et.shape, et.orig, et.bounds, et.handle, H.x, H.y), R.redraw();
          return;
        }
        if (Y === "select") {
          const H = hr(I);
          R.uiScale = 1 / _i();
          const ne = R.hitHandle(H.x, H.y);
          x.style.cursor = ne ? Lc(ne) : R.hitShape(H.x, H.y) ? "move" : "default";
          return;
        }
        if (kt) {
          const H = hr(I);
          kt.mode === "move" ? (kt.shape.x = kt.origX + (H.x - kt.grabX), kt.shape.y = kt.origY + (H.y - kt.grabY)) : kt.shape.size = Math.max(10, Math.min(240, kt.origSize + (H.y - kt.grabY))), R.redraw();
          return;
        }
        if (Y === "text" && !$r) {
          const H = hr(I), ne = Ac(H.x, H.y);
          x.style.cursor = ne ? ne.mode === "resize" ? "nwse-resize" : "move" : "crosshair";
        }
        if (!$r) return;
        if (Y === "pen") {
          on.push(hr(I)), on.length > 1 && R.drawPreview({ type: "pen", color: J, points: on, sw: R.strokeScale });
          return;
        }
        if (Y === "crop" && Nt) {
          const H = b.getBoundingClientRect(), ne = Math.min(oi.x, I.clientX), He = Math.min(oi.y, I.clientY), Fe = Math.max(oi.x, I.clientX), Pt = Math.max(oi.y, I.clientY);
          Nt.style.left = ne - H.left + "px", Nt.style.top = He - H.top + "px", Nt.style.width = Fe - ne + "px", Nt.style.height = Pt - He + "px";
          return;
        }
        const q = hr(I), X = Of(Y, Et, Ct, q.x, q.y, J);
        X && R.drawPreview(X);
      }), x.addEventListener("pointerup", (I) => {
        if (An) {
          Tc();
          try {
            x.releasePointerCapture(I.pointerId);
          } catch {
          }
          return;
        }
        if (et) {
          const Pt = et.moved;
          et = null;
          try {
            x.releasePointerCapture(I.pointerId);
          } catch {
          }
          x.style.cursor = "default", R.redraw(), Pt && yt();
          return;
        }
        if (kt) {
          kt = null;
          try {
            x.releasePointerCapture(I.pointerId);
          } catch {
          }
          x.style.cursor = "crosshair", R.redraw(), yt();
          return;
        }
        if (!$r) return;
        $r = !1;
        try {
          x.releasePointerCapture(I.pointerId);
        } catch {
        }
        const q = hr(I);
        if (Y === "crop") {
          Nt && (Je(Nt), Nt = null);
          const Pt = Math.max(0, Math.min(Et, q.x)), Dr = Math.max(0, Math.min(Ct, q.y)), _n = Math.abs(q.x - Et), Oc = Math.abs(q.y - Ct);
          _n > 4 && Oc > 4 && Rf(m, Pt, Dr, _n, Oc);
          return;
        }
        const X = Y === "pixelate" && Math.abs(q.x - Et) > 4 && Math.abs(q.y - Ct) > 4, H = Math.abs(q.x - Et) > 3 || Math.abs(q.y - Ct) > 3, ne = (Y === "line" || Y === "rect" || Y === "circle" || Y === "arrow") && H;
        (Y === "pen" && on.length > 1 || ne || X) && Lr(m);
        const Fe = R.strokeScale;
        Y === "pen" && on.length > 1 ? R.addShape({ type: "pen", color: J, points: on, sw: Fe }) : ne && Y === "line" ? R.addShape({ type: "line", color: J, x1: Et, y1: Ct, x2: q.x, y2: q.y, sw: Fe }) : ne && Y === "rect" ? R.addShape({ type: "rect", color: J, x: Math.min(Et, q.x), y: Math.min(Ct, q.y), w: Math.abs(q.x - Et), h: Math.abs(q.y - Ct), sw: Fe }) : ne && Y === "circle" ? R.addShape({ type: "circle", color: J, x: (Et + q.x) / 2, y: (Ct + q.y) / 2, rx: Math.abs(q.x - Et) / 2, ry: Math.abs(q.y - Ct) / 2, sw: Fe }) : ne && Y === "arrow" ? R.addShape({ type: "arrow", color: J, x1: Et, y1: Ct, x2: q.x, y2: q.y, sw: Fe }) : X && R.addShape({ type: "pixelate", x: Math.min(Et, q.x), y: Math.min(Ct, q.y), w: Math.abs(q.x - Et), h: Math.abs(q.y - Ct) }), yt();
      }), x.addEventListener("pointercancel", (I) => {
        try {
          x.releasePointerCapture(I.pointerId);
        } catch {
        }
        if (Nt && (Je(Nt), Nt = null), An && Tc(), kt && (kt = null, x.style.cursor = "crosshair", R.redraw(), yt()), et) {
          const q = et.moved;
          et = null, R.redraw(), q && yt();
        }
        $r && ($r = !1, R.redraw());
      });
      const Ic = { v: "select", p: "pen", l: "line", r: "rect", o: "circle", a: "arrow", t: "text", c: "count", b: "pixelate", k: "crop" };
      Tr = (I) => {
        if (!document.body.contains(s)) {
          ii();
          return;
        }
        if (De && document.body.contains(De)) return;
        const q = typeof I.composedPath == "function" && I.composedPath()[0] || I.target;
        if (q && (q.tagName === "INPUT" || q.tagName === "TEXTAREA" || q.tagName === "SELECT" || q.isContentEditable)) return;
        if ((I.metaKey || I.ctrlKey) && (I.shiftKey && I.key.toLowerCase() === "z" || !I.shiftKey && I.key.toLowerCase() === "y")) {
          I.preventDefault(), Al(m);
          return;
        }
        if ((I.metaKey || I.ctrlKey) && I.key.toLowerCase() === "z") {
          I.preventDefault(), Tl(m);
          return;
        }
        if (I.metaKey || I.ctrlKey || I.altKey) return;
        if (R.selected && (I.key === "Delete" || I.key === "Backspace")) {
          I.preventDefault();
          const H = R.selected, ne = R.shapes.indexOf(H);
          ne >= 0 && (Lr(m), R.shapes.splice(ne, 1), Wt(null), yt());
          return;
        }
        if (R.selected && I.key === "Escape") {
          I.preventDefault(), Wt(null);
          return;
        }
        const X = I.key.toLowerCase();
        if (X === "z") {
          if (I.preventDefault(), bt > 1) Pf();
          else {
            const { cx: H, cy: ne } = co();
            Pi(H, ne, 2);
          }
          return;
        }
        Ic[X] && (I.preventDefault(), pe(Ic[X]));
      }, document.addEventListener("keydown", Tr, { capture: !0 });
    }
  }
  function Lf(m) {
    const b = c[m], k = new Image();
    k.onload = () => {
      const C = document.createElement("canvas");
      C.width = k.naturalWidth, C.height = k.naturalHeight;
      const x = new za(C, b);
      x.redraw();
      const R = document.createElement("div");
      R.style.cssText = "position:fixed;inset:0;background:#000;z-index:2147483647;display:flex;flex-direction:column;pointer-events:all;";
      const A = document.createElement("div");
      A.className = "kl-edtb", A.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px;background:#1e1e2e;flex-wrap:wrap;", A.innerHTML = `
        <button data-tool="rect" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">${ee("square", { size: 14 })} Rect</button>
        <button data-tool="arrow" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">↗ Arrow</button>
        <button data-tool="text" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">T Text</button>
        <button data-tool="pen" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">${ee("pencil", { size: 14 })} Pen</button>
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
        <button id="klavity-clear-ann" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">${ee("trash-2", { size: 14 })} Clear</button>
        <button id="klavity-save-ann" style="padding:6px 10px;background:#89b4fa;color:#1e1e2e;border:none;border-radius:4px;cursor:pointer;font-weight:700;">${ee("check", { label: "Save", size: 14 })} Save</button>
        <button id="klavity-cancel-ann" style="padding:6px 10px;background:#313244;color:#cdd6f4;border:none;border-radius:4px;cursor:pointer;">${ee("x", { size: 14 })}</button>
      `, C.style.cssText = "cursor:crosshair;display:block;margin:12px auto;touch-action:none;background:#fff;border-radius:4px;outline:1px solid rgba(255,255,255,.12);outline-offset:-1px;box-shadow:0 12px 44px rgba(0,0,0,.55);";
      const N = document.createElement("div");
      N.style.cssText = "flex:1;min-height:0;overflow:auto;display:block;box-shadow:inset 0 1px 0 rgba(255,255,255,.04);", N.appendChild(C);
      const O = document.createElement("style");
      O.textContent = ".kl-edtb button{transition:transform .15s cubic-bezier(.34,1.56,.64,1),background .15s ease;will-change:transform;}.kl-edtb button:hover{transform:translateY(-1px) scale(1.02);background:#45475a;}.kl-edtb button[data-color]:hover{transform:scale(1.14);background:initial;}.kl-edtb button:active{transform:scale(.96);}.kl-edtb button:focus-visible{outline:2px solid #89b4fa;outline-offset:2px;}.kl-edtb .kl-zb{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 9px;background:#313244;color:#cdd6f4;border:none;border-radius:8px;cursor:pointer;font-size:15px;font-weight:600;line-height:1;}.kl-edtb .kl-zb:hover{background:#45475a;}@media (prefers-reduced-motion:reduce){.kl-edtb button{transition:none;}.kl-edtb button:hover,.kl-edtb button:active,.kl-edtb button[data-color]:hover{transform:none;}}", R.append(O, A, N), o.appendChild(R), ii();
      let $ = 1;
      const F = (K) => Math.max(0.05, Math.min(5, K || 1));
      function B(K) {
        $ = F(K), C.style.width = Math.round(C.width * $) + "px", C.style.height = Math.round(C.height * $) + "px";
        const se = A.querySelector("#klavity-zoom-pct");
        se && (se.textContent = Math.round($ * 100) + "%");
      }
      const V = () => Math.max(1, N.clientWidth - 24) / C.width, W = () => Math.min(Math.max(1, N.clientWidth - 24) / C.width, Math.max(1, N.clientHeight - 24) / C.height), j = C.height / C.width > Math.max(1, N.clientHeight) / Math.max(1, N.clientWidth);
      B(j ? V() : W()), A.querySelector("#klavity-zoom-in").addEventListener("click", () => B($ * 1.25)), A.querySelector("#klavity-zoom-out").addEventListener("click", () => B($ / 1.25)), A.querySelector("#klavity-fit-width").addEventListener("click", () => B(V())), A.querySelector("#klavity-fit-page").addEventListener("click", () => B(W()));
      let Y = "arrow", J = "#ef4444", de = !1, Ee = [], De = 0, ht = 0;
      function Ot(K) {
        Y = K, A.querySelectorAll("[data-tool]").forEach((se) => {
          const pe = se.dataset.tool === K;
          se.style.background = pe ? "#585b70" : "#313244", se.style.outline = pe ? "2px solid #89b4fa" : "none";
        });
      }
      A.querySelectorAll("[data-tool]").forEach((K) => K.addEventListener("click", () => Ot(K.dataset.tool))), A.querySelectorAll("[data-color]").forEach((K) => K.addEventListener("click", () => {
        J = K.dataset.color;
      }));
      {
        const K = A.querySelector("#klavity-color-custom"), se = A.querySelector("#klavity-color-input");
        if (K && se) {
          K.addEventListener("click", () => se.click());
          const pe = () => {
            K.style.background = se.value, J = se.value;
          };
          se.addEventListener("input", pe), se.addEventListener("change", pe);
        }
      }
      A.querySelector("#klavity-undo").addEventListener("click", () => x.undo()), A.querySelector("#klavity-clear-ann").addEventListener("click", () => x.clearAll());
      const nr = { p: "pen", r: "rect", c: "circle", a: "arrow", t: "text" };
      function sn(K) {
        const se = K.target;
        if (se && (se.tagName === "INPUT" || se.tagName === "TEXTAREA" || se.isContentEditable)) return;
        if (K.key === "Escape") {
          K.stopPropagation(), yt();
          return;
        }
        if ((K.metaKey || K.ctrlKey) && K.key.toLowerCase() === "z") {
          K.preventDefault(), x.undo();
          return;
        }
        if (K.metaKey || K.ctrlKey || K.altKey) return;
        const pe = K.key.toLowerCase();
        nr[pe] ? (K.preventDefault(), Ot(nr[pe])) : pe === "u" && (K.preventDefault(), x.undo());
      }
      function yt() {
        document.removeEventListener("keydown", sn, { capture: !0 }), Je(R), dc();
      }
      document.addEventListener("keydown", sn, { capture: !0 }), Ot(Y), A.querySelector("#klavity-save-ann").addEventListener("click", async () => {
        Lr(m), x.shapes.length ? le[m] = { w: C.width, h: C.height, shapes: x.shapes.map((K) => ({ ...K })) } : delete le[m], Gr(m), yt(), Me();
      }), A.querySelector("#klavity-cancel-ann").addEventListener("click", () => yt());
      function Wt(K) {
        const se = C.getBoundingClientRect();
        return { x: (K.clientX - se.left) / se.width * C.width, y: (K.clientY - se.top) / se.height * C.height };
      }
      C.addEventListener("pointerdown", (K) => {
        de = !0;
        const se = Wt(K);
        if ({ x: De, y: ht } = se, Y === "pen" && (Ee = [se]), Y === "text") {
          de = !1;
          const pe = document.createElement("input");
          pe.style.cssText = `position:fixed;left:${K.clientX}px;top:${K.clientY}px;background:transparent;border:1px dashed ${J};color:${J};font-size:16px;outline:none;z-index:9999999;min-width:80px;`, document.body.appendChild(pe), requestAnimationFrame(() => {
            document.body.contains(pe) && pe.focus();
          }), pe.addEventListener("blur", () => {
            pe.value.trim() && x.addShape({ type: "text", color: J, x: De, y: ht, text: pe.value.trim() }), Je(pe);
          }, { once: !0 }), pe.addEventListener("keydown", (Oe) => {
            Oe.key === "Enter" && pe.blur(), Oe.stopPropagation();
          });
        }
      }), C.addEventListener("pointermove", (K) => {
        de && Y === "pen" && Ee.push(Wt(K));
      }), C.addEventListener("pointerup", (K) => {
        if (!de) return;
        de = !1;
        const se = Wt(K);
        Y === "pen" && Ee.length > 1 ? x.addShape({ type: "pen", color: J, points: Ee }) : Y === "rect" ? x.addShape({ type: "rect", color: J, x: Math.min(De, se.x), y: Math.min(ht, se.y), w: Math.abs(se.x - De), h: Math.abs(se.y - ht) }) : Y === "circle" ? x.addShape({ type: "circle", color: J, x: (De + se.x) / 2, y: (ht + se.y) / 2, rx: Math.abs(se.x - De) / 2, ry: Math.abs(se.y - ht) / 2 }) : Y === "arrow" && x.addShape({ type: "arrow", color: J, x1: De, y1: ht, x2: se.x, y2: se.y });
      });
    }, k.src = b;
  }
  function _f(m, b) {
    const k = document.createElement("div");
    k.style.cssText = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:all;";
    const C = document.createElement("div");
    C.className = "klavity-sent";
    const x = document.createElement("div");
    x.className = "kl-sent-check", x.innerHTML = ee("check", { label: "Sent", size: 22 }), C.appendChild(x);
    const R = document.createElement("h2");
    R.textContent = "Report sent", C.appendChild(R);
    const A = document.createElement("p");
    if (A.textContent = n.thankYou || "We filed it and emailed you a copy.", C.appendChild(A), m) {
      const N = document.createElement("div");
      N.className = "klavity-ref";
      const O = document.createElement("span");
      O.textContent = "Filed as";
      const $ = document.createElement("code");
      $.textContent = xo(m, b), N.append(O, $);
      const F = So(b);
      if (F) {
        const B = document.createElement("a");
        B.href = F, B.target = "_blank", B.rel = "noopener", B.textContent = "Open in Klavity", N.appendChild(B);
      }
      C.appendChild(N);
    }
    k.appendChild(C), Je(Jr), o.appendChild(k), Gl(C, jh);
  }
  function If(m, b, k) {
    const { copy: C, onLead: x } = k;
    ue.innerHTML = "";
    const R = document.createElement("div");
    R.className = "klavity-success";
    const A = document.createElement("h2");
    if (A.innerHTML = C.headline, R.appendChild(A), C.body) {
      const O = document.createElement("p");
      O.textContent = C.body, R.appendChild(O);
    }
    if (m) {
      const O = document.createElement("div");
      O.className = "klavity-ref";
      const $ = document.createElement("span");
      $.textContent = "Filed as";
      const F = document.createElement("code");
      F.textContent = xo(m, b), O.append($, F);
      const B = So(b);
      if (B) {
        const V = document.createElement("a");
        V.href = B, V.target = "_blank", V.rel = "noopener", V.textContent = "Open in Klavity", O.appendChild(V);
      }
      R.appendChild(O);
    }
    const N = () => Gl(ue, Yh);
    if (C.showEmail) {
      const O = document.createElement("div");
      O.className = "klavity-lead";
      const $ = document.createElement("input");
      $.type = "email", $.placeholder = "you@company.com";
      const F = document.createElement("button"), B = C.emailLabel;
      F.textContent = B;
      const V = document.createElement("div");
      V.className = "klavity-lead-err", V.setAttribute("role", "alert"), V.style.display = "none";
      const W = async () => {
        const j = $.value.trim();
        if (!j || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(j)) {
          V.textContent = "Please enter a valid email so we can reach you.", V.style.display = "block", $.focus();
          return;
        }
        F.disabled = !0, F.textContent = "Saving…", V.style.display = "none";
        try {
          x && await x(m, j);
        } catch (J) {
          try {
            console.warn("[Klavity] lead capture failed:", (J == null ? void 0 : J.message) || J);
          } catch {
          }
          V.textContent = "Couldn't save your email — please try again.", V.style.display = "block", F.disabled = !1, F.textContent = "Retry", $.focus();
          return;
        }
        const Y = document.createElement("div");
        Y.className = "klavity-thanks", Y.textContent = "Thanks — we'll be in touch.", Je(V), O.replaceWith(Y), C.showCta || N();
      };
      F.addEventListener("click", W), $.addEventListener("keydown", (j) => {
        j.key === "Enter" && W();
      }), O.append($, F), R.appendChild(O), R.appendChild(V);
    }
    if (C.showCta && C.ctaUrl) {
      const O = document.createElement("a");
      O.className = "klavity-cta", O.href = C.ctaUrl, O.target = "_blank", O.rel = "noopener", O.textContent = C.ctaText, R.appendChild(O);
    }
    if (ue.appendChild(R), !n.whiteLabel) {
      const O = document.createElement("div");
      O.className = "klavity-pb";
      const $ = document.createElement("a");
      $.href = Ep("https://klavity.in", {
        campaign: "powered_by",
        medium: n.attributionMedium,
        ref: n.projectId
      }), $.target = "_blank", $.rel = "noopener", $.textContent = "Klavity", O.append("Powered by ", $), ue.appendChild(O);
    }
    !C.showEmail && !C.showCta && N();
  }
  if (ie.length && (ke = ie.length - 1, Sn()), _.length) {
    if (ke == null) {
      for (let m = _.length - 1; m >= 0; m--)
        if (an(_[m]) === "video") {
          Ge = m;
          break;
        }
    }
    Ci(), Me();
  }
  if (t.autoCaptureOnOpen) {
    let m = 0;
    try {
      m = document.getElementsByTagName("*").length;
    } catch {
      m = 0;
    }
    const b = m <= L;
    if (b || ou(t) === "screen") {
      if (l = !0, Me(), ou(t) === "screen")
        return (async () => {
          const x = await no({ viewport: !0, onOpen: !0 });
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
            ac(null).catch(() => {
              l = !1, Me();
            });
            return;
          }
          t.onCaptureFull().then((R) => {
            const { dataUrl: A, quality: N, suggestSharp: O, blank: $ } = Gt(R);
            if (l = !1, $ && c.length === 0) {
              Fs();
              return;
            }
            Kt(A, N, void 0, !0, !!O), ur(nn);
          }).catch(() => {
            l = !1, Me();
          });
        })(), Pl;
      const k = () => {
        if (t.onCaptureViewport) {
          ac(null).catch(() => {
            l = !1, Me();
          });
          return;
        }
        t.onCaptureFull().then((x) => {
          const { dataUrl: R, quality: A, suggestSharp: N, blank: O } = Gt(x);
          if (l = !1, O && c.length === 0) {
            Fs();
            return;
          }
          Kt(R, A, void 0, !0, !!N), ur(nn);
        }).catch(() => {
          l = !1, Me();
        });
      }, C = window.requestIdleCallback;
      typeof C == "function" ? C(() => k(), { timeout: 1200 }) : requestAnimationFrame(() => setTimeout(k, 0));
    } else
      y = !0, Me();
  }
  return Pl;
}
function Ib(e, t) {
  const r = document.createElement("div");
  r.style.cssText = "position:fixed;inset:0;cursor:crosshair;z-index:2147483646;user-select:none;", r.setAttribute("data-klavity-region-overlay", ""), document.body.appendChild(r);
  const n = document.createElement("div");
  n.textContent = "Drag to select an area · Esc to cancel", n.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);color:#fff;font-family:system-ui;font-size:14px;background:rgba(0,0,0,.7);padding:8px 16px;border-radius:6px;pointer-events:none;z-index:2147483647;", document.body.appendChild(n);
  let i = 0, s = 0, o = !1;
  function c() {
    document.removeEventListener("keydown", l, { capture: !0 }), Je(r), Je(n);
  }
  function l(d) {
    d.key === "Escape" && (d.stopPropagation(), c(), t());
  }
  document.addEventListener("keydown", l, { capture: !0 }), r.addEventListener("pointerdown", (d) => {
    o = !0, i = d.clientX, s = d.clientY, Je(n);
  }), r.addEventListener("pointermove", (d) => {
    if (!o) return;
    const a = Math.min(d.clientX, i), h = Math.min(d.clientY, s), u = Math.abs(d.clientX - i), p = Math.abs(d.clientY - s);
    r.style.background = `
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) 0 0/${a}px 100%,
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) ${a + u}px 0/calc(100% - ${a + u}px) 100%,
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) ${a}px 0/${u}px ${h}px,
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) ${a}px ${h + p}px/${u}px calc(100% - ${h + p}px)
    `, r.style.backgroundRepeat = "no-repeat";
  }), r.addEventListener("pointerup", (d) => {
    if (!o) return;
    o = !1;
    const a = Math.abs(d.clientX - i), h = Math.abs(d.clientY - s);
    if (a < 8 || h < 8) {
      c(), t();
      return;
    }
    const u = { x: Math.min(d.clientX, i), y: Math.min(d.clientY, s), w: a, h };
    c(), e(u);
  });
}
const Ob = 2e4;
async function au(e) {
  if (e.type === "image/heic" || e.type === "image/heif" || e.name.endsWith(".heic") || e.name.endsWith(".heif")) {
    let t;
    try {
      const r = await Promise.race([
        (async () => {
          const n = (await import("./heic2any-D6xzzX7R.js").then((i) => i.h)).default;
          return await n({ blob: e, toType: "image/jpeg", quality: 0.85 });
        })(),
        new Promise((n, i) => {
          t = setTimeout(() => i(new Error("heic-convert-timeout")), Ob);
        })
      ]);
      return lu(r);
    } catch {
    } finally {
      t && clearTimeout(t);
    }
  }
  return lu(e);
}
const Nb = 3e4;
function lu(e) {
  return new Promise((t, r) => {
    const n = new FileReader();
    let i = !1;
    const s = setTimeout(() => {
      if (!i) {
        i = !0;
        try {
          n.abort();
        } catch {
        }
        r(new Error("file read timed out"));
      }
    }, Nb), o = (c) => {
      i || (i = !0, clearTimeout(s), c());
    };
    n.onload = () => o(() => t(n.result)), n.onerror = () => o(() => r(n.error || new Error("file read failed"))), n.onabort = () => o(() => r(n.error || new Error("file read aborted")));
    try {
      n.readAsDataURL(e);
    } catch (c) {
      o(() => r(c instanceof Error ? c : new Error("file read failed")));
    }
  });
}
const Pb = {
  frustrated: { accent: "#e8849a", mark: "vein", label: "Frustrated" },
  confused: { accent: "#e8a24a", mark: "q", label: "Confused" },
  satisfied: { accent: "#7fd1c4", mark: "check", label: "Satisfied" },
  delighted: { accent: "#9fd6a0", mark: "spark", label: "Delighted" },
  neutral: { accent: "#8a8276", mark: "dots", label: "Neutral" },
  inspired: { accent: "#8b8bf5", mark: "bulb", label: "Inspired" },
  alarmed: { accent: "#ef6b6b", mark: "bang", label: "Alarmed" }
};
function zb(e) {
  const t = (e || "").trim().split(/\s+/).filter(Boolean);
  return t.length === 0 ? "?" : t.length === 1 ? t[0].slice(0, 2).toUpperCase() : (t[0][0] + t[t.length - 1][0]).toUpperCase();
}
function $b(e) {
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
const Db = {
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
function Fb(e) {
  const {
    name: t,
    photoUrl: r,
    color: n = "#6f6cf2",
    emotion: i = "none",
    size: s = 58,
    eyes: o = !0,
    legs: c = !0,
    animate: l = !0,
    className: d = ""
  } = e, a = ln(e.initials || zb(t)), h = i !== "none" ? Pb[i] : null, u = h ? `<span class="ksim-mark ${l ? Db[h.mark] : ""}" style="color:${ln(h.accent)}">${$b(h.mark)}</span>` : "", g = r ? `<span class="ksim-head ksim-photo"><img src="${ln(r)}" alt="${ln(t)}" loading="lazy" onerror="this.style.display='none';this.parentNode.classList.add('ksim-fallback')"><span class="ksim-ini">${a}</span></span>` : `<span class="ksim-head ksim-mono"><span class="ksim-ini">${a}</span>${o ? '<span class="ksim-eyes"><i></i><i></i></span>' : ""}</span>`, f = c ? '<span class="ksim-legs"><i></i><i></i></span>' : "", y = ["ksim", l ? "is-animated" : "", d].filter(Boolean).join(" "), M = `--ksim-persona:${ln(n)};--ksim-size:${s}px;` + (h ? `--ksim-accent:${ln(h.accent)};` : "");
  return `<span class="${y}" style="${M}" data-emotion="${i}" title="${ln(t)}">${u}${g}${f}</span>`;
}
function Ub(e) {
  const t = document.createElement("template");
  return t.innerHTML = Fb(e).trim(), t.content.firstElementChild;
}
const Bb = `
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
function qb(e = document) {
  var n;
  const t = e.head ?? e ?? null;
  if (!t || (n = t.querySelector) != null && n.call(t, "style[data-ksim]")) return;
  const r = document.createElement("style");
  r.setAttribute("data-ksim", ""), r.textContent = Bb, t.appendChild(r);
}
function Ua(e, t) {
  const r = e.indexOf(","), n = e.slice(0, r), i = e.slice(r + 1), s = /data:([^;,]+)/.exec(n), o = t || (s ? s[1] : "application/octet-stream");
  if (/;base64/i.test(n)) {
    const c = atob(i), l = new Uint8Array(c.length);
    for (let d = 0; d < c.length; d++) l[d] = c.charCodeAt(d);
    return new Blob([l], { type: o });
  }
  return new Blob([decodeURIComponent(i)], { type: o });
}
function Wb(e) {
  if (!e || typeof e != "object") return !1;
  if (typeof e.selector == "string" && e.selector.trim() !== "") return !0;
  const t = (r) => r && Array.isArray(r.shapes) && r.shapes.length > 0;
  if (t(e)) return !0;
  if (e.byIndex && typeof e.byIndex == "object") {
    for (const r of Object.keys(e.byIndex)) if (t(e.byIndex[r])) return !0;
  }
  return !1;
}
function Hb(e) {
  const t = new FormData();
  if (t.set("type", e.type ?? "bug"), t.set("description", e.description), t.set("page_url", e.pageUrl), e.context && t.set("context", JSON.stringify(e.context)), e.projectId && t.set("project_id", e.projectId), e.replayEvents && e.replayEvents.length && t.set("replay_events", JSON.stringify(e.replayEvents)), e.title && t.set("title", e.title), e.referrer && t.set("referrer", e.referrer), e.reporter && Object.keys(e.reporter).length && t.set("reporter", JSON.stringify(e.reporter)), e.clientInfo && Object.keys(e.clientInfo).length && t.set("client_info", JSON.stringify(e.clientInfo)), e.files)
    for (const r of e.files)
      try {
        t.append("files", r.blob ?? Ua(r.dataUrl, r.type), r.name);
      } catch {
      }
  if (e.fileRefs && e.fileRefs.length && t.set("file_refs", JSON.stringify(e.fileRefs)), e.recordings && e.recordings.length) {
    const r = [];
    for (const n of e.recordings)
      try {
        const i = (n.mime || "").includes("mp4") ? "mp4" : "webm", s = n.mime && /^video\//.test(n.mime) ? n.mime : `video/${i}`;
        t.append("recording", Ua(n.dataUrl, s), `recording-${n.id}.${i}`), r.push({ id: n.id, durationMs: n.durationMs, width: n.width, height: n.height, bytes: n.bytes, mime: n.mime, screenOnly: n.screenOnly });
      } catch {
      }
    r.length && t.set("recording_meta", JSON.stringify(r));
  }
  return Wb(e.annotations) && t.set("annotations_json", JSON.stringify(e.annotations)), t;
}
async function jb(e) {
  try {
    const t = e.get("replay_events");
    if (typeof t != "string" || !t || typeof CompressionStream != "function") return;
    const r = await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
    if (!r.size || r.size >= t.length) return;
    e.delete("replay_events"), e.set("replay_events_gz", new Blob([r], { type: "application/gzip" }), "replay.json.gz");
  } catch {
  }
}
async function Yb(e) {
  const { settings: t, type: r, description: n, context: i, screenshots: s, projectId: o, replayEvents: c } = e, l = t.connectionMode === "klavity" && !!t.klavToken, { inline: d, refs: a } = await eb(e.files, Gy(t.backendUrl, { token: l ? t.klavToken : void 0 }), { projectId: o }), h = [...e.fileRefs || [], ...a], u = Hb({
    type: e.kind ?? r,
    description: n,
    pageUrl: i.pageUrl,
    context: i,
    projectId: o,
    replayEvents: c,
    title: e.title,
    referrer: e.referrer,
    reporter: e.reporter,
    clientInfo: e.clientInfo,
    files: d.length ? d : void 0,
    fileRefs: h,
    recordings: e.recordings,
    annotations: e.annotations
  });
  await jb(u), e.reporterEmail && u.set("reporter_email", e.reporterEmail);
  const p = t.connectionMode === "klavity" && !!t.klavToken;
  if (!p) {
    const { plane: M } = t;
    u.append("plane_token", M.token), u.append("plane_workspace", M.workspace), u.append("plane_project_id", M.projectId), u.append("plane_host", M.host);
  }
  for (let M = 0; M < s.length; M++) {
    const v = await (await fetch(s[M])).blob();
    u.append("screenshots", v, `screenshot-${M}.png`);
  }
  if (e.screenshotThumbs)
    for (const M of e.screenshotThumbs)
      try {
        u.append("screenshot_thumbs", Ua(M), "thumb.jpg");
      } catch {
      }
  const g = p ? { Authorization: `Bearer ${t.klavToken}` } : {}, f = await fetch(`${t.backendUrl}/api/feedback`, { method: "POST", headers: g, body: u });
  if (!f.ok) throw new Error(`Klavity backend error ${f.status}: ${await f.text()}`);
  const y = await f.json();
  return {
    issueKey: y.jira_key ?? y.id,
    issueUrl: y.issue_url ?? t.backendUrl
  };
}
const Vb = (
  // entrance keyframes: spring scale-in from top-left (cursor anchor)
  "@keyframes klm-in{0%{opacity:0;transform:scale(.9) translateY(-6px)}100%{opacity:1;transform:scale(1) translateY(0)}}@keyframes klm-row-in{0%{opacity:0;transform:translateY(8px) scale(.97)}100%{opacity:1;transform:translateY(0) scale(1)}}@keyframes klm-shine{0%{transform:translateX(-130%)}100%{transform:translateX(240%)}}@keyframes klm-spin{to{transform:rotate(360deg)}}.klm-menu{animation:klm-in .34s cubic-bezier(.34,1.56,.64,1) both}.klm-card{position:relative;display:flex;align-items:center;gap:8px;width:100%;border:0;cursor:pointer;text-align:left;padding:8px 10px;border-radius:12px;color:#2a2342;font-family:inherit;background:linear-gradient(180deg,rgba(255,255,255,.72),rgba(252,250,246,.55));box-shadow:0 1px 2px rgba(40,25,70,.06),inset 0 0 0 1px rgba(99,102,241,.08);transition:scale .14s cubic-bezier(.2,0,0,1),box-shadow .2s ease,background .2s ease;animation:klm-row-in .42s cubic-bezier(.16,1,.3,1) both}.klm-card:hover{scale:1.015;box-shadow:0 5px 14px -3px rgba(99,102,241,.3),inset 0 0 0 1px rgba(99,102,241,.16)}.klm-card:active{scale:.96}.klm-card:focus-visible{outline:2px solid #6366f1;outline-offset:2px}.klm-chip{flex:none;width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:#5b51c9;background:rgba(99,102,241,.12);transition:transform .2s cubic-bezier(.34,1.56,.64,1)}.klm-chip svg{width:16px;height:16px;display:block}.klm-card:hover .klm-chip{transform:scale(1.1) rotate(-5deg)}.klm-body{display:flex;flex-direction:column;gap:2px;min-width:0}.klm-t{font-size:13px;font-weight:650;letter-spacing:-.01em;line-height:1.2}.klm-d{font-size:10.5px;line-height:1.35;color:#7c7793;text-wrap:pretty}.klm-go{margin-left:auto;flex:none;color:#b6afce;display:inline-flex;transition:transform .2s cubic-bezier(.2,0,0,1)}.klm-go svg{width:14px;height:14px;display:block}.klm-card:hover .klm-go{transform:translateX(3px)}.klm-hint{margin-left:auto;flex:none;font-family:ui-monospace,monospace;font-size:10px;color:#9a93a6;background:rgba(40,30,60,.06);padding:3px 8px;border-radius:12px;text-align:center;line-height:1.32}.klm-card.primary{background:linear-gradient(160deg,#6d6bf3,#5b51d8);color:#fff;box-shadow:0 6px 16px -4px rgba(79,70,229,.45),inset 0 1px 0 rgba(255,255,255,.3)}.klm-card.primary:hover{box-shadow:0 9px 22px -4px rgba(79,70,229,.55),inset 0 1px 0 rgba(255,255,255,.35)}.klm-card.primary .klm-chip{background:rgba(255,255,255,.22);color:#fff}.klm-card.primary .klm-d{color:rgba(255,255,255,.85)}.klm-card.primary .klm-go{color:rgba(255,255,255,.72)}.klm-card.muted{background:linear-gradient(180deg,rgba(250,248,244,.62),rgba(243,236,225,.5))}.klm-card.muted .klm-chip{background:rgba(40,30,60,.06);color:#8a8390}.klm-card.muted .klm-t{color:#5d5870}.klm-card.muted .klm-d{color:#9a93a6}.klm-sims-row{display:flex;align-items:center;justify-content:space-between;padding:2px 4px 4px;gap:6px;min-height:30px}.klm-sims-chips{display:flex;align-items:center;gap:0}.klm-sim-chip{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:9px;font-weight:700;color:#fff;flex-shrink:0;border:1.5px solid rgba(255,255,255,.65);margin-left:-3px}.klm-sims-chips .klm-sim-chip:first-child{margin-left:0}.klm-issue-pill{font-size:10px;font-weight:650;color:#ef4444;background:rgba(239,68,68,.1);border-radius:20px;padding:2px 7px;white-space:nowrap;margin-left:auto}.klm-sims-label{font-size:10.5px;color:#9a93a6;margin-left:6px;white-space:nowrap}.klm-foot{text-align:center;font-size:11px;color:#8a8076;padding:4px 0 2px;border:0;background:transparent;width:100%;cursor:pointer;font-family:inherit;border-radius:8px;transition:color .18s ease;animation:klm-row-in .42s cubic-bezier(.16,1,.3,1) both}.klm-foot:hover{color:#5b51c9}.klm-foot:focus-visible{outline:2px solid #6366f1;outline-offset:2px}.klm-shine{position:absolute;top:0;left:0;width:42%;height:100%;pointer-events:none;background:linear-gradient(105deg,transparent,rgba(255,255,255,.6),transparent);transform:translateX(-130%);animation:klm-shine 1s ease-out .15s both}"
), Kb = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
function Xb(e, t) {
  const r = e.createElement("button");
  r.className = "klm-card" + (t.primary ? " primary" : "") + (t.muted ? " muted" : ""), t.animationDelayMs != null && (r.style.animationDelay = t.animationDelayMs + "ms");
  const n = t.hint ? '<span class="klm-hint">' + t.hint + "</span>" : '<span class="klm-go">' + Kb + "</span>";
  return r.innerHTML = '<span class="klm-chip">' + t.iconHtml + '</span><span class="klm-body"><span class="klm-t">' + t.label + "</span>" + (t.desc ? '<span class="klm-d">' + t.desc + "</span>" : "") + "</span>" + n, r;
}
function Gb(e) {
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
function Jb(e) {
  if (/Windows NT 10/.test(e)) return "Windows 10/11";
  if (/Windows NT/.test(e)) return "Windows";
  if (/iPhone|iPad|iPod/.test(e)) return "iOS";
  if (/Android/.test(e)) return "Android";
  if (/Mac OS X/.test(e)) return "macOS";
  if (/CrOS/.test(e)) return "ChromeOS";
  if (/Linux/.test(e)) return "Linux";
}
function Eo(e = typeof window < "u" ? window : void 0, t = typeof navigator < "u" ? navigator : void 0) {
  const r = {}, n = t && t.userAgent || "";
  n && (r.userAgent = n.slice(0, 500));
  const i = Gb(n);
  i.browser && (r.browser = i.browser), i.version && (r.browserVersion = i.version);
  const s = Jb(n);
  s && (r.os = s), r.deviceType = /Mobi|Android|iPhone|iPod/i.test(n) && !/iPad|Tablet/i.test(n) ? "mobile" : /iPad|Tablet/i.test(n) ? "tablet" : "desktop";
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
    const o = Intl.DateTimeFormat().resolvedOptions().timeZone;
    o && (r.timezone = String(o).slice(0, 60));
  } catch {
  }
  return r;
}
function fr(e, t) {
  if (t >= e.length) return null;
  const r = e[t];
  let n = 0;
  for (let o = 7; o >= 0; o--)
    if ((r & 1 << o) !== 0) {
      n = 8 - o;
      break;
    }
  if (n === 0 || t + n > e.length) return null;
  let i = r & (1 << 8 - n) - 1;
  for (let o = 1; o < n; o++)
    i = i * 256 + e[t + o];
  let s = 0;
  for (let o = 0; o < n; o++)
    s = s * 256 + e[t + o];
  return { width: n, value: i, rawId: s };
}
function cu(e, t = 0) {
  let r = t;
  if (!r)
    for (let s = 1; s <= 8; s++) {
      const o = (1 << 7 * s) - 2;
      if (e <= o) {
        r = s;
        break;
      }
    }
  r || (r = 8);
  const n = new Uint8Array(r);
  let i = e;
  for (let s = r - 1; s > 0; s--)
    n[s] = i & 255, i = Math.floor(i / 256);
  return n[0] = i & 255 | 1 << 8 - r, n;
}
function uu(e) {
  const t = new ArrayBuffer(8);
  return new DataView(t).setFloat64(0, e, !1), new Uint8Array(t);
}
function Zb(e, t) {
  if (e instanceof Uint8Array || (e = new Uint8Array(e)), e.length < 16 || t <= 0 || e[0] !== 26 || e[1] !== 69 || e[2] !== 223 || e[3] !== 163)
    return e;
  const r = fr(e, 0);
  if (!r) return e;
  const n = fr(e, r.width);
  if (!n) return e;
  const i = r.width + n.width + n.value;
  if (i >= e.length) return e;
  const s = fr(e, i);
  if (!s || s.rawId !== 408125543) return e;
  const o = fr(e, i + s.width);
  if (!o) return e;
  const c = i + s.width + o.width;
  let l = c;
  const d = o.width === 8 && o.value === 72057594037927940, a = d ? e.length : Math.min(e.length, c + o.value);
  let h = -1, u = null, p = 0;
  for (; l < a; ) {
    const te = fr(e, l);
    if (!te) break;
    const ae = fr(e, l + te.width);
    if (!ae) break;
    if (te.rawId === 357149030) {
      h = l, u = ae, p = te.width + ae.width;
      break;
    }
    if (te.rawId === 524531317) break;
    l += te.width + ae.width + ae.value;
  }
  if (h === -1 || !u) return e;
  const g = h + p, f = g + u.value;
  let y = g, M = 1e6, v = -1, w = 0, L = 0, E = !1;
  for (; y < f; ) {
    const te = fr(e, y);
    if (!te) break;
    const ae = fr(e, y + te.width);
    if (!ae) break;
    const ie = y + te.width + ae.width, be = ie + ae.value;
    if (te.rawId === 2807729) {
      E = !0;
      let Ce = 0;
      for (let le = 0; le < ae.value; le++)
        Ce = Ce * 256 + e[ie + le];
      Ce > 0 && (M = Ce);
    } else te.rawId === 17545 && (v = y, w = be - y, L = ae.value);
    y = be;
  }
  const S = t * 1e6 / M;
  if (v !== -1 && L === 8) {
    const te = fr(e, v);
    if (te) {
      const ae = fr(e, v + te.width);
      if (ae && ae.value === 8) {
        const ie = v + te.width + ae.width, be = new Uint8Array(e);
        return be.set(uu(S), ie), be;
      }
    }
  }
  const T = new Uint8Array(11);
  T[0] = 68, T[1] = 137, T[2] = 136, T.set(uu(S), 3);
  let P = null;
  E || (P = new Uint8Array([42, 215, 177, 131, 15, 66, 64]));
  let D;
  if (v === -1) {
    const te = e.subarray(g, f), ae = T.length + (P ? P.length : 0);
    D = new Uint8Array(te.length + ae);
    let ie = 0;
    P && (D.set(P, ie), ie += P.length), D.set(te, ie), ie += te.length, D.set(T, ie);
  } else {
    const te = e.subarray(g, v), ae = e.subarray(v + w, f), ie = T.length + (P ? P.length : 0);
    D = new Uint8Array(te.length + ie + ae.length);
    let be = 0;
    P && (D.set(P, be), be += P.length), D.set(te, be), be += te.length, D.set(T, be), be += T.length, D.set(ae, be);
  }
  const z = cu(D.length), re = new Uint8Array(4 + z.length);
  re[0] = 21, re[1] = 73, re[2] = 169, re[3] = 102, re.set(z, 4);
  const G = new Uint8Array(re.length + D.length);
  G.set(re, 0), G.set(D, re.length);
  const _ = p + u.value, qe = G.length - _;
  let Xe = null;
  d || (Xe = cu(o.value + qe, o.width));
  const ve = e.subarray(0, i + s.width), ye = Xe || e.subarray(i + s.width, c), Pe = e.subarray(c, h), We = G, Ue = e.subarray(h + _), me = ve.length + ye.length + Pe.length + We.length + Ue.length, tt = new Uint8Array(me);
  let U = 0;
  return tt.set(ve, U), U += ve.length, tt.set(ye, U), U += ye.length, tt.set(Pe, U), U += Pe.length, tt.set(We, U), U += We.length, tt.set(Ue, U), U += Ue.length, tt;
}
function Qb(e) {
  return typeof e.arrayBuffer == "function" ? e.arrayBuffer() : new Promise((t, r) => {
    try {
      const n = new FileReader();
      n.onload = () => t(n.result), n.onerror = () => r(n.error || new Error("read failed")), n.readAsArrayBuffer(e);
    } catch (n) {
      r(n);
    }
  });
}
async function ek(e, t) {
  if (!e || t <= 0) return e;
  try {
    const r = new Uint8Array(await Qb(e)), n = Zb(r, t);
    return n === r ? e : new Blob([n], { type: e.type || "video/webm" });
  } catch {
    return e;
  }
}
const tk = 180 * 1e3, rk = 50 * 1024 * 1024, nk = 1e6, ik = 96e3, sk = 15, du = 1280, Ap = {
  maxDurationMs: tk,
  maxBytes: rk
}, ok = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=h264,opus",
  "video/mp4;codecs=avc1,mp4a.40.2",
  "video/webm"
];
function Qa() {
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
function ak(e, t = ok) {
  const r = e ?? ((n) => typeof MediaRecorder < "u" && !!MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(n));
  for (const n of t)
    if (r(n)) return n;
  return null;
}
function Lp(e = Qa()) {
  const t = e.mediaDevices, r = e.MediaRecorder ?? globalThis.MediaRecorder;
  return !!t && typeof t.getDisplayMedia == "function" && typeof r < "u";
}
function lk() {
  return "rec_" + (typeof crypto < "u" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
}
async function ck(e = {}, t = Qa()) {
  var v, w, L, E, S, T, P, D, z, re, G, _, qe, Xe, ve, ye, Pe, We, Ue, me, tt;
  const r = { ...Ap, ...e.caps || {} }, n = e.wantCamera === !0, i = e.wantMic !== !1, s = Math.max(5, Math.min(60, e.fps ?? sk)), o = ak(
    (v = t.MediaRecorder) != null && v.isTypeSupported ? (U) => t.MediaRecorder.isTypeSupported(U) : void 0
  );
  if (!o) throw new Error("recording-unsupported: no MediaRecorder codec available in this browser");
  const c = lk(), l = t.createElement("canvas"), d = l.getContext ? l.getContext("2d") : null, a = t.createElement("video");
  a.muted = !0, a.playsInline = !0, a.autoplay = !0;
  try {
    (w = a.setAttribute) == null || w.call(a, "playsinline", ""), (L = a.setAttribute) == null || L.call(a, "autoplay", ""), (E = a.setAttribute) == null || E.call(a, "muted", "");
  } catch {
  }
  const h = t.createElement("video");
  h.muted = !0, h.playsInline = !0, h.autoplay = !0;
  try {
    (S = h.setAttribute) == null || S.call(h, "playsinline", ""), (T = h.setAttribute) == null || T.call(h, "autoplay", ""), (P = h.setAttribute) == null || P.call(h, "muted", "");
  } catch {
  }
  let u = "idle";
  const p = (U) => {
    var te;
    u = U;
    try {
      (te = e.onState) == null || te.call(e, U);
    } catch {
    }
  };
  let g = null;
  if (e.focusCapturedSurface)
    try {
      const U = globalThis.CaptureController;
      typeof U == "function" && (g = new U(), (D = g.setFocusBehavior) == null || D.call(g, "focus-captured-surface"));
    } catch {
      g = null;
    }
  const f = await t.mediaDevices.getDisplayMedia({
    video: { frameRate: s, displaySurface: e.preferSurface ?? "monitor" },
    audio: !1,
    preferCurrentTab: !1,
    selfBrowserSurface: "exclude",
    surfaceSwitching: "include",
    monitorTypeSurfaces: "include",
    ...g ? { controller: g } : {}
  });
  let y = null;
  const M = () => {
    var U;
    for (const te of [f, y])
      try {
        (U = te == null ? void 0 : te.getTracks) == null || U.call(te).forEach((ae) => {
          var ie;
          return (ie = ae.stop) == null ? void 0 : ie.call(ae);
        });
      } catch {
      }
  };
  try {
    let U = function() {
      if (!nt) {
        nt = !0;
        try {
          ke.state !== "inactive" && ke.stop();
        } catch {
        }
      }
    };
    const te = (z = f.getVideoTracks) == null ? void 0 : z.call(f)[0], ae = ((re = te == null ? void 0 : te.getSettings) == null ? void 0 : re.call(te)) ?? {}, ie = ae.width && ae.height ? ae.width / ae.height : 16 / 9;
    l.width = du, l.height = Math.round(du / ie);
    let be = null, Ce = !1, le = !0;
    if (n || i)
      try {
        if (y = await t.mediaDevices.getUserMedia({
          video: n ? { width: 640, height: 480, facingMode: "user" } : !1,
          audio: i ? { echoCancellation: !0, noiseSuppression: !0 } : !1
        }), n && ((G = y.getVideoTracks) != null && G.call(y).length)) {
          Ce = !0, le = !1;
          try {
            h.srcObject = y, await (((_ = h.play) == null ? void 0 : _.call(h)) ?? Promise.resolve());
          } catch {
          }
        }
        i && (be = ((qe = y.getAudioTracks) == null ? void 0 : qe.call(y)[0]) || null, be && (le = !1));
      } catch (ce) {
        let fe = !1;
        if (i && n)
          try {
            if (y = await t.mediaDevices.getUserMedia({ video: !1, audio: { echoCancellation: !0, noiseSuppression: !0 } }), be = ((Xe = y.getAudioTracks) == null ? void 0 : Xe.call(y)[0]) || null, be) {
              le = !1, fe = !0;
              try {
                (ve = e.onFallback) == null || ve.call(e, "camera-blocked");
              } catch {
              }
            }
          } catch {
          }
        if (!fe) {
          try {
            (ye = e.onFallback) == null || ye.call(e, (ce == null ? void 0 : ce.name) === "NotAllowedError" ? "permissions-policy" : (ce == null ? void 0 : ce.name) || "camera-mic-blocked");
          } catch {
          }
          le = !0;
        }
      }
    const mt = !!be;
    if (Ce)
      try {
        a.srcObject = f, await (((Pe = a.play) == null ? void 0 : Pe.call(a)) ?? Promise.resolve());
      } catch {
      }
    let oe = 0, ze = 0;
    const Se = () => {
      if (!d) return;
      const ce = l.width, fe = l.height;
      if (a.videoWidth) {
        const he = a.videoWidth, st = a.videoHeight, ot = he / st, Lt = ce / fe;
        let Ft = ce, dt = fe, Ut = 0, Ye = 0;
        ot > Lt ? (dt = ce / ot, Ye = (fe - dt) / 2) : (Ft = fe * ot, Ut = (ce - Ft) / 2), (Ut > 0 || Ye > 0) && (d.fillStyle = "#000", d.fillRect(0, 0, ce, fe)), d.drawImage(a, Ut, Ye, Ft, dt);
      }
      if (Ce && h.videoWidth) {
        const he = Math.round(ce * 0.22), st = Math.round(he * (h.videoHeight / h.videoWidth)), ot = ce - he - 20, Lt = fe - st - 20;
        d.drawImage(h, ot, Lt, he, st), d.strokeStyle = "#7c3aed", d.lineWidth = 2, d.strokeRect(ot, Lt, he, st);
      }
      u === "recording" && (d.fillStyle = "#e11", d.beginPath(), d.arc(24, 24, 7, 0, Math.PI * 2), d.fill());
    };
    if (Ce) {
      let ce = 0;
      const fe = Math.floor(1e3 / s), he = () => {
        ce = t.now(), Se();
      }, st = () => {
        oe = t.raf(st), he();
      };
      st(), ze = t.setInterval(() => {
        var ot;
        if (a.paused && !(te != null && te.muted))
          try {
            (ot = a.play) == null || ot.call(a);
          } catch {
          }
        t.now() - ce >= fe && he();
      }, Math.max(16, fe));
    }
    const $e = [];
    let Te = null;
    if (Ce) {
      try {
        Te = l.captureStream ? l.captureStream(s) : null;
      } catch {
      }
      const ce = (We = Te == null ? void 0 : Te.getVideoTracks) == null ? void 0 : We.call(Te)[0];
      ce ? $e.push(ce) : te && $e.push(te);
    } else te && $e.push(te);
    be && $e.push(be);
    const Le = new t.MediaStream($e);
    try {
      (Ue = te == null ? void 0 : te.addEventListener) == null || Ue.call(te, "ended", () => U()), (me = te == null ? void 0 : te.addEventListener) == null || me.call(te, "mute", () => {
      }), (tt = te == null ? void 0 : te.addEventListener) == null || tt.call(te, "unmute", () => {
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
    const At = () => {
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
      typeof document < "u" && document.addEventListener("visibilitychange", At);
    } catch {
    }
    const Ve = Math.max(15e4, Math.floor(e.videoBitsPerSecond ?? nk)), Ge = Math.max(16e3, Math.floor(e.audioBitsPerSecond ?? ik)), ke = new t.MediaRecorder(Le, { mimeType: o, videoBitsPerSecond: Ve, audioBitsPerSecond: Ge }), Tr = [];
    let Ar = 0, Kr = 0, Xr = 0, Ie = 0, je = 0, nt = !1;
    const er = () => {
      if (u === "idle") return 0;
      const ce = t.now() - Kr - Xr;
      return Math.max(0, ce - (Ie ? t.now() - Ie : 0));
    };
    ke.ondataavailable = (ce) => {
      var fe, he;
      if (ce != null && ce.data && ce.data.size) {
        Tr.push(ce.data), Ar += ce.data.size;
        try {
          (fe = e.onChunk) == null || fe.call(e, ce.data);
        } catch {
        }
      }
      try {
        (he = e.onStats) == null || he.call(e, { elapsedMs: er(), bytes: Ar });
      } catch {
      }
      Ar >= r.maxBytes && U();
    };
    let ge;
    const St = new Promise((ce) => {
      ge = ce;
    }), Dt = M;
    return ke.onstop = async () => {
      oe && t.caf(oe), ze && (t.clearInterval(ze), ze = 0), je && (t.clearInterval(je), je = 0);
      try {
        typeof document < "u" && document.removeEventListener("visibilitychange", At);
      } catch {
      }
      const ce = er();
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
      const fe = new Blob(Tr, { type: o.split(";")[0] });
      let he = fe;
      if (ce > 0 && (fe.type.includes("webm") || o.includes("webm")))
        try {
          he = await ek(fe, ce);
        } catch {
          he = fe;
        }
      const st = ae.width && ae.width > 0 ? ae.width : l.width, ot = ae.height && ae.height > 0 ? ae.height : l.height;
      ge({
        id: c,
        blob: he,
        mime: (he.type || o || "video/webm").split(";")[0],
        durationMs: ce,
        bytes: he.size || Ar,
        width: Ce ? l.width : st,
        height: Ce ? l.height : ot,
        screenOnly: le,
        hadCamera: Ce,
        hadAudio: mt
      });
    }, ke.start(1e3), Kr = t.now(), p("recording"), je = t.setInterval(() => {
      var fe;
      const ce = er();
      try {
        (fe = e.onStats) == null || fe.call(e, { elapsedMs: ce, bytes: Ar });
      } catch {
      }
      ce >= r.maxDurationMs && U();
    }, 200), {
      pause() {
        if (u === "recording") {
          try {
            ke.pause();
          } catch {
          }
          Ie = t.now(), p("paused");
        }
      },
      resume() {
        if (u === "paused") {
          try {
            ke.resume();
          } catch {
          }
          Xr += t.now() - Ie, Ie = 0, p("recording");
        }
      },
      stop() {
        U();
      },
      state() {
        return u;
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
  } catch (U) {
    throw M(), U;
  }
}
function uk(e) {
  return new Promise((t, r) => {
    try {
      const n = new FileReader();
      n.onload = () => t(String(n.result)), n.onerror = () => r(n.error || new Error("read failed")), n.readAsDataURL(e);
    } catch (n) {
      r(n);
    }
  });
}
async function dk(e) {
  return {
    id: e.id,
    dataUrl: await uk(e.blob),
    blob: e.blob,
    mime: (e.mime || "video/webm").split(";")[0],
    durationMs: Math.round(e.durationMs),
    bytes: e.bytes,
    width: e.width,
    height: e.height,
    screenOnly: e.screenOnly
  };
}
function pk(e) {
  var h, u;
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
    const p = (u = r.play) == null ? void 0 : u.call(r);
    p && typeof p.catch == "function" && p.catch(() => {
    });
  } catch {
  }
  t.appendChild(r);
  let n = !1, i = 0, s = 0, o = 0, c = 0;
  const l = (p) => {
    var f;
    n = !0, t.style.cursor = "grabbing";
    const g = t.getBoundingClientRect();
    o = g.left, c = g.top, i = p.clientX, s = p.clientY, t.style.right = "auto", t.style.bottom = "auto", t.style.left = o + "px", t.style.top = c + "px";
    try {
      (f = t.setPointerCapture) == null || f.call(t, p.pointerId);
    } catch {
    }
  }, d = (p) => {
    n && (t.style.left = Math.max(0, o + (p.clientX - i)) + "px", t.style.top = Math.max(0, c + (p.clientY - s)) + "px");
  }, a = () => {
    n = !1, t.style.cursor = "grab";
  };
  return t.addEventListener("pointerdown", l), t.addEventListener("pointermove", d), t.addEventListener("pointerup", a), t;
}
async function hk(e = {}) {
  if (typeof document > "u") return null;
  const t = e.deps ?? Qa();
  return Lp(t) ? new Promise((r) => {
    const n = document.createElement("div");
    n.setAttribute("data-klavity-ui", "recorder");
    const i = document.createElement("div");
    n.appendChild(i), document.body.appendChild(n);
    const s = 'font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#19140f', o = (S) => {
      S === "bar" ? (n.style.cssText = `position:fixed;inset:0;z-index:2147483647;pointer-events:none;${s}`, i.style.cssText = "position:fixed;right:20px;top:50%;transform:translateY(-50%);pointer-events:auto;background:#f5f3ee;border:1px solid #e3ddd1;border-radius:14px;box-shadow:0 12px 40px rgba(28,22,40,.32);overflow:hidden;max-width:min(240px,80vw)") : (n.style.cssText = `position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:rgba(10,8,14,.55);${s}`, i.style.cssText = "width:360px;max-width:92vw;background:#f5f3ee;border:1px solid #e3ddd1;border-radius:12px;box-shadow:0 20px 60px rgba(28,22,40,.28);overflow:hidden");
    }, c = (S) => {
      var T;
      try {
        (T = e.onPhase) == null || T.call(e, S);
      } catch {
      }
    };
    o("modal");
    let l = !1, d = null, a = !1;
    const h = () => {
      try {
        d == null || d.stop();
      } catch {
      }
    }, u = (S) => {
      S.key === "Escape" && (S.stopPropagation(), S.preventDefault(), f(null));
    }, p = () => {
      h();
    }, g = (S) => {
      a && S.target === n && (S.preventDefault(), S.stopPropagation(), f(null));
    };
    n.addEventListener("pointerdown", g), document.addEventListener("keydown", u, { capture: !0 }), typeof window < "u" && (window.addEventListener("pagehide", p), window.addEventListener("beforeunload", p));
    const f = (S) => {
      if (!l) {
        l = !0, h(), n.removeEventListener("pointerdown", g), document.removeEventListener("keydown", u, { capture: !0 }), typeof window < "u" && (window.removeEventListener("pagehide", p), window.removeEventListener("beforeunload", p));
        try {
          n.remove();
        } catch {
        }
        r(S);
      }
    }, y = (S) => {
      const T = Math.max(0, Math.round(S / 1e3));
      return `${Math.floor(T / 60)}:${String(T % 60).padStart(2, "0")}`;
    }, M = (S) => `${(S / 1048576).toFixed(1)} MB`, v = { ...Ap, ...e.caps || {} }, w = () => {
      o("modal"), c("consent"), a = !0, i.setAttribute("role", "dialog"), i.setAttribute("aria-modal", "true"), i.setAttribute("aria-label", "Record a walkthrough");
      const S = e.defaultCamera === !0 ? " checked" : "";
      i.innerHTML = `<div style="padding:14px;border-bottom:1px solid #e3ddd1;font-weight:600">Record a walkthrough</div><div style="padding:14px"><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="klr-screen" checked disabled> Share my <b>screen</b></label><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="klr-cam"${S}> Camera <span style="font-size:9px;font-weight:800;color:#fff;background:#6366f1;padding:1px 5px;border-radius:999px">optional</span></label><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="klr-mic" checked> Microphone (narration)</label><div style="display:flex;gap:8px;margin-top:10px"><button id="klr-start" style="padding:8px 13px;border-radius:8px;border:1px solid #dc2626;background:#dc2626;color:#fff;font-weight:600;cursor:pointer">Start recording</button><button id="klr-cancel" style="padding:8px 13px;border-radius:8px;border:1px solid #e3ddd1;background:#fffdf8;font-weight:600;cursor:pointer">Cancel</button></div><p style="font-size:11px;color:#574f45;margin-top:8px;padding:8px;background:#efeadf;border-radius:8px;border:1px solid #e3ddd1">Tip: to capture steps across <b>multiple pages/tabs</b>, choose <b>&quot;Entire Screen&quot;</b> in the next dialog. Sharing a single tab will not follow you when you switch tabs.</p><p style="font-size:11px;color:#574f45;margin-top:8px">Your browser will ask to share a tab/screen. Max ${Math.round(v.maxDurationMs / 6e4)} min. Nothing uploads until you attach it.</p><div id="klr-hint"></div></div>`, i.querySelector("#klr-cancel").onclick = () => f(null), i.querySelector("#klr-start").onclick = () => {
        const T = i.querySelector("#klr-cam").checked, P = i.querySelector("#klr-mic").checked;
        L(T, P);
      };
    }, L = async (S, T) => {
      var D;
      let P = null;
      try {
        d = await ck({
          wantCamera: S,
          wantMic: T,
          caps: e.caps,
          onFallback: (z) => {
            P = z;
          },
          onStats: ({ elapsedMs: z, bytes: re }) => {
            const G = i.querySelector("#klr-timer");
            G && (G.textContent = "REC " + y(z));
            const _ = i.querySelector("#klr-meta");
            _ && (_.innerHTML = `${y(Math.max(0, v.maxDurationMs - z))} left<br>~${M(re)}`);
          }
        }, t);
      } catch {
        f(null);
        return;
      }
      E(P);
      try {
        const z = pk((D = d == null ? void 0 : d.cameraStream) == null ? void 0 : D.call(d));
        z && n.appendChild(z);
      } catch {
      }
      d.done.then(async (z) => {
        f(await dk(z));
      });
    }, E = (S) => {
      const T = S === "camera-blocked", D = T ? '<div style="padding:0 14px 10px;font-size:11px;color:#574f45">Camera blocked by this site — recording <b>screen + mic narration</b>.</div>' : !!S && !T ? '<div style="padding:0 14px 10px;font-size:11px;color:#574f45">Camera/mic blocked — recording <b>screen only</b>. Narrate by typing, or use the extension.</div>' : "";
      o("bar"), c("recording"), a = !1, i.removeAttribute("role"), i.removeAttribute("aria-modal"), i.removeAttribute("aria-label"), i.innerHTML = '<div style="display:flex;flex-direction:column;gap:9px;padding:12px 14px;min-width:180px"><span style="display:inline-flex;align-items:center;gap:7px;font-weight:700;white-space:nowrap"><span aria-hidden="true" style="width:10px;height:10px;border-radius:50%;background:#e11;flex:none"></span><span id="klr-timer">REC 0:00</span></span><button id="klr-stop" aria-label="Stop recording" title="Stop recording" style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:12px 16px;border-radius:10px;border:1px solid #dc2626;background:#dc2626;color:#fff;font-weight:700;font-size:15px;cursor:pointer"><span aria-hidden="true" style="width:12px;height:12px;border-radius:2px;background:#fff;flex:none"></span>Stop recording</button><button id="klr-pause" style="width:100%;padding:8px 12px;border-radius:8px;border:1px solid #e3ddd1;background:#fffdf8;font-weight:600;cursor:pointer">Pause</button><span id="klr-meta" style="font-size:11px;color:#574f45;text-align:center;white-space:nowrap"></span></div>' + D;
      const z = i.querySelector("#klr-pause");
      z.onclick = () => {
        d && (d.state() === "recording" ? (d.pause(), z.textContent = "Resume") : (d.resume(), z.textContent = "Pause"));
      }, i.querySelector("#klr-stop").onclick = () => d == null ? void 0 : d.stop();
    };
    w();
  }) : null;
}
async function pu(e, t = {}) {
  const r = t.maxWidth ?? 2e3, n = t.quality ?? 0.82;
  if (e.startsWith("data:image/jpeg") || typeof document > "u" || !e.startsWith("data:image/")) return e;
  try {
    const i = await new Promise((g, f) => {
      const y = new Image();
      y.onload = () => g(y), y.onerror = f, y.src = e;
    }), s = i.naturalWidth, o = i.naturalHeight, c = 16e3;
    let l = s > r ? r / s : 1;
    o * l > c && (l = c / o);
    const d = Math.round(s * l), a = Math.round(o * l), h = document.createElement("canvas");
    h.width = d, h.height = a;
    const u = h.getContext("2d");
    if (!u) return e;
    u.fillStyle = "#fff", u.fillRect(0, 0, d, a), u.drawImage(i, 0, 0, d, a);
    const p = h.toDataURL("image/jpeg", n);
    return p.length < e.length ? p : e;
  } catch {
    return e;
  }
}
async function fk(e, t = {}) {
  const r = t.maxWidth ?? 320, n = t.quality ?? 0.6;
  if (typeof document > "u" || !e.startsWith("data:image/")) return e;
  try {
    const i = await new Promise((p, g) => {
      const f = new Image();
      f.onload = () => p(f), f.onerror = g, f.src = e;
    }), s = i.naturalWidth, o = i.naturalHeight;
    if (!s || !o) return e;
    const c = s > r ? r / s : 1, l = Math.round(s * c), d = Math.round(o * c), a = document.createElement("canvas");
    a.width = l, a.height = d;
    const h = a.getContext("2d");
    if (!h) return e;
    h.fillStyle = "#fff", h.fillRect(0, 0, l, d), h.drawImage(i, 0, 0, l, d);
    const u = a.toDataURL("image/jpeg", n);
    return u.length < e.length ? u : e;
  } catch {
    return e;
  }
}
var mk = Object.defineProperty, gk = (e, t, r) => t in e ? mk(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r, Z = (e, t, r) => gk(e, typeof t != "symbol" ? t + "" : t, r), hu, yk = Object.defineProperty, bk = (e, t, r) => t in e ? yk(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r, fu = (e, t, r) => bk(e, typeof t != "symbol" ? t + "" : t, r), ct = /* @__PURE__ */ ((e) => (e[e.Document = 0] = "Document", e[e.DocumentType = 1] = "DocumentType", e[e.Element = 2] = "Element", e[e.Text = 3] = "Text", e[e.CDATA = 4] = "CDATA", e[e.Comment = 5] = "Comment", e))(ct || {});
const mu = {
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
}, gu = {
  Node: ["contains", "getRootNode"],
  ShadowRoot: ["getSelection"],
  Element: [],
  MutationObserver: ["constructor"]
}, ji = {}, _p = {}, kk = () => !!globalThis.Zone;
function el(e) {
  if (ji[e])
    return ji[e];
  const t = globalThis[e], r = t.prototype, n = e in mu ? mu[e] : void 0, i = !!(n && // @ts-expect-error 2345
  n.every(
    (c) => {
      var l, d;
      return !!((d = (l = Object.getOwnPropertyDescriptor(r, c)) == null ? void 0 : l.get) != null && d.toString().includes("[native code]"));
    }
  )), s = e in gu ? gu[e] : void 0, o = !!(s && s.every(
    // @ts-expect-error 2345
    (c) => {
      var l;
      return typeof r[c] == "function" && ((l = r[c]) == null ? void 0 : l.toString().includes("[native code]"));
    }
  ));
  if (i && o && !kk())
    return ji[e] = t.prototype, t.prototype;
  try {
    const c = document.createElement("iframe");
    c.style.display = "none", document.body.appendChild(c);
    const l = c.contentWindow;
    if (!l) return t.prototype;
    const d = l[e].prototype;
    if (!d)
      return c.remove(), r;
    const a = navigator.userAgent;
    return a.includes("Safari") && !a.includes("Chrome") ? (c.classList.add("rr-block"), c.setAttribute("__rrwebUntaintedMutationObserver", ""), _p[e] = () => c.remove()) : c.remove(), ji[e] = d;
  } catch {
    return r;
  }
}
const Co = {};
function Mr(e, t, r) {
  var n;
  const i = `${e}.${String(r)}`;
  if (Co[i])
    return Co[i].call(
      t
    );
  const s = el(e), o = (n = Object.getOwnPropertyDescriptor(
    s,
    r
  )) == null ? void 0 : n.get;
  return o ? (Co[i] = o, o.call(t)) : t[r];
}
const Mo = {};
function Ip(e, t, r) {
  const n = `${e}.${String(r)}`;
  if (Mo[n])
    return Mo[n].bind(
      t
    );
  const s = el(e)[r];
  return typeof s != "function" ? t[r] : (Mo[n] = s, s.bind(t));
}
function vk(e) {
  return Mr("Node", e, "ownerDocument");
}
function wk(e) {
  return Mr("Node", e, "childNodes");
}
function xk(e) {
  return Mr("Node", e, "parentNode");
}
function Sk(e) {
  return Mr("Node", e, "parentElement");
}
function Ek(e) {
  return Mr("Node", e, "textContent");
}
function Ck(e, t) {
  return Ip("Node", e, "contains")(t);
}
function Mk(e) {
  return Ip("Node", e, "getRootNode")();
}
function Rk(e) {
  return !e || !("host" in e) ? null : Mr("ShadowRoot", e, "host");
}
function Tk(e) {
  return e.styleSheets;
}
function Ak(e) {
  return !e || !("shadowRoot" in e) ? null : Mr("Element", e, "shadowRoot");
}
function Lk(e, t) {
  return Mr("Element", e, "querySelector")(t);
}
function _k(e, t) {
  return Mr("Element", e, "querySelectorAll")(t);
}
function Ik() {
  return [
    el("MutationObserver").constructor,
    _p.MutationObserver ?? (() => {
    })
  ];
}
let Op = Date.now;
/* @__PURE__ */ /[1-9][0-9]{12}/.test(Date.now().toString()) || (Op = () => (/* @__PURE__ */ new Date()).getTime());
function Ok(e, t, r) {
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
  ownerDocument: vk,
  childNodes: wk,
  parentNode: xk,
  parentElement: Sk,
  textContent: Ek,
  contains: Ck,
  getRootNode: Mk,
  host: Rk,
  styleSheets: Tk,
  shadowRoot: Ak,
  querySelector: Lk,
  querySelectorAll: _k,
  nowTimestamp: Op,
  mutationObserverCtor: Ik,
  patch: Ok
};
function Np(e) {
  return e.nodeType === e.ELEMENT_NODE;
}
function ui(e) {
  const t = (
    // anchor and textarea elements also have a `host` property
    // but only shadow roots have a `mode` property
    e && "host" in e && "mode" in e && xt.host(e) || null
  );
  return !!(t && "shadowRoot" in t && xt.shadowRoot(t) === e);
}
function di(e) {
  return Object.prototype.toString.call(e) === "[object ShadowRoot]";
}
function Nk(e) {
  return e.includes(" background-clip: text;") && !e.includes(" -webkit-background-clip: text;") && (e = e.replace(
    /\sbackground-clip:\s*text;/g,
    " -webkit-background-clip: text; background-clip: text;"
  )), e;
}
function Pk(e) {
  const { cssText: t } = e;
  if (t.split('"').length < 3) return t;
  const r = ["@import", `url(${JSON.stringify(e.href)})`];
  return e.layerName === "" ? r.push("layer") : e.layerName && r.push(`layer(${e.layerName})`), e.supportsText && r.push(`supports(${e.supportsText})`), e.media.length && r.push(e.media.mediaText), r.join(" ") + ";";
}
function Ba(e) {
  try {
    const t = e.rules || e.cssRules;
    if (!t)
      return null;
    let r = e.href;
    !r && e.ownerNode && (r = e.ownerNode.baseURI);
    const n = Array.from(
      t,
      (i) => Pp(i, r)
    ).join("");
    return Nk(n);
  } catch {
    return null;
  }
}
function Pp(e, t) {
  if ($k(e)) {
    let r;
    try {
      r = // for same-origin stylesheets,
      // we can access the imported stylesheet rules directly
      Ba(e.styleSheet) || // work around browser issues with the raw string `@import url(...)` statement
      Pk(e);
    } catch {
      r = e.cssText;
    }
    return e.styleSheet.href ? hs(r, e.styleSheet.href) : r;
  } else {
    let r = e.cssText;
    return Dk(e) && e.selectorText.includes(":") && (r = zk(r)), t ? hs(r, t) : r;
  }
}
function zk(e) {
  const t = /(\[(?:[\w-]+)[^\\])(:(?:[\w-]+)\])/gm;
  return e.replace(t, "$1\\$2");
}
function $k(e) {
  return "styleSheet" in e;
}
function Dk(e) {
  return "selectorText" in e;
}
class zp {
  constructor() {
    fu(this, "idNodeMap", /* @__PURE__ */ new Map()), fu(this, "nodeMetaMap", /* @__PURE__ */ new WeakMap());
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
function Fk() {
  return new zp();
}
function ds({
  element: e,
  maskInputOptions: t,
  tagName: r,
  type: n,
  value: i,
  maskInputFn: s
}) {
  let o = i || "";
  const c = n && gn(n);
  return (t[r.toLowerCase()] || c && t[c]) && (s ? o = s(o, e) : o = "*".repeat(o.length)), o;
}
function gn(e) {
  return e.toLowerCase();
}
const yu = "__rrweb_original__";
function Uk(e) {
  const t = e.getContext("2d");
  if (!t) return !0;
  const r = 50;
  for (let n = 0; n < e.width; n += r)
    for (let i = 0; i < e.height; i += r) {
      const s = t.getImageData, o = yu in s ? s[yu] : s;
      if (new Uint32Array(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access
        o.call(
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
function ps(e) {
  const t = e.type;
  return e.hasAttribute("data-rr-is-password") ? "password" : t ? (
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
    gn(t)
  ) : null;
}
function $p(e, t) {
  let r;
  try {
    r = new URL(e, t ?? window.location.href);
  } catch {
    return null;
  }
  const n = /\.([0-9a-z]+)(?:$)/i, i = r.pathname.match(n);
  return (i == null ? void 0 : i[1]) ?? null;
}
function Bk(e) {
  let t = "";
  return e.indexOf("//") > -1 ? t = e.split("/").slice(0, 3).join("/") : t = e.split("/")[0], t = t.split("?")[0], t;
}
const qk = /url\((?:(')([^']*)'|(")(.*?)"|([^)]*))\)/gm, Wk = /^(?:[a-z+]+:)?\/\//i, Hk = /^www\..*/i, jk = /^(data:)([^,]*),(.*)/i;
function hs(e, t) {
  return (e || "").replace(
    qk,
    (r, n, i, s, o, c) => {
      const l = i || o || c, d = n || s || "";
      if (!l)
        return r;
      if (Wk.test(l) || Hk.test(l))
        return `url(${d}${l}${d})`;
      if (jk.test(l))
        return `url(${d}${l}${d})`;
      if (l[0] === "/")
        return `url(${d}${Bk(t) + l}${d})`;
      const a = t.split("/"), h = l.split("/");
      a.pop();
      for (const u of h)
        u !== "." && (u === ".." ? a.pop() : a.push(u));
      return `url(${d}${a.join("/")}${d})`;
    }
  );
}
function Yi(e, t = !1) {
  return t ? e.replace(/(\/\*[^*]*\*\/)|[\s;]/g, "") : e.replace(/(\/\*[^*]*\*\/)|[\s;]/g, "").replace(/0px/g, "0");
}
function Yk(e, t, r = !1) {
  const n = Array.from(t.childNodes), i = [];
  let s = 0;
  if (n.length > 1 && e && typeof e == "string") {
    let o = Yi(e, r);
    const c = o.length / e.length;
    for (let l = 1; l < n.length; l++)
      if (n[l].textContent && typeof n[l].textContent == "string") {
        const d = Yi(
          n[l].textContent,
          r
        ), a = 100;
        let h = 3;
        for (; h < d.length && // keep consuming css identifiers (to get a decent chunk more quickly)
        (d[h].match(/[a-zA-Z0-9]/) || // substring needs to be unique to this section
        d.indexOf(d.substring(0, h), 1) !== -1); h++)
          ;
        for (; h < d.length; h++) {
          let u = d.substring(0, h), p = o.split(u), g = -1;
          if (p.length === 2)
            g = p[0].length;
          else if (p.length > 2 && p[0] === "" && n[l - 1].textContent !== "")
            g = o.indexOf(u, 1);
          else if (p.length === 1) {
            if (u = u.substring(
              0,
              u.length - 1
            ), p = o.split(u), p.length <= 1)
              return i.push(e), i;
            h = a + 1;
          } else h === d.length - 1 && (g = o.indexOf(u));
          if (p.length >= 2 && h > a) {
            const f = n[l - 1].textContent;
            if (f && typeof f == "string") {
              const y = Yi(f).length;
              g = o.indexOf(u, y);
            }
            g === -1 && (g = p[0].length);
          }
          if (g !== -1) {
            let f = Math.floor(g / c);
            for (; f > 0 && f < e.length; ) {
              if (s += 1, s > 50 * n.length)
                return i.push(e), i;
              const y = Yi(
                e.substring(0, f),
                r
              );
              if (y.length === g) {
                i.push(e.substring(0, f)), e = e.substring(f), o = o.substring(g);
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
function Vk(e, t) {
  return Yk(e, t).join("/* rr_split */");
}
let Kk = 1;
const Xk = new RegExp("[^a-z0-9-_:]"), gi = -2;
function Dp() {
  return Kk++;
}
function Gk(e) {
  if (e instanceof HTMLFormElement)
    return "form";
  const t = gn(e.tagName);
  return Xk.test(t) ? "div" : t;
}
let In, bu;
const Jk = /^[^ \t\n\r\u000c]+/, Zk = /^[, \t\n\r\u000c]+/;
function Qk(e, t) {
  if (t.trim() === "")
    return t;
  let r = 0;
  function n(s) {
    let o;
    const c = s.exec(t.substring(r));
    return c ? (o = c[0], r += o.length, o) : "";
  }
  const i = [];
  for (; n(Zk), !(r >= t.length); ) {
    let s = n(Jk);
    if (s.slice(-1) === ",")
      s = $n(e, s.substring(0, s.length - 1)), i.push(s);
    else {
      let o = "";
      s = $n(e, s);
      let c = !1;
      for (; ; ) {
        const l = t.charAt(r);
        if (l === "") {
          i.push((s + o).trim());
          break;
        } else if (c)
          l === ")" && (c = !1);
        else if (l === ",") {
          r += 1, i.push((s + o).trim());
          break;
        } else l === "(" && (c = !0);
        o += l, r += 1;
      }
    }
  }
  return i.join(", ");
}
const ku = /* @__PURE__ */ new WeakMap();
function $n(e, t) {
  return !t || t.trim() === "" ? t : tl(e, t);
}
function ev(e) {
  return !!(e.tagName === "svg" || e.ownerSVGElement);
}
function tl(e, t) {
  let r = ku.get(e);
  if (r || (r = e.createElement("a"), ku.set(e, r)), !t)
    t = "";
  else if (t.startsWith("blob:") || t.startsWith("data:"))
    return t;
  return r.setAttribute("href", t), r.href;
}
function Fp(e, t, r, n) {
  return n && (r === "src" || r === "href" && !(t === "use" && n[0] === "#") || r === "xlink:href" && n[0] !== "#" || r === "background" && ["table", "td", "th"].includes(t) ? $n(e, n) : r === "srcset" ? Qk(e, n) : r === "style" ? hs(n, tl(e)) : t === "object" && r === "data" ? $n(e, n) : n);
}
function Up(e, t, r) {
  return ["video", "audio"].includes(e) && t === "autoplay";
}
function tv(e, t, r) {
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
function fs(e, t, r) {
  if (!e) return !1;
  if (e.nodeType !== e.ELEMENT_NODE)
    return r ? fs(xt.parentNode(e), t, r) : !1;
  for (let n = e.classList.length; n--; ) {
    const i = e.classList[n];
    if (t.test(i))
      return !0;
  }
  return r ? fs(xt.parentNode(e), t, r) : !1;
}
function Bp(e, t, r, n) {
  let i;
  if (Np(e)) {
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
    } else if (fs(i, t, n)) return !0;
    if (r) {
      if (n) {
        if (i.closest(r)) return !0;
      } else if (i.matches(r)) return !0;
    }
  } catch {
  }
  return !1;
}
function rv(e, t, r) {
  const n = e.contentWindow;
  if (!n)
    return;
  let i = !1, s;
  try {
    s = n.document.readyState;
  } catch {
    return;
  }
  if (s !== "complete") {
    const c = setTimeout(() => {
      i || (t(), i = !0);
    }, r);
    e.addEventListener("load", () => {
      clearTimeout(c), i = !0, t();
    });
    return;
  }
  const o = "about:blank";
  if (n.location.href !== o || e.src === o || e.src === "")
    return setTimeout(t, 0), e.addEventListener("load", t);
  e.addEventListener("load", t);
}
function nv(e, t, r) {
  let n = !1, i;
  try {
    i = e.sheet;
  } catch {
    return;
  }
  if (i) return;
  const s = setTimeout(() => {
    n || (t(), n = !0);
  }, r);
  e.addEventListener("load", () => {
    clearTimeout(s), n = !0, t();
  });
}
function iv(e, t) {
  const {
    doc: r,
    mirror: n,
    blockClass: i,
    blockSelector: s,
    needsMask: o,
    inlineStylesheet: c,
    maskInputOptions: l = {},
    maskTextFn: d,
    maskInputFn: a,
    dataURLOptions: h = {},
    inlineImages: u,
    recordCanvas: p,
    keepIframeSrcFn: g,
    newlyAddedElement: f = !1,
    cssCaptured: y = !1
  } = t, M = sv(r, n);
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
        rootId: M
      };
    case e.ELEMENT_NODE:
      return av(e, {
        doc: r,
        blockClass: i,
        blockSelector: s,
        inlineStylesheet: c,
        maskInputOptions: l,
        maskInputFn: a,
        dataURLOptions: h,
        inlineImages: u,
        recordCanvas: p,
        keepIframeSrcFn: g,
        newlyAddedElement: f,
        rootId: M
      });
    case e.TEXT_NODE:
      return ov(e, {
        doc: r,
        needsMask: o,
        maskTextFn: d,
        rootId: M,
        cssCaptured: y
      });
    case e.CDATA_SECTION_NODE:
      return {
        type: ct.CDATA,
        textContent: "",
        rootId: M
      };
    case e.COMMENT_NODE:
      return {
        type: ct.Comment,
        textContent: xt.textContent(e) || "",
        rootId: M
      };
    default:
      return !1;
  }
}
function sv(e, t) {
  if (!t.hasNode(e)) return;
  const r = t.getId(e);
  return r === 1 ? void 0 : r;
}
function ov(e, t) {
  const { needsMask: r, maskTextFn: n, rootId: i, cssCaptured: s } = t, o = xt.parentNode(e), c = o && o.tagName;
  let l = "";
  const d = c === "STYLE" ? !0 : void 0, a = c === "SCRIPT" ? !0 : void 0;
  return a ? l = "SCRIPT_PLACEHOLDER" : s || (l = xt.textContent(e), d && l && (l = hs(l, tl(t.doc)))), !d && !a && l && r && (l = n ? n(l, xt.parentElement(e)) : l.replace(/[\S]/g, "*")), {
    type: ct.Text,
    textContent: l || "",
    rootId: i
  };
}
function av(e, t) {
  const {
    doc: r,
    blockClass: n,
    blockSelector: i,
    inlineStylesheet: s,
    maskInputOptions: o = {},
    maskInputFn: c,
    dataURLOptions: l = {},
    inlineImages: d,
    recordCanvas: a,
    keepIframeSrcFn: h,
    newlyAddedElement: u = !1,
    rootId: p
  } = t, g = tv(e, n, i), f = Gk(e);
  let y = {};
  const M = e.attributes.length;
  for (let w = 0; w < M; w++) {
    const L = e.attributes[w];
    Up(f, L.name, L.value) || (y[L.name] = Fp(
      r,
      f,
      gn(L.name),
      L.value
    ));
  }
  if (f === "link" && s) {
    const w = Array.from(r.styleSheets).find((E) => E.href === e.href);
    let L = null;
    w && (L = Ba(w)), L && (delete y.rel, delete y.href, y._cssText = L);
  }
  if (f === "style" && e.sheet) {
    let w = Ba(
      e.sheet
    );
    w && (e.childNodes.length > 1 && (w = Vk(w, e)), y._cssText = w);
  }
  if (["input", "textarea", "select"].includes(f)) {
    const w = e.value, L = e.checked;
    y.type !== "radio" && y.type !== "checkbox" && y.type !== "submit" && y.type !== "button" && w ? y.value = ds({
      element: e,
      type: ps(e),
      tagName: f,
      value: w,
      maskInputOptions: o,
      maskInputFn: c
    }) : L && (y.checked = L);
  }
  if (f === "option" && (e.selected && !o.select ? y.selected = !0 : delete y.selected), f === "dialog" && e.open && (y.rr_open_mode = e.matches("dialog:modal") ? "modal" : "non-modal"), f === "canvas" && a) {
    if (e.__context === "2d")
      Uk(e) || (y.rr_dataURL = e.toDataURL(
        l.type,
        l.quality
      ));
    else if (!("__context" in e)) {
      const w = e.toDataURL(
        l.type,
        l.quality
      ), L = r.createElement("canvas");
      L.width = e.width, L.height = e.height;
      const E = L.toDataURL(
        l.type,
        l.quality
      );
      w !== E && (y.rr_dataURL = w);
    }
  }
  if (f === "img" && d) {
    In || (In = r.createElement("canvas"), bu = In.getContext("2d"));
    const w = e, L = w.currentSrc || w.getAttribute("src") || "<unknown-src>", E = w.crossOrigin, S = () => {
      w.removeEventListener("load", S);
      try {
        In.width = w.naturalWidth, In.height = w.naturalHeight, bu.drawImage(w, 0, 0), y.rr_dataURL = In.toDataURL(
          l.type,
          l.quality
        );
      } catch (T) {
        if (w.crossOrigin !== "anonymous") {
          w.crossOrigin = "anonymous", w.complete && w.naturalWidth !== 0 ? S() : w.addEventListener("load", S);
          return;
        } else
          console.warn(
            `Cannot inline img src=${L}! Error: ${T}`
          );
      }
      w.crossOrigin === "anonymous" && (E ? y.crossOrigin = E : w.removeAttribute("crossorigin"));
    };
    w.complete && w.naturalWidth !== 0 ? S() : w.addEventListener("load", S);
  }
  if (["audio", "video"].includes(f)) {
    const w = y;
    w.rr_mediaState = e.paused ? "paused" : "played", w.rr_mediaCurrentTime = e.currentTime, w.rr_mediaPlaybackRate = e.playbackRate, w.rr_mediaMuted = e.muted, w.rr_mediaLoop = e.loop, w.rr_mediaVolume = e.volume;
  }
  if (u || (e.scrollLeft && (y.rr_scrollLeft = e.scrollLeft), e.scrollTop && (y.rr_scrollTop = e.scrollTop)), g) {
    const { width: w, height: L } = e.getBoundingClientRect();
    y = {
      class: y.class,
      rr_width: `${w}px`,
      rr_height: `${L}px`
    };
  }
  f === "iframe" && !h(y.src) && (e.contentDocument || (y.rr_src = y.src), delete y.src);
  let v;
  try {
    customElements.get(f) && (v = !0);
  } catch {
  }
  return {
    type: ct.Element,
    tagName: f,
    attributes: y,
    childNodes: [],
    isSVG: ev(e) || void 0,
    needBlock: g,
    rootId: p,
    isCustom: v
  };
}
function Ke(e) {
  return e == null ? "" : e.toLowerCase();
}
function qp(e) {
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
function lv(e, t) {
  if (t.comment && e.type === ct.Comment)
    return !0;
  if (e.type === ct.Element) {
    if (t.script && // script tag
    (e.tagName === "script" || // (module)preload link
    e.tagName === "link" && (e.attributes.rel === "preload" && e.attributes.as === "script" || e.attributes.rel === "modulepreload") || // prefetch link
    e.tagName === "link" && e.attributes.rel === "prefetch" && typeof e.attributes.href == "string" && $p(e.attributes.href) === "js"))
      return !0;
    if (t.headFavicon && (e.tagName === "link" && e.attributes.rel === "shortcut icon" || e.tagName === "meta" && (Ke(e.attributes.name).match(
      /^msapplication-tile(image|color)$/
    ) || Ke(e.attributes.name) === "application-name" || Ke(e.attributes.rel) === "icon" || Ke(e.attributes.rel) === "apple-touch-icon" || Ke(e.attributes.rel) === "shortcut icon")))
      return !0;
    if (e.tagName === "meta") {
      if (t.headMetaDescKeywords && Ke(e.attributes.name).match(/^description|keywords$/))
        return !0;
      if (t.headMetaSocial && (Ke(e.attributes.property).match(/^(og|twitter|fb):/) || // og = opengraph (facebook)
      Ke(e.attributes.name).match(/^(og|twitter):/) || Ke(e.attributes.name) === "pinterest"))
        return !0;
      if (t.headMetaRobots && (Ke(e.attributes.name) === "robots" || Ke(e.attributes.name) === "googlebot" || Ke(e.attributes.name) === "bingbot"))
        return !0;
      if (t.headMetaHttpEquiv && e.attributes["http-equiv"] !== void 0)
        return !0;
      if (t.headMetaAuthorship && (Ke(e.attributes.name) === "author" || Ke(e.attributes.name) === "generator" || Ke(e.attributes.name) === "framework" || Ke(e.attributes.name) === "publisher" || Ke(e.attributes.name) === "progid" || Ke(e.attributes.property).match(/^article:/) || Ke(e.attributes.property).match(/^product:/)))
        return !0;
      if (t.headMetaVerification && (Ke(e.attributes.name) === "google-site-verification" || Ke(e.attributes.name) === "yandex-verification" || Ke(e.attributes.name) === "csrf-token" || Ke(e.attributes.name) === "p:domain_verify" || Ke(e.attributes.name) === "verify-v1" || Ke(e.attributes.name) === "verification" || Ke(e.attributes.name) === "shopify-checkout-api-token"))
        return !0;
    }
  }
  return !1;
}
function Dn(e, t) {
  const {
    doc: r,
    mirror: n,
    blockClass: i,
    blockSelector: s,
    maskTextClass: o,
    maskTextSelector: c,
    skipChild: l = !1,
    inlineStylesheet: d = !0,
    maskInputOptions: a = {},
    maskTextFn: h,
    maskInputFn: u,
    slimDOMOptions: p,
    dataURLOptions: g = {},
    inlineImages: f = !1,
    recordCanvas: y = !1,
    onSerialize: M,
    onIframeLoad: v,
    iframeLoadTimeout: w = 5e3,
    onStylesheetLoad: L,
    stylesheetLoadTimeout: E = 5e3,
    keepIframeSrcFn: S = () => !1,
    newlyAddedElement: T = !1,
    cssCaptured: P = !1
  } = t;
  let { needsMask: D } = t, { preserveWhiteSpace: z = !0 } = t;
  D || (D = Bp(
    e,
    o,
    c,
    D === void 0
  ));
  const re = iv(e, {
    doc: r,
    mirror: n,
    blockClass: i,
    blockSelector: s,
    needsMask: D,
    inlineStylesheet: d,
    maskInputOptions: a,
    maskTextFn: h,
    maskInputFn: u,
    dataURLOptions: g,
    inlineImages: f,
    recordCanvas: y,
    keepIframeSrcFn: S,
    newlyAddedElement: T,
    cssCaptured: P
  });
  if (!re)
    return console.warn(e, "not serialized"), null;
  let G;
  n.hasNode(e) ? G = n.getId(e) : lv(re, p) || !z && re.type === ct.Text && !re.textContent.replace(/^\s+|\s+$/gm, "").length ? G = gi : G = Dp();
  const _ = Object.assign(re, { id: G });
  if (n.add(e, _), G === gi)
    return null;
  M && M(e);
  let qe = !l;
  if (_.type === ct.Element) {
    qe = qe && !_.needBlock, delete _.needBlock;
    const ve = xt.shadowRoot(e);
    ve && di(ve) && (_.isShadowHost = !0);
  }
  if ((_.type === ct.Document || _.type === ct.Element) && qe) {
    p.headWhitespace && _.type === ct.Element && _.tagName === "head" && (z = !1);
    const ve = {
      doc: r,
      mirror: n,
      blockClass: i,
      blockSelector: s,
      needsMask: D,
      maskTextClass: o,
      maskTextSelector: c,
      skipChild: l,
      inlineStylesheet: d,
      maskInputOptions: a,
      maskTextFn: h,
      maskInputFn: u,
      slimDOMOptions: p,
      dataURLOptions: g,
      inlineImages: f,
      recordCanvas: y,
      preserveWhiteSpace: z,
      onSerialize: M,
      onIframeLoad: v,
      iframeLoadTimeout: w,
      onStylesheetLoad: L,
      stylesheetLoadTimeout: E,
      keepIframeSrcFn: S,
      cssCaptured: !1
    };
    if (!(_.type === ct.Element && _.tagName === "textarea" && _.attributes.value !== void 0)) {
      _.type === ct.Element && _.attributes._cssText !== void 0 && typeof _.attributes._cssText == "string" && (ve.cssCaptured = !0);
      for (const Pe of Array.from(xt.childNodes(e))) {
        const We = Dn(Pe, ve);
        We && _.childNodes.push(We);
      }
    }
    let ye = null;
    if (Np(e) && (ye = xt.shadowRoot(e)))
      for (const Pe of Array.from(xt.childNodes(ye))) {
        const We = Dn(Pe, ve);
        We && (di(ye) && (We.isShadow = !0), _.childNodes.push(We));
      }
  }
  const Xe = xt.parentNode(e);
  return Xe && ui(Xe) && di(Xe) && (_.isShadow = !0), _.type === ct.Element && _.tagName === "iframe" && rv(
    e,
    () => {
      const ve = e.contentDocument;
      if (ve && v) {
        const ye = Dn(ve, {
          doc: ve,
          mirror: n,
          blockClass: i,
          blockSelector: s,
          needsMask: D,
          maskTextClass: o,
          maskTextSelector: c,
          skipChild: !1,
          inlineStylesheet: d,
          maskInputOptions: a,
          maskTextFn: h,
          maskInputFn: u,
          slimDOMOptions: p,
          dataURLOptions: g,
          inlineImages: f,
          recordCanvas: y,
          preserveWhiteSpace: z,
          onSerialize: M,
          onIframeLoad: v,
          iframeLoadTimeout: w,
          onStylesheetLoad: L,
          stylesheetLoadTimeout: E,
          keepIframeSrcFn: S
        });
        ye && v(
          e,
          ye
        );
      }
    },
    w
  ), _.type === ct.Element && _.tagName === "link" && typeof _.attributes.rel == "string" && (_.attributes.rel === "stylesheet" || _.attributes.rel === "preload" && typeof _.attributes.href == "string" && $p(_.attributes.href) === "css") && nv(
    e,
    () => {
      if (L) {
        const ve = Dn(e, {
          doc: r,
          mirror: n,
          blockClass: i,
          blockSelector: s,
          needsMask: D,
          maskTextClass: o,
          maskTextSelector: c,
          skipChild: !1,
          inlineStylesheet: d,
          maskInputOptions: a,
          maskTextFn: h,
          maskInputFn: u,
          slimDOMOptions: p,
          dataURLOptions: g,
          inlineImages: f,
          recordCanvas: y,
          preserveWhiteSpace: z,
          onSerialize: M,
          onIframeLoad: v,
          iframeLoadTimeout: w,
          onStylesheetLoad: L,
          stylesheetLoadTimeout: E,
          keepIframeSrcFn: S
        });
        ve && L(
          e,
          ve
        );
      }
    },
    E
  ), _;
}
function cv(e, t) {
  const {
    mirror: r = new zp(),
    blockClass: n = "rr-block",
    blockSelector: i = null,
    maskTextClass: s = "rr-mask",
    maskTextSelector: o = null,
    inlineStylesheet: c = !0,
    inlineImages: l = !1,
    recordCanvas: d = !1,
    maskAllInputs: a = !1,
    maskTextFn: h,
    maskInputFn: u,
    slimDOM: p = !1,
    dataURLOptions: g,
    preserveWhiteSpace: f,
    onSerialize: y,
    onIframeLoad: M,
    iframeLoadTimeout: v,
    onStylesheetLoad: w,
    stylesheetLoadTimeout: L,
    keepIframeSrcFn: E = () => !1
  } = t, S = a === !0 ? {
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
  } : a, T = qp(p);
  return Dn(e, {
    doc: e,
    mirror: r,
    blockClass: n,
    blockSelector: i,
    maskTextClass: s,
    maskTextSelector: o,
    skipChild: !1,
    inlineStylesheet: c,
    maskInputOptions: S,
    maskTextFn: h,
    maskInputFn: u,
    slimDOMOptions: T,
    dataURLOptions: g,
    inlineImages: l,
    recordCanvas: d,
    preserveWhiteSpace: f,
    onSerialize: y,
    onIframeLoad: M,
    iframeLoadTimeout: v,
    onStylesheetLoad: w,
    stylesheetLoadTimeout: L,
    keepIframeSrcFn: E,
    newlyAddedElement: !1
  });
}
function uv(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function dv(e) {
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
var Vi = { exports: {} }, vu;
function pv() {
  if (vu) return Vi.exports;
  vu = 1;
  var e = String, t = function() {
    return { isColorSupported: !1, reset: e, bold: e, dim: e, italic: e, underline: e, inverse: e, hidden: e, strikethrough: e, black: e, red: e, green: e, yellow: e, blue: e, magenta: e, cyan: e, white: e, gray: e, bgBlack: e, bgRed: e, bgGreen: e, bgYellow: e, bgBlue: e, bgMagenta: e, bgCyan: e, bgWhite: e };
  };
  return Vi.exports = t(), Vi.exports.createColors = t, Vi.exports;
}
const hv = {}, fv = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: hv
}, Symbol.toStringTag, { value: "Module" })), ar = /* @__PURE__ */ dv(fv);
var Ro, wu;
function rl() {
  if (wu) return Ro;
  wu = 1;
  let e = /* @__PURE__ */ pv(), t = ar;
  class r extends Error {
    constructor(i, s, o, c, l, d) {
      super(i), this.name = "CssSyntaxError", this.reason = i, l && (this.file = l), c && (this.source = c), d && (this.plugin = d), typeof s < "u" && typeof o < "u" && (typeof s == "number" ? (this.line = s, this.column = o) : (this.line = s.line, this.column = s.column, this.endLine = o.line, this.endColumn = o.column)), this.setMessage(), Error.captureStackTrace && Error.captureStackTrace(this, r);
    }
    setMessage() {
      this.message = this.plugin ? this.plugin + ": " : "", this.message += this.file ? this.file : "<css input>", typeof this.line < "u" && (this.message += ":" + this.line + ":" + this.column), this.message += ": " + this.reason;
    }
    showSourceCode(i) {
      if (!this.source) return "";
      let s = this.source;
      i == null && (i = e.isColorSupported), t && i && (s = t(s));
      let o = s.split(/\r?\n/), c = Math.max(this.line - 3, 0), l = Math.min(this.line + 2, o.length), d = String(l).length, a, h;
      if (i) {
        let { bold: u, gray: p, red: g } = e.createColors(!0);
        a = (f) => u(g(f)), h = (f) => p(f);
      } else
        a = h = (u) => u;
      return o.slice(c, l).map((u, p) => {
        let g = c + 1 + p, f = " " + (" " + g).slice(-d) + " | ";
        if (g === this.line) {
          let y = h(f.replace(/\d/g, " ")) + u.slice(0, this.column - 1).replace(/[^\t]/g, " ");
          return a(">") + h(f) + u + `
 ` + y + a("^");
        }
        return " " + h(f) + u;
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
  return Ro = r, r.default = r, Ro;
}
var Ki = {}, xu;
function nl() {
  return xu || (xu = 1, Ki.isClean = Symbol("isClean"), Ki.my = Symbol("my")), Ki;
}
var To, Su;
function Wp() {
  if (Su) return To;
  Su = 1;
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
    atrule(i, s) {
      let o = "@" + i.name, c = i.params ? this.rawValue(i, "params") : "";
      if (typeof i.raws.afterName < "u" ? o += i.raws.afterName : c && (o += " "), i.nodes)
        this.block(i, o + c);
      else {
        let l = (i.raws.between || "") + (s ? ";" : "");
        this.builder(o + c + l, i);
      }
    }
    beforeAfter(i, s) {
      let o;
      i.type === "decl" ? o = this.raw(i, null, "beforeDecl") : i.type === "comment" ? o = this.raw(i, null, "beforeComment") : s === "before" ? o = this.raw(i, null, "beforeRule") : o = this.raw(i, null, "beforeClose");
      let c = i.parent, l = 0;
      for (; c && c.type !== "root"; )
        l += 1, c = c.parent;
      if (o.includes(`
`)) {
        let d = this.raw(i, null, "indent");
        if (d.length)
          for (let a = 0; a < l; a++) o += d;
      }
      return o;
    }
    block(i, s) {
      let o = this.raw(i, "between", "beforeOpen");
      this.builder(s + o + "{", i, "start");
      let c;
      i.nodes && i.nodes.length ? (this.body(i), c = this.raw(i, "after")) : c = this.raw(i, "after", "emptyBody"), c && this.builder(c), this.builder("}", i, "end");
    }
    body(i) {
      let s = i.nodes.length - 1;
      for (; s > 0 && i.nodes[s].type === "comment"; )
        s -= 1;
      let o = this.raw(i, "semicolon");
      for (let c = 0; c < i.nodes.length; c++) {
        let l = i.nodes[c], d = this.raw(l, "before");
        d && this.builder(d), this.stringify(l, s !== c || o);
      }
    }
    comment(i) {
      let s = this.raw(i, "left", "commentLeft"), o = this.raw(i, "right", "commentRight");
      this.builder("/*" + s + i.text + o + "*/", i);
    }
    decl(i, s) {
      let o = this.raw(i, "between", "colon"), c = i.prop + o + this.rawValue(i, "value");
      i.important && (c += i.raws.important || " !important"), s && (c += ";"), this.builder(c, i);
    }
    document(i) {
      this.body(i);
    }
    raw(i, s, o) {
      let c;
      if (o || (o = s), s && (c = i.raws[s], typeof c < "u"))
        return c;
      let l = i.parent;
      if (o === "before" && (!l || l.type === "root" && l.first === i || l && l.type === "document"))
        return "";
      if (!l) return e[o];
      let d = i.root();
      if (d.rawCache || (d.rawCache = {}), typeof d.rawCache[o] < "u")
        return d.rawCache[o];
      if (o === "before" || o === "after")
        return this.beforeAfter(i, o);
      {
        let a = "raw" + t(o);
        this[a] ? c = this[a](d, i) : d.walk((h) => {
          if (c = h.raws[s], typeof c < "u") return !1;
        });
      }
      return typeof c > "u" && (c = e[o]), d.rawCache[o] = c, c;
    }
    rawBeforeClose(i) {
      let s;
      return i.walk((o) => {
        if (o.nodes && o.nodes.length > 0 && typeof o.raws.after < "u")
          return s = o.raws.after, s.includes(`
`) && (s = s.replace(/[^\n]+$/, "")), !1;
      }), s && (s = s.replace(/\S/g, "")), s;
    }
    rawBeforeComment(i, s) {
      let o;
      return i.walkComments((c) => {
        if (typeof c.raws.before < "u")
          return o = c.raws.before, o.includes(`
`) && (o = o.replace(/[^\n]+$/, "")), !1;
      }), typeof o > "u" ? o = this.raw(s, null, "beforeDecl") : o && (o = o.replace(/\S/g, "")), o;
    }
    rawBeforeDecl(i, s) {
      let o;
      return i.walkDecls((c) => {
        if (typeof c.raws.before < "u")
          return o = c.raws.before, o.includes(`
`) && (o = o.replace(/[^\n]+$/, "")), !1;
      }), typeof o > "u" ? o = this.raw(s, null, "beforeRule") : o && (o = o.replace(/\S/g, "")), o;
    }
    rawBeforeOpen(i) {
      let s;
      return i.walk((o) => {
        if (o.type !== "decl" && (s = o.raws.between, typeof s < "u"))
          return !1;
      }), s;
    }
    rawBeforeRule(i) {
      let s;
      return i.walk((o) => {
        if (o.nodes && (o.parent !== i || i.first !== o) && typeof o.raws.before < "u")
          return s = o.raws.before, s.includes(`
`) && (s = s.replace(/[^\n]+$/, "")), !1;
      }), s && (s = s.replace(/\S/g, "")), s;
    }
    rawColon(i) {
      let s;
      return i.walkDecls((o) => {
        if (typeof o.raws.between < "u")
          return s = o.raws.between.replace(/[^\s:]/g, ""), !1;
      }), s;
    }
    rawEmptyBody(i) {
      let s;
      return i.walk((o) => {
        if (o.nodes && o.nodes.length === 0 && (s = o.raws.after, typeof s < "u"))
          return !1;
      }), s;
    }
    rawIndent(i) {
      if (i.raws.indent) return i.raws.indent;
      let s;
      return i.walk((o) => {
        let c = o.parent;
        if (c && c !== i && c.parent && c.parent === i && typeof o.raws.before < "u") {
          let l = o.raws.before.split(`
`);
          return s = l[l.length - 1], s = s.replace(/\S/g, ""), !1;
        }
      }), s;
    }
    rawSemicolon(i) {
      let s;
      return i.walk((o) => {
        if (o.nodes && o.nodes.length && o.last.type === "decl" && (s = o.raws.semicolon, typeof s < "u"))
          return !1;
      }), s;
    }
    rawValue(i, s) {
      let o = i[s], c = i.raws[s];
      return c && c.value === o ? c.raw : o;
    }
    root(i) {
      this.body(i), i.raws.after && this.builder(i.raws.after);
    }
    rule(i) {
      this.block(i, this.rawValue(i, "selector")), i.raws.ownSemicolon && this.builder(i.raws.ownSemicolon, i, "end");
    }
    stringify(i, s) {
      if (!this[i.type])
        throw new Error(
          "Unknown AST node type " + i.type + ". Maybe you need to change PostCSS stringifier."
        );
      this[i.type](i, s);
    }
  }
  return To = r, r.default = r, To;
}
var Ao, Eu;
function Ss() {
  if (Eu) return Ao;
  Eu = 1;
  let e = Wp();
  function t(r, n) {
    new e(n).stringify(r);
  }
  return Ao = t, t.default = t, Ao;
}
var Lo, Cu;
function Es() {
  if (Cu) return Lo;
  Cu = 1;
  let { isClean: e, my: t } = nl(), r = rl(), n = Wp(), i = Ss();
  function s(c, l) {
    let d = new c.constructor();
    for (let a in c) {
      if (!Object.prototype.hasOwnProperty.call(c, a) || a === "proxyCache") continue;
      let h = c[a], u = typeof h;
      a === "parent" && u === "object" ? l && (d[a] = l) : a === "source" ? d[a] = h : Array.isArray(h) ? d[a] = h.map((p) => s(p, d)) : (u === "object" && h !== null && (h = s(h)), d[a] = h);
    }
    return d;
  }
  class o {
    constructor(l = {}) {
      this.raws = {}, this[e] = !1, this[t] = !0;
      for (let d in l)
        if (d === "nodes") {
          this.nodes = [];
          for (let a of l[d])
            typeof a.clone == "function" ? this.append(a.clone()) : this.append(a);
        } else
          this[d] = l[d];
    }
    addToError(l) {
      if (l.postcssNode = this, l.stack && this.source && /\n\s{4}at /.test(l.stack)) {
        let d = this.source;
        l.stack = l.stack.replace(
          /\n\s{4}at /,
          `$&${d.input.from}:${d.start.line}:${d.start.column}$&`
        );
      }
      return l;
    }
    after(l) {
      return this.parent.insertAfter(this, l), this;
    }
    assign(l = {}) {
      for (let d in l)
        this[d] = l[d];
      return this;
    }
    before(l) {
      return this.parent.insertBefore(this, l), this;
    }
    cleanRaws(l) {
      delete this.raws.before, delete this.raws.after, l || delete this.raws.between;
    }
    clone(l = {}) {
      let d = s(this);
      for (let a in l)
        d[a] = l[a];
      return d;
    }
    cloneAfter(l = {}) {
      let d = this.clone(l);
      return this.parent.insertAfter(this, d), d;
    }
    cloneBefore(l = {}) {
      let d = this.clone(l);
      return this.parent.insertBefore(this, d), d;
    }
    error(l, d = {}) {
      if (this.source) {
        let { end: a, start: h } = this.rangeBy(d);
        return this.source.input.error(
          l,
          { column: h.column, line: h.line },
          { column: a.column, line: a.line },
          d
        );
      }
      return new r(l);
    }
    getProxyProcessor() {
      return {
        get(l, d) {
          return d === "proxyOf" ? l : d === "root" ? () => l.root().toProxy() : l[d];
        },
        set(l, d, a) {
          return l[d] === a || (l[d] = a, (d === "prop" || d === "value" || d === "name" || d === "params" || d === "important" || /* c8 ignore next */
          d === "text") && l.markDirty()), !0;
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
    positionBy(l, d) {
      let a = this.source.start;
      if (l.index)
        a = this.positionInside(l.index, d);
      else if (l.word) {
        d = this.toString();
        let h = d.indexOf(l.word);
        h !== -1 && (a = this.positionInside(h, d));
      }
      return a;
    }
    positionInside(l, d) {
      let a = d || this.toString(), h = this.source.start.column, u = this.source.start.line;
      for (let p = 0; p < l; p++)
        a[p] === `
` ? (h = 1, u += 1) : h += 1;
      return { column: h, line: u };
    }
    prev() {
      if (!this.parent) return;
      let l = this.parent.index(this);
      return this.parent.nodes[l - 1];
    }
    rangeBy(l) {
      let d = {
        column: this.source.start.column,
        line: this.source.start.line
      }, a = this.source.end ? {
        column: this.source.end.column + 1,
        line: this.source.end.line
      } : {
        column: d.column + 1,
        line: d.line
      };
      if (l.word) {
        let h = this.toString(), u = h.indexOf(l.word);
        u !== -1 && (d = this.positionInside(u, h), a = this.positionInside(u + l.word.length, h));
      } else
        l.start ? d = {
          column: l.start.column,
          line: l.start.line
        } : l.index && (d = this.positionInside(l.index)), l.end ? a = {
          column: l.end.column,
          line: l.end.line
        } : typeof l.endIndex == "number" ? a = this.positionInside(l.endIndex) : l.index && (a = this.positionInside(l.index + 1));
      return (a.line < d.line || a.line === d.line && a.column <= d.column) && (a = { column: d.column + 1, line: d.line }), { end: a, start: d };
    }
    raw(l, d) {
      return new n().raw(this, l, d);
    }
    remove() {
      return this.parent && this.parent.removeChild(this), this.parent = void 0, this;
    }
    replaceWith(...l) {
      if (this.parent) {
        let d = this, a = !1;
        for (let h of l)
          h === this ? a = !0 : a ? (this.parent.insertAfter(d, h), d = h) : this.parent.insertBefore(d, h);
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
    toJSON(l, d) {
      let a = {}, h = d == null;
      d = d || /* @__PURE__ */ new Map();
      let u = 0;
      for (let p in this) {
        if (!Object.prototype.hasOwnProperty.call(this, p) || p === "parent" || p === "proxyCache") continue;
        let g = this[p];
        if (Array.isArray(g))
          a[p] = g.map((f) => typeof f == "object" && f.toJSON ? f.toJSON(null, d) : f);
        else if (typeof g == "object" && g.toJSON)
          a[p] = g.toJSON(null, d);
        else if (p === "source") {
          let f = d.get(g.input);
          f == null && (f = u, d.set(g.input, u), u++), a[p] = {
            end: g.end,
            inputId: f,
            start: g.start
          };
        } else
          a[p] = g;
      }
      return h && (a.inputs = [...d.keys()].map((p) => p.toJSON())), a;
    }
    toProxy() {
      return this.proxyCache || (this.proxyCache = new Proxy(this, this.getProxyProcessor())), this.proxyCache;
    }
    toString(l = i) {
      l.stringify && (l = l.stringify);
      let d = "";
      return l(this, (a) => {
        d += a;
      }), d;
    }
    warn(l, d, a) {
      let h = { node: this };
      for (let u in a) h[u] = a[u];
      return l.warn(d, h);
    }
    get proxyOf() {
      return this;
    }
  }
  return Lo = o, o.default = o, Lo;
}
var _o, Mu;
function Cs() {
  if (Mu) return _o;
  Mu = 1;
  let e = Es();
  class t extends e {
    constructor(n) {
      n && typeof n.value < "u" && typeof n.value != "string" && (n = { ...n, value: String(n.value) }), super(n), this.type = "decl";
    }
    get variable() {
      return this.prop.startsWith("--") || this.prop[0] === "$";
    }
  }
  return _o = t, t.default = t, _o;
}
var Io, Ru;
function mv() {
  if (Ru) return Io;
  Ru = 1;
  let e = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";
  return Io = { nanoid: (n = 21) => {
    let i = "", s = n;
    for (; s--; )
      i += e[Math.random() * 64 | 0];
    return i;
  }, customAlphabet: (n, i = 21) => (s = i) => {
    let o = "", c = s;
    for (; c--; )
      o += n[Math.random() * n.length | 0];
    return o;
  } }, Io;
}
var Oo, Tu;
function Hp() {
  if (Tu) return Oo;
  Tu = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = ar, { existsSync: r, readFileSync: n } = ar, { dirname: i, join: s } = ar;
  function o(l) {
    return Buffer ? Buffer.from(l, "base64").toString() : window.atob(l);
  }
  class c {
    constructor(d, a) {
      if (a.map === !1) return;
      this.loadAnnotation(d), this.inline = this.startWith(this.annotation, "data:");
      let h = a.map ? a.map.prev : void 0, u = this.loadMap(a.from, h);
      !this.mapFile && a.from && (this.mapFile = a.from), this.mapFile && (this.root = i(this.mapFile)), u && (this.text = u);
    }
    consumer() {
      return this.consumerCache || (this.consumerCache = new e(this.text)), this.consumerCache;
    }
    decodeInline(d) {
      let a = /^data:application\/json;charset=utf-?8;base64,/, h = /^data:application\/json;base64,/, u = /^data:application\/json;charset=utf-?8,/, p = /^data:application\/json,/;
      if (u.test(d) || p.test(d))
        return decodeURIComponent(d.substr(RegExp.lastMatch.length));
      if (a.test(d) || h.test(d))
        return o(d.substr(RegExp.lastMatch.length));
      let g = d.match(/data:application\/json;([^,]+),/)[1];
      throw new Error("Unsupported source map encoding " + g);
    }
    getAnnotationURL(d) {
      return d.replace(/^\/\*\s*# sourceMappingURL=/, "").trim();
    }
    isMap(d) {
      return typeof d != "object" ? !1 : typeof d.mappings == "string" || typeof d._mappings == "string" || Array.isArray(d.sections);
    }
    loadAnnotation(d) {
      let a = d.match(/\/\*\s*# sourceMappingURL=/gm);
      if (!a) return;
      let h = d.lastIndexOf(a.pop()), u = d.indexOf("*/", h);
      h > -1 && u > -1 && (this.annotation = this.getAnnotationURL(d.substring(h, u)));
    }
    loadFile(d) {
      if (this.root = i(d), r(d))
        return this.mapFile = d, n(d, "utf-8").toString().trim();
    }
    loadMap(d, a) {
      if (a === !1) return !1;
      if (a) {
        if (typeof a == "string")
          return a;
        if (typeof a == "function") {
          let h = a(d);
          if (h) {
            let u = this.loadFile(h);
            if (!u)
              throw new Error(
                "Unable to load previous source map: " + h.toString()
              );
            return u;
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
          return d && (h = s(i(d), h)), this.loadFile(h);
        }
      }
    }
    startWith(d, a) {
      return d ? d.substr(0, a.length) === a : !1;
    }
    withContent() {
      return !!(this.consumer().sourcesContent && this.consumer().sourcesContent.length > 0);
    }
  }
  return Oo = c, c.default = c, Oo;
}
var No, Au;
function Ms() {
  if (Au) return No;
  Au = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = ar, { fileURLToPath: r, pathToFileURL: n } = ar, { isAbsolute: i, resolve: s } = ar, { nanoid: o } = /* @__PURE__ */ mv(), c = ar, l = rl(), d = Hp(), a = Symbol("fromOffsetCache"), h = !!(e && t), u = !!(s && i);
  class p {
    constructor(f, y = {}) {
      if (f === null || typeof f > "u" || typeof f == "object" && !f.toString)
        throw new Error(`PostCSS received ${f} instead of CSS string`);
      if (this.css = f.toString(), this.css[0] === "\uFEFF" || this.css[0] === "￾" ? (this.hasBOM = !0, this.css = this.css.slice(1)) : this.hasBOM = !1, y.from && (!u || /^\w+:\/\//.test(y.from) || i(y.from) ? this.file = y.from : this.file = s(y.from)), u && h) {
        let M = new d(this.css, y);
        if (M.text) {
          this.map = M;
          let v = M.consumer().file;
          !this.file && v && (this.file = this.mapResolve(v));
        }
      }
      this.file || (this.id = "<input css " + o(6) + ">"), this.map && (this.map.file = this.from);
    }
    error(f, y, M, v = {}) {
      let w, L, E;
      if (y && typeof y == "object") {
        let T = y, P = M;
        if (typeof T.offset == "number") {
          let D = this.fromOffset(T.offset);
          y = D.line, M = D.col;
        } else
          y = T.line, M = T.column;
        if (typeof P.offset == "number") {
          let D = this.fromOffset(P.offset);
          L = D.line, E = D.col;
        } else
          L = P.line, E = P.column;
      } else if (!M) {
        let T = this.fromOffset(y);
        y = T.line, M = T.col;
      }
      let S = this.origin(y, M, L, E);
      return S ? w = new l(
        f,
        S.endLine === void 0 ? S.line : { column: S.column, line: S.line },
        S.endLine === void 0 ? S.column : { column: S.endColumn, line: S.endLine },
        S.source,
        S.file,
        v.plugin
      ) : w = new l(
        f,
        L === void 0 ? y : { column: M, line: y },
        L === void 0 ? M : { column: E, line: L },
        this.css,
        this.file,
        v.plugin
      ), w.input = { column: M, endColumn: E, endLine: L, line: y, source: this.css }, this.file && (n && (w.input.url = n(this.file).toString()), w.input.file = this.file), w;
    }
    fromOffset(f) {
      let y, M;
      if (this[a])
        M = this[a];
      else {
        let w = this.css.split(`
`);
        M = new Array(w.length);
        let L = 0;
        for (let E = 0, S = w.length; E < S; E++)
          M[E] = L, L += w[E].length + 1;
        this[a] = M;
      }
      y = M[M.length - 1];
      let v = 0;
      if (f >= y)
        v = M.length - 1;
      else {
        let w = M.length - 2, L;
        for (; v < w; )
          if (L = v + (w - v >> 1), f < M[L])
            w = L - 1;
          else if (f >= M[L + 1])
            v = L + 1;
          else {
            v = L;
            break;
          }
      }
      return {
        col: f - M[v] + 1,
        line: v + 1
      };
    }
    mapResolve(f) {
      return /^\w+:\/\//.test(f) ? f : s(this.map.consumer().sourceRoot || this.map.root || ".", f);
    }
    origin(f, y, M, v) {
      if (!this.map) return !1;
      let w = this.map.consumer(), L = w.originalPositionFor({ column: y, line: f });
      if (!L.source) return !1;
      let E;
      typeof M == "number" && (E = w.originalPositionFor({ column: v, line: M }));
      let S;
      i(L.source) ? S = n(L.source) : S = new URL(
        L.source,
        this.map.consumer().sourceRoot || n(this.map.mapFile)
      );
      let T = {
        column: L.column,
        endColumn: E && E.column,
        endLine: E && E.line,
        line: L.line,
        url: S.toString()
      };
      if (S.protocol === "file:")
        if (r)
          T.file = r(S);
        else
          throw new Error("file: protocol is not available in this PostCSS build");
      let P = w.sourceContentFor(L.source);
      return P && (T.source = P), T;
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
  return No = p, p.default = p, c && c.registerInput && c.registerInput(p), No;
}
var Po, Lu;
function jp() {
  if (Lu) return Po;
  Lu = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = ar, { dirname: r, relative: n, resolve: i, sep: s } = ar, { pathToFileURL: o } = ar, c = Ms(), l = !!(e && t), d = !!(r && i && n && s);
  class a {
    constructor(u, p, g, f) {
      this.stringify = u, this.mapOpts = g.map || {}, this.root = p, this.opts = g, this.css = f, this.originalCSS = f, this.usesFileUrls = !this.mapOpts.from && this.mapOpts.absolute, this.memoizedFileURLs = /* @__PURE__ */ new Map(), this.memoizedPaths = /* @__PURE__ */ new Map(), this.memoizedURLs = /* @__PURE__ */ new Map();
    }
    addAnnotation() {
      let u;
      this.isInline() ? u = "data:application/json;base64," + this.toBase64(this.map.toString()) : typeof this.mapOpts.annotation == "string" ? u = this.mapOpts.annotation : typeof this.mapOpts.annotation == "function" ? u = this.mapOpts.annotation(this.opts.to, this.root) : u = this.outputFile() + ".map";
      let p = `
`;
      this.css.includes(`\r
`) && (p = `\r
`), this.css += p + "/*# sourceMappingURL=" + u + " */";
    }
    applyPrevMaps() {
      for (let u of this.previous()) {
        let p = this.toUrl(this.path(u.file)), g = u.root || r(u.file), f;
        this.mapOpts.sourcesContent === !1 ? (f = new e(u.text), f.sourcesContent && (f.sourcesContent = null)) : f = u.consumer(), this.map.applySourceMap(f, p, this.toUrl(this.path(g)));
      }
    }
    clearAnnotation() {
      if (this.mapOpts.annotation !== !1)
        if (this.root) {
          let u;
          for (let p = this.root.nodes.length - 1; p >= 0; p--)
            u = this.root.nodes[p], u.type === "comment" && u.text.indexOf("# sourceMappingURL=") === 0 && this.root.removeChild(p);
        } else this.css && (this.css = this.css.replace(/\n*?\/\*#[\S\s]*?\*\/$/gm, ""));
    }
    generate() {
      if (this.clearAnnotation(), d && l && this.isMap())
        return this.generateMap();
      {
        let u = "";
        return this.stringify(this.root, (p) => {
          u += p;
        }), [u];
      }
    }
    generateMap() {
      if (this.root)
        this.generateString();
      else if (this.previous().length === 1) {
        let u = this.previous()[0].consumer();
        u.file = this.outputFile(), this.map = t.fromSourceMap(u, {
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
      let u = 1, p = 1, g = "<no source>", f = {
        generated: { column: 0, line: 0 },
        original: { column: 0, line: 0 },
        source: ""
      }, y, M;
      this.stringify(this.root, (v, w, L) => {
        if (this.css += v, w && L !== "end" && (f.generated.line = u, f.generated.column = p - 1, w.source && w.source.start ? (f.source = this.sourcePath(w), f.original.line = w.source.start.line, f.original.column = w.source.start.column - 1, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, this.map.addMapping(f))), y = v.match(/\n/g), y ? (u += y.length, M = v.lastIndexOf(`
`), p = v.length - M) : p += v.length, w && L !== "start") {
          let E = w.parent || { raws: {} };
          (!(w.type === "decl" || w.type === "atrule" && !w.nodes) || w !== E.last || E.raws.semicolon) && (w.source && w.source.end ? (f.source = this.sourcePath(w), f.original.line = w.source.end.line, f.original.column = w.source.end.column - 1, f.generated.line = u, f.generated.column = p - 2, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, f.generated.line = u, f.generated.column = p - 1, this.map.addMapping(f)));
        }
      });
    }
    isAnnotation() {
      return this.isInline() ? !0 : typeof this.mapOpts.annotation < "u" ? this.mapOpts.annotation : this.previous().length ? this.previous().some((u) => u.annotation) : !0;
    }
    isInline() {
      if (typeof this.mapOpts.inline < "u")
        return this.mapOpts.inline;
      let u = this.mapOpts.annotation;
      return typeof u < "u" && u !== !0 ? !1 : this.previous().length ? this.previous().some((p) => p.inline) : !0;
    }
    isMap() {
      return typeof this.opts.map < "u" ? !!this.opts.map : this.previous().length > 0;
    }
    isSourcesContent() {
      return typeof this.mapOpts.sourcesContent < "u" ? this.mapOpts.sourcesContent : this.previous().length ? this.previous().some((u) => u.withContent()) : !0;
    }
    outputFile() {
      return this.opts.to ? this.path(this.opts.to) : this.opts.from ? this.path(this.opts.from) : "to.css";
    }
    path(u) {
      if (this.mapOpts.absolute || u.charCodeAt(0) === 60 || /^\w+:\/\//.test(u)) return u;
      let p = this.memoizedPaths.get(u);
      if (p) return p;
      let g = this.opts.to ? r(this.opts.to) : ".";
      typeof this.mapOpts.annotation == "string" && (g = r(i(g, this.mapOpts.annotation)));
      let f = n(g, u);
      return this.memoizedPaths.set(u, f), f;
    }
    previous() {
      if (!this.previousMaps)
        if (this.previousMaps = [], this.root)
          this.root.walk((u) => {
            if (u.source && u.source.input.map) {
              let p = u.source.input.map;
              this.previousMaps.includes(p) || this.previousMaps.push(p);
            }
          });
        else {
          let u = new c(this.originalCSS, this.opts);
          u.map && this.previousMaps.push(u.map);
        }
      return this.previousMaps;
    }
    setSourcesContent() {
      let u = {};
      if (this.root)
        this.root.walk((p) => {
          if (p.source) {
            let g = p.source.input.from;
            if (g && !u[g]) {
              u[g] = !0;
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
    sourcePath(u) {
      return this.mapOpts.from ? this.toUrl(this.mapOpts.from) : this.usesFileUrls ? this.toFileUrl(u.source.input.from) : this.toUrl(this.path(u.source.input.from));
    }
    toBase64(u) {
      return Buffer ? Buffer.from(u).toString("base64") : window.btoa(unescape(encodeURIComponent(u)));
    }
    toFileUrl(u) {
      let p = this.memoizedFileURLs.get(u);
      if (p) return p;
      if (o) {
        let g = o(u).toString();
        return this.memoizedFileURLs.set(u, g), g;
      } else
        throw new Error(
          "`map.absolute` option is not available in this PostCSS build"
        );
    }
    toUrl(u) {
      let p = this.memoizedURLs.get(u);
      if (p) return p;
      s === "\\" && (u = u.replace(/\\/g, "/"));
      let g = encodeURI(u).replace(/[#?]/g, encodeURIComponent);
      return this.memoizedURLs.set(u, g), g;
    }
  }
  return Po = a, Po;
}
var zo, _u;
function Rs() {
  if (_u) return zo;
  _u = 1;
  let e = Es();
  class t extends e {
    constructor(n) {
      super(n), this.type = "comment";
    }
  }
  return zo = t, t.default = t, zo;
}
var $o, Iu;
function bn() {
  if (Iu) return $o;
  Iu = 1;
  let { isClean: e, my: t } = nl(), r = Cs(), n = Rs(), i = Es(), s, o, c, l;
  function d(u) {
    return u.map((p) => (p.nodes && (p.nodes = d(p.nodes)), delete p.source, p));
  }
  function a(u) {
    if (u[e] = !1, u.proxyOf.nodes)
      for (let p of u.proxyOf.nodes)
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
            ...f.map((y) => typeof y == "function" ? (M, v) => y(M.toProxy(), v) : y)
          ) : g === "every" || g === "some" ? (f) => p[g](
            (y, ...M) => f(y.toProxy(), ...M)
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
      for (let v of y) this.proxyOf.nodes.splice(f + 1, 0, v);
      let M;
      for (let v in this.indexes)
        M = this.indexes[v], f < M && (this.indexes[v] = M + y.length);
      return this.markDirty(), this;
    }
    insertBefore(p, g) {
      let f = this.index(p), y = f === 0 ? "prepend" : !1, M = this.normalize(g, this.proxyOf.nodes[f], y).reverse();
      f = this.index(p);
      for (let w of M) this.proxyOf.nodes.splice(f, 0, w);
      let v;
      for (let w in this.indexes)
        v = this.indexes[w], f <= v && (this.indexes[w] = v + M.length);
      return this.markDirty(), this;
    }
    normalize(p, g) {
      if (typeof p == "string")
        p = d(s(p).nodes);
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
        p = [new o(p)];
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
        } catch (M) {
          throw g.addToError(M);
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
  return h.registerParse = (u) => {
    s = u;
  }, h.registerRule = (u) => {
    o = u;
  }, h.registerAtRule = (u) => {
    c = u;
  }, h.registerRoot = (u) => {
    l = u;
  }, $o = h, h.default = h, h.rebuild = (u) => {
    u.type === "atrule" ? Object.setPrototypeOf(u, c.prototype) : u.type === "rule" ? Object.setPrototypeOf(u, o.prototype) : u.type === "decl" ? Object.setPrototypeOf(u, r.prototype) : u.type === "comment" ? Object.setPrototypeOf(u, n.prototype) : u.type === "root" && Object.setPrototypeOf(u, l.prototype), u[t] = !0, u.nodes && u.nodes.forEach((p) => {
      h.rebuild(p);
    });
  }, $o;
}
var Do, Ou;
function il() {
  if (Ou) return Do;
  Ou = 1;
  let e = bn(), t, r;
  class n extends e {
    constructor(s) {
      super({ type: "document", ...s }), this.nodes || (this.nodes = []);
    }
    toResult(s = {}) {
      return new t(new r(), this, s).stringify();
    }
  }
  return n.registerLazyResult = (i) => {
    t = i;
  }, n.registerProcessor = (i) => {
    r = i;
  }, Do = n, n.default = n, Do;
}
var Fo, Nu;
function Yp() {
  if (Nu) return Fo;
  Nu = 1;
  let e = {};
  return Fo = function(r) {
    e[r] || (e[r] = !0, typeof console < "u" && console.warn && console.warn(r));
  }, Fo;
}
var Uo, Pu;
function Vp() {
  if (Pu) return Uo;
  Pu = 1;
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
  return Uo = e, e.default = e, Uo;
}
var Bo, zu;
function sl() {
  if (zu) return Bo;
  zu = 1;
  let e = Vp();
  class t {
    constructor(n, i, s) {
      this.processor = n, this.messages = [], this.root = i, this.opts = s, this.css = void 0, this.map = void 0;
    }
    toString() {
      return this.css;
    }
    warn(n, i = {}) {
      i.plugin || this.lastPlugin && this.lastPlugin.postcssPlugin && (i.plugin = this.lastPlugin.postcssPlugin);
      let s = new e(n, i);
      return this.messages.push(s), s;
    }
    warnings() {
      return this.messages.filter((n) => n.type === "warning");
    }
    get content() {
      return this.css;
    }
  }
  return Bo = t, t.default = t, Bo;
}
var qo, $u;
function gv() {
  if ($u) return qo;
  $u = 1;
  const e = 39, t = 34, r = 92, n = 47, i = 10, s = 32, o = 12, c = 9, l = 13, d = 91, a = 93, h = 40, u = 41, p = 123, g = 125, f = 59, y = 42, M = 58, v = 64, w = /[\t\n\f\r "#'()/;[\\\]{}]/g, L = /[\t\n\f\r !"#'():;@[\\\]{}]|\/(?=\*)/g, E = /.[\r\n"'(/\\]/, S = /[\da-f]/i;
  return qo = function(P, D = {}) {
    let z = P.css.valueOf(), re = D.ignoreErrors, G, _, qe, Xe, ve, ye, Pe, We, Ue, me, tt = z.length, U = 0, te = [], ae = [];
    function ie() {
      return U;
    }
    function be(oe) {
      throw P.error("Unclosed " + oe, U);
    }
    function Ce() {
      return ae.length === 0 && U >= tt;
    }
    function le(oe) {
      if (ae.length) return ae.pop();
      if (U >= tt) return;
      let ze = oe ? oe.ignoreUnclosed : !1;
      switch (G = z.charCodeAt(U), G) {
        case i:
        case s:
        case c:
        case l:
        case o: {
          _ = U;
          do
            _ += 1, G = z.charCodeAt(_);
          while (G === s || G === i || G === c || G === l || G === o);
          me = ["space", z.slice(U, _)], U = _ - 1;
          break;
        }
        case d:
        case a:
        case p:
        case g:
        case M:
        case f:
        case u: {
          let Se = String.fromCharCode(G);
          me = [Se, Se, U];
          break;
        }
        case h: {
          if (We = te.length ? te.pop()[1] : "", Ue = z.charCodeAt(U + 1), We === "url" && Ue !== e && Ue !== t && Ue !== s && Ue !== i && Ue !== c && Ue !== o && Ue !== l) {
            _ = U;
            do {
              if (ye = !1, _ = z.indexOf(")", _ + 1), _ === -1)
                if (re || ze) {
                  _ = U;
                  break;
                } else
                  be("bracket");
              for (Pe = _; z.charCodeAt(Pe - 1) === r; )
                Pe -= 1, ye = !ye;
            } while (ye);
            me = ["brackets", z.slice(U, _ + 1), U, _], U = _;
          } else
            _ = z.indexOf(")", U + 1), Xe = z.slice(U, _ + 1), _ === -1 || E.test(Xe) ? me = ["(", "(", U] : (me = ["brackets", Xe, U, _], U = _);
          break;
        }
        case e:
        case t: {
          qe = G === e ? "'" : '"', _ = U;
          do {
            if (ye = !1, _ = z.indexOf(qe, _ + 1), _ === -1)
              if (re || ze) {
                _ = U + 1;
                break;
              } else
                be("string");
            for (Pe = _; z.charCodeAt(Pe - 1) === r; )
              Pe -= 1, ye = !ye;
          } while (ye);
          me = ["string", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        case v: {
          w.lastIndex = U + 1, w.test(z), w.lastIndex === 0 ? _ = z.length - 1 : _ = w.lastIndex - 2, me = ["at-word", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        case r: {
          for (_ = U, ve = !0; z.charCodeAt(_ + 1) === r; )
            _ += 1, ve = !ve;
          if (G = z.charCodeAt(_ + 1), ve && G !== n && G !== s && G !== i && G !== c && G !== l && G !== o && (_ += 1, S.test(z.charAt(_)))) {
            for (; S.test(z.charAt(_ + 1)); )
              _ += 1;
            z.charCodeAt(_ + 1) === s && (_ += 1);
          }
          me = ["word", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        default: {
          G === n && z.charCodeAt(U + 1) === y ? (_ = z.indexOf("*/", U + 2) + 1, _ === 0 && (re || ze ? _ = z.length : be("comment")), me = ["comment", z.slice(U, _ + 1), U, _], U = _) : (L.lastIndex = U + 1, L.test(z), L.lastIndex === 0 ? _ = z.length - 1 : _ = L.lastIndex - 2, me = ["word", z.slice(U, _ + 1), U, _], te.push(me), U = _);
          break;
        }
      }
      return U++, me;
    }
    function mt(oe) {
      ae.push(oe);
    }
    return {
      back: mt,
      endOfFile: Ce,
      nextToken: le,
      position: ie
    };
  }, qo;
}
var Wo, Du;
function ol() {
  if (Du) return Wo;
  Du = 1;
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
  return Wo = t, t.default = t, e.registerAtRule(t), Wo;
}
var Ho, Fu;
function vi() {
  if (Fu) return Ho;
  Fu = 1;
  let e = bn(), t, r;
  class n extends e {
    constructor(s) {
      super(s), this.type = "root", this.nodes || (this.nodes = []);
    }
    normalize(s, o, c) {
      let l = super.normalize(s);
      if (o) {
        if (c === "prepend")
          this.nodes.length > 1 ? o.raws.before = this.nodes[1].raws.before : delete o.raws.before;
        else if (this.first !== o)
          for (let d of l)
            d.raws.before = o.raws.before;
      }
      return l;
    }
    removeChild(s, o) {
      let c = this.index(s);
      return !o && c === 0 && this.nodes.length > 1 && (this.nodes[1].raws.before = this.nodes[c].raws.before), super.removeChild(s);
    }
    toResult(s = {}) {
      return new t(new r(), this, s).stringify();
    }
  }
  return n.registerLazyResult = (i) => {
    t = i;
  }, n.registerProcessor = (i) => {
    r = i;
  }, Ho = n, n.default = n, e.registerRoot(n), Ho;
}
var jo, Uu;
function Kp() {
  if (Uu) return jo;
  Uu = 1;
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
      let i = [], s = "", o = !1, c = 0, l = !1, d = "", a = !1;
      for (let h of t)
        a ? a = !1 : h === "\\" ? a = !0 : l ? h === d && (l = !1) : h === '"' || h === "'" ? (l = !0, d = h) : h === "(" ? c += 1 : h === ")" ? c > 0 && (c -= 1) : c === 0 && r.includes(h) && (o = !0), o ? (s !== "" && i.push(s.trim()), s = "", o = !1) : s += h;
      return (n || s !== "") && i.push(s.trim()), i;
    }
  };
  return jo = e, e.default = e, jo;
}
var Yo, Bu;
function al() {
  if (Bu) return Yo;
  Bu = 1;
  let e = bn(), t = Kp();
  class r extends e {
    constructor(i) {
      super(i), this.type = "rule", this.nodes || (this.nodes = []);
    }
    get selectors() {
      return t.comma(this.selector);
    }
    set selectors(i) {
      let s = this.selector ? this.selector.match(/,\s*/) : null, o = s ? s[0] : "," + this.raw("between", "beforeOpen");
      this.selector = i.join(o);
    }
  }
  return Yo = r, r.default = r, e.registerRule(r), Yo;
}
var Vo, qu;
function yv() {
  if (qu) return Vo;
  qu = 1;
  let e = Cs(), t = gv(), r = Rs(), n = ol(), i = vi(), s = al();
  const o = {
    empty: !0,
    space: !0
  };
  function c(d) {
    for (let a = d.length - 1; a >= 0; a--) {
      let h = d[a], u = h[3] || h[2];
      if (u) return u;
    }
  }
  class l {
    constructor(a) {
      this.input = a, this.root = new i(), this.current = this.root, this.spaces = "", this.semicolon = !1, this.createTokenizer(), this.root.source = { input: a, start: { column: 1, line: 1, offset: 0 } };
    }
    atrule(a) {
      let h = new n();
      h.name = a[1].slice(1), h.name === "" && this.unnamedAtrule(h, a), this.init(h, a[2]);
      let u, p, g, f = !1, y = !1, M = [], v = [];
      for (; !this.tokenizer.endOfFile(); ) {
        if (a = this.tokenizer.nextToken(), u = a[0], u === "(" || u === "[" ? v.push(u === "(" ? ")" : "]") : u === "{" && v.length > 0 ? v.push("}") : u === v[v.length - 1] && v.pop(), v.length === 0)
          if (u === ";") {
            h.source.end = this.getPosition(a[2]), h.source.end.offset++, this.semicolon = !0;
            break;
          } else if (u === "{") {
            y = !0;
            break;
          } else if (u === "}") {
            if (M.length > 0) {
              for (g = M.length - 1, p = M[g]; p && p[0] === "space"; )
                p = M[--g];
              p && (h.source.end = this.getPosition(p[3] || p[2]), h.source.end.offset++);
            }
            this.end(a);
            break;
          } else
            M.push(a);
        else
          M.push(a);
        if (this.tokenizer.endOfFile()) {
          f = !0;
          break;
        }
      }
      h.raws.between = this.spacesAndCommentsFromEnd(M), M.length ? (h.raws.afterName = this.spacesAndCommentsFromStart(M), this.raw(h, "params", M), f && (a = M[M.length - 1], h.source.end = this.getPosition(a[3] || a[2]), h.source.end.offset++, this.spaces = h.raws.between, h.raws.between = "")) : (h.raws.afterName = "", h.params = ""), y && (h.nodes = [], this.current = h);
    }
    checkMissedSemicolon(a) {
      let h = this.colon(a);
      if (h === !1) return;
      let u = 0, p;
      for (let g = h - 1; g >= 0 && (p = a[g], !(p[0] !== "space" && (u += 1, u === 2))); g--)
        ;
      throw this.input.error(
        "Missed semicolon",
        p[0] === "word" ? p[3] + 1 : p[2]
      );
    }
    colon(a) {
      let h = 0, u, p, g;
      for (let [f, y] of a.entries()) {
        if (u = y, p = u[0], p === "(" && (h += 1), p === ")" && (h -= 1), h === 0 && p === ":")
          if (!g)
            this.doubleColon(u);
          else {
            if (g[0] === "word" && g[1] === "progid")
              continue;
            return f;
          }
        g = u;
      }
      return !1;
    }
    comment(a) {
      let h = new r();
      this.init(h, a[2]), h.source.end = this.getPosition(a[3] || a[2]), h.source.end.offset++;
      let u = a[1].slice(2, -2);
      if (/^\s*$/.test(u))
        h.text = "", h.raws.left = u, h.raws.right = "";
      else {
        let p = u.match(/^(\s*)([^]*\S)(\s*)$/);
        h.text = p[2], h.raws.left = p[1], h.raws.right = p[3];
      }
    }
    createTokenizer() {
      this.tokenizer = t(this.input);
    }
    decl(a, h) {
      let u = new e();
      this.init(u, a[0][2]);
      let p = a[a.length - 1];
      for (p[0] === ";" && (this.semicolon = !0, a.pop()), u.source.end = this.getPosition(
        p[3] || p[2] || c(a)
      ), u.source.end.offset++; a[0][0] !== "word"; )
        a.length === 1 && this.unknownWord(a), u.raws.before += a.shift()[1];
      for (u.source.start = this.getPosition(a[0][2]), u.prop = ""; a.length; ) {
        let v = a[0][0];
        if (v === ":" || v === "space" || v === "comment")
          break;
        u.prop += a.shift()[1];
      }
      u.raws.between = "";
      let g;
      for (; a.length; )
        if (g = a.shift(), g[0] === ":") {
          u.raws.between += g[1];
          break;
        } else
          g[0] === "word" && /\w/.test(g[1]) && this.unknownWord([g]), u.raws.between += g[1];
      (u.prop[0] === "_" || u.prop[0] === "*") && (u.raws.before += u.prop[0], u.prop = u.prop.slice(1));
      let f = [], y;
      for (; a.length && (y = a[0][0], !(y !== "space" && y !== "comment")); )
        f.push(a.shift());
      this.precheckMissedSemicolon(a);
      for (let v = a.length - 1; v >= 0; v--) {
        if (g = a[v], g[1].toLowerCase() === "!important") {
          u.important = !0;
          let w = this.stringFrom(a, v);
          w = this.spacesFromEnd(a) + w, w !== " !important" && (u.raws.important = w);
          break;
        } else if (g[1].toLowerCase() === "important") {
          let w = a.slice(0), L = "";
          for (let E = v; E > 0; E--) {
            let S = w[E][0];
            if (L.trim().indexOf("!") === 0 && S !== "space")
              break;
            L = w.pop()[1] + L;
          }
          L.trim().indexOf("!") === 0 && (u.important = !0, u.raws.important = L, a = w);
        }
        if (g[0] !== "space" && g[0] !== "comment")
          break;
      }
      a.some((v) => v[0] !== "space" && v[0] !== "comment") && (u.raws.between += f.map((v) => v[1]).join(""), f = []), this.raw(u, "value", f.concat(a), h), u.value.includes(":") && !h && this.checkMissedSemicolon(a);
    }
    doubleColon(a) {
      throw this.input.error(
        "Double colon",
        { offset: a[2] },
        { offset: a[2] + a[1].length }
      );
    }
    emptyRule(a) {
      let h = new s();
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
      let h = !1, u = null, p = !1, g = null, f = [], y = a[1].startsWith("--"), M = [], v = a;
      for (; v; ) {
        if (u = v[0], M.push(v), u === "(" || u === "[")
          g || (g = v), f.push(u === "(" ? ")" : "]");
        else if (y && p && u === "{")
          g || (g = v), f.push("}");
        else if (f.length === 0)
          if (u === ";")
            if (p) {
              this.decl(M, y);
              return;
            } else
              break;
          else if (u === "{") {
            this.rule(M);
            return;
          } else if (u === "}") {
            this.tokenizer.back(M.pop()), h = !0;
            break;
          } else u === ":" && (p = !0);
        else u === f[f.length - 1] && (f.pop(), f.length === 0 && (g = null));
        v = this.tokenizer.nextToken();
      }
      if (this.tokenizer.endOfFile() && (h = !0), f.length > 0 && this.unclosedBracket(g), h && p) {
        if (!y)
          for (; M.length && (v = M[M.length - 1][0], !(v !== "space" && v !== "comment")); )
            this.tokenizer.back(M.pop());
        this.decl(M, y);
      } else
        this.unknownWord(M);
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
    raw(a, h, u, p) {
      let g, f, y = u.length, M = "", v = !0, w, L;
      for (let E = 0; E < y; E += 1)
        g = u[E], f = g[0], f === "space" && E === y - 1 && !p ? v = !1 : f === "comment" ? (L = u[E - 1] ? u[E - 1][0] : "empty", w = u[E + 1] ? u[E + 1][0] : "empty", !o[L] && !o[w] ? M.slice(-1) === "," ? v = !1 : M += g[1] : v = !1) : M += g[1];
      if (!v) {
        let E = u.reduce((S, T) => S + T[1], "");
        a.raws[h] = { raw: E, value: M };
      }
      a[h] = M;
    }
    rule(a) {
      a.pop();
      let h = new s();
      this.init(h, a[0][2]), h.raws.between = this.spacesAndCommentsFromEnd(a), this.raw(h, "selector", a), this.current = h;
    }
    spacesAndCommentsFromEnd(a) {
      let h, u = "";
      for (; a.length && (h = a[a.length - 1][0], !(h !== "space" && h !== "comment")); )
        u = a.pop()[1] + u;
      return u;
    }
    // Errors
    spacesAndCommentsFromStart(a) {
      let h, u = "";
      for (; a.length && (h = a[0][0], !(h !== "space" && h !== "comment")); )
        u += a.shift()[1];
      return u;
    }
    spacesFromEnd(a) {
      let h, u = "";
      for (; a.length && (h = a[a.length - 1][0], h === "space"); )
        u = a.pop()[1] + u;
      return u;
    }
    stringFrom(a, h) {
      let u = "";
      for (let p = h; p < a.length; p++)
        u += a[p][1];
      return a.splice(h, a.length - h), u;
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
  return Vo = l, Vo;
}
var Ko, Wu;
function ll() {
  if (Wu) return Ko;
  Wu = 1;
  let e = bn(), t = yv(), r = Ms();
  function n(i, s) {
    let o = new r(i, s), c = new t(o);
    try {
      c.parse();
    } catch (l) {
      throw process.env.NODE_ENV !== "production" && l.name === "CssSyntaxError" && s && s.from && (/\.scss$/i.test(s.from) ? l.message += `
You tried to parse SCSS with the standard CSS parser; try again with the postcss-scss parser` : /\.sass/i.test(s.from) ? l.message += `
You tried to parse Sass with the standard CSS parser; try again with the postcss-sass parser` : /\.less$/i.test(s.from) && (l.message += `
You tried to parse Less with the standard CSS parser; try again with the postcss-less parser`)), l;
    }
    return c.root;
  }
  return Ko = n, n.default = n, e.registerParse(n), Ko;
}
var Xo, Hu;
function Xp() {
  if (Hu) return Xo;
  Hu = 1;
  let { isClean: e, my: t } = nl(), r = jp(), n = Ss(), i = bn(), s = il(), o = Yp(), c = sl(), l = ll(), d = vi();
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
  }, u = {
    Once: !0,
    postcssPlugin: !0,
    prepare: !0
  }, p = 0;
  function g(L) {
    return typeof L == "object" && typeof L.then == "function";
  }
  function f(L) {
    let E = !1, S = a[L.type];
    return L.type === "decl" ? E = L.prop.toLowerCase() : L.type === "atrule" && (E = L.name.toLowerCase()), E && L.append ? [
      S,
      S + "-" + E,
      p,
      S + "Exit",
      S + "Exit-" + E
    ] : E ? [S, S + "-" + E, S + "Exit", S + "Exit-" + E] : L.append ? [S, p, S + "Exit"] : [S, S + "Exit"];
  }
  function y(L) {
    let E;
    return L.type === "document" ? E = ["Document", p, "DocumentExit"] : L.type === "root" ? E = ["Root", p, "RootExit"] : E = f(L), {
      eventIndex: 0,
      events: E,
      iterator: 0,
      node: L,
      visitorIndex: 0,
      visitors: []
    };
  }
  function M(L) {
    return L[e] = !1, L.nodes && L.nodes.forEach((E) => M(E)), L;
  }
  let v = {};
  class w {
    constructor(E, S, T) {
      this.stringified = !1, this.processed = !1;
      let P;
      if (typeof S == "object" && S !== null && (S.type === "root" || S.type === "document"))
        P = M(S);
      else if (S instanceof w || S instanceof c)
        P = M(S.root), S.map && (typeof T.map > "u" && (T.map = {}), T.map.inline || (T.map.inline = !1), T.map.prev = S.map);
      else {
        let D = l;
        T.syntax && (D = T.syntax.parse), T.parser && (D = T.parser), D.parse && (D = D.parse);
        try {
          P = D(S, T);
        } catch (z) {
          this.processed = !0, this.error = z;
        }
        P && !P[t] && i.rebuild(P);
      }
      this.result = new c(E, P, T), this.helpers = { ...v, postcss: v, result: this.result }, this.plugins = this.processor.plugins.map((D) => typeof D == "object" && D.prepare ? { ...D, ...D.prepare(this.result) } : D);
    }
    async() {
      return this.error ? Promise.reject(this.error) : this.processed ? Promise.resolve(this.result) : (this.processing || (this.processing = this.runAsync()), this.processing);
    }
    catch(E) {
      return this.async().catch(E);
    }
    finally(E) {
      return this.async().then(E, E);
    }
    getAsyncError() {
      throw new Error("Use process(css).then(cb) to work with async plugins");
    }
    handleError(E, S) {
      let T = this.result.lastPlugin;
      try {
        if (S && S.addToError(E), this.error = E, E.name === "CssSyntaxError" && !E.plugin)
          E.plugin = T.postcssPlugin, E.setMessage();
        else if (T.postcssVersion && process.env.NODE_ENV !== "production") {
          let P = T.postcssPlugin, D = T.postcssVersion, z = this.result.processor.version, re = D.split("."), G = z.split(".");
          (re[0] !== G[0] || parseInt(re[1]) > parseInt(G[1])) && console.error(
            "Unknown error from PostCSS plugin. Your current PostCSS version is " + z + ", but " + P + " uses " + D + ". Perhaps this is the source of the error below."
          );
        }
      } catch (P) {
        console && console.error && console.error(P);
      }
      return E;
    }
    prepareVisitors() {
      this.listeners = {};
      let E = (S, T, P) => {
        this.listeners[T] || (this.listeners[T] = []), this.listeners[T].push([S, P]);
      };
      for (let S of this.plugins)
        if (typeof S == "object")
          for (let T in S) {
            if (!h[T] && /^[A-Z]/.test(T))
              throw new Error(
                `Unknown event ${T} in ${S.postcssPlugin}. Try to update PostCSS (${this.processor.version} now).`
              );
            if (!u[T])
              if (typeof S[T] == "object")
                for (let P in S[T])
                  P === "*" ? E(S, T, S[T][P]) : E(
                    S,
                    T + "-" + P.toLowerCase(),
                    S[T][P]
                  );
              else typeof S[T] == "function" && E(S, T, S[T]);
          }
      this.hasListener = Object.keys(this.listeners).length > 0;
    }
    async runAsync() {
      this.plugin = 0;
      for (let E = 0; E < this.plugins.length; E++) {
        let S = this.plugins[E], T = this.runOnRoot(S);
        if (g(T))
          try {
            await T;
          } catch (P) {
            throw this.handleError(P);
          }
      }
      if (this.prepareVisitors(), this.hasListener) {
        let E = this.result.root;
        for (; !E[e]; ) {
          E[e] = !0;
          let S = [y(E)];
          for (; S.length > 0; ) {
            let T = this.visitTick(S);
            if (g(T))
              try {
                await T;
              } catch (P) {
                let D = S[S.length - 1].node;
                throw this.handleError(P, D);
              }
          }
        }
        if (this.listeners.OnceExit)
          for (let [S, T] of this.listeners.OnceExit) {
            this.result.lastPlugin = S;
            try {
              if (E.type === "document") {
                let P = E.nodes.map(
                  (D) => T(D, this.helpers)
                );
                await Promise.all(P);
              } else
                await T(E, this.helpers);
            } catch (P) {
              throw this.handleError(P);
            }
          }
      }
      return this.processed = !0, this.stringify();
    }
    runOnRoot(E) {
      this.result.lastPlugin = E;
      try {
        if (typeof E == "object" && E.Once) {
          if (this.result.root.type === "document") {
            let S = this.result.root.nodes.map(
              (T) => E.Once(T, this.helpers)
            );
            return g(S[0]) ? Promise.all(S) : S;
          }
          return E.Once(this.result.root, this.helpers);
        } else if (typeof E == "function")
          return E(this.result.root, this.result);
      } catch (S) {
        throw this.handleError(S);
      }
    }
    stringify() {
      if (this.error) throw this.error;
      if (this.stringified) return this.result;
      this.stringified = !0, this.sync();
      let E = this.result.opts, S = n;
      E.syntax && (S = E.syntax.stringify), E.stringifier && (S = E.stringifier), S.stringify && (S = S.stringify);
      let P = new r(S, this.result.root, this.result.opts).generate();
      return this.result.css = P[0], this.result.map = P[1], this.result;
    }
    sync() {
      if (this.error) throw this.error;
      if (this.processed) return this.result;
      if (this.processed = !0, this.processing)
        throw this.getAsyncError();
      for (let E of this.plugins) {
        let S = this.runOnRoot(E);
        if (g(S))
          throw this.getAsyncError();
      }
      if (this.prepareVisitors(), this.hasListener) {
        let E = this.result.root;
        for (; !E[e]; )
          E[e] = !0, this.walkSync(E);
        if (this.listeners.OnceExit)
          if (E.type === "document")
            for (let S of E.nodes)
              this.visitSync(this.listeners.OnceExit, S);
          else
            this.visitSync(this.listeners.OnceExit, E);
      }
      return this.result;
    }
    then(E, S) {
      return process.env.NODE_ENV !== "production" && ("from" in this.opts || o(
        "Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning."
      )), this.async().then(E, S);
    }
    toString() {
      return this.css;
    }
    visitSync(E, S) {
      for (let [T, P] of E) {
        this.result.lastPlugin = T;
        let D;
        try {
          D = P(S, this.helpers);
        } catch (z) {
          throw this.handleError(z, S.proxyOf);
        }
        if (S.type !== "root" && S.type !== "document" && !S.parent)
          return !0;
        if (g(D))
          throw this.getAsyncError();
      }
    }
    visitTick(E) {
      let S = E[E.length - 1], { node: T, visitors: P } = S;
      if (T.type !== "root" && T.type !== "document" && !T.parent) {
        E.pop();
        return;
      }
      if (P.length > 0 && S.visitorIndex < P.length) {
        let [z, re] = P[S.visitorIndex];
        S.visitorIndex += 1, S.visitorIndex === P.length && (S.visitors = [], S.visitorIndex = 0), this.result.lastPlugin = z;
        try {
          return re(T.toProxy(), this.helpers);
        } catch (G) {
          throw this.handleError(G, T);
        }
      }
      if (S.iterator !== 0) {
        let z = S.iterator, re;
        for (; re = T.nodes[T.indexes[z]]; )
          if (T.indexes[z] += 1, !re[e]) {
            re[e] = !0, E.push(y(re));
            return;
          }
        S.iterator = 0, delete T.indexes[z];
      }
      let D = S.events;
      for (; S.eventIndex < D.length; ) {
        let z = D[S.eventIndex];
        if (S.eventIndex += 1, z === p) {
          T.nodes && T.nodes.length && (T[e] = !0, S.iterator = T.getIterator());
          return;
        } else if (this.listeners[z]) {
          S.visitors = this.listeners[z];
          return;
        }
      }
      E.pop();
    }
    walkSync(E) {
      E[e] = !0;
      let S = f(E);
      for (let T of S)
        if (T === p)
          E.nodes && E.each((P) => {
            P[e] || this.walkSync(P);
          });
        else {
          let P = this.listeners[T];
          if (P && this.visitSync(P, E.toProxy()))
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
  return w.registerPostcss = (L) => {
    v = L;
  }, Xo = w, w.default = w, d.registerLazyResult(w), s.registerLazyResult(w), Xo;
}
var Go, ju;
function bv() {
  if (ju) return Go;
  ju = 1;
  let e = jp(), t = Ss(), r = Yp(), n = ll();
  const i = sl();
  class s {
    constructor(c, l, d) {
      l = l.toString(), this.stringified = !1, this._processor = c, this._css = l, this._opts = d, this._map = void 0;
      let a, h = t;
      this.result = new i(this._processor, a, this._opts), this.result.css = l;
      let u = this;
      Object.defineProperty(this.result, "root", {
        get() {
          return u.root;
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
      } catch (d) {
        this.error = d;
      }
      if (this.error)
        throw this.error;
      return this._root = c, c;
    }
    get [Symbol.toStringTag]() {
      return "NoWorkResult";
    }
  }
  return Go = s, s.default = s, Go;
}
var Jo, Yu;
function kv() {
  if (Yu) return Jo;
  Yu = 1;
  let e = bv(), t = Xp(), r = il(), n = vi();
  class i {
    constructor(o = []) {
      this.version = "8.4.38", this.plugins = this.normalize(o);
    }
    normalize(o) {
      let c = [];
      for (let l of o)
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
    process(o, c = {}) {
      return !this.plugins.length && !c.parser && !c.stringifier && !c.syntax ? new e(this, o, c) : new t(this, o, c);
    }
    use(o) {
      return this.plugins = this.plugins.concat(this.normalize([o])), this;
    }
  }
  return Jo = i, i.default = i, n.registerProcessor(i), r.registerProcessor(i), Jo;
}
var Zo, Vu;
function vv() {
  if (Vu) return Zo;
  Vu = 1;
  let e = Cs(), t = Hp(), r = Rs(), n = ol(), i = Ms(), s = vi(), o = al();
  function c(l, d) {
    if (Array.isArray(l)) return l.map((u) => c(u));
    let { inputs: a, ...h } = l;
    if (a) {
      d = [];
      for (let u of a) {
        let p = { ...u, __proto__: i.prototype };
        p.map && (p.map = {
          ...p.map,
          __proto__: t.prototype
        }), d.push(p);
      }
    }
    if (h.nodes && (h.nodes = l.nodes.map((u) => c(u, d))), h.source) {
      let { inputId: u, ...p } = h.source;
      h.source = p, u != null && (h.source.input = d[u]);
    }
    if (h.type === "root")
      return new s(h);
    if (h.type === "decl")
      return new e(h);
    if (h.type === "rule")
      return new o(h);
    if (h.type === "comment")
      return new r(h);
    if (h.type === "atrule")
      return new n(h);
    throw new Error("Unknown node type: " + l.type);
  }
  return Zo = c, c.default = c, Zo;
}
var Qo, Ku;
function wv() {
  if (Ku) return Qo;
  Ku = 1;
  let e = rl(), t = Cs(), r = Xp(), n = bn(), i = kv(), s = Ss(), o = vv(), c = il(), l = Vp(), d = Rs(), a = ol(), h = sl(), u = Ms(), p = ll(), g = Kp(), f = al(), y = vi(), M = Es();
  function v(...w) {
    return w.length === 1 && Array.isArray(w[0]) && (w = w[0]), new i(w);
  }
  return v.plugin = function(L, E) {
    let S = !1;
    function T(...D) {
      console && console.warn && !S && (S = !0, console.warn(
        L + `: postcss.plugin was deprecated. Migration guide:
https://evilmartians.com/chronicles/postcss-8-plugin-migration`
      ), process.env.LANG && process.env.LANG.startsWith("cn") && console.warn(
        L + `: 里面 postcss.plugin 被弃用. 迁移指南:
https://www.w3ctech.com/topic/2226`
      ));
      let z = E(...D);
      return z.postcssPlugin = L, z.postcssVersion = new i().version, z;
    }
    let P;
    return Object.defineProperty(T, "postcss", {
      get() {
        return P || (P = T()), P;
      }
    }), T.process = function(D, z, re) {
      return v([T(re)]).process(D, z);
    }, T;
  }, v.stringify = s, v.parse = p, v.fromJSON = o, v.list = g, v.comment = (w) => new d(w), v.atRule = (w) => new a(w), v.decl = (w) => new t(w), v.rule = (w) => new f(w), v.root = (w) => new y(w), v.document = (w) => new c(w), v.CssSyntaxError = e, v.Declaration = t, v.Container = n, v.Processor = i, v.Document = c, v.Comment = d, v.Warning = l, v.AtRule = a, v.Result = h, v.Input = u, v.Rule = f, v.Root = y, v.Node = M, r.registerPostcss(v), Qo = v, v.default = v, Qo;
}
var xv = wv();
const Ze = /* @__PURE__ */ uv(xv);
Ze.stringify;
Ze.fromJSON;
Ze.plugin;
Ze.parse;
Ze.list;
Ze.document;
Ze.comment;
Ze.atRule;
Ze.rule;
Ze.decl;
Ze.root;
Ze.CssSyntaxError;
Ze.Declaration;
Ze.Container;
Ze.Processor;
Ze.Document;
Ze.Comment;
Ze.Warning;
Ze.AtRule;
Ze.Result;
Ze.Input;
Ze.Rule;
Ze.Root;
Ze.Node;
var Sv = Object.defineProperty, Ev = (e, t, r) => t in e ? Sv(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r, Jt = (e, t, r) => Ev(e, typeof t != "symbol" ? t + "" : t, r);
Date.now().toString();
function Cv(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function Mv(e) {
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
var Xi = { exports: {} }, Xu;
function Rv() {
  if (Xu) return Xi.exports;
  Xu = 1;
  var e = String, t = function() {
    return { isColorSupported: !1, reset: e, bold: e, dim: e, italic: e, underline: e, inverse: e, hidden: e, strikethrough: e, black: e, red: e, green: e, yellow: e, blue: e, magenta: e, cyan: e, white: e, gray: e, bgBlack: e, bgRed: e, bgGreen: e, bgYellow: e, bgBlue: e, bgMagenta: e, bgCyan: e, bgWhite: e };
  };
  return Xi.exports = t(), Xi.exports.createColors = t, Xi.exports;
}
const Tv = {}, Av = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: Tv
}, Symbol.toStringTag, { value: "Module" })), lr = /* @__PURE__ */ Mv(Av);
var ea, Gu;
function cl() {
  if (Gu) return ea;
  Gu = 1;
  let e = /* @__PURE__ */ Rv(), t = lr;
  class r extends Error {
    constructor(i, s, o, c, l, d) {
      super(i), this.name = "CssSyntaxError", this.reason = i, l && (this.file = l), c && (this.source = c), d && (this.plugin = d), typeof s < "u" && typeof o < "u" && (typeof s == "number" ? (this.line = s, this.column = o) : (this.line = s.line, this.column = s.column, this.endLine = o.line, this.endColumn = o.column)), this.setMessage(), Error.captureStackTrace && Error.captureStackTrace(this, r);
    }
    setMessage() {
      this.message = this.plugin ? this.plugin + ": " : "", this.message += this.file ? this.file : "<css input>", typeof this.line < "u" && (this.message += ":" + this.line + ":" + this.column), this.message += ": " + this.reason;
    }
    showSourceCode(i) {
      if (!this.source) return "";
      let s = this.source;
      i == null && (i = e.isColorSupported), t && i && (s = t(s));
      let o = s.split(/\r?\n/), c = Math.max(this.line - 3, 0), l = Math.min(this.line + 2, o.length), d = String(l).length, a, h;
      if (i) {
        let { bold: u, gray: p, red: g } = e.createColors(!0);
        a = (f) => u(g(f)), h = (f) => p(f);
      } else
        a = h = (u) => u;
      return o.slice(c, l).map((u, p) => {
        let g = c + 1 + p, f = " " + (" " + g).slice(-d) + " | ";
        if (g === this.line) {
          let y = h(f.replace(/\d/g, " ")) + u.slice(0, this.column - 1).replace(/[^\t]/g, " ");
          return a(">") + h(f) + u + `
 ` + y + a("^");
        }
        return " " + h(f) + u;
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
var Gi = {}, Ju;
function ul() {
  return Ju || (Ju = 1, Gi.isClean = Symbol("isClean"), Gi.my = Symbol("my")), Gi;
}
var ta, Zu;
function Gp() {
  if (Zu) return ta;
  Zu = 1;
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
    atrule(i, s) {
      let o = "@" + i.name, c = i.params ? this.rawValue(i, "params") : "";
      if (typeof i.raws.afterName < "u" ? o += i.raws.afterName : c && (o += " "), i.nodes)
        this.block(i, o + c);
      else {
        let l = (i.raws.between || "") + (s ? ";" : "");
        this.builder(o + c + l, i);
      }
    }
    beforeAfter(i, s) {
      let o;
      i.type === "decl" ? o = this.raw(i, null, "beforeDecl") : i.type === "comment" ? o = this.raw(i, null, "beforeComment") : s === "before" ? o = this.raw(i, null, "beforeRule") : o = this.raw(i, null, "beforeClose");
      let c = i.parent, l = 0;
      for (; c && c.type !== "root"; )
        l += 1, c = c.parent;
      if (o.includes(`
`)) {
        let d = this.raw(i, null, "indent");
        if (d.length)
          for (let a = 0; a < l; a++) o += d;
      }
      return o;
    }
    block(i, s) {
      let o = this.raw(i, "between", "beforeOpen");
      this.builder(s + o + "{", i, "start");
      let c;
      i.nodes && i.nodes.length ? (this.body(i), c = this.raw(i, "after")) : c = this.raw(i, "after", "emptyBody"), c && this.builder(c), this.builder("}", i, "end");
    }
    body(i) {
      let s = i.nodes.length - 1;
      for (; s > 0 && i.nodes[s].type === "comment"; )
        s -= 1;
      let o = this.raw(i, "semicolon");
      for (let c = 0; c < i.nodes.length; c++) {
        let l = i.nodes[c], d = this.raw(l, "before");
        d && this.builder(d), this.stringify(l, s !== c || o);
      }
    }
    comment(i) {
      let s = this.raw(i, "left", "commentLeft"), o = this.raw(i, "right", "commentRight");
      this.builder("/*" + s + i.text + o + "*/", i);
    }
    decl(i, s) {
      let o = this.raw(i, "between", "colon"), c = i.prop + o + this.rawValue(i, "value");
      i.important && (c += i.raws.important || " !important"), s && (c += ";"), this.builder(c, i);
    }
    document(i) {
      this.body(i);
    }
    raw(i, s, o) {
      let c;
      if (o || (o = s), s && (c = i.raws[s], typeof c < "u"))
        return c;
      let l = i.parent;
      if (o === "before" && (!l || l.type === "root" && l.first === i || l && l.type === "document"))
        return "";
      if (!l) return e[o];
      let d = i.root();
      if (d.rawCache || (d.rawCache = {}), typeof d.rawCache[o] < "u")
        return d.rawCache[o];
      if (o === "before" || o === "after")
        return this.beforeAfter(i, o);
      {
        let a = "raw" + t(o);
        this[a] ? c = this[a](d, i) : d.walk((h) => {
          if (c = h.raws[s], typeof c < "u") return !1;
        });
      }
      return typeof c > "u" && (c = e[o]), d.rawCache[o] = c, c;
    }
    rawBeforeClose(i) {
      let s;
      return i.walk((o) => {
        if (o.nodes && o.nodes.length > 0 && typeof o.raws.after < "u")
          return s = o.raws.after, s.includes(`
`) && (s = s.replace(/[^\n]+$/, "")), !1;
      }), s && (s = s.replace(/\S/g, "")), s;
    }
    rawBeforeComment(i, s) {
      let o;
      return i.walkComments((c) => {
        if (typeof c.raws.before < "u")
          return o = c.raws.before, o.includes(`
`) && (o = o.replace(/[^\n]+$/, "")), !1;
      }), typeof o > "u" ? o = this.raw(s, null, "beforeDecl") : o && (o = o.replace(/\S/g, "")), o;
    }
    rawBeforeDecl(i, s) {
      let o;
      return i.walkDecls((c) => {
        if (typeof c.raws.before < "u")
          return o = c.raws.before, o.includes(`
`) && (o = o.replace(/[^\n]+$/, "")), !1;
      }), typeof o > "u" ? o = this.raw(s, null, "beforeRule") : o && (o = o.replace(/\S/g, "")), o;
    }
    rawBeforeOpen(i) {
      let s;
      return i.walk((o) => {
        if (o.type !== "decl" && (s = o.raws.between, typeof s < "u"))
          return !1;
      }), s;
    }
    rawBeforeRule(i) {
      let s;
      return i.walk((o) => {
        if (o.nodes && (o.parent !== i || i.first !== o) && typeof o.raws.before < "u")
          return s = o.raws.before, s.includes(`
`) && (s = s.replace(/[^\n]+$/, "")), !1;
      }), s && (s = s.replace(/\S/g, "")), s;
    }
    rawColon(i) {
      let s;
      return i.walkDecls((o) => {
        if (typeof o.raws.between < "u")
          return s = o.raws.between.replace(/[^\s:]/g, ""), !1;
      }), s;
    }
    rawEmptyBody(i) {
      let s;
      return i.walk((o) => {
        if (o.nodes && o.nodes.length === 0 && (s = o.raws.after, typeof s < "u"))
          return !1;
      }), s;
    }
    rawIndent(i) {
      if (i.raws.indent) return i.raws.indent;
      let s;
      return i.walk((o) => {
        let c = o.parent;
        if (c && c !== i && c.parent && c.parent === i && typeof o.raws.before < "u") {
          let l = o.raws.before.split(`
`);
          return s = l[l.length - 1], s = s.replace(/\S/g, ""), !1;
        }
      }), s;
    }
    rawSemicolon(i) {
      let s;
      return i.walk((o) => {
        if (o.nodes && o.nodes.length && o.last.type === "decl" && (s = o.raws.semicolon, typeof s < "u"))
          return !1;
      }), s;
    }
    rawValue(i, s) {
      let o = i[s], c = i.raws[s];
      return c && c.value === o ? c.raw : o;
    }
    root(i) {
      this.body(i), i.raws.after && this.builder(i.raws.after);
    }
    rule(i) {
      this.block(i, this.rawValue(i, "selector")), i.raws.ownSemicolon && this.builder(i.raws.ownSemicolon, i, "end");
    }
    stringify(i, s) {
      if (!this[i.type])
        throw new Error(
          "Unknown AST node type " + i.type + ". Maybe you need to change PostCSS stringifier."
        );
      this[i.type](i, s);
    }
  }
  return ta = r, r.default = r, ta;
}
var ra, Qu;
function Ts() {
  if (Qu) return ra;
  Qu = 1;
  let e = Gp();
  function t(r, n) {
    new e(n).stringify(r);
  }
  return ra = t, t.default = t, ra;
}
var na, ed;
function As() {
  if (ed) return na;
  ed = 1;
  let { isClean: e, my: t } = ul(), r = cl(), n = Gp(), i = Ts();
  function s(c, l) {
    let d = new c.constructor();
    for (let a in c) {
      if (!Object.prototype.hasOwnProperty.call(c, a) || a === "proxyCache") continue;
      let h = c[a], u = typeof h;
      a === "parent" && u === "object" ? l && (d[a] = l) : a === "source" ? d[a] = h : Array.isArray(h) ? d[a] = h.map((p) => s(p, d)) : (u === "object" && h !== null && (h = s(h)), d[a] = h);
    }
    return d;
  }
  class o {
    constructor(l = {}) {
      this.raws = {}, this[e] = !1, this[t] = !0;
      for (let d in l)
        if (d === "nodes") {
          this.nodes = [];
          for (let a of l[d])
            typeof a.clone == "function" ? this.append(a.clone()) : this.append(a);
        } else
          this[d] = l[d];
    }
    addToError(l) {
      if (l.postcssNode = this, l.stack && this.source && /\n\s{4}at /.test(l.stack)) {
        let d = this.source;
        l.stack = l.stack.replace(
          /\n\s{4}at /,
          `$&${d.input.from}:${d.start.line}:${d.start.column}$&`
        );
      }
      return l;
    }
    after(l) {
      return this.parent.insertAfter(this, l), this;
    }
    assign(l = {}) {
      for (let d in l)
        this[d] = l[d];
      return this;
    }
    before(l) {
      return this.parent.insertBefore(this, l), this;
    }
    cleanRaws(l) {
      delete this.raws.before, delete this.raws.after, l || delete this.raws.between;
    }
    clone(l = {}) {
      let d = s(this);
      for (let a in l)
        d[a] = l[a];
      return d;
    }
    cloneAfter(l = {}) {
      let d = this.clone(l);
      return this.parent.insertAfter(this, d), d;
    }
    cloneBefore(l = {}) {
      let d = this.clone(l);
      return this.parent.insertBefore(this, d), d;
    }
    error(l, d = {}) {
      if (this.source) {
        let { end: a, start: h } = this.rangeBy(d);
        return this.source.input.error(
          l,
          { column: h.column, line: h.line },
          { column: a.column, line: a.line },
          d
        );
      }
      return new r(l);
    }
    getProxyProcessor() {
      return {
        get(l, d) {
          return d === "proxyOf" ? l : d === "root" ? () => l.root().toProxy() : l[d];
        },
        set(l, d, a) {
          return l[d] === a || (l[d] = a, (d === "prop" || d === "value" || d === "name" || d === "params" || d === "important" || /* c8 ignore next */
          d === "text") && l.markDirty()), !0;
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
    positionBy(l, d) {
      let a = this.source.start;
      if (l.index)
        a = this.positionInside(l.index, d);
      else if (l.word) {
        d = this.toString();
        let h = d.indexOf(l.word);
        h !== -1 && (a = this.positionInside(h, d));
      }
      return a;
    }
    positionInside(l, d) {
      let a = d || this.toString(), h = this.source.start.column, u = this.source.start.line;
      for (let p = 0; p < l; p++)
        a[p] === `
` ? (h = 1, u += 1) : h += 1;
      return { column: h, line: u };
    }
    prev() {
      if (!this.parent) return;
      let l = this.parent.index(this);
      return this.parent.nodes[l - 1];
    }
    rangeBy(l) {
      let d = {
        column: this.source.start.column,
        line: this.source.start.line
      }, a = this.source.end ? {
        column: this.source.end.column + 1,
        line: this.source.end.line
      } : {
        column: d.column + 1,
        line: d.line
      };
      if (l.word) {
        let h = this.toString(), u = h.indexOf(l.word);
        u !== -1 && (d = this.positionInside(u, h), a = this.positionInside(u + l.word.length, h));
      } else
        l.start ? d = {
          column: l.start.column,
          line: l.start.line
        } : l.index && (d = this.positionInside(l.index)), l.end ? a = {
          column: l.end.column,
          line: l.end.line
        } : typeof l.endIndex == "number" ? a = this.positionInside(l.endIndex) : l.index && (a = this.positionInside(l.index + 1));
      return (a.line < d.line || a.line === d.line && a.column <= d.column) && (a = { column: d.column + 1, line: d.line }), { end: a, start: d };
    }
    raw(l, d) {
      return new n().raw(this, l, d);
    }
    remove() {
      return this.parent && this.parent.removeChild(this), this.parent = void 0, this;
    }
    replaceWith(...l) {
      if (this.parent) {
        let d = this, a = !1;
        for (let h of l)
          h === this ? a = !0 : a ? (this.parent.insertAfter(d, h), d = h) : this.parent.insertBefore(d, h);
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
    toJSON(l, d) {
      let a = {}, h = d == null;
      d = d || /* @__PURE__ */ new Map();
      let u = 0;
      for (let p in this) {
        if (!Object.prototype.hasOwnProperty.call(this, p) || p === "parent" || p === "proxyCache") continue;
        let g = this[p];
        if (Array.isArray(g))
          a[p] = g.map((f) => typeof f == "object" && f.toJSON ? f.toJSON(null, d) : f);
        else if (typeof g == "object" && g.toJSON)
          a[p] = g.toJSON(null, d);
        else if (p === "source") {
          let f = d.get(g.input);
          f == null && (f = u, d.set(g.input, u), u++), a[p] = {
            end: g.end,
            inputId: f,
            start: g.start
          };
        } else
          a[p] = g;
      }
      return h && (a.inputs = [...d.keys()].map((p) => p.toJSON())), a;
    }
    toProxy() {
      return this.proxyCache || (this.proxyCache = new Proxy(this, this.getProxyProcessor())), this.proxyCache;
    }
    toString(l = i) {
      l.stringify && (l = l.stringify);
      let d = "";
      return l(this, (a) => {
        d += a;
      }), d;
    }
    warn(l, d, a) {
      let h = { node: this };
      for (let u in a) h[u] = a[u];
      return l.warn(d, h);
    }
    get proxyOf() {
      return this;
    }
  }
  return na = o, o.default = o, na;
}
var ia, td;
function Ls() {
  if (td) return ia;
  td = 1;
  let e = As();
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
var sa, rd;
function Lv() {
  if (rd) return sa;
  rd = 1;
  let e = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";
  return sa = { nanoid: (n = 21) => {
    let i = "", s = n;
    for (; s--; )
      i += e[Math.random() * 64 | 0];
    return i;
  }, customAlphabet: (n, i = 21) => (s = i) => {
    let o = "", c = s;
    for (; c--; )
      o += n[Math.random() * n.length | 0];
    return o;
  } }, sa;
}
var oa, nd;
function Jp() {
  if (nd) return oa;
  nd = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = lr, { existsSync: r, readFileSync: n } = lr, { dirname: i, join: s } = lr;
  function o(l) {
    return Buffer ? Buffer.from(l, "base64").toString() : window.atob(l);
  }
  class c {
    constructor(d, a) {
      if (a.map === !1) return;
      this.loadAnnotation(d), this.inline = this.startWith(this.annotation, "data:");
      let h = a.map ? a.map.prev : void 0, u = this.loadMap(a.from, h);
      !this.mapFile && a.from && (this.mapFile = a.from), this.mapFile && (this.root = i(this.mapFile)), u && (this.text = u);
    }
    consumer() {
      return this.consumerCache || (this.consumerCache = new e(this.text)), this.consumerCache;
    }
    decodeInline(d) {
      let a = /^data:application\/json;charset=utf-?8;base64,/, h = /^data:application\/json;base64,/, u = /^data:application\/json;charset=utf-?8,/, p = /^data:application\/json,/;
      if (u.test(d) || p.test(d))
        return decodeURIComponent(d.substr(RegExp.lastMatch.length));
      if (a.test(d) || h.test(d))
        return o(d.substr(RegExp.lastMatch.length));
      let g = d.match(/data:application\/json;([^,]+),/)[1];
      throw new Error("Unsupported source map encoding " + g);
    }
    getAnnotationURL(d) {
      return d.replace(/^\/\*\s*# sourceMappingURL=/, "").trim();
    }
    isMap(d) {
      return typeof d != "object" ? !1 : typeof d.mappings == "string" || typeof d._mappings == "string" || Array.isArray(d.sections);
    }
    loadAnnotation(d) {
      let a = d.match(/\/\*\s*# sourceMappingURL=/gm);
      if (!a) return;
      let h = d.lastIndexOf(a.pop()), u = d.indexOf("*/", h);
      h > -1 && u > -1 && (this.annotation = this.getAnnotationURL(d.substring(h, u)));
    }
    loadFile(d) {
      if (this.root = i(d), r(d))
        return this.mapFile = d, n(d, "utf-8").toString().trim();
    }
    loadMap(d, a) {
      if (a === !1) return !1;
      if (a) {
        if (typeof a == "string")
          return a;
        if (typeof a == "function") {
          let h = a(d);
          if (h) {
            let u = this.loadFile(h);
            if (!u)
              throw new Error(
                "Unable to load previous source map: " + h.toString()
              );
            return u;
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
          return d && (h = s(i(d), h)), this.loadFile(h);
        }
      }
    }
    startWith(d, a) {
      return d ? d.substr(0, a.length) === a : !1;
    }
    withContent() {
      return !!(this.consumer().sourcesContent && this.consumer().sourcesContent.length > 0);
    }
  }
  return oa = c, c.default = c, oa;
}
var aa, id;
function _s() {
  if (id) return aa;
  id = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = lr, { fileURLToPath: r, pathToFileURL: n } = lr, { isAbsolute: i, resolve: s } = lr, { nanoid: o } = /* @__PURE__ */ Lv(), c = lr, l = cl(), d = Jp(), a = Symbol("fromOffsetCache"), h = !!(e && t), u = !!(s && i);
  class p {
    constructor(f, y = {}) {
      if (f === null || typeof f > "u" || typeof f == "object" && !f.toString)
        throw new Error(`PostCSS received ${f} instead of CSS string`);
      if (this.css = f.toString(), this.css[0] === "\uFEFF" || this.css[0] === "￾" ? (this.hasBOM = !0, this.css = this.css.slice(1)) : this.hasBOM = !1, y.from && (!u || /^\w+:\/\//.test(y.from) || i(y.from) ? this.file = y.from : this.file = s(y.from)), u && h) {
        let M = new d(this.css, y);
        if (M.text) {
          this.map = M;
          let v = M.consumer().file;
          !this.file && v && (this.file = this.mapResolve(v));
        }
      }
      this.file || (this.id = "<input css " + o(6) + ">"), this.map && (this.map.file = this.from);
    }
    error(f, y, M, v = {}) {
      let w, L, E;
      if (y && typeof y == "object") {
        let T = y, P = M;
        if (typeof T.offset == "number") {
          let D = this.fromOffset(T.offset);
          y = D.line, M = D.col;
        } else
          y = T.line, M = T.column;
        if (typeof P.offset == "number") {
          let D = this.fromOffset(P.offset);
          L = D.line, E = D.col;
        } else
          L = P.line, E = P.column;
      } else if (!M) {
        let T = this.fromOffset(y);
        y = T.line, M = T.col;
      }
      let S = this.origin(y, M, L, E);
      return S ? w = new l(
        f,
        S.endLine === void 0 ? S.line : { column: S.column, line: S.line },
        S.endLine === void 0 ? S.column : { column: S.endColumn, line: S.endLine },
        S.source,
        S.file,
        v.plugin
      ) : w = new l(
        f,
        L === void 0 ? y : { column: M, line: y },
        L === void 0 ? M : { column: E, line: L },
        this.css,
        this.file,
        v.plugin
      ), w.input = { column: M, endColumn: E, endLine: L, line: y, source: this.css }, this.file && (n && (w.input.url = n(this.file).toString()), w.input.file = this.file), w;
    }
    fromOffset(f) {
      let y, M;
      if (this[a])
        M = this[a];
      else {
        let w = this.css.split(`
`);
        M = new Array(w.length);
        let L = 0;
        for (let E = 0, S = w.length; E < S; E++)
          M[E] = L, L += w[E].length + 1;
        this[a] = M;
      }
      y = M[M.length - 1];
      let v = 0;
      if (f >= y)
        v = M.length - 1;
      else {
        let w = M.length - 2, L;
        for (; v < w; )
          if (L = v + (w - v >> 1), f < M[L])
            w = L - 1;
          else if (f >= M[L + 1])
            v = L + 1;
          else {
            v = L;
            break;
          }
      }
      return {
        col: f - M[v] + 1,
        line: v + 1
      };
    }
    mapResolve(f) {
      return /^\w+:\/\//.test(f) ? f : s(this.map.consumer().sourceRoot || this.map.root || ".", f);
    }
    origin(f, y, M, v) {
      if (!this.map) return !1;
      let w = this.map.consumer(), L = w.originalPositionFor({ column: y, line: f });
      if (!L.source) return !1;
      let E;
      typeof M == "number" && (E = w.originalPositionFor({ column: v, line: M }));
      let S;
      i(L.source) ? S = n(L.source) : S = new URL(
        L.source,
        this.map.consumer().sourceRoot || n(this.map.mapFile)
      );
      let T = {
        column: L.column,
        endColumn: E && E.column,
        endLine: E && E.line,
        line: L.line,
        url: S.toString()
      };
      if (S.protocol === "file:")
        if (r)
          T.file = r(S);
        else
          throw new Error("file: protocol is not available in this PostCSS build");
      let P = w.sourceContentFor(L.source);
      return P && (T.source = P), T;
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
var la, sd;
function Zp() {
  if (sd) return la;
  sd = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = lr, { dirname: r, relative: n, resolve: i, sep: s } = lr, { pathToFileURL: o } = lr, c = _s(), l = !!(e && t), d = !!(r && i && n && s);
  class a {
    constructor(u, p, g, f) {
      this.stringify = u, this.mapOpts = g.map || {}, this.root = p, this.opts = g, this.css = f, this.originalCSS = f, this.usesFileUrls = !this.mapOpts.from && this.mapOpts.absolute, this.memoizedFileURLs = /* @__PURE__ */ new Map(), this.memoizedPaths = /* @__PURE__ */ new Map(), this.memoizedURLs = /* @__PURE__ */ new Map();
    }
    addAnnotation() {
      let u;
      this.isInline() ? u = "data:application/json;base64," + this.toBase64(this.map.toString()) : typeof this.mapOpts.annotation == "string" ? u = this.mapOpts.annotation : typeof this.mapOpts.annotation == "function" ? u = this.mapOpts.annotation(this.opts.to, this.root) : u = this.outputFile() + ".map";
      let p = `
`;
      this.css.includes(`\r
`) && (p = `\r
`), this.css += p + "/*# sourceMappingURL=" + u + " */";
    }
    applyPrevMaps() {
      for (let u of this.previous()) {
        let p = this.toUrl(this.path(u.file)), g = u.root || r(u.file), f;
        this.mapOpts.sourcesContent === !1 ? (f = new e(u.text), f.sourcesContent && (f.sourcesContent = null)) : f = u.consumer(), this.map.applySourceMap(f, p, this.toUrl(this.path(g)));
      }
    }
    clearAnnotation() {
      if (this.mapOpts.annotation !== !1)
        if (this.root) {
          let u;
          for (let p = this.root.nodes.length - 1; p >= 0; p--)
            u = this.root.nodes[p], u.type === "comment" && u.text.indexOf("# sourceMappingURL=") === 0 && this.root.removeChild(p);
        } else this.css && (this.css = this.css.replace(/\n*?\/\*#[\S\s]*?\*\/$/gm, ""));
    }
    generate() {
      if (this.clearAnnotation(), d && l && this.isMap())
        return this.generateMap();
      {
        let u = "";
        return this.stringify(this.root, (p) => {
          u += p;
        }), [u];
      }
    }
    generateMap() {
      if (this.root)
        this.generateString();
      else if (this.previous().length === 1) {
        let u = this.previous()[0].consumer();
        u.file = this.outputFile(), this.map = t.fromSourceMap(u, {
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
      let u = 1, p = 1, g = "<no source>", f = {
        generated: { column: 0, line: 0 },
        original: { column: 0, line: 0 },
        source: ""
      }, y, M;
      this.stringify(this.root, (v, w, L) => {
        if (this.css += v, w && L !== "end" && (f.generated.line = u, f.generated.column = p - 1, w.source && w.source.start ? (f.source = this.sourcePath(w), f.original.line = w.source.start.line, f.original.column = w.source.start.column - 1, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, this.map.addMapping(f))), y = v.match(/\n/g), y ? (u += y.length, M = v.lastIndexOf(`
`), p = v.length - M) : p += v.length, w && L !== "start") {
          let E = w.parent || { raws: {} };
          (!(w.type === "decl" || w.type === "atrule" && !w.nodes) || w !== E.last || E.raws.semicolon) && (w.source && w.source.end ? (f.source = this.sourcePath(w), f.original.line = w.source.end.line, f.original.column = w.source.end.column - 1, f.generated.line = u, f.generated.column = p - 2, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, f.generated.line = u, f.generated.column = p - 1, this.map.addMapping(f)));
        }
      });
    }
    isAnnotation() {
      return this.isInline() ? !0 : typeof this.mapOpts.annotation < "u" ? this.mapOpts.annotation : this.previous().length ? this.previous().some((u) => u.annotation) : !0;
    }
    isInline() {
      if (typeof this.mapOpts.inline < "u")
        return this.mapOpts.inline;
      let u = this.mapOpts.annotation;
      return typeof u < "u" && u !== !0 ? !1 : this.previous().length ? this.previous().some((p) => p.inline) : !0;
    }
    isMap() {
      return typeof this.opts.map < "u" ? !!this.opts.map : this.previous().length > 0;
    }
    isSourcesContent() {
      return typeof this.mapOpts.sourcesContent < "u" ? this.mapOpts.sourcesContent : this.previous().length ? this.previous().some((u) => u.withContent()) : !0;
    }
    outputFile() {
      return this.opts.to ? this.path(this.opts.to) : this.opts.from ? this.path(this.opts.from) : "to.css";
    }
    path(u) {
      if (this.mapOpts.absolute || u.charCodeAt(0) === 60 || /^\w+:\/\//.test(u)) return u;
      let p = this.memoizedPaths.get(u);
      if (p) return p;
      let g = this.opts.to ? r(this.opts.to) : ".";
      typeof this.mapOpts.annotation == "string" && (g = r(i(g, this.mapOpts.annotation)));
      let f = n(g, u);
      return this.memoizedPaths.set(u, f), f;
    }
    previous() {
      if (!this.previousMaps)
        if (this.previousMaps = [], this.root)
          this.root.walk((u) => {
            if (u.source && u.source.input.map) {
              let p = u.source.input.map;
              this.previousMaps.includes(p) || this.previousMaps.push(p);
            }
          });
        else {
          let u = new c(this.originalCSS, this.opts);
          u.map && this.previousMaps.push(u.map);
        }
      return this.previousMaps;
    }
    setSourcesContent() {
      let u = {};
      if (this.root)
        this.root.walk((p) => {
          if (p.source) {
            let g = p.source.input.from;
            if (g && !u[g]) {
              u[g] = !0;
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
    sourcePath(u) {
      return this.mapOpts.from ? this.toUrl(this.mapOpts.from) : this.usesFileUrls ? this.toFileUrl(u.source.input.from) : this.toUrl(this.path(u.source.input.from));
    }
    toBase64(u) {
      return Buffer ? Buffer.from(u).toString("base64") : window.btoa(unescape(encodeURIComponent(u)));
    }
    toFileUrl(u) {
      let p = this.memoizedFileURLs.get(u);
      if (p) return p;
      if (o) {
        let g = o(u).toString();
        return this.memoizedFileURLs.set(u, g), g;
      } else
        throw new Error(
          "`map.absolute` option is not available in this PostCSS build"
        );
    }
    toUrl(u) {
      let p = this.memoizedURLs.get(u);
      if (p) return p;
      s === "\\" && (u = u.replace(/\\/g, "/"));
      let g = encodeURI(u).replace(/[#?]/g, encodeURIComponent);
      return this.memoizedURLs.set(u, g), g;
    }
  }
  return la = a, la;
}
var ca, od;
function Is() {
  if (od) return ca;
  od = 1;
  let e = As();
  class t extends e {
    constructor(n) {
      super(n), this.type = "comment";
    }
  }
  return ca = t, t.default = t, ca;
}
var ua, ad;
function kn() {
  if (ad) return ua;
  ad = 1;
  let { isClean: e, my: t } = ul(), r = Ls(), n = Is(), i = As(), s, o, c, l;
  function d(u) {
    return u.map((p) => (p.nodes && (p.nodes = d(p.nodes)), delete p.source, p));
  }
  function a(u) {
    if (u[e] = !1, u.proxyOf.nodes)
      for (let p of u.proxyOf.nodes)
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
            ...f.map((y) => typeof y == "function" ? (M, v) => y(M.toProxy(), v) : y)
          ) : g === "every" || g === "some" ? (f) => p[g](
            (y, ...M) => f(y.toProxy(), ...M)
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
      for (let v of y) this.proxyOf.nodes.splice(f + 1, 0, v);
      let M;
      for (let v in this.indexes)
        M = this.indexes[v], f < M && (this.indexes[v] = M + y.length);
      return this.markDirty(), this;
    }
    insertBefore(p, g) {
      let f = this.index(p), y = f === 0 ? "prepend" : !1, M = this.normalize(g, this.proxyOf.nodes[f], y).reverse();
      f = this.index(p);
      for (let w of M) this.proxyOf.nodes.splice(f, 0, w);
      let v;
      for (let w in this.indexes)
        v = this.indexes[w], f <= v && (this.indexes[w] = v + M.length);
      return this.markDirty(), this;
    }
    normalize(p, g) {
      if (typeof p == "string")
        p = d(s(p).nodes);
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
        p = [new o(p)];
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
        } catch (M) {
          throw g.addToError(M);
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
  return h.registerParse = (u) => {
    s = u;
  }, h.registerRule = (u) => {
    o = u;
  }, h.registerAtRule = (u) => {
    c = u;
  }, h.registerRoot = (u) => {
    l = u;
  }, ua = h, h.default = h, h.rebuild = (u) => {
    u.type === "atrule" ? Object.setPrototypeOf(u, c.prototype) : u.type === "rule" ? Object.setPrototypeOf(u, o.prototype) : u.type === "decl" ? Object.setPrototypeOf(u, r.prototype) : u.type === "comment" ? Object.setPrototypeOf(u, n.prototype) : u.type === "root" && Object.setPrototypeOf(u, l.prototype), u[t] = !0, u.nodes && u.nodes.forEach((p) => {
      h.rebuild(p);
    });
  }, ua;
}
var da, ld;
function dl() {
  if (ld) return da;
  ld = 1;
  let e = kn(), t, r;
  class n extends e {
    constructor(s) {
      super({ type: "document", ...s }), this.nodes || (this.nodes = []);
    }
    toResult(s = {}) {
      return new t(new r(), this, s).stringify();
    }
  }
  return n.registerLazyResult = (i) => {
    t = i;
  }, n.registerProcessor = (i) => {
    r = i;
  }, da = n, n.default = n, da;
}
var pa, cd;
function Qp() {
  if (cd) return pa;
  cd = 1;
  let e = {};
  return pa = function(r) {
    e[r] || (e[r] = !0, typeof console < "u" && console.warn && console.warn(r));
  }, pa;
}
var ha, ud;
function eh() {
  if (ud) return ha;
  ud = 1;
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
var fa, dd;
function pl() {
  if (dd) return fa;
  dd = 1;
  let e = eh();
  class t {
    constructor(n, i, s) {
      this.processor = n, this.messages = [], this.root = i, this.opts = s, this.css = void 0, this.map = void 0;
    }
    toString() {
      return this.css;
    }
    warn(n, i = {}) {
      i.plugin || this.lastPlugin && this.lastPlugin.postcssPlugin && (i.plugin = this.lastPlugin.postcssPlugin);
      let s = new e(n, i);
      return this.messages.push(s), s;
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
var ma, pd;
function _v() {
  if (pd) return ma;
  pd = 1;
  const e = 39, t = 34, r = 92, n = 47, i = 10, s = 32, o = 12, c = 9, l = 13, d = 91, a = 93, h = 40, u = 41, p = 123, g = 125, f = 59, y = 42, M = 58, v = 64, w = /[\t\n\f\r "#'()/;[\\\]{}]/g, L = /[\t\n\f\r !"#'():;@[\\\]{}]|\/(?=\*)/g, E = /.[\r\n"'(/\\]/, S = /[\da-f]/i;
  return ma = function(P, D = {}) {
    let z = P.css.valueOf(), re = D.ignoreErrors, G, _, qe, Xe, ve, ye, Pe, We, Ue, me, tt = z.length, U = 0, te = [], ae = [];
    function ie() {
      return U;
    }
    function be(oe) {
      throw P.error("Unclosed " + oe, U);
    }
    function Ce() {
      return ae.length === 0 && U >= tt;
    }
    function le(oe) {
      if (ae.length) return ae.pop();
      if (U >= tt) return;
      let ze = oe ? oe.ignoreUnclosed : !1;
      switch (G = z.charCodeAt(U), G) {
        case i:
        case s:
        case c:
        case l:
        case o: {
          _ = U;
          do
            _ += 1, G = z.charCodeAt(_);
          while (G === s || G === i || G === c || G === l || G === o);
          me = ["space", z.slice(U, _)], U = _ - 1;
          break;
        }
        case d:
        case a:
        case p:
        case g:
        case M:
        case f:
        case u: {
          let Se = String.fromCharCode(G);
          me = [Se, Se, U];
          break;
        }
        case h: {
          if (We = te.length ? te.pop()[1] : "", Ue = z.charCodeAt(U + 1), We === "url" && Ue !== e && Ue !== t && Ue !== s && Ue !== i && Ue !== c && Ue !== o && Ue !== l) {
            _ = U;
            do {
              if (ye = !1, _ = z.indexOf(")", _ + 1), _ === -1)
                if (re || ze) {
                  _ = U;
                  break;
                } else
                  be("bracket");
              for (Pe = _; z.charCodeAt(Pe - 1) === r; )
                Pe -= 1, ye = !ye;
            } while (ye);
            me = ["brackets", z.slice(U, _ + 1), U, _], U = _;
          } else
            _ = z.indexOf(")", U + 1), Xe = z.slice(U, _ + 1), _ === -1 || E.test(Xe) ? me = ["(", "(", U] : (me = ["brackets", Xe, U, _], U = _);
          break;
        }
        case e:
        case t: {
          qe = G === e ? "'" : '"', _ = U;
          do {
            if (ye = !1, _ = z.indexOf(qe, _ + 1), _ === -1)
              if (re || ze) {
                _ = U + 1;
                break;
              } else
                be("string");
            for (Pe = _; z.charCodeAt(Pe - 1) === r; )
              Pe -= 1, ye = !ye;
          } while (ye);
          me = ["string", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        case v: {
          w.lastIndex = U + 1, w.test(z), w.lastIndex === 0 ? _ = z.length - 1 : _ = w.lastIndex - 2, me = ["at-word", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        case r: {
          for (_ = U, ve = !0; z.charCodeAt(_ + 1) === r; )
            _ += 1, ve = !ve;
          if (G = z.charCodeAt(_ + 1), ve && G !== n && G !== s && G !== i && G !== c && G !== l && G !== o && (_ += 1, S.test(z.charAt(_)))) {
            for (; S.test(z.charAt(_ + 1)); )
              _ += 1;
            z.charCodeAt(_ + 1) === s && (_ += 1);
          }
          me = ["word", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        default: {
          G === n && z.charCodeAt(U + 1) === y ? (_ = z.indexOf("*/", U + 2) + 1, _ === 0 && (re || ze ? _ = z.length : be("comment")), me = ["comment", z.slice(U, _ + 1), U, _], U = _) : (L.lastIndex = U + 1, L.test(z), L.lastIndex === 0 ? _ = z.length - 1 : _ = L.lastIndex - 2, me = ["word", z.slice(U, _ + 1), U, _], te.push(me), U = _);
          break;
        }
      }
      return U++, me;
    }
    function mt(oe) {
      ae.push(oe);
    }
    return {
      back: mt,
      endOfFile: Ce,
      nextToken: le,
      position: ie
    };
  }, ma;
}
var ga, hd;
function hl() {
  if (hd) return ga;
  hd = 1;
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
var ya, fd;
function wi() {
  if (fd) return ya;
  fd = 1;
  let e = kn(), t, r;
  class n extends e {
    constructor(s) {
      super(s), this.type = "root", this.nodes || (this.nodes = []);
    }
    normalize(s, o, c) {
      let l = super.normalize(s);
      if (o) {
        if (c === "prepend")
          this.nodes.length > 1 ? o.raws.before = this.nodes[1].raws.before : delete o.raws.before;
        else if (this.first !== o)
          for (let d of l)
            d.raws.before = o.raws.before;
      }
      return l;
    }
    removeChild(s, o) {
      let c = this.index(s);
      return !o && c === 0 && this.nodes.length > 1 && (this.nodes[1].raws.before = this.nodes[c].raws.before), super.removeChild(s);
    }
    toResult(s = {}) {
      return new t(new r(), this, s).stringify();
    }
  }
  return n.registerLazyResult = (i) => {
    t = i;
  }, n.registerProcessor = (i) => {
    r = i;
  }, ya = n, n.default = n, e.registerRoot(n), ya;
}
var ba, md;
function th() {
  if (md) return ba;
  md = 1;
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
      let i = [], s = "", o = !1, c = 0, l = !1, d = "", a = !1;
      for (let h of t)
        a ? a = !1 : h === "\\" ? a = !0 : l ? h === d && (l = !1) : h === '"' || h === "'" ? (l = !0, d = h) : h === "(" ? c += 1 : h === ")" ? c > 0 && (c -= 1) : c === 0 && r.includes(h) && (o = !0), o ? (s !== "" && i.push(s.trim()), s = "", o = !1) : s += h;
      return (n || s !== "") && i.push(s.trim()), i;
    }
  };
  return ba = e, e.default = e, ba;
}
var ka, gd;
function fl() {
  if (gd) return ka;
  gd = 1;
  let e = kn(), t = th();
  class r extends e {
    constructor(i) {
      super(i), this.type = "rule", this.nodes || (this.nodes = []);
    }
    get selectors() {
      return t.comma(this.selector);
    }
    set selectors(i) {
      let s = this.selector ? this.selector.match(/,\s*/) : null, o = s ? s[0] : "," + this.raw("between", "beforeOpen");
      this.selector = i.join(o);
    }
  }
  return ka = r, r.default = r, e.registerRule(r), ka;
}
var va, yd;
function Iv() {
  if (yd) return va;
  yd = 1;
  let e = Ls(), t = _v(), r = Is(), n = hl(), i = wi(), s = fl();
  const o = {
    empty: !0,
    space: !0
  };
  function c(d) {
    for (let a = d.length - 1; a >= 0; a--) {
      let h = d[a], u = h[3] || h[2];
      if (u) return u;
    }
  }
  class l {
    constructor(a) {
      this.input = a, this.root = new i(), this.current = this.root, this.spaces = "", this.semicolon = !1, this.createTokenizer(), this.root.source = { input: a, start: { column: 1, line: 1, offset: 0 } };
    }
    atrule(a) {
      let h = new n();
      h.name = a[1].slice(1), h.name === "" && this.unnamedAtrule(h, a), this.init(h, a[2]);
      let u, p, g, f = !1, y = !1, M = [], v = [];
      for (; !this.tokenizer.endOfFile(); ) {
        if (a = this.tokenizer.nextToken(), u = a[0], u === "(" || u === "[" ? v.push(u === "(" ? ")" : "]") : u === "{" && v.length > 0 ? v.push("}") : u === v[v.length - 1] && v.pop(), v.length === 0)
          if (u === ";") {
            h.source.end = this.getPosition(a[2]), h.source.end.offset++, this.semicolon = !0;
            break;
          } else if (u === "{") {
            y = !0;
            break;
          } else if (u === "}") {
            if (M.length > 0) {
              for (g = M.length - 1, p = M[g]; p && p[0] === "space"; )
                p = M[--g];
              p && (h.source.end = this.getPosition(p[3] || p[2]), h.source.end.offset++);
            }
            this.end(a);
            break;
          } else
            M.push(a);
        else
          M.push(a);
        if (this.tokenizer.endOfFile()) {
          f = !0;
          break;
        }
      }
      h.raws.between = this.spacesAndCommentsFromEnd(M), M.length ? (h.raws.afterName = this.spacesAndCommentsFromStart(M), this.raw(h, "params", M), f && (a = M[M.length - 1], h.source.end = this.getPosition(a[3] || a[2]), h.source.end.offset++, this.spaces = h.raws.between, h.raws.between = "")) : (h.raws.afterName = "", h.params = ""), y && (h.nodes = [], this.current = h);
    }
    checkMissedSemicolon(a) {
      let h = this.colon(a);
      if (h === !1) return;
      let u = 0, p;
      for (let g = h - 1; g >= 0 && (p = a[g], !(p[0] !== "space" && (u += 1, u === 2))); g--)
        ;
      throw this.input.error(
        "Missed semicolon",
        p[0] === "word" ? p[3] + 1 : p[2]
      );
    }
    colon(a) {
      let h = 0, u, p, g;
      for (let [f, y] of a.entries()) {
        if (u = y, p = u[0], p === "(" && (h += 1), p === ")" && (h -= 1), h === 0 && p === ":")
          if (!g)
            this.doubleColon(u);
          else {
            if (g[0] === "word" && g[1] === "progid")
              continue;
            return f;
          }
        g = u;
      }
      return !1;
    }
    comment(a) {
      let h = new r();
      this.init(h, a[2]), h.source.end = this.getPosition(a[3] || a[2]), h.source.end.offset++;
      let u = a[1].slice(2, -2);
      if (/^\s*$/.test(u))
        h.text = "", h.raws.left = u, h.raws.right = "";
      else {
        let p = u.match(/^(\s*)([^]*\S)(\s*)$/);
        h.text = p[2], h.raws.left = p[1], h.raws.right = p[3];
      }
    }
    createTokenizer() {
      this.tokenizer = t(this.input);
    }
    decl(a, h) {
      let u = new e();
      this.init(u, a[0][2]);
      let p = a[a.length - 1];
      for (p[0] === ";" && (this.semicolon = !0, a.pop()), u.source.end = this.getPosition(
        p[3] || p[2] || c(a)
      ), u.source.end.offset++; a[0][0] !== "word"; )
        a.length === 1 && this.unknownWord(a), u.raws.before += a.shift()[1];
      for (u.source.start = this.getPosition(a[0][2]), u.prop = ""; a.length; ) {
        let v = a[0][0];
        if (v === ":" || v === "space" || v === "comment")
          break;
        u.prop += a.shift()[1];
      }
      u.raws.between = "";
      let g;
      for (; a.length; )
        if (g = a.shift(), g[0] === ":") {
          u.raws.between += g[1];
          break;
        } else
          g[0] === "word" && /\w/.test(g[1]) && this.unknownWord([g]), u.raws.between += g[1];
      (u.prop[0] === "_" || u.prop[0] === "*") && (u.raws.before += u.prop[0], u.prop = u.prop.slice(1));
      let f = [], y;
      for (; a.length && (y = a[0][0], !(y !== "space" && y !== "comment")); )
        f.push(a.shift());
      this.precheckMissedSemicolon(a);
      for (let v = a.length - 1; v >= 0; v--) {
        if (g = a[v], g[1].toLowerCase() === "!important") {
          u.important = !0;
          let w = this.stringFrom(a, v);
          w = this.spacesFromEnd(a) + w, w !== " !important" && (u.raws.important = w);
          break;
        } else if (g[1].toLowerCase() === "important") {
          let w = a.slice(0), L = "";
          for (let E = v; E > 0; E--) {
            let S = w[E][0];
            if (L.trim().indexOf("!") === 0 && S !== "space")
              break;
            L = w.pop()[1] + L;
          }
          L.trim().indexOf("!") === 0 && (u.important = !0, u.raws.important = L, a = w);
        }
        if (g[0] !== "space" && g[0] !== "comment")
          break;
      }
      a.some((v) => v[0] !== "space" && v[0] !== "comment") && (u.raws.between += f.map((v) => v[1]).join(""), f = []), this.raw(u, "value", f.concat(a), h), u.value.includes(":") && !h && this.checkMissedSemicolon(a);
    }
    doubleColon(a) {
      throw this.input.error(
        "Double colon",
        { offset: a[2] },
        { offset: a[2] + a[1].length }
      );
    }
    emptyRule(a) {
      let h = new s();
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
      let h = !1, u = null, p = !1, g = null, f = [], y = a[1].startsWith("--"), M = [], v = a;
      for (; v; ) {
        if (u = v[0], M.push(v), u === "(" || u === "[")
          g || (g = v), f.push(u === "(" ? ")" : "]");
        else if (y && p && u === "{")
          g || (g = v), f.push("}");
        else if (f.length === 0)
          if (u === ";")
            if (p) {
              this.decl(M, y);
              return;
            } else
              break;
          else if (u === "{") {
            this.rule(M);
            return;
          } else if (u === "}") {
            this.tokenizer.back(M.pop()), h = !0;
            break;
          } else u === ":" && (p = !0);
        else u === f[f.length - 1] && (f.pop(), f.length === 0 && (g = null));
        v = this.tokenizer.nextToken();
      }
      if (this.tokenizer.endOfFile() && (h = !0), f.length > 0 && this.unclosedBracket(g), h && p) {
        if (!y)
          for (; M.length && (v = M[M.length - 1][0], !(v !== "space" && v !== "comment")); )
            this.tokenizer.back(M.pop());
        this.decl(M, y);
      } else
        this.unknownWord(M);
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
    raw(a, h, u, p) {
      let g, f, y = u.length, M = "", v = !0, w, L;
      for (let E = 0; E < y; E += 1)
        g = u[E], f = g[0], f === "space" && E === y - 1 && !p ? v = !1 : f === "comment" ? (L = u[E - 1] ? u[E - 1][0] : "empty", w = u[E + 1] ? u[E + 1][0] : "empty", !o[L] && !o[w] ? M.slice(-1) === "," ? v = !1 : M += g[1] : v = !1) : M += g[1];
      if (!v) {
        let E = u.reduce((S, T) => S + T[1], "");
        a.raws[h] = { raw: E, value: M };
      }
      a[h] = M;
    }
    rule(a) {
      a.pop();
      let h = new s();
      this.init(h, a[0][2]), h.raws.between = this.spacesAndCommentsFromEnd(a), this.raw(h, "selector", a), this.current = h;
    }
    spacesAndCommentsFromEnd(a) {
      let h, u = "";
      for (; a.length && (h = a[a.length - 1][0], !(h !== "space" && h !== "comment")); )
        u = a.pop()[1] + u;
      return u;
    }
    // Errors
    spacesAndCommentsFromStart(a) {
      let h, u = "";
      for (; a.length && (h = a[0][0], !(h !== "space" && h !== "comment")); )
        u += a.shift()[1];
      return u;
    }
    spacesFromEnd(a) {
      let h, u = "";
      for (; a.length && (h = a[a.length - 1][0], h === "space"); )
        u = a.pop()[1] + u;
      return u;
    }
    stringFrom(a, h) {
      let u = "";
      for (let p = h; p < a.length; p++)
        u += a[p][1];
      return a.splice(h, a.length - h), u;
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
var wa, bd;
function ml() {
  if (bd) return wa;
  bd = 1;
  let e = kn(), t = Iv(), r = _s();
  function n(i, s) {
    let o = new r(i, s), c = new t(o);
    try {
      c.parse();
    } catch (l) {
      throw process.env.NODE_ENV !== "production" && l.name === "CssSyntaxError" && s && s.from && (/\.scss$/i.test(s.from) ? l.message += `
You tried to parse SCSS with the standard CSS parser; try again with the postcss-scss parser` : /\.sass/i.test(s.from) ? l.message += `
You tried to parse Sass with the standard CSS parser; try again with the postcss-sass parser` : /\.less$/i.test(s.from) && (l.message += `
You tried to parse Less with the standard CSS parser; try again with the postcss-less parser`)), l;
    }
    return c.root;
  }
  return wa = n, n.default = n, e.registerParse(n), wa;
}
var xa, kd;
function rh() {
  if (kd) return xa;
  kd = 1;
  let { isClean: e, my: t } = ul(), r = Zp(), n = Ts(), i = kn(), s = dl(), o = Qp(), c = pl(), l = ml(), d = wi();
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
  }, u = {
    Once: !0,
    postcssPlugin: !0,
    prepare: !0
  }, p = 0;
  function g(L) {
    return typeof L == "object" && typeof L.then == "function";
  }
  function f(L) {
    let E = !1, S = a[L.type];
    return L.type === "decl" ? E = L.prop.toLowerCase() : L.type === "atrule" && (E = L.name.toLowerCase()), E && L.append ? [
      S,
      S + "-" + E,
      p,
      S + "Exit",
      S + "Exit-" + E
    ] : E ? [S, S + "-" + E, S + "Exit", S + "Exit-" + E] : L.append ? [S, p, S + "Exit"] : [S, S + "Exit"];
  }
  function y(L) {
    let E;
    return L.type === "document" ? E = ["Document", p, "DocumentExit"] : L.type === "root" ? E = ["Root", p, "RootExit"] : E = f(L), {
      eventIndex: 0,
      events: E,
      iterator: 0,
      node: L,
      visitorIndex: 0,
      visitors: []
    };
  }
  function M(L) {
    return L[e] = !1, L.nodes && L.nodes.forEach((E) => M(E)), L;
  }
  let v = {};
  class w {
    constructor(E, S, T) {
      this.stringified = !1, this.processed = !1;
      let P;
      if (typeof S == "object" && S !== null && (S.type === "root" || S.type === "document"))
        P = M(S);
      else if (S instanceof w || S instanceof c)
        P = M(S.root), S.map && (typeof T.map > "u" && (T.map = {}), T.map.inline || (T.map.inline = !1), T.map.prev = S.map);
      else {
        let D = l;
        T.syntax && (D = T.syntax.parse), T.parser && (D = T.parser), D.parse && (D = D.parse);
        try {
          P = D(S, T);
        } catch (z) {
          this.processed = !0, this.error = z;
        }
        P && !P[t] && i.rebuild(P);
      }
      this.result = new c(E, P, T), this.helpers = { ...v, postcss: v, result: this.result }, this.plugins = this.processor.plugins.map((D) => typeof D == "object" && D.prepare ? { ...D, ...D.prepare(this.result) } : D);
    }
    async() {
      return this.error ? Promise.reject(this.error) : this.processed ? Promise.resolve(this.result) : (this.processing || (this.processing = this.runAsync()), this.processing);
    }
    catch(E) {
      return this.async().catch(E);
    }
    finally(E) {
      return this.async().then(E, E);
    }
    getAsyncError() {
      throw new Error("Use process(css).then(cb) to work with async plugins");
    }
    handleError(E, S) {
      let T = this.result.lastPlugin;
      try {
        if (S && S.addToError(E), this.error = E, E.name === "CssSyntaxError" && !E.plugin)
          E.plugin = T.postcssPlugin, E.setMessage();
        else if (T.postcssVersion && process.env.NODE_ENV !== "production") {
          let P = T.postcssPlugin, D = T.postcssVersion, z = this.result.processor.version, re = D.split("."), G = z.split(".");
          (re[0] !== G[0] || parseInt(re[1]) > parseInt(G[1])) && console.error(
            "Unknown error from PostCSS plugin. Your current PostCSS version is " + z + ", but " + P + " uses " + D + ". Perhaps this is the source of the error below."
          );
        }
      } catch (P) {
        console && console.error && console.error(P);
      }
      return E;
    }
    prepareVisitors() {
      this.listeners = {};
      let E = (S, T, P) => {
        this.listeners[T] || (this.listeners[T] = []), this.listeners[T].push([S, P]);
      };
      for (let S of this.plugins)
        if (typeof S == "object")
          for (let T in S) {
            if (!h[T] && /^[A-Z]/.test(T))
              throw new Error(
                `Unknown event ${T} in ${S.postcssPlugin}. Try to update PostCSS (${this.processor.version} now).`
              );
            if (!u[T])
              if (typeof S[T] == "object")
                for (let P in S[T])
                  P === "*" ? E(S, T, S[T][P]) : E(
                    S,
                    T + "-" + P.toLowerCase(),
                    S[T][P]
                  );
              else typeof S[T] == "function" && E(S, T, S[T]);
          }
      this.hasListener = Object.keys(this.listeners).length > 0;
    }
    async runAsync() {
      this.plugin = 0;
      for (let E = 0; E < this.plugins.length; E++) {
        let S = this.plugins[E], T = this.runOnRoot(S);
        if (g(T))
          try {
            await T;
          } catch (P) {
            throw this.handleError(P);
          }
      }
      if (this.prepareVisitors(), this.hasListener) {
        let E = this.result.root;
        for (; !E[e]; ) {
          E[e] = !0;
          let S = [y(E)];
          for (; S.length > 0; ) {
            let T = this.visitTick(S);
            if (g(T))
              try {
                await T;
              } catch (P) {
                let D = S[S.length - 1].node;
                throw this.handleError(P, D);
              }
          }
        }
        if (this.listeners.OnceExit)
          for (let [S, T] of this.listeners.OnceExit) {
            this.result.lastPlugin = S;
            try {
              if (E.type === "document") {
                let P = E.nodes.map(
                  (D) => T(D, this.helpers)
                );
                await Promise.all(P);
              } else
                await T(E, this.helpers);
            } catch (P) {
              throw this.handleError(P);
            }
          }
      }
      return this.processed = !0, this.stringify();
    }
    runOnRoot(E) {
      this.result.lastPlugin = E;
      try {
        if (typeof E == "object" && E.Once) {
          if (this.result.root.type === "document") {
            let S = this.result.root.nodes.map(
              (T) => E.Once(T, this.helpers)
            );
            return g(S[0]) ? Promise.all(S) : S;
          }
          return E.Once(this.result.root, this.helpers);
        } else if (typeof E == "function")
          return E(this.result.root, this.result);
      } catch (S) {
        throw this.handleError(S);
      }
    }
    stringify() {
      if (this.error) throw this.error;
      if (this.stringified) return this.result;
      this.stringified = !0, this.sync();
      let E = this.result.opts, S = n;
      E.syntax && (S = E.syntax.stringify), E.stringifier && (S = E.stringifier), S.stringify && (S = S.stringify);
      let P = new r(S, this.result.root, this.result.opts).generate();
      return this.result.css = P[0], this.result.map = P[1], this.result;
    }
    sync() {
      if (this.error) throw this.error;
      if (this.processed) return this.result;
      if (this.processed = !0, this.processing)
        throw this.getAsyncError();
      for (let E of this.plugins) {
        let S = this.runOnRoot(E);
        if (g(S))
          throw this.getAsyncError();
      }
      if (this.prepareVisitors(), this.hasListener) {
        let E = this.result.root;
        for (; !E[e]; )
          E[e] = !0, this.walkSync(E);
        if (this.listeners.OnceExit)
          if (E.type === "document")
            for (let S of E.nodes)
              this.visitSync(this.listeners.OnceExit, S);
          else
            this.visitSync(this.listeners.OnceExit, E);
      }
      return this.result;
    }
    then(E, S) {
      return process.env.NODE_ENV !== "production" && ("from" in this.opts || o(
        "Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning."
      )), this.async().then(E, S);
    }
    toString() {
      return this.css;
    }
    visitSync(E, S) {
      for (let [T, P] of E) {
        this.result.lastPlugin = T;
        let D;
        try {
          D = P(S, this.helpers);
        } catch (z) {
          throw this.handleError(z, S.proxyOf);
        }
        if (S.type !== "root" && S.type !== "document" && !S.parent)
          return !0;
        if (g(D))
          throw this.getAsyncError();
      }
    }
    visitTick(E) {
      let S = E[E.length - 1], { node: T, visitors: P } = S;
      if (T.type !== "root" && T.type !== "document" && !T.parent) {
        E.pop();
        return;
      }
      if (P.length > 0 && S.visitorIndex < P.length) {
        let [z, re] = P[S.visitorIndex];
        S.visitorIndex += 1, S.visitorIndex === P.length && (S.visitors = [], S.visitorIndex = 0), this.result.lastPlugin = z;
        try {
          return re(T.toProxy(), this.helpers);
        } catch (G) {
          throw this.handleError(G, T);
        }
      }
      if (S.iterator !== 0) {
        let z = S.iterator, re;
        for (; re = T.nodes[T.indexes[z]]; )
          if (T.indexes[z] += 1, !re[e]) {
            re[e] = !0, E.push(y(re));
            return;
          }
        S.iterator = 0, delete T.indexes[z];
      }
      let D = S.events;
      for (; S.eventIndex < D.length; ) {
        let z = D[S.eventIndex];
        if (S.eventIndex += 1, z === p) {
          T.nodes && T.nodes.length && (T[e] = !0, S.iterator = T.getIterator());
          return;
        } else if (this.listeners[z]) {
          S.visitors = this.listeners[z];
          return;
        }
      }
      E.pop();
    }
    walkSync(E) {
      E[e] = !0;
      let S = f(E);
      for (let T of S)
        if (T === p)
          E.nodes && E.each((P) => {
            P[e] || this.walkSync(P);
          });
        else {
          let P = this.listeners[T];
          if (P && this.visitSync(P, E.toProxy()))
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
  return w.registerPostcss = (L) => {
    v = L;
  }, xa = w, w.default = w, d.registerLazyResult(w), s.registerLazyResult(w), xa;
}
var Sa, vd;
function Ov() {
  if (vd) return Sa;
  vd = 1;
  let e = Zp(), t = Ts(), r = Qp(), n = ml();
  const i = pl();
  class s {
    constructor(c, l, d) {
      l = l.toString(), this.stringified = !1, this._processor = c, this._css = l, this._opts = d, this._map = void 0;
      let a, h = t;
      this.result = new i(this._processor, a, this._opts), this.result.css = l;
      let u = this;
      Object.defineProperty(this.result, "root", {
        get() {
          return u.root;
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
      } catch (d) {
        this.error = d;
      }
      if (this.error)
        throw this.error;
      return this._root = c, c;
    }
    get [Symbol.toStringTag]() {
      return "NoWorkResult";
    }
  }
  return Sa = s, s.default = s, Sa;
}
var Ea, wd;
function Nv() {
  if (wd) return Ea;
  wd = 1;
  let e = Ov(), t = rh(), r = dl(), n = wi();
  class i {
    constructor(o = []) {
      this.version = "8.4.38", this.plugins = this.normalize(o);
    }
    normalize(o) {
      let c = [];
      for (let l of o)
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
    process(o, c = {}) {
      return !this.plugins.length && !c.parser && !c.stringifier && !c.syntax ? new e(this, o, c) : new t(this, o, c);
    }
    use(o) {
      return this.plugins = this.plugins.concat(this.normalize([o])), this;
    }
  }
  return Ea = i, i.default = i, n.registerProcessor(i), r.registerProcessor(i), Ea;
}
var Ca, xd;
function Pv() {
  if (xd) return Ca;
  xd = 1;
  let e = Ls(), t = Jp(), r = Is(), n = hl(), i = _s(), s = wi(), o = fl();
  function c(l, d) {
    if (Array.isArray(l)) return l.map((u) => c(u));
    let { inputs: a, ...h } = l;
    if (a) {
      d = [];
      for (let u of a) {
        let p = { ...u, __proto__: i.prototype };
        p.map && (p.map = {
          ...p.map,
          __proto__: t.prototype
        }), d.push(p);
      }
    }
    if (h.nodes && (h.nodes = l.nodes.map((u) => c(u, d))), h.source) {
      let { inputId: u, ...p } = h.source;
      h.source = p, u != null && (h.source.input = d[u]);
    }
    if (h.type === "root")
      return new s(h);
    if (h.type === "decl")
      return new e(h);
    if (h.type === "rule")
      return new o(h);
    if (h.type === "comment")
      return new r(h);
    if (h.type === "atrule")
      return new n(h);
    throw new Error("Unknown node type: " + l.type);
  }
  return Ca = c, c.default = c, Ca;
}
var Ma, Sd;
function zv() {
  if (Sd) return Ma;
  Sd = 1;
  let e = cl(), t = Ls(), r = rh(), n = kn(), i = Nv(), s = Ts(), o = Pv(), c = dl(), l = eh(), d = Is(), a = hl(), h = pl(), u = _s(), p = ml(), g = th(), f = fl(), y = wi(), M = As();
  function v(...w) {
    return w.length === 1 && Array.isArray(w[0]) && (w = w[0]), new i(w);
  }
  return v.plugin = function(L, E) {
    let S = !1;
    function T(...D) {
      console && console.warn && !S && (S = !0, console.warn(
        L + `: postcss.plugin was deprecated. Migration guide:
https://evilmartians.com/chronicles/postcss-8-plugin-migration`
      ), process.env.LANG && process.env.LANG.startsWith("cn") && console.warn(
        L + `: 里面 postcss.plugin 被弃用. 迁移指南:
https://www.w3ctech.com/topic/2226`
      ));
      let z = E(...D);
      return z.postcssPlugin = L, z.postcssVersion = new i().version, z;
    }
    let P;
    return Object.defineProperty(T, "postcss", {
      get() {
        return P || (P = T()), P;
      }
    }), T.process = function(D, z, re) {
      return v([T(re)]).process(D, z);
    }, T;
  }, v.stringify = s, v.parse = p, v.fromJSON = o, v.list = g, v.comment = (w) => new d(w), v.atRule = (w) => new a(w), v.decl = (w) => new t(w), v.rule = (w) => new f(w), v.root = (w) => new y(w), v.document = (w) => new c(w), v.CssSyntaxError = e, v.Declaration = t, v.Container = n, v.Processor = i, v.Document = c, v.Comment = d, v.Warning = l, v.AtRule = a, v.Result = h, v.Input = u, v.Rule = f, v.Root = y, v.Node = M, r.registerPostcss(v), Ma = v, v.default = v, Ma;
}
var $v = zv();
const Qe = /* @__PURE__ */ Cv($v);
Qe.stringify;
Qe.fromJSON;
Qe.plugin;
Qe.parse;
Qe.list;
Qe.document;
Qe.comment;
Qe.atRule;
Qe.rule;
Qe.decl;
Qe.root;
Qe.CssSyntaxError;
Qe.Declaration;
Qe.Container;
Qe.Processor;
Qe.Document;
Qe.Comment;
Qe.Warning;
Qe.AtRule;
Qe.Result;
Qe.Input;
Qe.Rule;
Qe.Root;
Qe.Node;
class gl {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any
  constructor(...t) {
    Jt(this, "parentElement", null), Jt(this, "parentNode", null), Jt(this, "ownerDocument"), Jt(this, "firstChild", null), Jt(this, "lastChild", null), Jt(this, "previousSibling", null), Jt(this, "nextSibling", null), Jt(this, "ELEMENT_NODE", 1), Jt(this, "TEXT_NODE", 3), Jt(this, "nodeType"), Jt(this, "nodeName"), Jt(this, "RRNodeType");
  }
  get childNodes() {
    const t = [];
    let r = this.firstChild;
    for (; r; )
      t.push(r), r = r.nextSibling;
    return t;
  }
  contains(t) {
    if (t instanceof gl) {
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
const Ed = {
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
}, Cd = {
  Node: ["contains", "getRootNode"],
  ShadowRoot: ["getSelection"],
  Element: [],
  MutationObserver: ["constructor"]
}, Ji = {}, nh = {}, Dv = () => !!globalThis.Zone;
function yl(e) {
  if (Ji[e])
    return Ji[e];
  const t = globalThis[e], r = t.prototype, n = e in Ed ? Ed[e] : void 0, i = !!(n && // @ts-expect-error 2345
  n.every(
    (c) => {
      var l, d;
      return !!((d = (l = Object.getOwnPropertyDescriptor(r, c)) == null ? void 0 : l.get) != null && d.toString().includes("[native code]"));
    }
  )), s = e in Cd ? Cd[e] : void 0, o = !!(s && s.every(
    // @ts-expect-error 2345
    (c) => {
      var l;
      return typeof r[c] == "function" && ((l = r[c]) == null ? void 0 : l.toString().includes("[native code]"));
    }
  ));
  if (i && o && !Dv())
    return Ji[e] = t.prototype, t.prototype;
  try {
    const c = document.createElement("iframe");
    c.style.display = "none", document.body.appendChild(c);
    const l = c.contentWindow;
    if (!l) return t.prototype;
    const d = l[e].prototype;
    if (!d)
      return c.remove(), r;
    const a = navigator.userAgent;
    return a.includes("Safari") && !a.includes("Chrome") ? (c.classList.add("rr-block"), c.setAttribute("__rrwebUntaintedMutationObserver", ""), nh[e] = () => c.remove()) : c.remove(), Ji[e] = d;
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
  const s = yl(e), o = (n = Object.getOwnPropertyDescriptor(
    s,
    r
  )) == null ? void 0 : n.get;
  return o ? (Ra[i] = o, o.call(t)) : t[r];
}
const Ta = {};
function ih(e, t, r) {
  const n = `${e}.${String(r)}`;
  if (Ta[n])
    return Ta[n].bind(
      t
    );
  const s = yl(e)[r];
  return typeof s != "function" ? t[r] : (Ta[n] = s, s.bind(t));
}
function Fv(e) {
  return Rr("Node", e, "ownerDocument");
}
function Uv(e) {
  return Rr("Node", e, "childNodes");
}
function Bv(e) {
  return Rr("Node", e, "parentNode");
}
function qv(e) {
  return Rr("Node", e, "parentElement");
}
function Wv(e) {
  return Rr("Node", e, "textContent");
}
function Hv(e, t) {
  return ih("Node", e, "contains")(t);
}
function jv(e) {
  return ih("Node", e, "getRootNode")();
}
function Yv(e) {
  return !e || !("host" in e) ? null : Rr("ShadowRoot", e, "host");
}
function Vv(e) {
  return e.styleSheets;
}
function Kv(e) {
  return !e || !("shadowRoot" in e) ? null : Rr("Element", e, "shadowRoot");
}
function Xv(e, t) {
  return Rr("Element", e, "querySelector")(t);
}
function Gv(e, t) {
  return Rr("Element", e, "querySelectorAll")(t);
}
function sh() {
  return [
    yl("MutationObserver").constructor,
    nh.MutationObserver ?? (() => {
    })
  ];
}
let yi = Date.now;
/* @__PURE__ */ /[1-9][0-9]{12}/.test(Date.now().toString()) || (yi = () => (/* @__PURE__ */ new Date()).getTime());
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
  ownerDocument: Fv,
  childNodes: Uv,
  parentNode: Bv,
  parentElement: qv,
  textContent: Wv,
  contains: Hv,
  getRootNode: jv,
  host: Yv,
  styleSheets: Vv,
  shadowRoot: Kv,
  querySelector: Xv,
  querySelectorAll: Gv,
  nowTimestamp: yi,
  mutationObserverCtor: sh,
  patch: vn
};
function Rt(e, t, r = document) {
  const n = { capture: !0, passive: !0 };
  return r.addEventListener(e, t, n), () => r.removeEventListener(e, t, n);
}
const Pn = `Please stop import mirror directly. Instead of that,\r
now you can use replayer.getMirror() to access the mirror instance of a replayer,\r
or you can use record.mirror to access the mirror instance during recording.`;
let Md = {
  map: {},
  getId() {
    return console.error(Pn), -1;
  },
  getNode() {
    return console.error(Pn), null;
  },
  removeNodeFromMap() {
    console.error(Pn);
  },
  has() {
    return console.error(Pn), !1;
  },
  reset() {
    console.error(Pn);
  }
};
typeof window < "u" && window.Proxy && window.Reflect && (Md = new Proxy(Md, {
  get(e, t, r) {
    return t === "map" && console.error(Pn), Reflect.get(e, t, r);
  }
}));
function bi(e, t, r = {}) {
  let n = null, i = 0;
  return function(...s) {
    const o = Date.now();
    !i && r.leading === !1 && (i = o);
    const c = t - (o - i), l = this;
    c <= 0 || c > t ? (n && (clearTimeout(n), n = null), i = o, e.apply(l, s)) : !n && r.trailing !== !1 && (n = setTimeout(() => {
      i = r.leading === !1 ? 0 : Date.now(), n = null, e.apply(l, s);
    }, c));
  };
}
function Os(e, t, r, n, i = window) {
  const s = i.Object.getOwnPropertyDescriptor(e, t);
  return i.Object.defineProperty(
    e,
    t,
    n ? r : {
      set(o) {
        setTimeout(() => {
          r.set.call(this, o);
        }, 0), s && s.set && s.set.call(this, o);
      }
    }
  ), () => Os(e, t, s || {}, !0);
}
function oh(e) {
  var t, r, n, i;
  const s = e.document;
  return {
    left: s.scrollingElement ? s.scrollingElement.scrollLeft : e.pageXOffset !== void 0 ? e.pageXOffset : s.documentElement.scrollLeft || (s == null ? void 0 : s.body) && ((t = xe.parentElement(s.body)) == null ? void 0 : t.scrollLeft) || ((r = s == null ? void 0 : s.body) == null ? void 0 : r.scrollLeft) || 0,
    top: s.scrollingElement ? s.scrollingElement.scrollTop : e.pageYOffset !== void 0 ? e.pageYOffset : (s == null ? void 0 : s.documentElement.scrollTop) || (s == null ? void 0 : s.body) && ((n = xe.parentElement(s.body)) == null ? void 0 : n.scrollTop) || ((i = s == null ? void 0 : s.body) == null ? void 0 : i.scrollTop) || 0
  };
}
function ah() {
  return window.innerHeight || document.documentElement && document.documentElement.clientHeight || document.body && document.body.clientHeight;
}
function lh() {
  return window.innerWidth || document.documentElement && document.documentElement.clientWidth || document.body && document.body.clientWidth;
}
function ch(e) {
  return e ? e.nodeType === e.ELEMENT_NODE ? e : xe.parentElement(e) : null;
}
function Tt(e, t, r, n) {
  if (!e)
    return !1;
  const i = ch(e);
  if (!i)
    return !1;
  try {
    if (typeof t == "string") {
      if (i.classList.contains(t) || n && i.closest("." + t) !== null) return !0;
    } else if (fs(i, t, n)) return !0;
  } catch {
  }
  return !!(r && (i.matches(r) || n && i.closest(r) !== null));
}
function Jv(e, t) {
  return t.getId(e) !== -1;
}
function Aa(e, t, r) {
  return e.tagName === "TITLE" && r.headTitleMutations ? !0 : t.getId(e) === gi;
}
function uh(e, t) {
  if (ui(e))
    return !1;
  const r = t.getId(e);
  if (!t.has(r))
    return !0;
  const n = xe.parentNode(e);
  return n && n.nodeType === e.DOCUMENT_NODE ? !1 : n ? uh(n, t) : !0;
}
function qa(e) {
  return !!e.changedTouches;
}
function Zv(e = window) {
  "NodeList" in e && !e.NodeList.prototype.forEach && (e.NodeList.prototype.forEach = Array.prototype.forEach), "DOMTokenList" in e && !e.DOMTokenList.prototype.forEach && (e.DOMTokenList.prototype.forEach = Array.prototype.forEach);
}
function dh(e, t) {
  return !!(e.nodeName === "IFRAME" && t.getMeta(e));
}
function ph(e, t) {
  return !!(e.nodeName === "LINK" && e.nodeType === e.ELEMENT_NODE && e.getAttribute && e.getAttribute("rel") === "stylesheet" && t.getMeta(e));
}
function Wa(e) {
  return e ? e instanceof gl && "shadowRoot" in e ? !!e.shadowRoot : !!xe.shadowRoot(e) : !1;
}
class Qv {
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
function hh(e) {
  var t;
  let r = null;
  return "getRootNode" in e && ((t = xe.getRootNode(e)) == null ? void 0 : t.nodeType) === Node.DOCUMENT_FRAGMENT_NODE && xe.host(xe.getRootNode(e)) && (r = xe.host(xe.getRootNode(e))), r;
}
function e0(e) {
  let t = e, r;
  for (; r = hh(t); )
    t = r;
  return t;
}
function t0(e) {
  const t = xe.ownerDocument(e);
  if (!t) return !1;
  const r = e0(e);
  return xe.contains(t, r);
}
function fh(e) {
  const t = xe.ownerDocument(e);
  return t ? xe.contains(t, e) || t0(e) : !1;
}
var _e = /* @__PURE__ */ ((e) => (e[e.DomContentLoaded = 0] = "DomContentLoaded", e[e.Load = 1] = "Load", e[e.FullSnapshot = 2] = "FullSnapshot", e[e.IncrementalSnapshot = 3] = "IncrementalSnapshot", e[e.Meta = 4] = "Meta", e[e.Custom = 5] = "Custom", e[e.Plugin = 6] = "Plugin", e[e.Asset = 7] = "Asset", e))(_e || {}), Re = /* @__PURE__ */ ((e) => (e[e.Mutation = 0] = "Mutation", e[e.MouseMove = 1] = "MouseMove", e[e.MouseInteraction = 2] = "MouseInteraction", e[e.Scroll = 3] = "Scroll", e[e.ViewportResize = 4] = "ViewportResize", e[e.Input = 5] = "Input", e[e.TouchMove = 6] = "TouchMove", e[e.MediaInteraction = 7] = "MediaInteraction", e[e.StyleSheetRule = 8] = "StyleSheetRule", e[e.CanvasMutation = 9] = "CanvasMutation", e[e.Font = 10] = "Font", e[e.Log = 11] = "Log", e[e.Drag = 12] = "Drag", e[e.StyleDeclaration = 13] = "StyleDeclaration", e[e.Selection = 14] = "Selection", e[e.AdoptedStyleSheet = 15] = "AdoptedStyleSheet", e[e.CustomElement = 16] = "CustomElement", e))(Re || {}), zt = /* @__PURE__ */ ((e) => (e[e.MouseUp = 0] = "MouseUp", e[e.MouseDown = 1] = "MouseDown", e[e.Click = 2] = "Click", e[e.ContextMenu = 3] = "ContextMenu", e[e.DblClick = 4] = "DblClick", e[e.Focus = 5] = "Focus", e[e.Blur = 6] = "Blur", e[e.TouchStart = 7] = "TouchStart", e[e.TouchMove_Departed = 8] = "TouchMove_Departed", e[e.TouchEnd = 9] = "TouchEnd", e[e.TouchCancel = 10] = "TouchCancel", e))(zt || {}), Sr = /* @__PURE__ */ ((e) => (e[e.Mouse = 0] = "Mouse", e[e.Pen = 1] = "Pen", e[e.Touch = 2] = "Touch", e))(Sr || {}), Xn = /* @__PURE__ */ ((e) => (e[e["2D"] = 0] = "2D", e[e.WebGL = 1] = "WebGL", e[e.WebGL2 = 2] = "WebGL2", e))(Xn || {}), zn = /* @__PURE__ */ ((e) => (e[e.Play = 0] = "Play", e[e.Pause = 1] = "Pause", e[e.Seeked = 2] = "Seeked", e[e.VolumeChange = 3] = "VolumeChange", e[e.RateChange = 4] = "RateChange", e))(zn || {}), mh = /* @__PURE__ */ ((e) => (e[e.Document = 0] = "Document", e[e.DocumentType = 1] = "DocumentType", e[e.Element = 2] = "Element", e[e.Text = 3] = "Text", e[e.CDATA = 4] = "CDATA", e[e.Comment = 5] = "Comment", e))(mh || {});
function Rd(e) {
  return "__ln" in e;
}
class r0 {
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
    if (t.__ln = r, t.previousSibling && Rd(t.previousSibling)) {
      const n = t.previousSibling.__ln.next;
      r.next = n, r.previous = t.previousSibling.__ln, t.previousSibling.__ln.next = r, n && (n.previous = r);
    } else if (t.nextSibling && Rd(t.nextSibling) && t.nextSibling.__ln.previous) {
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
const Td = (e, t) => `${e}@${t}`;
class n0 {
  constructor() {
    Z(this, "frozen", !1), Z(this, "locked", !1), Z(this, "texts", []), Z(this, "attributes", []), Z(this, "attributeMap", /* @__PURE__ */ new WeakMap()), Z(this, "removes", []), Z(this, "mapRemoves", []), Z(this, "movedMap", {}), Z(this, "addedSet", /* @__PURE__ */ new Set()), Z(this, "movedSet", /* @__PURE__ */ new Set()), Z(this, "droppedSet", /* @__PURE__ */ new Set()), Z(this, "removesSubTreeCache", /* @__PURE__ */ new Set()), Z(this, "mutationCb"), Z(this, "blockClass"), Z(this, "blockSelector"), Z(this, "maskTextClass"), Z(this, "maskTextSelector"), Z(this, "inlineStylesheet"), Z(this, "maskInputOptions"), Z(this, "maskTextFn"), Z(this, "maskInputFn"), Z(this, "keepIframeSrcFn"), Z(this, "recordCanvas"), Z(this, "inlineImages"), Z(this, "slimDOMOptions"), Z(this, "dataURLOptions"), Z(this, "doc"), Z(this, "mirror"), Z(this, "iframeManager"), Z(this, "stylesheetManager"), Z(this, "shadowDomManager"), Z(this, "canvasManager"), Z(this, "processedNodeManager"), Z(this, "unattachedDoc"), Z(this, "processMutations", (t) => {
      t.forEach(this.processMutation), this.emit();
    }), Z(this, "emit", () => {
      if (this.frozen || this.locked)
        return;
      const t = [], r = /* @__PURE__ */ new Set(), n = new r0(), i = (l) => {
        let d = l, a = gi;
        for (; a === gi; )
          d = d && d.nextSibling, a = d && this.mirror.getId(d);
        return a;
      }, s = (l) => {
        const d = xe.parentNode(l);
        if (!d || !fh(l))
          return;
        let a = !1;
        if (l.nodeType === Node.TEXT_NODE) {
          const g = d.tagName;
          if (g === "TEXTAREA")
            return;
          g === "STYLE" && this.addedSet.has(d) && (a = !0);
        }
        const h = ui(d) ? this.mirror.getId(hh(l)) : this.mirror.getId(d), u = i(l);
        if (h === -1 || u === -1)
          return n.addNode(l);
        const p = Dn(l, {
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
            dh(g, this.mirror) && this.iframeManager.addIframe(g), ph(g, this.mirror) && this.stylesheetManager.trackLinkElement(
              g
            ), Wa(l) && this.shadowDomManager.addShadowRoot(xe.shadowRoot(l), this.doc);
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
          nextId: u,
          node: p
        }), r.add(p.id));
      };
      for (; this.mapRemoves.length; )
        this.mirror.removeNodeFromMap(this.mapRemoves.shift());
      for (const l of this.movedSet)
        Ad(this.removesSubTreeCache, l, this.mirror) && !this.movedSet.has(xe.parentNode(l)) || s(l);
      for (const l of this.addedSet)
        !Ld(this.droppedSet, l) && !Ad(this.removesSubTreeCache, l, this.mirror) || Ld(this.movedSet, l) ? s(l) : this.droppedSet.add(l);
      let o = null;
      for (; n.length; ) {
        let l = null;
        if (o) {
          const d = this.mirror.getId(xe.parentNode(o.value)), a = i(o.value);
          d !== -1 && a !== -1 && (l = o);
        }
        if (!l) {
          let d = n.tail;
          for (; d; ) {
            const a = d;
            if (d = d.previous, a) {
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
        o = l.previous, n.removeNode(l.value), s(l.value);
      }
      const c = {
        texts: this.texts.map((l) => {
          const d = l.node, a = xe.parentNode(d);
          return a && a.tagName === "TEXTAREA" && this.genTextAreaValueMutation(a), {
            id: this.mirror.getId(d),
            value: l.value
          };
        }).filter((l) => !r.has(l.id)).filter((l) => this.mirror.has(l.id)),
        attributes: this.attributes.map((l) => {
          const { attributes: d } = l;
          if (typeof d.style == "string") {
            const a = JSON.stringify(l.styleDiff), h = JSON.stringify(l._unchangedStyles);
            a.length < d.style.length && (a + h).split("var(").length === d.style.split("var(").length && (d.style = l.styleDiff);
          }
          return {
            id: this.mirror.getId(l.node),
            attributes: d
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
      r.attributes.value = ds({
        element: t,
        maskInputOptions: this.maskInputOptions,
        tagName: t.tagName,
        type: ps(t),
        value: n,
        maskInputFn: this.maskInputFn
      });
    }), Z(this, "processMutation", (t) => {
      if (!Aa(t.target, this.mirror, this.slimDOMOptions))
        switch (t.type) {
          case "characterData": {
            const r = xe.textContent(t.target);
            !Tt(t.target, this.blockClass, this.blockSelector, !1) && r !== t.oldValue && this.texts.push({
              value: Bp(
                t.target,
                this.maskTextClass,
                this.maskTextSelector,
                !0
                // checkAncestors
              ) && r ? this.maskTextFn ? this.maskTextFn(r, ch(t.target)) : r.replace(/[\S]/g, "*") : r,
              node: t.target
            });
            break;
          }
          case "attributes": {
            const r = t.target;
            let n = t.attributeName, i = t.target.getAttribute(n);
            if (n === "value") {
              const o = ps(r);
              i = ds({
                element: r,
                maskInputOptions: this.maskInputOptions,
                tagName: r.tagName,
                type: o,
                value: i,
                maskInputFn: this.maskInputFn
              });
            }
            if (Tt(t.target, this.blockClass, this.blockSelector, !1) || i === t.oldValue)
              return;
            let s = this.attributeMap.get(t.target);
            if (r.tagName === "IFRAME" && n === "src" && !this.keepIframeSrcFn(i))
              if (!r.contentDocument)
                n = "rr_src";
              else
                return;
            if (s || (s = {
              node: t.target,
              attributes: {},
              styleDiff: {},
              _unchangedStyles: {}
            }, this.attributes.push(s), this.attributeMap.set(t.target, s)), n === "type" && r.tagName === "INPUT" && (t.oldValue || "").toLowerCase() === "password" && r.setAttribute("data-rr-is-password", "true"), !Up(r.tagName, n))
              if (s.attributes[n] = Fp(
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
                const o = this.unattachedDoc.createElement("span");
                t.oldValue && o.setAttribute("style", t.oldValue);
                for (const c of Array.from(r.style)) {
                  const l = r.style.getPropertyValue(c), d = r.style.getPropertyPriority(c);
                  l !== o.style.getPropertyValue(c) || d !== o.style.getPropertyPriority(c) ? d === "" ? s.styleDiff[c] = l : s.styleDiff[c] = [l, d] : s._unchangedStyles[c] = [l, d];
                }
                for (const c of Array.from(o.style))
                  r.style.getPropertyValue(c) === "" && (s.styleDiff[c] = !1);
              } else n === "open" && r.tagName === "DIALOG" && (r.matches("dialog:modal") ? s.attributes.rr_open_mode = "modal" : s.attributes.rr_open_mode = "non-modal");
            break;
          }
          case "childList": {
            if (Tt(t.target, this.blockClass, this.blockSelector, !0))
              return;
            if (t.target.tagName === "TEXTAREA") {
              this.genTextAreaValueMutation(t.target);
              return;
            }
            t.addedNodes.forEach((r) => this.genAdds(r, t.target)), t.removedNodes.forEach((r) => {
              const n = this.mirror.getId(r), i = ui(t.target) ? this.mirror.getId(xe.host(t.target)) : this.mirror.getId(t.target);
              Tt(t.target, this.blockClass, this.blockSelector, !1) || Aa(r, this.mirror, this.slimDOMOptions) || !Jv(r, this.mirror) || (this.addedSet.has(r) ? (Ha(this.addedSet, r), this.droppedSet.add(r)) : this.addedSet.has(t.target) && n === -1 || uh(t.target, this.mirror) || (this.movedSet.has(r) && this.movedMap[Td(n, i)] ? Ha(this.movedSet, r) : (this.removes.push({
                parentId: i,
                id: n,
                isShadow: ui(t.target) && di(t.target) ? !0 : void 0
              }), i0(r, this.removesSubTreeCache))), this.mapRemoves.push(r));
            });
            break;
          }
        }
    }), Z(this, "genAdds", (t, r) => {
      if (!this.processedNodeManager.inOtherBuffer(t, this) && !(this.addedSet.has(t) || this.movedSet.has(t))) {
        if (this.mirror.hasNode(t)) {
          if (Aa(t, this.mirror, this.slimDOMOptions))
            return;
          this.movedSet.add(t);
          let n = null;
          r && this.mirror.hasNode(r) && (n = this.mirror.getId(r)), n && n !== -1 && (this.movedMap[Td(this.mirror.getId(t), n)] = !0);
        } else
          this.addedSet.add(t), this.droppedSet.delete(t);
        Tt(t, this.blockClass, this.blockSelector, !1) || (xe.childNodes(t).forEach((n) => this.genAdds(n)), Wa(t) && xe.childNodes(xe.shadowRoot(t)).forEach((n) => {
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
function Ha(e, t) {
  e.delete(t), xe.childNodes(t).forEach((r) => Ha(e, r));
}
function i0(e, t) {
  const r = [e];
  for (; r.length; ) {
    const n = r.pop();
    t.has(n) || (t.add(n), xe.childNodes(n).forEach((i) => r.push(i)));
  }
}
function Ad(e, t, r) {
  return e.size === 0 ? !1 : s0(e, t);
}
function s0(e, t, r) {
  const n = xe.parentNode(t);
  return n ? e.has(n) : !1;
}
function Ld(e, t) {
  return e.size === 0 ? !1 : gh(e, t);
}
function gh(e, t) {
  const r = xe.parentNode(t);
  return r ? e.has(r) ? !0 : gh(e, r) : !1;
}
let pi;
function o0(e) {
  pi = e;
}
function a0() {
  pi = void 0;
}
const Ae = (e) => pi ? (...r) => {
  try {
    return e(...r);
  } catch (n) {
    if (pi && pi(n) === !0)
      return;
    throw n;
  }
} : e, pn = [];
function xi(e) {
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
function yh(e, t) {
  const r = new n0();
  pn.push(r), r.init(e);
  const [n, i] = sh(), s = new n(
    Ae(r.processMutations.bind(r))
  );
  return s.observe(t, {
    attributes: !0,
    attributeOldValue: !0,
    characterData: !0,
    characterDataOldValue: !0,
    childList: !0,
    subtree: !0
  }), [s, i];
}
function l0({
  mousemoveCb: e,
  sampling: t,
  doc: r,
  mirror: n
}) {
  if (t.mousemove === !1)
    return () => {
    };
  const i = typeof t.mousemove == "number" ? t.mousemove : 50, s = typeof t.mousemoveCallback == "number" ? t.mousemoveCallback : 500;
  let o = [], c;
  const l = bi(
    Ae(
      (h) => {
        const u = Date.now() - c;
        e(
          o.map((p) => (p.timeOffset -= u, p)),
          h
        ), o = [], c = null;
      }
    ),
    s
  ), d = Ae(
    bi(
      Ae((h) => {
        const u = xi(h), { clientX: p, clientY: g } = qa(h) ? h.changedTouches[0] : h;
        c || (c = yi()), o.push({
          x: p,
          y: g,
          id: n.getId(u),
          timeOffset: yi() - c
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
    Rt("mousemove", d, r),
    Rt("touchmove", d, r),
    Rt("drag", d, r)
  ];
  return Ae(() => {
    a.forEach((h) => h());
  });
}
function c0({
  mouseInteractionCb: e,
  doc: t,
  mirror: r,
  blockClass: n,
  blockSelector: i,
  sampling: s
}) {
  if (s.mouseInteraction === !1)
    return () => {
    };
  const o = s.mouseInteraction === !0 || s.mouseInteraction === void 0 ? {} : s.mouseInteraction, c = [];
  let l = null;
  const d = (a) => (h) => {
    const u = xi(h);
    if (Tt(u, n, i, !0))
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
      p === Sr.Touch ? zt[a] === zt.MouseDown ? g = "TouchStart" : zt[a] === zt.MouseUp && (g = "TouchEnd") : Sr.Pen;
    } else qa(h) && (p = Sr.Touch);
    p !== null ? (l = p, (g.startsWith("Touch") && p === Sr.Touch || g.startsWith("Mouse") && p === Sr.Mouse) && (p = null)) : zt[a] === zt.Click && (p = l, l = null);
    const f = qa(h) ? h.changedTouches[0] : h;
    if (!f)
      return;
    const y = r.getId(u), { clientX: M, clientY: v } = f;
    Ae(e)({
      type: zt[g],
      id: y,
      x: M,
      y: v,
      ...p !== null && { pointerType: p }
    });
  };
  return Object.keys(zt).filter(
    (a) => Number.isNaN(Number(a)) && !a.endsWith("_Departed") && o[a] !== !1
  ).forEach((a) => {
    let h = gn(a);
    const u = d(a);
    if (window.PointerEvent)
      switch (zt[a]) {
        case zt.MouseDown:
        case zt.MouseUp:
          h = h.replace(
            "mouse",
            "pointer"
          );
          break;
        case zt.TouchStart:
        case zt.TouchEnd:
          return;
      }
    c.push(Rt(h, u, t));
  }), Ae(() => {
    c.forEach((a) => a());
  });
}
function bh({
  scrollCb: e,
  doc: t,
  mirror: r,
  blockClass: n,
  blockSelector: i,
  sampling: s
}) {
  const o = Ae(
    bi(
      Ae((c) => {
        const l = xi(c);
        if (!l || Tt(l, n, i, !0))
          return;
        const d = r.getId(l);
        if (l === t && t.defaultView) {
          const a = oh(t.defaultView);
          e({
            id: d,
            x: a.left,
            y: a.top
          });
        } else
          e({
            id: d,
            x: l.scrollLeft,
            y: l.scrollTop
          });
      }),
      s.scroll || 100
    )
  );
  return Rt("scroll", o, t);
}
function u0({ viewportResizeCb: e }, { win: t }) {
  let r = -1, n = -1;
  const i = Ae(
    bi(
      Ae(() => {
        const s = ah(), o = lh();
        (r !== s || n !== o) && (e({
          width: Number(o),
          height: Number(s)
        }), r = s, n = o);
      }),
      200
    )
  );
  return Rt("resize", i, t);
}
const d0 = ["INPUT", "TEXTAREA", "SELECT"], _d = /* @__PURE__ */ new WeakMap();
function p0({
  inputCb: e,
  doc: t,
  mirror: r,
  blockClass: n,
  blockSelector: i,
  ignoreClass: s,
  ignoreSelector: o,
  maskInputOptions: c,
  maskInputFn: l,
  sampling: d,
  userTriggeredOnInput: a
}) {
  function h(v) {
    let w = xi(v);
    const L = v.isTrusted, E = w && w.tagName;
    if (w && E === "OPTION" && (w = xe.parentElement(w)), !w || !E || d0.indexOf(E) < 0 || Tt(w, n, i, !0) || w.classList.contains(s) || o && w.matches(o))
      return;
    let S = w.value, T = !1;
    const P = ps(w) || "";
    P === "radio" || P === "checkbox" ? T = w.checked : (c[E.toLowerCase()] || c[P]) && (S = ds({
      element: w,
      maskInputOptions: c,
      tagName: E,
      type: P,
      value: S,
      maskInputFn: l
    })), u(
      w,
      a ? { text: S, isChecked: T, userTriggered: L } : { text: S, isChecked: T }
    );
    const D = w.name;
    P === "radio" && D && T && t.querySelectorAll(`input[type="radio"][name="${D}"]`).forEach((z) => {
      if (z !== w) {
        const re = z.value;
        u(
          z,
          a ? { text: re, isChecked: !T, userTriggered: !1 } : { text: re, isChecked: !T }
        );
      }
    });
  }
  function u(v, w) {
    const L = _d.get(v);
    if (!L || L.text !== w.text || L.isChecked !== w.isChecked) {
      _d.set(v, w);
      const E = r.getId(v);
      Ae(e)({
        ...w,
        id: E
      });
    }
  }
  const g = (d.input === "last" ? ["change"] : ["input", "change"]).map(
    (v) => Rt(v, Ae(h), t)
  ), f = t.defaultView;
  if (!f)
    return () => {
      g.forEach((v) => v());
    };
  const y = f.Object.getOwnPropertyDescriptor(
    f.HTMLInputElement.prototype,
    "value"
  ), M = [
    [f.HTMLInputElement.prototype, "value"],
    [f.HTMLInputElement.prototype, "checked"],
    [f.HTMLSelectElement.prototype, "value"],
    [f.HTMLTextAreaElement.prototype, "value"],
    // Some UI library use selectedIndex to set select value
    [f.HTMLSelectElement.prototype, "selectedIndex"],
    [f.HTMLOptionElement.prototype, "selected"]
  ];
  return y && y.set && g.push(
    ...M.map(
      (v) => Os(
        v[0],
        v[1],
        {
          set() {
            Ae(h)({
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
  ), Ae(() => {
    g.forEach((v) => v());
  });
}
function ms(e) {
  const t = [];
  function r(n, i) {
    if (Zi("CSSGroupingRule") && n.parentRule instanceof CSSGroupingRule || Zi("CSSMediaRule") && n.parentRule instanceof CSSMediaRule || Zi("CSSSupportsRule") && n.parentRule instanceof CSSSupportsRule || Zi("CSSConditionRule") && n.parentRule instanceof CSSConditionRule) {
      const o = Array.from(
        n.parentRule.cssRules
      ).indexOf(n);
      return i.unshift(o), r(n.parentRule, i);
    } else if (n.parentStyleSheet) {
      const o = Array.from(n.parentStyleSheet.cssRules).indexOf(n);
      i.unshift(o);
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
function h0({ styleSheetRuleCb: e, mirror: t, stylesheetManager: r }, { win: n }) {
  if (!n.CSSStyleSheet || !n.CSSStyleSheet.prototype)
    return () => {
    };
  const i = n.CSSStyleSheet.prototype.insertRule;
  n.CSSStyleSheet.prototype.insertRule = new Proxy(i, {
    apply: Ae(
      (a, h, u) => {
        const [p, g] = u, { id: f, styleId: y } = Fr(
          h,
          t,
          r.styleMirror
        );
        return (f && f !== -1 || y && y !== -1) && e({
          id: f,
          styleId: y,
          adds: [{ rule: p, index: g }]
        }), a.apply(h, u);
      }
    )
  }), n.CSSStyleSheet.prototype.addRule = function(a, h, u = this.cssRules.length) {
    const p = `${a} { ${h} }`;
    return n.CSSStyleSheet.prototype.insertRule.apply(this, [p, u]);
  };
  const s = n.CSSStyleSheet.prototype.deleteRule;
  n.CSSStyleSheet.prototype.deleteRule = new Proxy(s, {
    apply: Ae(
      (a, h, u) => {
        const [p] = u, { id: g, styleId: f } = Fr(
          h,
          t,
          r.styleMirror
        );
        return (g && g !== -1 || f && f !== -1) && e({
          id: g,
          styleId: f,
          removes: [{ index: p }]
        }), a.apply(h, u);
      }
    )
  }), n.CSSStyleSheet.prototype.removeRule = function(a) {
    return n.CSSStyleSheet.prototype.deleteRule.apply(this, [a]);
  };
  let o;
  n.CSSStyleSheet.prototype.replace && (o = n.CSSStyleSheet.prototype.replace, n.CSSStyleSheet.prototype.replace = new Proxy(o, {
    apply: Ae(
      (a, h, u) => {
        const [p] = u, { id: g, styleId: f } = Fr(
          h,
          t,
          r.styleMirror
        );
        return (g && g !== -1 || f && f !== -1) && e({
          id: g,
          styleId: f,
          replace: p
        }), a.apply(h, u);
      }
    )
  }));
  let c;
  n.CSSStyleSheet.prototype.replaceSync && (c = n.CSSStyleSheet.prototype.replaceSync, n.CSSStyleSheet.prototype.replaceSync = new Proxy(c, {
    apply: Ae(
      (a, h, u) => {
        const [p] = u, { id: g, styleId: f } = Fr(
          h,
          t,
          r.styleMirror
        );
        return (g && g !== -1 || f && f !== -1) && e({
          id: g,
          styleId: f,
          replaceSync: p
        }), a.apply(h, u);
      }
    )
  }));
  const l = {};
  Qi("CSSGroupingRule") ? l.CSSGroupingRule = n.CSSGroupingRule : (Qi("CSSMediaRule") && (l.CSSMediaRule = n.CSSMediaRule), Qi("CSSConditionRule") && (l.CSSConditionRule = n.CSSConditionRule), Qi("CSSSupportsRule") && (l.CSSSupportsRule = n.CSSSupportsRule));
  const d = {};
  return Object.entries(l).forEach(([a, h]) => {
    d[a] = {
      // eslint-disable-next-line @typescript-eslint/unbound-method
      insertRule: h.prototype.insertRule,
      // eslint-disable-next-line @typescript-eslint/unbound-method
      deleteRule: h.prototype.deleteRule
    }, h.prototype.insertRule = new Proxy(
      d[a].insertRule,
      {
        apply: Ae(
          (u, p, g) => {
            const [f, y] = g, { id: M, styleId: v } = Fr(
              p.parentStyleSheet,
              t,
              r.styleMirror
            );
            return (M && M !== -1 || v && v !== -1) && e({
              id: M,
              styleId: v,
              adds: [
                {
                  rule: f,
                  index: [
                    ...ms(p),
                    y || 0
                    // defaults to 0
                  ]
                }
              ]
            }), u.apply(p, g);
          }
        )
      }
    ), h.prototype.deleteRule = new Proxy(
      d[a].deleteRule,
      {
        apply: Ae(
          (u, p, g) => {
            const [f] = g, { id: y, styleId: M } = Fr(
              p.parentStyleSheet,
              t,
              r.styleMirror
            );
            return (y && y !== -1 || M && M !== -1) && e({
              id: y,
              styleId: M,
              removes: [
                { index: [...ms(p), f] }
              ]
            }), u.apply(p, g);
          }
        )
      }
    );
  }), Ae(() => {
    n.CSSStyleSheet.prototype.insertRule = i, n.CSSStyleSheet.prototype.deleteRule = s, o && (n.CSSStyleSheet.prototype.replace = o), c && (n.CSSStyleSheet.prototype.replaceSync = c), Object.entries(l).forEach(([a, h]) => {
      h.prototype.insertRule = d[a].insertRule, h.prototype.deleteRule = d[a].deleteRule;
    });
  });
}
function kh({
  mirror: e,
  stylesheetManager: t
}, r) {
  var n, i, s;
  let o = null;
  r.nodeName === "#document" ? o = e.getId(r) : o = e.getId(xe.host(r));
  const c = r.nodeName === "#document" ? (n = r.defaultView) == null ? void 0 : n.Document : (s = (i = r.ownerDocument) == null ? void 0 : i.defaultView) == null ? void 0 : s.ShadowRoot, l = c != null && c.prototype ? Object.getOwnPropertyDescriptor(
    c == null ? void 0 : c.prototype,
    "adoptedStyleSheets"
  ) : void 0;
  return o === null || o === -1 || !c || !l ? () => {
  } : (Object.defineProperty(r, "adoptedStyleSheets", {
    configurable: l.configurable,
    enumerable: l.enumerable,
    get() {
      var d;
      return (d = l.get) == null ? void 0 : d.call(this);
    },
    set(d) {
      var a;
      const h = (a = l.set) == null ? void 0 : a.call(this, d);
      if (o !== null && o !== -1)
        try {
          t.adoptStyleSheets(d, o);
        } catch {
        }
      return h;
    }
  }), Ae(() => {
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
function f0({
  styleDeclarationCb: e,
  mirror: t,
  ignoreCSSAttributes: r,
  stylesheetManager: n
}, { win: i }) {
  const s = i.CSSStyleDeclaration.prototype.setProperty;
  i.CSSStyleDeclaration.prototype.setProperty = new Proxy(s, {
    apply: Ae(
      (c, l, d) => {
        var a;
        const [h, u, p] = d;
        if (r.has(h))
          return s.apply(l, [h, u, p]);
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
            value: u,
            priority: p
          },
          // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          index: ms(l.parentRule)
        }), c.apply(l, d);
      }
    )
  });
  const o = i.CSSStyleDeclaration.prototype.removeProperty;
  return i.CSSStyleDeclaration.prototype.removeProperty = new Proxy(o, {
    apply: Ae(
      (c, l, d) => {
        var a;
        const [h] = d;
        if (r.has(h))
          return o.apply(l, [h]);
        const { id: u, styleId: p } = Fr(
          (a = l.parentRule) == null ? void 0 : a.parentStyleSheet,
          t,
          n.styleMirror
        );
        return (u && u !== -1 || p && p !== -1) && e({
          id: u,
          styleId: p,
          remove: {
            property: h
          },
          // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          index: ms(l.parentRule)
        }), c.apply(l, d);
      }
    )
  }), Ae(() => {
    i.CSSStyleDeclaration.prototype.setProperty = s, i.CSSStyleDeclaration.prototype.removeProperty = o;
  });
}
function m0({
  mediaInteractionCb: e,
  blockClass: t,
  blockSelector: r,
  mirror: n,
  sampling: i,
  doc: s
}) {
  const o = Ae(
    (l) => bi(
      Ae((d) => {
        const a = xi(d);
        if (!a || Tt(a, t, r, !0))
          return;
        const { currentTime: h, volume: u, muted: p, playbackRate: g, loop: f } = a;
        e({
          type: l,
          id: n.getId(a),
          currentTime: h,
          volume: u,
          muted: p,
          playbackRate: g,
          loop: f
        });
      }),
      i.media || 500
    )
  ), c = [
    Rt("play", o(zn.Play), s),
    Rt("pause", o(zn.Pause), s),
    Rt("seeked", o(zn.Seeked), s),
    Rt("volumechange", o(zn.VolumeChange), s),
    Rt("ratechange", o(zn.RateChange), s)
  ];
  return Ae(() => {
    c.forEach((l) => l());
  });
}
function g0({ fontCb: e, doc: t }) {
  const r = t.defaultView;
  if (!r)
    return () => {
    };
  const n = [], i = /* @__PURE__ */ new WeakMap(), s = r.FontFace;
  r.FontFace = function(l, d, a) {
    const h = new s(l, d, a);
    return i.set(h, {
      family: l,
      buffer: typeof d != "string",
      descriptors: a,
      fontSource: typeof d == "string" ? d : JSON.stringify(Array.from(new Uint8Array(d)))
    }), h;
  };
  const o = vn(
    t.fonts,
    "add",
    function(c) {
      return function(l) {
        return setTimeout(
          Ae(() => {
            const d = i.get(l);
            d && (e(d), i.delete(l));
          }),
          0
        ), c.apply(this, [l]);
      };
    }
  );
  return n.push(() => {
    r.FontFace = s;
  }), n.push(o), Ae(() => {
    n.forEach((c) => c());
  });
}
function y0(e) {
  const { doc: t, mirror: r, blockClass: n, blockSelector: i, selectionCb: s } = e;
  let o = !0;
  const c = Ae(() => {
    const l = t.getSelection();
    if (!l || o && (l != null && l.isCollapsed)) return;
    o = l.isCollapsed || !1;
    const d = [], a = l.rangeCount || 0;
    for (let h = 0; h < a; h++) {
      const u = l.getRangeAt(h), { startContainer: p, startOffset: g, endContainer: f, endOffset: y } = u;
      Tt(p, n, i, !0) || Tt(f, n, i, !0) || d.push({
        start: r.getId(p),
        startOffset: g,
        end: r.getId(f),
        endOffset: y
      });
    }
    s({ ranges: d });
  });
  return c(), Rt("selectionchange", c);
}
function b0({
  doc: e,
  customElementCb: t
}) {
  const r = e.defaultView;
  return !r || !r.customElements ? () => {
  } : vn(
    r.customElements,
    "define",
    function(i) {
      return function(s, o, c) {
        try {
          t({
            define: {
              name: s
            }
          });
        } catch {
          console.warn(`Custom element callback failed for ${s}`);
        }
        return i.apply(this, [s, o, c]);
      };
    }
  );
}
function k0(e, t) {
  const {
    mutationCb: r,
    mousemoveCb: n,
    mouseInteractionCb: i,
    scrollCb: s,
    viewportResizeCb: o,
    inputCb: c,
    mediaInteractionCb: l,
    styleSheetRuleCb: d,
    styleDeclarationCb: a,
    canvasMutationCb: h,
    fontCb: u,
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
    t.scroll && t.scroll(...f), s(...f);
  }, e.viewportResizeCb = (...f) => {
    t.viewportResize && t.viewportResize(...f), o(...f);
  }, e.inputCb = (...f) => {
    t.input && t.input(...f), c(...f);
  }, e.mediaInteractionCb = (...f) => {
    t.mediaInteaction && t.mediaInteaction(...f), l(...f);
  }, e.styleSheetRuleCb = (...f) => {
    t.styleSheetRule && t.styleSheetRule(...f), d(...f);
  }, e.styleDeclarationCb = (...f) => {
    t.styleDeclaration && t.styleDeclaration(...f), a(...f);
  }, e.canvasMutationCb = (...f) => {
    t.canvasMutation && t.canvasMutation(...f), h(...f);
  }, e.fontCb = (...f) => {
    t.font && t.font(...f), u(...f);
  }, e.selectionCb = (...f) => {
    t.selection && t.selection(...f), p(...f);
  }, e.customElementCb = (...f) => {
    t.customElement && t.customElement(...f), g(...f);
  };
}
function v0(e, t = {}) {
  const r = e.doc.defaultView;
  if (!r)
    return () => {
    };
  k0(e, t);
  let n, i = () => {
  };
  e.recordDOM && ([n, i] = yh(e, e.doc));
  const s = l0(e), o = c0(e), c = bh(e), l = u0(e, {
    win: r
  }), d = p0(e), a = m0(e);
  let h = () => {
  }, u = () => {
  }, p = () => {
  }, g = () => {
  };
  e.recordDOM && (h = h0(e, { win: r }), u = kh(e, e.doc), p = f0(e, {
    win: r
  }), e.collectFonts && (g = g0(e)));
  const f = y0(e), y = b0(e), M = [];
  for (const v of e.plugins)
    M.push(
      v.observer(v.callback, r, v.options)
    );
  return Ae(() => {
    pn.forEach((v) => v.reset()), n == null || n.disconnect(), i(), s(), o(), c(), l(), d(), a(), h(), u(), p(), g(), f(), y(), M.forEach((v) => v());
  });
}
function Zi(e) {
  return typeof window[e] < "u";
}
function Qi(e) {
  return !!(typeof window[e] < "u" && // Note: Generally, this check _shouldn't_ be necessary
  // However, in some scenarios (e.g. jsdom) this can sometimes fail, so we check for it here
  window[e].prototype && "insertRule" in window[e].prototype && "deleteRule" in window[e].prototype);
}
class Id {
  constructor(t) {
    Z(this, "iframeIdToRemoteIdMap", /* @__PURE__ */ new WeakMap()), Z(this, "iframeRemoteIdToIdMap", /* @__PURE__ */ new WeakMap()), this.generateIdFn = t;
  }
  getId(t, r, n, i) {
    const s = n || this.getIdToRemoteIdMap(t), o = i || this.getRemoteIdToIdMap(t);
    let c = s.get(r);
    return c || (c = this.generateIdFn(), s.set(r, c), o.set(c, r)), c;
  }
  getIds(t, r) {
    const n = this.getIdToRemoteIdMap(t), i = this.getRemoteIdToIdMap(t);
    return r.map(
      (s) => this.getId(t, s, n, i)
    );
  }
  getRemoteId(t, r, n) {
    const i = n || this.getRemoteIdToIdMap(t);
    if (typeof r != "number") return r;
    const s = i.get(r);
    return s || -1;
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
class w0 {
  constructor(t) {
    Z(this, "iframes", /* @__PURE__ */ new WeakMap()), Z(this, "crossOriginIframeMap", /* @__PURE__ */ new WeakMap()), Z(this, "crossOriginIframeMirror", new Id(Dp)), Z(this, "crossOriginIframeStyleMirror"), Z(this, "crossOriginIframeRootIdMap", /* @__PURE__ */ new WeakMap()), Z(this, "mirror"), Z(this, "mutationCb"), Z(this, "wrappedEmit"), Z(this, "loadListener"), Z(this, "stylesheetManager"), Z(this, "recordCrossOriginIframes"), this.mutationCb = t.mutationCb, this.wrappedEmit = t.wrappedEmit, this.stylesheetManager = t.stylesheetManager, this.recordCrossOriginIframes = t.recordCrossOriginIframes, this.crossOriginIframeStyleMirror = new Id(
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
    const s = this.transformCrossOriginEvent(
      i,
      r.data.event
    );
    s && this.wrappedEmit(
      s,
      r.data.isCheckout
    );
  }
  transformCrossOriginEvent(t, r) {
    var n;
    switch (r.type) {
      case _e.FullSnapshot: {
        this.crossOriginIframeMirror.reset(t), this.crossOriginIframeStyleMirror.reset(t), this.replaceIdOnNode(r.data.node, t);
        const i = r.data.node.id;
        return this.crossOriginIframeRootIdMap.set(t, i), this.patchRootIdOnNode(r.data.node, i), {
          timestamp: r.timestamp,
          type: _e.IncrementalSnapshot,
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
      case _e.Meta:
      case _e.Load:
      case _e.DomContentLoaded:
        return !1;
      case _e.Plugin:
        return r;
      case _e.Custom:
        return this.replaceIds(
          r.data.payload,
          t,
          ["id", "parentId", "previousId", "nextId"]
        ), r;
      case _e.IncrementalSnapshot:
        switch (r.data.source) {
          case Re.Mutation:
            return r.data.adds.forEach((i) => {
              this.replaceIds(i, t, [
                "parentId",
                "nextId",
                "previousId"
              ]), this.replaceIdOnNode(i.node, t);
              const s = this.crossOriginIframeRootIdMap.get(t);
              s && this.patchRootIdOnNode(i.node, s);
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
    for (const s of i)
      !Array.isArray(r[s]) && typeof r[s] != "number" || (Array.isArray(r[s]) ? r[s] = t.getIds(
        n,
        r[s]
      ) : r[s] = t.getId(n, r[s]));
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
    t.type !== mh.Document && !t.rootId && (t.rootId = r), "childNodes" in t && t.childNodes.forEach((n) => {
      this.patchRootIdOnNode(n, r);
    });
  }
}
class x0 {
  constructor(t) {
    Z(this, "shadowDoms", /* @__PURE__ */ new WeakSet()), Z(this, "mutationCb"), Z(this, "scrollCb"), Z(this, "bypassOptions"), Z(this, "mirror"), Z(this, "restoreHandlers", []), this.mutationCb = t.mutationCb, this.scrollCb = t.scrollCb, this.bypassOptions = t.bypassOptions, this.mirror = t.mirror, this.init();
  }
  init() {
    this.reset(), this.patchAttachShadow(Element, document);
  }
  addShadowRoot(t, r) {
    if (!di(t) || this.shadowDoms.has(t)) return;
    this.shadowDoms.add(t);
    const [n] = yh(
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
      bh({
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
        kh(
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
          return function(s) {
            const o = i.call(this, s), c = xe.shadowRoot(this);
            return c && fh(this) && n.addShadowRoot(c, r), o;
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
var Fn = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", S0 = typeof Uint8Array > "u" ? [] : new Uint8Array(256);
for (var es = 0; es < Fn.length; es++)
  S0[Fn.charCodeAt(es)] = es;
var E0 = function(e) {
  var t = new Uint8Array(e), r, n = t.length, i = "";
  for (r = 0; r < n; r += 3)
    i += Fn[t[r] >> 2], i += Fn[(t[r] & 3) << 4 | t[r + 1] >> 4], i += Fn[(t[r + 1] & 15) << 2 | t[r + 2] >> 6], i += Fn[t[r + 2] & 63];
  return n % 3 === 2 ? i = i.substring(0, i.length - 1) + "=" : n % 3 === 1 && (i = i.substring(0, i.length - 2) + "=="), i;
};
const Od = /* @__PURE__ */ new Map();
function C0(e, t) {
  let r = Od.get(e);
  return r || (r = /* @__PURE__ */ new Map(), Od.set(e, r)), r.has(t) || r.set(t, []), r.get(t);
}
const vh = (e, t, r) => {
  if (!e || !(xh(e, t) || typeof e == "object"))
    return;
  const n = e.constructor.name, i = C0(r, n);
  let s = i.indexOf(e);
  return s === -1 && (s = i.length, i.push(e)), s;
};
function is(e, t, r) {
  if (e instanceof Array)
    return e.map((n) => is(n, t, r));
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
    const n = e.constructor.name, i = E0(e);
    return {
      rr_type: n,
      base64: i
    };
  } else {
    if (e instanceof DataView)
      return {
        rr_type: e.constructor.name,
        args: [
          is(e.buffer, t, r),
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
          args: [is(e.data, t, r), e.width, e.height]
        };
      if (xh(e, t) || typeof e == "object") {
        const n = e.constructor.name, i = vh(e, t, r);
        return {
          rr_type: n,
          index: i
        };
      }
    }
  }
  return e;
}
const wh = (e, t, r) => e.map((n) => is(n, t, r)), xh = (e, t) => !![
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
function M0(e, t, r, n) {
  const i = [], s = Object.getOwnPropertyNames(
    t.CanvasRenderingContext2D.prototype
  );
  for (const o of s)
    try {
      if (typeof t.CanvasRenderingContext2D.prototype[o] != "function")
        continue;
      const c = vn(
        t.CanvasRenderingContext2D.prototype,
        o,
        function(l) {
          return function(...d) {
            return Tt(this.canvas, r, n, !0) || setTimeout(() => {
              const a = wh(d, t, this);
              e(this.canvas, {
                type: Xn["2D"],
                property: o,
                args: a
              });
            }, 0), l.apply(this, d);
          };
        }
      );
      i.push(c);
    } catch {
      const c = Os(
        t.CanvasRenderingContext2D.prototype,
        o,
        {
          set(l) {
            e(this.canvas, {
              type: Xn["2D"],
              property: o,
              args: [l],
              setter: !0
            });
          }
        }
      );
      i.push(c);
    }
  return () => {
    i.forEach((o) => o());
  };
}
function R0(e) {
  return e === "experimental-webgl" ? "webgl" : e;
}
function Nd(e, t, r, n) {
  const i = [];
  try {
    const s = vn(
      e.HTMLCanvasElement.prototype,
      "getContext",
      function(o) {
        return function(c, ...l) {
          if (!Tt(this, t, r, !0)) {
            const d = R0(c);
            if ("__context" in this || (this.__context = d), n && ["webgl", "webgl2"].includes(d))
              if (l[0] && typeof l[0] == "object") {
                const a = l[0];
                a.preserveDrawingBuffer || (a.preserveDrawingBuffer = !0);
              } else
                l.splice(0, 1, {
                  preserveDrawingBuffer: !0
                });
          }
          return o.apply(this, [c, ...l]);
        };
      }
    );
    i.push(s);
  } catch {
    console.error("failed to patch HTMLCanvasElement.prototype.getContext");
  }
  return () => {
    i.forEach((s) => s());
  };
}
function Pd(e, t, r, n, i, s) {
  const o = [], c = Object.getOwnPropertyNames(e);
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
        const d = vn(
          e,
          l,
          function(a) {
            return function(...h) {
              const u = a.apply(this, h);
              if (vh(u, s, this), "tagName" in this.canvas && !Tt(this.canvas, n, i, !0)) {
                const p = wh(h, s, this), g = {
                  type: t,
                  property: l,
                  args: p
                };
                r(this.canvas, g);
              }
              return u;
            };
          }
        );
        o.push(d);
      } catch {
        const d = Os(e, l, {
          set(a) {
            r(this.canvas, {
              type: t,
              property: l,
              args: [a],
              setter: !0
            });
          }
        });
        o.push(d);
      }
  return o;
}
function T0(e, t, r, n) {
  const i = [];
  return typeof t.WebGLRenderingContext < "u" && i.push(
    ...Pd(
      t.WebGLRenderingContext.prototype,
      Xn.WebGL,
      e,
      r,
      n,
      t
    )
  ), typeof t.WebGL2RenderingContext < "u" && i.push(
    ...Pd(
      t.WebGL2RenderingContext.prototype,
      Xn.WebGL2,
      e,
      r,
      n,
      t
    )
  ), () => {
    i.forEach((s) => s());
  };
}
const Sh = `(function() {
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
`, zd = typeof self < "u" && self.Blob && new Blob([Sh], { type: "text/javascript;charset=utf-8" });
function A0(e) {
  let t;
  try {
    if (t = zd && (self.URL || self.webkitURL).createObjectURL(zd), !t) throw "";
    const r = new Worker(t, {
      name: e == null ? void 0 : e.name
    });
    return r.addEventListener("error", () => {
      (self.URL || self.webkitURL).revokeObjectURL(t);
    }), r;
  } catch {
    return new Worker(
      "data:text/javascript;charset=utf-8," + encodeURIComponent(Sh),
      {
        name: e == null ? void 0 : e.name
      }
    );
  } finally {
    t && (self.URL || self.webkitURL).revokeObjectURL(t);
  }
}
class L0 {
  constructor(t) {
    Z(this, "pendingCanvasMutations", /* @__PURE__ */ new Map()), Z(this, "rafStamps", { latestId: 0, invokeId: null }), Z(this, "mirror"), Z(this, "mutationCb"), Z(this, "resetObservers"), Z(this, "frozen", !1), Z(this, "locked", !1), Z(this, "processMutation", (l, d) => {
      (this.rafStamps.invokeId && this.rafStamps.latestId !== this.rafStamps.invokeId || !this.rafStamps.invokeId) && (this.rafStamps.invokeId = this.rafStamps.latestId), this.pendingCanvasMutations.has(l) || this.pendingCanvasMutations.set(l, []), this.pendingCanvasMutations.get(l).push(d);
    });
    const {
      sampling: r = "all",
      win: n,
      blockClass: i,
      blockSelector: s,
      recordCanvas: o,
      dataURLOptions: c
    } = t;
    this.mutationCb = t.mutationCb, this.mirror = t.mirror, o && r === "all" && this.initCanvasMutationObserver(n, i, s), o && typeof r == "number" && this.initCanvasFPSObserver(r, n, i, s, {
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
  initCanvasFPSObserver(t, r, n, i, s) {
    const o = Nd(
      r,
      n,
      i,
      !0
    ), c = /* @__PURE__ */ new Map(), l = new A0();
    l.onmessage = (g) => {
      const { id: f } = g.data;
      if (c.set(f, !1), !("base64" in g.data)) return;
      const { base64: y, type: M, width: v, height: w } = g.data;
      this.mutationCb({
        id: f,
        type: Xn["2D"],
        commands: [
          {
            property: "clearRect",
            // wipe canvas
            args: [0, 0, v, w]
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
                    type: M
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
    const d = 1e3 / t;
    let a = 0, h;
    const u = () => {
      const g = [];
      return r.document.querySelectorAll("canvas").forEach((f) => {
        Tt(f, n, i, !0) || g.push(f);
      }), g;
    }, p = (g) => {
      if (a && g - a < d) {
        h = requestAnimationFrame(p);
        return;
      }
      a = g, u().forEach(async (f) => {
        var y;
        const M = this.mirror.getId(f);
        if (c.get(M) || f.width === 0 || f.height === 0) return;
        if (c.set(M, !0), ["webgl", "webgl2"].includes(f.__context)) {
          const w = f.getContext(f.__context);
          ((y = w == null ? void 0 : w.getContextAttributes()) == null ? void 0 : y.preserveDrawingBuffer) === !1 && w.clear(w.COLOR_BUFFER_BIT);
        }
        const v = await createImageBitmap(f);
        l.postMessage(
          {
            id: M,
            bitmap: v,
            width: f.width,
            height: f.height,
            dataURLOptions: s.dataURLOptions
          },
          [v]
        );
      }), h = requestAnimationFrame(p);
    };
    h = requestAnimationFrame(p), this.resetObservers = () => {
      o(), cancelAnimationFrame(h);
    };
  }
  initCanvasMutationObserver(t, r, n) {
    this.startRAFTimestamping(), this.startPendingCanvasMutationFlusher();
    const i = Nd(
      t,
      r,
      n,
      !1
    ), s = M0(
      this.processMutation.bind(this),
      t,
      r,
      n
    ), o = T0(
      this.processMutation.bind(this),
      t,
      r,
      n
    );
    this.resetObservers = () => {
      i(), s(), o();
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
    const i = n.map((o) => {
      const { type: c, ...l } = o;
      return l;
    }), { type: s } = n[0];
    this.mutationCb({ id: r, type: s, commands: i }), this.pendingCanvasMutations.delete(t);
  }
}
class _0 {
  constructor(t) {
    Z(this, "trackedLinkElements", /* @__PURE__ */ new WeakSet()), Z(this, "mutationCb"), Z(this, "adoptedStyleSheetCb"), Z(this, "styleMirror", new Qv()), this.mutationCb = t.mutationCb, this.adoptedStyleSheetCb = t.adoptedStyleSheetCb;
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
    for (const s of t) {
      let o;
      this.styleMirror.has(s) ? o = this.styleMirror.getId(s) : (o = this.styleMirror.add(s), i.push({
        styleId: o,
        rules: Array.from(s.rules || CSSRule, (c, l) => ({
          rule: Pp(c, s.href),
          index: l
        }))
      })), n.styleIds.push(o);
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
class I0 {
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
let rt, ss, La, gs = !1;
try {
  if (Array.from([1], (e) => e * 2)[0] !== 2) {
    const e = document.createElement("iframe");
    document.body.appendChild(e), Array.from = ((hu = e.contentWindow) == null ? void 0 : hu.Array.from) || Array.from, document.body.removeChild(e);
  }
} catch (e) {
  console.debug("Unable to override Array.from", e);
}
const ir = Fk();
function Vr(e = {}) {
  const {
    emit: t,
    checkoutEveryNms: r,
    checkoutEveryNth: n,
    blockClass: i = "rr-block",
    blockSelector: s = null,
    ignoreClass: o = "rr-ignore",
    ignoreSelector: c = null,
    maskTextClass: l = "rr-mask",
    maskTextSelector: d = null,
    inlineStylesheet: a = !0,
    maskAllInputs: h,
    maskInputOptions: u,
    slimDOMOptions: p,
    maskInputFn: g,
    maskTextFn: f,
    hooks: y,
    packFn: M,
    sampling: v = {},
    dataURLOptions: w = {},
    mousemoveWait: L,
    recordDOM: E = !0,
    recordCanvas: S = !1,
    recordCrossOriginIframes: T = !1,
    recordAfter: P = e.recordAfter === "DOMContentLoaded" ? e.recordAfter : "load",
    userTriggeredOnInput: D = !1,
    collectFonts: z = !1,
    inlineImages: re = !1,
    plugins: G,
    keepIframeSrcFn: _ = () => !1,
    ignoreCSSAttributes: qe = /* @__PURE__ */ new Set([]),
    errorHandler: Xe
  } = e;
  o0(Xe);
  const ve = T ? window.parent === window : !0;
  let ye = !1;
  if (!ve)
    try {
      window.parent.document && (ye = !1);
    } catch {
      ye = !0;
    }
  if (ve && !t)
    throw new Error("emit function is required");
  if (!ve && !ye)
    return () => {
    };
  L !== void 0 && v.mousemove === void 0 && (v.mousemove = L), ir.reset();
  const Pe = h === !0 ? {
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
  } : u !== void 0 ? u : { password: !0 }, We = qp(p);
  Zv();
  let Ue, me = 0;
  const tt = (oe) => {
    for (const ze of G || [])
      ze.eventProcessor && (oe = ze.eventProcessor(oe));
    return M && // Disable packing events which will be emitted to parent frames.
    !ye && (oe = M(oe)), oe;
  };
  rt = (oe, ze) => {
    var Se;
    const $e = oe;
    if ($e.timestamp = yi(), (Se = pn[0]) != null && Se.isFrozen() && $e.type !== _e.FullSnapshot && !($e.type === _e.IncrementalSnapshot && $e.data.source === Re.Mutation) && pn.forEach((Te) => Te.unfreeze()), ve)
      t == null || t(tt($e), ze);
    else if (ye) {
      const Te = {
        type: "rrweb",
        event: tt($e),
        origin: window.location.origin,
        isCheckout: ze
      };
      window.parent.postMessage(Te, "*");
    }
    if ($e.type === _e.FullSnapshot)
      Ue = $e, me = 0;
    else if ($e.type === _e.IncrementalSnapshot) {
      if ($e.data.source === Re.Mutation && $e.data.isAttachIframe)
        return;
      me++;
      const Te = n && me >= n, Le = r && $e.timestamp - Ue.timestamp > r;
      (Te || Le) && ss(!0);
    }
  };
  const U = (oe) => {
    rt({
      type: _e.IncrementalSnapshot,
      data: {
        source: Re.Mutation,
        ...oe
      }
    });
  }, te = (oe) => rt({
    type: _e.IncrementalSnapshot,
    data: {
      source: Re.Scroll,
      ...oe
    }
  }), ae = (oe) => rt({
    type: _e.IncrementalSnapshot,
    data: {
      source: Re.CanvasMutation,
      ...oe
    }
  }), ie = (oe) => rt({
    type: _e.IncrementalSnapshot,
    data: {
      source: Re.AdoptedStyleSheet,
      ...oe
    }
  }), be = new _0({
    mutationCb: U,
    adoptedStyleSheetCb: ie
  }), Ce = new w0({
    mirror: ir,
    mutationCb: U,
    stylesheetManager: be,
    recordCrossOriginIframes: T,
    wrappedEmit: rt
  });
  for (const oe of G || [])
    oe.getMirror && oe.getMirror({
      nodeMirror: ir,
      crossOriginIframeMirror: Ce.crossOriginIframeMirror,
      crossOriginIframeStyleMirror: Ce.crossOriginIframeStyleMirror
    });
  const le = new I0();
  La = new L0({
    recordCanvas: S,
    mutationCb: ae,
    win: window,
    blockClass: i,
    blockSelector: s,
    mirror: ir,
    sampling: v.canvas,
    dataURLOptions: w
  });
  const mt = new x0({
    mutationCb: U,
    scrollCb: te,
    bypassOptions: {
      blockClass: i,
      blockSelector: s,
      maskTextClass: l,
      maskTextSelector: d,
      inlineStylesheet: a,
      maskInputOptions: Pe,
      dataURLOptions: w,
      maskTextFn: f,
      maskInputFn: g,
      recordCanvas: S,
      inlineImages: re,
      sampling: v,
      slimDOMOptions: We,
      iframeManager: Ce,
      stylesheetManager: be,
      canvasManager: La,
      keepIframeSrcFn: _,
      processedNodeManager: le
    },
    mirror: ir
  });
  ss = (oe = !1) => {
    if (!E)
      return;
    rt(
      {
        type: _e.Meta,
        data: {
          href: window.location.href,
          width: lh(),
          height: ah()
        }
      },
      oe
    ), be.reset(), mt.init(), pn.forEach((Se) => Se.lock());
    const ze = cv(document, {
      mirror: ir,
      blockClass: i,
      blockSelector: s,
      maskTextClass: l,
      maskTextSelector: d,
      inlineStylesheet: a,
      maskAllInputs: Pe,
      maskTextFn: f,
      maskInputFn: g,
      slimDOM: We,
      dataURLOptions: w,
      recordCanvas: S,
      inlineImages: re,
      onSerialize: (Se) => {
        dh(Se, ir) && Ce.addIframe(Se), ph(Se, ir) && be.trackLinkElement(Se), Wa(Se) && mt.addShadowRoot(xe.shadowRoot(Se), document);
      },
      onIframeLoad: (Se, $e) => {
        Ce.attachIframe(Se, $e), mt.observeAttachShadow(Se);
      },
      onStylesheetLoad: (Se, $e) => {
        be.attachLinkElement(Se, $e);
      },
      keepIframeSrcFn: _
    });
    if (!ze)
      return console.warn("Failed to snapshot the document");
    rt(
      {
        type: _e.FullSnapshot,
        data: {
          node: ze,
          initialOffset: oh(window)
        }
      },
      oe
    ), pn.forEach((Se) => Se.unlock()), document.adoptedStyleSheets && document.adoptedStyleSheets.length > 0 && be.adoptStyleSheets(
      document.adoptedStyleSheets,
      ir.getId(document)
    );
  };
  try {
    const oe = [], ze = ($e) => {
      var Te;
      return Ae(v0)(
        {
          mutationCb: U,
          mousemoveCb: (Le, At) => rt({
            type: _e.IncrementalSnapshot,
            data: {
              source: At,
              positions: Le
            }
          }),
          mouseInteractionCb: (Le) => rt({
            type: _e.IncrementalSnapshot,
            data: {
              source: Re.MouseInteraction,
              ...Le
            }
          }),
          scrollCb: te,
          viewportResizeCb: (Le) => rt({
            type: _e.IncrementalSnapshot,
            data: {
              source: Re.ViewportResize,
              ...Le
            }
          }),
          inputCb: (Le) => rt({
            type: _e.IncrementalSnapshot,
            data: {
              source: Re.Input,
              ...Le
            }
          }),
          mediaInteractionCb: (Le) => rt({
            type: _e.IncrementalSnapshot,
            data: {
              source: Re.MediaInteraction,
              ...Le
            }
          }),
          styleSheetRuleCb: (Le) => rt({
            type: _e.IncrementalSnapshot,
            data: {
              source: Re.StyleSheetRule,
              ...Le
            }
          }),
          styleDeclarationCb: (Le) => rt({
            type: _e.IncrementalSnapshot,
            data: {
              source: Re.StyleDeclaration,
              ...Le
            }
          }),
          canvasMutationCb: ae,
          fontCb: (Le) => rt({
            type: _e.IncrementalSnapshot,
            data: {
              source: Re.Font,
              ...Le
            }
          }),
          selectionCb: (Le) => {
            rt({
              type: _e.IncrementalSnapshot,
              data: {
                source: Re.Selection,
                ...Le
              }
            });
          },
          customElementCb: (Le) => {
            rt({
              type: _e.IncrementalSnapshot,
              data: {
                source: Re.CustomElement,
                ...Le
              }
            });
          },
          blockClass: i,
          ignoreClass: o,
          ignoreSelector: c,
          maskTextClass: l,
          maskTextSelector: d,
          maskInputOptions: Pe,
          inlineStylesheet: a,
          sampling: v,
          recordDOM: E,
          recordCanvas: S,
          inlineImages: re,
          userTriggeredOnInput: D,
          collectFonts: z,
          doc: $e,
          maskInputFn: g,
          maskTextFn: f,
          keepIframeSrcFn: _,
          blockSelector: s,
          slimDOMOptions: We,
          dataURLOptions: w,
          mirror: ir,
          iframeManager: Ce,
          stylesheetManager: be,
          shadowDomManager: mt,
          processedNodeManager: le,
          canvasManager: La,
          ignoreCSSAttributes: qe,
          plugins: ((Te = G == null ? void 0 : G.filter((Le) => Le.observer)) == null ? void 0 : Te.map((Le) => ({
            observer: Le.observer,
            options: Le.options,
            callback: (At) => rt({
              type: _e.Plugin,
              data: {
                plugin: Le.name,
                payload: At
              }
            })
          }))) || []
        },
        y
      );
    };
    Ce.addLoadListener(($e) => {
      try {
        oe.push(ze($e.contentDocument));
      } catch (Te) {
        console.warn(Te);
      }
    });
    const Se = () => {
      ss(), oe.push(ze(document)), gs = !0;
    };
    return ["interactive", "complete"].includes(document.readyState) ? Se() : (oe.push(
      Rt("DOMContentLoaded", () => {
        rt({
          type: _e.DomContentLoaded,
          data: {}
        }), P === "DOMContentLoaded" && Se();
      })
    ), oe.push(
      Rt(
        "load",
        () => {
          rt({
            type: _e.Load,
            data: {}
          }), P === "load" && Se();
        },
        window
      )
    )), () => {
      oe.forEach(($e) => {
        try {
          $e();
        } catch (Te) {
          String(Te).toLowerCase().includes("cross-origin") || console.warn(Te);
        }
      }), le.destroy(), gs = !1, a0();
    };
  } catch (oe) {
    console.warn(oe);
  }
}
Vr.addCustomEvent = (e, t) => {
  if (!gs)
    throw new Error("please add custom event after start recording");
  rt({
    type: _e.Custom,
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
  if (!gs)
    throw new Error("please take full snapshot after start recording");
  ss(e);
};
Vr.mirror = ir;
var $d;
(function(e) {
  e[e.NotStarted = 0] = "NotStarted", e[e.Running = 1] = "Running", e[e.Stopped = 2] = "Stopped";
})($d || ($d = {}));
const { addCustomEvent: O1 } = Vr, { freezePage: N1 } = Vr, { takeFullSnapshot: P1 } = Vr, ts = 2, _a = 4;
class O0 {
  constructor(t) {
    $i(this, "events", []);
    $i(this, "lastMeta", null);
    $i(this, "lastFull", null);
    this.opts = t;
  }
  push(t) {
    t.type === _a && (this.lastMeta = t), t.type === ts && (this.lastFull = t, this.events = []), this.events.push(t), this.prune();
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
    const t = [], r = this.events.some((i) => i.type === ts), n = this.events.some((i) => i.type === _a);
    return !r && this.lastFull ? (this.lastMeta && t.push(this.lastMeta), t.push(this.lastFull)) : r && !n && this.lastMeta && t.push(this.lastMeta), [...t, ...this.events];
  }
  /** True when the buffer can produce a scrubbable replay: a full snapshot + at least one event to
   *  play beyond the meta+full pair (a lone meta+full renders a single static frame, not a replay). */
  isPlayable() {
    const t = this.snapshot(), r = t.some((i) => i.type === ts), n = t.some((i) => i.type !== ts && i.type !== _a);
    return r && n;
  }
  clear() {
    this.events = [], this.lastMeta = null, this.lastFull = null;
  }
}
function N0(e, t = {}) {
  const r = t.windowMs ?? 6e4, n = new O0({
    windowMs: r,
    maxEvents: t.maxEvents ?? 2e3
  }), i = t.maskAllInputs !== !1, s = t.maskText !== !1, o = Math.max(15e3, Math.round(r / 2));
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
      checkoutEveryNms: o,
      maskAllInputs: i,
      // Mask every text node by default. rrweb calls maskTextFn(text) per node; '*' keeps layout.
      maskTextFn: s ? (l) => "*".repeat(l.length) : void 0,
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
const Eh = "klav-sims-live", Ch = "klav-sims-overlay", Dd = "klav-sims-ext-css";
let $t = null, un = null, jt = null, Un = null;
const Hr = /* @__PURE__ */ new Map(), Qt = /* @__PURE__ */ new Map();
let Ns = 0, cr = !1, hn = null, Hn = null, Si = !1, Cr = null, bl = 0, dn = 0, jr = /* @__PURE__ */ new Set(), Mt = null, Yr = null, Yt = null, gr = [];
const yr = /* @__PURE__ */ new Set();
let jn = !1, br = "", ut = null, fn = null, Er = null, Br = null, wt = null, mn = null, or = null, sr = null, mr = null, Vt = null, Bn = null;
const Ps = /* @__PURE__ */ new Set();
function P0(e) {
  return String(e || "").trim().toLowerCase().replace(/\s+/g, " ");
}
function kl(e, t) {
  return `${e}::${P0(t.text)}`;
}
const z0 = 0.55, $0 = 0.8, vl = [];
function Mh(e) {
  const t = String(e || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(), r = /* @__PURE__ */ new Set();
  if (!t) return r;
  const n = `  ${t} `;
  for (let i = 0; i < n.length - 2; i++) r.add(n.slice(i, i + 3));
  return r;
}
function D0(e, t) {
  if (e.size === 0 || t.size === 0) return 0;
  let r = 0;
  for (const n of e) t.has(n) && r++;
  return r / Math.sqrt(e.size * t.size);
}
function F0(e, t) {
  const r = Mh(t.text);
  return vl.some((n) => D0(r, n.grams) >= (n.simId === e ? z0 : $0));
}
function U0(e, t) {
  Ps.add(kl(e, t)), vl.push({ simId: e, grams: Mh(t.text) });
}
function Rh(e) {
  try {
    document.dispatchEvent(new CustomEvent("klavity:sims-live", { detail: { active: e } }));
  } catch {
  }
}
const B0 = `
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
`, q0 = `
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
function Fd(e, t) {
  const r = e.replace("#", ""), n = (c) => parseInt(c, 16), [i, s, o] = r.length === 3 ? [n(r[0] + r[0]), n(r[1] + r[1]), n(r[2] + r[2])] : [n(r.slice(0, 2)), n(r.slice(2, 4)), n(r.slice(4, 6))];
  return `rgba(${i},${s},${o},${t})`;
}
function W0(e) {
  if (e.suggestedBug) return !0;
  const t = String(e.priority ?? "").trim().toLowerCase();
  if (t && t !== "none") return !0;
  const r = String(e.sentiment ?? "").trim().toLowerCase();
  return r ? !(/* @__PURE__ */ new Set(["positive", "satisfied", "delighted", "neutral", "none"])).has(r) : !1;
}
function ja() {
  var e, t;
  try {
    return ((t = (e = window.matchMedia) == null ? void 0 : e.call(window, "(prefers-reduced-motion: reduce)")) == null ? void 0 : t.matches) ?? !1;
  } catch {
    return !1;
  }
}
function H0(e) {
  return new Promise((t) => setTimeout(t, e));
}
function Yn(e) {
  const t = String(e.priority ?? "").trim().toLowerCase();
  return t === "high" || t === "critical" || t === "urgent" ? "HIGH" : t === "medium" || t === "med" ? "MED" : t === "low" ? "LOW" : e.suggestedBug ? "HIGH" : null;
}
const Th = { HIGH: "h", MED: "m", LOW: "l" }, Ud = { HIGH: 0, MED: 1, LOW: 2 };
function j0(e) {
  if (!e) return !1;
  if (e === jt || e === $t || e.id === Ch || e.id === Eh || e.id === "klavity-widget-host") return !0;
  const t = e.classList;
  return !!t && t.contains("klav-halo");
}
function Y0(e) {
  const t = [];
  for (const r of [jt, $t])
    r && (t.push({ el: r, vis: r.style.visibility }), r.style.visibility = "hidden");
  try {
    return e();
  } finally {
    for (const { el: r, vis: n } of t) r.style.visibility = n;
  }
}
function Ah(e) {
  const t = e.targetViewport;
  return {
    scrollX: Number.isFinite(t == null ? void 0 : t.scrollX) ? Number(t.scrollX) : window.scrollX,
    scrollY: Number.isFinite(t == null ? void 0 : t.scrollY) ? Number(t.scrollY) : window.scrollY,
    width: Math.max(1, Number.isFinite(t == null ? void 0 : t.width) ? Number(t.width) : window.innerWidth),
    height: Math.max(1, Number.isFinite(t == null ? void 0 : t.height) ? Number(t.height) : window.innerHeight)
  };
}
function Lh(e, t) {
  return new DOMRect(
    t.scrollX + e.x * t.width,
    t.scrollY + e.y * t.height,
    Math.max(1, e.w * t.width),
    Math.max(1, e.h * t.height)
  );
}
function Bd(e) {
  return Math.max(0, e.width) * Math.max(0, e.height);
}
function V0(e, t) {
  const r = Math.max(e.left, t.left), n = Math.min(e.right, t.right), i = Math.max(e.top, t.top), s = Math.min(e.bottom, t.bottom);
  return Math.max(0, n - r) * Math.max(0, s - i);
}
function K0(e) {
  return new DOMRect(e.left + window.scrollX, e.top + window.scrollY, e.width, e.height);
}
function _h(e) {
  if (!e || !(e instanceof HTMLElement) || e === document.body || e === document.documentElement || j0(e)) return !1;
  const t = e.getBoundingClientRect();
  if (t.width < 8 || t.height < 8) return !1;
  try {
    const r = getComputedStyle(e);
    if (r.display === "none" || r.visibility === "hidden" || Number(r.opacity) === 0) return !1;
  } catch {
  }
  return !0;
}
function X0(e, t) {
  return Y0(() => {
    const r = /* @__PURE__ */ new Set(), n = [], i = (o) => {
      let c = o;
      for (; c && c !== document.body && c !== document.documentElement; )
        !r.has(c) && _h(c) && (r.add(c), n.push(c)), c = c.parentElement;
    }, s = typeof document.elementsFromPoint == "function" ? document.elementsFromPoint(e, t) : [document.elementFromPoint(e, t)].filter(Boolean);
    for (const o of s) i(o);
    return n;
  });
}
function G0(e, t) {
  const r = Ah(t), n = Lh(e, r), i = Math.max(2, Math.min(window.innerWidth - 2, n.left + n.width / 2 - window.scrollX)), s = Math.max(2, Math.min(window.innerHeight - 2, n.top + n.height / 2 - window.scrollY)), o = X0(i, s);
  if (!o.length) return null;
  const c = Math.max(1, Bd(n));
  let l = null, d = -1 / 0;
  for (const a of o) {
    const h = K0(a.getBoundingClientRect()), u = V0(h, n);
    if (u <= 0) continue;
    const p = Math.max(1, Bd(h)), g = u / c, f = Math.max(0, (p - u) / p), y = a.tagName.toLowerCase(), M = /^(button|a|input|textarea|select|label|section|article|nav|header|footer|main|form)$/.test(y) ? 0.18 : 0, v = p > window.innerWidth * window.innerHeight * 0.92 ? 0.8 : 0, w = g - f * 0.35 + M - v;
    w > d && (l = a, d = w);
  }
  return l ?? o[0] ?? null;
}
async function J0(e, t) {
  if (e >= window.scrollX + 80 && e <= window.scrollX + window.innerWidth - 80 && t >= window.scrollY + 80 && t <= window.scrollY + window.innerHeight - 80) return;
  const i = Math.max(0, document.documentElement.scrollHeight - window.innerHeight), s = Math.max(0, document.documentElement.scrollWidth - window.innerWidth), o = Math.max(0, Math.min(i, t - window.innerHeight * 0.38)), c = Math.max(0, Math.min(s, e - window.innerWidth * 0.45));
  try {
    window.scrollTo({ top: o, left: c, behavior: ja() ? "auto" : "smooth" });
  } catch {
    window.scrollTo(c, o);
  }
  await H0(ja() ? 80 : 520);
}
const Z0 = /* @__PURE__ */ new Set([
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
function Q0(e) {
  const t = /* @__PURE__ */ new Set();
  return String(e || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((r) => r.length < 4 || Z0.has(r) || t.has(r) ? !1 : (t.add(r), !0));
}
function e1(e) {
  const t = Q0(e.text);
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
  const s = Array.from(document.querySelectorAll(r)).slice(0, 700);
  for (const o of s) {
    if (!_h(o)) continue;
    const c = o.getBoundingClientRect(), l = [
      o.textContent || "",
      o.getAttribute("aria-label") || "",
      o.getAttribute("title") || "",
      o.getAttribute("placeholder") || "",
      o.getAttribute("data-testid") || "",
      o.id || "",
      typeof o.className == "string" ? o.className : ""
    ].join(" ").toLowerCase();
    if (!l.trim()) continue;
    const d = t.reduce((f, y) => f + (l.includes(y) ? 1 : 0), 0);
    if (!d) continue;
    const a = o.tagName.toLowerCase(), h = /^(button|a|input|textarea|select|label|h1|h2|h3|section|article|nav|header|footer|main|form)$/.test(a) ? 0.6 : 0, p = Math.max(1, c.width * c.height) > window.innerWidth * window.innerHeight * 0.85 ? 1.1 : 0, g = d / t.length + h - p;
    g > i && (n = o, i = g);
  }
  return n;
}
async function t1(e, t = {}) {
  if (e.region) {
    const r = Ah(e), n = Lh(e.region, r);
    t.scroll !== !1 && await J0(n.left + n.width / 2, n.top + n.height / 2);
    const i = G0(e.region, e);
    if (i) return i;
  }
  return e1(e);
}
function r1() {
  if ($t && un) return un;
  $t = document.createElement("div"), $t.id = Eh, $t.setAttribute("data-klavity-ui", "sims-live"), $t.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;", un = $t.attachShadow({ mode: "open" }), qb(un);
  const e = document.createElement("style");
  return e.textContent = B0, un.appendChild(e), document.body.appendChild($t), un;
}
function Ih() {
  if (jt) return jt;
  if (!document.getElementById(Dd)) {
    const e = document.createElement("style");
    e.id = Dd, e.textContent = q0, document.head.appendChild(e);
  }
  return jt = document.createElement("div"), jt.id = Ch, jt.setAttribute("data-klavity-ui", "sims-live-overlay"), jt.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;z-index:2147483640;pointer-events:none;overflow:visible;", document.body.appendChild(jt), jt;
}
function Oh(e, t) {
  return Ub({
    name: e.name,
    initials: e.initials,
    photoUrl: e.photoUrl,
    color: e.accent,
    animate: !1,
    legs: !0,
    size: t
  });
}
function Nh() {
  fn && (fn.textContent = "", [...jr].slice(0, 3).forEach((e) => {
    const t = Hr.get(e);
    t && fn.appendChild(Oh(t, 26));
  }));
}
function n1(e, t = {}) {
  if (!(typeof document > "u")) {
    if (!$t || !$t.isConnected) {
      Ph(e.map((r) => r.id), e, t);
      return;
    }
    t.onClose && (Mt = t.onClose), t.simControls && (Yr = t.simControls);
    for (const r of e.slice(0, 8))
      Hr.has(r.id) || Hr.set(r.id, { simId: r.id, accent: r.accent || "#6366f1", initials: r.initials || r.name.slice(0, 2).toUpperCase(), name: r.name, photoUrl: r.photoUrl });
    jr = new Set(e.slice(0, 8).map((r) => r.id)), Nh(), wn(), cr && yn();
  }
}
function ys() {
  var e;
  Je(Yt), Yt = null, yr.clear(), br = "", (e = wt == null ? void 0 : wt.querySelector(".ksl-sims-btn")) == null || e.setAttribute("aria-expanded", "false");
}
function i1(e) {
  if (Yt) {
    ys();
    return;
  }
  !wt || !Yr || (Yt = document.createElement("div"), Yt.className = "ksl-simmenu", Yt.setAttribute("role", "dialog"), Yt.setAttribute("aria-label", "Run or stop Sims"), wt.appendChild(Yt), e.setAttribute("aria-expanded", "true"), gr = [], qr(!0), Yr.list().then((t) => {
    gr = t, qr();
  }).catch((t) => {
    br = (t == null ? void 0 : t.message) || "Couldn't load your Sims.", qr();
  }));
}
function s1(e) {
  const t = document.createElement("div"), r = yr.has(e.id);
  t.className = "ksl-sm-row" + (e.active ? e.running ? " is-running" : "" : " is-off") + (r ? " is-sel" : ""), t.dataset.simId = e.id;
  const n = document.createElement("span");
  n.className = "ksl-sm-av", n.style.background = o1(e.accent) || "#6366f1", n.textContent = (e.initials || e.name.slice(0, 2)).slice(0, 2).toUpperCase();
  const i = document.createElement("div");
  i.className = "ksl-sm-meta";
  const s = document.createElement("div");
  s.className = "ksl-sm-name", s.textContent = e.name;
  const o = document.createElement("div");
  if (o.className = "ksl-sm-st", o.textContent = e.active ? e.running ? "Running" : "Not running" : "Deactivated", o.dataset.kind = "run", i.append(s, o), !e.active) {
    t.setAttribute("aria-disabled", "true"), t.tabIndex = 0;
    const a = () => {
      br = `${e.name} is deactivated. Activate this Sim on the Sims tab to run it.`, qr();
    };
    return t.addEventListener("click", a), t.addEventListener("keydown", (h) => {
      (h.key === " " || h.key === "Enter") && (h.preventDefault(), a());
    }), t.append(n, i), t;
  }
  const c = document.createElement("span");
  c.className = "ksl-sm-chk" + (r ? " on" : ""), c.innerHTML = r ? ee("check", { size: 11 }) : "", t.setAttribute("role", "checkbox"), t.setAttribute("aria-checked", String(r)), t.tabIndex = 0;
  const l = () => {
    jn || (r ? yr.delete(e.id) : yr.add(e.id), br = "", qr());
  };
  t.addEventListener("click", l), t.addEventListener("keydown", (a) => {
    a.target === t && (a.key === " " || a.key === "Enter") && (a.preventDefault(), l());
  });
  const d = document.createElement("button");
  return d.type = "button", d.className = "ksl-sm-act" + (e.running ? " is-stop" : ""), d.dataset.action = e.running ? "stop" : "run", d.disabled = jn, d.setAttribute("aria-label", `${e.running ? "Stop" : "Run"} ${e.name}`), d.innerHTML = ee(e.running ? "square" : "play", { size: 11 }) + `<span>${e.running ? "Stop" : "Run"}</span>`, d.addEventListener("click", (a) => {
    a.stopPropagation(), Ya(e.running ? "stop" : "run", [e.id]);
  }), d.addEventListener("keydown", (a) => a.stopPropagation()), t.append(c, n, i, d), t;
}
function qr(e = !1) {
  var S;
  const t = Yt;
  if (!t) return;
  const r = ((S = t.querySelector(".ksl-sm-list")) == null ? void 0 : S.scrollTop) ?? 0;
  t.textContent = "";
  const n = gr.filter((T) => T.active), i = n.filter((T) => T.running), s = n.filter((T) => !T.running), o = gr.filter((T) => !T.active), c = document.createElement("div");
  c.className = "ksl-sm-head";
  const l = document.createElement("button");
  l.type = "button", l.className = "ksl-sm-back", l.setAttribute("aria-label", "Back to findings"), l.title = "Back to findings", l.innerHTML = ee("chevron-left", { size: 16 }), l.addEventListener("click", () => ys());
  const d = document.createElement("div");
  d.className = "ksl-sm-titles";
  const a = document.createElement("div");
  a.className = "ksl-sm-title", a.textContent = "Sims on this page";
  const h = document.createElement("div");
  h.className = "ksl-sm-sub", h.textContent = e ? "Loading…" : n.length ? `${i.length} of ${n.length} running` : "No activated Sims yet", d.append(a, h);
  const u = document.createElement("span");
  u.className = "ksl-head-btns";
  const p = document.createElement("button");
  if (p.type = "button", p.className = "ksl-icon-btn ksl-sm-min", p.title = "Minimize", p.setAttribute("aria-label", "Minimize Sims feedback panel"), p.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>', p.addEventListener("click", () => {
    ys(), os();
  }), u.appendChild(p), Mt) {
    const T = document.createElement("button");
    T.type = "button", T.className = "ksl-icon-btn ksl-close-btn ksl-sm-close", T.title = "Close and stop all Sims", T.setAttribute("aria-label", "Close Sims feedback and stop all Sims"), T.innerHTML = ee("x", { size: 15 }), T.addEventListener("click", () => {
      try {
        Mt == null || Mt();
      } catch {
      }
    }), u.appendChild(T);
  }
  c.append(l, d, u), t.appendChild(c);
  const g = document.createElement("div");
  if (g.className = "ksl-sm-list", e) g.innerHTML = '<div class="ksl-sm-empty">Loading Sims…</div>';
  else if (!gr.length) g.innerHTML = '<div class="ksl-sm-empty">No Sims in this project yet.</div>';
  else {
    if (n.length > 1) {
      const P = n.filter((qe) => yr.has(qe.id)).length, D = P === n.length, z = document.createElement("div");
      z.className = "ksl-sm-all", z.setAttribute("role", "checkbox"), z.setAttribute("aria-checked", D ? "true" : P ? "mixed" : "false"), z.tabIndex = 0;
      const re = document.createElement("span");
      re.className = "ksl-sm-chk" + (D ? " on" : P ? " mixed" : ""), re.innerHTML = D ? ee("check", { size: 11 }) : P ? '<span style="width:8px;height:2px;background:#fff;border-radius:2px"></span>' : "";
      const G = document.createElement("span");
      G.textContent = "Select all", z.append(re, G);
      const _ = () => {
        jn || (n.forEach((qe) => D ? yr.delete(qe.id) : yr.add(qe.id)), br = "", qr());
      };
      z.addEventListener("click", _), z.addEventListener("keydown", (qe) => {
        (qe.key === " " || qe.key === "Enter") && (qe.preventDefault(), _());
      }), g.appendChild(z);
    }
    const T = (P, D, z) => {
      if (!D.length) return;
      const re = document.createElement("div");
      if (re.className = "ksl-sm-group", re.textContent = `${P} · ${D.length}`, g.appendChild(re), z) {
        const G = document.createElement("div");
        G.className = "ksl-sm-group-note", G.textContent = z, g.appendChild(G);
      }
      for (const G of D) g.appendChild(s1(G));
    };
    T("Running", i), T("Not running", s), T("Deactivated", o, "Activate these on the Sims tab to run them here.");
  }
  if (t.appendChild(g), g.scrollTop = r, br) {
    const T = document.createElement("div");
    T.className = "ksl-sm-note", T.setAttribute("role", "status"), T.textContent = br, t.appendChild(T);
  }
  const f = n.filter((T) => yr.has(T.id)), y = f.filter((T) => !T.running).map((T) => T.id), M = f.filter((T) => T.running).map((T) => T.id), v = document.createElement("div");
  v.className = "ksl-sm-foot";
  const w = document.createElement("span");
  w.className = "ksl-sm-cnt", w.textContent = f.length ? `${f.length} selected` : "Tick Sims to run or stop several";
  const L = document.createElement("button");
  L.type = "button", L.className = "ksl-sm-bulk", L.dataset.action = "run-selected", L.disabled = jn || !y.length, L.innerHTML = ee("play", { size: 11 }) + `<span>Run${y.length ? " " + y.length : ""}</span>`, L.addEventListener("click", () => void Ya("run", y));
  const E = document.createElement("button");
  E.type = "button", E.className = "ksl-sm-bulk is-stop", E.dataset.action = "stop-selected", E.disabled = jn || !M.length, E.innerHTML = ee("square", { size: 11 }) + `<span>Stop${M.length ? " " + M.length : ""}</span>`, E.addEventListener("click", () => void Ya("stop", M)), v.append(w, L, E), t.appendChild(v);
}
let Ia = Promise.resolve(), rs = 0;
async function Ya(e, t) {
  if (!Yr || !t.length) return;
  const r = Yr, n = new Set(t);
  gr = gr.map((s) => s.active && n.has(s.id) ? { ...s, running: e === "run" } : s);
  for (const s of t) yr.delete(s);
  const i = t.length;
  br = e === "run" ? `${i === 1 ? "Sim is" : `${i} Sims are`} running.` : `${i === 1 ? "Sim" : `${i} Sims`} stopped. Reported issues stay here and in Sim Reports.`, qr(), rs++, Ia = Ia.then(async () => {
    try {
      const s = await (e === "run" ? r.run(t) : r.stop(t));
      rs--, rs || (gr = s);
    } catch (s) {
      rs--, br = (s == null ? void 0 : s.message) || "Couldn't update the Sims — please try again.";
      try {
        gr = await r.list();
      } catch {
      }
    }
    Yt && Yt.isConnected && qr();
  }), await Ia;
}
function o1(e) {
  return /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(String(e || "")) ? String(e) : null;
}
function Ph(e, t = [], r = {}) {
  if (typeof document > "u") return;
  Ka(), Mt = r.onClose ?? null, Yr = r.simControls ?? null;
  const n = r1();
  Ih(), Un = new AbortController();
  const i = e === "all" ? t : t.filter((u) => e.includes(u.id));
  if (!i.length) {
    console.warn("[KlavitySims] deploy(): no matching Sims — panel not mounted."), Ka();
    return;
  }
  i.slice(0, 8).forEach((u) => {
    const p = u.accent || "#6366f1", g = u.initials || u.name.slice(0, 2).toUpperCase();
    Hr.set(u.id, { simId: u.id, accent: p, initials: g, name: u.name, photoUrl: u.photoUrl });
  });
  const s = document.createElement("div");
  s.className = "ksl-root", n.appendChild(s), Vt = document.createElement("div"), Vt.className = "ksl-sr", Vt.id = "ksl-announcer", Vt.setAttribute("aria-live", "polite"), Vt.setAttribute("aria-atomic", "true"), s.appendChild(Vt), ut = document.createElement("button"), ut.type = "button", ut.className = "ksl-launcher", ut.setAttribute("aria-label", "Open Sims feedback panel"), ut.addEventListener("click", () => c1());
  const o = document.createElement("span");
  o.className = "ksl-pill", fn = document.createElement("span"), fn.className = "ksl-pill-avatars", Er = document.createElement("span"), Er.className = "ksl-pill-txt", o.append(fn, Er), Br = document.createElement("span"), Br.className = "ksl-pill-badge", Br.hidden = !0, ut.append(o, Br);
  const c = document.createElement("div");
  if (c.className = "ksl-launch-group", c.appendChild(ut), Mt) {
    const u = document.createElement("button");
    u.type = "button", u.className = "ksl-stop-all", u.title = "Stop all Sims", u.setAttribute("aria-label", "Stop all Sims"), u.textContent = "Stop", u.addEventListener("click", (p) => {
      p.stopPropagation();
      try {
        Mt == null || Mt();
      } catch {
      }
    }), c.appendChild(u);
  }
  s.appendChild(c), jr = new Set(i.slice(0, 8).map((u) => u.id)), Nh(), wt = document.createElement("section"), wt.className = "ksl-panel", wt.setAttribute("aria-label", "Sims feedback"), wt.setAttribute("role", "dialog");
  const l = document.createElement("div");
  l.className = "ksl-head";
  const d = document.createElement("div");
  d.className = "ksl-title-row";
  const a = document.createElement("div");
  a.className = "ksl-title", a.textContent = "Sims feedback";
  const h = document.createElement("button");
  if (h.type = "button", h.className = "ksl-icon-btn", h.title = "Minimize", h.setAttribute("aria-label", "Minimize Sims feedback panel"), Mt) {
    h.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>', h.addEventListener("click", () => os());
    const u = document.createElement("button");
    u.type = "button", u.className = "ksl-icon-btn ksl-close-btn", u.title = "Close and stop all Sims", u.setAttribute("aria-label", "Close Sims feedback and stop all Sims"), u.innerHTML = ee("x", { size: 15 }), u.addEventListener("click", () => {
      try {
        Mt == null || Mt();
      } catch {
      }
    });
    const p = document.createElement("span");
    if (p.className = "ksl-head-btns", Yr) {
      const g = document.createElement("button");
      g.type = "button", g.className = "ksl-sims-btn", g.setAttribute("aria-haspopup", "dialog"), g.setAttribute("aria-expanded", "false"), g.title = "Run or stop Sims", g.innerHTML = ee("users", { size: 14 }) + "<span>Sims</span>", g.addEventListener("click", () => i1(g)), p.append(g);
    }
    p.append(h, u), d.append(a, p);
  } else
    h.innerHTML = ee("x", { size: 15 }), h.addEventListener("click", () => os()), d.append(a, h);
  mn = document.createElement("div"), mn.className = "ksl-count", or = document.createElement("div"), or.className = "ksl-status", or.hidden = !0, or.setAttribute("role", "status"), sr = document.createElement("div"), sr.className = "ksl-chips", l.append(d, mn, or, sr), mr = document.createElement("div"), mr.className = "ksl-list", mr.setAttribute("role", "list"), wt.append(l, mr), s.appendChild(wt), document.addEventListener("keydown", (u) => {
    if (u.key === "Escape" && Yt) {
      ys();
      return;
    }
    u.key === "Escape" && cr && os();
  }, { signal: Un.signal }), Rh(!0), wn();
}
function wl(e) {
  Si = e, ut == null || ut.classList.toggle("is-reviewing", e), wn(), cr && yn();
}
function xl() {
  const e = jr.size || Hr.size, t = e === 1 ? "Sim is" : "Sims are";
  switch (Cr) {
    case "analysing":
      return `${e === 1 ? "Sim is" : `${e} Sims are`} analysing this page…`;
    case "running":
      return `${t} running on this page…`;
    case "completed": {
      const r = Ns - bl;
      return `Sim run completed · ${r ? `${r} new finding${r === 1 ? "" : "s"}` : "no new findings"}`;
    }
    case "failed":
      return "Sim run didn't finish — it will retry on the next change.";
    default:
      return "";
  }
}
function a1(e) {
  e === "analysing" ? (dn === 0 && (bl = Ns), dn++) : e === "completed" || e === "failed" ? (dn = Math.max(0, dn - 1), dn > 0 && (e = "running")) : e === null && (dn = 0), Cr = e, wl(e === "analysing" || e === "running"), Vt && e && (Vt.textContent = xl());
}
function l1() {
  if (!or || (or.hidden = !Cr, or.className = "ksl-status" + (Cr ? ` is-${Cr}` : ""), or.textContent = "", !Cr)) return;
  const e = document.createElement("span");
  e.className = "ksl-status-dot";
  const t = document.createElement("span");
  t.className = "ksl-status-txt", t.textContent = xl(), or.append(e, t);
}
function c1() {
  !wt || !ut || (cr = !0, wt.classList.add("is-open"), ut.hidden = !0, ut.parentElement && (ut.parentElement.hidden = !0), yn());
}
function os() {
  !wt || !ut || (cr = !1, wt.classList.remove("is-open"), ut.hidden = !1, ut.parentElement && (ut.parentElement.hidden = !1), wn());
}
function zh() {
  const e = Array.from(Qt.values()), t = new Set(e.map((n) => n.entry.simId)), r = e.filter((n) => Yn(n.obs) === "HIGH").length;
  return { total: e.length, sims: t.size, high: r };
}
function wn() {
  const e = zh();
  if (Er)
    if (Cr === "analysing" || Cr === "running")
      Er.textContent = xl();
    else if (Si && e.total === 0)
      Er.innerHTML = "Your Sims are reviewing…";
    else if (e.total === 0) {
      const t = jr.size || Hr.size;
      Er.innerHTML = `${t} Sim${t === 1 ? " is" : "s are"} running on this page`;
    } else
      Er.innerHTML = `<b>${e.total}</b> finding${e.total === 1 ? "" : "s"} from your Sims`;
  Br && (Br.hidden = e.high === 0, Br.textContent = `${e.high} high`), l1(), cr && $h(e);
}
function $h(e) {
  mn && (e.total === 0 ? mn.innerHTML = Si ? "Your Sims are reviewing this page…" : "No findings yet — your Sims are watching." : mn.innerHTML = `<b>${e.total}</b> finding${e.total === 1 ? "" : "s"} from <b>${e.sims}</b> Sim${e.sims === 1 ? "" : "s"}` + (e.high > 0 ? ` · <span class="ksl-hi">${e.high} high</span>` : "")), u1();
}
function u1() {
  if (!sr) return;
  const e = Array.from(Qt.values());
  if (sr.hidden = e.length === 0, sr.textContent = "", !e.length) return;
  const t = document.createElement("span");
  t.className = "ksl-chips-label", t.textContent = "Sim", sr.appendChild(t);
  const r = /* @__PURE__ */ new Map();
  e.forEach((i) => {
    const s = r.get(i.entry.simId) ?? { entry: i.entry, n: 0 };
    s.n += 1, r.set(i.entry.simId, s);
  }), r.forEach(({ entry: i, n: s }) => {
    const o = document.createElement("button");
    o.type = "button", o.className = "ksl-chip" + (hn === i.simId ? " is-on" : ""), o.setAttribute("aria-pressed", String(hn === i.simId));
    const c = document.createElement("span");
    c.className = "ksl-dot", c.style.background = i.accent, o.append(c, document.createTextNode(`${i.initials} · ${s}`)), o.addEventListener("click", () => {
      hn = hn === i.simId ? null : i.simId, yn();
    }), sr.appendChild(o);
  });
  const n = document.createElement("span");
  n.className = "ksl-chips-label", n.style.marginLeft = "6px", n.textContent = "Priority", sr.appendChild(n), ["HIGH", "MED", "LOW"].forEach((i) => {
    const s = e.filter((l) => Yn(l.obs) === i).length;
    if (!s) return;
    const o = document.createElement("button");
    o.type = "button";
    const c = Hn === i;
    o.className = "ksl-chip" + (c ? ` sev-on-${Th[i]}` : ""), o.setAttribute("aria-pressed", String(c)), o.textContent = `${i} · ${s}`, o.addEventListener("click", () => {
      Hn = Hn === i ? null : i, yn();
    }), sr.appendChild(o);
  });
}
function d1() {
  return Array.from(Qt.values()).filter((e) => !hn || e.entry.simId === hn).filter((e) => !Hn || Yn(e.obs) === Hn).sort((e, t) => {
    const r = Yn(e.obs), n = Yn(t.obs), i = r ? Ud[r] : 3, s = n ? Ud[n] : 3;
    return i - s;
  });
}
function p1(e) {
  const { entry: t, obs: r } = e, n = Yn(r), i = document.createElement("div");
  i.className = "ksl-row", i.setAttribute("role", "listitem"), i.dataset.id = e.id, i.style.borderLeftColor = t.accent;
  const s = document.createElement("div");
  s.className = "ksl-r-head", s.appendChild(Oh(t, 26));
  const o = document.createElement("span");
  o.className = "ksl-r-name", o.style.color = t.accent, o.textContent = t.name, s.appendChild(o);
  const c = String(r.sentiment ?? "").trim();
  if (c) {
    const g = document.createElement("span");
    g.className = "ksl-r-sent", g.textContent = c, s.appendChild(g);
  }
  if (n) {
    const g = document.createElement("span");
    g.className = `ksl-sev ${Th[n]}`, g.setAttribute("aria-label", `Priority: ${n}`), g.textContent = n, s.appendChild(g);
  }
  i.appendChild(s);
  const l = document.createElement("div");
  l.className = "ksl-r-obs", l.textContent = r.text || "", i.appendChild(l);
  const d = document.createElement("button");
  d.type = "button", d.className = "ksl-r-expand", d.textContent = "Show more", d.addEventListener("click", () => {
    const g = i.classList.toggle("is-expanded");
    d.textContent = g ? "Show less" : "Show more";
  }), i.appendChild(d);
  const a = document.createElement("div");
  a.className = "ksl-r-actions";
  const h = document.createElement("button");
  h.type = "button", h.className = "ksl-r-act track", h.innerHTML = ee("bug", { size: 12 }) + " Track as Bug", h.setAttribute("aria-label", `Track feedback from ${t.name} as a bug`), h.addEventListener("click", () => {
    var g;
    (g = as.onTriage) == null || g.call(as, r, t.name), qd(e.id);
  });
  const u = document.createElement("button");
  u.type = "button", u.className = "ksl-r-act jump", u.innerHTML = ee("map-pin", { size: 12 }) + " Jump to on page", u.setAttribute("aria-label", `Jump to where ${t.name} flagged this`), u.addEventListener("click", () => {
    f1(e.id);
  });
  const p = document.createElement("button");
  return p.type = "button", p.className = "ksl-r-act dismiss", p.textContent = "Dismiss", p.setAttribute("aria-label", `Dismiss feedback from ${t.name}`), p.addEventListener("click", () => {
    qd(e.id);
  }), a.append(h, u, p), i.appendChild(a), i;
}
function h1(e) {
  e.querySelectorAll(".ksl-row").forEach((t) => {
    const r = t.querySelector(".ksl-r-obs");
    r && r.scrollHeight - r.clientHeight > 4 && t.classList.add("is-clamped");
  });
}
function yn() {
  if (!mr || !cr) {
    wn();
    return;
  }
  const e = zh();
  $h(e);
  const t = d1();
  if (mr.textContent = "", !t.length) {
    const n = document.createElement("div");
    n.className = "ksl-empty";
    const i = Qt.size > 0;
    if (Si && !i) {
      const s = document.createElement("div");
      s.className = "ksl-empty-title", s.textContent = "Your Sims are reviewing this page…";
      const o = document.createElement("div");
      o.textContent = "Findings will appear here as they spot things.";
      const c = document.createElement("div");
      c.className = "ksl-shimmer", n.append(s, o, c);
    } else if (i)
      n.textContent = "No findings match these filters.";
    else {
      const s = document.createElement("div");
      s.className = "ksl-empty-title", s.textContent = "No findings yet";
      const o = document.createElement("div");
      o.textContent = "Your Sims are watching this page as a first-time customer would.", n.append(s, o);
    }
    mr.appendChild(n), Qt.forEach((s) => {
      s.rowEl = null;
    });
    return;
  }
  t.forEach((n) => {
    const i = p1(n);
    n.rowEl = i, mr.appendChild(i);
  });
  const r = new Set(t.map((n) => n.id));
  Qt.forEach((n) => {
    r.has(n.id) || (n.rowEl = null);
  }), h1(mr);
}
function Va() {
  Bn == null || Bn(), Bn = null;
}
async function f1(e) {
  const t = Qt.get(e);
  if (!t) return;
  const r = await t1(t.obs, { scroll: !0 });
  !r || !jt || m1(r, t.entry.accent);
}
function m1(e, t) {
  Va();
  const r = Ih(), n = document.createElement("div");
  n.className = "klav-halo", n.style.borderColor = t, n.style.boxShadow = `0 0 0 4px ${Fd(t, 0.16)},0 0 24px ${Fd(t, 0.2)}`, r.appendChild(n);
  const i = new AbortController(), s = () => {
    const d = e.getBoundingClientRect(), a = d.width > 0 && d.height > 0 && d.bottom > 0 && d.right > 0 && d.top < window.innerHeight && d.left < window.innerWidth;
    n.style.display = a ? "" : "none", a && (n.style.left = `${d.left - 5}px`, n.style.top = `${d.top - 5}px`, n.style.width = `${d.width + 10}px`, n.style.height = `${d.height + 10}px`);
  }, o = () => requestAnimationFrame(s);
  s(), window.addEventListener("scroll", o, { passive: !0, signal: i.signal }), window.addEventListener("resize", o, { signal: i.signal });
  const c = setTimeout(() => {
    n.style.opacity = "0", n.style.transition = "opacity .3s ease", setTimeout(() => {
      Bn === l && Va();
    }, 320);
  }, 3200), l = () => {
    clearTimeout(c), i.abort(), Je(n);
  };
  Bn = l;
}
function g1(e, t) {
  const r = `f_${e.simId}_${++Ns}`;
  Qt.set(r, { id: r, entry: e, obs: t, rowEl: null }), cr ? yn() : wn(), Vt && (Vt.textContent = "", requestAnimationFrame(() => {
    Vt && (Vt.textContent = `${e.name}: ${t.text || ""}`);
  }));
}
function y1(e) {
  const t = Qt.get(e);
  if (!t) return;
  const r = () => {
    Qt.delete(e), cr ? yn() : wn();
  };
  t.rowEl && cr ? (t.rowEl.classList.add("is-removing"), setTimeout(r, ja() ? 0 : 300)) : r();
}
function qd(e) {
  const t = Qt.get(e);
  t && (Ps.add(kl(t.entry.simId, t.obs)), y1(e));
}
function b1(e, t, r) {
  if (!$t) return;
  const n = Hr.get(e);
  if (!n) {
    console.warn(`[KlavitySims] renderFeedback: simId "${e}" not registered`);
    return;
  }
  if (r.length && !(jr.size && !jr.has(e))) {
    wl(!1);
    for (const i of r) {
      if (!W0(i)) continue;
      const s = kl(e, i);
      Ps.has(s) || F0(e, i) || (U0(e, i), g1(n, i));
    }
  }
}
function Ka() {
  Va(), Qt.clear(), Ns = 0, Hr.clear(), Ps.clear(), vl.length = 0, cr = !1, hn = null, Hn = null, Si = !1, Cr = null, bl = 0, dn = 0, jr = /* @__PURE__ */ new Set(), Mt = null, Yr = null, Yt = null, gr = [], yr.clear(), jn = !1, br = "", Un == null || Un.abort(), Un = null, ut = null, fn = null, Er = null, Br = null, wt = null, mn = null, or = null, sr = null, mr = null, Vt = null, Je(jt), jt = null, Je($t), $t = null, un = null, Rh(!1);
}
const as = {
  deploy: Ph,
  updateSims: n1,
  setReviewing: wl,
  setRunStatus: a1,
  renderFeedback: b1,
  undeploy: Ka,
  onTriage: null
};
function k1() {
  typeof window > "u" || window.KlavitySims || (window.KlavitySims = as);
}
typeof window < "u" && k1();
const Wd = "klav-ao-css", v1 = "klav-ao-overlay";
function w1(e, t, r, n, i, s = 10) {
  const l = !(e.y - r - 14 >= s), d = l ? e.y + e.h + 14 : e.y - r - 14, a = Math.max(s, Math.min(d, i - r - s));
  return { left: Math.max(s, Math.min(e.x, n - t - s)), top: a, below: l };
}
const x1 = `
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
let cn = null, S1 = 1;
const bs = /* @__PURE__ */ new Map();
function Hd(e, t) {
  const r = e.replace("#", ""), n = (c) => parseInt(c, 16), [i, s, o] = r.length === 3 ? [n(r[0] + r[0]), n(r[1] + r[1]), n(r[2] + r[2])] : [n(r.slice(0, 2)), n(r.slice(2, 4)), n(r.slice(4, 6))];
  return `rgba(${i},${s},${o},${t})`;
}
function E1() {
  if (cn) return cn;
  if (!document.getElementById(Wd)) {
    const e = document.createElement("style");
    e.id = Wd, e.textContent = x1, document.head.appendChild(e);
  }
  return cn = document.createElement("div"), cn.id = v1, cn.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;pointer-events:none;overflow:visible;z-index:2147483640;", document.body.appendChild(cn), cn;
}
function z1(e, t, r = {}) {
  const n = E1(), i = r.color ?? "#6366f1", s = `klav-ao-${S1++}`, o = 5, c = document.createElement("div");
  c.className = "klav-ao-halo", c.dataset.aoId = s, c.style.left = e.x - o + "px", c.style.top = e.y - o + "px", c.style.width = e.w + o * 2 + "px", c.style.height = e.h + o * 2 + "px", c.style.borderColor = i, c.style.boxShadow = `0 0 0 4px ${Hd(i, 0.14)},0 0 24px ${Hd(i, 0.18)}`, n.appendChild(c);
  let l = null;
  if (t) {
    const h = { x: e.x - o, y: e.y - o, w: e.w + o * 2, h: e.h + o * 2 }, { left: u, top: p, below: g } = w1(
      h,
      224,
      96,
      window.innerWidth,
      window.innerHeight
    );
    l = document.createElement("div"), l.className = "klav-ao-pin" + (g ? " tail-top" : ""), l.dataset.aoId = s, l.style.borderLeftColor = i, l.style.left = u + "px", l.style.top = p + "px", l.setAttribute("role", "status"), l.setAttribute("aria-label", `Annotation: ${t}`);
    const f = document.createElement("div");
    f.className = "klav-ao-hd";
    const y = document.createElement("span");
    y.className = "klav-ao-lbl", y.style.color = i, y.textContent = t, f.appendChild(y);
    const M = r.priority ?? r.severity;
    if (M) {
      const w = M === "medium" ? " sev-m" : M === "low" ? " sev-l" : "", L = document.createElement("span");
      L.className = `klav-ao-sev${w}`, L.textContent = M, f.appendChild(L);
    }
    const v = document.createElement("button");
    v.className = "klav-ao-dismiss", v.textContent = "Dismiss", v.addEventListener("click", () => Dh(s)), l.appendChild(f), l.appendChild(v), n.appendChild(l);
  }
  return bs.set(s, { halo: c, pin: l }), s;
}
function Dh(e) {
  const t = bs.get(e);
  if (!t) return;
  bs.delete(e);
  const { halo: r, pin: n } = t;
  n ? (n.classList.add("is-out"), r.style.animation = "klav-ao-pin-out .22s ease-in forwards", setTimeout(() => {
    Je(n), Je(r);
  }, 240)) : Je(r);
}
function $1() {
  for (const e of [...bs.keys()]) Dh(e);
}
let Sl = Nn, Ur = "";
const Fh = { consoleErrors: [], networkFailures: [] };
let El, Uh, Vn = null;
function On() {
  return Sl.backendUrl || gp;
}
const C1 = 15e3;
function ai(e, t = {}, r = C1) {
  const n = new AbortController(), i = setTimeout(() => n.abort(), r);
  return fetch(e, { ...t, signal: n.signal }).finally(() => clearTimeout(i));
}
function Bh(e) {
  const t = {};
  for (const [r, n] of Object.entries(e))
    n != null && (t[String(r).slice(0, 64)] = String(n).slice(0, 1e3));
  return t;
}
async function jd() {
  return Yg(document.body, {
    filter: (e) => e.id !== "klavity-sdk-host"
  });
}
function M1() {
  return uy(Fh, { identity: El, metadata: Uh });
}
async function R1(e) {
  return iy(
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
    Sl,
    { backend: Yb }
  );
}
function Cl(e = "bug") {
  const t = _b(e, {
    onCaptureFull: jd,
    // KD-3151: "Report Multiple Issues" as a walkthrough of marked issues — no screen-share or mic prompt. This
    // host keeps no saved report, so a walkthrough lives within one page.
    allowWalkthrough: !0,
    onCaptureViewport: () => Kg({ filter: (r) => {
      var n;
      return !((n = r.hasAttribute) != null && n.call(r, "data-klavity-ui"));
    } }),
    // #638: render the "Attach console logs" toggle (default OFF). Console errors ride the report only when
    // the reporter opts in (p.attachConsole) — parity with the widget's privacy-preserving default.
    consoleAttachToggle: !0,
    // Pre-compress each screenshot as it's captured (runs while the reporter types), same as the widget —
    // by submit time the promise is settled so there's zero compression delay before upload.
    compressImage: pu,
    // ── KLA-729 composer AI-assist (parity with widget.ts) — all best-effort, all resolve null on failure ──
    // KLAVITYKLA-241 pre-submit known-issue check: as the reporter types, ask the backend whether this
    // project already tracks a matching issue so they don't file a blind duplicate.
    onCheckKnown: async (r) => {
      try {
        const n = await ai(On() + "/api/widget/known-check", {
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
        const i = await ai(On() + "/api/report/clarity", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ projectId: Ur, text: r, pageUrl: location.href, images: (n == null ? void 0 : n.images) ?? 0, client: Eo() })
        });
        if (!i.ok) return null;
        const s = await i.json().catch(() => null);
        return s && typeof s.tip == "string" && s.tip ? { tip: s.tip } : null;
      } catch {
        return null;
      }
    },
    // KLA-586 AI "Enhance" (POST /api/report/enhance): the reporter's one-liner + the primary shot + picked
    onEnhance: async (r, n) => {
      try {
        const i = await ai(On() + "/api/report/enhance", {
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
            client: Eo()
          })
        }, 3e4);
        if (!i.ok) return null;
        const s = await i.json().catch(() => null);
        return s && s.draft ? s.draft : null;
      } catch {
        return null;
      }
    },
    // KD-995: split a "Record me" walkthrough into separate tickets (POST /api/report/split → the issues the
    // reporter narrated). Resolve null on any failure so the composer keeps the single ticket.
    onSplitRecording: async (r, n) => {
      var i;
      try {
        const s = new FormData();
        s.append("projectId", Ur), s.append("audio", r, "recording.webm"), r.type && s.append("mime", r.type), s.append("pageUrl", location.href), n != null && n.text && s.append("text", n.text), (i = n == null ? void 0 : n.frames) != null && i.length && s.append("frames", JSON.stringify(n.frames));
        const o = await ai(On() + "/api/report/split", { method: "POST", body: s }, 9e4);
        if (!o.ok) return null;
        const c = await o.json().catch(() => null);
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
        const i = await ai(On() + "/api/voice/transcribe", { method: "POST", body: n });
        if (!i.ok) return null;
        const s = await i.json().catch(() => null);
        return s && typeof s.text == "string" ? { text: s.text } : null;
      } catch {
        return null;
      }
    },
    // #647 LIVE streaming dictation: ws(s)://…/api/voice/stream?project=… — the composer PREFERS this and
    // falls back to onDictate then Web Speech on any connect failure.
    dictationStreamUrl: (() => {
      try {
        const r = new URL(On() + "/api/voice/stream");
        return r.protocol = r.protocol === "https:" ? "wss:" : "ws:", r.searchParams.set("project", Ur), r.toString();
      } catch {
        return;
      }
    })(),
    // KLAVITYKLA-438 "Record me": expose the button when the browser can screen-record, driving the
    // consent → record overlay from the shared sdk recorder (same as the widget).
    allowRecording: (() => {
      try {
        return Lp();
      } catch {
        return !1;
      }
    })(),
    onRecord: (r) => hk({ onPhase: r }),
    // PX4 #425: allow non-image file attachments through the unified attach control (parity with widget).
    allowFileAttachments: !0,
    // Files over the single-request caps upload in chunks first (core submitReport → large-upload).
    largeFileUploads: !0,
    onSubmit: async (r) => {
      const n = await Promise.all(r.screenshots.map((o) => pu(o))), i = await Promise.all(n.map((o) => fk(o))), s = M1();
      return r.attachConsole !== !0 && (s.consoleErrors = []), R1({
        type: r.type,
        kind: r.kind,
        title: r.title,
        description: r.description,
        context: s,
        screenshots: n,
        screenshotThumbs: i,
        files: r.files,
        recordings: r.recordings,
        annotations: r.annotations,
        reporterEmail: r.reporterEmail,
        reporter: El,
        clientInfo: Eo(),
        referrer: typeof document < "u" && document.referrer || void 0,
        replayEvents: (Vn == null ? void 0 : Vn.getEvents()) ?? []
      });
    }
  });
  setTimeout(async () => {
    try {
      const r = await jd();
      t.addScreenshot(r);
    } catch {
    }
  }, 200);
}
function T1() {
  if (typeof document > "u" || !document.body) return;
  let e = document.getElementById("klavity-sdk-host");
  e || (e = document.createElement("div"), e.id = "klavity-sdk-host", e.style.cssText = "display:none!important;position:fixed;width:0;height:0;pointer-events:none;", document.body.appendChild(e)), e.setAttribute("data-klavity-ui", "sdk");
}
function A1() {
  dy(Fh, { consoleLevels: !0 });
}
function qh(e) {
  El = e ? Bh(e) : void 0;
}
function Wh(e) {
  Uh = e ? Bh(e) : void 0;
}
function L1() {
  if (typeof document > "u" || document.getElementById("klavity-sdk-menu-anim")) return;
  const e = document.createElement("style");
  e.id = "klavity-sdk-menu-anim", e.textContent = Vb, (document.head || document.documentElement).appendChild(e);
}
function _1() {
  document.addEventListener("contextmenu", (e) => {
    if (pb(e.target)) return;
    e.preventDefault(), L1();
    const t = document.createElement("div");
    t.className = "klm-menu", t.style.cssText = "position:fixed;z-index:2147483647;width:200px;max-width:calc(100vw - 16px);border-radius:20px;overflow:hidden;font-family:system-ui,-apple-system,sans-serif;transform-origin:top left;padding:8px;display:flex;flex-direction:column;gap:7px;box-sizing:border-box;pointer-events:auto;background:radial-gradient(135% 90% at 50% -12%, rgba(139,92,246,.18), rgba(139,92,246,0) 55%), linear-gradient(180deg, rgba(250,247,240,.95), rgba(243,236,225,.96));border:1px solid rgba(255,255,255,.55);box-shadow:0 24px 60px -12px rgba(76,40,130,.32), 0 8px 22px rgba(99,102,241,.16), 0 1.5px 4px rgba(25,20,15,.10), inset 0 1px 0 rgba(255,255,255,.75);";
    const r = (d, a, h, u, p = {}) => {
      const g = Xb(document, { iconHtml: ee(d), label: a, desc: h, primary: p.primary });
      return g.addEventListener("click", () => {
        o(), Cl(u);
      }), g;
    };
    t.appendChild(r("zap", "Report a Bug", "Snap the page and tell us what broke.", "bug", { primary: !0 })), t.appendChild(r("lightbulb", "Request a Feature", "Suggest something you'd love to see.", "feature")), t.style.left = e.clientX + "px", t.style.top = "-9999px", document.body.appendChild(t);
    const n = 8, i = Math.max(n, Math.min(e.clientX, window.innerWidth - t.offsetWidth - n)), s = Math.max(n, Math.min(e.clientY, window.innerHeight - t.offsetHeight - n));
    t.style.left = i + "px", t.style.top = s + "px";
    const o = () => {
      Je(t), document.removeEventListener("click", c), document.removeEventListener("keydown", l, !0);
    }, c = (d) => {
      (!d || !t.contains(d.target)) && o();
    }, l = (d) => {
      d.key === "Escape" && o();
    };
    setTimeout(() => {
      document.addEventListener("click", c), document.addEventListener("keydown", l, !0);
    }, 0);
  });
}
function Hh(e = {}) {
  if (Sl = {
    ...Nn,
    ...e,
    jira: { ...Nn.jira, ...e.jira },
    linear: { ...Nn.linear, ...e.linear },
    github: { ...Nn.github, ...e.github },
    plane: { ...Nn.plane, ...e.plane }
  }, typeof e.projectId == "string" && (Ur = e.projectId), A1(), T1(), _1(), !Vn)
    try {
      Vn = N0(Vr);
    } catch {
      Vn = null;
    }
}
typeof window < "u" && (window.KlavitySnap = { init: Hh, openModal: Cl, identify: qh, setMetadata: Wh });
const D1 = { init: Hh, openModal: Cl, identify: qh, setMetadata: Wh };
export {
  as as KlavitySims,
  as as SimsLive,
  Dh as clearAnnotation,
  $1 as clearAnnotations,
  D1 as default,
  qh as identify,
  Hh as init,
  k1 as installKlavitySims,
  Cl as openModal,
  Wh as setMetadata,
  z1 as showAnnotation
};
