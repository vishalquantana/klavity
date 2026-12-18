var Af = Object.defineProperty;
var Tf = (e, t, r) => t in e ? Af(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r;
var zi = (e, t, r) => Tf(e, typeof t != "symbol" ? t + "" : t, r);
function Lf(e, t) {
  return e[13] = 1, e[14] = t >> 8, e[15] = t & 255, e[16] = t >> 8, e[17] = t & 255, e;
}
const zd = 112, $d = 72, Dd = 89, Fd = 115;
let co;
function _f() {
  const e = new Int32Array(256);
  for (let t = 0; t < 256; t++) {
    let r = t;
    for (let n = 0; n < 8; n++)
      r = r & 1 ? 3988292384 ^ r >>> 1 : r >>> 1;
    e[t] = r;
  }
  return e;
}
function If(e) {
  let t = -1;
  co || (co = _f());
  for (let r = 0; r < e.length; r++)
    t = co[(t ^ e[r]) & 255] ^ t >>> 8;
  return t ^ -1;
}
function Of(e) {
  const t = e.length - 1;
  for (let r = t; r >= 4; r--)
    if (e[r - 4] === 9 && e[r - 3] === zd && e[r - 2] === $d && e[r - 1] === Dd && e[r] === Fd)
      return r - 3;
  return 0;
}
function Nf(e, t, r = !1) {
  const n = new Uint8Array(13);
  t *= 39.3701, n[0] = zd, n[1] = $d, n[2] = Dd, n[3] = Fd, n[4] = t >>> 24, n[5] = t >>> 16, n[6] = t >>> 8, n[7] = t & 255, n[8] = n[4], n[9] = n[5], n[10] = n[6], n[11] = n[7], n[12] = 1;
  const i = If(n), s = new Uint8Array(4);
  if (s[0] = i >>> 24, s[1] = i >>> 16, s[2] = i >>> 8, s[3] = i & 255, r) {
    const o = Of(e);
    return e.set(n, o), e.set(s, o + 13), e;
  } else {
    const o = new Uint8Array(4);
    o[0] = 0, o[1] = 0, o[2] = 0, o[3] = 9;
    const c = new Uint8Array(54);
    return c.set(e, 0), c.set(o, 33), c.set(n, 37), c.set(s, 50), c;
  }
}
const Pf = "AAlwSFlz", zf = "AAAJcEhZ", $f = "AAAACXBI";
function Df(e) {
  let t = e.indexOf(Pf);
  return t === -1 && (t = e.indexOf(zf)), t === -1 && (t = e.indexOf($f)), t;
}
const Ud = "[modern-screenshot]", Fr = typeof window < "u", Ff = Fr && "Worker" in window, Uf = Fr && "atob" in window, Bf = Fr && "btoa" in window;
var Pd;
const Va = Fr ? (Pd = window.navigator) == null ? void 0 : Pd.userAgent : "", Bd = Va.includes("Chrome"), as = Va.includes("AppleWebKit") && !Bd, Ka = Va.includes("Firefox"), qf = (e) => e && "__CONTEXT__" in e, Wf = (e) => e.constructor.name === "CSSFontFaceRule", jf = (e) => e.constructor.name === "CSSImportRule", Hf = (e) => e.constructor.name === "CSSLayerBlockRule", yr = (e) => e.nodeType === 1, vi = (e) => typeof e.className == "object", qd = (e) => e.tagName === "image", Yf = (e) => e.tagName === "use", fi = (e) => yr(e) && typeof e.style < "u" && !vi(e), Vf = (e) => e.nodeType === 8, Kf = (e) => e.nodeType === 3, Yn = (e) => e.tagName === "IMG", ks = (e) => e.tagName === "VIDEO", Gf = (e) => e.tagName === "CANVAS", Xf = (e) => e.tagName === "TEXTAREA", Jf = (e) => e.tagName === "INPUT", Zf = (e) => e.tagName === "STYLE", Qf = (e) => e.tagName === "SCRIPT", em = (e) => e.tagName === "SELECT", tm = (e) => e.tagName === "SLOT", rm = (e) => e.tagName === "IFRAME", nm = (...e) => console.warn(Ud, ...e);
function im(e) {
  var r;
  const t = (r = e == null ? void 0 : e.createElement) == null ? void 0 : r.call(e, "canvas");
  return t && (t.height = t.width = 1), !!t && "toDataURL" in t && !!t.toDataURL("image/webp").includes("image/webp");
}
const _a = (e) => e.startsWith("data:");
function Wd(e, t) {
  if (e.match(/^[a-z]+:\/\//i))
    return e;
  if (Fr && e.match(/^\/\//))
    return window.location.protocol + e;
  if (e.match(/^[a-z]+:/i) || !Fr)
    return e;
  const r = vs().implementation.createHTMLDocument(), n = r.createElement("base"), i = r.createElement("a");
  return r.head.appendChild(n), r.body.appendChild(i), t && (n.href = t), i.href = e, i.href;
}
function vs(e) {
  return (e && yr(e) ? e == null ? void 0 : e.ownerDocument : e) ?? window.document;
}
const ws = "http://www.w3.org/2000/svg";
function sm(e, t, r) {
  const n = vs(r).createElementNS(ws, "svg");
  return n.setAttributeNS(null, "width", e.toString()), n.setAttributeNS(null, "height", t.toString()), n.setAttributeNS(null, "viewBox", `0 0 ${e} ${t}`), n;
}
function om(e, t) {
  let r = new XMLSerializer().serializeToString(e);
  return t && (r = r.replace(/[\u0000-\u0008\v\f\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu, "")), `data:image/svg+xml;charset=utf-8,${encodeURIComponent(r)}`;
}
function am(e, t) {
  return new Promise((r, n) => {
    const i = new FileReader();
    i.onload = () => r(i.result), i.onerror = () => n(i.error), i.onabort = () => n(new Error(`Failed read blob to ${t}`)), i.readAsDataURL(e);
  });
}
const lm = (e) => am(e, "dataUrl");
function Bn(e, t) {
  const r = vs(t).createElement("img");
  return r.decoding = "sync", r.loading = "eager", r.src = e, r;
}
function mi(e, t) {
  return new Promise((r) => {
    const { timeout: n, ownerDocument: i, onError: s, onWarn: o } = t ?? {}, c = typeof e == "string" ? Bn(e, vs(i)) : e;
    let l = null, u = null;
    function a() {
      r(c), l && clearTimeout(l), u == null || u();
    }
    if (n && (l = setTimeout(a, n)), ks(c)) {
      const h = c.currentSrc || c.src;
      if (!h)
        return c.poster ? mi(c.poster, t).then(r) : a();
      if (c.readyState >= 2)
        return a();
      const d = a, p = (g) => {
        o == null || o(
          "Failed video load",
          h,
          g
        ), s == null || s(g), a();
      };
      u = () => {
        c.removeEventListener("loadeddata", d), c.removeEventListener("error", p);
      }, c.addEventListener("loadeddata", d, { once: !0 }), c.addEventListener("error", p, { once: !0 });
    } else {
      const h = qd(c) ? c.href.baseVal : c.currentSrc || c.src;
      if (!h)
        return a();
      const d = async () => {
        if (Yn(c) && "decode" in c)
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
      if (Yn(c) && c.complete)
        return d();
      u = () => {
        c.removeEventListener("load", d), c.removeEventListener("error", p);
      }, c.addEventListener("load", d, { once: !0 }), c.addEventListener("error", p, { once: !0 });
    }
  });
}
async function cm(e, t) {
  fi(e) && (Yn(e) || ks(e) ? await mi(e, t) : await Promise.all(
    ["img", "video"].flatMap((r) => Array.from(e.querySelectorAll(r)).map((n) => mi(n, t)))
  ));
}
const jd = /* @__PURE__ */ (function() {
  let t = 0;
  const r = () => `0000${(Math.random() * 36 ** 4 << 0).toString(36)}`.slice(-4);
  return () => (t += 1, `u${r()}${t}`);
})();
function Hd(e) {
  return e == null ? void 0 : e.split(",").map((t) => t.trim().replace(/"|'/g, "").toLowerCase()).filter(Boolean);
}
let Ac = 0;
function um(e) {
  const t = `${Ud}[#${Ac}]`;
  return Ac++, {
    // eslint-disable-next-line no-console
    time: (r) => e && console.time(`${t} ${r}`),
    // eslint-disable-next-line no-console
    timeEnd: (r) => e && console.timeEnd(`${t} ${r}`),
    warn: (...r) => e && nm(...r)
  };
}
function dm(e) {
  return {
    cache: e ? "no-cache" : "force-cache"
  };
}
async function xs(e, t) {
  return qf(e) ? e : pm(e, { ...t, autoDestruct: !0 });
}
async function pm(e, t) {
  var p, g;
  const { scale: r = 1, workerUrl: n, workerNumber: i = 1 } = t || {}, s = !!(t != null && t.debug), o = (t == null ? void 0 : t.features) ?? !0, c = e.ownerDocument ?? (Fr ? window.document : void 0), l = ((p = e.ownerDocument) == null ? void 0 : p.defaultView) ?? (Fr ? window : void 0), u = /* @__PURE__ */ new Map(), a = {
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
      requestInit: dm((g = t == null ? void 0 : t.fetch) == null ? void 0 : g.bypassingCache),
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
    log: um(s),
    node: e,
    ownerDocument: c,
    ownerWindow: l,
    dpi: r === 1 ? null : 96 * r,
    svgStyleElement: Yd(c),
    svgDefsElement: c == null ? void 0 : c.createElementNS(ws, "defs"),
    svgStyles: /* @__PURE__ */ new Map(),
    defaultComputedStyles: /* @__PURE__ */ new Map(),
    workers: [
      ...Array.from({
        length: Ff && n && i ? i : 0
      })
    ].map(() => {
      try {
        const f = new Worker(n);
        return f.onmessage = async (y) => {
          var k, L, S, x;
          const { url: M, result: w } = y.data;
          w ? (L = (k = u.get(M)) == null ? void 0 : k.resolve) == null || L.call(k, w) : (x = (S = u.get(M)) == null ? void 0 : S.reject) == null || x.call(S, new Error(`Error receiving message from worker: ${M}`));
        }, f.onmessageerror = (y) => {
          var w, k;
          const { url: M } = y.data;
          (k = (w = u.get(M)) == null ? void 0 : w.reject) == null || k.call(w, new Error(`Error receiving message from worker: ${M}`));
        }, f;
      } catch (f) {
        return a.log.warn("Failed to new Worker", f), null;
      }
    }).filter(Boolean),
    fontFamilies: /* @__PURE__ */ new Map(),
    fontCssTexts: /* @__PURE__ */ new Map(),
    acceptOfImage: `${[
      im(c) && "image/webp",
      "image/svg+xml",
      "image/*",
      "*/*"
    ].filter(Boolean).join(",")};q=0.8`,
    requests: u,
    drawImageCount: 0,
    tasks: [],
    features: o,
    isEnable: (f) => f === "restoreScrollPosition" ? typeof o == "boolean" ? !1 : o[f] ?? !1 : typeof o == "boolean" ? o : o[f] ?? !0,
    shadowRoots: []
  };
  a.log.time("wait until load"), await cm(e, { timeout: a.timeout, onWarn: a.log.warn }), a.log.timeEnd("wait until load");
  const { width: h, height: d } = hm(e, a);
  return a.width = h, a.height = d, a;
}
function Yd(e) {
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
function hm(e, t) {
  let { width: r, height: n } = t;
  if (yr(e) && (!r || !n)) {
    const i = e.getBoundingClientRect();
    r = r || i.width || Number(e.getAttribute("width")) || 0, n = n || i.height || Number(e.getAttribute("height")) || 0;
  }
  return { width: r, height: n };
}
async function fm(e, t) {
  const {
    log: r,
    timeout: n,
    drawImageCount: i,
    drawImageInterval: s
  } = t;
  r.time("image to canvas");
  const o = await mi(e, { timeout: n, onWarn: t.log.warn }), { canvas: c, context2d: l } = mm(e.ownerDocument, t), u = () => {
    try {
      l == null || l.drawImage(o, 0, 0, c.width, c.height);
    } catch (a) {
      t.log.warn("Failed to drawImage", a);
    }
  };
  if (u(), t.isEnable("fixSvgXmlDecode"))
    for (let a = 0; a < i; a++)
      await new Promise((h) => {
        setTimeout(() => {
          l == null || l.clearRect(0, 0, c.width, c.height), u(), h();
        }, a + s);
      });
  return t.drawImageCount = 0, r.timeEnd("image to canvas"), c;
}
function mm(e, t) {
  const { width: r, height: n, scale: i, backgroundColor: s, maximumCanvasSize: o } = t, c = e.createElement("canvas");
  c.width = Math.floor(r * i), c.height = Math.floor(n * i), c.style.width = `${r}px`, c.style.height = `${n}px`, o && (c.width > o || c.height > o) && (c.width > o && c.height > o ? c.width > c.height ? (c.height *= o / c.width, c.width = o) : (c.width *= o / c.height, c.height = o) : c.width > o ? (c.height *= o / c.width, c.width = o) : (c.width *= o / c.height, c.height = o));
  const l = c.getContext("2d");
  return l && s && (l.fillStyle = s, l.fillRect(0, 0, c.width, c.height)), { canvas: c, context2d: l };
}
function Vd(e, t) {
  if (e.ownerDocument)
    try {
      const s = e.toDataURL();
      if (s !== "data:,")
        return Bn(s, e.ownerDocument);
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
function gm(e, t) {
  var r;
  try {
    if ((r = e == null ? void 0 : e.contentDocument) != null && r.documentElement)
      return Ga(e.contentDocument.documentElement, t);
  } catch (n) {
    t.log.warn("Failed to clone iframe", n);
  }
  return e.cloneNode(!1);
}
function ym(e) {
  const t = e.cloneNode(!1);
  return e.currentSrc && e.currentSrc !== e.src && (t.src = e.currentSrc, t.srcset = ""), t.loading === "lazy" && (t.loading = "eager"), t;
}
async function bm(e, t) {
  if (e.ownerDocument && !e.currentSrc && e.poster)
    return Bn(e.poster, e.ownerDocument);
  const r = e.cloneNode(!1);
  r.crossOrigin = "anonymous", e.currentSrc && e.currentSrc !== e.src && (r.src = e.currentSrc);
  const n = r.ownerDocument;
  if (n) {
    let i = !0;
    if (await mi(r, { onError: () => i = !1, onWarn: t.log.warn }), !i)
      return e.poster ? Bn(e.poster, e.ownerDocument) : r;
    r.currentTime = e.currentTime, await new Promise((o) => {
      r.addEventListener("seeked", o, { once: !0 });
    });
    const s = n.createElement("canvas");
    s.width = e.offsetWidth, s.height = e.offsetHeight;
    try {
      const o = s.getContext("2d");
      o && o.drawImage(r, 0, 0, s.width, s.height);
    } catch (o) {
      return t.log.warn("Failed to clone video", o), e.poster ? Bn(e.poster, e.ownerDocument) : r;
    }
    return Vd(s, t);
  }
  return r;
}
function km(e, t) {
  return Gf(e) ? Vd(e, t) : rm(e) ? gm(e, t) : Yn(e) ? ym(e) : ks(e) ? bm(e, t) : e.cloneNode(!1);
}
function vm(e) {
  let t = e.sandbox;
  if (!t) {
    const { ownerDocument: r } = e;
    try {
      r && (t = r.createElement("iframe"), t.id = `__SANDBOX__${jd()}`, t.width = "0", t.height = "0", t.style.visibility = "hidden", t.style.position = "fixed", r.body.appendChild(t), t.srcdoc = '<!DOCTYPE html><meta charset="UTF-8"><title></title><body>', e.sandbox = t);
    } catch (n) {
      e.log.warn("Failed to getSandBox", n);
    }
  }
  return t;
}
const wm = [
  "width",
  "height",
  "-webkit-text-fill-color"
], xm = [
  "stroke",
  "fill"
];
function Kd(e, t, r) {
  const { defaultComputedStyles: n } = r, i = e.nodeName.toLowerCase(), s = vi(e) && i !== "svg", o = s ? xm.map((f) => [f, e.getAttribute(f)]).filter(([, f]) => f !== null) : [], c = [
    s && "svg",
    i,
    o.map((f, y) => `${f}=${y}`).join(","),
    t
  ].filter(Boolean).join(":");
  if (n.has(c))
    return n.get(c);
  const l = vm(r), u = l == null ? void 0 : l.contentWindow;
  if (!u)
    return /* @__PURE__ */ new Map();
  const a = u == null ? void 0 : u.document;
  let h, d;
  s ? (h = a.createElementNS(ws, "svg"), d = h.ownerDocument.createElementNS(h.namespaceURI, i), o.forEach(([f, y]) => {
    d.setAttributeNS(null, f, y);
  }), h.appendChild(d)) : h = d = a.createElement(i), d.textContent = " ", a.body.appendChild(h);
  const p = u.getComputedStyle(d, t), g = /* @__PURE__ */ new Map();
  for (let f = p.length, y = 0; y < f; y++) {
    const M = p.item(y);
    wm.includes(M) || g.set(M, p.getPropertyValue(M));
  }
  return a.body.removeChild(h), n.set(c, g), g;
}
function Gd(e, t, r) {
  var c;
  const n = /* @__PURE__ */ new Map(), i = [], s = /* @__PURE__ */ new Map();
  if (r)
    for (const l of r)
      o(l);
  else
    for (let l = e.length, u = 0; u < l; u++) {
      const a = e.item(u);
      o(a);
    }
  for (let l = i.length, u = 0; u < l; u++)
    (c = s.get(i[u])) == null || c.forEach((a, h) => n.set(h, a));
  function o(l) {
    const u = e.getPropertyValue(l), a = e.getPropertyPriority(l), h = l.lastIndexOf("-"), d = h > -1 ? l.substring(0, h) : void 0;
    if (d) {
      let p = s.get(d);
      p || (p = /* @__PURE__ */ new Map(), s.set(d, p)), p.set(l, [u, a]);
    }
    t.get(l) === u && !a || (d ? i.push(d) : n.set(l, [u, a]));
  }
  return n;
}
function Sm(e, t, r, n) {
  var h, d, p, g;
  const { ownerWindow: i, includeStyleProperties: s, currentParentNodeStyle: o } = n, c = t.style, l = i.getComputedStyle(e), u = Kd(e, null, n);
  o == null || o.forEach((f, y) => {
    u.delete(y);
  });
  const a = Gd(l, u, s);
  a.delete("transition-property"), a.delete("all"), a.delete("d"), a.delete("content"), r && (a.delete("position"), a.delete("margin-top"), a.delete("margin-right"), a.delete("margin-bottom"), a.delete("margin-left"), a.delete("margin-block-start"), a.delete("margin-block-end"), a.delete("margin-inline-start"), a.delete("margin-inline-end"), a.set("box-sizing", ["border-box", ""])), ((h = a.get("background-clip")) == null ? void 0 : h[0]) === "text" && t.classList.add("______background-clip--text"), Bd && (a.has("font-kerning") || a.set("font-kerning", ["normal", ""]), (((d = a.get("overflow-x")) == null ? void 0 : d[0]) === "hidden" || ((p = a.get("overflow-y")) == null ? void 0 : p[0]) === "hidden") && ((g = a.get("text-overflow")) == null ? void 0 : g[0]) === "ellipsis" && e.scrollWidth === e.clientWidth && a.set("text-overflow", ["clip", ""]));
  for (let f = c.length, y = 0; y < f; y++)
    c.removeProperty(c.item(y));
  return a.forEach(([f, y], M) => {
    c.setProperty(M, f, y);
  }), a;
}
function Em(e, t) {
  (Xf(e) || Jf(e) || em(e)) && t.setAttribute("value", e.value);
}
const Cm = [
  "::before",
  "::after"
  // '::placeholder', TODO
], Mm = [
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
function Rm(e, t, r, n, i) {
  const { ownerWindow: s, svgStyleElement: o, svgStyles: c, currentNodeStyle: l } = n;
  if (!o || !s)
    return;
  function u(a) {
    var k;
    const h = s.getComputedStyle(e, a);
    let d = h.getPropertyValue("content");
    if (!d || d === "none")
      return;
    i == null || i(d), d = d.replace(/(')|(")|(counter\(.+\))/g, "");
    const p = [jd()], g = Kd(e, a, n);
    l == null || l.forEach((L, S) => {
      g.delete(S);
    });
    const f = Gd(h, g, n.includeStyleProperties);
    f.delete("content"), f.delete("-webkit-locale"), ((k = f.get("background-clip")) == null ? void 0 : k[0]) === "text" && t.classList.add("______background-clip--text");
    const y = [
      `content: '${d}';`
    ];
    if (f.forEach(([L, S], x) => {
      y.push(`${x}: ${L}${S ? " !important" : ""};`);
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
    let w = c.get(M);
    w || (w = [], c.set(M, w)), w.push(`.${p[0]}${a}`);
  }
  Cm.forEach(u), r && Mm.forEach(u);
}
const Tc = /* @__PURE__ */ new Set([
  "symbol"
  // test/fixtures/svg.symbol.html
]);
async function Lc(e, t, r, n, i) {
  if (yr(r) && (Zf(r) || Qf(r)) || n.filter && !n.filter(r))
    return;
  Tc.has(t.nodeName) || Tc.has(r.nodeName) ? n.currentParentNodeStyle = void 0 : n.currentParentNodeStyle = n.currentNodeStyle;
  const s = await Ga(r, n, !1, i);
  n.isEnable("restoreScrollPosition") && Am(e, s), t.appendChild(s);
}
async function _c(e, t, r, n) {
  var s;
  let i = e.firstChild;
  yr(e) && e.shadowRoot && (i = (s = e.shadowRoot) == null ? void 0 : s.firstChild, r.shadowRoots.push(e.shadowRoot));
  for (let o = i; o; o = o.nextSibling)
    if (!Vf(o))
      if (yr(o) && tm(o) && typeof o.assignedNodes == "function") {
        const c = o.assignedNodes();
        for (let l = 0; l < c.length; l++)
          await Lc(e, t, c[l], r, n);
      } else
        await Lc(e, t, o, r, n);
}
function Am(e, t) {
  if (!fi(e) || !fi(t))
    return;
  const { scrollTop: r, scrollLeft: n } = e;
  if (!r && !n)
    return;
  const { transform: i } = t.style, s = new DOMMatrix(i), { a: o, b: c, c: l, d: u } = s;
  s.a = 1, s.b = 0, s.c = 0, s.d = 1, s.translateSelf(-n, -r), s.a = o, s.b = c, s.c = l, s.d = u, t.style.transform = s.toString();
}
function Tm(e, t) {
  const { backgroundColor: r, width: n, height: i, style: s } = t, o = e.style;
  if (r && o.setProperty("background-color", r, "important"), n && o.setProperty("width", `${n}px`, "important"), i && o.setProperty("height", `${i}px`, "important"), s)
    for (const c in s) o[c] = s[c];
}
const Lm = /^[\w-:]+$/;
async function Ga(e, t, r = !1, n) {
  var u, a, h, d;
  const { ownerDocument: i, ownerWindow: s, fontFamilies: o, onCloneEachNode: c } = t;
  if (i && Kf(e))
    return n && /\S/.test(e.data) && n(e.data), i.createTextNode(e.data);
  if (i && s && yr(e) && (fi(e) || vi(e))) {
    const p = await km(e, t);
    if (t.isEnable("removeAbnormalAttributes")) {
      const k = p.getAttributeNames();
      for (let L = k.length, S = 0; S < L; S++) {
        const x = k[S];
        Lm.test(x) || p.removeAttribute(x);
      }
    }
    const g = t.currentNodeStyle = Sm(e, p, r, t);
    r && Tm(p, t);
    let f = !1;
    if (t.isEnable("copyScrollbar")) {
      const k = [
        (u = g.get("overflow-x")) == null ? void 0 : u[0],
        (a = g.get("overflow-y")) == null ? void 0 : a[0]
      ];
      f = k.includes("scroll") || (k.includes("auto") || k.includes("overlay")) && (e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth);
    }
    const y = (h = g.get("text-transform")) == null ? void 0 : h[0], M = Hd((d = g.get("font-family")) == null ? void 0 : d[0]), w = M ? (k) => {
      y === "uppercase" ? k = k.toUpperCase() : y === "lowercase" ? k = k.toLowerCase() : y === "capitalize" && (k = k[0].toUpperCase() + k.substring(1)), M.forEach((L) => {
        let S = o.get(L);
        S || o.set(L, S = /* @__PURE__ */ new Set()), k.split("").forEach((x) => S.add(x));
      });
    } : void 0;
    return Rm(
      e,
      p,
      f,
      t,
      w
    ), Em(e, p), ks(e) || await _c(
      e,
      p,
      t,
      w
    ), await (c == null ? void 0 : c(p)), p;
  }
  const l = e.cloneNode(!1);
  return await _c(e, l, t), await (c == null ? void 0 : c(l)), l;
}
function _m(e) {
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
function Im(e) {
  const { url: t, timeout: r, responseType: n, ...i } = e, s = new AbortController(), o = r ? setTimeout(() => s.abort(), r) : void 0;
  return fetch(t, { signal: s.signal, ...i }).then((c) => {
    if (!c.ok)
      throw new Error("Failed fetch, not 2xx response", { cause: c });
    switch (n) {
      case "arrayBuffer":
        return c.arrayBuffer();
      case "dataUrl":
        return c.blob().then(lm);
      case "text":
      default:
        return c.text();
    }
  }).finally(() => clearTimeout(o));
}
function gi(e, t) {
  const { url: r, requestType: n = "text", responseType: i = "text", imageDom: s } = t;
  let o = r;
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
  n === "image" && (as || Ka) && e.drawImageCount++;
  let M = u.get(r);
  if (!M) {
    d && d instanceof RegExp && d.test(o) && (o += (/\?/.test(o) ? "&" : "?") + (/* @__PURE__ */ new Date()).getTime());
    const w = n.startsWith("font") && g && g.minify, k = /* @__PURE__ */ new Set();
    w && n.split(";")[1].split(",").forEach((A) => {
      y.has(A) && y.get(A).forEach((P) => k.add(P));
    });
    const L = w && k.size, S = {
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
        const x = await a(r);
        if (x)
          return x;
      }
      return !as && r.startsWith("http") && f.length ? new Promise((x, A) => {
        f[u.size & f.length - 1].postMessage({ rawUrl: r, ...S }), M.resolve = x, M.reject = A;
      }) : Im(S);
    })().catch((x) => {
      if (u.delete(r), n === "image" && p)
        return e.log.warn("Failed to fetch image base64, trying to use placeholder image", o), typeof p == "string" ? p : p(s);
      throw x;
    }), u.set(r, M);
  }
  return M.response;
}
async function Xd(e, t, r, n) {
  if (!Jd(e))
    return e;
  for (const [i, s] of Om(e, t))
    try {
      const o = await gi(
        r,
        {
          url: s,
          requestType: n ? "image" : "text",
          responseType: "dataUrl"
        }
      );
      e = e.replace(Nm(i), `$1${o}$3`);
    } catch (o) {
      r.log.warn("Failed to fetch css data url", i, o);
    }
  return e;
}
function Jd(e) {
  return /url\((['"]?)([^'"]+?)\1\)/.test(e);
}
const Zd = /url\((['"]?)([^'"]+?)\1\)/g;
function Om(e, t) {
  const r = [];
  return e.replace(Zd, (n, i, s) => (r.push([s, Wd(s, t)]), n)), r.filter(([n]) => !_a(n));
}
function Nm(e) {
  const t = e.replace(/([.*+?^${}()|\[\]\/\\])/g, "\\$1");
  return new RegExp(`(url\\(['"]?)(${t})(['"]?\\))`, "g");
}
const Pm = [
  "background-image",
  "border-image-source",
  "-webkit-border-image",
  "-webkit-mask-image",
  "list-style-image"
];
function zm(e, t) {
  return Pm.map((r) => {
    const n = e.getPropertyValue(r);
    return !n || n === "none" ? null : ((as || Ka) && t.drawImageCount++, Xd(n, null, t, !0).then((i) => {
      !i || n === i || e.setProperty(
        r,
        i,
        e.getPropertyPriority(r)
      );
    }));
  }).filter(Boolean);
}
function $m(e, t) {
  if (Yn(e)) {
    const r = e.currentSrc || e.src;
    if (!_a(r))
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
    (as || Ka) && t.drawImageCount++;
  } else if (vi(e) && !_a(e.href.baseVal)) {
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
function Dm(e, t) {
  const { ownerDocument: r, svgDefsElement: n } = t, i = e.getAttribute("href") ?? e.getAttribute("xlink:href");
  if (!i)
    return [];
  const [s, o] = i.split("#");
  if (o) {
    const c = `#${o}`, l = t.shadowRoots.reduce(
      (u, a) => u ?? a.querySelector(`svg ${c}`),
      r == null ? void 0 : r.querySelector(`svg ${c}`)
    );
    if (s && e.setAttribute("href", c), n != null && n.querySelector(c))
      return [];
    if (l)
      return n == null || n.appendChild(l.cloneNode(!0)), [];
    if (s)
      return [
        gi(t, {
          url: s,
          responseType: "text"
        }).then((u) => {
          n == null || n.insertAdjacentHTML("beforeend", u);
        })
      ];
  }
  return [];
}
function Qd(e, t) {
  const { tasks: r } = t;
  yr(e) && ((Yn(e) || qd(e)) && r.push(...$m(e, t)), Yf(e) && r.push(...Dm(e, t))), fi(e) && r.push(...zm(e.style, t)), e.childNodes.forEach((n) => {
    Qd(n, t);
  });
}
async function Fm(e, t) {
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
      const l = Oc(c.cssText, t);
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
          if (jf(g)) {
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
            const M = y.replace(
              Zd,
              (w, k, L) => w.replace(L, Wd(L, f))
            );
            for (const w of Bm(M))
              try {
                h.insertRule(w, h.cssRules.length);
              } catch (k) {
                t.log.warn("Error inserting rule from remote css import", { rule: w, error: k });
              }
          }
        }))
      ), h.cssRules.length && l.push(h);
      const d = [];
      l.forEach((p) => {
        Ia(p.cssRules, d);
      }), d.filter((p) => {
        var g;
        return Wf(p) && Jd(p.style.getPropertyValue("src")) && ((g = Hd(p.style.getPropertyValue("font-family"))) == null ? void 0 : g.some((f) => i.has(f)));
      }).forEach((p) => {
        const g = p, f = s.get(g.cssText);
        f ? n.appendChild(r.createTextNode(`${f}
`)) : o.push(
          Xd(
            g.cssText,
            g.parentStyleSheet ? g.parentStyleSheet.href : null,
            t
          ).then((y) => {
            y = Oc(y, t), s.set(g.cssText, y), n.appendChild(r.createTextNode(`${y}
`));
          })
        );
      });
    }
}
const Um = /(\/\*[\s\S]*?\*\/)/g, Ic = /((@.*?keyframes [\s\S]*?){([\s\S]*?}\s*?)})/gi;
function Bm(e) {
  if (e == null)
    return [];
  const t = [];
  let r = e.replace(Um, "");
  for (; ; ) {
    const s = Ic.exec(r);
    if (!s)
      break;
    t.push(s[0]);
  }
  r = r.replace(Ic, "");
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
const qm = /url\([^)]+\)\s*format\((["']?)([^"']+)\1\)/g, Wm = /src:\s*(?:url\([^)]+\)\s*format\([^)]+\)[,;]\s*)+/g;
function Oc(e, t) {
  const { font: r } = t, n = r ? r == null ? void 0 : r.preferredFormat : void 0;
  return n ? e.replace(Wm, (i) => {
    for (; ; ) {
      const [s, , o] = qm.exec(i) || [];
      if (!o)
        return "";
      if (o === n)
        return `src: ${s};`;
    }
  }) : e;
}
function Ia(e, t = []) {
  for (const r of Array.from(e))
    Hf(r) ? t.push(...Ia(r.cssRules)) : "cssRules" in r ? Ia(r.cssRules, t) : t.push(r);
  return t;
}
const jm = /\bx?link:?href\s*=\s*["'](?!data:)[^"']+["']/i;
function Hm(e) {
  return jm.test(e.innerHTML);
}
async function Ym(e, t) {
  const r = await xs(e, t);
  if (yr(r.node) && vi(r.node) && !Hm(r.node))
    return r.node;
  const {
    ownerDocument: n,
    log: i,
    tasks: s,
    svgStyleElement: o,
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
  const f = await Ga(r.node, r, !0);
  if (o && n) {
    let L = "";
    l.forEach((S, x) => {
      L += `${S.join(`,
`)} {
  ${x}
}
`;
    }), o.appendChild(n.createTextNode(L));
  }
  i.timeEnd("clone node"), await (d == null ? void 0 : d(f)), u !== !1 && yr(f) && (i.time("embed web font"), await Fm(f, r), i.timeEnd("embed web font")), i.time("embed node"), Qd(f, r);
  const y = s.length;
  let M = 0;
  const w = async () => {
    for (; ; ) {
      const L = s.pop();
      if (!L)
        break;
      try {
        await L;
      } catch (S) {
        r.log.warn("Failed to run task", S);
      }
      a == null || a(++M, y);
    }
  };
  a == null || a(M, y), await Promise.all([...Array.from({ length: 4 })].map(w)), i.timeEnd("embed node"), await (p == null ? void 0 : p(f));
  const k = Vm(f, r);
  return c && k.insertBefore(c, k.children[0]), o && k.insertBefore(o, k.children[0]), h && _m(r), await (g == null ? void 0 : g(k)), k;
}
function Vm(e, t) {
  const { width: r, height: n } = t, i = sm(r, n, e.ownerDocument), s = i.ownerDocument.createElementNS(i.namespaceURI, "foreignObject");
  return s.setAttributeNS(null, "x", "0%"), s.setAttributeNS(null, "y", "0%"), s.setAttributeNS(null, "width", "100%"), s.setAttributeNS(null, "height", "100%"), s.append(e), i.appendChild(s), i;
}
async function Km(e, t) {
  var o;
  const r = await xs(e, t), n = await Ym(r), i = om(n, r.isEnable("removeControlCharacter"));
  r.autoDestruct || (r.svgStyleElement = Yd(r.ownerDocument), r.svgDefsElement = (o = r.ownerDocument) == null ? void 0 : o.createElementNS(ws, "defs"), r.svgStyles.clear());
  const s = Bn(i, n.ownerDocument);
  return await fm(s, r);
}
async function Gm(e, t) {
  const r = await xs(e, t), { log: n, quality: i, type: s, dpi: o } = r, c = await Km(r);
  n.time("canvas to data url");
  let l = c.toDataURL(s, i);
  if (["image/png", "image/jpeg"].includes(s) && o && Uf && Bf) {
    const [u, a] = l.split(",");
    let h = 0, d = !1;
    if (s === "image/png") {
      const k = Df(a);
      k >= 0 ? (h = Math.ceil((k + 28) / 3) * 4, d = !0) : h = 33 / 3 * 4;
    } else s === "image/jpeg" && (h = 18 / 3 * 4);
    const p = a.substring(0, h), g = a.substring(h), f = window.atob(p), y = new Uint8Array(f.length);
    for (let k = 0; k < y.length; k++)
      y[k] = f.charCodeAt(k);
    const M = s === "image/png" ? Nf(y, o, d) : Lf(y, o), w = window.btoa(String.fromCharCode(...M));
    l = [u, ",", w, g].join("");
  }
  return n.timeEnd("canvas to data url"), l;
}
async function Xm(e, t) {
  return Gm(
    await xs(e, { ...t, type: "image/png" })
  );
}
const Jm = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", Zm = 8e3, Qm = 16384, Nc = 4096, eg = 16e6, tg = 500, rg = 1e4, uo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z4kwAAAAASUVORK5CYII=", ep = 600, ng = 1200, ig = 24, sg = 1024, Kt = 32, og = 4, tp = 400, ag = 0.985, lg = 250;
function rp(e, t) {
  if (!e || e.startsWith("data:") || e.startsWith("blob:")) return !1;
  try {
    return new URL(e, t).origin !== t;
  } catch {
    return !1;
  }
}
function cg(e) {
  const t = e;
  if (!t || t.tagName !== "IMG") return !1;
  const r = t.currentSrc || t.src || "";
  return rp(r, location.origin);
}
function ug(e) {
  const t = e;
  if (!t || t.nodeType !== 1) return !1;
  const r = t.tagName;
  if (r === "SCRIPT" || r === "STYLE" || r === "NOSCRIPT" || r === "TEMPLATE" || r === "IFRAME" && rp(t.src || "", location.origin)) return !0;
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
function po(e) {
  try {
    console.warn(e);
  } catch {
  }
}
function Pc(e) {
  return !e || e === "transparent" || e === "rgba(0, 0, 0, 0)";
}
function dg(e, t, r = 1) {
  try {
    const n = e.getBoundingClientRect(), i = Math.max(1, Math.ceil(Math.max(e.scrollWidth, e.clientWidth, n.width))), s = Math.max(1, Math.ceil(Math.max(e.scrollHeight, e.clientHeight, n.height))), o = Math.max(0.1, r), c = Math.min(Nc / i, Nc / s), l = Math.min(o, c, Math.sqrt(eg / (i * s))), u = document.createElement("canvas");
    u.width = Math.max(1, Math.floor(i * l)), u.height = Math.max(1, Math.floor(s * l));
    const a = u.getContext("2d");
    if (!a) return { dataUrl: uo, scale: 1 };
    a.scale(l, l), a.fillStyle = "#ffffff", a.fillRect(0, 0, i, s);
    const h = Date.now() + tg;
    let d = 0;
    const p = () => d >= rg || Date.now() >= h, g = (y, M = !1) => {
      var x;
      if (p() || (d++, !M && t && !t(y))) return;
      const w = getComputedStyle(y);
      if (w.display === "none" || w.visibility === "hidden" || Number(w.opacity) === 0) return;
      const k = y.getBoundingClientRect(), L = k.left - n.left, S = k.top - n.top;
      if (k.width > 0 && k.height > 0) {
        Pc(w.backgroundColor) || (a.fillStyle = w.backgroundColor, a.fillRect(L, S, k.width, k.height));
        const A = parseFloat(w.borderTopWidth);
        A > 0 && w.borderTopStyle !== "none" && !Pc(w.borderTopColor) && (a.strokeStyle = w.borderTopColor, a.lineWidth = A, a.strokeRect(L, S, k.width, k.height)), y.tagName === "IMG" && (a.fillStyle = "#f1f5f9", a.fillRect(L, S, k.width, k.height), a.strokeStyle = "#cbd5e1", a.lineWidth = 1, a.strokeRect(L, S, k.width, k.height));
      }
      for (const A of Array.from(y.childNodes)) {
        if (p()) break;
        if (A instanceof HTMLElement) {
          g(A);
          continue;
        }
        if (!(A.nodeType !== Node.TEXT_NODE || !((x = A.textContent) != null && x.trim())))
          try {
            const P = document.createRange();
            P.selectNodeContents(A);
            const $ = P.getBoundingClientRect();
            if ($.width <= 0 || $.height <= 0) continue;
            a.save(), a.beginPath(), a.rect($.left - n.left, $.top - n.top, $.width, $.height), a.clip(), a.fillStyle = w.color, a.font = `${w.fontStyle} ${w.fontWeight} ${w.fontSize} ${w.fontFamily}`, a.textBaseline = "top", a.fillText(A.textContent.trim(), $.left - n.left, $.top - n.top), a.restore();
          } catch {
          }
      }
    };
    g(e, !0);
    const f = u.toDataURL("image/png");
    return f.startsWith("data:image/png") ? { dataUrl: f, scale: l } : { dataUrl: uo, scale: 1 };
  } catch {
    return { dataUrl: uo, scale: 1 };
  }
}
function pg() {
  return new Promise((e) => {
    typeof requestAnimationFrame == "function" ? requestAnimationFrame(() => e()) : setTimeout(e, 16);
  });
}
function ho(e, t) {
  return Promise.race([
    Promise.resolve(e).then(() => {
    }, () => {
    }),
    new Promise((r) => setTimeout(r, Math.max(0, t)))
  ]);
}
function hg(e) {
  if (!e || typeof e.querySelectorAll != "function") return [];
  const t = typeof window < "u" && window.innerWidth || 0, r = typeof window < "u" && window.innerHeight || 0, n = [];
  let i;
  try {
    i = e.querySelectorAll("img");
  } catch {
    return [];
  }
  for (let s = 0; s < i.length && n.length < ig; s++) {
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
async function zc(e, t = ep) {
  if (typeof document > "u") return;
  const r = Date.now() + Math.max(0, t), n = () => Math.max(0, r - Date.now());
  try {
    const i = document.fonts;
    i && i.status !== "loaded" && i.ready && typeof i.ready.then == "function" && await ho(i.ready, n());
    const s = hg(e);
    s.length && await ho(
      Promise.allSettled(s.map((o) => typeof o.decode == "function" ? o.decode() : Promise.resolve())),
      n()
    ), await ho(pg(), Math.min(n(), 50));
  } catch {
  }
}
function np(e, t) {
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
async function fg(e) {
  if (typeof document > "u") return null;
  const t = await np(e, tp);
  if (!t) return null;
  let r;
  try {
    r = document.createElement("canvas");
  } catch {
    return null;
  }
  r.width = Kt, r.height = Kt;
  const n = r.getContext("2d");
  if (!n) return null;
  try {
    n.drawImage(t, 0, 0, Kt, Kt);
    const { data: i } = n.getImageData(0, 0, Kt, Kt);
    let s = 0, o = 0, c = 0;
    for (let u = 0; u < i.length; u += 4) {
      const a = i[u + 3] / 255, h = i[u] * a + 255 * (1 - a), d = i[u + 1] * a + 255 * (1 - a), p = i[u + 2] * a + 255 * (1 - a), g = 0.299 * h + 0.587 * d + 0.114 * p;
      o += g, c += g * g, s++;
    }
    if (!s) return null;
    const l = o / s;
    return c / s - l * l;
  } catch {
    return null;
  }
}
async function fo(e) {
  if (!e || !e.startsWith("data:image/png")) return !0;
  const t = e.indexOf(","), r = t >= 0 ? e.slice(t + 1) : "";
  if (Math.floor(r.length * 3 / 4) <= sg) return !0;
  try {
    const i = await fg(e);
    if (i !== null && i <= og) return !0;
  } catch {
  }
  return !1;
}
async function mg(e) {
  if (typeof document > "u") return null;
  const t = await np(e, tp);
  if (!t) return null;
  let r;
  try {
    r = document.createElement("canvas");
  } catch {
    return null;
  }
  r.width = Kt, r.height = Kt;
  const n = r.getContext("2d");
  if (!n) return null;
  try {
    n.drawImage(t, 0, 0, Kt, Kt);
    const { data: i } = n.getImageData(0, 0, Kt, Kt);
    let s = 0, o = 0;
    for (let c = 0; c < i.length; c += 4) {
      const l = i[c + 3] / 255, u = i[c] * l + 255 * (1 - l), a = i[c + 1] * l + 255 * (1 - l), h = i[c + 2] * l + 255 * (1 - l);
      0.299 * u + 0.587 * a + 0.114 * h >= lg && o++, s++;
    }
    return s ? o / s : null;
  } catch {
    return null;
  }
}
async function gg(e, t = {}) {
  if ((t.skippedImages ?? 0) > 0) return !0;
  try {
    const r = await mg(e);
    if (r !== null && r >= ag) return !0;
  } catch {
  }
  return !1;
}
const yg = [
  "material icons",
  "material symbols",
  "fontawesome",
  "font awesome",
  "icomoon",
  "glyphicons",
  "ionicons"
], bg = /* @__PURE__ */ new Set([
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
function ip(e) {
  return ((e || "").split(",")[0] || "").trim().replace(/^['"]+|['"]+$/g, "").toLowerCase();
}
function kg(e) {
  const t = (e || "").toLowerCase();
  return yg.some((r) => t.includes(r));
}
const vg = /^[a-z0-9]+(?:[_-][a-z0-9]+)+$/i;
function wg(e) {
  const t = (e || "").trim();
  return !t || t.length > 40 || /\s/.test(t) ? !1 : vg.test(t);
}
function xg(e) {
  const t = (e.text || "").trim();
  if (!t) return !1;
  const r = e.fontFamily || "", n = ip(r);
  return e.embeddedFamilies && n && e.embeddedFamilies.has(n) ? !1 : kg(r) ? !0 : e.fontsAttempted === !1 ? !1 : !!(n && !bg.has(n) && t.includes("_") && wg(t));
}
function Sg(e, t, r) {
  var n;
  try {
    if (!e || e.nodeType !== 1) return;
    const i = e;
    if (i.childElementCount > 0) return;
    const s = i.textContent || "";
    if (!s.trim()) return;
    const o = ((n = i.style) == null ? void 0 : n.fontFamily) || "";
    if (!o) return;
    xg({ fontFamily: o, text: s, embeddedFamilies: t, fontsAttempted: r }) && (i.textContent = "");
  } catch {
  }
}
function Eg(e, t) {
  var r;
  try {
    if (!e || e.nodeType !== 1) return;
    const n = e;
    if (n.childElementCount > 0) return;
    const i = (n.textContent || "").trim();
    if (!i) return;
    const s = ((r = n.style) == null ? void 0 : r.width) || "";
    if (!s.endsWith("px") || !(n.style.display || "").startsWith("inline-")) return;
    const o = ip(n.style.fontFamily || "");
    if (o && t.has(o)) return;
    n.style.minWidth = s, n.style.width = "auto", /\s/.test(i) || (n.style.whiteSpace = "nowrap");
  } catch {
  }
}
const ls = "data-klav-scroll";
function Cg(e) {
  const t = [];
  try {
    const r = typeof document < "u" ? document : null, n = (s) => s === (r == null ? void 0 : r.documentElement) || s === (r == null ? void 0 : r.body), i = [e, ...Array.from(e.querySelectorAll("*"))];
    for (const s of i) {
      if (n(s)) continue;
      const o = s.scrollTop || 0, c = s.scrollLeft || 0;
      o <= 0 && c <= 0 || (s.setAttribute(ls, `${Math.round(o)},${Math.round(c)}`), t.push(s));
    }
  } catch {
  }
  return () => {
    for (const r of t)
      try {
        r.removeAttribute(ls);
      } catch {
      }
  };
}
function Mg(e) {
  var t;
  try {
    if (!e || e.nodeType !== 1) return;
    const r = e, n = (t = r.getAttribute) == null ? void 0 : t.call(r, ls);
    if (!n) return;
    r.removeAttribute(ls);
    const [i, s] = n.split(",").map((o) => Number(o) || 0);
    if (!i && !s) return;
    for (const o of Array.from(r.children)) {
      const c = o.style.transform;
      o.style.transform = `translate(${-s}px, ${-i}px)${c ? " " + c : ""}`;
    }
  } catch {
  }
}
const rs = { cssText: "", embeddedFamilies: /* @__PURE__ */ new Set() }, Rg = 3e3, Ag = 4e3, $c = 24, Dc = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
async function Tg(e, t = Ag) {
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
function Lg(e) {
  var n, i, s;
  const t = [];
  let r;
  try {
    r = e.styleSheets;
  } catch {
    return t;
  }
  for (let o = 0; o < r.length && t.length < $c; o++) {
    let c = null;
    try {
      c = r[o].cssRules;
    } catch {
      continue;
    }
    if (c)
      for (let l = 0; l < c.length && t.length < $c; l++) {
        const u = c[l];
        if (!(u && (((n = u.constructor) == null ? void 0 : n.name) === "CSSFontFaceRule" || u.type === 5))) continue;
        let h = "", d = "";
        try {
          h = (((i = u.style) == null ? void 0 : i.getPropertyValue("font-family")) || "").trim().replace(/^['"]+|['"]+$/g, ""), d = ((s = u.style) == null ? void 0 : s.getPropertyValue("src")) || "";
        } catch {
          continue;
        }
        !h || !d || t.push({ cssText: u.cssText, family: h, src: d });
      }
  }
  return t;
}
function _g(e) {
  return e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function Ig(e, t, r) {
  const n = new RegExp(`url\\(\\s*(['"]?)${_g(t)}\\1\\s*\\)`, "g");
  return e.replace(n, `url("${r}")`);
}
async function Og(e = {}) {
  const t = /* @__PURE__ */ new Set(), r = e.doc ?? (typeof document < "u" ? document : null), n = e.faces ?? (r ? Lg(r) : []);
  if (!n.length) return { cssText: "", embeddedFamilies: t };
  const i = e.baseUrl ?? (typeof location < "u" ? location.href : ""), s = e.fetchAsDataUrl ?? ((c) => Tg(c)), o = [];
  for (const c of n) {
    const l = [];
    Dc.lastIndex = 0;
    let u;
    for (; (u = Dc.exec(c.src)) !== null; ) {
      const p = u[2];
      p && !p.startsWith("data:") && l.push(p);
    }
    if (!l.length) {
      o.push(c.cssText), t.add(c.family.toLowerCase());
      continue;
    }
    let a = c.cssText, h = !1;
    const d = await Promise.all(l.map(async (p) => {
      let g = p;
      try {
        g = new URL(p, i).href;
      } catch {
      }
      return { rawUrl: p, dataUrl: await s(g) };
    }));
    for (const { rawUrl: p, dataUrl: g } of d)
      g && (a = Ig(a, p, g), h = !0);
    h && (o.push(a), t.add(c.family.toLowerCase()));
  }
  return { cssText: o.join(`
`), embeddedFamilies: t };
}
async function Ng() {
  try {
    return await Promise.race([
      Og({}).catch(() => rs),
      new Promise((e) => setTimeout(() => e(rs), Rg))
    ]);
  } catch {
    return rs;
  }
}
function Pg(e, t) {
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
async function zg(e, t = {}) {
  return (await $g(e, t)).dataUrl;
}
async function $g(e, t = {}) {
  let r = 0;
  const n = t.filter, i = typeof window < "u" && Number(window.devicePixelRatio) || 1, s = t.skipFonts ? 1 : Math.min(Math.max(i, 1), 2), o = t.pixelRatio ?? s, c = t.skipFonts ? rs : await Ng(), l = t.width && t.height ? { width: t.width, height: t.height } : void 0, u = async () => {
    r = 0;
    const h = !t.skipFonts && c.cssText ? { cssText: c.cssText } : !1, d = await Pg(Xm(e, {
      scale: o,
      ...l ?? {},
      font: h,
      onCloneEachNode: (p) => {
        Sg(p, c.embeddedFamilies, t.blankGenericLigatures ?? !t.skipFonts), Eg(p, c.embeddedFamilies), Mg(p);
      },
      maximumCanvasSize: Qm,
      fetch: { placeholderImage: Jm },
      filter: (p) => n && !n(p) || ug(p) ? !1 : cg(p) ? (r++, !1) : !0
    }), t.timeoutMs ?? Zm);
    if (!d.startsWith("data:image/png")) throw new Error("capture returned a non-PNG result");
    return d;
  };
  await zc(e, ep);
  const a = Cg(e);
  try {
    let h = await u(), d = await fo(h);
    if (d) {
      await zc(e, ng);
      try {
        const g = await u();
        await fo(g) || (h = g, d = !1);
      } catch {
      }
    }
    r && po(`[Klavity] capture: omitted ${r} cross-origin image(s) the page's CSP/CORS blocks — captured the rest`), d && po("[Klavity] capture: DOM render came back blank after retry — caller may retake with the sharp path");
    const p = d ? !1 : await gg(h, { skippedImages: r });
    return { dataUrl: h, scale: o, quality: "rendered", blank: d, partial: p, skippedImages: r };
  } catch (h) {
    const d = h instanceof Error ? h.message : String(h);
    po(`[Klavity] capture: renderer unavailable (${d}); using fetch-free fallback`);
    const p = dg(e, n, o), g = await fo(p.dataUrl);
    return { ...p, quality: "wireframe", blank: g, partial: !1, skippedImages: 0 };
  } finally {
    a();
  }
}
const Dg = {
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
function Fg(e) {
  return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function ee(e, t = {}) {
  const r = Dg[e];
  if (!r)
    return console.warn("[Klavity] unknown icon: " + e), "";
  const n = t.size ?? 18, i = t.class ? `icon ${t.class}` : "icon", s = t.label ? 'role="img"' : 'aria-hidden="true"', o = t.label ? `<title>${Fg(t.label)}</title>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${i}" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-0.125em" ${s}>${o}${r}</svg>`;
}
const sp = "https://klavity.in", In = {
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
function mo(e, t, r) {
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
      const u = o ? " " : "";
      if (o && e(o + u + l) <= n) {
        o += u + l;
        continue;
      }
      for (o && (i.push(o), o = ""); l.length > 1 && e(l) > n; ) {
        let a = 1, h = l.length, d = 1;
        for (; a <= h; ) {
          const p = a + h >> 1;
          e(l.slice(0, p)) <= n ? (d = p, a = p + 1) : h = p - 1;
        }
        i.push(l.slice(0, d)), l = l.slice(d);
      }
      o = l;
    }
    i.push(o);
  }
  return i.length ? i : [""];
}
function $i(e, t) {
  try {
    if (typeof e.measureText != "function") return 0;
    const r = e.measureText(t), n = r && r.width;
    return typeof n == "number" && Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}
function Ug(e) {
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
function Bg(e) {
  const t = Ug(e);
  if (!t) return 0;
  const [r, n, i] = t.map((s) => s / 255);
  return 0.2126 * r + 0.7152 * n + 0.0722 * i;
}
function go(e) {
  return Bg(e) > 0.55 ? "rgba(17,17,17,0.92)" : "rgba(255,255,255,0.92)";
}
function op(e, t, r, n) {
  return { x: Math.min(e, e + r), y: Math.min(t, t + n), w: Math.abs(r), h: Math.abs(n) };
}
function Fc(e, t, r, n, i, s) {
  const o = i - r, c = s - n, l = o * o + c * c, u = l ? Math.max(0, Math.min(1, ((e - r) * o + (t - n) * c) / l)) : 0;
  return Math.hypot(e - (r + u * o), t - (n + u * c));
}
function qg(e, t, r, n, i) {
  if (e.type === "line" || e.type === "arrow") return Fc(t, r, e.x1, e.y1, e.x2, e.y2) <= n + i.computeLineWidth(e);
  if (e.type === "pen") {
    const o = n + i.computeLineWidth(e);
    if (e.points.length === 1) return Math.hypot(t - e.points[0].x, r - e.points[0].y) <= o;
    for (let c = 1; c < e.points.length; c++) {
      const l = e.points[c - 1], u = e.points[c];
      if (Fc(t, r, l.x, l.y, u.x, u.y) <= o) return !0;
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
function Oa(e) {
  return JSON.parse(JSON.stringify(e));
}
function ap(e, t) {
  Object.assign(e, Oa(t));
}
function Wg(e, t, r, n) {
  ap(e, t);
  const i = e;
  i.type === "pen" ? i.points = i.points.map((s) => ({ x: s.x + r, y: s.y + n })) : i.type === "line" || i.type === "arrow" ? (i.x1 += r, i.y1 += n, i.x2 += r, i.y2 += n) : (i.x += r, i.y += n);
}
function jg(e, t, r, n, i, s) {
  ap(e, t);
  const o = e;
  if (o.type === "line" || o.type === "arrow") {
    n === "p1" ? (o.x1 = i, o.y1 = s) : n === "p2" && (o.x2 = i, o.y2 = s);
    return;
  }
  const c = r;
  if (o.type === "text") {
    const d = Math.max(0.2, (s - c.y) / Math.max(1, c.h));
    o.size = Math.max(10, Math.min(240, Math.round(t.size * d)));
    return;
  }
  if (o.type === "count") {
    o.size = Math.max(8, Math.min(400, Math.max(i - o.x, s - o.y)));
    return;
  }
  const l = n === "nw" || n === "sw" ? c.x + c.w : c.x, u = n === "nw" || n === "ne" ? c.y + c.h : c.y, a = op(l, u, i - l, s - u), h = 4;
  if (a.w < h && (a.w = h), a.h < h && (a.h = h), o.type === "rect" || o.type === "pixelate")
    o.x = a.x, o.y = a.y, o.w = a.w, o.h = a.h;
  else if (o.type === "circle")
    o.x = a.x + a.w / 2, o.y = a.y + a.h / 2, o.rx = a.w / 2, o.ry = a.h / 2;
  else if (o.type === "pen") {
    const d = c.w ? a.w / c.w : 1, p = c.h ? a.h / c.h : 1;
    o.points = o.points.map((g) => ({ x: a.x + (g.x - c.x) * d, y: a.y + (g.y - c.y) * p }));
  }
}
class Na {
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
        return op(t.x, t.y, t.w, t.h);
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
      if (qg(s, t, r, n, this)) return s;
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
    for (const u of this.handlesFor(r))
      t.fillStyle = "#ffffff", t.fillRect(u.x - o / 2, u.y - o / 2, o, o), t.lineWidth = s, t.strokeStyle = "#6366f1", t.strokeRect(u.x - o / 2, u.y - o / 2, o, o);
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
    const s = go(r);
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
      t.lineWidth = n + this.haloPad(n), t.strokeStyle = go(r.color), t.strokeRect(r.x, r.y, r.w, r.h), t.lineWidth = n, t.strokeStyle = r.color, t.strokeRect(r.x, r.y, r.w, r.h);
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
      t.beginPath(), t.arc(r.x, r.y, n, 0, Math.PI * 2), t.fill(), t.lineWidth = this.haloPad(this.computeLineWidth(r)), t.strokeStyle = go(r.color), t.stroke(), t.fillStyle = "#fff", t.font = `bold ${Math.round(n * 1.05)}px sans-serif`, t.textAlign = "center", t.textBaseline = "middle", t.fillText(String(r.n), r.x, r.y), t.textAlign = "start", t.textBaseline = "alphabetic";
    } else if (r.type === "text") {
      const { x: n, y: i, size: s, maxW: o } = this.textAnchor(r, t);
      t.font = `bold ${s}px sans-serif`, t.textBaseline = "top";
      const c = mo((a) => $i(t, a), r.text, o), l = s * 1.25, u = r.outline ?? "none";
      c.forEach((a, h) => {
        const d = i + h * l;
        u !== "none" && (t.lineJoin = "round", t.lineWidth = Math.max(3, s * 0.18), t.strokeStyle = u === "white" ? "#ffffff" : "#111111", t.strokeText(a, n, d)), t.fillStyle = r.color, t.fillText(a, n, d);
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
    const u = l.data;
    for (let a = 0; a < o; a += c)
      for (let h = 0; h < s; h += c) {
        let d = 0, p = 0, g = 0, f = 0;
        const y = Math.min(a + c, o), M = Math.min(h + c, s);
        for (let w = a; w < y; w++)
          for (let k = h; k < M; k++) {
            const L = (w * s + k) * 4;
            d += u[L], p += u[L + 1], g += u[L + 2], f++;
          }
        f && (t.fillStyle = `rgb(${Math.round(d / f)},${Math.round(p / f)},${Math.round(g / f)})`, t.fillRect(n + h, i + a, M - h, y - a));
      }
  }
  /** KLA-770: the clamped top-left anchor + wrap width for a text shape. The anchor is kept inside the image
   *  (so a dragged label can't be parked off-canvas) and `maxW` is the room from the anchor to the right edge
   *  (so long text wraps rather than spilling past the bounds). Shared by drawShape + textBounds so the
   *  rendered glyphs and the hit-test box always agree. */
  textAnchor(t, r) {
    const n = t.size ?? this.computeFontSize(), i = Math.max(2, n * 0.15), s = Math.max(i, Math.min(t.x, Math.max(i, this.canvas.width - i))), o = Math.max(1, this.canvas.width - s - i), c = n * 1.25;
    let l = 1;
    r && typeof r.measureText == "function" && (r.font = `bold ${n}px sans-serif`, l = Math.max(1, mo((h) => $i(r, h), t.text, o).length));
    const u = l * c, a = Math.max(0, Math.min(t.y, Math.max(0, this.canvas.height - u)));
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
    const c = mo((d) => $i(r, d), t.text, o);
    let l = 0;
    for (const d of c) l = Math.max(l, $i(r, d));
    const u = s * 1.25, a = Math.min(Math.max(s, l), Math.max(1, this.canvas.width - n)), h = Math.min(Math.max(u, c.length * u), Math.max(1, this.canvas.height - i));
    return { x: n, y: i, w: a, h };
  }
  async save() {
    const t = this.canvas.toDataURL("image/png");
    return t.length > 5 * 1024 * 1024 ? this.canvas.toDataURL("image/jpeg", 0.85) : t;
  }
}
function Hg(e) {
  if (!Array.isArray(e)) return [];
  const t = [];
  for (const r of e)
    r && r.type === "text" && typeof r.text == "string" && r.text.trim() && t.push(r.text.trim());
  return t;
}
async function Yg(e, t, r, n) {
  return !e || !e.startsWith("data:image/") ? e || "" : !Array.isArray(t) || t.length === 0 || typeof document > "u" || typeof Image > "u" ? e : new Promise((i) => {
    try {
      const s = new Image();
      s.onload = () => {
        try {
          const o = s.naturalWidth || r || 1, c = s.naturalHeight || n || 1, l = document.createElement("canvas");
          l.width = o, l.height = c;
          const u = l.getContext("2d");
          if (!u) {
            i(e);
            return;
          }
          const a = new Na(l, e);
          t.forEach((h) => a.shapes.push({ ...h })), u.drawImage(s, 0, 0), a.redraw(), a.save().then((h) => {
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
async function Vg(e, t, r) {
  const n = t.backendUrl ? t : { ...t, backendUrl: sp }, i = {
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
const Kg = 50, Gg = 2e3, Xg = 1e3, Jg = 500, Uc = /^(?:token|access_token|refresh_token|api[_-]?key|apikey|key|secret|password|passwd|pwd|auth|authorization|session|sid|jwt|code|otp)$/i;
function Di(e, t) {
  e.push(t), e.length > Kg && e.shift();
}
function Xa(e, t) {
  return e.length <= t ? e : e.slice(0, t) + "…[truncated]";
}
function yo(e) {
  let t = String(e || "");
  try {
    const r = new URL(t, typeof location < "u" ? location.href : "http://localhost");
    let n = !1;
    r.searchParams.forEach((i, s) => {
      Uc.test(s) && (r.searchParams.set(s, "REDACTED"), n = !0);
    }), n && (t = r.toString());
  } catch {
    t = t.replace(/([?&])([^=&]+)=([^&]*)/g, (r, n, i, s) => Uc.test(i) ? `${n}${i}=REDACTED` : r);
  }
  return Xa(t, Xg);
}
function Zg(e) {
  if (typeof e == "string") return e;
  if (e instanceof Error) return e.message;
  try {
    return Xa(JSON.stringify(e), Jg);
  } catch {
    return String(e);
  }
}
function Qg(e, t = {}) {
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
function ey(e, t = {}) {
  if (typeof window > "u") return e;
  const r = window;
  if (r.__klavityCaptureInstalled) return e;
  r.__klavityCaptureInstalled = !0;
  const n = () => t.isContextValid ? t.isContextValid() : !0, i = (l, u, a) => {
    Di(e.consoleErrors, { message: Xa(u, Gg), stack: a, timestamp: Date.now(), level: l });
  }, s = window.onerror;
  if (window.onerror = (l, u, a, h, d) => {
    var p;
    if (n()) {
      const g = String(l);
      i("error", g, d == null ? void 0 : d.stack), (p = t.onError) == null || p.call(t, g, d == null ? void 0 : d.stack);
    }
    return typeof s == "function" ? s.call(window, l, u, a, h, d) : !1;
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
          n() && i(u, h.map(Zg).join(" "));
        } catch {
        }
        return a.apply(console, h);
      });
    }
  }
  const o = window.fetch;
  window.fetch = async (...l) => {
    var d;
    if (!n()) return o(...l);
    const u = Date.now(), a = typeof l[0] == "string" ? l[0] : l[0] instanceof URL ? l[0].href : l[0].url, h = (typeof l[0] == "object" && l[0] && "method" in l[0] ? l[0].method : (d = l[1]) == null ? void 0 : d.method) || "GET";
    try {
      const p = await o(...l);
      return Di(e.networkFailures, { url: yo(a), status: p.status, method: String(h).toUpperCase(), timestamp: u, durationMs: Date.now() - u }), p;
    } catch (p) {
      throw Di(e.networkFailures, { url: yo(a), status: 0, method: String(h).toUpperCase(), timestamp: u, durationMs: Date.now() - u }), p;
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
            Di(e.networkFailures, {
              url: yo(h.url),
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
const ty = ["light", "dark", "glass", "neon", "custom", "liquid"], ry = ["hidden", "icon", "full", "custom"], ny = ["lightbulb", "bug"], iy = ["full", "reportOnly", "off"], sy = /^#[0-9a-fA-F]{3,8}$/, oy = /^[\w \-,'"().]+$/, Bc = (e) => typeof e == "object" && e !== null, Fi = (e) => typeof e == "string" && sy.test(e.trim()) ? e.trim() : void 0, Ui = (e, t) => typeof e == "string" && e.trim() ? e.trim().slice(0, t) : void 0, ay = (e) => {
  if (typeof e != "string") return;
  const t = e.trim().slice(0, 120);
  return t && oy.test(t) ? t : void 0;
}, qc = {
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
function Wc(e) {
  let t = e.replace("#", "");
  t.length === 3 && (t = t.split("").map((o) => o + o).join(""));
  const r = parseInt(t.slice(0, 6), 16), n = r >> 16 & 255, i = r >> 8 & 255, s = r & 255;
  return 0.299 * n + 0.587 * i + 0.114 * s;
}
function lp(e) {
  const t = Bc(e) ? e : {}, n = { theme: typeof t.theme == "string" && ty.includes(t.theme) ? t.theme : "light" }, i = Fi(t.primary), s = Fi(t.secondary), o = Fi(t.background), c = Ui(t.thankYou, 140), l = ay(t.font);
  i && (n.primary = i), s && (n.secondary = s), o && (n.background = o), l && (n.font = l), c && (n.thankYou = c), typeof t.launcherMode == "string" && ry.includes(t.launcherMode) && (n.launcherMode = t.launcherMode);
  const u = Ui(t.launcherText, 60);
  u && (n.launcherText = u);
  const a = Fi(t.launcherIconColor);
  a && (n.launcherIconColor = a), typeof t.launcherIcon == "string" && ny.includes(t.launcherIcon) && (n.launcherIcon = t.launcherIcon), typeof t.rightClickMode == "string" && iy.includes(t.rightClickMode) && (n.rightClickMode = t.rightClickMode), t.maskNumbers === !0 && (n.maskNumbers = !0), t.reportClarity === !0 ? n.reportClarity = !0 : t.reportClarity === !1 && (n.reportClarity = !1), t.preSubmitNudge === !1 ? n.preSubmitNudge = !1 : t.preSubmitNudge === !0 && (n.preSubmitNudge = !0), t.debug === !0 && (n.debug = !0), t.submitTargetToggle === !1 ? n.submitTargetToggle = !1 : t.submitTargetToggle === !0 && (n.submitTargetToggle = !0);
  const h = Ui(t.projectDisplayName, 60);
  h && (n.projectDisplayName = h);
  const d = Bc(t.agency_branding) ? t.agency_branding : {};
  (t.whiteLabel === !0 || d.whiteLabel === !0) && (n.whiteLabel = !0);
  const p = Ui(t.projectId, 200);
  return p && (n.projectId = p), (t.attributionMedium === "extension" || t.attributionMedium === "widget") && (n.attributionMedium = t.attributionMedium), n;
}
function ly(e) {
  const t = lp(e), r = t.theme === "custom" ? { ...qc.light } : { ...qc[t.theme] };
  if (t.theme === "custom" && (t.primary && (r["--kl-accent"] = t.primary), t.secondary && (r["--kl-accent2"] = t.secondary), t.background)) {
    r["--kl-bg"] = t.background;
    const i = Wc(t.background) < 140;
    r["--kl-fg"] = i ? "#f4f4f7" : "#1d1d24", r["--kl-muted"] = i ? "rgba(255,255,255,.6)" : "#706560", r["--kl-border"] = i ? "rgba(255,255,255,.16)" : "#e6e6ec", r["--kl-chip"] = i ? "rgba(255,255,255,.08)" : "#f4f4f7", r["--kl-input-bg"] = i ? "rgba(255,255,255,.05)" : "#fafafb";
  }
  return t.font && (r["--kl-font"] = t.font), t.theme === "dark" || t.theme === "neon" || t.theme === "glass" || t.theme === "liquid" || t.theme === "custom" && t.background && Wc(t.background) < 140, r["--kl-img-outline"] = "var(--kl-img-outline-val, color-mix(in srgb, var(--kl-fg) 10%, transparent))", r["--kl-glow"] = "radial-gradient(120% 80% at 50% -10%, color-mix(in srgb, var(--kl-accent) 12%, transparent), transparent 60%), radial-gradient(80% 60% at 100% 110%, color-mix(in srgb, var(--kl-accent2) 6%, transparent), transparent 60%)", `:host{${Object.entries(r).map(([i, s]) => `${i}:${s};`).join("")}}`;
}
function cy(e, t = !1, r = !1) {
  if (!e) return "";
  let n = e;
  return n = n.replace(/\s*\b(?:new paragraph|next paragraph)\b\s*/gi, `

`), n = n.replace(/\s*\b(?:new line|next line)\b\s*/gi, `
`), n = n.replace(/\b(?:full stop|period)\b/gi, "."), n = n.replace(/\bquestion mark\b/gi, "?"), n = n.replace(/\b(?:exclamation mark|exclamation point)\b/gi, "!"), n = n.replace(/\bcomma\b/gi, ","), n = n.replace(/\bsemicolon\b/gi, ";"), n = n.replace(/\bcolon\b/gi, ":"), n = n.replace(/\s+([,.:;!?])/g, "$1"), n = n.replace(/([,.:;!?])[^\S\r\n]+/g, "$1 "), n = n.replace(/([,.:;!?])\1+/g, "$1"), n = n.replace(/([,.:;!?])([^\s\d\n,.:;!?])/g, "$1 $2"), n = n.replace(/\b(i)('m|'ve|'ll|'d)?\b/gi, (i, s, o) => "I" + (o ? o.toLowerCase() : "")), n = n.replace(/(^|[.!?\n]\s*)([a-z])/g, (i, s, o) => s + o.toUpperCase()), (r || t) && n.trim() && (n = n.trim(), r && !/[.!?:]$/.test(n) && (n += ".")), n;
}
function Bi(e, t) {
  if (!e) return t;
  if (!t) return e;
  const r = e.trimEnd(), n = t.trimStart();
  return r ? n ? r + " " + n : r : n;
}
function jc(e) {
  if (!e) return "";
  let t = e.trim();
  return t ? (t = cy(t, !0, !0), t = t.replace(/^\s*([a-z])/, (r, n) => n.toUpperCase()), t = t.replace(/([.!?\n]\s*)([a-z])/g, (r, n, i) => n + i.toUpperCase()), /[.!?:]$/.test(t) || (t += "."), t) : "";
}
const bt = class bt {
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
    this._recording || !bt.isSupported() || (this._recording = !0, this._stopping = !1, this._stopFired = !1, this._showedReconnecting = !1, this._consecFailures = 0, this._timer = setTimeout(() => this.stop(), bt.SESSION_MS), this._begin());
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
      if (i && i in bt.TERMINAL_ERRORS) {
        this.onError(i, bt.TERMINAL_ERRORS[i]), this._teardown();
        return;
      }
      i && i !== "no-speech" && (this._consecFailures++, this._showedReconnecting || (this._showedReconnecting = !0, this.onStatus("retrying", "Reconnecting voice…")));
    }, r.onend = () => {
      if (this._recognition = null, this._stopping || !this._recording) {
        this._emitStop();
        return;
      }
      if (this._consecFailures > bt.MAX_CONSEC_FAILURES) {
        this.onError("network", "Voice disconnected — tap Voice to try again"), this._teardown();
        return;
      }
      const n = this._consecFailures === 0 ? bt.BENIGN_RESTART_MS : Math.min(bt.MAX_BACKOFF_MS, bt.BASE_BACKOFF_MS * 2 ** (this._consecFailures - 1));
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
bt.MAX_CONSEC_FAILURES = 6, bt.BASE_BACKOFF_MS = 400, bt.MAX_BACKOFF_MS = 8e3, bt.BENIGN_RESTART_MS = 250, bt.SESSION_MS = 18e4, bt.TERMINAL_ERRORS = {
  "not-allowed": "Microphone access was denied",
  "service-not-allowed": "Microphone access was denied",
  "audio-capture": "No microphone was found"
};
let ui = bt;
function uy() {
  const t = globalThis.MediaRecorder;
  return {
    getUserMedia: (r) => navigator.mediaDevices.getUserMedia(r),
    MediaRecorder: t,
    isTypeSupported: (r) => !!(t && t.isTypeSupported && t.isTypeSupported(r)),
    setTimeout: (r, n) => setTimeout(r, n),
    clearTimeout: (r) => clearTimeout(r)
  };
}
const dy = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
function cp(e) {
  for (const t of dy)
    if (e.isTypeSupported(t)) return t;
  return null;
}
const Un = class Un {
  constructor(t) {
    this.onTranscript = (r) => {
    }, this.onError = (r, n) => {
    }, this.onStatus = (r, n) => {
    }, this.onStop = () => {
    }, this.onUnavailable = () => {
    }, this._recording = !1, this._stream = null, this._recorder = null, this._chunks = [], this._segTimer = null, this._sessTimer = null, this._mime = null, this._firstSegment = !0, this._transcribe = t.transcribe, this._deps = { ...uy(), ...t.deps || {} };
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
    this._stream = t, this._mime = cp(this._deps);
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
    }, this._sessTimer = this._deps.setTimeout(() => this.stop(), Un.MAX_SESSION_MS), this._beginSegment();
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
      }, Un.SEGMENT_MS);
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
Un.SEGMENT_MS = 2500, Un.MAX_SESSION_MS = 18e4;
let cs = Un;
function py() {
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
const at = class at {
  constructor(t) {
    this.onTranscript = (r) => {
    }, this.onInterim = (r) => {
    }, this.onError = (r, n) => {
    }, this.onStatus = (r, n) => {
    }, this.onStop = () => {
    }, this.onUnavailable = () => {
    }, this._recording = !1, this._stream = null, this._recorder = null, this._ws = null, this._mime = null, this._connected = !1, this._everConnected = !1, this._connectTimer = null, this._sessTimer = null, this._reconnects = 0, this._stopped = !1, this._awaitingFinal = !1, this._graceTimer = null, this._flushFallbackTimer = null, this._torn = !1, this._statusShown = !1, this._stopFired = !1, this._url = t.url, this._deps = { ...py(), ...t.deps || {} };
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
    this._stream = t, this._mime = cp(this._deps), this._sessTimer = this._deps.setTimeout(() => this.stop(), at.MAX_SESSION_MS), this._openSocket();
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
    }, at.CONNECT_TIMEOUT_MS), t.onopen = () => {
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
    if (this._reconnects >= at.MAX_RECONNECTS) {
      this.onError("network", "Voice disconnected — tap Voice to try again"), this._teardown(!0);
      return;
    }
    this._reconnects++, this._statusShown || (this._statusShown = !0, this.onStatus("retrying", "Reconnecting dictation…"));
    const t = Math.min(at.MAX_BACKOFF_MS, at.BASE_BACKOFF_MS * 2 ** (this._reconnects - 1));
    this._stopRecorder(), this._deps.setTimeout(() => {
      this._recording && this._openSocket();
    }, t);
  }
  _startRecorder() {
    if (!(!this._recording || !this._ws)) {
      if (this._recorder) {
        try {
          this._recorder.state === "inactive" && this._recorder.start(at.TIMESLICE_MS);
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
        this._recorder.start(at.TIMESLICE_MS);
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
        this._stopRecorder(), this._flushFallbackTimer = this._deps.setTimeout(o, at.STOP_FLUSH_FALLBACK_MS);
      } else
        this._stopRecorder(), o();
      this._graceTimer = this._deps.setTimeout(() => this._finishGrace(), at.STOP_GRACE_MS);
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
at.MAX_SESSION_MS = 18e4, at.TIMESLICE_MS = 150, at.CONNECT_TIMEOUT_MS = 4e3, at.MAX_RECONNECTS = 3, at.BASE_BACKOFF_MS = 500, at.MAX_BACKOFF_MS = 4e3, at.STOP_GRACE_MS = 2e3, at.STOP_FLUSH_FALLBACK_MS = 1200;
let us = at;
function hy(e) {
  return e.hasEndpoint && e.mediaRecorderSupported ? "server" : e.webSpeechSupported ? "webspeech" : "none";
}
function it(e) {
  try {
    e && e.parentNode && e.parentNode.removeChild(e);
  } catch {
  }
}
const fy = /* @__PURE__ */ new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA"]);
function my(e) {
  const t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, {
    acceptNode(i) {
      let s = i.parentElement;
      for (; s && s !== e; ) {
        if (fy.has(s.tagName)) return NodeFilter.FILTER_REJECT;
        s = s.parentElement;
      }
      return /\d/.test(i.textContent ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  }), r = [];
  let n;
  for (; n = t.nextNode(); ) r.push(n);
  return r;
}
function gy(e) {
  const t = [], r = window.innerWidth, n = window.innerHeight, i = (a) => !!(a.closest && a.closest("[data-klavity-ui], #klavity-widget-host")), s = (a, h) => {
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
      let M = null;
      try {
        M = document.elementsFromPoint(f, y).find((w) => !i(w)) || null;
      } catch {
        return !1;
      }
      if (!M || M === h || h.contains(M) || M.contains(h)) return !1;
    }
    return !0;
  }, o = (a, h, d) => {
    !(a.width > 0 && a.height > 0) || s(a, d) || t.push(h ? { x: a.left, y: a.top, w: a.width, h: a.height, fixed: h } : { x: a.left, y: a.top, w: a.width, h: a.height });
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
  for (const a of my(e)) {
    const h = l(a.parentElement), d = a.textContent ?? "", p = /\d+/g;
    let g;
    for (; g = p.exec(d); )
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
function yy(e, t, r, n) {
  if (!(t > 0 && r > 0)) return null;
  const i = (g, f) => f > 0 && Math.abs(g - f) / f < 0.04;
  let s, o, c, l = !1;
  const u = (n == null ? void 0 : n.kind) === "region" || (n == null ? void 0 : n.kind) === "element" ? n.rect : void 0, a = t / r, h = i(a, e.vw / e.vh);
  if (u && u.w > 0 && u.h > 0)
    s = t / u.w, o = u.x, c = u.y;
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
  const d = 2 * s, p = [];
  for (const g of e.rects) {
    const f = l && g.fixed ? { x: g.x - e.sx, y: g.y - e.sy, w: g.w, h: g.h } : g, y = Math.max(0, (f.x - o) * s - d), M = Math.max(0, (f.y - c) * s - d), w = Math.min(t, (f.x - o + f.w) * s + d), k = Math.min(r, (f.y - c + f.h) * s + d);
    w > y && k > M && p.push({ x: y, y: M, w: w - y, h: k - M });
  }
  return p;
}
function by(e, t) {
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
        for (const u of o) l.fillRect(u.x, u.y, u.w, u.h);
        r({ url: c.toDataURL("image/png"), rects: o });
      } catch {
        r(null);
      }
    }, n.onerror = () => r(null), n.src = e;
  });
}
const up = [
  "not working",
  "doesn't work",
  "does not work",
  "doesnt work",
  "broken",
  "pls fix",
  "please fix",
  "fix it",
  "help"
], ky = /\b(when i|steps?|click|clicked|clicking|tap|tapped|then|go to|navigate|reload|refresh|press|select|enter)\b/i, vy = /(https?:\/\/|\s\/[a-z0-9]|^\/[a-z0-9])/i, wy = /\b(expected?|should|instead|supposed to|meant to|i wanted)\b/i, xy = /* @__PURE__ */ new Set([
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
]), Sy = { needs: "Needs detail", good: "Good", great: "Great" };
function Ey(e) {
  let t = e;
  for (const r of up) t = t.split(r).join(" ");
  return t;
}
function Cy(e) {
  const t = e.split(/[^a-z0-9]+/i).filter(Boolean);
  let r = 0;
  for (const n of t)
    n.length < 3 || xy.has(n) || r++;
  return r;
}
function dp(e) {
  const t = (e || "").trim(), r = t.toLowerCase(), n = Ey(r), i = Cy(n), s = t.length > 0 && up.some((d) => r.includes(d)) && i < 3, o = i >= 3 && t.length >= 12, c = wy.test(r), l = ky.test(r) || vy.test(t), u = { problem: o, expected: c, repro: l }, a = (o ? 1 : 0) + (c ? 1 : 0) + (l ? 1 : 0), h = a >= 3 ? "great" : a === 2 ? "good" : "needs";
  return { score: a, coverage: u, level: h, label: Sy[h], vague: s };
}
function My(e) {
  const t = (e || "").trim();
  return t.length <= 15 ? !1 : dp(t).level !== "great";
}
const Ry = [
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
function Ay(e) {
  const t = (e || "").toLowerCase();
  return t ? Ry.some((r) => t.includes(r)) : !1;
}
function pp(e) {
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
function hp(e, t) {
  let r;
  try {
    r = new URL(e);
  } catch {
    return e;
  }
  const n = [
    ["utm_source", pp(t.source)],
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
async function Ty() {
  try {
    const e = navigator.permissions;
    if (!(e != null && e.query)) return !1;
    const t = await e.query({ name: "display-capture" });
    return (t == null ? void 0 : t.state) === "granted";
  } catch {
    return !1;
  }
}
function Ly() {
  try {
    return location.host || location.hostname || "this site";
  } catch {
    return "this site";
  }
}
let _y = 0;
function Iy(e) {
  const t = e.host || Ly(), r = "kl-shp-" + ++_y, n = document.createElement("div");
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
  const u = document.createElement("div");
  u.className = "kl-shp-dh";
  const a = document.createElement("div");
  a.className = "kl-shp-dt", a.textContent = `Allow ${t} to see this tab?`;
  const h = document.createElement("div");
  h.className = "kl-shp-ds", h.textContent = "The site will be able to see the contents of this tab", u.append(a, h);
  const d = document.createElement("div");
  d.className = "kl-shp-prev";
  const p = document.createElement("div");
  p.className = "kl-shp-shot";
  const g = document.createElement("div");
  g.className = "kl-shp-cap";
  const f = document.createElement("span");
  f.className = "kl-shp-fav", f.textContent = (t[0] || "K").toUpperCase();
  const y = document.createElement("span");
  y.className = "kl-shp-rt", y.textContent = "This tab", g.append(f, y), d.append(p, g);
  const M = document.createElement("div");
  M.className = "kl-shp-foot";
  const w = document.createElement("span");
  w.className = "kl-shp-cancel", w.textContent = "Cancel", w.style.cursor = "pointer", w.addEventListener("click", (A) => {
    var P;
    A.stopPropagation(), n.classList.remove("kl-show");
    try {
      (P = e.onCancel) == null || P.call(e);
    } catch {
    }
  });
  const k = document.createElement("span");
  k.className = "kl-shp-allow", k.textContent = "Allow", M.append(w, k), l.append(u, d, M);
  const L = document.createElement("div");
  L.className = "kl-shp-steer";
  const S = document.createElement("span");
  S.className = "kl-shp-n", S.textContent = "1";
  const x = document.createElement("span");
  return x.textContent = e.steer, L.append(S, x), n.append(i, s, l, L), n;
}
const Oy = 100 * 1024 * 1024, Ny = 8 * 1024 * 1024, Py = 110 * 1024 * 1024, Hc = 5 * 1024 * 1024 * 1024, zy = /\.(mp4|m4v|mov|webm|avi|mkv|ogv|3gp)$/i;
function $y(e) {
  return /^video\//i.test(e.type || "") ? !0 : (!e.type || e.type === "application/octet-stream") && zy.test(e.name || "");
}
function fp(e) {
  return e.size > ($y(e) ? Oy : Ny);
}
function Dy(e) {
  const t = [], r = [];
  for (const i of e || []) (fp(i) ? r : t).push(i);
  let n = t.reduce((i, s) => i + s.size, 0);
  for (; n > Py && t.length; ) {
    let i = 0;
    for (let o = 1; o < t.length; o++) t[o].size > t[i].size && (i = o);
    const [s] = t.splice(i, 1);
    n -= s.size, r.push(s);
  }
  return { inline: t, large: r };
}
function Fy(e, t = {}, r = fetch) {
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
class ci extends Error {
  constructor(t, r) {
    super(t), this.name = "LargeUploadError", this.retryable = r;
  }
}
function bo(e) {
  try {
    return JSON.parse(e.trim() || "{}");
  } catch {
    return {};
  }
}
const Uy = (e) => new Promise((t) => setTimeout(t, e)), qi = [1e3, 2e3, 4e3, 8e3, 15e3, 3e4];
async function By(e) {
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
  throw new ci(`"${e.name}" has no data to upload.`, !1);
}
async function qy(e, t, r = {}) {
  var g;
  const n = r.sleep ?? Uy, i = await By(t), s = i.size, o = t.type || i.type || "application/octet-stream", c = async (f, y = [200]) => {
    let M = "";
    for (let w = 0; ; w++) {
      let k = null;
      try {
        k = await e(f);
      } catch (L) {
        M = String((L == null ? void 0 : L.message) || L);
      }
      if (k) {
        if (y.includes(k.status)) return k;
        const L = bo(k.text).error;
        if (!(k.status === 0 || k.status === 429 || k.status >= 500)) throw new ci(L || `Upload of "${t.name}" failed (${k.status}).`, k.status === 410);
        M = L || `HTTP ${k.status}`;
      }
      if (w >= qi.length) throw new ci(`Couldn't upload "${t.name}" — check your connection and try again. (${M})`, !0);
      await n(qi[w]);
    }
  }, l = bo((await c({ path: "/api/uploads/start", json: { project_id: r.projectId || "", filename: t.name, content_type: o, size: s } })).text), u = String(l.token || ""), a = Number(l.chunk_bytes), h = Number(l.chunks);
  if (!u || !(a > 0) || !(h > 0)) throw new ci(`Upload of "${t.name}" could not start.`, !0);
  let d = 0;
  const p = async (f) => {
    const y = new Uint8Array(await i.slice(f * a, Math.min(s, (f + 1) * a)).arrayBuffer());
    return await c({ path: "/api/uploads/chunk", query: { token: u, n: String(f) }, bytes: y }), y.byteLength;
  };
  for (let f = 0; f < h; f++) {
    d += await p(f);
    try {
      (g = r.onProgress) == null || g.call(r, d, s);
    } catch {
    }
  }
  for (let f = 0; f < 4; f++) {
    const y = await c({ path: "/api/uploads/complete", json: { token: u } }, [200, 409]), M = bo(y.text);
    if (y.status === 200 && typeof M.ref == "string" && M.ref) return M.ref;
    if (y.status === 409 && Array.isArray(M.missing) && M.missing.length) {
      for (const w of M.missing) Number.isInteger(w) && w >= 0 && w < h && await p(w);
      continue;
    }
    await n(qi[Math.min(f, qi.length - 1)]);
  }
  throw new ci(`Couldn't finish uploading "${t.name}". Please try again.`, !0);
}
async function Wy(e, t, r = {}) {
  const { inline: n, large: i } = Dy(e);
  if (!i.length) return { inline: e ? e.slice() : [], refs: [] };
  const s = i.reduce((l, u) => l + u.size, 0);
  let o = 0;
  const c = [];
  for (const l of i)
    c.push(await qy(t, l, { ...r, onProgress: (u) => {
      var a;
      return (a = r.onProgress) == null ? void 0 : a.call(r, o + u, s);
    } })), o += l.size;
  return { inline: n, refs: c };
}
const jy = 1, Hy = 6, Yy = 1.08;
function Vy(e, t = jy, r = Hy) {
  return Number.isFinite(e) ? Math.min(r, Math.max(t, e)) : t;
}
function Ky(e, t = Yy) {
  return e < 0 ? t : 1 / t;
}
function Gy(e) {
  return e ? "transform .1s ease-out" : "transform .34s cubic-bezier(.22,1.24,.32,1)";
}
function mp(e, t) {
  return t > 0 ? e.width / t : 1;
}
function Xy(e, t, r, n, i, s) {
  const o = (e - r.left - s.panX) / n, c = (t - r.top - s.panY) / n;
  return { panX: e - r.left - i * o, panY: t - r.top - i * c };
}
function Jy(e, t, r, n, i, s) {
  const o = mp(t, i) * n, c = (p) => Math.min(i, Math.max(0, p)), l = (p) => Math.min(s, Math.max(0, p)), u = o > 0 ? c((e.left - t.left - r.panX) / o) : 0, a = o > 0 ? c((e.right - t.left - r.panX) / o) : i, h = o > 0 ? l((e.top - t.top - r.panY) / o) : 0, d = o > 0 ? l((e.bottom - t.top - r.panY) / o) : s;
  return { x: u, y: h, w: Math.max(0, a - u), h: Math.max(0, d - h) };
}
function Zy(e, t, r, n, i, s) {
  const o = r > 0 ? e / r * i : 0, c = n > 0 ? t / n * s : 0;
  return { ix: Math.min(i, Math.max(0, o)), iy: Math.min(s, Math.max(0, c)) };
}
function Qy(e, t, r, n, i, s) {
  const o = mp(n, s) * i, c = (r.left + r.right) / 2, l = (r.top + r.bottom) / 2;
  return { panX: c - n.left - o * e, panY: l - n.top - o * t };
}
function eb(e) {
  return hp("https://klavity.in", {
    campaign: "powered-by",
    medium: "annotation-editor",
    source: "snap-widget",
    // utm_content = the customer project id, or (when we don't have one) the embedding host, so we can still
    // see who clicked.
    ref: e || pp()
  });
}
function tb(e) {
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
function rb(e, t, r) {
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
function Le(e) {
  return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function Yc(e) {
  let t = Le(String(e ?? ""));
  return t = t.replace(/`([^`\n]+)`/g, (r, n) => `<span class="kl-mk">\`</span><code>${n}</code><span class="kl-mk">\`</span>`), t = t.replace(/\*([^*\n]+)\*/g, (r, n) => `<span class="kl-mk">*</span><b>${n}</b><span class="kl-mk">*</span>`), t = t.replace(/_([^_\n]+)_/g, (r, n) => `<span class="kl-mk">_</span><i>${n}</i><span class="kl-mk">_</span>`), t = t.replace(/~([^~\n]+)~/g, (r, n) => `<span class="kl-mk">~</span><s>${n}</s><span class="kl-mk">~</span>`), t = t.replace(/\n/g, "<br>"), t;
}
function ko(e) {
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
const Pa = [
  { label: "High", priority: "P1", severity: "C1" },
  { label: "Medium", priority: "P2", severity: "C2" },
  { label: "Low", priority: "P3", severity: "C3" }
];
function nb(e) {
  var t;
  return ((t = Pa.find((r) => r.priority === String(e || "").toUpperCase())) == null ? void 0 : t.label) || "";
}
function ib(e) {
  const t = (o) => {
    const c = /^\s*(?:(\d+):)?(\d{1,2}):(\d{2})\s*$/.exec(o) || /^\s*()(\d+)\s*$/.exec(o);
    return c ? c[3] === void 0 ? Number(c[2]) : Number(c[1] || 0) * 3600 + Number(c[2]) * 60 + Number(c[3]) : null;
  }, [r, n] = String(e || "").split(/\s*[–—-]\s*/), i = r ? t(r) : null, s = n ? t(n) : null;
  return { startSec: i, endSec: i != null && s != null && s <= i ? null : s };
}
function sb(e, t) {
  const r = String(e || "").split(`
`).map((n) => n.replace(/\*/g, "").trim()).filter(Boolean);
  return r.length && r[0] === String(t || "").trim() && r.shift(), r.join(" ").replace(/\s+/g, " ").trim();
}
function gp(e, t, r = 960, n = 6e3) {
  return new Promise((i) => {
    let s = !1;
    const o = document.createElement("video"), c = (u) => {
      if (!s) {
        s = !0, clearTimeout(l);
        try {
          o.removeAttribute("src"), o.load();
        } catch {
        }
        i(u);
      }
    }, l = setTimeout(() => c(null), n);
    o.muted = !0, o.preload = "auto", o.setAttribute("playsinline", ""), o.onerror = () => c(null), o.onloadedmetadata = () => {
      const u = isFinite(o.duration) && o.duration > 0 ? o.duration : t + 1;
      try {
        o.currentTime = Math.max(0, Math.min(t, u - 0.1));
      } catch {
        c(null);
      }
    }, o.onseeked = () => {
      try {
        const u = o.videoWidth, a = o.videoHeight;
        if (!u || !a) return c(null);
        const h = Math.min(1, r / u), d = document.createElement("canvas");
        d.width = Math.round(u * h), d.height = Math.round(a * h);
        const p = d.getContext("2d");
        if (!p) return c(null);
        p.drawImage(o, 0, 0, d.width, d.height), c(d.toDataURL("image/jpeg", 0.82));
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
const ob = 8;
function ab(e, t = ob) {
  const r = Number(e);
  if (!isFinite(r) || r <= 0) return [];
  const n = Math.max(2, Math.min(t, Math.ceil(r / 10)));
  return Array.from({ length: n }, (i, s) => Math.round((s + 0.5) * r / n * 10) / 10);
}
async function lb(e, t) {
  const r = [];
  for (const n of ab(t)) {
    const i = await gp(e, n, 768, 4e3);
    if (!i) break;
    r.push({ atSec: n, dataUrl: i });
  }
  return r;
}
function Vc(e) {
  const t = Array.isArray(e.stepsToReproduce) ? e.stepsToReproduce : [];
  return !e.actualResult && !e.expectedResult && !t.length ? String(e.description || "").trim() : yp({
    summary: String(e.title || "").trim(),
    actualResult: e.actualResult || "",
    expectedResult: e.expectedResult || "",
    stepsToReproduce: t,
    suggestedSeverity: e.suggestedSeverity || "",
    suggestedPriority: e.suggestedPriority || ""
  });
}
function za(e, t) {
  const r = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`, n = typeof e == "number" && isFinite(e) && e >= 0 ? e : null, i = typeof t == "number" && isFinite(t) && t >= 0 ? t : null;
  return n == null ? i == null ? "" : r(i) : i == null || i <= n ? r(n) : `${r(n)}–${r(i)}`;
}
function Kc(e, t) {
  const r = String(e.description || "").trim(), n = String(t.reporterNote || "").trim();
  if (t.primary) return n && n !== r ? `${r}

Reporter note:
${n}` : r;
  const i = za(e.startSec, e.endSec), s = t.videoKey ? `${t.videoKey}${t.videoTitle ? ` (“${t.videoTitle}”)` : ""}` : t.videoTitle ? `“${t.videoTitle}”` : "";
  return `${r}

—
Split from a Record me walkthrough${i ? ` — this issue is at ${i} of the attached recording` : ""}.${s ? ` Related: ${s}.` : ""}`;
}
function yp(e) {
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
function cb(e) {
  const t = /^fb_([0-9a-f]{8})[0-9a-f-]+$/i.exec(e);
  return t ? "fb_" + t[1] : e;
}
const ub = /^[A-Za-z][A-Za-z0-9]{1,9}-\d+$/;
function db(e) {
  if (!e) return "";
  try {
    const t = new URL(e);
    if (t.protocol !== "https:" && t.protocol !== "http:") return "";
    const r = t.pathname.split("/").filter(Boolean).pop() || "";
    return ub.test(r) ? r : "";
  } catch {
    return "";
  }
}
function vo(e, t) {
  return db(t) || cb(e);
}
function wo(e) {
  if (!e) return "";
  try {
    const t = new URL(e);
    return t.protocol === "https:" || t.protocol === "http:" ? t.href : "";
  } catch {
    return "";
  }
}
function er(e) {
  return typeof e == "string" ? { dataUrl: e } : { dataUrl: e.dataUrl, quality: e.quality, suggestSharp: e.suggestSharp, blank: e.blank };
}
function Gc(e) {
  return e.screenCaptureDefault && typeof e.onCaptureSharp == "function" ? "screen" : typeof e.onCaptureViewport == "function" ? "viewport" : typeof e.onCaptureFull == "function" ? "full" : "none";
}
function pb(e) {
  const t = e && typeof e == "object" && "name" in e ? String(e.name) : "";
  return t === "NotAllowedError" || t === "AbortError" || t === "NotFoundError" || t === "InvalidStateError";
}
const hb = {
  "real-pixel": { label: "Sharp", iconName: "check-circle", degraded: !1 },
  rendered: { label: "Rendered", iconName: "image", degraded: !0 },
  wireframe: { label: "Wireframe", iconName: "triangle-alert", degraded: !0 }
};
function $a(e) {
  return (e.type || "").toLowerCase().startsWith("video/") || /\.(mp4|m4v|mov|webm|avi|mkv|ogv|3gp)$/i.test(e.name || "");
}
function fb(e) {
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
const mb = "image/*,.heic,.heif,video/*,.pdf,.log,.har,.txt,.json,.csv,.zip,.xml,.yml,.yaml", gb = 100, yb = gb * 1024 * 1024;
function bb(e) {
  return (e.type || "").toLowerCase().startsWith("image/") || /\.(heic|heif|png|jpe?g|gif|webp|bmp|avif|svg)$/i.test(e.name || "");
}
function rn(e) {
  return $a(e) ? "video" : bb(e) ? "image" : "file";
}
function kb(e, t) {
  if (e.size <= t.capBytes) return { overCap: !1 };
  const r = Math.round(t.capBytes / 1024 / 1024), n = t.role === "owner" || t.role === "admin" || t.role === "member", s = `${e.name ? `"${e.name}"` : "This file"} is over the ${r}MB limit on your plan.`, o = n ? { kind: "upgrade", label: "Request upgrade", url: t.upgradeUrl, reason: "storage_over_cap", hint: "or attach a smaller file" } : { kind: "ask-team", label: "Request upgrade", reason: "storage_over_cap", hint: "or attach a smaller file" };
  return { overCap: !0, message: s, cta: o };
}
function Wi(e) {
  return e == null || typeof e != "number" || !isFinite(e) ? null : Math.max(0, Math.min(100, Math.round(e)));
}
function vb(e, t, r = {}) {
  var cc, uc, dc, pc, hc;
  const n = lp(r);
  let i = !!n.maskNumbers;
  const s = document.createElement("div");
  s.setAttribute("data-klavity-ui", "composer"), s.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;";
  const o = s.attachShadow({ mode: "open" });
  document.body.appendChild(s);
  let c = [], l = !1, u = [], a = [], h = [], d = null, p = [], g = !1, f = !1, y = !1, M = !1;
  const w = !!t.onMinimize, k = w ? 8 : 5, L = 3e4, S = 10 * 1024 * 1024, x = !!t.allowFileAttachments, A = 5, P = !!t.largeFileUploads && !(t.maxFileBytes && t.maxFileBytes > 0), $ = t.maxFileBytes && t.maxFileBytes > 0 ? t.maxFileBytes : P ? Hc : yb, z = t.reporterRole ?? "anon", ne = t.upgradeUrl, J = P ? Hc * A : Math.max(120 * 1024 * 1024, $ + 20 * 1024 * 1024);
  let _ = Array.isArray(t.initialFiles) ? t.initialFiles.filter(Boolean) : [], ze = _.slice();
  const Ye = /* @__PURE__ */ new WeakMap(), me = () => typeof URL < "u" && typeof URL.createObjectURL == "function", fe = (m) => Ye.get(m) || m.dataUrl, _e = (m) => {
    const b = Ye.get(m);
    if (b) {
      try {
        URL.revokeObjectURL(b);
      } catch {
      }
      Ye.delete(m);
    }
  };
  for (const m of _)
    if (m.blob && me())
      try {
        Ye.set(m, URL.createObjectURL(m.blob));
      } catch {
      }
  let Fe = null;
  const Ne = !!(t.allowRecording && t.onRecord), ge = Ne && !!t.onSplitRecording, rt = hy({
    hasEndpoint: !!t.onDictate,
    mediaRecorderSupported: cs.isSupported(),
    webSpeechSupported: ui.isSupported()
  }), U = rt !== "none", Q = 2;
  let K = t.initialRecordings && Array.isArray(t.initialRecordings) ? [...t.initialRecordings] : [], je = K.map((m) => m.id || m.dataUrl).join("|");
  const de = t.issueTypes && t.issueTypes.length ? t.issueTypes : null, se = {}, Xe = /* @__PURE__ */ new Map(), ht = /* @__PURE__ */ new Map(), ae = /* @__PURE__ */ new Map(), $e = /* @__PURE__ */ new Map();
  let we = 0, pe = null;
  const et = () => {
    const m = Object.keys(se);
    if (!m.length && !pe) return null;
    const b = {};
    if (m.length) {
      const v = {};
      for (const E of m) v[E] = se[E];
      const R = se[0] ?? se[Number(m[0])] ?? {};
      Object.assign(b, R, { byIndex: v });
    }
    return pe && (b.selector = pe.selector, b.selectorText = pe.text), b;
  };
  let ye = e, Ie = 0, Ve = null, Se = null, $t = null, Gn = t.replayState === "attached", lr = null, jr = null, qe = "idle", Je = null, he = null, wt = null, Tt = !1, br = "", xt = 0, De = null, le = !1, Ce = "", Ue = null, st = null, Ke = null, Lt = null, Ge = !1;
  const bn = [];
  function kn(m) {
    if (typeof window > "u") return;
    const b = () => {
      Ge || m();
    };
    window.addEventListener("beforeunload", b), window.addEventListener("pagehide", b), bn.push(() => {
      window.removeEventListener("beforeunload", b), window.removeEventListener("pagehide", b);
    });
  }
  const Xn = 4e3, Nh = 5e3, ot = {}, ft = {}, Jn = (m) => m ? JSON.parse(JSON.stringify(m)) : null, Hr = (m) => {
    var b;
    try {
      (b = t.onAnnotationsChanged) == null || b.call(t, m, Jn(se[m]));
    } catch {
    }
  }, Ph = () => {
    const m = {};
    for (const b of Object.keys(se)) {
      const v = se[b];
      v && (m[Number(b)] = Jn(v));
    }
    return m;
  }, Zn = (m) => ({
    url: c[m],
    compressed: u[m],
    ann: Jn(se[m])
  }), _t = {}, Mr = (m) => {
    zs(m, Zn(m));
  }, zs = (m, b) => {
    (ot[m] ?? (ot[m] = [])).push(b), delete _t[m];
  }, $s = (m, b) => {
    const v = i ? $e.get(b.url) : ae.get(b.url);
    v ? (c[m] = v, u[m] = t.compressImage ? t.compressImage(v) : Promise.resolve(v)) : (c[m] = b.url, u[m] = b.compressed), b.ann ? se[m] = Jn(b.ann) : delete se[m];
  }, El = (m) => {
    const b = ot[m];
    if (!b || !b.length) return !1;
    const v = b.pop(), R = ft[m];
    let E = !1;
    for (; R && R.length && R[R.length - 1].mark >= b.length; )
      R.pop(), E = !0;
    return (_t[m] ?? (_t[m] = [])).push({ snap: Zn(m), cropped: E }), $s(m, v), Hr(m), Me(), !0;
  }, Cl = (m) => {
    const b = _t[m];
    if (!b || !b.length) return !1;
    const { snap: v, cropped: R } = b.pop(), E = Zn(m);
    return (ot[m] ?? (ot[m] = [])).push(E), R && (ft[m] ?? (ft[m] = [])).push({ snap: E, mark: ot[m].length - 1 }), $s(m, v), Hr(m), Me(), !0;
  }, Ml = (m) => {
    var b;
    return !!((b = ot[m]) != null && b.length);
  }, Rl = (m) => {
    var b;
    return !!((b = _t[m]) != null && b.length);
  }, zh = (m) => {
    const b = ft[m];
    if (!b || !b.length) return !1;
    const { snap: v, mark: R } = b.pop();
    return ot[m] && (ot[m].length = Math.min(ot[m].length, R)), delete _t[m], $s(m, v), Hr(m), Me(), !0;
  }, Al = document.createElement("style");
  Al.textContent = `
    ${ly(n)}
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
  `, o.appendChild(Al);
  const Yr = document.createElement("div");
  Yr.className = "klavity-overlay";
  const ce = document.createElement("div");
  ce.className = "klavity-modal", ce.innerHTML = `
    ${w ? '<button class="klavity-min" id="klavity-min" type="button" aria-label="Minimize" title="Minimize (keeps your evidence)"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-0.125em" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/></svg></button>' : ""}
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
      ${de ? `<div class="klavity-types" id="klavity-types" role="radiogroup" aria-label="Issue type">${de.map((m) => `<button type="button" class="kl-type-chip${m.value === e ? " active" : ""}" data-kind="${Le(m.value)}" role="radio" aria-checked="${m.value === e ? "true" : "false"}">${Le(m.label)}${m.mappingLabel ? `<span class="kl-type-map">${Le(m.mappingLabel)}</span>` : ""}</button>`).join("")}</div>` : `<div class="klavity-toggle">
        <button class="kl-toggle-bug ${e === "bug" ? "active" : ""}"><span class="kl-cap-ic">${ee("bug")}</span>Bug</button>
        <button class="kl-toggle-feat ${e === "feature" ? "active" : ""}"><span class="kl-cap-ic">${ee("lightbulb")}</span>Feature</button>
      </div>`}
      
      
      ${ge ? `<div class="kl-multi" id="klavity-multi">
        <div class="kl-multi-head"><span class="kl-multi-ic">${ee("monitor", { size: 18 })}</span><span class="kl-multi-name">Report Multiple Issues</span><span class="kl-multi-badge">${ee("sparkles", { size: 10 })} AI Powered</span></div>
        <p class="kl-multi-copy">Record your screen with voice narration. AI will analyse it, identify multiple issues and create separate tickets for you.</p>
        <button type="button" class="kl-multi-start" id="klavity-multi-start"></button>
        <p class="kl-multi-status" id="klavity-multi-status" role="status" aria-live="polite" hidden></p>
      </div>` : ""}
      <div class="klavity-actions">
        ${t.onCaptureSharp ? `<button id="klavity-sharp" class="kl-cap-primary" aria-label="Snap capture" title="Snap capture" aria-describedby="klavity-sharp-tip"><span class="kl-cap-main"><span class="kl-cap-ic">${ee("app-window")}</span><span class="kl-sharp-label">Snap</span></span><span class="kl-info-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:block"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg></span><span id="klavity-sharp-tip" class="klavity-info-pop" role="tooltip"><b>Snap</b> grabs the <b>whole page — every image, embedded frame, and web font, pixel-perfect</b>${t.snapWithoutSharePrompt ? "." : " using your browser's screen-share. Your browser will ask you to <b>share this tab</b>."}</span></button>` : ""}
        <button id="klavity-full" title="Full Page — pixel-perfect capture of the whole page via tab share (captures embedded frames &amp; cross-origin images). Falls back to a fast render if you decline the share."><span class="kl-cap-ic">${ee("camera")}</span><span class="kl-full-label">Full Page</span></button>
        
        <button id="klavity-upload" title="${x ? "Add a screenshot, video, or file (images, MP4, PDF, .log, .har, ...)" : "Upload a screenshot"}"><span class="kl-cap-ic">${ee(x ? "paperclip" : "image")}</span><span class="kl-upload-label">${x ? "Attach" : "Upload"}</span></button>
        ${Ne ? `<button id="klavity-record" title="Record your screen, camera and narration"><span class="kl-cap-ic">${ee("monitor")}</span><span class="kl-record-label">Record me</span></button>` : ""}
        ${t.onRegionCapture ? `<button id="klavity-region"><span class="kl-cap-ic">${ee("scissors")}</span><span class="kl-region-label">Region</span></button>` : ""}
        ${t.onPickElement ? `<button id="klavity-pick" title="Pick the exact element that's broken"><span class="kl-cap-ic">${ee("mouse-pointer-2")}</span><span class="kl-pick-label">Pick element</span></button>` : ""}
      </div>
      ${t.onPickElement ? '<div class="klavity-pickinfo" id="klavity-pickinfo" role="status" aria-live="polite" hidden></div>' : ""}
      
      
      <input type="file" id="klavity-file" accept="${x ? mb : "image/*,.heic,.heif"}" multiple style="display:none">
      ${x ? `<div class="klavity-attach-hint" id="klavity-attach-hint"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg><span>Images, video, PDF or logs — up to ${$ >= 1024 * 1024 * 1024 ? Math.round($ / 1024 / 1024 / 1024) + "GB" : Math.round($ / 1024 / 1024) + "MB"} each</span></div>` : ""}
      
      <div class="klavity-descbar">
        <div class="klavity-counter" id="klavity-counter" hidden>0/${k} images</div>
        ${U ? `<button id="klavity-voice" class="kl-voice-circle" type="button" title="Voice dictation" aria-label="Voice dictation" aria-pressed="false"><span class="kl-cap-ic">${ee("mic")}<span class="kl-vdot"></span><span class="kl-vstop" aria-hidden="true"></span></span><svg class="kl-vring" viewBox="0 0 32 32" aria-hidden="true"><circle class="kl-vring-bg" cx="16" cy="16" r="13" fill="none" stroke-width="2"/><circle class="kl-vring-prog" cx="16" cy="16" r="13" fill="none" stroke-width="2" stroke-dasharray="81.68" stroke-dashoffset="81.68" stroke-linecap="round" transform="rotate(-90 16 16)"/></svg></button>` : ""}
      </div>
      ${x ? '<div class="klavity-capmsg" id="klavity-capmsg" role="alert" hidden></div>' : ""}
      ${x ? '<div class="klavity-files" id="klavity-files" hidden></div>' : ""}
      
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
      ${U ? '<div class="klavity-voice-status" id="klavity-voice-status" role="status" aria-live="polite" hidden></div>' : ""}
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
          <button type="button" class="kl-tgt-opt on" id="klavity-target-project" role="radio" aria-checked="true" data-target="project">Your team<small>${Le(n.projectDisplayName || "your project")}</small></button>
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
  `, Yr.appendChild(ce), o.appendChild(Yr);
  const Pe = o.getElementById("klavity-sharp"), Tl = o.querySelector(".klavity-info-pop");
  if (Pe && Tl) {
    const m = document.createElement("div");
    m.className = "kl-float-tip", m.setAttribute("role", "tooltip"), m.innerHTML = Tl.innerHTML, o.appendChild(m);
    const b = Iy({
      title: "One click to snap this tab",
      steer: "When the dialog appears, just click Allow — we'll grab a pixel-perfect screenshot of the issue."
    });
    b.style.position = "fixed", o.appendChild(b);
    let v = !1;
    Ty().then((T) => {
      v = T;
    }).catch(() => {
    });
    const R = (T, N) => {
      const O = Pe.getBoundingClientRect(), D = Math.min(N, window.innerWidth - 16), F = 8, q = window.innerWidth, G = window.innerHeight;
      T.style.left = Math.max(F, Math.min(O.left + O.width / 2 - D / 2, q - D - F)) + "px", T.style.top = "-9999px", T.style.visibility = "hidden", T.style.display = "block";
      const W = T.offsetHeight;
      T.style.display = "";
      let Y = O.bottom + 8;
      Y + W + F > G && (Y = O.top - W - 8), T.style.top = Math.max(F, Math.min(Y, G - W - F)) + "px", T.style.visibility = "";
    }, E = () => {
      !t.snapWithoutSharePrompt && !M && !v ? (m.classList.remove("kl-show"), R(b, 288), b.classList.add("kl-show")) : (b.classList.remove("kl-show"), R(m, 228), m.classList.add("kl-show"));
    }, C = () => {
      m.classList.remove("kl-show"), b.classList.remove("kl-show");
    };
    Pe.addEventListener("mouseenter", E), Pe.addEventListener("mouseleave", C), Pe.addEventListener("focus", E), Pe.addEventListener("blur", C);
  }
  let Ll = !1, vn = null;
  function Ds() {
    try {
      vn == null || vn.remove();
    } catch {
    }
    vn = null;
    try {
      Pe == null || Pe.classList.remove("kl-pulse");
    } catch {
    }
  }
  function $h() {
    var C;
    if (Ll || !Pe || Ge) return;
    Ll = !0;
    const m = document.createElement("div");
    m.className = "kl-float-tip kl-nudge", m.setAttribute("role", "status"), m.setAttribute("aria-live", "polite"), m.innerHTML = `<div class="kl-nudge-row"><span><b>This screenshot may be missing images or detail.</b> Share your screen for a pixel-perfect shot.</span><button type="button" class="kl-nudge-x" aria-label="Dismiss">${ee("x", { size: 13 })}</button></div>`, o.appendChild(m), vn = m, m.style.visibility = "hidden", m.style.left = "-9999px", m.style.top = "-9999px", m.style.display = "block";
    const b = 8, v = Math.min(228, window.innerWidth - 16);
    let R = 0;
    const E = () => {
      if (!vn || Ge) return;
      const T = Pe.getBoundingClientRect();
      if ((T.width === 0 || T.height === 0) && R++ < 20) {
        requestAnimationFrame(E);
        return;
      }
      const N = window.innerWidth, O = window.innerHeight;
      m.style.visibility = "hidden", m.style.display = "block";
      const D = m.offsetHeight;
      m.style.left = Math.max(b, Math.min(T.right - v, N - v - b)) + "px";
      let F = T.bottom + 8;
      F + D + b > O && (F = T.top - D - 8), m.style.top = Math.max(b, Math.min(F, O - D - b)) + "px", m.style.visibility = "", m.classList.add("kl-show");
    };
    requestAnimationFrame(E), (C = m.querySelector(".kl-nudge-x")) == null || C.addEventListener("click", Ds);
    try {
      Pe.classList.add("kl-pulse");
    } catch {
    }
    try {
      setTimeout(() => Ds(), 9e3);
    } catch {
    }
    Pe.addEventListener("click", Ds, { once: !0 });
  }
  function Dh(m) {
    Gn = m === "attached", ut();
  }
  const _l = {
    shadowRoot: o,
    // Host seeds shots it already tracks (evidence-session restore, region-initial): fireAdded=false so
    // onShotAdded does NOT re-fire (which would double-persist). Page metadata is carried through as-is.
    addScreenshot: (m, b, v, R, E, C, T) => jt(m, b, v, !1, !!R, E, C, T),
    // fireAdded=true: select the new shot as the active hero + fire onShotAdded (persist). See interface doc.
    addCapturedShot: (m, b, v, R, E) => jt(m, b, v, !0, !!R, E),
    close: kr,
    // KLA-772: expose the full per-image overlay map so the host can persist it on minimize.
    getAnnotations: Ph,
    setReplayState: Dh,
    // KLA-591: mirror the aggregate upload percent onto every video tile + file chip while a submit is in
    // flight. Re-renders the strip + chips so the bars paint; passing null clears them.
    setUploadProgress: (m) => {
      if (Fe = Wi(m), !Ge)
        try {
          Me(), Mi();
        } catch {
        }
    },
    addRecording: (m) => {
      if (!m || Ge) return;
      const b = K.findIndex((v) => v.id && m.id && v.id === m.id || v.dataUrl && m.dataUrl && v.dataUrl === m.dataUrl);
      b >= 0 ? (K[b] = m, Se = b) : (K.push(m), Se = K.length - 1), Ve = null, wn();
    }
  };
  function Me() {
    const m = o.getElementById("klavity-strip"), b = o.getElementById("klavity-counter");
    m.innerHTML = "", c.forEach((v, R) => {
      const E = document.createElement("div");
      E.className = "klavity-thumb", R === Ie && E.classList.add("kl-thumb-active");
      const C = document.createElement("img");
      C.src = v, C.title = "Click to select + mark up", C.addEventListener("load", () => {
        C.naturalHeight > C.naturalWidth * 1.4 && E.classList.add("kl-tall");
      }, { once: !0 }), C.addEventListener("click", () => {
        Ie = R, Ve = null, Se = null, Me();
      });
      const T = document.createElement("button");
      T.className = "klavity-rm", T.innerHTML = ee("x", { size: 13 }), T.title = "Remove", T.addEventListener("click", (F) => {
        F.stopPropagation(), Il(R), Me();
      });
      const N = document.createElement("button");
      N.className = "klavity-mk", N.innerHTML = ee("pencil", { size: 13 }), N.title = "Mark up", N.addEventListener("click", (F) => {
        F.stopPropagation(), bf(R);
      });
      const O = document.createElement("div");
      O.className = "klavity-thumb-media", O.append(C, T, N), E.append(O);
      const D = a[R];
      if (D) {
        const F = hb[D], q = document.createElement("span");
        if (q.className = "klavity-qb kl-q-" + D, q.title = D === "real-pixel" ? "Pixel-perfect capture (every image included)" : D === "wireframe" ? 'Wireframe fallback — layout only, images not captured. This shot may contain defects; share your screen with Snap (or "Retake sharp") for a pixel-perfect capture.' : 'Rendered screenshot — may be missing images or detail. This shot can contain defects; share your screen with Snap (or "Retake sharp") for a pixel-perfect capture.', q.innerHTML = ee(F.iconName, { size: 10 }) + '<span class="klavity-qb-t">' + Le(F.label) + "</span>", O.appendChild(q), F.degraded && t.onRetakeSharp) {
          const G = document.createElement("button");
          G.type = "button", G.className = "klavity-retake", G.innerHTML = ee("zap", { size: 11 }) + "<span>Retake sharp</span>", G.title = "Recapture this shot at full pixel quality", G.addEventListener("click", (W) => {
            W.stopPropagation(), Uh(R, G);
          }), E.appendChild(G);
        }
      }
      if (Dl.has(R)) {
        const F = document.createElement("div");
        F.className = "klavity-retake-note", F.textContent = "Markup cleared for the retake.", E.appendChild(F);
      }
      m.appendChild(E);
    }), _.forEach((v, R) => {
      if (rn(v) !== "video") return;
      const E = document.createElement("div");
      E.className = "klavity-thumb kl-video-thumb", Ve === R && E.classList.add("kl-thumb-active");
      const C = document.createElement("video");
      C.src = fe(v), C.muted = !0, C.preload = "metadata", C.setAttribute("playsinline", ""), C.tabIndex = -1;
      const T = document.createElement("span");
      T.className = "kl-video-play", T.setAttribute("aria-hidden", "true"), T.innerHTML = ee("play", { size: 16 });
      const N = document.createElement("span");
      N.className = "kl-video-badge", N.innerHTML = ee("play", { size: 9 }) + "<span>Video</span>", E.title = "Click to play " + v.name, E.addEventListener("click", () => {
        Ve = R, Se = null, Me();
      });
      const O = document.createElement("button");
      O.className = "klavity-rm", O.innerHTML = ee("x", { size: 13 }), O.title = "Remove", O.addEventListener("click", (F) => {
        F.stopPropagation(), Ul(R);
      }), E.append(C, T, N, O);
      const D = Wi(Fe);
      if (D != null) {
        const F = document.createElement("div");
        F.className = "kl-att-prog";
        const q = document.createElement("i");
        q.style.width = D + "%", F.appendChild(q), E.appendChild(F);
      }
      m.appendChild(E);
    }), K.forEach((v, R) => {
      const E = document.createElement("div");
      E.className = "klavity-thumb kl-video-thumb kl-rec-tile", Se === R && E.classList.add("kl-thumb-active");
      const C = document.createElement("video");
      let T = v.dataUrl;
      v.blob && typeof URL < "u" && typeof URL.createObjectURL == "function" && (T = v._previewUrl || (v._previewUrl = URL.createObjectURL(v.blob))), C.src = T, C.muted = !0, C.preload = "metadata", C.setAttribute("playsinline", ""), C.tabIndex = -1;
      const N = document.createElement("span");
      N.className = "kl-video-play", N.setAttribute("aria-hidden", "true"), N.innerHTML = ee("play", { size: 16 });
      const O = Math.round(v.durationMs / 1e3), D = document.createElement("span");
      D.className = "kl-video-badge", D.innerHTML = ee("play", { size: 9 }) + `<span>${Math.floor(O / 60)}:${String(O % 60).padStart(2, "0")}${v.screenOnly ? " · screen" : ""}</span>`, E.title = "Click to play your recording", E.addEventListener("click", () => {
        Se = R, Ve = null, Me();
      });
      const F = document.createElement("button");
      F.type = "button", F.className = "kl-rerec", F.innerHTML = ee("refresh-cw", { size: 12 }), F.title = "Re-record", F.setAttribute("aria-label", "Re-record"), F.addEventListener("click", (W) => {
        var j;
        W.stopPropagation();
        const Y = K.splice(R, 1)[0];
        if (Y && Y._previewUrl)
          try {
            URL.revokeObjectURL(Y._previewUrl);
          } catch {
          }
        Se === R ? Se = null : Se != null && Se > R && (Se -= 1), wn();
        try {
          (j = o.getElementById("klavity-record")) == null || j.click();
        } catch {
        }
      });
      const q = document.createElement("button");
      q.className = "klavity-rm", q.innerHTML = ee("x", { size: 13 }), q.title = "Remove", q.addEventListener("click", (W) => {
        W.stopPropagation();
        const Y = K.splice(R, 1)[0];
        if (Y && Y._previewUrl)
          try {
            URL.revokeObjectURL(Y._previewUrl);
          } catch {
          }
        Se === R ? Se = null : Se != null && Se > R && (Se -= 1), wn();
      }), E.append(C, N, D, F, q);
      const G = Wi(Fe);
      if (G != null) {
        const W = document.createElement("div");
        W.className = "kl-att-prog";
        const Y = document.createElement("i");
        Y.style.width = G + "%", W.appendChild(Y), E.appendChild(W);
      }
      m.appendChild(E);
    });
    try {
      const v = m.children[Ie];
      v && typeof v.scrollIntoView == "function" && v.scrollIntoView({ block: "nearest", inline: "nearest" });
    } catch {
    }
    if (l) {
      const v = document.createElement("div");
      v.className = "kl-thumb-skel kl-loading", v.setAttribute("role", "status"), v.setAttribute("aria-label", "Capturing screenshot"), v.innerHTML = '<span class="kl-skel-spin" aria-hidden="true"></span><span>Capturing…</span>', m.appendChild(v);
    }
    b.textContent = `${c.length}/${k} images`, b instanceof HTMLElement && (b.hidden = c.length === 0), ut(), Ci(), ac();
  }
  function Ci() {
    const m = o.getElementById("klavity-sharphint");
    if (!m) return;
    if (c.length > 0 && Ie >= 0 && Ie < c.length && !!h[Ie] && !g && !!t.onCaptureSharp && !Ht) {
      if (!m.dataset.built) {
        m.dataset.built = "1", m.innerHTML = "";
        const R = document.createElement("span");
        R.className = "kl-sh-ic", R.innerHTML = ee("triangle-alert", { size: 15 });
        const E = document.createElement("span");
        E.className = "kl-sh-txt", E.textContent = "This screenshot may be missing images or detail. Share your screen with Snap for a pixel-perfect shot.";
        const C = document.createElement("button");
        C.type = "button", C.className = "kl-sh-use", C.textContent = "Use Snap", C.addEventListener("click", () => {
          g = !0, Ci(), Pe == null || Pe.click();
        });
        const T = document.createElement("button");
        T.type = "button", T.className = "kl-sh-x", T.setAttribute("aria-label", "Dismiss"), T.title = "Dismiss", T.innerHTML = ee("x", { size: 12 }), T.addEventListener("click", () => {
          g = !0, Ci();
        }), m.append(R, E, C, T);
      }
      m.hidden = !1, Pe == null || Pe.classList.add("kl-suggest");
    } else
      m.hidden = !0, Pe == null || Pe.classList.remove("kl-suggest");
  }
  function Fs() {
    f = !0, l = !1, Me();
  }
  function Fh() {
    return f ? t.onCaptureSharp && t.snapWithoutSharePrompt ? "Couldn't grab this page automatically — click Snap for a pixel-perfect shot, or attach an image." : t.onCaptureSharp ? "Couldn't grab this page automatically — click Snap to share your tab for a pixel-perfect shot, or attach an image." : "Couldn't grab this page automatically — try Full Page, or attach an image." : y ? t.onCaptureSharp ? "This page is too large to capture automatically — click Snap for a pixel-perfect shot, or Full Page." : "This page is too large to capture automatically — click Full Page to capture it, or attach an image." : "Capture or upload a screenshot to start marking it up";
  }
  function Xt(m) {
    const b = o.getElementById("klavity-err");
    b && (b.textContent = m, b.style.display = "block");
  }
  function Us() {
    const m = o.getElementById("klavity-err");
    m && (m.style.display = "none");
  }
  function Il(m) {
    var b;
    if (!(m < 0 || m >= c.length)) {
      c.splice(m, 1), u.splice(m, 1), a.splice(m, 1), h.splice(m, 1), p.splice(m, 1), delete se[m];
      for (const v of Object.keys(se).map(Number).filter((R) => R > m).sort((R, E) => R - E))
        se[v - 1] = se[v], delete se[v];
      try {
        (b = t.onShotRemoved) == null || b.call(t, m);
      } catch {
      }
      delete ot[m], delete ft[m], delete _t[m];
      for (const v of Object.keys(ot).map(Number).filter((R) => R > m).sort((R, E) => R - E))
        ot[v - 1] = ot[v], delete ot[v];
      for (const v of Object.keys(_t).map(Number).filter((R) => R > m).sort((R, E) => R - E))
        _t[v - 1] = _t[v], delete _t[v];
      for (const v of Object.keys(ft).map(Number).filter((R) => R > m).sort((R, E) => R - E))
        ft[v - 1] = ft[v], delete ft[v];
      c.length === 0 && cr(null);
    }
  }
  function jt(m, b, v, R = !0, E = !1, C, T, N) {
    var D;
    if (c.length >= k) {
      Xt(`You can attach up to ${k} images.`);
      return;
    }
    Us(), y = !1, f = !1, c.push(m);
    const O = c.length - 1;
    if (T && Array.isArray(T.shapes) && T.shapes.length && (se[O] = Jn(T)), u.push(t.compressImage ? t.compressImage(m) : Promise.resolve(m)), a.push(b), h.push(E && b !== "real-pixel"), p.push(C), R && (Ie = c.length - 1, Ve = null, Se = null), Me(), N && N.geo && Array.isArray(N.geo.rects) && !Xe.has(m) && (Xe.set(m, { geo: N.geo, capture: N.capture }), i && !R && Nl()), R)
      try {
        (D = t.onShotAdded) == null || D.call(t, m, b, Xe.get(m));
      } catch {
      }
  }
  function Vr() {
    return { restore: null, geo: null };
  }
  function Kr(m, b, v) {
    if (m) {
      try {
        const R = gy(document.body);
        R.rects.length && Xe.set(m, { geo: R, capture: v });
      } catch {
      }
      i && Nl();
    }
  }
  let Bs = Promise.resolve(), Qn = 0;
  function Ol(m) {
    Qn++, Bs = m.then(() => {
      Qn--;
    }, () => {
      Qn--;
    });
  }
  function Nl() {
    Ol(new Promise((m) => setTimeout(() => {
      $l().then(m, m);
    }, 0)));
  }
  function Pl(m, b, v) {
    const R = ht.get(m);
    if (R) return R;
    const E = Xe.get(m);
    if (!E) return null;
    const C = yy(E.geo, b, v, E.capture);
    return C && ht.set(m, C), C;
  }
  function zl(m, b) {
    var v;
    c[m] = b, u[m] = t.compressImage ? t.compressImage(b) : Promise.resolve(b), Me();
    try {
      (v = t.onShotReplaced) == null || v.call(t, m, b, a[m]);
    } catch {
    }
  }
  async function $l() {
    const m = ++we;
    for (let b = 0; b < c.length; b++) {
      const v = c[b];
      if (!v) continue;
      if (!i) {
        const C = ae.get(v);
        C && zl(b, C);
        continue;
      }
      if (ae.has(v)) continue;
      let R = $e.get(v);
      if (!R) {
        const C = await by(v, (T, N) => Pl(v, T, N));
        if (!C) continue;
        R = C.url, $e.set(v, R), ae.set(R, v), ht.set(R, C.rects);
      }
      if (m !== we) return;
      const E = c.indexOf(v);
      E >= 0 && zl(E, R);
    }
  }
  const Dl = /* @__PURE__ */ new Set();
  async function Uh(m, b) {
    if (!(Ht || !t.onRetakeSharp)) {
      pt(!0), b.classList.add("kl-loading"), s.style.display = "none";
      try {
        const { restore: v, geo: R } = Vr();
        let E;
        try {
          E = await t.onRetakeSharp(p[m]);
        } finally {
          v == null || v();
        }
        if (E) {
          const { dataUrl: C, quality: T } = er(E);
          Kr(C, R, p[m]), C && (c[m] = C, u[m] = t.compressImage ? t.compressImage(C) : Promise.resolve(C), a[m] = T ?? "real-pixel", h[m] = !1, se[m] && (delete se[m], Dl.add(m), Hr(m)), delete ot[m], delete ft[m], delete _t[m]);
        }
      } catch {
      } finally {
        s.style.display = "", pt(!1), Me();
      }
    }
  }
  function Fl(m) {
    return m.type.startsWith("image/") || /\.(heic|heif|png|jpe?g|gif|webp|bmp|avif|svg)$/i.test(m.name);
  }
  async function qs(m) {
    Us();
    for (const b of m) {
      if (c.length >= k) {
        Xt(`You can attach up to ${k} images.`);
        break;
      }
      if (!Fl(b)) {
        Xt(`"${b.name}" isn't an image — only image files can be attached.`);
        continue;
      }
      if (b.size > S) {
        Xt(`"${b.name}" is too large — images must be under ${Math.round(S / 1024 / 1024)} MB.`);
        continue;
      }
      try {
        jt(await Xc(b));
      } catch {
        Xt(`Couldn't add "${b.name}". Please try a different image.`);
      }
    }
  }
  function Mi() {
    const m = o.getElementById("klavity-files");
    if (!m) return;
    m.innerHTML = "";
    const b = _.filter((v) => rn(v) === "file");
    m.hidden = b.length === 0, _.forEach((v, R) => {
      if (rn(v) !== "file") return;
      const E = document.createElement("div");
      E.className = "kl-file-chip";
      const C = document.createElement("span");
      C.className = "kl-file-ic", C.innerHTML = ee("file-text", { size: 14 });
      const T = document.createElement("span");
      T.className = "kl-file-nm", T.textContent = v.name, T.title = v.name;
      const N = document.createElement("span");
      N.className = "kl-file-sz", N.textContent = v.size < 1024 ? `${v.size} B` : v.size < 1024 * 1024 ? `${Math.round(v.size / 1024)} KB` : `${(v.size / 1024 / 1024).toFixed(1)} MB`;
      const O = document.createElement("button");
      O.type = "button", O.className = "kl-file-rm", O.setAttribute("aria-label", `Remove ${v.name}`), O.title = "Remove", O.innerHTML = ee("x", { size: 11 }), O.addEventListener("click", () => {
        Ul(R);
      }), E.append(C, T, N, O);
      const D = Wi(Fe);
      if (D != null) {
        const F = document.createElement("div");
        F.className = "kl-att-prog";
        const q = document.createElement("i");
        q.style.width = D + "%", F.appendChild(q), E.appendChild(F);
      }
      m.appendChild(E);
    }), ut(), Bh();
  }
  function Bh() {
    var m;
    if (!Ge && !(ze.length === _.length && ze.every((b, v) => b === _[v]))) {
      ze = _.slice();
      try {
        (m = t.onFilesChange) == null || m.call(t, _.slice());
      } catch {
      }
    }
  }
  function Ul(m) {
    const b = _[m] && rn(_[m]) === "video";
    _[m] && _e(_[m]), _.splice(m, 1), Ve != null && (b && Ve === m ? Ve = null : Ve > m && (Ve -= 1)), Mi(), Me();
  }
  function qh(m, b) {
    if (m.kind === "upgrade") {
      if (!m.url) return null;
      const R = document.createElement("a");
      return R.className = "kl-capmsg-cta", R.href = m.url, R.target = "_blank", R.rel = "noopener noreferrer", R.textContent = m.label, R;
    }
    if (!t.onRequestUpgrade) return null;
    const v = document.createElement("button");
    return v.type = "button", v.className = "kl-capmsg-cta kl-capmsg-req", v.textContent = m.label, v.addEventListener("click", async () => {
      if (v.disabled) return;
      const R = v.textContent || m.label;
      v.disabled = !0, v.textContent = "Requesting…";
      let E = !1;
      try {
        E = await t.onRequestUpgrade({ reason: m.reason || "upgrade", context: b });
      } catch {
        E = !1;
      }
      if (E) {
        const C = document.createElement("span");
        C.className = "kl-capmsg-sent", C.innerHTML = `<span class="kl-capmsg-sent-ic">${ee("check")}</span>Request sent to your team`, v.replaceWith(C);
      } else
        v.disabled = !1, v.textContent = R;
    }), v;
  }
  function Wh(m, b) {
    const v = o.getElementById("klavity-capmsg");
    if (!v || !m.overCap) return;
    v.innerHTML = "";
    const R = document.createElement("span");
    if (R.className = "kl-capmsg-t", R.textContent = m.message || "", v.appendChild(R), m.cta) {
      const E = qh(m.cta, b);
      if (E && v.appendChild(E), m.cta.hint) {
        const C = document.createElement("span");
        C.className = "kl-capmsg-hint", C.textContent = m.cta.hint, v.appendChild(C);
      }
    }
    v.hidden = !1;
  }
  function jh() {
    const m = o.getElementById("klavity-capmsg");
    m && (m.hidden = !0, m.innerHTML = "");
  }
  async function Hh(m) {
    Us(), jh();
    for (const b of m) {
      if (Fl(b)) {
        await qs([b]);
        continue;
      }
      if (_.length >= A) {
        Xt(`You can attach up to ${A} files.`);
        break;
      }
      const v = kb(b, { capBytes: $, role: z, upgradeUrl: ne });
      if (v.overCap) {
        Wh(v, {
          page: (typeof location < "u" ? location.href : "") || "",
          fileMeta: { name: b.name, sizeMb: Math.round(b.size / 1024 / 1024 * 10) / 10 }
        });
        continue;
      }
      if (_.reduce((E, C) => E + C.size, 0) + b.size > J) {
        Xt(`Attachments exceed the ${Math.round(J / 1024 / 1024)} MB total limit.`);
        break;
      }
      try {
        const E = b.type || ($a(b) ? fb(b.name) : ""), C = $a(b) && me() || P && fp(b), T = C ? { name: b.name, type: E, size: b.size, dataUrl: "", blob: b } : { name: b.name, type: E, size: b.size, dataUrl: await Xc(b) };
        if (C)
          try {
            Ye.set(T, URL.createObjectURL(b));
          } catch {
          }
        const N = _.push(T) - 1;
        Mi(), rn(_[N]) === "video" && (Ve = N), Me();
      } catch {
        Xt(`Couldn't add "${b.name}". Please try a different file.`);
      }
    }
  }
  function wn() {
    Ge || (Me(), ut(), Jh(), Yh());
  }
  function Yh() {
    var b;
    const m = K.map((v) => v.id || v.dataUrl).join("|");
    if (m !== je) {
      je = m;
      try {
        (b = t.onRecordingsChange) == null || b.call(t, K.slice());
      } catch {
      }
    }
  }
  let Ws = "";
  function Bl() {
    if (qe !== "done" || !he || !he.length || !Je || !Je.id || Ke) return null;
    const m = (b) => {
      const { thumb: v, enhancing: R, ...E } = b;
      return { ...E, ...R ? { pendingEnhance: !0 } : {} };
    };
    return JSON.parse(JSON.stringify({
      recordingId: Je.id,
      items: he.map(m),
      original: wt ? wt.map(m) : null,
      ...De ? { reviewOpen: !0 } : {}
    }));
  }
  let js = !1;
  function Hs() {
    if (Ge || js || !t.onMultiIssuesChange) return;
    const m = Bl(), b = m ? JSON.stringify(m) : "";
    if (b !== Ws) {
      Ws = b;
      try {
        t.onMultiIssuesChange(m);
      } catch {
      }
    }
  }
  function Vh(m) {
    const b = K.find((C) => C.id === m.recordingId);
    if (!b || !Array.isArray(m.items) || !m.items.length || qe !== "idle") return;
    const v = ++xt, R = (C) => {
      const { pendingEnhance: T, ...N } = C;
      return { ...N, thumb: null };
    };
    Je = b, he = m.items.map(R), wt = (m.original && m.original.length ? m.original : m.items).map(R), Tt = !1, Ke = null, Ce = "", qe = "done", js = !0;
    try {
      Jt(), m.reviewOpen && Ys();
    } finally {
      js = !1;
    }
    Ws = JSON.stringify(Bl());
    const E = new Set(m.items.filter((C) => C.pendingEnhance).map((C) => C.id));
    Wl(v, (C) => E.has(C));
  }
  function Jt() {
    var R;
    Hs();
    const m = o.getElementById("klavity-multi-start"), b = o.getElementById("klavity-multi-status");
    if (!m || !b) return;
    const v = qe === "recording" ? "Stop &amp; analyse recording" : qe === "processing" ? "AI is analysing…" : qe === "done" ? "Record another walkthrough" : "Start Recording";
    if (m.innerHTML = `${qe === "processing" ? '<span class="kl-enh-loader"></span>' : ee("monitor", { size: 15 })}<span>${v}</span>`, m.disabled = qe === "processing" || qe === "recording", b.classList.toggle("kl-rec", qe === "recording"), b.classList.toggle("kl-ok", qe === "done"), qe === "recording")
      b.hidden = !1, b.textContent = "Recording screen and microphone…";
    else if (qe === "done" && he) {
      const E = he.length;
      b.hidden = !1, b.innerHTML = `${E} issue${E === 1 ? "" : "s"} identified and ready for review.<button type="button" class="kl-multi-reopen" id="klavity-multi-reopen">Review</button>`, (R = b.querySelector("#klavity-multi-reopen")) == null || R.addEventListener("click", () => Ys());
    } else br ? (b.hidden = !1, b.textContent = br) : (b.hidden = !0, b.textContent = "");
  }
  async function Kh() {
    if (Ht || qe === "processing" || qe === "recording" || !t.onRecord || !t.onSplitRecording) return;
    if (!!!(Je && K.includes(Je)) && K.length >= Q) {
      Xt(`You can attach up to ${Q} recordings.`);
      return;
    }
    const b = ++xt;
    br = "", pt(!0);
    const v = (E) => {
      s.style.display = E === "recording" ? "none" : "", E === "recording" && b === xt && (qe = "recording", Jt());
    };
    let R = null;
    try {
      R = await t.onRecord(v, { purpose: "multi" });
    } catch {
      R = null;
    } finally {
      s.style.display = "", pt(!1);
    }
    if (!(b !== xt || Ge)) {
      if (!R) {
        qe = he ? "done" : "idle", Jt();
        return;
      }
      await ql(R, b);
    }
  }
  function Gh(m) {
    const b = K.find((R) => R.id === m);
    if (!b || !t.onSplitRecording || qe !== "idle") return;
    const v = ++xt;
    qe = "processing", Promise.resolve().then(() => {
      if (v === xt && !Ge) return ql(b, v);
    });
  }
  async function ql(m, b) {
    var T, N;
    br = "";
    for (let O = c.length - 1; O >= 0; O--)
      (N = (T = se[O]) == null ? void 0 : T.shapes) != null && N.length || Il(O);
    const v = K.indexOf(m), R = v >= 0 ? v : Je ? K.indexOf(Je) : -1;
    R >= 0 ? K[R] = m : K.push(m), Se = R >= 0 ? R : K.length - 1, Ve = null, Je = m, he = null, wt = null, ei(), qe = "processing", wn(), Jt();
    let E = null;
    try {
      const O = m.blob || await (await fetch(m.dataUrl)).blob();
      let D = [], F = null;
      try {
        if (m.blob)
          try {
            F = URL.createObjectURL(m.blob);
          } catch {
            F = null;
          }
        D = await lb(F || m.dataUrl, (m.durationMs || 0) / 1e3);
      } catch {
        D = [];
      } finally {
        if (F)
          try {
            URL.revokeObjectURL(F);
          } catch {
          }
      }
      if (b !== xt || Ge) return;
      E = await t.onSplitRecording(O, { text: te.value.trim(), ...D.length ? { frames: D } : {} });
    } catch {
      E = null;
    }
    if (b !== xt || Ge) return;
    const C = (E || []).filter((O) => O && (String(O.title || "").trim() || String(O.description || "").trim()));
    if (!C.length) {
      Je = null, he = null, wt = null, qe = "idle", br = "We couldn't pick out separate issues in this recording — it's attached, so you can describe it and submit it as one report.", Jt();
      return;
    }
    he = C.map((O, D) => ({
      ...O,
      id: `mi${b}_${D}`,
      title: String(O.title || "").trim() || `Issue ${D + 1}`,
      kind: O.kind === "feature" ? "feature" : "bug",
      description: Vc(O),
      selected: !0,
      thumb: null
    })), wt = he.map((O) => ({ ...O })), Tt = !1, Ke = null, Ce = "", qe = "done", Jt(), Ys(), Wl(b);
  }
  async function Wl(m, b = () => !0) {
    const v = Je;
    if (!v || !he) return;
    let R = v.dataUrl, E = null;
    if (v.blob)
      try {
        E = URL.createObjectURL(v.blob), R = E;
      } catch {
      }
    try {
      for (const C of [...he]) {
        if (m !== xt || Ge) return;
        const T = typeof C.startSec == "number" ? C.startSec : 0, N = typeof C.endSec == "number" && C.endSec > T ? C.endSec : T + 2, O = R ? await gp(R, T + Math.min(1, (N - T) / 2)) : null;
        if (m !== xt) return;
        if (O) {
          for (const D of [he, wt]) {
            const F = D == null ? void 0 : D.find((q) => q.id === C.id);
            F && (F.thumb = O);
          }
          Dt();
        }
        b(C.id) && Xh(C.id, O, m);
      }
    } finally {
      if (E)
        try {
          URL.revokeObjectURL(E);
        } catch {
        }
    }
  }
  async function Xh(m, b, v) {
    const R = t.onEnhance, E = he == null ? void 0 : he.find((W) => W.id === m);
    if (!R || !E) return;
    const C = (W) => String(W || "").trim().toLowerCase().replace(/\s+/g, " "), T = C(E.narration), N = !!T && (he || []).some((W) => {
      const Y = W.id === m ? "" : C(W.narration);
      return !!Y && (Y === T || Y.includes(T) || T.includes(Y));
    }), O = [E.title, E.actualResult, E.expectedResult ? `Expected: ${E.expectedResult}` : ""].map((W) => String(W || "").trim()).filter(Boolean).join(`
`), D = !N && String(E.narration || "").trim() || O || E.title, F = (W) => {
      for (const Y of [he, wt]) {
        const j = Y == null ? void 0 : Y.find((re) => re.id === m);
        j && (j.enhancing = W);
      }
    };
    F(!0), Dt();
    let q = null;
    try {
      q = await R(D, { images: b ? 1 : 0, ...b ? { shot: b } : {} });
    } catch {
      q = null;
    }
    if (v !== xt || Ge) return;
    F(!1);
    const G = C(q == null ? void 0 : q.summary);
    if (G && (he || []).some((W) => W.id !== m && C(W.title) === G) && (q = null), q)
      for (const W of [he, wt]) {
        const Y = W == null ? void 0 : W.find((j) => j.id === m);
        !Y || W === he && Y.edited || (Y.title = String(q.summary || "").trim() || Y.title, Y.actualResult = q.actualResult || "", Y.expectedResult = q.expectedResult || "", Y.stepsToReproduce = Array.isArray(q.stepsToReproduce) ? q.stepsToReproduce : [], q.suggestedSeverity && (Y.suggestedSeverity = q.suggestedSeverity), q.suggestedPriority && (Y.suggestedPriority = q.suggestedPriority), Y.description = Vc(Y));
      }
    Dt();
  }
  function Ys() {
    if (!he || Ge) return;
    const m = o.getElementById("klavity-side");
    De || (De = document.createElement("div"), De.className = "kl-mr", De.id = "klavity-mr", De.setAttribute("role", "dialog"), De.setAttribute("aria-label", "AI Analysis Complete"), (m || ce).appendChild(De)), m && (m.scrollTop = 0, m.classList.add("kl-mr-open")), Dt();
  }
  function ei() {
    var m;
    Ue = null, st = null, De == null || De.remove(), De = null, (m = o.getElementById("klavity-side")) == null || m.classList.remove("kl-mr-open"), Hs();
  }
  function Jh() {
    !Je || K.includes(Je) || (xt++, Je = null, he = null, wt = null, Tt = !1, qe = "idle", br = "", ei(), Jt());
  }
  function Zh(m) {
    if (!Je) return;
    const b = K.indexOf(Je);
    if (b < 0) return;
    (Se !== b || !o.querySelector(".kl-hero-video")) && (Se = b, Ve = null, Me());
    const v = o.querySelector(".kl-hero-video");
    if (!v) return;
    const R = () => {
      try {
        v.currentTime = Math.max(0, m);
        const E = v.play();
        E && typeof E.catch == "function" && E.catch(() => {
        });
      } catch {
      }
    };
    v.readyState >= 1 ? R() : v.addEventListener("loadedmetadata", R, { once: !0 });
  }
  function jl() {
    if (Tt && !Ke && typeof window.confirm == "function") {
      let m = !0;
      try {
        m = window.confirm("Leave this review? Your ticket selections and edits will be discarded.");
      } catch {
        m = !0;
      }
      if (!m) return !1;
    }
    return wt && (he = wt.map((m) => ({ ...m }))), Tt = !1, !0;
  }
  function Qh(m) {
    return sb(m.description, m.title);
  }
  function Dt() {
    if (Hs(), !De || !he) return;
    if (Ke) {
      nf();
      return;
    }
    const m = he, b = m.filter((T) => T.selected), v = m.length > 0 && b.length === m.length, R = m.length, E = b.length, C = m.map((T) => {
      const N = za(T.startSec, T.endSec), O = nb(T.suggestedPriority), D = typeof T.confidence == "number" && isFinite(T.confidence) ? Math.round(T.confidence * 100) : null, F = T.kind === "feature";
      return `<div class="kl-mr-card${T.selected ? "" : " kl-off"}" data-id="${Le(T.id)}"><input type="checkbox" class="kl-mr-cb" ${T.selected ? "checked" : ""} aria-label="${T.selected ? "Deselect" : "Select"} ${Le(T.title)}"><div class="kl-mr-thumb">${T.thumb ? `<img src="${Le(T.thumb)}" alt="">` : ee("play", { size: 18 })}</div><div class="kl-mr-main"><div class="kl-mr-row"><p class="kl-mr-t">${Le(T.title)}</p><button type="button" class="kl-mr-edit" aria-label="Edit ${Le(T.title)}">${ee("pencil", { size: 15 })}</button></div><div class="kl-mr-badges"><span class="${F ? "kl-mr-feat" : "kl-mr-bug"}">${ee(F ? "lightbulb" : "bug", { size: 10 })}${F ? "Feature" : "Bug"}</span>${O ? `<span class="kl-mr-p${O === "High" ? 1 : O === "Medium" ? 2 : 3}">${O}</span>` : ""}${D != null && D < 85 ? `<span class="kl-mr-conf">${D}% · review</span>` : ""}${T.possibleDuplicate ? '<span class="kl-mr-dup">Possible duplicate</span>' : ""}${T.enhancing ? '<span class="kl-mr-enh"><span class="kl-enh-loader"></span>Enhancing…</span>' : ""}</div><p class="kl-mr-d">${Le(Qh(T))}</p>${N ? `<button type="button" class="kl-mr-ts" title="Open recording at this timestamp">${ee("clock", { size: 11 })} ${Le(N)}</button>` : ""}</div></div>`;
    }).join("");
    De.innerHTML = `<div class="kl-mr-head"><button type="button" class="kl-mr-icon" id="kl-mr-back" aria-label="Back to new report">${ee("chevron-left", { size: 20 })}</button><p class="kl-mr-title">AI Analysis Complete</p><button type="button" class="kl-mr-icon kl-mr-x" id="kl-mr-close" aria-label="Close">${ee("x", { size: 18 })}</button></div><div class="kl-mr-body"><div class="kl-mr-inner"><div class="kl-mr-banner"><span class="kl-mr-ok">${ee("check", { size: 14 })}</span><div><p class="kl-mr-b1">We've identified ${R} report${R === 1 ? "" : "s"} from your recording</p><p class="kl-mr-b2">Review, select and submit the tickets you want to create.</p></div></div><div class="kl-mr-counts"><p>${R} report${R === 1 ? "" : "s"} detected</p><p class="kl-mr-sel">${E} selected</p></div><label class="kl-mr-all"><input type="checkbox" id="kl-mr-all" ${v ? "checked" : ""} aria-label="${v ? "Deselect all tickets" : "Select all tickets"}"><span>Select all</span><span class="kl-mr-kept">Recording and transcript preserved</span></label><div class="kl-mr-list">${C}</div></div></div><div class="kl-mr-foot"><p>${E} of ${R} tickets selected</p>${Ce ? `<p class="kl-mr-err" role="alert">${Le(Ce)}</p>` : ""}<button type="button" class="kl-mr-submit" id="kl-mr-submit" ${E === 0 || le ? "disabled" : ""}>${le ? '<span class="kl-enh-loader"></span> Creating tickets…' : `Submit ${E} ${E === 1 ? "Ticket" : "Tickets"}`}</button></div>` + (Ue && st ? ef() : ""), tf();
  }
  function ef() {
    const m = st, b = (v, R) => `<div class="kl-mr-seg" style="grid-template-columns:repeat(${R.length},1fr)">${R.map(([E, C, T]) => `<button type="button" class="${v}${(v === "kl-mr-kind" ? m.kind : m.priority) === E ? " kl-on" : ""}" data-v="${E}">${T}${C}</button>`).join("")}</div>`;
    return `<div class="kl-mr-layer" id="kl-mr-editor"><div class="kl-mr-dlg" role="dialog" aria-label="Edit generated ticket"><div class="kl-mr-dlg-h"><div><h3>Edit generated ticket</h3><p>Update the AI-generated details before submission.</p></div><button type="button" class="kl-mr-icon kl-mr-x" id="kl-mr-ed-x" aria-label="Close editor">${ee("x", { size: 15 })}</button></div><label class="kl-mr-f"><span>Ticket title</span><input type="text" class="kl-mr-in" id="kl-mr-ed-title" maxlength="160" value="${Le(m.title)}"></label><div class="kl-mr-f"><span>Type</span>${b("kl-mr-kind", [["bug", "Bug", ee("bug", { size: 13 })], ["feature", "Feature", ee("lightbulb", { size: 13 })]])}</div><div class="kl-mr-f"><span>Priority</span>${b("kl-mr-pri", Pa.map((v) => [v.priority, v.label, ""]))}</div><label class="kl-mr-f"><span>Description</span><textarea class="kl-mr-ta" id="kl-mr-ed-desc">${Le(m.description)}</textarea></label><label class="kl-mr-f"><span>Recording timestamp</span><input type="text" class="kl-mr-in" id="kl-mr-ed-ts" placeholder="0:42–1:10" value="${Le(m.ts)}"></label><div class="kl-mr-dlg-f"><button type="button" class="kl-mr-btn kl-danger" id="kl-mr-ed-rm">${ee("trash-2", { size: 13 })} Remove</button><button type="button" class="kl-mr-btn kl-ghost" id="kl-mr-ed-cancel">Cancel</button><button type="button" class="kl-mr-btn kl-primary" id="kl-mr-ed-save" ${m.title.trim() && m.description.trim() ? "" : "disabled"}>Save changes</button></div></div></div>`;
  }
  function tf() {
    var b, v, R, E;
    if (!De || !he) return;
    const m = (C) => De.querySelector(C);
    (b = m("#kl-mr-back")) == null || b.addEventListener("click", () => {
      le || !jl() || (ei(), Jt());
    }), (v = m("#kl-mr-close")) == null || v.addEventListener("click", () => {
      le || !jl() || (ei(), kr());
    }), (R = m("#kl-mr-all")) == null || R.addEventListener("change", (C) => {
      const T = C.target.checked;
      he.forEach((N) => {
        N.selected = T;
      }), Tt = !0, Dt();
    }), (E = m("#kl-mr-submit")) == null || E.addEventListener("click", () => {
      sf();
    }), De.querySelectorAll(".kl-mr-card").forEach((C) => {
      var N, O, D;
      const T = he.find((F) => F.id === C.dataset.id);
      T && ((N = C.querySelector(".kl-mr-cb")) == null || N.addEventListener("change", (F) => {
        T.selected = F.target.checked, Tt = !0, Dt();
      }), (O = C.querySelector(".kl-mr-edit")) == null || O.addEventListener("click", () => {
        var F;
        Ue = T.id, st = { title: T.title, kind: T.kind === "feature" ? "feature" : "bug", priority: String(T.suggestedPriority || "").toUpperCase(), description: T.description, ts: za(T.startSec, T.endSec) }, Dt(), (F = De == null ? void 0 : De.querySelector("#kl-mr-ed-title")) == null || F.focus();
      }), (D = C.querySelector(".kl-mr-ts")) == null || D.addEventListener("click", () => Zh(typeof T.startSec == "number" ? T.startSec : 0)));
    }), Ue && st && rf();
  }
  function rf() {
    var C, T, N, O, D, F;
    const m = st, b = (q) => De.querySelector(q), v = b("#kl-mr-ed-save"), R = () => {
      v && (v.disabled = !(m.title.trim() && m.description.trim()));
    }, E = () => {
      Ue = null, st = null, Dt();
    };
    (C = b("#kl-mr-ed-title")) == null || C.addEventListener("input", (q) => {
      m.title = q.target.value, R();
    }), (T = b("#kl-mr-ed-desc")) == null || T.addEventListener("input", (q) => {
      m.description = q.target.value, R();
    }), (N = b("#kl-mr-ed-ts")) == null || N.addEventListener("input", (q) => {
      m.ts = q.target.value;
    }), De.querySelectorAll(".kl-mr-kind,.kl-mr-pri").forEach((q) => q.addEventListener("click", () => {
      q.classList.contains("kl-mr-kind") ? m.kind = q.dataset.v === "feature" ? "feature" : "bug" : m.priority = q.dataset.v || "";
      const G = q.classList.contains("kl-mr-kind") ? ".kl-mr-kind" : ".kl-mr-pri";
      De.querySelectorAll(G).forEach((W) => W.classList.toggle("kl-on", W === q));
    })), (O = b("#kl-mr-ed-x")) == null || O.addEventListener("click", E), (D = b("#kl-mr-ed-cancel")) == null || D.addEventListener("click", E), (F = b("#kl-mr-ed-rm")) == null || F.addEventListener("click", () => {
      if (he = he.filter((q) => q.id !== Ue), Tt = !0, Ue = null, st = null, !he.length) {
        he = null, qe = "idle", ei(), Jt();
        return;
      }
      Dt(), Jt();
    }), v == null || v.addEventListener("click", () => {
      const q = he.find((Y) => Y.id === Ue);
      if (!q || !m.title.trim() || !m.description.trim()) return;
      q.title = m.title.trim(), q.edited = !0, q.kind = m.kind, q.description = m.description.trim();
      const G = Pa.find((Y) => Y.priority === m.priority);
      G && (q.suggestedPriority = G.priority, q.suggestedSeverity = G.severity);
      const W = ib(m.ts);
      q.startSec = W.startSec, q.endSec = W.endSec, Tt = !0, Ue = null, st = null, Dt();
    });
  }
  function nf() {
    var R, E;
    if (!De || !Ke) return;
    const m = Ke.refs.length, b = Ke.refs.filter((C) => C.key).map((C) => {
      const T = wo(C.url), N = Le(vo(C.key, C.url));
      return T ? `<a href="${Le(T)}" target="_blank" rel="noopener">${N}</a>` : `<span>${N}</span>`;
    }).join("");
    De.innerHTML = `<div class="kl-mr-head"><p class="kl-mr-title" style="padding-left:6px">Tickets created</p><button type="button" class="kl-mr-icon kl-mr-x" id="kl-mr-close" aria-label="Close">${ee("x", { size: 18 })}</button></div><div class="kl-mr-done"><span class="kl-mr-done-ic">${ee("check", { size: 25 })}</span><h3>${m} ticket${m === 1 ? "" : "s"} created</h3><p>${Le(n.thankYou || "Your AI-generated reports have been filed.")}</p>${Ke.failed ? `<p role="alert">${Ke.failed} ticket${Ke.failed === 1 ? "" : "s"} couldn't be created — please report ${Ke.failed === 1 ? "it" : "them"} again.</p>` : ""}${b ? `<div class="kl-mr-keys">${b}</div>` : ""}<button type="button" class="kl-mr-btn kl-primary" id="kl-mr-done">Done</button></div>`;
    const v = () => kr({ reason: "submitted" });
    (R = De.querySelector("#kl-mr-close")) == null || R.addEventListener("click", v), (E = De.querySelector("#kl-mr-done")) == null || E.addEventListener("click", v);
  }
  async function sf() {
    var N;
    if (!he || !Je || le) return;
    const m = he.filter((O) => O.selected).map((O) => ({ ...O, title: O.title.trim(), description: O.description.trim() }));
    if (!m.length) return;
    const b = rc(), v = n.submitTargetToggle !== !1 ? { feedbackTarget: Gs } : {}, R = (O) => O.kind === "feature" ? "feature" : "bug", E = (O) => ({
      ...O.suggestedSeverity ? { suggestedSeverity: O.suggestedSeverity } : {},
      ...O.suggestedPriority ? { suggestedPriority: O.suggestedPriority } : {}
    }), C = m[0], T = m.slice(1);
    le = !0, Ce = "", Dt();
    try {
      Qn && await Bs;
      const O = await Promise.all(u.slice()), D = Je, F = {
        type: R(C),
        ...de ? { kind: R(C) } : {},
        title: C.title,
        description: Kc(C, { primary: !0, reporterNote: te.value.trim() }),
        screenshots: O.length ? O : C.thumb ? [C.thumb] : [],
        ..._.length ? { files: _.slice() } : {},
        recordings: [D, ...K.filter((j) => j !== D)],
        ...O.length ? { annotations: et() } : {},
        reporterEmail: b.email,
        createContact: b.createContact,
        ...v,
        ...E(C),
        ...t.consoleAttachToggle ? { attachConsole: !!((N = o.getElementById("klavity-conlog-cb")) != null && N.checked) } : {}
      }, q = (j, re) => ({
        type: R(j),
        ...de ? { kind: R(j) } : {},
        title: j.title,
        description: Kc(j, { primary: !1, videoTitle: C.title, videoKey: re }),
        screenshots: j.thumb ? [j.thumb] : [],
        recordings: [D],
        reporterEmail: b.email,
        createContact: !1,
        ...v,
        ...E(j)
      });
      if (t.backgroundUpload) {
        const j = t.onSubmit;
        j(F), (async () => {
          for (const re of T)
            try {
              await j(q(re));
            } catch (ve) {
              try {
                console.error("[Klavity] multi-issue ticket failed:", ve);
              } catch {
              }
            }
        })(), kr({ immediate: !0, reason: "submitted" });
        return;
      }
      const G = await t.onSubmit(F), W = [{ key: G.issueKey, url: G.issueUrl }];
      let Y = 0;
      for (const j of T)
        try {
          const re = await t.onSubmit(q(j, G.issueKey || void 0));
          W.push({ key: re.issueKey, url: re.issueUrl });
        } catch (re) {
          Y++;
          try {
            console.error("[Klavity] multi-issue ticket failed:", re);
          } catch {
          }
        }
      if (Ge) return;
      le = !1, Ke = { refs: W, failed: Y }, Tt = !1, Dt();
    } catch (O) {
      try {
        console.error("[Klavity] multi-issue submit failed:", O);
      } catch {
      }
      if (Ge) return;
      le = !1, Ce = n.debug ? `Couldn't create the tickets — ${(O == null ? void 0 : O.message) || "Unknown error"}` : "Couldn't create the tickets. Please check your connection and try again.", Dt();
    }
  }
  let Gr = null, Vs = null, Xr = null;
  function kr(m) {
    var R;
    if (Ge) return;
    Ge = !0;
    for (const E of bn.splice(0))
      try {
        E();
      } catch {
      }
    xt++;
    for (const E of _) _e(E);
    for (const E of K)
      if (E._previewUrl)
        try {
          URL.revokeObjectURL(E._previewUrl);
        } catch {
        }
    if (Lr) {
      try {
        URL.revokeObjectURL(Lr);
      } catch {
      }
      Lr = null;
    }
    Gr == null || Gr(), Lt && (clearTimeout(Lt), Lt = null), document.removeEventListener("keydown", Jr, { capture: !0 }), document.removeEventListener("paste", Yl);
    try {
      (R = t.onClose) == null || R.call(t, m == null ? void 0 : m.reason);
    } catch {
    }
    const b = o.querySelector(".klavity-modal");
    if (m != null && m.immediate || !b) {
      it(s);
      return;
    }
    b.classList.add("kl-closing");
    const v = () => it(s);
    b.addEventListener("animationend", v, { once: !0 }), setTimeout(v, 700);
  }
  function Hl(m, b) {
    if (Lt || Ge) return;
    const v = document.createElement("div");
    v.className = "klavity-toast-progress", v.style.animationDuration = b + "ms", m.appendChild(v);
    let R = b, E = Date.now();
    const C = () => {
      E = Date.now(), Lt = setTimeout(() => {
        kr();
      }, R);
    }, T = () => {
      Lt && (clearTimeout(Lt), Lt = null, R = Math.max(0, R - (Date.now() - E)), v.style.animationPlayState = "paused");
    }, N = () => {
      Lt || m.classList.contains("kl-closing") || (v.style.animationPlayState = "running", C());
    };
    m.addEventListener("mouseenter", T), m.addEventListener("mouseleave", N), m.addEventListener("focusin", T), m.addEventListener("focusout", (O) => {
      m.contains(O.relatedTarget) || N();
    }), C();
  }
  function Jr(m) {
    var b;
    if (Ai) {
      m.key === "Escape" ? (m.stopPropagation(), Ai()) : (m.key === "s" || m.key === "S") && m.stopPropagation();
      return;
    }
    if (m.key === "Escape") {
      m.stopPropagation(), Js();
      return;
    }
    if ((m.key === "s" || m.key === "S") && !m.metaKey && !m.ctrlKey && !m.altKey) {
      const v = typeof m.composedPath == "function" && m.composedPath()[0] || m.target;
      if (v && (v.tagName === "INPUT" || v.tagName === "TEXTAREA" || v.tagName === "SELECT" || v.isContentEditable || ((b = v.getAttribute) == null ? void 0 : b.call(v, "contenteditable")) === "true") || o.querySelector(".kl-edtb")) return;
      const R = o.getElementById("klavity-submit");
      R && !R.disabled && (m.preventDefault(), m.stopPropagation(), R.click());
    }
  }
  document.addEventListener("keydown", Jr, { capture: !0 });
  const Yl = (m) => {
    if (!m.clipboardData) return;
    const b = Array.from(m.clipboardData.items).filter((v) => v.type.startsWith("image/")).map((v) => v.getAsFile()).filter((v) => !!v);
    b.length && qs(b);
  };
  document.addEventListener("paste", Yl);
  const Ks = () => {
    const m = ce.querySelector("#klavity-desc");
    m && (m.placeholder = ye === "feature" ? "Describe the feature you'd like..." : ye === "bug" ? "Describe the bug..." : "Describe the issue...");
  };
  if (de) {
    const m = Array.from(ce.querySelectorAll(".kl-type-chip"));
    m.forEach((b) => {
      b.addEventListener("click", () => {
        ye = b.getAttribute("data-kind") || "bug", m.forEach((v) => {
          const R = v === b;
          v.classList.toggle("active", R), v.setAttribute("aria-checked", R ? "true" : "false");
        }), Ks();
      });
    });
  } else {
    const m = ce.querySelector(".kl-toggle-bug"), b = ce.querySelector(".kl-toggle-feat");
    m.addEventListener("click", () => {
      ye = "bug", m.classList.add("active"), b.classList.remove("active"), Ks();
    }), b.addEventListener("click", () => {
      ye = "feature", b.classList.add("active"), m.classList.remove("active"), Ks();
    });
  }
  let Gs = "project";
  {
    const m = ce.querySelector("#klavity-target");
    if (m) {
      const b = Array.from(m.querySelectorAll(".kl-tgt-opt"));
      for (const v of b)
        v.addEventListener("click", () => {
          Gs = v.dataset.target === "klavity" ? "klavity" : "project";
          for (const E of b) {
            const C = E === v;
            E.classList.toggle("on", C), E.setAttribute("aria-checked", C ? "true" : "false");
          }
        });
    }
  }
  const te = ce.querySelector("#klavity-desc");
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
      const E = m();
      if (!E || !E.rangeCount) return -1;
      try {
        const C = E.getRangeAt(0);
        if (!te.contains(C.endContainer)) return -1;
        const T = C.cloneRange();
        return T.selectNodeContents(te), T.setEnd(C.endContainer, C.endOffset), ko(T.cloneContents()).length;
      } catch {
        return -1;
      }
    }, v = (E) => {
      const C = m();
      if (C)
        try {
          const T = document.createRange(), N = document.createTreeWalker(te, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
          let O, D = E, F = !1;
          for (; O = N.nextNode(); ) {
            if (O.nodeName === "BR") {
              if (D === 0) {
                T.setStartBefore(O), F = !0;
                break;
              }
              D -= 1;
              continue;
            }
            if (O.nodeType === 3) {
              const q = (O.textContent || "").length;
              if (D <= q) {
                T.setStart(O, D), F = !0;
                break;
              }
              D -= q;
            }
          }
          F ? T.collapse(!0) : (T.selectNodeContents(te), T.collapse(!1)), C.removeAllRanges(), C.addRange(T);
        } catch {
        }
    }, R = () => {
      const E = b(), C = ko(te).replace(/\n$/, "");
      te.innerHTML = C ? Yc(C) : "", E >= 0 && v(E);
    };
    te.addEventListener("input", R), Object.defineProperty(te, "value", {
      configurable: !0,
      get() {
        return ko(te);
      },
      set(E) {
        const C = String(E ?? "").replace(/\n$/, "");
        te.innerHTML = C ? Yc(C) : "";
      }
    }), Object.defineProperty(te, "disabled", {
      configurable: !0,
      get() {
        return te.getAttribute("contenteditable") === "false";
      },
      set(E) {
        te.setAttribute("contenteditable", E ? "false" : "true"), te.classList.toggle("kl-desc-disabled", !!E);
      }
    }), Object.defineProperty(te, "placeholder", {
      configurable: !0,
      get() {
        return te.getAttribute("data-ph") || "";
      },
      set(E) {
        te.setAttribute("data-ph", String(E ?? ""));
      }
    });
  }
  const vr = ce.querySelector("#klavity-submit"), be = ce.querySelector("#klavity-remail");
  let Rr = "", ti = !1;
  be && t.prefillEmail && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t.prefillEmail) && (be.value = t.prefillEmail), be && be.value.trim() && (Rr = be.value.trim().toLowerCase());
  const Vl = ce.querySelector("#klavity-desc-hint"), of = () => !t.requireEmail || !!be && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(be.value.trim()), Xs = () => {
    var m;
    return c.length > 0 || Gn || _.length > 0 || K.length > 0 || te.value.trim().length > 0 || (((m = ce.querySelector("#klavity-title")) == null ? void 0 : m.value.trim().length) ?? 0) > 0;
  };
  let Ri = null, Ai = null;
  const Js = () => {
    var R, E, C;
    if (!Xs()) {
      kr();
      return;
    }
    if (Ri) return;
    const m = document.createElement("div");
    Ri = m, m.setAttribute("role", "alertdialog"), m.setAttribute("aria-modal", "true"), m.setAttribute("aria-labelledby", "kl-cc-title"), m.style.cssText = "position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(12,10,8,.55);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)", m.innerHTML = '<div style="max-width:340px;background:var(--kl-bg,#1c1712);color:var(--kl-fg,#f5f3ee);border:1px solid var(--kl-border,#574f45);border-radius:14px;padding:20px 20px 16px;box-shadow:0 18px 48px rgba(0,0,0,.45);font-family:var(--kl-font,system-ui,sans-serif)"><div id="kl-cc-title" style="font-size:15px;font-weight:600;margin-bottom:6px">Discard this capture?</div><div style="font-size:13px;opacity:.8;line-height:1.45;margin-bottom:16px">Your screenshot and any annotations, recording or attached files will be lost.</div><div style="display:flex;gap:8px;justify-content:flex-end"><button id="kl-cc-keep" style="padding:8px 14px;border-radius:9px;border:1px solid var(--kl-border,#574f45);background:transparent;color:inherit;font-size:13px;font-weight:600;cursor:pointer">Keep editing</button><button id="kl-cc-discard" style="padding:8px 14px;border-radius:9px;border:none;background:#c0392b;color:#fff;font-size:13px;font-weight:600;cursor:pointer">Discard</button></div></div>';
    const b = () => {
      it(m), Ri === m && (Ri = null, Ai = null);
    };
    Ai = b, m.addEventListener("click", (T) => {
      T.target === m && b();
    }), (R = m.querySelector("#kl-cc-keep")) == null || R.addEventListener("click", b), (E = m.querySelector("#kl-cc-discard")) == null || E.addEventListener("click", () => {
      b(), kr({ reason: "discard" });
    }), (o.querySelector(".klavity-modal") || Yr).appendChild(m);
    try {
      (C = m.querySelector("#kl-cc-keep")) == null || C.focus();
    } catch {
    }
  }, af = () => {
  };
  let ri = !1;
  const ut = () => {
    if (ri) {
      vr.disabled = !0;
      return;
    }
    const m = te.value.trim() === "";
    vr.disabled = m && !Xs() || !of(), Vl && (Vl.hidden = !(m && Xs()));
  };
  if (te.addEventListener("input", af), te.addEventListener("input", ut), be == null || be.addEventListener("input", ut), t.onDescriptionChange) {
    const m = t.onDescriptionChange;
    let b = null;
    const v = () => {
      b && (clearTimeout(b), b = null);
      try {
        m(te.value);
      } catch {
      }
    };
    te.addEventListener("input", () => {
      b && clearTimeout(b), b = setTimeout(v, 600);
    }), te.addEventListener("blur", v), te.addEventListener("change", v), kn(v);
  }
  const ni = ce.querySelector("#klavity-title");
  if (ni && t.onTitleChange) {
    const m = t.onTitleChange;
    let b = null;
    const v = () => {
      b && (clearTimeout(b), b = null);
      try {
        m(ni.value);
      } catch {
      }
    };
    ni.addEventListener("input", () => {
      b && clearTimeout(b), b = setTimeout(v, 600);
    }), ni.addEventListener("blur", v), ni.addEventListener("change", v), kn(v);
  }
  const Zr = ce.querySelector("#klavity-remail-sugg"), Zs = ce.querySelector("#klavity-remail-matches"), Kl = ce.querySelector("#klavity-remail-sugg-hint"), Ar = ce.querySelector("#klavity-remail-addcontact"), Gl = ce.querySelector(".klavity-remail-sugg-em"), Xl = ce.querySelector(".klavity-remail-sugg-check");
  let Zt = !1, xn = "", Ti = [], Qs = "", eo = !1, Jl = 0;
  const Zl = (m) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m), lf = (m) => {
    var R, E;
    const b = (m.name || m.email).trim(), v = b.split(/[\s._-]+/).filter(Boolean);
    return ((((R = v[0]) == null ? void 0 : R[0]) || "") + (((E = v[1]) == null ? void 0 : E[0]) || "")).toUpperCase() || b.slice(0, 1).toUpperCase();
  }, cf = (m) => {
    let b = 0;
    for (let v = 0; v < m.length; v++) b = b * 31 + m.charCodeAt(v) >>> 0;
    return `hsl(${b % 360} 58% 42%)`;
  };
  async function Ql(m) {
    if (!t.onLookupPeople) {
      Ti = [], Qs = m, eo = !0;
      return;
    }
    const b = ++Jl;
    try {
      const v = await t.onLookupPeople(m);
      if (b !== Jl) return;
      Ti = Array.isArray(v) ? v : [];
    } catch {
      Ti = [];
    }
    Qs = m, eo = !0, Tr();
  }
  function Tr() {
    if (!Zr || !be) return;
    const m = be.value.trim(), b = m.toLowerCase();
    Zt && b !== xn && (Zt = !1, xn = "");
    const v = ti ? Ti.filter((T) => !b || T.email.toLowerCase().includes(b)) : [], R = v.some((T) => T.email.toLowerCase() === b), E = ti && Zl(m) && !R;
    Zs && (Zs.innerHTML = v.map((T) => `
        <button type="button" class="klavity-remail-person" role="option" data-email="${Le(T.email)}">
          <span class="klavity-remail-av" style="background:${Le(cf(T.email))}">${Le(lf(T))}</span>
          <span class="klavity-remail-who">${T.name ? `${Le(T.name)} <i>(${Le(T.email)})</i>` : Le(T.email)}</span>
        </button>`).join(""), Zs.querySelectorAll(".klavity-remail-person").forEach((T) => {
      T.addEventListener("click", () => {
        var N;
        be.value = T.getAttribute("data-email") || "", Zt = !1, xn = "", Rr = be.value.trim().toLowerCase(), (N = t.onRememberEmail) == null || N.call(t, Rr), Tr(), ut();
      });
    }));
    const C = be.parentElement;
    C && C.classList.contains("klavity-remail-wrap") && C.classList.toggle("is-open", !!(v.length || E)), be.setAttribute("aria-expanded", v.length || E ? "true" : "false"), Ar && (Ar.hidden = !E), Kl && (Kl.hidden = !E), Zr.hidden = !(v.length || E), Gl && (Gl.textContent = m), Xl && (Xl.hidden = !Zt), Ar == null || Ar.setAttribute("aria-selected", Zt ? "true" : "false");
  }
  Ar == null || Ar.addEventListener("click", () => {
    var b;
    const m = (be == null ? void 0 : be.value.trim()) || "";
    Zl(m) && (Zt = !Zt, xn = Zt ? m.toLowerCase() : "", Rr = Zt ? m.toLowerCase() : "", Rr && ((b = t.onRememberEmail) == null || b.call(t, Rr)), Tr(), ut());
  });
  function uf() {
    if (!be || t.requireEmail) return;
    const m = be.value.trim();
    m && m.toLowerCase() !== Rr && (be.value = "", Zt = !1, xn = "", Rr = "", Tr(), ut());
  }
  function ec() {
    setTimeout(() => {
      var R;
      const b = ce.getRootNode().activeElement;
      b === be || Zr && b && Zr.contains(b) || (ti = !1, be && !be.value.trim() && ((R = t.onRememberEmail) == null || R.call(t, "")), uf(), Tr());
    }, 0);
  }
  be == null || be.addEventListener("blur", ec), Zr == null || Zr.addEventListener("focusout", ec);
  let to = null;
  if (be == null || be.addEventListener("focus", () => {
    ti = !0, Tr(), eo || Ql("");
  }), be == null || be.addEventListener("input", () => {
    ti = !0, Tr();
    const m = be.value.trim().toLowerCase();
    m !== Qs && (to && clearTimeout(to), to = setTimeout(() => {
      Ql(m);
    }, 180));
  }), Tr(), t.onEnhance) {
    const m = t.onEnhance, b = ce.querySelector("#klavity-enhance"), v = ce.querySelector("#klavity-enhance-undo"), R = ce.querySelector("#klavity-enhance-regen"), E = ce.querySelector("#klavity-enhance-spin");
    let C = 0, T = null;
    const N = () => c[Ie] || c[0] || "", O = () => {
      const F = N();
      if (!F) return "";
      const q = Ie >= 0 && Ie < c.length ? Ie : 0, G = se[q] ?? (q === 0 ? se[0] : null);
      if (!G || !Array.isArray(G.shapes) || !G.shapes.length) return F;
      const W = o.getElementById("klavity-hero-stage"), Y = W == null ? void 0 : W.querySelector("canvas");
      if (Y && Ie === q && Y.width > 1 && Y.height > 1) {
        const j = Y._klvAnnotator, re = (j == null ? void 0 : j.selected) ?? null;
        j && re && (j.selected = null, j.redraw());
        try {
          const ve = Y.toDataURL("image/png");
          if (ve && ve.length > 64) return ve;
        } catch {
        } finally {
          j && re && (j.selected = re, j.redraw());
        }
      }
      return null;
    }, D = async () => {
      if (Ht) return;
      const F = ++C;
      b && (b.disabled = !0), E && (E.hidden = !1), Xr == null || Xr(!0);
      try {
        if (Vs && await Vs(), F !== C) return;
        const q = te.value.trim();
        T = te.value;
        const G = pe ? { selector: pe.selector, text: pe.text } : null, W = Ie >= 0 && Ie < c.length ? Ie : 0, Y = se[W] ?? (W === 0 ? se[0] : null), j = Hg(Y == null ? void 0 : Y.shapes), re = N();
        let ve = O();
        ve === null && (ve = await Yg(re, Y.shapes, Y.w, Y.h));
        const Ae = await m(q, {
          images: c.length,
          shot: ve,
          annotations: Y,
          annotationTexts: j,
          picked: G
        });
        if (F !== C || !Ae) return;
        te.value = yp(Ae), te.dispatchEvent(new Event("input", { bubbles: !0 })), lr = Ae.suggestedSeverity || null, jr = Ae.suggestedPriority || null, te.classList.add("kl-just-enhanced"), setTimeout(() => te.classList.remove("kl-just-enhanced"), 700), v && (v.hidden = !1), R && (R.hidden = !1), ut();
      } catch {
      } finally {
        F === C && (b && (b.disabled = !1), E && (E.hidden = !0), Xr == null || Xr(!1));
      }
    };
    b == null || b.addEventListener("click", () => {
      D();
    }), R == null || R.addEventListener("click", () => {
      D();
    }), v == null || v.addEventListener("click", () => {
      T !== null && (te.value = T, te.dispatchEvent(new Event("input", { bubbles: !0 })), ut()), T = null, lr = null, jr = null, v && (v.hidden = !0), R && (R.hidden = !0);
    });
  }
  if (t.onCheckKnown) {
    const m = ce.querySelector("#klavity-known"), b = t.onCheckKnown;
    let v = null, R = 0, E = "";
    const C = () => {
      m && (m.hidden = !0, m.textContent = "");
    }, T = (O) => {
      var F;
      if (!m) return;
      const D = O.headline ? Le(O.headline) : "Already reported";
      m.innerHTML = `<span class="kl-known-ic">${ee("check-circle", { size: 15 })}</span><div class="kl-known-body"><span class="kl-known-title">${D}</span> — status: <span class="kl-known-status">${Le(O.statusLabel)}</span>. We're already tracking "${Le(O.title)}". Add your note and submit anyway — it'll be linked.</div><button type="button" class="kl-known-dismiss" id="klavity-known-dismiss">Dismiss</button>`, m.hidden = !1, (F = m.querySelector("#klavity-known-dismiss")) == null || F.addEventListener("click", () => {
        E = te.value.trim(), C();
      });
    }, N = async () => {
      const O = te.value.trim();
      if (O.length < 12 || O === E) {
        C();
        return;
      }
      const D = ++R;
      try {
        const F = await b(O);
        if (D !== R) return;
        if (te.value.trim() === E) {
          C();
          return;
        }
        F ? T(F) : C();
      } catch {
      }
    };
    te.addEventListener("input", () => {
      te.value.trim() !== E && (E = ""), v && clearTimeout(v), v = setTimeout(N, 500);
    });
  }
  if (n.reportClarity) {
    const m = ce.querySelector("#klavity-clarity"), b = ce.querySelector("#klavity-clarity-status"), v = {
      problem: ce.querySelector("#klavity-clarity-problem"),
      expected: ce.querySelector("#klavity-clarity-expected"),
      repro: ce.querySelector("#klavity-clarity-repro")
    }, R = ce.querySelector("#klavity-clarity-tip"), E = ce.querySelector("#klavity-clarity-tip-text"), C = ce.querySelector("#klavity-nudge"), T = t.onClarityTip, N = /* @__PURE__ */ new Map();
    let O = null, D = 0;
    const F = (j, re, ve) => {
      if (!j) return;
      j.classList.toggle("done", re);
      const Ae = j.querySelector(".kl-clr-mark");
      Ae && (Ae.innerHTML = re ? ee("check", { size: 12 }) : "○"), j.setAttribute("aria-label", (re ? "covered: " : "missing: ") + ve);
    }, q = () => {
      R && (R.hidden = !0);
    }, G = (j) => {
      !R || !E || Ay(j) || (E.innerHTML = Le(j) + '<span class="kl-clr-aitag">AI</span>', R.hidden = !1);
    }, W = () => {
      const j = te.value, re = dp(j);
      m && (m.hidden = j.trim().length === 0, m.classList.remove("l1", "l2", "l3"), m.classList.add(re.level === "great" ? "l3" : re.level === "good" ? "l2" : "l1")), b && (b.textContent = re.label), F(v.problem, re.coverage.problem, "What's broken"), F(v.expected, re.coverage.expected, "What you expected"), F(v.repro, re.coverage.repro, "How to reproduce"), C && !C.hidden && (C.hidden = !0), re.level === "great" && q();
    }, Y = () => {
      !T || !R || (O && clearTimeout(O), O = setTimeout(async () => {
        const j = te.value.trim();
        if (!My(j)) {
          q();
          return;
        }
        if (N.has(j)) {
          G(N.get(j));
          return;
        }
        const re = ++D;
        try {
          const ve = await T(j, { images: c.length });
          if (re !== D || te.value.trim() !== j) return;
          ve && ve.tip && (N.set(j, ve.tip), G(ve.tip));
        } catch {
        }
      }, 1e3));
    };
    te.addEventListener("input", () => {
      W(), Y();
    }), W(), (cc = ce.querySelector("#klavity-nudge-add")) == null || cc.addEventListener("click", () => {
      C && (C.hidden = !0);
      try {
        te.focus();
      } catch {
      }
    }), (uc = ce.querySelector("#klavity-nudge-anyway")) == null || uc.addEventListener("click", () => {
      C && (C.hidden = !0), vr.click();
    });
  }
  Yr.addEventListener("click", (m) => {
    m.target === Yr && Js();
  }), (dc = ce.querySelector("#klavity-x")) == null || dc.addEventListener("click", () => Js()), (pc = ce.querySelector("#klavity-min")) == null || pc.addEventListener("click", () => {
    var m;
    try {
      (m = t.onMinimize) == null || m.call(t);
    } catch {
    }
  });
  const tc = () => Array.from(ce.querySelectorAll(".klavity-actions button:not(#klavity-voice)"));
  let Ht = !1;
  const pt = (m) => {
    Ht = m, tc().forEach((v) => {
      v.disabled = m;
    }), te.disabled = m;
    const b = ce.querySelector("#klavity-voice");
    b && (b.disabled = m), ce.querySelectorAll(".kl-htool,.kl-htbtn,.kl-hopt,.kl-hcolor").forEach((v) => {
      v.disabled = m;
    }), o.querySelectorAll("#klavity-title,#klavity-remail,.kl-type-chip,.klavity-toggle button,#klavity-mask-numbers,.kl-file-rm,.klavity-rm,.klavity-mk,.klavity-retake").forEach((v) => {
      v.disabled = m;
    }), m ? (Gr == null || Gr(), vr.disabled = !0) : (ut(), Ci());
  }, cr = (m) => {
    tc().forEach((b) => {
      b.classList.remove("kl-active"), b.removeAttribute("aria-pressed");
    }), m && (m.classList.add("kl-active"), m.setAttribute("aria-pressed", "true"));
  }, ur = ce.querySelector("#klavity-voice");
  if (ur) {
    const v = ur.querySelector(".kl-vring-prog");
    let R = 0, E = 0, C = !1, T, N = "", O = !1;
    const D = [], F = () => {
      D.splice(0).forEach((V) => {
        try {
          V();
        } catch {
        }
      });
    }, q = () => {
      E = Date.now();
      const V = () => {
        const oe = Date.now() - E, ue = Math.min(oe / 18e4, 1);
        if (v == null || v.setAttribute("stroke-dashoffset", String(ue * 81.68)), oe >= 165e3 && ur.classList.add("kl-voice-warn"), oe >= 18e4) {
          T.stop();
          return;
        }
        R = requestAnimationFrame(V);
      };
      R = requestAnimationFrame(V);
    }, G = () => {
      cancelAnimationFrame(R), v == null || v.setAttribute("stroke-dashoffset", String(81.68)), ur.classList.remove("kl-voice-warn");
    }, W = ce.querySelector("#klavity-voice-status");
    let Y = null;
    const j = () => {
      Y && (clearTimeout(Y), Y = null), W && (W.hidden = !0, W.textContent = "", W.classList.remove("kl-vs-info", "kl-vs-err"));
    }, re = (V, oe, ue) => {
      !W || !oe || (Y && (clearTimeout(Y), Y = null), W.classList.remove("kl-vs-info", "kl-vs-err"), W.classList.add(V === "err" ? "kl-vs-err" : "kl-vs-info"), W.textContent = oe, W.hidden = !1, ue && (Y = setTimeout(j, ue)));
    }, ve = "Recording — tap to stop", Ae = () => {
      W && W.classList.contains("kl-vs-info") && j();
    }, We = (V) => {
      ur.classList.toggle("kl-voice-rec", V), ur.setAttribute("aria-pressed", V ? "true" : "false"), ur.setAttribute("aria-label", V ? "Stop recording" : "Voice dictation"), ur.title = V ? ve : "Voice dictation";
    }, St = (V) => {
      let oe = "";
      V.onTranscript = (ue) => {
        if (!O) {
          oe = "", N = Bi(N, ue), te.value = N;
          try {
            te.scrollTop = te.scrollHeight;
          } catch {
          }
          try {
            te.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
          ut();
        }
      }, V.onInterim = (ue) => {
        if (O) return;
        oe = ue || "";
        const Te = N.length > 0 && !/\s$/.test(N) ? " " : "";
        te.value = N + (ue ? Te + ue : "");
        try {
          te.scrollTop = te.scrollHeight;
        } catch {
        }
        try {
          te.dispatchEvent(new Event("input", { bubbles: !0 }));
        } catch {
        }
        ut();
      }, V.onStatus = (ue, Te) => {
        ue === "idle" ? Ae() : re("info", Te);
      }, V.onError = (ue, Te) => {
        Te && re("err", Te, 4e3);
      }, V.onStop = () => {
        if (!O) {
          oe && (N = Bi(N, oe), oe = ""), N && (N = jc(N), te.value = N);
          try {
            te.scrollTop = te.scrollHeight;
          } catch {
          }
          try {
            te.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
        }
        C = !1, We(!1), G(), Ae(), ut(), F();
      };
    }, Yt = () => {
      const V = new ui();
      return St(V), V;
    }, Qt = () => {
      if (!C) {
        We(!1), G(), Ae();
        return;
      }
      ui.isSupported() ? (N = te.value, T = Yt(), re("info", "Reconnecting dictation…"), T.start()) : (C = !1, We(!1), G(), re("err", "Voice dictation is unavailable right now", 4e3));
    }, en = () => {
      if (!(rt === "server" && t.onDictate)) return null;
      const V = new cs({ transcribe: (oe) => t.onDictate(oe) });
      return St(V), V.onUnavailable = Qt, V;
    }, mt = (V) => {
      const oe = () => N.length > 0 && !/\s$/.test(N) ? " " : "";
      let ue = "";
      V.onTranscript = (Te) => {
        if (!O) {
          ue = "", N = Bi(N, Te), te.value = N;
          try {
            te.scrollTop = te.scrollHeight;
          } catch {
          }
          try {
            te.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
          ut();
        }
      }, V.onInterim = (Te) => {
        if (!O) {
          ue = Te || "", te.value = N + oe() + Te;
          try {
            te.scrollTop = te.scrollHeight;
          } catch {
          }
          try {
            te.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
          ut();
        }
      }, V.onStatus = (Te, Ut) => {
        Te === "idle" ? Ae() : re("info", Ut);
      }, V.onError = (Te, Ut) => {
        Ut && re("err", Ut, 4e3);
      }, V.onStop = () => {
        if (!O) {
          ue && (N = Bi(N, ue), ue = ""), N && (N = jc(N)), te.value = N;
          try {
            te.scrollTop = te.scrollHeight;
          } catch {
          }
          try {
            te.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
        }
        C = !1, We(!1), G(), Ae(), ut(), F();
      }, V.onUnavailable = () => {
        if (!O) {
          te.value = N;
          try {
            te.dispatchEvent(new Event("input", { bubbles: !0 }));
          } catch {
          }
        }
        if (!C) {
          We(!1), G(), Ae();
          return;
        }
        const Te = en();
        if (Te) {
          T = Te, re("info", "Reconnecting dictation…"), T.start();
          return;
        }
        Qt();
      };
    }, Ft = () => {
      if (rt === "server" && t.dictationStreamUrl && us.isSupported()) {
        const V = new us({ url: t.dictationStreamUrl });
        return mt(V), V;
      }
      return en() ?? Yt();
    };
    T = Ft(), ur.addEventListener("click", () => {
      C ? T.stop() : (j(), O = !1, N = te.value, T = Ft(), C = !0, We(!0), T.start(), q());
    }), Gr = () => {
      C && T.stop();
    }, Vs = (V = 2500) => C ? new Promise((oe) => {
      let ue = !1;
      const Te = () => {
        ue || (ue = !0, clearTimeout(Ut), O = !0, C && (C = !1, We(!1), G(), Ae()), oe());
      }, Ut = setTimeout(Te, V);
      D.push(Te);
      try {
        T.stop();
      } catch {
        Te();
      }
    }) : (O = !0, Promise.resolve()), Xr = (V) => {
      ur.disabled = V || ri;
    };
  }
  function rc() {
    var v;
    const m = (be == null ? void 0 : be.value.trim()) || "", b = m && (t.requireEmail || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) ? m : void 0;
    return b && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b) && ((v = t.onRememberEmail) == null || v.call(t, b.toLowerCase())), { email: b, createContact: !!(b && Zt && b.toLowerCase() === xn) };
  }
  vr.addEventListener("click", async () => {
    var re;
    if (ri || Ht || vr.disabled) return;
    ri = !0, vr.disabled = !0;
    const m = te.value.trim(), b = ce.querySelector("#klavity-title"), v = b ? b.value.trim() : "", R = ye === "feature" ? "feature" : "bug";
    d && await Promise.race([d, Promise.resolve()]), Qn && await Bs;
    const E = u.slice(), C = et(), T = _.slice(), N = K.slice(), O = ye, { email: D, createContact: F } = rc();
    pt(!0), vr.textContent = "Uploading…";
    const q = o.getElementById("klavity-err");
    q.style.display = "none";
    const G = o.getElementById("klavity-progress"), W = o.getElementById("klavity-progress-fill");
    G && W && (G.classList.add("show"), W.style.transition = "none", W.style.width = "8%", W.offsetWidth, W.style.transition = "width 10s cubic-bezier(.05,.7,.2,1)", requestAnimationFrame(() => {
      W.style.width = "90%";
    }));
    const Y = () => {
      W && (W.style.transition = "width .25s ease", W.style.width = "100%");
    }, j = () => {
      G && W && (G.classList.remove("show"), W.style.transition = "none", W.style.width = "0");
    };
    try {
      const ve = await Promise.all(E), Ae = {
        type: R,
        ...de ? { kind: O } : {},
        ...v ? { title: v } : {},
        description: m,
        screenshots: ve,
        ...T.length ? { files: T } : {},
        ...N.length ? { recordings: N } : {},
        annotations: C,
        reporterEmail: D,
        createContact: F,
        // KLA submit-target: ride the reporter's destination choice through onSubmit. Only present when the
        // segmented control was rendered (cfg.submitTargetToggle !== false); default 'project' (never surprise-
        // route to Klavity). The server resolves the real Klavity intake project — the client only says 'klavity'.
        ...n.submitTargetToggle !== !1 ? { feedbackTarget: Gs } : {},
        // KLA-586: ride the accepted AI-Enhance draft's severity/priority as structured fields (cleared on Undo).
        ...lr ? { suggestedSeverity: lr } : {},
        ...jr ? { suggestedPriority: jr } : {},
        // #638: only when the toggle was rendered — the reporter's console-logs opt-in (DEFAULT false). Read
        // live from the checkbox so the current state travels; the host attaches console logs only when true.
        ...t.consoleAttachToggle ? { attachConsole: !!((re = o.getElementById("klavity-conlog-cb")) != null && re.checked) } : {}
      };
      if (t.backgroundUpload) {
        t.onSubmit(Ae), kr({ immediate: !0, reason: "submitted" });
        return;
      }
      const We = await t.onSubmit(Ae);
      if (Ge) return;
      Y(), t.success ? vf(We.issueKey, We.issueUrl, t.success) : kf(We.issueKey, We.issueUrl);
    } catch (ve) {
      j();
      const Ae = (ve == null ? void 0 : ve.message) || "Unknown error";
      try {
        console.error("[Klavity] submit failed:", ve);
      } catch {
      }
      q.textContent = n.debug ? `Couldn't submit your report — ${Ae}` : "Couldn't submit your report. Please check your connection and try again.", q.style.display = "block", vr.textContent = "Submit", ri = !1, pt(!1);
    }
  });
  function df(m, b) {
    var T;
    const { dataUrl: v, quality: R, suggestSharp: E } = er(b);
    if (!v) return;
    const C = c.indexOf(m);
    if (!(C < 0)) {
      c[C] = v, u[C] = t.compressImage ? t.compressImage(v) : Promise.resolve(v), a[C] = R, h[C] = !!E && R !== "real-pixel", se[C] && delete se[C], delete ot[C], delete ft[C], delete _t[C], Me();
      try {
        (T = t.onShotReplaced) == null || T.call(t, C, v, R);
      } catch {
      }
    }
  }
  async function pf(m) {
    if (!t.onCaptureViewport) return !1;
    let b = null;
    const { geo: v } = Vr();
    try {
      const { dataUrl: E } = er(await t.onCaptureViewport());
      Kr(E, v, { kind: "viewport" }), E && (b = E, l = !1, jt(E, "rendered", void 0, !0, !1), m && cr(m));
    } catch {
    } finally {
    }
    const R = (async () => {
      const { geo: E } = Vr();
      try {
        const C = await t.onCaptureFull();
        if (Kr(er(C).dataUrl, E, { kind: "full" }), b) df(b, C);
        else {
          l = !1;
          const { dataUrl: T, quality: N, suggestSharp: O } = er(C);
          T && (jt(T, N, void 0, !0, !!O), m && cr(m));
        }
      } catch {
        l = !1, Me();
      } finally {
        d === R && (d = null);
      }
    })();
    return d = R, !0;
  }
  async function nc(m) {
    if (!t.onCaptureViewport) return !1;
    const { geo: b } = Vr();
    try {
      const { dataUrl: v, blank: R } = er(await t.onCaptureViewport());
      R || Kr(v, b, { kind: "viewport" }), R && c.length === 0 ? Fs() : v ? (l = !1, jt(v, "rendered", void 0, !0, !1)) : (l = !1, Me());
    } catch {
      l = !1, Me();
    } finally {
    }
    return !0;
  }
  const Qr = ce.querySelector("#klavity-full");
  Qr.addEventListener("click", async () => {
    if (!Ht && !(t.onCaptureSharp && (await ro()).ok)) {
      pt(!0), Qr.classList.add("kl-loading");
      try {
        if (t.onCaptureViewport) {
          await pf(Qr);
          return;
        }
        const { restore: m, geo: b } = Vr();
        try {
          const { dataUrl: v, quality: R, suggestSharp: E } = er(await t.onCaptureFull());
          Kr(v, b, { kind: "full" }), jt(v, R, void 0, !0, !!E), cr(Qr);
        } finally {
          m == null || m();
        }
      } catch {
      } finally {
        Qr.classList.remove("kl-loading"), pt(!1);
      }
    }
  });
  async function ro(m) {
    const b = m != null && m.viewport && t.onCaptureSharpViewport ? t.onCaptureSharpViewport : t.onCaptureSharp;
    if (Ht || !b || !Pe) return { ok: !1, declined: !1 };
    const v = Pe.querySelector(".kl-sharp-label");
    pt(!0), Pe.classList.add("kl-loading"), s.style.display = "none";
    const R = v ?? Pe, E = R.textContent;
    R.textContent = "Capturing…";
    let C = !1, T = !1;
    try {
      const { restore: N, geo: O } = Vr();
      let D;
      try {
        D = await b();
      } finally {
        N == null || N();
      }
      if (D) {
        const { dataUrl: F, quality: q } = er(D);
        Kr(F, O, { kind: m != null && m.viewport ? "viewport" : "full" }), F && (jt(F, q ?? "real-pixel", void 0, !0, !1, { kind: m != null && m.viewport ? "viewport" : "full" }), cr(Pe), C = !0, M = !0);
      }
    } catch (N) {
      if (pb(N)) {
        if (T = !0, !(m != null && m.onOpen))
          try {
            $h();
          } catch {
          }
      } else
        try {
          console.warn("[Klavity] Screen capture failed; using rendered fallback:", N);
        } catch {
        }
    } finally {
      m != null && m.onOpen && T || (s.style.display = "", R.textContent = E, Pe.classList.remove("kl-loading"), pt(!1));
    }
    return { ok: C, declined: T };
  }
  Pe && t.onCaptureSharp && Pe.addEventListener("click", () => {
    ro();
  });
  const ic = ce.querySelector("#klavity-file"), sc = ce.querySelector("#klavity-upload");
  sc.addEventListener("click", () => {
    if (!Ht) {
      if (!x && c.length >= k) {
        Xt(`You can attach up to ${k} images.`);
        return;
      }
      ic.click();
    }
  }), ic.addEventListener("change", async (m) => {
    const b = m.target, v = b.files ? Array.from(b.files) : [];
    if (b.value = "", !v.length) return;
    const R = c.length, E = _.length;
    x ? await Hh(v) : await qs(v), (c.length > R || _.length > E) && cr(sc);
  });
  const ii = o.getElementById("klavity-record");
  ii && t.onRecord && ii.addEventListener("click", async () => {
    if (Ht) return;
    if (K.length >= Q) {
      Xt(`You can attach up to ${Q} recordings.`);
      return;
    }
    pt(!0), ii.classList.add("kl-loading");
    const m = (b) => {
      s.style.display = b === "recording" ? "none" : "";
    };
    try {
      const b = await t.onRecord(m);
      if (b) {
        const v = K.findIndex((R) => R.id && b.id && R.id === b.id || R.dataUrl && b.dataUrl && R.dataUrl === b.dataUrl);
        v >= 0 ? (K[v] = b, Se = v) : (K.push(b), Se = K.length - 1), Ve = null, wn(), cr(ii);
      }
    } catch {
    } finally {
      s.style.display = "", ii.classList.remove("kl-loading"), pt(!1);
    }
  }), ge && (Jt(), (hc = o.getElementById("klavity-multi-start")) == null || hc.addEventListener("click", () => {
    Kh();
  }), t.initialMultiRecordingId ? Gh(t.initialMultiRecordingId) : ge && t.initialMultiIssues && Vh(t.initialMultiIssues));
  const no = o.getElementById("klavity-region");
  no && t.onRegionCapture && (no.onclick = () => {
    Ht || (pt(!0), document.removeEventListener("keydown", Jr, { capture: !0 }), s.style.display = "none", wb(async (m) => {
      document.addEventListener("keydown", Jr, { capture: !0 });
      try {
        const { restore: b, geo: v } = Vr();
        let R;
        try {
          R = await t.onRegionCapture(m);
        } finally {
          b == null || b();
        }
        if (R) {
          const { dataUrl: E, quality: C, suggestSharp: T } = er(R);
          Kr(E, v, { kind: "region", rect: m }), E && (jt(E, C, void 0, !0, !!T, { kind: "region", rect: m }), cr(no));
        }
      } finally {
        s.style.display = "", pt(!1);
      }
    }, () => {
      document.addEventListener("keydown", Jr, { capture: !0 }), s.style.display = "", pt(!1);
    }));
  });
  const Sn = o.getElementById("klavity-pick"), En = o.getElementById("klavity-pickinfo"), oc = () => {
    var v;
    if (Sn && (Sn.classList.toggle("kl-active", !!pe), pe ? Sn.setAttribute("aria-pressed", "true") : Sn.removeAttribute("aria-pressed")), !En) return;
    if (!pe) {
      En.hidden = !0, En.innerHTML = "";
      return;
    }
    En.hidden = !1;
    const { text: m } = pe, b = m ? `: <span class="kl-pick-txt">${Le(m)}</span>` : "";
    En.innerHTML = `<span class="kl-pick-ic">${ee("mouse-pointer-2", { size: 13 })}</span><span>Element pinned${b}</span><button type="button" class="kl-pick-clear" id="klavity-pick-clear">Clear</button>`, (v = En.querySelector("#klavity-pick-clear")) == null || v.addEventListener("click", () => {
      pe = null, oc();
    });
  };
  Sn && t.onPickElement && (Sn.onclick = async () => {
    if (!Ht) {
      pt(!0), document.removeEventListener("keydown", Jr, { capture: !0 }), s.style.display = "none";
      try {
        const m = await t.onPickElement();
        m && (pe = m, oc(), m.shot && jt(m.shot, m.shotQuality, void 0, !0, !1, { kind: "element", selector: m.selector, rect: m.rect }));
      } catch {
      } finally {
        document.addEventListener("keydown", Jr, { capture: !0 }), s.style.display = "", pt(!1);
      }
    }
  });
  function It(m, b = 15) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${b}" height="${b}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-0.125em">${m}</svg>`;
  }
  const dr = 20;
  function hf(m) {
    const b = (C, T, N, O) => `<button type="button" class="kl-htool" data-tool="${C}" title="${T} (${O.toUpperCase()})" aria-label="${T}">${N}<span class="kl-hk">${O.toUpperCase()}</span></button>`, v = (C) => {
      const T = C.replace("#", "");
      if (!/^[0-9a-fA-F]{6}$/.test(T)) return !1;
      const N = parseInt(T.slice(0, 2), 16), O = parseInt(T.slice(2, 4), 16), D = parseInt(T.slice(4, 6), 16);
      return (0.2126 * N + 0.7152 * O + 0.0722 * D) / 255 > 0.7;
    }, R = (C) => `<button type="button" class="kl-hcolor${v(C) ? " kl-hcolor-light" : ""}" data-color="${C}" style="background:${C}" title="${C}" aria-label="Colour ${C}"></button>`;
    return (
      // Klavity logo, TOP-LEFT of the editor toolbar. It links to the homepage (UTM-stamped so clicks are
      // attributable to WHICH project/site) — the href is assigned in JS (never innerHTML) per this file's
      // XSS guards. See heroLogoHref + the #kl-hero-logo wiring in mountHeroAnnotator.
      '<a class="kl-hlogo" id="kl-hero-logo" target="_blank" rel="noopener" title="Powered by Klavity — visit klavity.in" aria-label="Klavity homepage (opens in a new tab)"><svg width="20" height="20" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g fill="#818cf8"><circle cx="15" cy="9" r="2"/><circle cx="11" cy="16" r="2"/><circle cx="10" cy="24" r="2"/><circle cx="11" cy="32" r="2"/><circle cx="15" cy="39" r="2"/><circle cx="33" cy="9" r="2"/><circle cx="37" cy="16" r="2"/><circle cx="38" cy="24" r="2"/><circle cx="37" cy="32" r="2"/><circle cx="33" cy="39" r="2"/></g><g stroke="#818cf8" stroke-width="1.6" stroke-linecap="round" opacity="0.4"><line x1="15" y1="9" x2="33" y2="9"/><line x1="11" y1="16" x2="37" y2="16"/><line x1="10" y1="24" x2="38" y2="24"/><line x1="11" y1="32" x2="37" y2="32"/><line x1="15" y1="39" x2="33" y2="39"/></g></svg><span class="kl-hlogo-word">Klavity</span></a><span class="kl-hsep"></span>' + // Select: pick an added annotation to move / resize it, recolour it, change its stroke/size, edit a
      // text's words (double-click) or delete it (Delete key).
      b("select", "Select & edit", It('<path d="M5 3l14 8-6 1.5L9.5 19z"/>', dr), "v") + '<span class="kl-hsep"></span>' + // Annotation tools, in the product-specified order: Rectangle, Arrow, Text, Counter,
      // Pencil, Line, Circle — larger glyphs (TOOL_ICON) so they're easy to tell apart and select.
      b("rect", "Rectangle", It('<rect x="4" y="5" width="16" height="14" rx="1.5"/>', dr), "r") + b("arrow", "Arrow", It('<line x1="5" y1="19" x2="19" y2="5"/><polyline points="10 5 19 5 19 14"/>', dr), "a") + b("text", "Text", It('<path d="M5 6h14M12 6v13M9 19h6"/>', dr), "t") + b("count", "Counter", It('<circle cx="12" cy="12" r="9"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor" stroke="none">1</text>', dr), "c") + b("pen", "Pencil", ee("pencil", { size: dr }), "p") + b("line", "Line", It('<line x1="5" y1="19" x2="19" y2="5"/>', dr), "l") + b("circle", "Circle", It('<circle cx="12" cy="12" r="9"/>', dr), "o") + `<span class="kl-hsep"></span><label class="kl-hmask" title="Black out numbers in your screenshots"><input type="checkbox" class="kl-hmask-cb"${i ? " checked" : ""}>${ee("eye-off", { size: 13 })}<span>Mask numbers</span></label>` + b("pixelate", "Redact (pixelate)", It('<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>', dr), "b") + b("crop", "Crop", It('<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>', dr), "k") + // Undo / Redo / Clear — pushed to the TOP-RIGHT of the Screenshot tab (end of the tools row). They cover
      // every annotation tool, edits, crop and clear. The break after them starts the colour/stroke/zoom row.
      `<span class="kl-hgrow"></span><span class="kl-hgroup kl-hhist"><button type="button" class="kl-htbtn kl-hhistbtn" id="kl-hero-undo" title="Undo (Cmd+Z / Ctrl+Z)" aria-label="Undo"${Ml(Ie) ? "" : " disabled"}>${It('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>', 17)}<span class="kl-hk">Undo</span></button><button type="button" class="kl-htbtn kl-hhistbtn" id="kl-hero-redo" title="Redo (Cmd+Shift+Z / Ctrl+Y)" aria-label="Redo"${Rl(Ie) ? "" : " disabled"}>${It('<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 15-6.7L21 13"/>', 17)}<span class="kl-hk">Redo</span></button><button type="button" class="kl-htbtn kl-hhistbtn" id="kl-hero-clear" title="Clear all annotations" aria-label="Clear">${ee("trash-2", { size: 17 })}<span class="kl-hk">Clear</span></button></span><span class="kl-hbreak" aria-hidden="true"></span><span class="kl-hcolors">` + R("#ef4444") + R("#f97316") + R("#16a34a") + R("#3b82f6") + R("#ffffff") + R("#111827") + // Custom colour picker — a rainbow swatch that opens a native <input type="color">. The chosen colour
      // becomes the active colour and shows as the selected swatch. Input is visually hidden but focusable
      // via the button (kept inside the shadow root so its styling stays scoped).
      '<span class="kl-hcolor-cwrap"><button type="button" class="kl-hcolor kl-hcolor-custom" title="Custom colour" aria-label="Choose a custom colour"></button><input type="color" class="kl-hcolor-input" value="#ef4444" aria-label="Custom colour value" tabindex="-1"></span></span><span class="kl-hsep"></span><span class="kl-hgroup"><span class="kl-hlabel">Stroke</span><button type="button" class="kl-hopt" data-stroke="0.6" title="Thin stroke" aria-label="Thin stroke">S</button><button type="button" class="kl-hopt kl-on" data-stroke="1" title="Medium stroke" aria-label="Medium stroke">M</button><button type="button" class="kl-hopt" data-stroke="1.8" title="Thick stroke" aria-label="Thick stroke">L</button><button type="button" class="kl-hopt" data-stroke="2.8" title="Extra-thick stroke" aria-label="Extra-thick stroke">XL</button></span><span class="kl-htextopts" id="kl-hero-textopts" hidden><span class="kl-hsep"></span><span class="kl-hlabel">Outline</span><button type="button" class="kl-hopt kl-on" data-outline="black" title="Black outline"><span class="kl-osq" style="background:#111"></span></button><button type="button" class="kl-hopt" data-outline="white" title="White outline"><span class="kl-osq" style="background:#fff;border:1px solid #999"></span></button><button type="button" class="kl-hopt" data-outline="none" title="No outline">None</button><span class="kl-hlabel">Size</span><button type="button" class="kl-hopt" data-size="18" title="Small">S</button><button type="button" class="kl-hopt kl-on" data-size="26" title="Medium">M</button><button type="button" class="kl-hopt" data-size="40" title="Large">L</button></span><span class="kl-hsep"></span>' + // #449: explicit "Revert crop" — shown only after a crop on this image (visibility driven by the
      // per-image crop stack). Reverts the most recent crop to its pre-crop image + original markup.
      (m ? `<button type="button" class="kl-htbtn kl-hrevert" id="kl-hero-revert" title="Revert crop to original" aria-label="Revert crop">${It('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 5 5v2"/>', 14)}<span class="kl-hk kl-hrevert-lbl">Revert</span></button>` : "") + `<span class="kl-hgrow"></span><span class="kl-hgroup kl-hzoom"><button type="button" class="kl-htbtn" id="kl-hero-zoomout" title="Zoom out (Z toggles fit / 2×)" aria-label="Zoom out">${It('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16" y2="16"/><line x1="8" y1="11" x2="14" y2="11"/>', 14)}</button><button type="button" class="kl-htbtn" id="kl-hero-zoomin" title="Zoom in (Z toggles fit / 2×)" aria-label="Zoom in">${It('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16" y2="16"/><line x1="8" y1="11" x2="14" y2="11"/><line x1="11" y1="8" x2="11" y2="14"/>', 14)}</button></span>`
    );
  }
  function si() {
    $t && (document.removeEventListener("keydown", $t, { capture: !0 }), $t = null);
  }
  function io() {
    const m = o.getElementById("klavity-hero-stage"), b = o.getElementById("klavity-hero-tools");
    b && (b.innerHTML = ""), m && (m.innerHTML = `<div class="kl-hero-empty" id="klavity-hero-empty"><span class="kl-hero-empty-ic">${ee("image", { size: 34 })}</span><span id="klavity-hero-empty-txt">${Le(Fh())}</span></div>`), si();
  }
  function ac() {
    if (Ve != null && !(_[Ve] && rn(_[Ve]) === "video") && (Ve = null), Se != null && !K[Se] && (Se = null), Se != null) {
      lc(K[Se].dataUrl);
      return;
    }
    if (Ve != null) {
      lc(_[Ve] ? fe(_[Ve]) : void 0);
      return;
    }
    if (c.length === 0) {
      Ie = 0, io();
      return;
    }
    Ie >= c.length && (Ie = c.length - 1), Ie < 0 && (Ie = 0), yf(Ie);
  }
  let Lr = null;
  function lc(m) {
    const b = o.getElementById("klavity-hero-stage"), v = o.getElementById("klavity-hero-tools");
    if (!b || !m) {
      io();
      return;
    }
    if (si(), v && (v.innerHTML = ""), b.innerHTML = "", Lr) {
      try {
        URL.revokeObjectURL(Lr);
      } catch {
      }
      Lr = null;
    }
    let R = m;
    const E = Se != null && K[Se] ? K[Se] : null;
    if (E && E.blob instanceof Blob && typeof URL < "u" && typeof URL.createObjectURL == "function")
      try {
        R = URL.createObjectURL(E.blob), Lr = R;
      } catch {
      }
    else if (m.startsWith("data:") && typeof URL < "u" && typeof URL.createObjectURL == "function")
      try {
        const D = m.split(",");
        if (D.length >= 2) {
          const F = D[0].match(/:(.*?);/), q = (F ? F[1] : "video/webm").split(";")[0], G = atob(D[1]);
          let W = G.length;
          const Y = new Uint8Array(W);
          for (; W--; )
            Y[W] = G.charCodeAt(W);
          const j = new Blob([Y], { type: q });
          R = URL.createObjectURL(j), Lr = R;
        }
      } catch {
      }
    const C = document.createElement("div");
    C.className = "kl-hero-vwrap", C.style.cssText = "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;max-width:100%;max-height:100%;";
    const T = document.createElement("video");
    T.src = R, T.controls = !0, T.setAttribute("playsinline", ""), T.preload = "metadata", T.className = "kl-hero-video", T.style.cssText = "display:block;max-width:100%;max-height:100%;border-radius:8px;background:#000;box-shadow:0 12px 40px rgba(0,0,0,.5);";
    const N = document.createElement("div");
    N.className = "kl-hero-verror", N.style.cssText = "display:none;flex-direction:column;align-items:center;gap:6px;color:#fff;font-size:13px;text-align:center;";
    const O = document.createElement("a");
    O.href = R || m, O.setAttribute("download", "recording.webm"), O.setAttribute("target", "_blank"), O.setAttribute("rel", "noopener"), O.textContent = "Download recording", O.style.cssText = "color:#a5b4fc;font-size:12px;text-decoration:underline;", N.innerHTML = "<span>This recording couldn’t play here.</span>", N.appendChild(O), C.appendChild(T), C.appendChild(N), b.appendChild(C), ff(T, N);
  }
  function ff(m, b) {
    let v = !1, R = null;
    m.addEventListener("loadedmetadata", () => {
      if (!isFinite(m.duration) || isNaN(m.duration) || m.duration <= 0) {
        v = !0;
        try {
          m.currentTime = 1e101;
        } catch {
        }
        R = setTimeout(() => {
          if (v) {
            v = !1;
            try {
              m.currentTime = 0;
            } catch {
            }
          }
        }, 400);
      }
    }), m.addEventListener("durationchange", () => {
      if (v && isFinite(m.duration) && m.duration > 0) {
        v = !1, R && clearTimeout(R);
        try {
          m.currentTime = 0;
        } catch {
        }
      }
    }), m.addEventListener("error", () => {
      if (v) {
        v = !1, R && clearTimeout(R);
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
  function mf(m, b, v, R, E) {
    const C = c[m];
    if (!C) return;
    const T = new Image();
    T.onload = () => {
      var W, Y;
      if (c[m] !== C) return;
      const N = document.createElement("canvas");
      N.width = Math.max(1, Math.round(R)), N.height = Math.max(1, Math.round(E));
      const O = N.getContext("2d");
      if (!O) return;
      O.drawImage(T, b, v, R, E, 0, 0, N.width, N.height);
      let D;
      try {
        D = N.toDataURL("image/png");
      } catch {
        return;
      }
      const F = ((W = ot[m]) == null ? void 0 : W.length) ?? 0, q = Zn(m);
      c[m] = D, u[m] = t.compressImage ? t.compressImage(D) : Promise.resolve(D);
      const G = (Y = se[m]) == null ? void 0 : Y.shapes;
      Array.isArray(G) && G.length ? se[m] = { w: N.width, h: N.height, shapes: rb(G, -b, -v) } : delete se[m], zs(m, q), (ft[m] ?? (ft[m] = [])).push({ snap: q, mark: F }), Hr(m), Me(), gf(C, D, T.naturalWidth, T.naturalHeight, b, v, N.width, N.height);
    }, T.src = C;
  }
  function gf(m, b, v, R, E, C, T, N) {
    const D = ((G) => (G || []).map((W) => ({ x: Math.max(0, W.x - E), y: Math.max(0, W.y - C), w: Math.min(T, W.x - E + W.w) - Math.max(0, W.x - E), h: Math.min(N, W.y - C + W.h) - Math.max(0, W.y - C) })).filter((W) => W.w > 0 && W.h > 0))(Pl(m, v, R));
    D.length && ht.set(b, D);
    const F = ae.get(m);
    if (!F) return;
    const q = new Image();
    q.onload = () => {
      const G = document.createElement("canvas");
      G.width = T, G.height = N;
      const W = G.getContext("2d");
      if (!W) return;
      W.drawImage(q, E, C, T, N, 0, 0, T, N);
      let Y;
      try {
        Y = G.toDataURL("image/png");
      } catch {
        return;
      }
      ae.set(b, Y), $e.set(Y, b), D.length && ht.set(Y, D);
    }, q.src = F;
  }
  function yf(m) {
    var O, D, F, q, G, W;
    const b = o.getElementById("klavity-hero-stage"), v = o.getElementById("klavity-hero-tools");
    if (!b || !v) return;
    const R = c[m];
    if (!R) {
      io();
      return;
    }
    si(), b.innerHTML = "";
    const E = document.createElement("canvas");
    E.width = 1, E.height = 1, E.style.cssText = "display:block;max-width:100%;max-height:100%;object-fit:contain;cursor:crosshair;touch-action:none;background:#fff;border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,.5);";
    const C = new Na(E, R), T = (O = se[m]) == null ? void 0 : O.shapes;
    Array.isArray(T) && T.forEach((Y) => C.shapes.push({ ...Y })), b.appendChild(E);
    const N = new Image();
    N.onload = () => {
      !document.body.contains(s) || Ie !== m || c[m] !== R || (E.width = N.naturalWidth || 1, E.height = N.naturalHeight || 1, C.redraw());
    }, N.src = R, C.redraw();
    {
      v.innerHTML = hf((((D = ft[m]) == null ? void 0 : D.length) ?? 0) > 0);
      const Y = v.querySelector("#kl-hero-logo");
      Y && (Y.href = eb(n.projectId));
      let j = "select", re = "#ef4444", ve = 26, Ae = "black", We = null;
      const St = v.querySelector("#kl-hero-textopts");
      E._klvAnnotator = C;
      const Yt = v.querySelector("#kl-hero-undo"), Qt = v.querySelector("#kl-hero-redo"), en = () => {
        Yt && (Yt.disabled = !Ml(m)), Qt && (Qt.disabled = !Rl(m));
      }, mt = () => {
        C.shapes.length ? se[m] = { w: E.width, h: E.height, shapes: C.shapes.map((I) => Oa(I)) } : delete se[m], Hr(m), en();
      }, Ft = (I) => {
        C.selected = I, St && (St.hidden = !(j === "text" || I && I.type === "text")), C.redraw();
      }, V = (I) => {
        const B = C.selected;
        return !B || !C.shapes.includes(B) ? !1 : (Mr(m), I(B), C.redraw(), mt(), !0);
      }, oe = { after: null }, ue = (I) => {
        var B;
        j = I, v.querySelectorAll("[data-tool]").forEach((X) => X.classList.toggle("kl-on", X.dataset.tool === I)), I !== "select" && C.selected && Ft(null), St && (St.hidden = !(I === "text" || C.selected && C.selected.type === "text")), E.style.cursor = I === "select" ? "default" : "crosshair", (B = oe.after) == null || B.call(oe);
      }, Te = v.querySelector(".kl-hcolor-custom"), Ut = v.querySelector(".kl-hcolor-input"), fc = (I) => {
        v.querySelectorAll("[data-color]").forEach((B) => B.classList.toggle("kl-on", B === I)), Te && Te.classList.toggle("kl-on", Te === I);
      }, so = (I, B) => {
        re = I, fc(B);
        const X = C.selected;
        X && X.type !== "pixelate" && X.color !== I && V((H) => {
          H.color = I;
        });
      };
      if (v.querySelectorAll("[data-tool]").forEach((I) => I.addEventListener("click", () => ue(I.dataset.tool))), v.querySelectorAll("[data-color]").forEach((I) => I.addEventListener("click", () => so(I.dataset.color, I))), Te && Ut) {
        Te.addEventListener("click", () => Ut.click());
        const I = () => {
          Te.style.background = Ut.value, so(Ut.value, Te);
        };
        Ut.addEventListener("input", I), Ut.addEventListener("change", I);
      }
      const oo = v.querySelector(".kl-hmask-cb");
      oo && oo.addEventListener("change", () => {
        var I;
        i = oo.checked, Ol($l());
        try {
          (I = t.onMaskNumbersChange) == null || I.call(t, i);
        } catch {
        }
      }), v.querySelectorAll("[data-outline]").forEach((I) => I.addEventListener("click", () => {
        var B;
        Ae = I.dataset.outline, v.querySelectorAll("[data-outline]").forEach((X) => X.classList.toggle("kl-on", X === I)), ((B = C.selected) == null ? void 0 : B.type) === "text" && V((X) => {
          X.outline = Ae;
        });
      })), v.querySelectorAll("[data-size]").forEach((I) => I.addEventListener("click", () => {
        var B;
        ve = Number(I.dataset.size), v.querySelectorAll("[data-size]").forEach((X) => X.classList.toggle("kl-on", X === I)), ((B = C.selected) == null ? void 0 : B.type) === "text" && V((X) => {
          X.size = ve;
        });
      })), v.querySelectorAll("[data-stroke]").forEach((I) => I.addEventListener("click", () => {
        C.strokeScale = Number(I.dataset.stroke) || 1, v.querySelectorAll("[data-stroke]").forEach((X) => X.classList.toggle("kl-on", X === I));
        const B = C.selected;
        B && ["pen", "line", "rect", "circle", "arrow"].includes(B.type) ? V((X) => {
          X.sw = C.strokeScale;
        }) : C.redraw();
      })), Yt == null || Yt.addEventListener("click", () => {
        El(m);
      }), Qt == null || Qt.addEventListener("click", () => {
        Cl(m);
      }), (F = v.querySelector("#kl-hero-revert")) == null || F.addEventListener("click", () => {
        zh(m);
      }), (q = v.querySelector("#kl-hero-clear")) == null || q.addEventListener("click", () => {
        Mr(m), C.clearAll(), mt();
      }), ue(j), so(re, v.querySelector("[data-color]"));
      const pr = (I) => {
        const B = E.getBoundingClientRect(), X = Math.min(B.width / E.width, B.height / E.height) || 1, H = E.width * X, ie = E.height * X, Be = (B.width - H) / 2, Oe = (B.height - ie) / 2;
        return { x: (I.clientX - B.left - Be) / X, y: (I.clientY - B.top - Oe) / X };
      }, Li = () => {
        const I = E.getBoundingClientRect();
        return Math.min(I.width / E.width, I.height / E.height) || 1;
      }, wf = (I, B, X, H, ie, Be) => {
        const Oe = C.strokeScale;
        return I === "line" ? { type: "line", color: Be, x1: B, y1: X, x2: H, y2: ie, sw: Oe } : I === "arrow" ? { type: "arrow", color: Be, x1: B, y1: X, x2: H, y2: ie, sw: Oe } : I === "rect" ? { type: "rect", color: Be, x: Math.min(B, H), y: Math.min(X, ie), w: Math.abs(H - B), h: Math.abs(ie - X), sw: Oe } : I === "circle" ? { type: "circle", color: Be, x: (B + H) / 2, y: (X + ie) / 2, rx: Math.abs(H - B) / 2, ry: Math.abs(ie - X) / 2, sw: Oe } : I === "pixelate" ? { type: "pixelate", x: Math.min(B, H), y: Math.min(X, ie), w: Math.abs(H - B), h: Math.abs(ie - X) } : null;
      };
      let gt = 1, _r = 0, Ir = 0, _i = null;
      const xf = (() => {
        try {
          return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        } catch {
          return !1;
        }
      })(), Ii = Gy(xf), ao = () => {
        if (_i) return _i;
        const I = E.style.transform;
        return E.style.transform = "", _i = E.getBoundingClientRect(), E.style.transform = I, _i;
      }, dt = document.createElement("div");
      dt.className = "kl-minimap", dt.hidden = !0, dt.setAttribute("role", "navigation"), dt.setAttribute("aria-label", "Zoom navigator — click or drag to pan the image");
      const oi = document.createElement("img");
      oi.className = "kl-minimap-img", oi.alt = "", oi.draggable = !1, oi.src = R;
      const Cn = document.createElement("div");
      Cn.className = "kl-minimap-vp", dt.append(oi, Cn), b.appendChild(dt);
      const mc = () => {
        const I = E.width, B = E.height;
        if (gt <= 1 || I < 2 || B < 2) {
          dt.hidden = !0;
          return;
        }
        const X = ao();
        if (!X) {
          dt.hidden = !0;
          return;
        }
        const H = 148, ie = Math.min(H / I, H / B), Be = Math.max(1, Math.round(I * ie)), Oe = Math.max(1, Math.round(B * ie));
        dt.style.width = Be + "px", dt.style.height = Oe + "px";
        const Nt = b.getBoundingClientRect(), Nr = Jy(
          { left: Nt.left, top: Nt.top, right: Nt.right, bottom: Nt.bottom },
          { left: X.left, top: X.top, width: X.width, height: X.height },
          { panX: _r, panY: Ir },
          gt,
          I,
          B
        );
        Cn.style.left = Nr.x * ie + "px", Cn.style.top = Nr.y * ie + "px", Cn.style.width = Math.max(3, Nr.w * ie) + "px", Cn.style.height = Math.max(3, Nr.h * ie) + "px", dt.hidden = !1;
      }, Oi = () => j === "select" ? gt > 1 ? "grab" : "default" : "crosshair", Mn = () => {
        if (gt === 1) {
          _r = 0, Ir = 0, E.style.transform = "", E.style.willChange = "", E.style.cursor = Oi(), mc();
          return;
        }
        E.style.transformOrigin = "0 0", E.style.willChange = "transform", E.style.transform = `translate(${_r}px,${Ir}px) scale(${gt})`, E.style.cursor = Oi(), mc();
      };
      oe.after = () => {
        E.style.cursor = Oi();
      };
      const Ni = (I, B, X) => {
        const H = ao();
        if (!H) return;
        const ie = gt;
        if (gt = Vy(gt * X), gt === ie) return;
        const Be = Xy(I, B, { left: H.left, top: H.top, width: H.width, height: H.height }, ie, gt, { panX: _r, panY: Ir });
        _r = Be.panX, Ir = Be.panY, E.style.transition = Ii, Mn();
      }, lo = () => {
        const I = b.getBoundingClientRect();
        return { cx: I.left + I.width / 2, cy: I.top + I.height / 2 };
      }, Sf = () => {
        gt = 1, E.style.transition = Ii, Mn();
      };
      (G = v.querySelector("#kl-hero-zoomin")) == null || G.addEventListener("click", () => {
        const { cx: I, cy: B } = lo();
        Ni(I, B, 1.25);
      }), (W = v.querySelector("#kl-hero-zoomout")) == null || W.addEventListener("click", () => {
        const { cx: I, cy: B } = lo();
        Ni(I, B, 0.8);
      });
      const Ef = (I, B) => {
        const X = ao();
        if (!X) return;
        const H = b.getBoundingClientRect(), ie = Qy(I, B, { left: H.left, top: H.top, right: H.right, bottom: H.bottom }, { left: X.left, top: X.top, width: X.width, height: X.height }, gt, E.width);
        _r = ie.panX, Ir = ie.panY, E.style.transition = Ii, Mn();
      };
      let Pi = !1;
      const gc = (I, B) => {
        const X = dt.getBoundingClientRect(), { ix: H, iy: ie } = Zy(I - X.left, B - X.top, X.width, X.height, E.width, E.height);
        Ef(H, ie);
      };
      dt.addEventListener("pointerdown", (I) => {
        Pi = !0;
        try {
          dt.setPointerCapture(I.pointerId);
        } catch {
        }
        gc(I.clientX, I.clientY), I.preventDefault(), I.stopPropagation();
      }), dt.addEventListener("pointermove", (I) => {
        Pi && (gc(I.clientX, I.clientY), I.preventDefault());
      });
      const yc = (I) => {
        if (Pi) {
          Pi = !1;
          try {
            dt.releasePointerCapture(I.pointerId);
          } catch {
          }
        }
      };
      dt.addEventListener("pointerup", yc), dt.addEventListener("pointercancel", yc), b.addEventListener("wheel", (I) => {
        j !== "crop" && (I.preventDefault(), Ni(I.clientX, I.clientY, Ky(I.deltaY)));
      }, { passive: !1 }), b.addEventListener("dblclick", () => {
        gt = 1, E.style.transition = Ii, Mn();
      });
      let Cf = C.shapes.reduce((I, B) => B.type === "count" ? Math.max(I, B.n) : I, 0), Or = !1, Et = 0, Ct = 0, tn = [], Rn = !1, bc = 0, kc = 0, vc = 0, wc = 0, An = 0;
      const xc = () => {
        Rn = !1, An && (cancelAnimationFrame(An), An = 0), Mn(), E.style.cursor = Oi();
      };
      let Ot = null, ai = { x: 0, y: 0 }, yt = null;
      const Mf = () => Math.max(14, C.computeFontSize() * 0.6), Sc = (I, B) => {
        for (let X = C.shapes.length - 1; X >= 0; X--) {
          const H = C.shapes[X];
          if (H.type !== "text") continue;
          const ie = C.textBounds(H);
          if (!ie) continue;
          const Be = Mf();
          if (I >= ie.x + ie.w - Be && I <= ie.x + ie.w + Be && B >= ie.y + ie.h - Be && B <= ie.y + ie.h + Be)
            return { shape: H, mode: "resize" };
          const Oe = 6;
          if (I >= ie.x - Oe && I <= ie.x + ie.w + Oe && B >= ie.y - Oe && B <= ie.y + ie.h + Oe)
            return { shape: H, mode: "move" };
        }
        return null;
      };
      let tt = null;
      const Ec = (I) => I === "nw" || I === "se" ? "nwse-resize" : I === "ne" || I === "sw" ? "nesw-resize" : "move", Rf = (I, B, X) => {
        const H = document.createElement("input"), ie = Li(), Be = I.size ?? C.computeFontSize();
        H.value = I.text, H.style.cssText = `position:fixed;left:${B}px;top:${X}px;padding:0;margin:0;line-height:1;box-sizing:content-box;background:rgba(255,255,255,.92);border:0;color:${I.color};font-size:${Math.max(6, Be * ie)}px;font-family:sans-serif;font-weight:700;outline:1px dashed ${I.color};z-index:2147483647;min-width:120px;`, document.body.appendChild(H), We = H, requestAnimationFrame(() => {
          document.body.contains(H) && (H.focus(), H.select());
        }), H.addEventListener("blur", () => {
          We = null;
          const Oe = H.value.trim();
          Oe && Oe !== I.text && (Ft(I), V((Nt) => {
            Nt.text = Oe;
          })), it(H);
        }, { once: !0 }), H.addEventListener("keydown", (Oe) => {
          Oe.key === "Enter" && H.blur(), Oe.key === "Escape" && (H.value = I.text, H.blur()), Oe.stopPropagation();
        });
      };
      E.addEventListener("dblclick", (I) => {
        if (j !== "select") return;
        const B = C.hitShape(pr(I).x, pr(I).y);
        B && B.type === "text" && (I.stopPropagation(), Rf(B, I.clientX, I.clientY));
      });
      const Cc = (I) => {
        Rn = !0, bc = I.clientX, kc = I.clientY, vc = _r, wc = Ir, E.style.transition = "none", E.style.cursor = "grabbing";
        try {
          E.setPointerCapture(I.pointerId);
        } catch {
        }
        I.preventDefault();
      };
      E.addEventListener("pointerdown", (I) => {
        if (gt > 1 && (I.shiftKey || I.button === 1)) {
          Cc(I);
          return;
        }
        const B = pr(I);
        if (Et = B.x, Ct = B.y, j === "select") {
          C.uiScale = 1 / Li();
          const X = C.hitHandle(B.x, B.y), H = X ? C.selected : C.hitShape(B.x, B.y);
          if (!H) {
            Ft(null), gt > 1 && Cc(I);
            return;
          }
          H !== C.selected && Ft(H);
          const ie = C.shapeBounds(H) || { x: B.x, y: B.y, w: 0, h: 0 };
          tt = { shape: H, orig: Oa(H), bounds: ie, mode: X ? "resize" : "move", handle: X, grabX: B.x, grabY: B.y, snap: Zn(m), moved: !1 };
          const Be = H.color;
          Be && (re = Be, fc(v.querySelector(`[data-color="${Be}"]`)));
          try {
            E.setPointerCapture(I.pointerId);
          } catch {
          }
          E.style.cursor = X ? Ec(X) : "move", I.preventDefault();
          return;
        }
        if (j === "crop") {
          Or = !0;
          try {
            E.setPointerCapture(I.pointerId);
          } catch {
          }
          ai = { x: I.clientX, y: I.clientY }, Ot = document.createElement("div"), Ot.style.cssText = "position:absolute;border:2px dashed #6366f1;background:rgba(99,102,241,.14);pointer-events:none;z-index:6;left:0;top:0;width:0;height:0;", b.appendChild(Ot);
          return;
        }
        if (j === "text") {
          const X = Sc(B.x, B.y);
          if (X) {
            Mr(m), yt = { shape: X.shape, mode: X.mode, grabX: B.x, grabY: B.y, origX: X.shape.x, origY: X.shape.y, origSize: X.shape.size ?? C.computeFontSize() };
            try {
              E.setPointerCapture(I.pointerId);
            } catch {
            }
            E.style.cursor = X.mode === "resize" ? "nwse-resize" : "move", I.preventDefault();
            return;
          }
          const H = document.createElement("input"), ie = Ae === "none" ? "none" : `0 0 2px ${Ae}, 0 0 2px ${Ae}`, Be = Li(), Oe = Math.max(6, ve * Be), Nt = ve, Nr = Ae;
          H.style.cssText = `position:fixed;left:${I.clientX}px;top:${I.clientY}px;padding:0;margin:0;line-height:1;box-sizing:content-box;background:transparent;border:0;color:${re};font-size:${Oe}px;font-family:sans-serif;font-weight:700;text-shadow:${ie};outline:1px dashed ${re};z-index:2147483647;min-width:80px;`, document.body.appendChild(H), We = H, requestAnimationFrame(() => {
            document.body.contains(H) && H.focus();
          }), H.addEventListener("blur", () => {
            We = null, H.value.trim() && (Mr(m), C.addShape({ type: "text", color: re, x: Et, y: Ct, text: H.value.trim(), size: Nt, outline: Nr }), mt()), it(H);
          }, { once: !0 }), H.addEventListener("keydown", (Tn) => {
            Tn.key === "Enter" && H.blur(), Tn.key === "Escape" && (H.value = "", H.blur()), Tn.stopPropagation();
          });
          return;
        }
        if (j === "count") {
          Mr(m), C.addShape({ type: "count", color: re, x: B.x, y: B.y, n: ++Cf }), mt();
          return;
        }
        Or = !0;
        try {
          E.setPointerCapture(I.pointerId);
        } catch {
        }
        j === "pen" && (tn = [B]);
      }), E.addEventListener("pointermove", (I) => {
        if (Rn) {
          _r = vc + (I.clientX - bc), Ir = wc + (I.clientY - kc), An || (An = requestAnimationFrame(() => {
            An = 0, Rn && (Mn(), E.style.cursor = "grabbing");
          }));
          return;
        }
        if (tt) {
          const H = pr(I);
          if (!tt.moved) {
            if (Math.hypot(H.x - tt.grabX, H.y - tt.grabY) < 2) return;
            tt.moved = !0, zs(m, tt.snap);
          }
          tt.mode === "move" ? Wg(tt.shape, tt.orig, H.x - tt.grabX, H.y - tt.grabY) : tt.handle && jg(tt.shape, tt.orig, tt.bounds, tt.handle, H.x, H.y), C.redraw();
          return;
        }
        if (j === "select") {
          const H = pr(I);
          C.uiScale = 1 / Li();
          const ie = C.hitHandle(H.x, H.y);
          E.style.cursor = ie ? Ec(ie) : C.hitShape(H.x, H.y) ? "move" : "default";
          return;
        }
        if (yt) {
          const H = pr(I);
          yt.mode === "move" ? (yt.shape.x = yt.origX + (H.x - yt.grabX), yt.shape.y = yt.origY + (H.y - yt.grabY)) : yt.shape.size = Math.max(10, Math.min(240, yt.origSize + (H.y - yt.grabY))), C.redraw();
          return;
        }
        if (j === "text" && !Or) {
          const H = pr(I), ie = Sc(H.x, H.y);
          E.style.cursor = ie ? ie.mode === "resize" ? "nwse-resize" : "move" : "crosshair";
        }
        if (!Or) return;
        if (j === "pen") {
          tn.push(pr(I)), tn.length > 1 && C.drawPreview({ type: "pen", color: re, points: tn, sw: C.strokeScale });
          return;
        }
        if (j === "crop" && Ot) {
          const H = b.getBoundingClientRect(), ie = Math.min(ai.x, I.clientX), Be = Math.min(ai.y, I.clientY), Oe = Math.max(ai.x, I.clientX), Nt = Math.max(ai.y, I.clientY);
          Ot.style.left = ie - H.left + "px", Ot.style.top = Be - H.top + "px", Ot.style.width = Oe - ie + "px", Ot.style.height = Nt - Be + "px";
          return;
        }
        const B = pr(I), X = wf(j, Et, Ct, B.x, B.y, re);
        X && C.drawPreview(X);
      }), E.addEventListener("pointerup", (I) => {
        if (Rn) {
          xc();
          try {
            E.releasePointerCapture(I.pointerId);
          } catch {
          }
          return;
        }
        if (tt) {
          const Nt = tt.moved;
          tt = null;
          try {
            E.releasePointerCapture(I.pointerId);
          } catch {
          }
          E.style.cursor = "default", C.redraw(), Nt && mt();
          return;
        }
        if (yt) {
          yt = null;
          try {
            E.releasePointerCapture(I.pointerId);
          } catch {
          }
          E.style.cursor = "crosshair", C.redraw(), mt();
          return;
        }
        if (!Or) return;
        Or = !1;
        try {
          E.releasePointerCapture(I.pointerId);
        } catch {
        }
        const B = pr(I);
        if (j === "crop") {
          Ot && (it(Ot), Ot = null);
          const Nt = Math.max(0, Math.min(Et, B.x)), Nr = Math.max(0, Math.min(Ct, B.y)), Tn = Math.abs(B.x - Et), Rc = Math.abs(B.y - Ct);
          Tn > 4 && Rc > 4 && mf(m, Nt, Nr, Tn, Rc);
          return;
        }
        const X = j === "pixelate" && Math.abs(B.x - Et) > 4 && Math.abs(B.y - Ct) > 4, H = Math.abs(B.x - Et) > 3 || Math.abs(B.y - Ct) > 3, ie = (j === "line" || j === "rect" || j === "circle" || j === "arrow") && H;
        (j === "pen" && tn.length > 1 || ie || X) && Mr(m);
        const Oe = C.strokeScale;
        j === "pen" && tn.length > 1 ? C.addShape({ type: "pen", color: re, points: tn, sw: Oe }) : ie && j === "line" ? C.addShape({ type: "line", color: re, x1: Et, y1: Ct, x2: B.x, y2: B.y, sw: Oe }) : ie && j === "rect" ? C.addShape({ type: "rect", color: re, x: Math.min(Et, B.x), y: Math.min(Ct, B.y), w: Math.abs(B.x - Et), h: Math.abs(B.y - Ct), sw: Oe }) : ie && j === "circle" ? C.addShape({ type: "circle", color: re, x: (Et + B.x) / 2, y: (Ct + B.y) / 2, rx: Math.abs(B.x - Et) / 2, ry: Math.abs(B.y - Ct) / 2, sw: Oe }) : ie && j === "arrow" ? C.addShape({ type: "arrow", color: re, x1: Et, y1: Ct, x2: B.x, y2: B.y, sw: Oe }) : X && C.addShape({ type: "pixelate", x: Math.min(Et, B.x), y: Math.min(Ct, B.y), w: Math.abs(B.x - Et), h: Math.abs(B.y - Ct) }), mt();
      }), E.addEventListener("pointercancel", (I) => {
        try {
          E.releasePointerCapture(I.pointerId);
        } catch {
        }
        if (Ot && (it(Ot), Ot = null), Rn && xc(), yt && (yt = null, E.style.cursor = "crosshair", C.redraw(), mt()), tt) {
          const B = tt.moved;
          tt = null, C.redraw(), B && mt();
        }
        Or && (Or = !1, C.redraw());
      });
      const Mc = { v: "select", p: "pen", l: "line", r: "rect", o: "circle", a: "arrow", t: "text", c: "count", b: "pixelate", k: "crop" };
      $t = (I) => {
        if (!document.body.contains(s)) {
          si();
          return;
        }
        if (We && document.body.contains(We)) return;
        const B = typeof I.composedPath == "function" && I.composedPath()[0] || I.target;
        if (B && (B.tagName === "INPUT" || B.tagName === "TEXTAREA" || B.tagName === "SELECT" || B.isContentEditable)) return;
        if ((I.metaKey || I.ctrlKey) && (I.shiftKey && I.key.toLowerCase() === "z" || !I.shiftKey && I.key.toLowerCase() === "y")) {
          I.preventDefault(), Cl(m);
          return;
        }
        if ((I.metaKey || I.ctrlKey) && I.key.toLowerCase() === "z") {
          I.preventDefault(), El(m);
          return;
        }
        if (I.metaKey || I.ctrlKey || I.altKey) return;
        if (C.selected && (I.key === "Delete" || I.key === "Backspace")) {
          I.preventDefault();
          const H = C.selected, ie = C.shapes.indexOf(H);
          ie >= 0 && (Mr(m), C.shapes.splice(ie, 1), Ft(null), mt());
          return;
        }
        if (C.selected && I.key === "Escape") {
          I.preventDefault(), Ft(null);
          return;
        }
        const X = I.key.toLowerCase();
        if (X === "z") {
          if (I.preventDefault(), gt > 1) Sf();
          else {
            const { cx: H, cy: ie } = lo();
            Ni(H, ie, 2);
          }
          return;
        }
        Mc[X] && (I.preventDefault(), ue(Mc[X]));
      }, document.addEventListener("keydown", $t, { capture: !0 });
    }
  }
  function bf(m) {
    const b = c[m], v = new Image();
    v.onload = () => {
      const R = document.createElement("canvas");
      R.width = v.naturalWidth, R.height = v.naturalHeight;
      const E = new Na(R, b);
      E.redraw();
      const C = document.createElement("div");
      C.style.cssText = "position:fixed;inset:0;background:#000;z-index:2147483647;display:flex;flex-direction:column;pointer-events:all;";
      const T = document.createElement("div");
      T.className = "kl-edtb", T.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px;background:#1e1e2e;flex-wrap:wrap;", T.innerHTML = `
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
      `, R.style.cssText = "cursor:crosshair;display:block;margin:12px auto;touch-action:none;background:#fff;border-radius:4px;outline:1px solid rgba(255,255,255,.12);outline-offset:-1px;box-shadow:0 12px 44px rgba(0,0,0,.55);";
      const N = document.createElement("div");
      N.style.cssText = "flex:1;min-height:0;overflow:auto;display:block;box-shadow:inset 0 1px 0 rgba(255,255,255,.04);", N.appendChild(R);
      const O = document.createElement("style");
      O.textContent = ".kl-edtb button{transition:transform .15s cubic-bezier(.34,1.56,.64,1),background .15s ease;will-change:transform;}.kl-edtb button:hover{transform:translateY(-1px) scale(1.02);background:#45475a;}.kl-edtb button[data-color]:hover{transform:scale(1.14);background:initial;}.kl-edtb button:active{transform:scale(.96);}.kl-edtb button:focus-visible{outline:2px solid #89b4fa;outline-offset:2px;}.kl-edtb .kl-zb{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 9px;background:#313244;color:#cdd6f4;border:none;border-radius:8px;cursor:pointer;font-size:15px;font-weight:600;line-height:1;}.kl-edtb .kl-zb:hover{background:#45475a;}@media (prefers-reduced-motion:reduce){.kl-edtb button{transition:none;}.kl-edtb button:hover,.kl-edtb button:active,.kl-edtb button[data-color]:hover{transform:none;}}", C.append(O, T, N), o.appendChild(C), si();
      let D = 1;
      const F = (V) => Math.max(0.05, Math.min(5, V || 1));
      function q(V) {
        D = F(V), R.style.width = Math.round(R.width * D) + "px", R.style.height = Math.round(R.height * D) + "px";
        const oe = T.querySelector("#klavity-zoom-pct");
        oe && (oe.textContent = Math.round(D * 100) + "%");
      }
      const G = () => Math.max(1, N.clientWidth - 24) / R.width, W = () => Math.min(Math.max(1, N.clientWidth - 24) / R.width, Math.max(1, N.clientHeight - 24) / R.height), Y = R.height / R.width > Math.max(1, N.clientHeight) / Math.max(1, N.clientWidth);
      q(Y ? G() : W()), T.querySelector("#klavity-zoom-in").addEventListener("click", () => q(D * 1.25)), T.querySelector("#klavity-zoom-out").addEventListener("click", () => q(D / 1.25)), T.querySelector("#klavity-fit-width").addEventListener("click", () => q(G())), T.querySelector("#klavity-fit-page").addEventListener("click", () => q(W()));
      let j = "arrow", re = "#ef4444", ve = !1, Ae = [], We = 0, St = 0;
      function Yt(V) {
        j = V, T.querySelectorAll("[data-tool]").forEach((oe) => {
          const ue = oe.dataset.tool === V;
          oe.style.background = ue ? "#585b70" : "#313244", oe.style.outline = ue ? "2px solid #89b4fa" : "none";
        });
      }
      T.querySelectorAll("[data-tool]").forEach((V) => V.addEventListener("click", () => Yt(V.dataset.tool))), T.querySelectorAll("[data-color]").forEach((V) => V.addEventListener("click", () => {
        re = V.dataset.color;
      }));
      {
        const V = T.querySelector("#klavity-color-custom"), oe = T.querySelector("#klavity-color-input");
        if (V && oe) {
          V.addEventListener("click", () => oe.click());
          const ue = () => {
            V.style.background = oe.value, re = oe.value;
          };
          oe.addEventListener("input", ue), oe.addEventListener("change", ue);
        }
      }
      T.querySelector("#klavity-undo").addEventListener("click", () => E.undo()), T.querySelector("#klavity-clear-ann").addEventListener("click", () => E.clearAll());
      const Qt = { p: "pen", r: "rect", c: "circle", a: "arrow", t: "text" };
      function en(V) {
        const oe = V.target;
        if (oe && (oe.tagName === "INPUT" || oe.tagName === "TEXTAREA" || oe.isContentEditable)) return;
        if (V.key === "Escape") {
          V.stopPropagation(), mt();
          return;
        }
        if ((V.metaKey || V.ctrlKey) && V.key.toLowerCase() === "z") {
          V.preventDefault(), E.undo();
          return;
        }
        if (V.metaKey || V.ctrlKey || V.altKey) return;
        const ue = V.key.toLowerCase();
        Qt[ue] ? (V.preventDefault(), Yt(Qt[ue])) : ue === "u" && (V.preventDefault(), E.undo());
      }
      function mt() {
        document.removeEventListener("keydown", en, { capture: !0 }), it(C), ac();
      }
      document.addEventListener("keydown", en, { capture: !0 }), Yt(j), T.querySelector("#klavity-save-ann").addEventListener("click", async () => {
        Mr(m), E.shapes.length ? se[m] = { w: R.width, h: R.height, shapes: E.shapes.map((V) => ({ ...V })) } : delete se[m], Hr(m), mt(), Me();
      }), T.querySelector("#klavity-cancel-ann").addEventListener("click", () => mt());
      function Ft(V) {
        const oe = R.getBoundingClientRect();
        return { x: (V.clientX - oe.left) / oe.width * R.width, y: (V.clientY - oe.top) / oe.height * R.height };
      }
      R.addEventListener("pointerdown", (V) => {
        ve = !0;
        const oe = Ft(V);
        if ({ x: We, y: St } = oe, j === "pen" && (Ae = [oe]), j === "text") {
          ve = !1;
          const ue = document.createElement("input");
          ue.style.cssText = `position:fixed;left:${V.clientX}px;top:${V.clientY}px;background:transparent;border:1px dashed ${re};color:${re};font-size:16px;outline:none;z-index:9999999;min-width:80px;`, document.body.appendChild(ue), requestAnimationFrame(() => {
            document.body.contains(ue) && ue.focus();
          }), ue.addEventListener("blur", () => {
            ue.value.trim() && E.addShape({ type: "text", color: re, x: We, y: St, text: ue.value.trim() }), it(ue);
          }, { once: !0 }), ue.addEventListener("keydown", (Te) => {
            Te.key === "Enter" && ue.blur(), Te.stopPropagation();
          });
        }
      }), R.addEventListener("pointermove", (V) => {
        ve && j === "pen" && Ae.push(Ft(V));
      }), R.addEventListener("pointerup", (V) => {
        if (!ve) return;
        ve = !1;
        const oe = Ft(V);
        j === "pen" && Ae.length > 1 ? E.addShape({ type: "pen", color: re, points: Ae }) : j === "rect" ? E.addShape({ type: "rect", color: re, x: Math.min(We, oe.x), y: Math.min(St, oe.y), w: Math.abs(oe.x - We), h: Math.abs(oe.y - St) }) : j === "circle" ? E.addShape({ type: "circle", color: re, x: (We + oe.x) / 2, y: (St + oe.y) / 2, rx: Math.abs(oe.x - We) / 2, ry: Math.abs(oe.y - St) / 2 }) : j === "arrow" && E.addShape({ type: "arrow", color: re, x1: We, y1: St, x2: oe.x, y2: oe.y });
      });
    }, v.src = b;
  }
  function kf(m, b) {
    const v = document.createElement("div");
    v.style.cssText = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:all;";
    const R = document.createElement("div");
    R.className = "klavity-sent";
    const E = document.createElement("div");
    E.className = "kl-sent-check", E.innerHTML = ee("check", { label: "Sent", size: 22 }), R.appendChild(E);
    const C = document.createElement("h2");
    C.textContent = "Report sent", R.appendChild(C);
    const T = document.createElement("p");
    if (T.textContent = n.thankYou || "We filed it and emailed you a copy.", R.appendChild(T), m) {
      const N = document.createElement("div");
      N.className = "klavity-ref";
      const O = document.createElement("span");
      O.textContent = "Filed as";
      const D = document.createElement("code");
      D.textContent = vo(m, b), N.append(O, D);
      const F = wo(b);
      if (F) {
        const q = document.createElement("a");
        q.href = F, q.target = "_blank", q.rel = "noopener", q.textContent = "Open in Klavity", N.appendChild(q);
      }
      R.appendChild(N);
    }
    v.appendChild(R), it(Yr), o.appendChild(v), Hl(R, Xn);
  }
  function vf(m, b, v) {
    const { copy: R, onLead: E } = v;
    ce.innerHTML = "";
    const C = document.createElement("div");
    C.className = "klavity-success";
    const T = document.createElement("h2");
    if (T.innerHTML = R.headline, C.appendChild(T), R.body) {
      const O = document.createElement("p");
      O.textContent = R.body, C.appendChild(O);
    }
    if (m) {
      const O = document.createElement("div");
      O.className = "klavity-ref";
      const D = document.createElement("span");
      D.textContent = "Filed as";
      const F = document.createElement("code");
      F.textContent = vo(m, b), O.append(D, F);
      const q = wo(b);
      if (q) {
        const G = document.createElement("a");
        G.href = q, G.target = "_blank", G.rel = "noopener", G.textContent = "Open in Klavity", O.appendChild(G);
      }
      C.appendChild(O);
    }
    const N = () => Hl(ce, Nh);
    if (R.showEmail) {
      const O = document.createElement("div");
      O.className = "klavity-lead";
      const D = document.createElement("input");
      D.type = "email", D.placeholder = "you@company.com";
      const F = document.createElement("button"), q = R.emailLabel;
      F.textContent = q;
      const G = document.createElement("div");
      G.className = "klavity-lead-err", G.setAttribute("role", "alert"), G.style.display = "none";
      const W = async () => {
        const Y = D.value.trim();
        if (!Y || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(Y)) {
          G.textContent = "Please enter a valid email so we can reach you.", G.style.display = "block", D.focus();
          return;
        }
        F.disabled = !0, F.textContent = "Saving…", G.style.display = "none";
        try {
          E && await E(m, Y);
        } catch (re) {
          try {
            console.warn("[Klavity] lead capture failed:", (re == null ? void 0 : re.message) || re);
          } catch {
          }
          G.textContent = "Couldn't save your email — please try again.", G.style.display = "block", F.disabled = !1, F.textContent = "Retry", D.focus();
          return;
        }
        const j = document.createElement("div");
        j.className = "klavity-thanks", j.textContent = "Thanks — we'll be in touch.", it(G), O.replaceWith(j), R.showCta || N();
      };
      F.addEventListener("click", W), D.addEventListener("keydown", (Y) => {
        Y.key === "Enter" && W();
      }), O.append(D, F), C.appendChild(O), C.appendChild(G);
    }
    if (R.showCta && R.ctaUrl) {
      const O = document.createElement("a");
      O.className = "klavity-cta", O.href = R.ctaUrl, O.target = "_blank", O.rel = "noopener", O.textContent = R.ctaText, C.appendChild(O);
    }
    if (ce.appendChild(C), !n.whiteLabel) {
      const O = document.createElement("div");
      O.className = "klavity-pb";
      const D = document.createElement("a");
      D.href = hp("https://klavity.in", {
        campaign: "powered_by",
        medium: n.attributionMedium,
        ref: n.projectId
      }), D.target = "_blank", D.rel = "noopener", D.textContent = "Klavity", O.append("Powered by ", D), ce.appendChild(O);
    }
    !R.showEmail && !R.showCta && N();
  }
  if (K.length && (Se = K.length - 1, wn()), _.length) {
    if (Se == null) {
      for (let m = _.length - 1; m >= 0; m--)
        if (rn(_[m]) === "video") {
          Ve = m;
          break;
        }
    }
    Mi(), Me();
  }
  if (t.autoCaptureOnOpen) {
    let m = 0;
    try {
      m = document.getElementsByTagName("*").length;
    } catch {
      m = 0;
    }
    const b = m <= L;
    if (b || Gc(t) === "screen") {
      if (l = !0, Me(), Gc(t) === "screen")
        return (async () => {
          const E = await ro({ viewport: !0, onOpen: !0 });
          if (E.ok) {
            l = !1, Me();
            return;
          }
          if (E.declined) {
            l = !1, kr({ immediate: !0, reason: "discard" });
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
            nc(null).catch(() => {
              l = !1, Me();
            });
            return;
          }
          t.onCaptureFull().then((C) => {
            const { dataUrl: T, quality: N, suggestSharp: O, blank: D } = er(C);
            if (l = !1, D && c.length === 0) {
              Fs();
              return;
            }
            jt(T, N, void 0, !0, !!O), cr(Qr);
          }).catch(() => {
            l = !1, Me();
          });
        })(), _l;
      const v = () => {
        if (t.onCaptureViewport) {
          nc(null).catch(() => {
            l = !1, Me();
          });
          return;
        }
        t.onCaptureFull().then((E) => {
          const { dataUrl: C, quality: T, suggestSharp: N, blank: O } = er(E);
          if (l = !1, O && c.length === 0) {
            Fs();
            return;
          }
          jt(C, T, void 0, !0, !!N), cr(Qr);
        }).catch(() => {
          l = !1, Me();
        });
      }, R = window.requestIdleCallback;
      typeof R == "function" ? R(() => v(), { timeout: 1200 }) : requestAnimationFrame(() => setTimeout(v, 0));
    } else
      y = !0, Me();
  }
  return _l;
}
function wb(e, t) {
  const r = document.createElement("div");
  r.style.cssText = "position:fixed;inset:0;cursor:crosshair;z-index:2147483646;user-select:none;", r.setAttribute("data-klavity-region-overlay", ""), document.body.appendChild(r);
  const n = document.createElement("div");
  n.textContent = "Drag to select an area · Esc to cancel", n.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);color:#fff;font-family:system-ui;font-size:14px;background:rgba(0,0,0,.7);padding:8px 16px;border-radius:6px;pointer-events:none;z-index:2147483647;", document.body.appendChild(n);
  let i = 0, s = 0, o = !1;
  function c() {
    document.removeEventListener("keydown", l, { capture: !0 }), it(r), it(n);
  }
  function l(u) {
    u.key === "Escape" && (u.stopPropagation(), c(), t());
  }
  document.addEventListener("keydown", l, { capture: !0 }), r.addEventListener("pointerdown", (u) => {
    o = !0, i = u.clientX, s = u.clientY, it(n);
  }), r.addEventListener("pointermove", (u) => {
    if (!o) return;
    const a = Math.min(u.clientX, i), h = Math.min(u.clientY, s), d = Math.abs(u.clientX - i), p = Math.abs(u.clientY - s);
    r.style.background = `
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) 0 0/${a}px 100%,
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) ${a + d}px 0/calc(100% - ${a + d}px) 100%,
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) ${a}px 0/${d}px ${h}px,
      linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)) ${a}px ${h + p}px/${d}px calc(100% - ${h + p}px)
    `, r.style.backgroundRepeat = "no-repeat";
  }), r.addEventListener("pointerup", (u) => {
    if (!o) return;
    o = !1;
    const a = Math.abs(u.clientX - i), h = Math.abs(u.clientY - s);
    if (a < 8 || h < 8) {
      c(), t();
      return;
    }
    const d = { x: Math.min(u.clientX, i), y: Math.min(u.clientY, s), w: a, h };
    c(), e(d);
  });
}
const xb = 2e4;
async function Xc(e) {
  if (e.type === "image/heic" || e.type === "image/heif" || e.name.endsWith(".heic") || e.name.endsWith(".heif")) {
    let t;
    try {
      const r = await Promise.race([
        (async () => {
          const n = (await import("./heic2any-D6xzzX7R.js").then((i) => i.h)).default;
          return await n({ blob: e, toType: "image/jpeg", quality: 0.85 });
        })(),
        new Promise((n, i) => {
          t = setTimeout(() => i(new Error("heic-convert-timeout")), xb);
        })
      ]);
      return Jc(r);
    } catch {
    } finally {
      t && clearTimeout(t);
    }
  }
  return Jc(e);
}
const Sb = 3e4;
function Jc(e) {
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
    }, Sb), o = (c) => {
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
const Eb = {
  frustrated: { accent: "#e8849a", mark: "vein", label: "Frustrated" },
  confused: { accent: "#e8a24a", mark: "q", label: "Confused" },
  satisfied: { accent: "#7fd1c4", mark: "check", label: "Satisfied" },
  delighted: { accent: "#9fd6a0", mark: "spark", label: "Delighted" },
  neutral: { accent: "#8a8276", mark: "dots", label: "Neutral" },
  inspired: { accent: "#8b8bf5", mark: "bulb", label: "Inspired" },
  alarmed: { accent: "#ef6b6b", mark: "bang", label: "Alarmed" }
};
function Cb(e) {
  const t = (e || "").trim().split(/\s+/).filter(Boolean);
  return t.length === 0 ? "?" : t.length === 1 ? t[0].slice(0, 2).toUpperCase() : (t[0][0] + t[t.length - 1][0]).toUpperCase();
}
function Mb(e) {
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
const Rb = {
  vein: "ksim-m-vein",
  spark: "ksim-m-spark",
  bulb: "ksim-m-bulb",
  bang: "ksim-m-bang",
  q: "ksim-m-q",
  dots: "ksim-m-dots",
  check: "ksim-m-check"
};
function nn(e) {
  return String(e).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function Ab(e) {
  const {
    name: t,
    photoUrl: r,
    color: n = "#6f6cf2",
    emotion: i = "none",
    size: s = 58,
    eyes: o = !0,
    legs: c = !0,
    animate: l = !0,
    className: u = ""
  } = e, a = nn(e.initials || Cb(t)), h = i !== "none" ? Eb[i] : null, d = h ? `<span class="ksim-mark ${l ? Rb[h.mark] : ""}" style="color:${nn(h.accent)}">${Mb(h.mark)}</span>` : "", g = r ? `<span class="ksim-head ksim-photo"><img src="${nn(r)}" alt="${nn(t)}" loading="lazy" onerror="this.style.display='none';this.parentNode.classList.add('ksim-fallback')"><span class="ksim-ini">${a}</span></span>` : `<span class="ksim-head ksim-mono"><span class="ksim-ini">${a}</span>${o ? '<span class="ksim-eyes"><i></i><i></i></span>' : ""}</span>`, f = c ? '<span class="ksim-legs"><i></i><i></i></span>' : "", y = ["ksim", l ? "is-animated" : "", u].filter(Boolean).join(" "), M = `--ksim-persona:${nn(n)};--ksim-size:${s}px;` + (h ? `--ksim-accent:${nn(h.accent)};` : "");
  return `<span class="${y}" style="${M}" data-emotion="${i}" title="${nn(t)}">${d}${g}${f}</span>`;
}
function Tb(e) {
  const t = document.createElement("template");
  return t.innerHTML = Ab(e).trim(), t.content.firstElementChild;
}
const Lb = `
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
function _b(e = document) {
  var n;
  const t = e.head ?? e ?? null;
  if (!t || (n = t.querySelector) != null && n.call(t, "style[data-ksim]")) return;
  const r = document.createElement("style");
  r.setAttribute("data-ksim", ""), r.textContent = Lb, t.appendChild(r);
}
function Da(e, t) {
  const r = e.indexOf(","), n = e.slice(0, r), i = e.slice(r + 1), s = /data:([^;,]+)/.exec(n), o = t || (s ? s[1] : "application/octet-stream");
  if (/;base64/i.test(n)) {
    const c = atob(i), l = new Uint8Array(c.length);
    for (let u = 0; u < c.length; u++) l[u] = c.charCodeAt(u);
    return new Blob([l], { type: o });
  }
  return new Blob([decodeURIComponent(i)], { type: o });
}
function Ib(e) {
  if (!e || typeof e != "object") return !1;
  if (typeof e.selector == "string" && e.selector.trim() !== "") return !0;
  const t = (r) => r && Array.isArray(r.shapes) && r.shapes.length > 0;
  if (t(e)) return !0;
  if (e.byIndex && typeof e.byIndex == "object") {
    for (const r of Object.keys(e.byIndex)) if (t(e.byIndex[r])) return !0;
  }
  return !1;
}
function Ob(e) {
  const t = new FormData();
  if (t.set("type", e.type ?? "bug"), t.set("description", e.description), t.set("page_url", e.pageUrl), e.context && t.set("context", JSON.stringify(e.context)), e.projectId && t.set("project_id", e.projectId), e.replayEvents && e.replayEvents.length && t.set("replay_events", JSON.stringify(e.replayEvents)), e.title && t.set("title", e.title), e.referrer && t.set("referrer", e.referrer), e.reporter && Object.keys(e.reporter).length && t.set("reporter", JSON.stringify(e.reporter)), e.clientInfo && Object.keys(e.clientInfo).length && t.set("client_info", JSON.stringify(e.clientInfo)), e.files)
    for (const r of e.files)
      try {
        t.append("files", r.blob ?? Da(r.dataUrl, r.type), r.name);
      } catch {
      }
  if (e.fileRefs && e.fileRefs.length && t.set("file_refs", JSON.stringify(e.fileRefs)), e.recordings && e.recordings.length) {
    const r = [];
    for (const n of e.recordings)
      try {
        const i = (n.mime || "").includes("mp4") ? "mp4" : "webm", s = n.mime && /^video\//.test(n.mime) ? n.mime : `video/${i}`;
        t.append("recording", Da(n.dataUrl, s), `recording-${n.id}.${i}`), r.push({ id: n.id, durationMs: n.durationMs, width: n.width, height: n.height, bytes: n.bytes, mime: n.mime, screenOnly: n.screenOnly });
      } catch {
      }
    r.length && t.set("recording_meta", JSON.stringify(r));
  }
  return Ib(e.annotations) && t.set("annotations_json", JSON.stringify(e.annotations)), t;
}
async function Nb(e) {
  try {
    const t = e.get("replay_events");
    if (typeof t != "string" || !t || typeof CompressionStream != "function") return;
    const r = await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
    if (!r.size || r.size >= t.length) return;
    e.delete("replay_events"), e.set("replay_events_gz", new Blob([r], { type: "application/gzip" }), "replay.json.gz");
  } catch {
  }
}
async function Pb(e) {
  const { settings: t, type: r, description: n, context: i, screenshots: s, projectId: o, replayEvents: c } = e, l = t.connectionMode === "klavity" && !!t.klavToken, { inline: u, refs: a } = await Wy(e.files, Fy(t.backendUrl, { token: l ? t.klavToken : void 0 }), { projectId: o }), h = [...e.fileRefs || [], ...a], d = Ob({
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
    files: u.length ? u : void 0,
    fileRefs: h,
    recordings: e.recordings,
    annotations: e.annotations
  });
  await Nb(d), e.reporterEmail && d.set("reporter_email", e.reporterEmail);
  const p = t.connectionMode === "klavity" && !!t.klavToken;
  if (!p) {
    const { plane: M } = t;
    d.append("plane_token", M.token), d.append("plane_workspace", M.workspace), d.append("plane_project_id", M.projectId), d.append("plane_host", M.host);
  }
  for (let M = 0; M < s.length; M++) {
    const w = await (await fetch(s[M])).blob();
    d.append("screenshots", w, `screenshot-${M}.png`);
  }
  if (e.screenshotThumbs)
    for (const M of e.screenshotThumbs)
      try {
        d.append("screenshot_thumbs", Da(M), "thumb.jpg");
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
const zb = (
  // entrance keyframes: spring scale-in from top-left (cursor anchor)
  "@keyframes klm-in{0%{opacity:0;transform:scale(.9) translateY(-6px)}100%{opacity:1;transform:scale(1) translateY(0)}}@keyframes klm-row-in{0%{opacity:0;transform:translateY(8px) scale(.97)}100%{opacity:1;transform:translateY(0) scale(1)}}@keyframes klm-shine{0%{transform:translateX(-130%)}100%{transform:translateX(240%)}}@keyframes klm-spin{to{transform:rotate(360deg)}}.klm-menu{animation:klm-in .34s cubic-bezier(.34,1.56,.64,1) both}.klm-card{position:relative;display:flex;align-items:center;gap:8px;width:100%;border:0;cursor:pointer;text-align:left;padding:8px 10px;border-radius:12px;color:#2a2342;font-family:inherit;background:linear-gradient(180deg,rgba(255,255,255,.72),rgba(252,250,246,.55));box-shadow:0 1px 2px rgba(40,25,70,.06),inset 0 0 0 1px rgba(99,102,241,.08);transition:scale .14s cubic-bezier(.2,0,0,1),box-shadow .2s ease,background .2s ease;animation:klm-row-in .42s cubic-bezier(.16,1,.3,1) both}.klm-card:hover{scale:1.015;box-shadow:0 5px 14px -3px rgba(99,102,241,.3),inset 0 0 0 1px rgba(99,102,241,.16)}.klm-card:active{scale:.96}.klm-card:focus-visible{outline:2px solid #6366f1;outline-offset:2px}.klm-chip{flex:none;width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:#5b51c9;background:rgba(99,102,241,.12);transition:transform .2s cubic-bezier(.34,1.56,.64,1)}.klm-chip svg{width:16px;height:16px;display:block}.klm-card:hover .klm-chip{transform:scale(1.1) rotate(-5deg)}.klm-body{display:flex;flex-direction:column;gap:2px;min-width:0}.klm-t{font-size:13px;font-weight:650;letter-spacing:-.01em;line-height:1.2}.klm-d{font-size:10.5px;line-height:1.35;color:#7c7793;text-wrap:pretty}.klm-go{margin-left:auto;flex:none;color:#b6afce;display:inline-flex;transition:transform .2s cubic-bezier(.2,0,0,1)}.klm-go svg{width:14px;height:14px;display:block}.klm-card:hover .klm-go{transform:translateX(3px)}.klm-hint{margin-left:auto;flex:none;font-family:ui-monospace,monospace;font-size:10px;color:#9a93a6;background:rgba(40,30,60,.06);padding:3px 8px;border-radius:12px;text-align:center;line-height:1.32}.klm-card.primary{background:linear-gradient(160deg,#6d6bf3,#5b51d8);color:#fff;box-shadow:0 6px 16px -4px rgba(79,70,229,.45),inset 0 1px 0 rgba(255,255,255,.3)}.klm-card.primary:hover{box-shadow:0 9px 22px -4px rgba(79,70,229,.55),inset 0 1px 0 rgba(255,255,255,.35)}.klm-card.primary .klm-chip{background:rgba(255,255,255,.22);color:#fff}.klm-card.primary .klm-d{color:rgba(255,255,255,.85)}.klm-card.primary .klm-go{color:rgba(255,255,255,.72)}.klm-card.muted{background:linear-gradient(180deg,rgba(250,248,244,.62),rgba(243,236,225,.5))}.klm-card.muted .klm-chip{background:rgba(40,30,60,.06);color:#8a8390}.klm-card.muted .klm-t{color:#5d5870}.klm-card.muted .klm-d{color:#9a93a6}.klm-sims-row{display:flex;align-items:center;justify-content:space-between;padding:2px 4px 4px;gap:6px;min-height:30px}.klm-sims-chips{display:flex;align-items:center;gap:0}.klm-sim-chip{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:9px;font-weight:700;color:#fff;flex-shrink:0;border:1.5px solid rgba(255,255,255,.65);margin-left:-3px}.klm-sims-chips .klm-sim-chip:first-child{margin-left:0}.klm-issue-pill{font-size:10px;font-weight:650;color:#ef4444;background:rgba(239,68,68,.1);border-radius:20px;padding:2px 7px;white-space:nowrap;margin-left:auto}.klm-sims-label{font-size:10.5px;color:#9a93a6;margin-left:6px;white-space:nowrap}.klm-foot{text-align:center;font-size:11px;color:#8a8076;padding:4px 0 2px;border:0;background:transparent;width:100%;cursor:pointer;font-family:inherit;border-radius:8px;transition:color .18s ease;animation:klm-row-in .42s cubic-bezier(.16,1,.3,1) both}.klm-foot:hover{color:#5b51c9}.klm-foot:focus-visible{outline:2px solid #6366f1;outline-offset:2px}.klm-shine{position:absolute;top:0;left:0;width:42%;height:100%;pointer-events:none;background:linear-gradient(105deg,transparent,rgba(255,255,255,.6),transparent);transform:translateX(-130%);animation:klm-shine 1s ease-out .15s both}"
), $b = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
function Db(e, t) {
  const r = e.createElement("button");
  r.className = "klm-card" + (t.primary ? " primary" : "") + (t.muted ? " muted" : ""), t.animationDelayMs != null && (r.style.animationDelay = t.animationDelayMs + "ms");
  const n = t.hint ? '<span class="klm-hint">' + t.hint + "</span>" : '<span class="klm-go">' + $b + "</span>";
  return r.innerHTML = '<span class="klm-chip">' + t.iconHtml + '</span><span class="klm-body"><span class="klm-t">' + t.label + "</span>" + (t.desc ? '<span class="klm-d">' + t.desc + "</span>" : "") + "</span>" + n, r;
}
function Fb(e) {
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
function Ub(e) {
  if (/Windows NT 10/.test(e)) return "Windows 10/11";
  if (/Windows NT/.test(e)) return "Windows";
  if (/iPhone|iPad|iPod/.test(e)) return "iOS";
  if (/Android/.test(e)) return "Android";
  if (/Mac OS X/.test(e)) return "macOS";
  if (/CrOS/.test(e)) return "ChromeOS";
  if (/Linux/.test(e)) return "Linux";
}
function xo(e = typeof window < "u" ? window : void 0, t = typeof navigator < "u" ? navigator : void 0) {
  const r = {}, n = t && t.userAgent || "";
  n && (r.userAgent = n.slice(0, 500));
  const i = Fb(n);
  i.browser && (r.browser = i.browser), i.version && (r.browserVersion = i.version);
  const s = Ub(n);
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
function hr(e, t) {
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
function Zc(e, t = 0) {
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
function Qc(e) {
  const t = new ArrayBuffer(8);
  return new DataView(t).setFloat64(0, e, !1), new Uint8Array(t);
}
function Bb(e, t) {
  if (e instanceof Uint8Array || (e = new Uint8Array(e)), e.length < 16 || t <= 0 || e[0] !== 26 || e[1] !== 69 || e[2] !== 223 || e[3] !== 163)
    return e;
  const r = hr(e, 0);
  if (!r) return e;
  const n = hr(e, r.width);
  if (!n) return e;
  const i = r.width + n.width + n.value;
  if (i >= e.length) return e;
  const s = hr(e, i);
  if (!s || s.rawId !== 408125543) return e;
  const o = hr(e, i + s.width);
  if (!o) return e;
  const c = i + s.width + o.width;
  let l = c;
  const u = o.width === 8 && o.value === 72057594037927940, a = u ? e.length : Math.min(e.length, c + o.value);
  let h = -1, d = null, p = 0;
  for (; l < a; ) {
    const Q = hr(e, l);
    if (!Q) break;
    const K = hr(e, l + Q.width);
    if (!K) break;
    if (Q.rawId === 357149030) {
      h = l, d = K, p = Q.width + K.width;
      break;
    }
    if (Q.rawId === 524531317) break;
    l += Q.width + K.width + K.value;
  }
  if (h === -1 || !d) return e;
  const g = h + p, f = g + d.value;
  let y = g, M = 1e6, w = -1, k = 0, L = 0, S = !1;
  for (; y < f; ) {
    const Q = hr(e, y);
    if (!Q) break;
    const K = hr(e, y + Q.width);
    if (!K) break;
    const je = y + Q.width + K.width, de = je + K.value;
    if (Q.rawId === 2807729) {
      S = !0;
      let se = 0;
      for (let Xe = 0; Xe < K.value; Xe++)
        se = se * 256 + e[je + Xe];
      se > 0 && (M = se);
    } else Q.rawId === 17545 && (w = y, k = de - y, L = K.value);
    y = de;
  }
  const x = t * 1e6 / M;
  if (w !== -1 && L === 8) {
    const Q = hr(e, w);
    if (Q) {
      const K = hr(e, w + Q.width);
      if (K && K.value === 8) {
        const je = w + Q.width + K.width, de = new Uint8Array(e);
        return de.set(Qc(x), je), de;
      }
    }
  }
  const A = new Uint8Array(11);
  A[0] = 68, A[1] = 137, A[2] = 136, A.set(Qc(x), 3);
  let P = null;
  S || (P = new Uint8Array([42, 215, 177, 131, 15, 66, 64]));
  let $;
  if (w === -1) {
    const Q = e.subarray(g, f), K = A.length + (P ? P.length : 0);
    $ = new Uint8Array(Q.length + K);
    let je = 0;
    P && ($.set(P, je), je += P.length), $.set(Q, je), je += Q.length, $.set(A, je);
  } else {
    const Q = e.subarray(g, w), K = e.subarray(w + k, f), je = A.length + (P ? P.length : 0);
    $ = new Uint8Array(Q.length + je + K.length);
    let de = 0;
    P && ($.set(P, de), de += P.length), $.set(Q, de), de += Q.length, $.set(A, de), de += A.length, $.set(K, de);
  }
  const z = Zc($.length), ne = new Uint8Array(4 + z.length);
  ne[0] = 21, ne[1] = 73, ne[2] = 169, ne[3] = 102, ne.set(z, 4);
  const J = new Uint8Array(ne.length + $.length);
  J.set(ne, 0), J.set($, ne.length);
  const _ = p + d.value, ze = J.length - _;
  let Ye = null;
  u || (Ye = Zc(o.value + ze, o.width));
  const me = e.subarray(0, i + s.width), fe = Ye || e.subarray(i + s.width, c), _e = e.subarray(c, h), Fe = J, Ne = e.subarray(h + _), ge = me.length + fe.length + _e.length + Fe.length + Ne.length, rt = new Uint8Array(ge);
  let U = 0;
  return rt.set(me, U), U += me.length, rt.set(fe, U), U += fe.length, rt.set(_e, U), U += _e.length, rt.set(Fe, U), U += Fe.length, rt.set(Ne, U), U += Ne.length, rt;
}
function qb(e) {
  return typeof e.arrayBuffer == "function" ? e.arrayBuffer() : new Promise((t, r) => {
    try {
      const n = new FileReader();
      n.onload = () => t(n.result), n.onerror = () => r(n.error || new Error("read failed")), n.readAsArrayBuffer(e);
    } catch (n) {
      r(n);
    }
  });
}
async function Wb(e, t) {
  if (!e || t <= 0) return e;
  try {
    const r = new Uint8Array(await qb(e)), n = Bb(r, t);
    return n === r ? e : new Blob([n], { type: e.type || "video/webm" });
  } catch {
    return e;
  }
}
const jb = 180 * 1e3, Hb = 50 * 1024 * 1024, Yb = 1e6, Vb = 96e3, Kb = 15, eu = 1280, bp = {
  maxDurationMs: jb,
  maxBytes: Hb
}, Gb = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=h264,opus",
  "video/mp4;codecs=avc1,mp4a.40.2",
  "video/webm"
];
function Ja() {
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
function Xb(e, t = Gb) {
  const r = e ?? ((n) => typeof MediaRecorder < "u" && !!MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(n));
  for (const n of t)
    if (r(n)) return n;
  return null;
}
function kp(e = Ja()) {
  const t = e.mediaDevices, r = e.MediaRecorder ?? globalThis.MediaRecorder;
  return !!t && typeof t.getDisplayMedia == "function" && typeof r < "u";
}
function Jb() {
  return "rec_" + (typeof crypto < "u" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
}
async function Zb(e = {}, t = Ja()) {
  var w, k, L, S, x, A, P, $, z, ne, J, _, ze, Ye, me, fe, _e, Fe, Ne, ge, rt;
  const r = { ...bp, ...e.caps || {} }, n = e.wantCamera === !0, i = e.wantMic !== !1, s = Math.max(5, Math.min(60, e.fps ?? Kb)), o = Xb(
    (w = t.MediaRecorder) != null && w.isTypeSupported ? (U) => t.MediaRecorder.isTypeSupported(U) : void 0
  );
  if (!o) throw new Error("recording-unsupported: no MediaRecorder codec available in this browser");
  const c = Jb(), l = t.createElement("canvas"), u = l.getContext ? l.getContext("2d") : null, a = t.createElement("video");
  a.muted = !0, a.playsInline = !0, a.autoplay = !0;
  try {
    (k = a.setAttribute) == null || k.call(a, "playsinline", ""), (L = a.setAttribute) == null || L.call(a, "autoplay", ""), (S = a.setAttribute) == null || S.call(a, "muted", "");
  } catch {
  }
  const h = t.createElement("video");
  h.muted = !0, h.playsInline = !0, h.autoplay = !0;
  try {
    (x = h.setAttribute) == null || x.call(h, "playsinline", ""), (A = h.setAttribute) == null || A.call(h, "autoplay", ""), (P = h.setAttribute) == null || P.call(h, "muted", "");
  } catch {
  }
  let d = "idle";
  const p = (U) => {
    var Q;
    d = U;
    try {
      (Q = e.onState) == null || Q.call(e, U);
    } catch {
    }
  };
  let g = null;
  if (e.focusCapturedSurface)
    try {
      const U = globalThis.CaptureController;
      typeof U == "function" && (g = new U(), ($ = g.setFocusBehavior) == null || $.call(g, "focus-captured-surface"));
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
    for (const Q of [f, y])
      try {
        (U = Q == null ? void 0 : Q.getTracks) == null || U.call(Q).forEach((K) => {
          var je;
          return (je = K.stop) == null ? void 0 : je.call(K);
        });
      } catch {
      }
  };
  try {
    let U = function() {
      if (!wt) {
        wt = !0;
        try {
          $t.state !== "inactive" && $t.stop();
        } catch {
        }
      }
    };
    const Q = (z = f.getVideoTracks) == null ? void 0 : z.call(f)[0], K = ((ne = Q == null ? void 0 : Q.getSettings) == null ? void 0 : ne.call(Q)) ?? {}, je = K.width && K.height ? K.width / K.height : 16 / 9;
    l.width = eu, l.height = Math.round(eu / je);
    let de = null, se = !1, Xe = !0;
    if (n || i)
      try {
        if (y = await t.mediaDevices.getUserMedia({
          video: n ? { width: 640, height: 480, facingMode: "user" } : !1,
          audio: i ? { echoCancellation: !0, noiseSuppression: !0 } : !1
        }), n && ((J = y.getVideoTracks) != null && J.call(y).length)) {
          se = !0, Xe = !1;
          try {
            h.srcObject = y, await (((_ = h.play) == null ? void 0 : _.call(h)) ?? Promise.resolve());
          } catch {
          }
        }
        i && (de = ((ze = y.getAudioTracks) == null ? void 0 : ze.call(y)[0]) || null, de && (Xe = !1));
      } catch (le) {
        let Ce = !1;
        if (i && n)
          try {
            if (y = await t.mediaDevices.getUserMedia({ video: !1, audio: { echoCancellation: !0, noiseSuppression: !0 } }), de = ((Ye = y.getAudioTracks) == null ? void 0 : Ye.call(y)[0]) || null, de) {
              Xe = !1, Ce = !0;
              try {
                (me = e.onFallback) == null || me.call(e, "camera-blocked");
              } catch {
              }
            }
          } catch {
          }
        if (!Ce) {
          try {
            (fe = e.onFallback) == null || fe.call(e, (le == null ? void 0 : le.name) === "NotAllowedError" ? "permissions-policy" : (le == null ? void 0 : le.name) || "camera-mic-blocked");
          } catch {
          }
          Xe = !0;
        }
      }
    const ht = !!de;
    if (se)
      try {
        a.srcObject = f, await (((_e = a.play) == null ? void 0 : _e.call(a)) ?? Promise.resolve());
      } catch {
      }
    let ae = 0, $e = 0;
    const we = () => {
      if (!u) return;
      const le = l.width, Ce = l.height;
      if (a.videoWidth) {
        const Ue = a.videoWidth, st = a.videoHeight, Ke = Ue / st, Lt = le / Ce;
        let Ge = le, bn = Ce, kn = 0, Xn = 0;
        Ke > Lt ? (bn = le / Ke, Xn = (Ce - bn) / 2) : (Ge = Ce * Ke, kn = (le - Ge) / 2), (kn > 0 || Xn > 0) && (u.fillStyle = "#000", u.fillRect(0, 0, le, Ce)), u.drawImage(a, kn, Xn, Ge, bn);
      }
      if (se && h.videoWidth) {
        const Ue = Math.round(le * 0.22), st = Math.round(Ue * (h.videoHeight / h.videoWidth)), Ke = le - Ue - 20, Lt = Ce - st - 20;
        u.drawImage(h, Ke, Lt, Ue, st), u.strokeStyle = "#7c3aed", u.lineWidth = 2, u.strokeRect(Ke, Lt, Ue, st);
      }
      d === "recording" && (u.fillStyle = "#e11", u.beginPath(), u.arc(24, 24, 7, 0, Math.PI * 2), u.fill());
    };
    if (se) {
      let le = 0;
      const Ce = Math.floor(1e3 / s), Ue = () => {
        le = t.now(), we();
      }, st = () => {
        ae = t.raf(st), Ue();
      };
      st(), $e = t.setInterval(() => {
        var Ke;
        if (a.paused && !(Q != null && Q.muted))
          try {
            (Ke = a.play) == null || Ke.call(a);
          } catch {
          }
        t.now() - le >= Ce && Ue();
      }, Math.max(16, Ce));
    }
    const pe = [];
    let et = null;
    if (se) {
      try {
        et = l.captureStream ? l.captureStream(s) : null;
      } catch {
      }
      const le = (Fe = et == null ? void 0 : et.getVideoTracks) == null ? void 0 : Fe.call(et)[0];
      le ? pe.push(le) : Q && pe.push(Q);
    } else Q && pe.push(Q);
    de && pe.push(de);
    const ye = new t.MediaStream(pe);
    try {
      (Ne = Q == null ? void 0 : Q.addEventListener) == null || Ne.call(Q, "ended", () => U()), (ge = Q == null ? void 0 : Q.addEventListener) == null || ge.call(Q, "mute", () => {
      }), (rt = Q == null ? void 0 : Q.addEventListener) == null || rt.call(Q, "unmute", () => {
        var le;
        if (se) {
          try {
            (le = a.play) == null || le.call(a);
          } catch {
          }
          we();
        }
      });
    } catch {
    }
    const Ie = () => {
      var le, Ce;
      if (se && typeof document < "u" && !document.hidden) {
        try {
          (le = a.play) == null || le.call(a);
        } catch {
        }
        try {
          (Ce = h.play) == null || Ce.call(h);
        } catch {
        }
        we();
      }
    };
    try {
      typeof document < "u" && document.addEventListener("visibilitychange", Ie);
    } catch {
    }
    const Ve = Math.max(15e4, Math.floor(e.videoBitsPerSecond ?? Yb)), Se = Math.max(16e3, Math.floor(e.audioBitsPerSecond ?? Vb)), $t = new t.MediaRecorder(ye, { mimeType: o, videoBitsPerSecond: Ve, audioBitsPerSecond: Se }), Gn = [];
    let lr = 0, jr = 0, qe = 0, Je = 0, he = 0, wt = !1;
    const Tt = () => {
      if (d === "idle") return 0;
      const le = t.now() - jr - qe;
      return Math.max(0, le - (Je ? t.now() - Je : 0));
    };
    $t.ondataavailable = (le) => {
      var Ce, Ue;
      if (le != null && le.data && le.data.size) {
        Gn.push(le.data), lr += le.data.size;
        try {
          (Ce = e.onChunk) == null || Ce.call(e, le.data);
        } catch {
        }
      }
      try {
        (Ue = e.onStats) == null || Ue.call(e, { elapsedMs: Tt(), bytes: lr });
      } catch {
      }
      lr >= r.maxBytes && U();
    };
    let br;
    const xt = new Promise((le) => {
      br = le;
    }), De = M;
    return $t.onstop = async () => {
      ae && t.caf(ae), $e && (t.clearInterval($e), $e = 0), he && (t.clearInterval(he), he = 0);
      try {
        typeof document < "u" && document.removeEventListener("visibilitychange", Ie);
      } catch {
      }
      const le = Tt();
      De();
      try {
        a.srcObject = null;
      } catch {
      }
      try {
        h.srcObject = null;
      } catch {
      }
      p("stopped");
      const Ce = new Blob(Gn, { type: o.split(";")[0] });
      let Ue = Ce;
      if (le > 0 && (Ce.type.includes("webm") || o.includes("webm")))
        try {
          Ue = await Wb(Ce, le);
        } catch {
          Ue = Ce;
        }
      const st = K.width && K.width > 0 ? K.width : l.width, Ke = K.height && K.height > 0 ? K.height : l.height;
      br({
        id: c,
        blob: Ue,
        mime: (Ue.type || o || "video/webm").split(";")[0],
        durationMs: le,
        bytes: Ue.size || lr,
        width: se ? l.width : st,
        height: se ? l.height : Ke,
        screenOnly: Xe,
        hadCamera: se,
        hadAudio: ht
      });
    }, $t.start(1e3), jr = t.now(), p("recording"), he = t.setInterval(() => {
      var Ce;
      const le = Tt();
      try {
        (Ce = e.onStats) == null || Ce.call(e, { elapsedMs: le, bytes: lr });
      } catch {
      }
      le >= r.maxDurationMs && U();
    }, 200), {
      pause() {
        if (d === "recording") {
          try {
            $t.pause();
          } catch {
          }
          Je = t.now(), p("paused");
        }
      },
      resume() {
        if (d === "paused") {
          try {
            $t.resume();
          } catch {
          }
          qe += t.now() - Je, Je = 0, p("recording");
        }
      },
      stop() {
        U();
      },
      state() {
        return d;
      },
      screenOnly() {
        return Xe;
      },
      // KLA-602(b): expose the live camera stream ONLY when the camera is genuinely part of the capture, so the
      // overlay can mount a self-view bubble. Screen-only / audio-only(mic) fallbacks return null → no bubble.
      cameraStream() {
        return se && y ? y : null;
      },
      done: xt
    };
  } catch (U) {
    throw M(), U;
  }
}
function Qb(e) {
  return new Promise((t, r) => {
    try {
      const n = new FileReader();
      n.onload = () => t(String(n.result)), n.onerror = () => r(n.error || new Error("read failed")), n.readAsDataURL(e);
    } catch (n) {
      r(n);
    }
  });
}
async function ek(e) {
  return {
    id: e.id,
    dataUrl: await Qb(e.blob),
    blob: e.blob,
    mime: (e.mime || "video/webm").split(";")[0],
    durationMs: Math.round(e.durationMs),
    bytes: e.bytes,
    width: e.width,
    height: e.height,
    screenOnly: e.screenOnly
  };
}
function tk(e) {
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
  }, u = (p) => {
    n && (t.style.left = Math.max(0, o + (p.clientX - i)) + "px", t.style.top = Math.max(0, c + (p.clientY - s)) + "px");
  }, a = () => {
    n = !1, t.style.cursor = "grab";
  };
  return t.addEventListener("pointerdown", l), t.addEventListener("pointermove", u), t.addEventListener("pointerup", a), t;
}
async function rk(e = {}) {
  if (typeof document > "u") return null;
  const t = e.deps ?? Ja();
  return kp(t) ? new Promise((r) => {
    const n = document.createElement("div");
    n.setAttribute("data-klavity-ui", "recorder");
    const i = document.createElement("div");
    n.appendChild(i), document.body.appendChild(n);
    const s = 'font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#19140f', o = (x) => {
      x === "bar" ? (n.style.cssText = `position:fixed;inset:0;z-index:2147483647;pointer-events:none;${s}`, i.style.cssText = "position:fixed;right:20px;top:50%;transform:translateY(-50%);pointer-events:auto;background:#f5f3ee;border:1px solid #e3ddd1;border-radius:14px;box-shadow:0 12px 40px rgba(28,22,40,.32);overflow:hidden;max-width:min(240px,80vw)") : (n.style.cssText = `position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:rgba(10,8,14,.55);${s}`, i.style.cssText = "width:360px;max-width:92vw;background:#f5f3ee;border:1px solid #e3ddd1;border-radius:12px;box-shadow:0 20px 60px rgba(28,22,40,.28);overflow:hidden");
    }, c = (x) => {
      var A;
      try {
        (A = e.onPhase) == null || A.call(e, x);
      } catch {
      }
    };
    o("modal");
    let l = !1, u = null, a = !1;
    const h = () => {
      try {
        u == null || u.stop();
      } catch {
      }
    }, d = (x) => {
      x.key === "Escape" && (x.stopPropagation(), x.preventDefault(), f(null));
    }, p = () => {
      h();
    }, g = (x) => {
      a && x.target === n && (x.preventDefault(), x.stopPropagation(), f(null));
    };
    n.addEventListener("pointerdown", g), document.addEventListener("keydown", d, { capture: !0 }), typeof window < "u" && (window.addEventListener("pagehide", p), window.addEventListener("beforeunload", p));
    const f = (x) => {
      if (!l) {
        l = !0, h(), n.removeEventListener("pointerdown", g), document.removeEventListener("keydown", d, { capture: !0 }), typeof window < "u" && (window.removeEventListener("pagehide", p), window.removeEventListener("beforeunload", p));
        try {
          n.remove();
        } catch {
        }
        r(x);
      }
    }, y = (x) => {
      const A = Math.max(0, Math.round(x / 1e3));
      return `${Math.floor(A / 60)}:${String(A % 60).padStart(2, "0")}`;
    }, M = (x) => `${(x / 1048576).toFixed(1)} MB`, w = { ...bp, ...e.caps || {} }, k = () => {
      o("modal"), c("consent"), a = !0, i.setAttribute("role", "dialog"), i.setAttribute("aria-modal", "true"), i.setAttribute("aria-label", "Record a walkthrough");
      const x = e.defaultCamera === !0 ? " checked" : "";
      i.innerHTML = `<div style="padding:14px;border-bottom:1px solid #e3ddd1;font-weight:600">Record a walkthrough</div><div style="padding:14px"><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="klr-screen" checked disabled> Share my <b>screen</b></label><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="klr-cam"${x}> Camera <span style="font-size:9px;font-weight:800;color:#fff;background:#6366f1;padding:1px 5px;border-radius:999px">optional</span></label><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="klr-mic" checked> Microphone (narration)</label><div style="display:flex;gap:8px;margin-top:10px"><button id="klr-start" style="padding:8px 13px;border-radius:8px;border:1px solid #dc2626;background:#dc2626;color:#fff;font-weight:600;cursor:pointer">Start recording</button><button id="klr-cancel" style="padding:8px 13px;border-radius:8px;border:1px solid #e3ddd1;background:#fffdf8;font-weight:600;cursor:pointer">Cancel</button></div><p style="font-size:11px;color:#574f45;margin-top:8px;padding:8px;background:#efeadf;border-radius:8px;border:1px solid #e3ddd1">Tip: to capture steps across <b>multiple pages/tabs</b>, choose <b>&quot;Entire Screen&quot;</b> in the next dialog. Sharing a single tab will not follow you when you switch tabs.</p><p style="font-size:11px;color:#574f45;margin-top:8px">Your browser will ask to share a tab/screen. Max ${Math.round(w.maxDurationMs / 6e4)} min. Nothing uploads until you attach it.</p><div id="klr-hint"></div></div>`, i.querySelector("#klr-cancel").onclick = () => f(null), i.querySelector("#klr-start").onclick = () => {
        const A = i.querySelector("#klr-cam").checked, P = i.querySelector("#klr-mic").checked;
        L(A, P);
      };
    }, L = async (x, A) => {
      var $;
      let P = null;
      try {
        u = await Zb({
          wantCamera: x,
          wantMic: A,
          caps: e.caps,
          onFallback: (z) => {
            P = z;
          },
          onStats: ({ elapsedMs: z, bytes: ne }) => {
            const J = i.querySelector("#klr-timer");
            J && (J.textContent = "REC " + y(z));
            const _ = i.querySelector("#klr-meta");
            _ && (_.innerHTML = `${y(Math.max(0, w.maxDurationMs - z))} left<br>~${M(ne)}`);
          }
        }, t);
      } catch {
        f(null);
        return;
      }
      S(P);
      try {
        const z = tk(($ = u == null ? void 0 : u.cameraStream) == null ? void 0 : $.call(u));
        z && n.appendChild(z);
      } catch {
      }
      u.done.then(async (z) => {
        f(await ek(z));
      });
    }, S = (x) => {
      const A = x === "camera-blocked", $ = A ? '<div style="padding:0 14px 10px;font-size:11px;color:#574f45">Camera blocked by this site — recording <b>screen + mic narration</b>.</div>' : !!x && !A ? '<div style="padding:0 14px 10px;font-size:11px;color:#574f45">Camera/mic blocked — recording <b>screen only</b>. Narrate by typing, or use the extension.</div>' : "";
      o("bar"), c("recording"), a = !1, i.removeAttribute("role"), i.removeAttribute("aria-modal"), i.removeAttribute("aria-label"), i.innerHTML = '<div style="display:flex;flex-direction:column;gap:9px;padding:12px 14px;min-width:180px"><span style="display:inline-flex;align-items:center;gap:7px;font-weight:700;white-space:nowrap"><span aria-hidden="true" style="width:10px;height:10px;border-radius:50%;background:#e11;flex:none"></span><span id="klr-timer">REC 0:00</span></span><button id="klr-stop" aria-label="Stop recording" title="Stop recording" style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:12px 16px;border-radius:10px;border:1px solid #dc2626;background:#dc2626;color:#fff;font-weight:700;font-size:15px;cursor:pointer"><span aria-hidden="true" style="width:12px;height:12px;border-radius:2px;background:#fff;flex:none"></span>Stop recording</button><button id="klr-pause" style="width:100%;padding:8px 12px;border-radius:8px;border:1px solid #e3ddd1;background:#fffdf8;font-weight:600;cursor:pointer">Pause</button><span id="klr-meta" style="font-size:11px;color:#574f45;text-align:center;white-space:nowrap"></span></div>' + $;
      const z = i.querySelector("#klr-pause");
      z.onclick = () => {
        u && (u.state() === "recording" ? (u.pause(), z.textContent = "Resume") : (u.resume(), z.textContent = "Pause"));
      }, i.querySelector("#klr-stop").onclick = () => u == null ? void 0 : u.stop();
    };
    k();
  }) : null;
}
async function tu(e, t = {}) {
  const r = t.maxWidth ?? 2e3, n = t.quality ?? 0.82;
  if (e.startsWith("data:image/jpeg") || typeof document > "u" || !e.startsWith("data:image/")) return e;
  try {
    const i = await new Promise((g, f) => {
      const y = new Image();
      y.onload = () => g(y), y.onerror = f, y.src = e;
    }), s = i.naturalWidth, o = i.naturalHeight, c = 16e3;
    let l = s > r ? r / s : 1;
    o * l > c && (l = c / o);
    const u = Math.round(s * l), a = Math.round(o * l), h = document.createElement("canvas");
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
async function nk(e, t = {}) {
  const r = t.maxWidth ?? 320, n = t.quality ?? 0.6;
  if (typeof document > "u" || !e.startsWith("data:image/")) return e;
  try {
    const i = await new Promise((p, g) => {
      const f = new Image();
      f.onload = () => p(f), f.onerror = g, f.src = e;
    }), s = i.naturalWidth, o = i.naturalHeight;
    if (!s || !o) return e;
    const c = s > r ? r / s : 1, l = Math.round(s * c), u = Math.round(o * c), a = document.createElement("canvas");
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
var ik = Object.defineProperty, sk = (e, t, r) => t in e ? ik(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r, Z = (e, t, r) => sk(e, typeof t != "symbol" ? t + "" : t, r), ru, ok = Object.defineProperty, ak = (e, t, r) => t in e ? ok(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r, nu = (e, t, r) => ak(e, typeof t != "symbol" ? t + "" : t, r), lt = /* @__PURE__ */ ((e) => (e[e.Document = 0] = "Document", e[e.DocumentType = 1] = "DocumentType", e[e.Element = 2] = "Element", e[e.Text = 3] = "Text", e[e.CDATA = 4] = "CDATA", e[e.Comment = 5] = "Comment", e))(lt || {});
const iu = {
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
}, su = {
  Node: ["contains", "getRootNode"],
  ShadowRoot: ["getSelection"],
  Element: [],
  MutationObserver: ["constructor"]
}, ji = {}, vp = {}, lk = () => !!globalThis.Zone;
function Za(e) {
  if (ji[e])
    return ji[e];
  const t = globalThis[e], r = t.prototype, n = e in iu ? iu[e] : void 0, i = !!(n && // @ts-expect-error 2345
  n.every(
    (c) => {
      var l, u;
      return !!((u = (l = Object.getOwnPropertyDescriptor(r, c)) == null ? void 0 : l.get) != null && u.toString().includes("[native code]"));
    }
  )), s = e in su ? su[e] : void 0, o = !!(s && s.every(
    // @ts-expect-error 2345
    (c) => {
      var l;
      return typeof r[c] == "function" && ((l = r[c]) == null ? void 0 : l.toString().includes("[native code]"));
    }
  ));
  if (i && o && !lk())
    return ji[e] = t.prototype, t.prototype;
  try {
    const c = document.createElement("iframe");
    c.style.display = "none", document.body.appendChild(c);
    const l = c.contentWindow;
    if (!l) return t.prototype;
    const u = l[e].prototype;
    if (!u)
      return c.remove(), r;
    const a = navigator.userAgent;
    return a.includes("Safari") && !a.includes("Chrome") ? (c.classList.add("rr-block"), c.setAttribute("__rrwebUntaintedMutationObserver", ""), vp[e] = () => c.remove()) : c.remove(), ji[e] = u;
  } catch {
    return r;
  }
}
const So = {};
function Er(e, t, r) {
  var n;
  const i = `${e}.${String(r)}`;
  if (So[i])
    return So[i].call(
      t
    );
  const s = Za(e), o = (n = Object.getOwnPropertyDescriptor(
    s,
    r
  )) == null ? void 0 : n.get;
  return o ? (So[i] = o, o.call(t)) : t[r];
}
const Eo = {};
function wp(e, t, r) {
  const n = `${e}.${String(r)}`;
  if (Eo[n])
    return Eo[n].bind(
      t
    );
  const s = Za(e)[r];
  return typeof s != "function" ? t[r] : (Eo[n] = s, s.bind(t));
}
function ck(e) {
  return Er("Node", e, "ownerDocument");
}
function uk(e) {
  return Er("Node", e, "childNodes");
}
function dk(e) {
  return Er("Node", e, "parentNode");
}
function pk(e) {
  return Er("Node", e, "parentElement");
}
function hk(e) {
  return Er("Node", e, "textContent");
}
function fk(e, t) {
  return wp("Node", e, "contains")(t);
}
function mk(e) {
  return wp("Node", e, "getRootNode")();
}
function gk(e) {
  return !e || !("host" in e) ? null : Er("ShadowRoot", e, "host");
}
function yk(e) {
  return e.styleSheets;
}
function bk(e) {
  return !e || !("shadowRoot" in e) ? null : Er("Element", e, "shadowRoot");
}
function kk(e, t) {
  return Er("Element", e, "querySelector")(t);
}
function vk(e, t) {
  return Er("Element", e, "querySelectorAll")(t);
}
function wk() {
  return [
    Za("MutationObserver").constructor,
    vp.MutationObserver ?? (() => {
    })
  ];
}
let xp = Date.now;
/* @__PURE__ */ /[1-9][0-9]{12}/.test(Date.now().toString()) || (xp = () => (/* @__PURE__ */ new Date()).getTime());
function xk(e, t, r) {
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
const vt = {
  ownerDocument: ck,
  childNodes: uk,
  parentNode: dk,
  parentElement: pk,
  textContent: hk,
  contains: fk,
  getRootNode: mk,
  host: gk,
  styleSheets: yk,
  shadowRoot: bk,
  querySelector: kk,
  querySelectorAll: vk,
  nowTimestamp: xp,
  mutationObserverCtor: wk,
  patch: xk
};
function Sp(e) {
  return e.nodeType === e.ELEMENT_NODE;
}
function di(e) {
  const t = (
    // anchor and textarea elements also have a `host` property
    // but only shadow roots have a `mode` property
    e && "host" in e && "mode" in e && vt.host(e) || null
  );
  return !!(t && "shadowRoot" in t && vt.shadowRoot(t) === e);
}
function pi(e) {
  return Object.prototype.toString.call(e) === "[object ShadowRoot]";
}
function Sk(e) {
  return e.includes(" background-clip: text;") && !e.includes(" -webkit-background-clip: text;") && (e = e.replace(
    /\sbackground-clip:\s*text;/g,
    " -webkit-background-clip: text; background-clip: text;"
  )), e;
}
function Ek(e) {
  const { cssText: t } = e;
  if (t.split('"').length < 3) return t;
  const r = ["@import", `url(${JSON.stringify(e.href)})`];
  return e.layerName === "" ? r.push("layer") : e.layerName && r.push(`layer(${e.layerName})`), e.supportsText && r.push(`supports(${e.supportsText})`), e.media.length && r.push(e.media.mediaText), r.join(" ") + ";";
}
function Fa(e) {
  try {
    const t = e.rules || e.cssRules;
    if (!t)
      return null;
    let r = e.href;
    !r && e.ownerNode && (r = e.ownerNode.baseURI);
    const n = Array.from(
      t,
      (i) => Ep(i, r)
    ).join("");
    return Sk(n);
  } catch {
    return null;
  }
}
function Ep(e, t) {
  if (Mk(e)) {
    let r;
    try {
      r = // for same-origin stylesheets,
      // we can access the imported stylesheet rules directly
      Fa(e.styleSheet) || // work around browser issues with the raw string `@import url(...)` statement
      Ek(e);
    } catch {
      r = e.cssText;
    }
    return e.styleSheet.href ? hs(r, e.styleSheet.href) : r;
  } else {
    let r = e.cssText;
    return Rk(e) && e.selectorText.includes(":") && (r = Ck(r)), t ? hs(r, t) : r;
  }
}
function Ck(e) {
  const t = /(\[(?:[\w-]+)[^\\])(:(?:[\w-]+)\])/gm;
  return e.replace(t, "$1\\$2");
}
function Mk(e) {
  return "styleSheet" in e;
}
function Rk(e) {
  return "selectorText" in e;
}
class Cp {
  constructor() {
    nu(this, "idNodeMap", /* @__PURE__ */ new Map()), nu(this, "nodeMetaMap", /* @__PURE__ */ new WeakMap());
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
function Ak() {
  return new Cp();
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
  const c = n && pn(n);
  return (t[r.toLowerCase()] || c && t[c]) && (s ? o = s(o, e) : o = "*".repeat(o.length)), o;
}
function pn(e) {
  return e.toLowerCase();
}
const ou = "__rrweb_original__";
function Tk(e) {
  const t = e.getContext("2d");
  if (!t) return !0;
  const r = 50;
  for (let n = 0; n < e.width; n += r)
    for (let i = 0; i < e.height; i += r) {
      const s = t.getImageData, o = ou in s ? s[ou] : s;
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
    pn(t)
  ) : null;
}
function Mp(e, t) {
  let r;
  try {
    r = new URL(e, t ?? window.location.href);
  } catch {
    return null;
  }
  const n = /\.([0-9a-z]+)(?:$)/i, i = r.pathname.match(n);
  return (i == null ? void 0 : i[1]) ?? null;
}
function Lk(e) {
  let t = "";
  return e.indexOf("//") > -1 ? t = e.split("/").slice(0, 3).join("/") : t = e.split("/")[0], t = t.split("?")[0], t;
}
const _k = /url\((?:(')([^']*)'|(")(.*?)"|([^)]*))\)/gm, Ik = /^(?:[a-z+]+:)?\/\//i, Ok = /^www\..*/i, Nk = /^(data:)([^,]*),(.*)/i;
function hs(e, t) {
  return (e || "").replace(
    _k,
    (r, n, i, s, o, c) => {
      const l = i || o || c, u = n || s || "";
      if (!l)
        return r;
      if (Ik.test(l) || Ok.test(l))
        return `url(${u}${l}${u})`;
      if (Nk.test(l))
        return `url(${u}${l}${u})`;
      if (l[0] === "/")
        return `url(${u}${Lk(t) + l}${u})`;
      const a = t.split("/"), h = l.split("/");
      a.pop();
      for (const d of h)
        d !== "." && (d === ".." ? a.pop() : a.push(d));
      return `url(${u}${a.join("/")}${u})`;
    }
  );
}
function Hi(e, t = !1) {
  return t ? e.replace(/(\/\*[^*]*\*\/)|[\s;]/g, "") : e.replace(/(\/\*[^*]*\*\/)|[\s;]/g, "").replace(/0px/g, "0");
}
function Pk(e, t, r = !1) {
  const n = Array.from(t.childNodes), i = [];
  let s = 0;
  if (n.length > 1 && e && typeof e == "string") {
    let o = Hi(e, r);
    const c = o.length / e.length;
    for (let l = 1; l < n.length; l++)
      if (n[l].textContent && typeof n[l].textContent == "string") {
        const u = Hi(
          n[l].textContent,
          r
        ), a = 100;
        let h = 3;
        for (; h < u.length && // keep consuming css identifiers (to get a decent chunk more quickly)
        (u[h].match(/[a-zA-Z0-9]/) || // substring needs to be unique to this section
        u.indexOf(u.substring(0, h), 1) !== -1); h++)
          ;
        for (; h < u.length; h++) {
          let d = u.substring(0, h), p = o.split(d), g = -1;
          if (p.length === 2)
            g = p[0].length;
          else if (p.length > 2 && p[0] === "" && n[l - 1].textContent !== "")
            g = o.indexOf(d, 1);
          else if (p.length === 1) {
            if (d = d.substring(
              0,
              d.length - 1
            ), p = o.split(d), p.length <= 1)
              return i.push(e), i;
            h = a + 1;
          } else h === u.length - 1 && (g = o.indexOf(d));
          if (p.length >= 2 && h > a) {
            const f = n[l - 1].textContent;
            if (f && typeof f == "string") {
              const y = Hi(f).length;
              g = o.indexOf(d, y);
            }
            g === -1 && (g = p[0].length);
          }
          if (g !== -1) {
            let f = Math.floor(g / c);
            for (; f > 0 && f < e.length; ) {
              if (s += 1, s > 50 * n.length)
                return i.push(e), i;
              const y = Hi(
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
function zk(e, t) {
  return Pk(e, t).join("/* rr_split */");
}
let $k = 1;
const Dk = new RegExp("[^a-z0-9-_:]"), yi = -2;
function Rp() {
  return $k++;
}
function Fk(e) {
  if (e instanceof HTMLFormElement)
    return "form";
  const t = pn(e.tagName);
  return Dk.test(t) ? "div" : t;
}
let Ln, au;
const Uk = /^[^ \t\n\r\u000c]+/, Bk = /^[, \t\n\r\u000c]+/;
function qk(e, t) {
  if (t.trim() === "")
    return t;
  let r = 0;
  function n(s) {
    let o;
    const c = s.exec(t.substring(r));
    return c ? (o = c[0], r += o.length, o) : "";
  }
  const i = [];
  for (; n(Bk), !(r >= t.length); ) {
    let s = n(Uk);
    if (s.slice(-1) === ",")
      s = Pn(e, s.substring(0, s.length - 1)), i.push(s);
    else {
      let o = "";
      s = Pn(e, s);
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
const lu = /* @__PURE__ */ new WeakMap();
function Pn(e, t) {
  return !t || t.trim() === "" ? t : Qa(e, t);
}
function Wk(e) {
  return !!(e.tagName === "svg" || e.ownerSVGElement);
}
function Qa(e, t) {
  let r = lu.get(e);
  if (r || (r = e.createElement("a"), lu.set(e, r)), !t)
    t = "";
  else if (t.startsWith("blob:") || t.startsWith("data:"))
    return t;
  return r.setAttribute("href", t), r.href;
}
function Ap(e, t, r, n) {
  return n && (r === "src" || r === "href" && !(t === "use" && n[0] === "#") || r === "xlink:href" && n[0] !== "#" || r === "background" && ["table", "td", "th"].includes(t) ? Pn(e, n) : r === "srcset" ? qk(e, n) : r === "style" ? hs(n, Qa(e)) : t === "object" && r === "data" ? Pn(e, n) : n);
}
function Tp(e, t, r) {
  return ["video", "audio"].includes(e) && t === "autoplay";
}
function jk(e, t, r) {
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
    return r ? fs(vt.parentNode(e), t, r) : !1;
  for (let n = e.classList.length; n--; ) {
    const i = e.classList[n];
    if (t.test(i))
      return !0;
  }
  return r ? fs(vt.parentNode(e), t, r) : !1;
}
function Lp(e, t, r, n) {
  let i;
  if (Sp(e)) {
    if (i = e, !vt.childNodes(i).length)
      return !1;
  } else {
    if (vt.parentElement(e) === null)
      return !1;
    i = vt.parentElement(e);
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
function Hk(e, t, r) {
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
function Yk(e, t, r) {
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
function Vk(e, t) {
  const {
    doc: r,
    mirror: n,
    blockClass: i,
    blockSelector: s,
    needsMask: o,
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
  } = t, M = Kk(r, n);
  switch (e.nodeType) {
    case e.DOCUMENT_NODE:
      return e.compatMode !== "CSS1Compat" ? {
        type: lt.Document,
        childNodes: [],
        compatMode: e.compatMode
        // probably "BackCompat"
      } : {
        type: lt.Document,
        childNodes: []
      };
    case e.DOCUMENT_TYPE_NODE:
      return {
        type: lt.DocumentType,
        name: e.name,
        publicId: e.publicId,
        systemId: e.systemId,
        rootId: M
      };
    case e.ELEMENT_NODE:
      return Xk(e, {
        doc: r,
        blockClass: i,
        blockSelector: s,
        inlineStylesheet: c,
        maskInputOptions: l,
        maskInputFn: a,
        dataURLOptions: h,
        inlineImages: d,
        recordCanvas: p,
        keepIframeSrcFn: g,
        newlyAddedElement: f,
        rootId: M
      });
    case e.TEXT_NODE:
      return Gk(e, {
        doc: r,
        needsMask: o,
        maskTextFn: u,
        rootId: M,
        cssCaptured: y
      });
    case e.CDATA_SECTION_NODE:
      return {
        type: lt.CDATA,
        textContent: "",
        rootId: M
      };
    case e.COMMENT_NODE:
      return {
        type: lt.Comment,
        textContent: vt.textContent(e) || "",
        rootId: M
      };
    default:
      return !1;
  }
}
function Kk(e, t) {
  if (!t.hasNode(e)) return;
  const r = t.getId(e);
  return r === 1 ? void 0 : r;
}
function Gk(e, t) {
  const { needsMask: r, maskTextFn: n, rootId: i, cssCaptured: s } = t, o = vt.parentNode(e), c = o && o.tagName;
  let l = "";
  const u = c === "STYLE" ? !0 : void 0, a = c === "SCRIPT" ? !0 : void 0;
  return a ? l = "SCRIPT_PLACEHOLDER" : s || (l = vt.textContent(e), u && l && (l = hs(l, Qa(t.doc)))), !u && !a && l && r && (l = n ? n(l, vt.parentElement(e)) : l.replace(/[\S]/g, "*")), {
    type: lt.Text,
    textContent: l || "",
    rootId: i
  };
}
function Xk(e, t) {
  const {
    doc: r,
    blockClass: n,
    blockSelector: i,
    inlineStylesheet: s,
    maskInputOptions: o = {},
    maskInputFn: c,
    dataURLOptions: l = {},
    inlineImages: u,
    recordCanvas: a,
    keepIframeSrcFn: h,
    newlyAddedElement: d = !1,
    rootId: p
  } = t, g = jk(e, n, i), f = Fk(e);
  let y = {};
  const M = e.attributes.length;
  for (let k = 0; k < M; k++) {
    const L = e.attributes[k];
    Tp(f, L.name, L.value) || (y[L.name] = Ap(
      r,
      f,
      pn(L.name),
      L.value
    ));
  }
  if (f === "link" && s) {
    const k = Array.from(r.styleSheets).find((S) => S.href === e.href);
    let L = null;
    k && (L = Fa(k)), L && (delete y.rel, delete y.href, y._cssText = L);
  }
  if (f === "style" && e.sheet) {
    let k = Fa(
      e.sheet
    );
    k && (e.childNodes.length > 1 && (k = zk(k, e)), y._cssText = k);
  }
  if (["input", "textarea", "select"].includes(f)) {
    const k = e.value, L = e.checked;
    y.type !== "radio" && y.type !== "checkbox" && y.type !== "submit" && y.type !== "button" && k ? y.value = ds({
      element: e,
      type: ps(e),
      tagName: f,
      value: k,
      maskInputOptions: o,
      maskInputFn: c
    }) : L && (y.checked = L);
  }
  if (f === "option" && (e.selected && !o.select ? y.selected = !0 : delete y.selected), f === "dialog" && e.open && (y.rr_open_mode = e.matches("dialog:modal") ? "modal" : "non-modal"), f === "canvas" && a) {
    if (e.__context === "2d")
      Tk(e) || (y.rr_dataURL = e.toDataURL(
        l.type,
        l.quality
      ));
    else if (!("__context" in e)) {
      const k = e.toDataURL(
        l.type,
        l.quality
      ), L = r.createElement("canvas");
      L.width = e.width, L.height = e.height;
      const S = L.toDataURL(
        l.type,
        l.quality
      );
      k !== S && (y.rr_dataURL = k);
    }
  }
  if (f === "img" && u) {
    Ln || (Ln = r.createElement("canvas"), au = Ln.getContext("2d"));
    const k = e, L = k.currentSrc || k.getAttribute("src") || "<unknown-src>", S = k.crossOrigin, x = () => {
      k.removeEventListener("load", x);
      try {
        Ln.width = k.naturalWidth, Ln.height = k.naturalHeight, au.drawImage(k, 0, 0), y.rr_dataURL = Ln.toDataURL(
          l.type,
          l.quality
        );
      } catch (A) {
        if (k.crossOrigin !== "anonymous") {
          k.crossOrigin = "anonymous", k.complete && k.naturalWidth !== 0 ? x() : k.addEventListener("load", x);
          return;
        } else
          console.warn(
            `Cannot inline img src=${L}! Error: ${A}`
          );
      }
      k.crossOrigin === "anonymous" && (S ? y.crossOrigin = S : k.removeAttribute("crossorigin"));
    };
    k.complete && k.naturalWidth !== 0 ? x() : k.addEventListener("load", x);
  }
  if (["audio", "video"].includes(f)) {
    const k = y;
    k.rr_mediaState = e.paused ? "paused" : "played", k.rr_mediaCurrentTime = e.currentTime, k.rr_mediaPlaybackRate = e.playbackRate, k.rr_mediaMuted = e.muted, k.rr_mediaLoop = e.loop, k.rr_mediaVolume = e.volume;
  }
  if (d || (e.scrollLeft && (y.rr_scrollLeft = e.scrollLeft), e.scrollTop && (y.rr_scrollTop = e.scrollTop)), g) {
    const { width: k, height: L } = e.getBoundingClientRect();
    y = {
      class: y.class,
      rr_width: `${k}px`,
      rr_height: `${L}px`
    };
  }
  f === "iframe" && !h(y.src) && (e.contentDocument || (y.rr_src = y.src), delete y.src);
  let w;
  try {
    customElements.get(f) && (w = !0);
  } catch {
  }
  return {
    type: lt.Element,
    tagName: f,
    attributes: y,
    childNodes: [],
    isSVG: Wk(e) || void 0,
    needBlock: g,
    rootId: p,
    isCustom: w
  };
}
function He(e) {
  return e == null ? "" : e.toLowerCase();
}
function _p(e) {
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
function Jk(e, t) {
  if (t.comment && e.type === lt.Comment)
    return !0;
  if (e.type === lt.Element) {
    if (t.script && // script tag
    (e.tagName === "script" || // (module)preload link
    e.tagName === "link" && (e.attributes.rel === "preload" && e.attributes.as === "script" || e.attributes.rel === "modulepreload") || // prefetch link
    e.tagName === "link" && e.attributes.rel === "prefetch" && typeof e.attributes.href == "string" && Mp(e.attributes.href) === "js"))
      return !0;
    if (t.headFavicon && (e.tagName === "link" && e.attributes.rel === "shortcut icon" || e.tagName === "meta" && (He(e.attributes.name).match(
      /^msapplication-tile(image|color)$/
    ) || He(e.attributes.name) === "application-name" || He(e.attributes.rel) === "icon" || He(e.attributes.rel) === "apple-touch-icon" || He(e.attributes.rel) === "shortcut icon")))
      return !0;
    if (e.tagName === "meta") {
      if (t.headMetaDescKeywords && He(e.attributes.name).match(/^description|keywords$/))
        return !0;
      if (t.headMetaSocial && (He(e.attributes.property).match(/^(og|twitter|fb):/) || // og = opengraph (facebook)
      He(e.attributes.name).match(/^(og|twitter):/) || He(e.attributes.name) === "pinterest"))
        return !0;
      if (t.headMetaRobots && (He(e.attributes.name) === "robots" || He(e.attributes.name) === "googlebot" || He(e.attributes.name) === "bingbot"))
        return !0;
      if (t.headMetaHttpEquiv && e.attributes["http-equiv"] !== void 0)
        return !0;
      if (t.headMetaAuthorship && (He(e.attributes.name) === "author" || He(e.attributes.name) === "generator" || He(e.attributes.name) === "framework" || He(e.attributes.name) === "publisher" || He(e.attributes.name) === "progid" || He(e.attributes.property).match(/^article:/) || He(e.attributes.property).match(/^product:/)))
        return !0;
      if (t.headMetaVerification && (He(e.attributes.name) === "google-site-verification" || He(e.attributes.name) === "yandex-verification" || He(e.attributes.name) === "csrf-token" || He(e.attributes.name) === "p:domain_verify" || He(e.attributes.name) === "verify-v1" || He(e.attributes.name) === "verification" || He(e.attributes.name) === "shopify-checkout-api-token"))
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
    blockSelector: s,
    maskTextClass: o,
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
    onSerialize: M,
    onIframeLoad: w,
    iframeLoadTimeout: k = 5e3,
    onStylesheetLoad: L,
    stylesheetLoadTimeout: S = 5e3,
    keepIframeSrcFn: x = () => !1,
    newlyAddedElement: A = !1,
    cssCaptured: P = !1
  } = t;
  let { needsMask: $ } = t, { preserveWhiteSpace: z = !0 } = t;
  $ || ($ = Lp(
    e,
    o,
    c,
    $ === void 0
  ));
  const ne = Vk(e, {
    doc: r,
    mirror: n,
    blockClass: i,
    blockSelector: s,
    needsMask: $,
    inlineStylesheet: u,
    maskInputOptions: a,
    maskTextFn: h,
    maskInputFn: d,
    dataURLOptions: g,
    inlineImages: f,
    recordCanvas: y,
    keepIframeSrcFn: x,
    newlyAddedElement: A,
    cssCaptured: P
  });
  if (!ne)
    return console.warn(e, "not serialized"), null;
  let J;
  n.hasNode(e) ? J = n.getId(e) : Jk(ne, p) || !z && ne.type === lt.Text && !ne.textContent.replace(/^\s+|\s+$/gm, "").length ? J = yi : J = Rp();
  const _ = Object.assign(ne, { id: J });
  if (n.add(e, _), J === yi)
    return null;
  M && M(e);
  let ze = !l;
  if (_.type === lt.Element) {
    ze = ze && !_.needBlock, delete _.needBlock;
    const me = vt.shadowRoot(e);
    me && pi(me) && (_.isShadowHost = !0);
  }
  if ((_.type === lt.Document || _.type === lt.Element) && ze) {
    p.headWhitespace && _.type === lt.Element && _.tagName === "head" && (z = !1);
    const me = {
      doc: r,
      mirror: n,
      blockClass: i,
      blockSelector: s,
      needsMask: $,
      maskTextClass: o,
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
      preserveWhiteSpace: z,
      onSerialize: M,
      onIframeLoad: w,
      iframeLoadTimeout: k,
      onStylesheetLoad: L,
      stylesheetLoadTimeout: S,
      keepIframeSrcFn: x,
      cssCaptured: !1
    };
    if (!(_.type === lt.Element && _.tagName === "textarea" && _.attributes.value !== void 0)) {
      _.type === lt.Element && _.attributes._cssText !== void 0 && typeof _.attributes._cssText == "string" && (me.cssCaptured = !0);
      for (const _e of Array.from(vt.childNodes(e))) {
        const Fe = zn(_e, me);
        Fe && _.childNodes.push(Fe);
      }
    }
    let fe = null;
    if (Sp(e) && (fe = vt.shadowRoot(e)))
      for (const _e of Array.from(vt.childNodes(fe))) {
        const Fe = zn(_e, me);
        Fe && (pi(fe) && (Fe.isShadow = !0), _.childNodes.push(Fe));
      }
  }
  const Ye = vt.parentNode(e);
  return Ye && di(Ye) && pi(Ye) && (_.isShadow = !0), _.type === lt.Element && _.tagName === "iframe" && Hk(
    e,
    () => {
      const me = e.contentDocument;
      if (me && w) {
        const fe = zn(me, {
          doc: me,
          mirror: n,
          blockClass: i,
          blockSelector: s,
          needsMask: $,
          maskTextClass: o,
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
          preserveWhiteSpace: z,
          onSerialize: M,
          onIframeLoad: w,
          iframeLoadTimeout: k,
          onStylesheetLoad: L,
          stylesheetLoadTimeout: S,
          keepIframeSrcFn: x
        });
        fe && w(
          e,
          fe
        );
      }
    },
    k
  ), _.type === lt.Element && _.tagName === "link" && typeof _.attributes.rel == "string" && (_.attributes.rel === "stylesheet" || _.attributes.rel === "preload" && typeof _.attributes.href == "string" && Mp(_.attributes.href) === "css") && Yk(
    e,
    () => {
      if (L) {
        const me = zn(e, {
          doc: r,
          mirror: n,
          blockClass: i,
          blockSelector: s,
          needsMask: $,
          maskTextClass: o,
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
          preserveWhiteSpace: z,
          onSerialize: M,
          onIframeLoad: w,
          iframeLoadTimeout: k,
          onStylesheetLoad: L,
          stylesheetLoadTimeout: S,
          keepIframeSrcFn: x
        });
        me && L(
          e,
          me
        );
      }
    },
    S
  ), _;
}
function Zk(e, t) {
  const {
    mirror: r = new Cp(),
    blockClass: n = "rr-block",
    blockSelector: i = null,
    maskTextClass: s = "rr-mask",
    maskTextSelector: o = null,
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
    onIframeLoad: M,
    iframeLoadTimeout: w,
    onStylesheetLoad: k,
    stylesheetLoadTimeout: L,
    keepIframeSrcFn: S = () => !1
  } = t, x = a === !0 ? {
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
  } : a, A = _p(p);
  return zn(e, {
    doc: e,
    mirror: r,
    blockClass: n,
    blockSelector: i,
    maskTextClass: s,
    maskTextSelector: o,
    skipChild: !1,
    inlineStylesheet: c,
    maskInputOptions: x,
    maskTextFn: h,
    maskInputFn: d,
    slimDOMOptions: A,
    dataURLOptions: g,
    inlineImages: l,
    recordCanvas: u,
    preserveWhiteSpace: f,
    onSerialize: y,
    onIframeLoad: M,
    iframeLoadTimeout: w,
    onStylesheetLoad: k,
    stylesheetLoadTimeout: L,
    keepIframeSrcFn: S,
    newlyAddedElement: !1
  });
}
function Qk(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function ev(e) {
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
var Yi = { exports: {} }, cu;
function tv() {
  if (cu) return Yi.exports;
  cu = 1;
  var e = String, t = function() {
    return { isColorSupported: !1, reset: e, bold: e, dim: e, italic: e, underline: e, inverse: e, hidden: e, strikethrough: e, black: e, red: e, green: e, yellow: e, blue: e, magenta: e, cyan: e, white: e, gray: e, bgBlack: e, bgRed: e, bgGreen: e, bgYellow: e, bgBlue: e, bgMagenta: e, bgCyan: e, bgWhite: e };
  };
  return Yi.exports = t(), Yi.exports.createColors = t, Yi.exports;
}
const rv = {}, nv = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: rv
}, Symbol.toStringTag, { value: "Module" })), sr = /* @__PURE__ */ ev(nv);
var Co, uu;
function el() {
  if (uu) return Co;
  uu = 1;
  let e = /* @__PURE__ */ tv(), t = sr;
  class r extends Error {
    constructor(i, s, o, c, l, u) {
      super(i), this.name = "CssSyntaxError", this.reason = i, l && (this.file = l), c && (this.source = c), u && (this.plugin = u), typeof s < "u" && typeof o < "u" && (typeof s == "number" ? (this.line = s, this.column = o) : (this.line = s.line, this.column = s.column, this.endLine = o.line, this.endColumn = o.column)), this.setMessage(), Error.captureStackTrace && Error.captureStackTrace(this, r);
    }
    setMessage() {
      this.message = this.plugin ? this.plugin + ": " : "", this.message += this.file ? this.file : "<css input>", typeof this.line < "u" && (this.message += ":" + this.line + ":" + this.column), this.message += ": " + this.reason;
    }
    showSourceCode(i) {
      if (!this.source) return "";
      let s = this.source;
      i == null && (i = e.isColorSupported), t && i && (s = t(s));
      let o = s.split(/\r?\n/), c = Math.max(this.line - 3, 0), l = Math.min(this.line + 2, o.length), u = String(l).length, a, h;
      if (i) {
        let { bold: d, gray: p, red: g } = e.createColors(!0);
        a = (f) => d(g(f)), h = (f) => p(f);
      } else
        a = h = (d) => d;
      return o.slice(c, l).map((d, p) => {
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
  return Co = r, r.default = r, Co;
}
var Vi = {}, du;
function tl() {
  return du || (du = 1, Vi.isClean = Symbol("isClean"), Vi.my = Symbol("my")), Vi;
}
var Mo, pu;
function Ip() {
  if (pu) return Mo;
  pu = 1;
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
        let u = this.raw(i, null, "indent");
        if (u.length)
          for (let a = 0; a < l; a++) o += u;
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
        let l = i.nodes[c], u = this.raw(l, "before");
        u && this.builder(u), this.stringify(l, s !== c || o);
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
      let u = i.root();
      if (u.rawCache || (u.rawCache = {}), typeof u.rawCache[o] < "u")
        return u.rawCache[o];
      if (o === "before" || o === "after")
        return this.beforeAfter(i, o);
      {
        let a = "raw" + t(o);
        this[a] ? c = this[a](u, i) : u.walk((h) => {
          if (c = h.raws[s], typeof c < "u") return !1;
        });
      }
      return typeof c > "u" && (c = e[o]), u.rawCache[o] = c, c;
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
  return Mo = r, r.default = r, Mo;
}
var Ro, hu;
function Ss() {
  if (hu) return Ro;
  hu = 1;
  let e = Ip();
  function t(r, n) {
    new e(n).stringify(r);
  }
  return Ro = t, t.default = t, Ro;
}
var Ao, fu;
function Es() {
  if (fu) return Ao;
  fu = 1;
  let { isClean: e, my: t } = tl(), r = el(), n = Ip(), i = Ss();
  function s(c, l) {
    let u = new c.constructor();
    for (let a in c) {
      if (!Object.prototype.hasOwnProperty.call(c, a) || a === "proxyCache") continue;
      let h = c[a], d = typeof h;
      a === "parent" && d === "object" ? l && (u[a] = l) : a === "source" ? u[a] = h : Array.isArray(h) ? u[a] = h.map((p) => s(p, u)) : (d === "object" && h !== null && (h = s(h)), u[a] = h);
    }
    return u;
  }
  class o {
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
      let u = s(this);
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
  return Ao = o, o.default = o, Ao;
}
var To, mu;
function Cs() {
  if (mu) return To;
  mu = 1;
  let e = Es();
  class t extends e {
    constructor(n) {
      n && typeof n.value < "u" && typeof n.value != "string" && (n = { ...n, value: String(n.value) }), super(n), this.type = "decl";
    }
    get variable() {
      return this.prop.startsWith("--") || this.prop[0] === "$";
    }
  }
  return To = t, t.default = t, To;
}
var Lo, gu;
function iv() {
  if (gu) return Lo;
  gu = 1;
  let e = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";
  return Lo = { nanoid: (n = 21) => {
    let i = "", s = n;
    for (; s--; )
      i += e[Math.random() * 64 | 0];
    return i;
  }, customAlphabet: (n, i = 21) => (s = i) => {
    let o = "", c = s;
    for (; c--; )
      o += n[Math.random() * n.length | 0];
    return o;
  } }, Lo;
}
var _o, yu;
function Op() {
  if (yu) return _o;
  yu = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = sr, { existsSync: r, readFileSync: n } = sr, { dirname: i, join: s } = sr;
  function o(l) {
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
        return o(u.substr(RegExp.lastMatch.length));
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
          return u && (h = s(i(u), h)), this.loadFile(h);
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
  return _o = c, c.default = c, _o;
}
var Io, bu;
function Ms() {
  if (bu) return Io;
  bu = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = sr, { fileURLToPath: r, pathToFileURL: n } = sr, { isAbsolute: i, resolve: s } = sr, { nanoid: o } = /* @__PURE__ */ iv(), c = sr, l = el(), u = Op(), a = Symbol("fromOffsetCache"), h = !!(e && t), d = !!(s && i);
  class p {
    constructor(f, y = {}) {
      if (f === null || typeof f > "u" || typeof f == "object" && !f.toString)
        throw new Error(`PostCSS received ${f} instead of CSS string`);
      if (this.css = f.toString(), this.css[0] === "\uFEFF" || this.css[0] === "￾" ? (this.hasBOM = !0, this.css = this.css.slice(1)) : this.hasBOM = !1, y.from && (!d || /^\w+:\/\//.test(y.from) || i(y.from) ? this.file = y.from : this.file = s(y.from)), d && h) {
        let M = new u(this.css, y);
        if (M.text) {
          this.map = M;
          let w = M.consumer().file;
          !this.file && w && (this.file = this.mapResolve(w));
        }
      }
      this.file || (this.id = "<input css " + o(6) + ">"), this.map && (this.map.file = this.from);
    }
    error(f, y, M, w = {}) {
      let k, L, S;
      if (y && typeof y == "object") {
        let A = y, P = M;
        if (typeof A.offset == "number") {
          let $ = this.fromOffset(A.offset);
          y = $.line, M = $.col;
        } else
          y = A.line, M = A.column;
        if (typeof P.offset == "number") {
          let $ = this.fromOffset(P.offset);
          L = $.line, S = $.col;
        } else
          L = P.line, S = P.column;
      } else if (!M) {
        let A = this.fromOffset(y);
        y = A.line, M = A.col;
      }
      let x = this.origin(y, M, L, S);
      return x ? k = new l(
        f,
        x.endLine === void 0 ? x.line : { column: x.column, line: x.line },
        x.endLine === void 0 ? x.column : { column: x.endColumn, line: x.endLine },
        x.source,
        x.file,
        w.plugin
      ) : k = new l(
        f,
        L === void 0 ? y : { column: M, line: y },
        L === void 0 ? M : { column: S, line: L },
        this.css,
        this.file,
        w.plugin
      ), k.input = { column: M, endColumn: S, endLine: L, line: y, source: this.css }, this.file && (n && (k.input.url = n(this.file).toString()), k.input.file = this.file), k;
    }
    fromOffset(f) {
      let y, M;
      if (this[a])
        M = this[a];
      else {
        let k = this.css.split(`
`);
        M = new Array(k.length);
        let L = 0;
        for (let S = 0, x = k.length; S < x; S++)
          M[S] = L, L += k[S].length + 1;
        this[a] = M;
      }
      y = M[M.length - 1];
      let w = 0;
      if (f >= y)
        w = M.length - 1;
      else {
        let k = M.length - 2, L;
        for (; w < k; )
          if (L = w + (k - w >> 1), f < M[L])
            k = L - 1;
          else if (f >= M[L + 1])
            w = L + 1;
          else {
            w = L;
            break;
          }
      }
      return {
        col: f - M[w] + 1,
        line: w + 1
      };
    }
    mapResolve(f) {
      return /^\w+:\/\//.test(f) ? f : s(this.map.consumer().sourceRoot || this.map.root || ".", f);
    }
    origin(f, y, M, w) {
      if (!this.map) return !1;
      let k = this.map.consumer(), L = k.originalPositionFor({ column: y, line: f });
      if (!L.source) return !1;
      let S;
      typeof M == "number" && (S = k.originalPositionFor({ column: w, line: M }));
      let x;
      i(L.source) ? x = n(L.source) : x = new URL(
        L.source,
        this.map.consumer().sourceRoot || n(this.map.mapFile)
      );
      let A = {
        column: L.column,
        endColumn: S && S.column,
        endLine: S && S.line,
        line: L.line,
        url: x.toString()
      };
      if (x.protocol === "file:")
        if (r)
          A.file = r(x);
        else
          throw new Error("file: protocol is not available in this PostCSS build");
      let P = k.sourceContentFor(L.source);
      return P && (A.source = P), A;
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
  return Io = p, p.default = p, c && c.registerInput && c.registerInput(p), Io;
}
var Oo, ku;
function Np() {
  if (ku) return Oo;
  ku = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = sr, { dirname: r, relative: n, resolve: i, sep: s } = sr, { pathToFileURL: o } = sr, c = Ms(), l = !!(e && t), u = !!(r && i && n && s);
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
      }, y, M;
      this.stringify(this.root, (w, k, L) => {
        if (this.css += w, k && L !== "end" && (f.generated.line = d, f.generated.column = p - 1, k.source && k.source.start ? (f.source = this.sourcePath(k), f.original.line = k.source.start.line, f.original.column = k.source.start.column - 1, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, this.map.addMapping(f))), y = w.match(/\n/g), y ? (d += y.length, M = w.lastIndexOf(`
`), p = w.length - M) : p += w.length, k && L !== "start") {
          let S = k.parent || { raws: {} };
          (!(k.type === "decl" || k.type === "atrule" && !k.nodes) || k !== S.last || S.raws.semicolon) && (k.source && k.source.end ? (f.source = this.sourcePath(k), f.original.line = k.source.end.line, f.original.column = k.source.end.column - 1, f.generated.line = d, f.generated.column = p - 2, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, f.generated.line = d, f.generated.column = p - 1, this.map.addMapping(f)));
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
      if (o) {
        let g = o(d).toString();
        return this.memoizedFileURLs.set(d, g), g;
      } else
        throw new Error(
          "`map.absolute` option is not available in this PostCSS build"
        );
    }
    toUrl(d) {
      let p = this.memoizedURLs.get(d);
      if (p) return p;
      s === "\\" && (d = d.replace(/\\/g, "/"));
      let g = encodeURI(d).replace(/[#?]/g, encodeURIComponent);
      return this.memoizedURLs.set(d, g), g;
    }
  }
  return Oo = a, Oo;
}
var No, vu;
function Rs() {
  if (vu) return No;
  vu = 1;
  let e = Es();
  class t extends e {
    constructor(n) {
      super(n), this.type = "comment";
    }
  }
  return No = t, t.default = t, No;
}
var Po, wu;
function fn() {
  if (wu) return Po;
  wu = 1;
  let { isClean: e, my: t } = tl(), r = Cs(), n = Rs(), i = Es(), s, o, c, l;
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
            ...f.map((y) => typeof y == "function" ? (M, w) => y(M.toProxy(), w) : y)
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
      for (let w of y) this.proxyOf.nodes.splice(f + 1, 0, w);
      let M;
      for (let w in this.indexes)
        M = this.indexes[w], f < M && (this.indexes[w] = M + y.length);
      return this.markDirty(), this;
    }
    insertBefore(p, g) {
      let f = this.index(p), y = f === 0 ? "prepend" : !1, M = this.normalize(g, this.proxyOf.nodes[f], y).reverse();
      f = this.index(p);
      for (let k of M) this.proxyOf.nodes.splice(f, 0, k);
      let w;
      for (let k in this.indexes)
        w = this.indexes[k], f <= w && (this.indexes[k] = w + M.length);
      return this.markDirty(), this;
    }
    normalize(p, g) {
      if (typeof p == "string")
        p = u(s(p).nodes);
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
  return h.registerParse = (d) => {
    s = d;
  }, h.registerRule = (d) => {
    o = d;
  }, h.registerAtRule = (d) => {
    c = d;
  }, h.registerRoot = (d) => {
    l = d;
  }, Po = h, h.default = h, h.rebuild = (d) => {
    d.type === "atrule" ? Object.setPrototypeOf(d, c.prototype) : d.type === "rule" ? Object.setPrototypeOf(d, o.prototype) : d.type === "decl" ? Object.setPrototypeOf(d, r.prototype) : d.type === "comment" ? Object.setPrototypeOf(d, n.prototype) : d.type === "root" && Object.setPrototypeOf(d, l.prototype), d[t] = !0, d.nodes && d.nodes.forEach((p) => {
      h.rebuild(p);
    });
  }, Po;
}
var zo, xu;
function rl() {
  if (xu) return zo;
  xu = 1;
  let e = fn(), t, r;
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
  }, zo = n, n.default = n, zo;
}
var $o, Su;
function Pp() {
  if (Su) return $o;
  Su = 1;
  let e = {};
  return $o = function(r) {
    e[r] || (e[r] = !0, typeof console < "u" && console.warn && console.warn(r));
  }, $o;
}
var Do, Eu;
function zp() {
  if (Eu) return Do;
  Eu = 1;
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
  return Do = e, e.default = e, Do;
}
var Fo, Cu;
function nl() {
  if (Cu) return Fo;
  Cu = 1;
  let e = zp();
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
  return Fo = t, t.default = t, Fo;
}
var Uo, Mu;
function sv() {
  if (Mu) return Uo;
  Mu = 1;
  const e = 39, t = 34, r = 92, n = 47, i = 10, s = 32, o = 12, c = 9, l = 13, u = 91, a = 93, h = 40, d = 41, p = 123, g = 125, f = 59, y = 42, M = 58, w = 64, k = /[\t\n\f\r "#'()/;[\\\]{}]/g, L = /[\t\n\f\r !"#'():;@[\\\]{}]|\/(?=\*)/g, S = /.[\r\n"'(/\\]/, x = /[\da-f]/i;
  return Uo = function(P, $ = {}) {
    let z = P.css.valueOf(), ne = $.ignoreErrors, J, _, ze, Ye, me, fe, _e, Fe, Ne, ge, rt = z.length, U = 0, Q = [], K = [];
    function je() {
      return U;
    }
    function de(ae) {
      throw P.error("Unclosed " + ae, U);
    }
    function se() {
      return K.length === 0 && U >= rt;
    }
    function Xe(ae) {
      if (K.length) return K.pop();
      if (U >= rt) return;
      let $e = ae ? ae.ignoreUnclosed : !1;
      switch (J = z.charCodeAt(U), J) {
        case i:
        case s:
        case c:
        case l:
        case o: {
          _ = U;
          do
            _ += 1, J = z.charCodeAt(_);
          while (J === s || J === i || J === c || J === l || J === o);
          ge = ["space", z.slice(U, _)], U = _ - 1;
          break;
        }
        case u:
        case a:
        case p:
        case g:
        case M:
        case f:
        case d: {
          let we = String.fromCharCode(J);
          ge = [we, we, U];
          break;
        }
        case h: {
          if (Fe = Q.length ? Q.pop()[1] : "", Ne = z.charCodeAt(U + 1), Fe === "url" && Ne !== e && Ne !== t && Ne !== s && Ne !== i && Ne !== c && Ne !== o && Ne !== l) {
            _ = U;
            do {
              if (fe = !1, _ = z.indexOf(")", _ + 1), _ === -1)
                if (ne || $e) {
                  _ = U;
                  break;
                } else
                  de("bracket");
              for (_e = _; z.charCodeAt(_e - 1) === r; )
                _e -= 1, fe = !fe;
            } while (fe);
            ge = ["brackets", z.slice(U, _ + 1), U, _], U = _;
          } else
            _ = z.indexOf(")", U + 1), Ye = z.slice(U, _ + 1), _ === -1 || S.test(Ye) ? ge = ["(", "(", U] : (ge = ["brackets", Ye, U, _], U = _);
          break;
        }
        case e:
        case t: {
          ze = J === e ? "'" : '"', _ = U;
          do {
            if (fe = !1, _ = z.indexOf(ze, _ + 1), _ === -1)
              if (ne || $e) {
                _ = U + 1;
                break;
              } else
                de("string");
            for (_e = _; z.charCodeAt(_e - 1) === r; )
              _e -= 1, fe = !fe;
          } while (fe);
          ge = ["string", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        case w: {
          k.lastIndex = U + 1, k.test(z), k.lastIndex === 0 ? _ = z.length - 1 : _ = k.lastIndex - 2, ge = ["at-word", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        case r: {
          for (_ = U, me = !0; z.charCodeAt(_ + 1) === r; )
            _ += 1, me = !me;
          if (J = z.charCodeAt(_ + 1), me && J !== n && J !== s && J !== i && J !== c && J !== l && J !== o && (_ += 1, x.test(z.charAt(_)))) {
            for (; x.test(z.charAt(_ + 1)); )
              _ += 1;
            z.charCodeAt(_ + 1) === s && (_ += 1);
          }
          ge = ["word", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        default: {
          J === n && z.charCodeAt(U + 1) === y ? (_ = z.indexOf("*/", U + 2) + 1, _ === 0 && (ne || $e ? _ = z.length : de("comment")), ge = ["comment", z.slice(U, _ + 1), U, _], U = _) : (L.lastIndex = U + 1, L.test(z), L.lastIndex === 0 ? _ = z.length - 1 : _ = L.lastIndex - 2, ge = ["word", z.slice(U, _ + 1), U, _], Q.push(ge), U = _);
          break;
        }
      }
      return U++, ge;
    }
    function ht(ae) {
      K.push(ae);
    }
    return {
      back: ht,
      endOfFile: se,
      nextToken: Xe,
      position: je
    };
  }, Uo;
}
var Bo, Ru;
function il() {
  if (Ru) return Bo;
  Ru = 1;
  let e = fn();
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
  return Bo = t, t.default = t, e.registerAtRule(t), Bo;
}
var qo, Au;
function wi() {
  if (Au) return qo;
  Au = 1;
  let e = fn(), t, r;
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
          for (let u of l)
            u.raws.before = o.raws.before;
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
  }, qo = n, n.default = n, e.registerRoot(n), qo;
}
var Wo, Tu;
function $p() {
  if (Tu) return Wo;
  Tu = 1;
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
      let i = [], s = "", o = !1, c = 0, l = !1, u = "", a = !1;
      for (let h of t)
        a ? a = !1 : h === "\\" ? a = !0 : l ? h === u && (l = !1) : h === '"' || h === "'" ? (l = !0, u = h) : h === "(" ? c += 1 : h === ")" ? c > 0 && (c -= 1) : c === 0 && r.includes(h) && (o = !0), o ? (s !== "" && i.push(s.trim()), s = "", o = !1) : s += h;
      return (n || s !== "") && i.push(s.trim()), i;
    }
  };
  return Wo = e, e.default = e, Wo;
}
var jo, Lu;
function sl() {
  if (Lu) return jo;
  Lu = 1;
  let e = fn(), t = $p();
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
  return jo = r, r.default = r, e.registerRule(r), jo;
}
var Ho, _u;
function ov() {
  if (_u) return Ho;
  _u = 1;
  let e = Cs(), t = sv(), r = Rs(), n = il(), i = wi(), s = sl();
  const o = {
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
      let d, p, g, f = !1, y = !1, M = [], w = [];
      for (; !this.tokenizer.endOfFile(); ) {
        if (a = this.tokenizer.nextToken(), d = a[0], d === "(" || d === "[" ? w.push(d === "(" ? ")" : "]") : d === "{" && w.length > 0 ? w.push("}") : d === w[w.length - 1] && w.pop(), w.length === 0)
          if (d === ";") {
            h.source.end = this.getPosition(a[2]), h.source.end.offset++, this.semicolon = !0;
            break;
          } else if (d === "{") {
            y = !0;
            break;
          } else if (d === "}") {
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
          let k = this.stringFrom(a, w);
          k = this.spacesFromEnd(a) + k, k !== " !important" && (d.raws.important = k);
          break;
        } else if (g[1].toLowerCase() === "important") {
          let k = a.slice(0), L = "";
          for (let S = w; S > 0; S--) {
            let x = k[S][0];
            if (L.trim().indexOf("!") === 0 && x !== "space")
              break;
            L = k.pop()[1] + L;
          }
          L.trim().indexOf("!") === 0 && (d.important = !0, d.raws.important = L, a = k);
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
      let h = !1, d = null, p = !1, g = null, f = [], y = a[1].startsWith("--"), M = [], w = a;
      for (; w; ) {
        if (d = w[0], M.push(w), d === "(" || d === "[")
          g || (g = w), f.push(d === "(" ? ")" : "]");
        else if (y && p && d === "{")
          g || (g = w), f.push("}");
        else if (f.length === 0)
          if (d === ";")
            if (p) {
              this.decl(M, y);
              return;
            } else
              break;
          else if (d === "{") {
            this.rule(M);
            return;
          } else if (d === "}") {
            this.tokenizer.back(M.pop()), h = !0;
            break;
          } else d === ":" && (p = !0);
        else d === f[f.length - 1] && (f.pop(), f.length === 0 && (g = null));
        w = this.tokenizer.nextToken();
      }
      if (this.tokenizer.endOfFile() && (h = !0), f.length > 0 && this.unclosedBracket(g), h && p) {
        if (!y)
          for (; M.length && (w = M[M.length - 1][0], !(w !== "space" && w !== "comment")); )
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
    raw(a, h, d, p) {
      let g, f, y = d.length, M = "", w = !0, k, L;
      for (let S = 0; S < y; S += 1)
        g = d[S], f = g[0], f === "space" && S === y - 1 && !p ? w = !1 : f === "comment" ? (L = d[S - 1] ? d[S - 1][0] : "empty", k = d[S + 1] ? d[S + 1][0] : "empty", !o[L] && !o[k] ? M.slice(-1) === "," ? w = !1 : M += g[1] : w = !1) : M += g[1];
      if (!w) {
        let S = d.reduce((x, A) => x + A[1], "");
        a.raws[h] = { raw: S, value: M };
      }
      a[h] = M;
    }
    rule(a) {
      a.pop();
      let h = new s();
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
  return Ho = l, Ho;
}
var Yo, Iu;
function ol() {
  if (Iu) return Yo;
  Iu = 1;
  let e = fn(), t = ov(), r = Ms();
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
  return Yo = n, n.default = n, e.registerParse(n), Yo;
}
var Vo, Ou;
function Dp() {
  if (Ou) return Vo;
  Ou = 1;
  let { isClean: e, my: t } = tl(), r = Np(), n = Ss(), i = fn(), s = rl(), o = Pp(), c = nl(), l = ol(), u = wi();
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
  function g(L) {
    return typeof L == "object" && typeof L.then == "function";
  }
  function f(L) {
    let S = !1, x = a[L.type];
    return L.type === "decl" ? S = L.prop.toLowerCase() : L.type === "atrule" && (S = L.name.toLowerCase()), S && L.append ? [
      x,
      x + "-" + S,
      p,
      x + "Exit",
      x + "Exit-" + S
    ] : S ? [x, x + "-" + S, x + "Exit", x + "Exit-" + S] : L.append ? [x, p, x + "Exit"] : [x, x + "Exit"];
  }
  function y(L) {
    let S;
    return L.type === "document" ? S = ["Document", p, "DocumentExit"] : L.type === "root" ? S = ["Root", p, "RootExit"] : S = f(L), {
      eventIndex: 0,
      events: S,
      iterator: 0,
      node: L,
      visitorIndex: 0,
      visitors: []
    };
  }
  function M(L) {
    return L[e] = !1, L.nodes && L.nodes.forEach((S) => M(S)), L;
  }
  let w = {};
  class k {
    constructor(S, x, A) {
      this.stringified = !1, this.processed = !1;
      let P;
      if (typeof x == "object" && x !== null && (x.type === "root" || x.type === "document"))
        P = M(x);
      else if (x instanceof k || x instanceof c)
        P = M(x.root), x.map && (typeof A.map > "u" && (A.map = {}), A.map.inline || (A.map.inline = !1), A.map.prev = x.map);
      else {
        let $ = l;
        A.syntax && ($ = A.syntax.parse), A.parser && ($ = A.parser), $.parse && ($ = $.parse);
        try {
          P = $(x, A);
        } catch (z) {
          this.processed = !0, this.error = z;
        }
        P && !P[t] && i.rebuild(P);
      }
      this.result = new c(S, P, A), this.helpers = { ...w, postcss: w, result: this.result }, this.plugins = this.processor.plugins.map(($) => typeof $ == "object" && $.prepare ? { ...$, ...$.prepare(this.result) } : $);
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
    handleError(S, x) {
      let A = this.result.lastPlugin;
      try {
        if (x && x.addToError(S), this.error = S, S.name === "CssSyntaxError" && !S.plugin)
          S.plugin = A.postcssPlugin, S.setMessage();
        else if (A.postcssVersion && process.env.NODE_ENV !== "production") {
          let P = A.postcssPlugin, $ = A.postcssVersion, z = this.result.processor.version, ne = $.split("."), J = z.split(".");
          (ne[0] !== J[0] || parseInt(ne[1]) > parseInt(J[1])) && console.error(
            "Unknown error from PostCSS plugin. Your current PostCSS version is " + z + ", but " + P + " uses " + $ + ". Perhaps this is the source of the error below."
          );
        }
      } catch (P) {
        console && console.error && console.error(P);
      }
      return S;
    }
    prepareVisitors() {
      this.listeners = {};
      let S = (x, A, P) => {
        this.listeners[A] || (this.listeners[A] = []), this.listeners[A].push([x, P]);
      };
      for (let x of this.plugins)
        if (typeof x == "object")
          for (let A in x) {
            if (!h[A] && /^[A-Z]/.test(A))
              throw new Error(
                `Unknown event ${A} in ${x.postcssPlugin}. Try to update PostCSS (${this.processor.version} now).`
              );
            if (!d[A])
              if (typeof x[A] == "object")
                for (let P in x[A])
                  P === "*" ? S(x, A, x[A][P]) : S(
                    x,
                    A + "-" + P.toLowerCase(),
                    x[A][P]
                  );
              else typeof x[A] == "function" && S(x, A, x[A]);
          }
      this.hasListener = Object.keys(this.listeners).length > 0;
    }
    async runAsync() {
      this.plugin = 0;
      for (let S = 0; S < this.plugins.length; S++) {
        let x = this.plugins[S], A = this.runOnRoot(x);
        if (g(A))
          try {
            await A;
          } catch (P) {
            throw this.handleError(P);
          }
      }
      if (this.prepareVisitors(), this.hasListener) {
        let S = this.result.root;
        for (; !S[e]; ) {
          S[e] = !0;
          let x = [y(S)];
          for (; x.length > 0; ) {
            let A = this.visitTick(x);
            if (g(A))
              try {
                await A;
              } catch (P) {
                let $ = x[x.length - 1].node;
                throw this.handleError(P, $);
              }
          }
        }
        if (this.listeners.OnceExit)
          for (let [x, A] of this.listeners.OnceExit) {
            this.result.lastPlugin = x;
            try {
              if (S.type === "document") {
                let P = S.nodes.map(
                  ($) => A($, this.helpers)
                );
                await Promise.all(P);
              } else
                await A(S, this.helpers);
            } catch (P) {
              throw this.handleError(P);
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
            let x = this.result.root.nodes.map(
              (A) => S.Once(A, this.helpers)
            );
            return g(x[0]) ? Promise.all(x) : x;
          }
          return S.Once(this.result.root, this.helpers);
        } else if (typeof S == "function")
          return S(this.result.root, this.result);
      } catch (x) {
        throw this.handleError(x);
      }
    }
    stringify() {
      if (this.error) throw this.error;
      if (this.stringified) return this.result;
      this.stringified = !0, this.sync();
      let S = this.result.opts, x = n;
      S.syntax && (x = S.syntax.stringify), S.stringifier && (x = S.stringifier), x.stringify && (x = x.stringify);
      let P = new r(x, this.result.root, this.result.opts).generate();
      return this.result.css = P[0], this.result.map = P[1], this.result;
    }
    sync() {
      if (this.error) throw this.error;
      if (this.processed) return this.result;
      if (this.processed = !0, this.processing)
        throw this.getAsyncError();
      for (let S of this.plugins) {
        let x = this.runOnRoot(S);
        if (g(x))
          throw this.getAsyncError();
      }
      if (this.prepareVisitors(), this.hasListener) {
        let S = this.result.root;
        for (; !S[e]; )
          S[e] = !0, this.walkSync(S);
        if (this.listeners.OnceExit)
          if (S.type === "document")
            for (let x of S.nodes)
              this.visitSync(this.listeners.OnceExit, x);
          else
            this.visitSync(this.listeners.OnceExit, S);
      }
      return this.result;
    }
    then(S, x) {
      return process.env.NODE_ENV !== "production" && ("from" in this.opts || o(
        "Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning."
      )), this.async().then(S, x);
    }
    toString() {
      return this.css;
    }
    visitSync(S, x) {
      for (let [A, P] of S) {
        this.result.lastPlugin = A;
        let $;
        try {
          $ = P(x, this.helpers);
        } catch (z) {
          throw this.handleError(z, x.proxyOf);
        }
        if (x.type !== "root" && x.type !== "document" && !x.parent)
          return !0;
        if (g($))
          throw this.getAsyncError();
      }
    }
    visitTick(S) {
      let x = S[S.length - 1], { node: A, visitors: P } = x;
      if (A.type !== "root" && A.type !== "document" && !A.parent) {
        S.pop();
        return;
      }
      if (P.length > 0 && x.visitorIndex < P.length) {
        let [z, ne] = P[x.visitorIndex];
        x.visitorIndex += 1, x.visitorIndex === P.length && (x.visitors = [], x.visitorIndex = 0), this.result.lastPlugin = z;
        try {
          return ne(A.toProxy(), this.helpers);
        } catch (J) {
          throw this.handleError(J, A);
        }
      }
      if (x.iterator !== 0) {
        let z = x.iterator, ne;
        for (; ne = A.nodes[A.indexes[z]]; )
          if (A.indexes[z] += 1, !ne[e]) {
            ne[e] = !0, S.push(y(ne));
            return;
          }
        x.iterator = 0, delete A.indexes[z];
      }
      let $ = x.events;
      for (; x.eventIndex < $.length; ) {
        let z = $[x.eventIndex];
        if (x.eventIndex += 1, z === p) {
          A.nodes && A.nodes.length && (A[e] = !0, x.iterator = A.getIterator());
          return;
        } else if (this.listeners[z]) {
          x.visitors = this.listeners[z];
          return;
        }
      }
      S.pop();
    }
    walkSync(S) {
      S[e] = !0;
      let x = f(S);
      for (let A of x)
        if (A === p)
          S.nodes && S.each((P) => {
            P[e] || this.walkSync(P);
          });
        else {
          let P = this.listeners[A];
          if (P && this.visitSync(P, S.toProxy()))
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
  return k.registerPostcss = (L) => {
    w = L;
  }, Vo = k, k.default = k, u.registerLazyResult(k), s.registerLazyResult(k), Vo;
}
var Ko, Nu;
function av() {
  if (Nu) return Ko;
  Nu = 1;
  let e = Np(), t = Ss(), r = Pp(), n = ol();
  const i = nl();
  class s {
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
  return Ko = s, s.default = s, Ko;
}
var Go, Pu;
function lv() {
  if (Pu) return Go;
  Pu = 1;
  let e = av(), t = Dp(), r = rl(), n = wi();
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
  return Go = i, i.default = i, n.registerProcessor(i), r.registerProcessor(i), Go;
}
var Xo, zu;
function cv() {
  if (zu) return Xo;
  zu = 1;
  let e = Cs(), t = Op(), r = Rs(), n = il(), i = Ms(), s = wi(), o = sl();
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
  return Xo = c, c.default = c, Xo;
}
var Jo, $u;
function uv() {
  if ($u) return Jo;
  $u = 1;
  let e = el(), t = Cs(), r = Dp(), n = fn(), i = lv(), s = Ss(), o = cv(), c = rl(), l = zp(), u = Rs(), a = il(), h = nl(), d = Ms(), p = ol(), g = $p(), f = sl(), y = wi(), M = Es();
  function w(...k) {
    return k.length === 1 && Array.isArray(k[0]) && (k = k[0]), new i(k);
  }
  return w.plugin = function(L, S) {
    let x = !1;
    function A(...$) {
      console && console.warn && !x && (x = !0, console.warn(
        L + `: postcss.plugin was deprecated. Migration guide:
https://evilmartians.com/chronicles/postcss-8-plugin-migration`
      ), process.env.LANG && process.env.LANG.startsWith("cn") && console.warn(
        L + `: 里面 postcss.plugin 被弃用. 迁移指南:
https://www.w3ctech.com/topic/2226`
      ));
      let z = S(...$);
      return z.postcssPlugin = L, z.postcssVersion = new i().version, z;
    }
    let P;
    return Object.defineProperty(A, "postcss", {
      get() {
        return P || (P = A()), P;
      }
    }), A.process = function($, z, ne) {
      return w([A(ne)]).process($, z);
    }, A;
  }, w.stringify = s, w.parse = p, w.fromJSON = o, w.list = g, w.comment = (k) => new u(k), w.atRule = (k) => new a(k), w.decl = (k) => new t(k), w.rule = (k) => new f(k), w.root = (k) => new y(k), w.document = (k) => new c(k), w.CssSyntaxError = e, w.Declaration = t, w.Container = n, w.Processor = i, w.Document = c, w.Comment = u, w.Warning = l, w.AtRule = a, w.Result = h, w.Input = d, w.Rule = f, w.Root = y, w.Node = M, r.registerPostcss(w), Jo = w, w.default = w, Jo;
}
var dv = uv();
const Ze = /* @__PURE__ */ Qk(dv);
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
var pv = Object.defineProperty, hv = (e, t, r) => t in e ? pv(e, t, { enumerable: !0, configurable: !0, writable: !0, value: r }) : e[t] = r, Vt = (e, t, r) => hv(e, typeof t != "symbol" ? t + "" : t, r);
Date.now().toString();
function fv(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function mv(e) {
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
var Ki = { exports: {} }, Du;
function gv() {
  if (Du) return Ki.exports;
  Du = 1;
  var e = String, t = function() {
    return { isColorSupported: !1, reset: e, bold: e, dim: e, italic: e, underline: e, inverse: e, hidden: e, strikethrough: e, black: e, red: e, green: e, yellow: e, blue: e, magenta: e, cyan: e, white: e, gray: e, bgBlack: e, bgRed: e, bgGreen: e, bgYellow: e, bgBlue: e, bgMagenta: e, bgCyan: e, bgWhite: e };
  };
  return Ki.exports = t(), Ki.exports.createColors = t, Ki.exports;
}
const yv = {}, bv = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: yv
}, Symbol.toStringTag, { value: "Module" })), or = /* @__PURE__ */ mv(bv);
var Zo, Fu;
function al() {
  if (Fu) return Zo;
  Fu = 1;
  let e = /* @__PURE__ */ gv(), t = or;
  class r extends Error {
    constructor(i, s, o, c, l, u) {
      super(i), this.name = "CssSyntaxError", this.reason = i, l && (this.file = l), c && (this.source = c), u && (this.plugin = u), typeof s < "u" && typeof o < "u" && (typeof s == "number" ? (this.line = s, this.column = o) : (this.line = s.line, this.column = s.column, this.endLine = o.line, this.endColumn = o.column)), this.setMessage(), Error.captureStackTrace && Error.captureStackTrace(this, r);
    }
    setMessage() {
      this.message = this.plugin ? this.plugin + ": " : "", this.message += this.file ? this.file : "<css input>", typeof this.line < "u" && (this.message += ":" + this.line + ":" + this.column), this.message += ": " + this.reason;
    }
    showSourceCode(i) {
      if (!this.source) return "";
      let s = this.source;
      i == null && (i = e.isColorSupported), t && i && (s = t(s));
      let o = s.split(/\r?\n/), c = Math.max(this.line - 3, 0), l = Math.min(this.line + 2, o.length), u = String(l).length, a, h;
      if (i) {
        let { bold: d, gray: p, red: g } = e.createColors(!0);
        a = (f) => d(g(f)), h = (f) => p(f);
      } else
        a = h = (d) => d;
      return o.slice(c, l).map((d, p) => {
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
  return Zo = r, r.default = r, Zo;
}
var Gi = {}, Uu;
function ll() {
  return Uu || (Uu = 1, Gi.isClean = Symbol("isClean"), Gi.my = Symbol("my")), Gi;
}
var Qo, Bu;
function Fp() {
  if (Bu) return Qo;
  Bu = 1;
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
        let u = this.raw(i, null, "indent");
        if (u.length)
          for (let a = 0; a < l; a++) o += u;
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
        let l = i.nodes[c], u = this.raw(l, "before");
        u && this.builder(u), this.stringify(l, s !== c || o);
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
      let u = i.root();
      if (u.rawCache || (u.rawCache = {}), typeof u.rawCache[o] < "u")
        return u.rawCache[o];
      if (o === "before" || o === "after")
        return this.beforeAfter(i, o);
      {
        let a = "raw" + t(o);
        this[a] ? c = this[a](u, i) : u.walk((h) => {
          if (c = h.raws[s], typeof c < "u") return !1;
        });
      }
      return typeof c > "u" && (c = e[o]), u.rawCache[o] = c, c;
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
  return Qo = r, r.default = r, Qo;
}
var ea, qu;
function As() {
  if (qu) return ea;
  qu = 1;
  let e = Fp();
  function t(r, n) {
    new e(n).stringify(r);
  }
  return ea = t, t.default = t, ea;
}
var ta, Wu;
function Ts() {
  if (Wu) return ta;
  Wu = 1;
  let { isClean: e, my: t } = ll(), r = al(), n = Fp(), i = As();
  function s(c, l) {
    let u = new c.constructor();
    for (let a in c) {
      if (!Object.prototype.hasOwnProperty.call(c, a) || a === "proxyCache") continue;
      let h = c[a], d = typeof h;
      a === "parent" && d === "object" ? l && (u[a] = l) : a === "source" ? u[a] = h : Array.isArray(h) ? u[a] = h.map((p) => s(p, u)) : (d === "object" && h !== null && (h = s(h)), u[a] = h);
    }
    return u;
  }
  class o {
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
      let u = s(this);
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
  return ta = o, o.default = o, ta;
}
var ra, ju;
function Ls() {
  if (ju) return ra;
  ju = 1;
  let e = Ts();
  class t extends e {
    constructor(n) {
      n && typeof n.value < "u" && typeof n.value != "string" && (n = { ...n, value: String(n.value) }), super(n), this.type = "decl";
    }
    get variable() {
      return this.prop.startsWith("--") || this.prop[0] === "$";
    }
  }
  return ra = t, t.default = t, ra;
}
var na, Hu;
function kv() {
  if (Hu) return na;
  Hu = 1;
  let e = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";
  return na = { nanoid: (n = 21) => {
    let i = "", s = n;
    for (; s--; )
      i += e[Math.random() * 64 | 0];
    return i;
  }, customAlphabet: (n, i = 21) => (s = i) => {
    let o = "", c = s;
    for (; c--; )
      o += n[Math.random() * n.length | 0];
    return o;
  } }, na;
}
var ia, Yu;
function Up() {
  if (Yu) return ia;
  Yu = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = or, { existsSync: r, readFileSync: n } = or, { dirname: i, join: s } = or;
  function o(l) {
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
        return o(u.substr(RegExp.lastMatch.length));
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
          return u && (h = s(i(u), h)), this.loadFile(h);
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
  return ia = c, c.default = c, ia;
}
var sa, Vu;
function _s() {
  if (Vu) return sa;
  Vu = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = or, { fileURLToPath: r, pathToFileURL: n } = or, { isAbsolute: i, resolve: s } = or, { nanoid: o } = /* @__PURE__ */ kv(), c = or, l = al(), u = Up(), a = Symbol("fromOffsetCache"), h = !!(e && t), d = !!(s && i);
  class p {
    constructor(f, y = {}) {
      if (f === null || typeof f > "u" || typeof f == "object" && !f.toString)
        throw new Error(`PostCSS received ${f} instead of CSS string`);
      if (this.css = f.toString(), this.css[0] === "\uFEFF" || this.css[0] === "￾" ? (this.hasBOM = !0, this.css = this.css.slice(1)) : this.hasBOM = !1, y.from && (!d || /^\w+:\/\//.test(y.from) || i(y.from) ? this.file = y.from : this.file = s(y.from)), d && h) {
        let M = new u(this.css, y);
        if (M.text) {
          this.map = M;
          let w = M.consumer().file;
          !this.file && w && (this.file = this.mapResolve(w));
        }
      }
      this.file || (this.id = "<input css " + o(6) + ">"), this.map && (this.map.file = this.from);
    }
    error(f, y, M, w = {}) {
      let k, L, S;
      if (y && typeof y == "object") {
        let A = y, P = M;
        if (typeof A.offset == "number") {
          let $ = this.fromOffset(A.offset);
          y = $.line, M = $.col;
        } else
          y = A.line, M = A.column;
        if (typeof P.offset == "number") {
          let $ = this.fromOffset(P.offset);
          L = $.line, S = $.col;
        } else
          L = P.line, S = P.column;
      } else if (!M) {
        let A = this.fromOffset(y);
        y = A.line, M = A.col;
      }
      let x = this.origin(y, M, L, S);
      return x ? k = new l(
        f,
        x.endLine === void 0 ? x.line : { column: x.column, line: x.line },
        x.endLine === void 0 ? x.column : { column: x.endColumn, line: x.endLine },
        x.source,
        x.file,
        w.plugin
      ) : k = new l(
        f,
        L === void 0 ? y : { column: M, line: y },
        L === void 0 ? M : { column: S, line: L },
        this.css,
        this.file,
        w.plugin
      ), k.input = { column: M, endColumn: S, endLine: L, line: y, source: this.css }, this.file && (n && (k.input.url = n(this.file).toString()), k.input.file = this.file), k;
    }
    fromOffset(f) {
      let y, M;
      if (this[a])
        M = this[a];
      else {
        let k = this.css.split(`
`);
        M = new Array(k.length);
        let L = 0;
        for (let S = 0, x = k.length; S < x; S++)
          M[S] = L, L += k[S].length + 1;
        this[a] = M;
      }
      y = M[M.length - 1];
      let w = 0;
      if (f >= y)
        w = M.length - 1;
      else {
        let k = M.length - 2, L;
        for (; w < k; )
          if (L = w + (k - w >> 1), f < M[L])
            k = L - 1;
          else if (f >= M[L + 1])
            w = L + 1;
          else {
            w = L;
            break;
          }
      }
      return {
        col: f - M[w] + 1,
        line: w + 1
      };
    }
    mapResolve(f) {
      return /^\w+:\/\//.test(f) ? f : s(this.map.consumer().sourceRoot || this.map.root || ".", f);
    }
    origin(f, y, M, w) {
      if (!this.map) return !1;
      let k = this.map.consumer(), L = k.originalPositionFor({ column: y, line: f });
      if (!L.source) return !1;
      let S;
      typeof M == "number" && (S = k.originalPositionFor({ column: w, line: M }));
      let x;
      i(L.source) ? x = n(L.source) : x = new URL(
        L.source,
        this.map.consumer().sourceRoot || n(this.map.mapFile)
      );
      let A = {
        column: L.column,
        endColumn: S && S.column,
        endLine: S && S.line,
        line: L.line,
        url: x.toString()
      };
      if (x.protocol === "file:")
        if (r)
          A.file = r(x);
        else
          throw new Error("file: protocol is not available in this PostCSS build");
      let P = k.sourceContentFor(L.source);
      return P && (A.source = P), A;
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
  return sa = p, p.default = p, c && c.registerInput && c.registerInput(p), sa;
}
var oa, Ku;
function Bp() {
  if (Ku) return oa;
  Ku = 1;
  let { SourceMapConsumer: e, SourceMapGenerator: t } = or, { dirname: r, relative: n, resolve: i, sep: s } = or, { pathToFileURL: o } = or, c = _s(), l = !!(e && t), u = !!(r && i && n && s);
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
      }, y, M;
      this.stringify(this.root, (w, k, L) => {
        if (this.css += w, k && L !== "end" && (f.generated.line = d, f.generated.column = p - 1, k.source && k.source.start ? (f.source = this.sourcePath(k), f.original.line = k.source.start.line, f.original.column = k.source.start.column - 1, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, this.map.addMapping(f))), y = w.match(/\n/g), y ? (d += y.length, M = w.lastIndexOf(`
`), p = w.length - M) : p += w.length, k && L !== "start") {
          let S = k.parent || { raws: {} };
          (!(k.type === "decl" || k.type === "atrule" && !k.nodes) || k !== S.last || S.raws.semicolon) && (k.source && k.source.end ? (f.source = this.sourcePath(k), f.original.line = k.source.end.line, f.original.column = k.source.end.column - 1, f.generated.line = d, f.generated.column = p - 2, this.map.addMapping(f)) : (f.source = g, f.original.line = 1, f.original.column = 0, f.generated.line = d, f.generated.column = p - 1, this.map.addMapping(f)));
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
      if (o) {
        let g = o(d).toString();
        return this.memoizedFileURLs.set(d, g), g;
      } else
        throw new Error(
          "`map.absolute` option is not available in this PostCSS build"
        );
    }
    toUrl(d) {
      let p = this.memoizedURLs.get(d);
      if (p) return p;
      s === "\\" && (d = d.replace(/\\/g, "/"));
      let g = encodeURI(d).replace(/[#?]/g, encodeURIComponent);
      return this.memoizedURLs.set(d, g), g;
    }
  }
  return oa = a, oa;
}
var aa, Gu;
function Is() {
  if (Gu) return aa;
  Gu = 1;
  let e = Ts();
  class t extends e {
    constructor(n) {
      super(n), this.type = "comment";
    }
  }
  return aa = t, t.default = t, aa;
}
var la, Xu;
function mn() {
  if (Xu) return la;
  Xu = 1;
  let { isClean: e, my: t } = ll(), r = Ls(), n = Is(), i = Ts(), s, o, c, l;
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
            ...f.map((y) => typeof y == "function" ? (M, w) => y(M.toProxy(), w) : y)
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
      for (let w of y) this.proxyOf.nodes.splice(f + 1, 0, w);
      let M;
      for (let w in this.indexes)
        M = this.indexes[w], f < M && (this.indexes[w] = M + y.length);
      return this.markDirty(), this;
    }
    insertBefore(p, g) {
      let f = this.index(p), y = f === 0 ? "prepend" : !1, M = this.normalize(g, this.proxyOf.nodes[f], y).reverse();
      f = this.index(p);
      for (let k of M) this.proxyOf.nodes.splice(f, 0, k);
      let w;
      for (let k in this.indexes)
        w = this.indexes[k], f <= w && (this.indexes[k] = w + M.length);
      return this.markDirty(), this;
    }
    normalize(p, g) {
      if (typeof p == "string")
        p = u(s(p).nodes);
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
  return h.registerParse = (d) => {
    s = d;
  }, h.registerRule = (d) => {
    o = d;
  }, h.registerAtRule = (d) => {
    c = d;
  }, h.registerRoot = (d) => {
    l = d;
  }, la = h, h.default = h, h.rebuild = (d) => {
    d.type === "atrule" ? Object.setPrototypeOf(d, c.prototype) : d.type === "rule" ? Object.setPrototypeOf(d, o.prototype) : d.type === "decl" ? Object.setPrototypeOf(d, r.prototype) : d.type === "comment" ? Object.setPrototypeOf(d, n.prototype) : d.type === "root" && Object.setPrototypeOf(d, l.prototype), d[t] = !0, d.nodes && d.nodes.forEach((p) => {
      h.rebuild(p);
    });
  }, la;
}
var ca, Ju;
function cl() {
  if (Ju) return ca;
  Ju = 1;
  let e = mn(), t, r;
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
  }, ca = n, n.default = n, ca;
}
var ua, Zu;
function qp() {
  if (Zu) return ua;
  Zu = 1;
  let e = {};
  return ua = function(r) {
    e[r] || (e[r] = !0, typeof console < "u" && console.warn && console.warn(r));
  }, ua;
}
var da, Qu;
function Wp() {
  if (Qu) return da;
  Qu = 1;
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
  return da = e, e.default = e, da;
}
var pa, ed;
function ul() {
  if (ed) return pa;
  ed = 1;
  let e = Wp();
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
  return pa = t, t.default = t, pa;
}
var ha, td;
function vv() {
  if (td) return ha;
  td = 1;
  const e = 39, t = 34, r = 92, n = 47, i = 10, s = 32, o = 12, c = 9, l = 13, u = 91, a = 93, h = 40, d = 41, p = 123, g = 125, f = 59, y = 42, M = 58, w = 64, k = /[\t\n\f\r "#'()/;[\\\]{}]/g, L = /[\t\n\f\r !"#'():;@[\\\]{}]|\/(?=\*)/g, S = /.[\r\n"'(/\\]/, x = /[\da-f]/i;
  return ha = function(P, $ = {}) {
    let z = P.css.valueOf(), ne = $.ignoreErrors, J, _, ze, Ye, me, fe, _e, Fe, Ne, ge, rt = z.length, U = 0, Q = [], K = [];
    function je() {
      return U;
    }
    function de(ae) {
      throw P.error("Unclosed " + ae, U);
    }
    function se() {
      return K.length === 0 && U >= rt;
    }
    function Xe(ae) {
      if (K.length) return K.pop();
      if (U >= rt) return;
      let $e = ae ? ae.ignoreUnclosed : !1;
      switch (J = z.charCodeAt(U), J) {
        case i:
        case s:
        case c:
        case l:
        case o: {
          _ = U;
          do
            _ += 1, J = z.charCodeAt(_);
          while (J === s || J === i || J === c || J === l || J === o);
          ge = ["space", z.slice(U, _)], U = _ - 1;
          break;
        }
        case u:
        case a:
        case p:
        case g:
        case M:
        case f:
        case d: {
          let we = String.fromCharCode(J);
          ge = [we, we, U];
          break;
        }
        case h: {
          if (Fe = Q.length ? Q.pop()[1] : "", Ne = z.charCodeAt(U + 1), Fe === "url" && Ne !== e && Ne !== t && Ne !== s && Ne !== i && Ne !== c && Ne !== o && Ne !== l) {
            _ = U;
            do {
              if (fe = !1, _ = z.indexOf(")", _ + 1), _ === -1)
                if (ne || $e) {
                  _ = U;
                  break;
                } else
                  de("bracket");
              for (_e = _; z.charCodeAt(_e - 1) === r; )
                _e -= 1, fe = !fe;
            } while (fe);
            ge = ["brackets", z.slice(U, _ + 1), U, _], U = _;
          } else
            _ = z.indexOf(")", U + 1), Ye = z.slice(U, _ + 1), _ === -1 || S.test(Ye) ? ge = ["(", "(", U] : (ge = ["brackets", Ye, U, _], U = _);
          break;
        }
        case e:
        case t: {
          ze = J === e ? "'" : '"', _ = U;
          do {
            if (fe = !1, _ = z.indexOf(ze, _ + 1), _ === -1)
              if (ne || $e) {
                _ = U + 1;
                break;
              } else
                de("string");
            for (_e = _; z.charCodeAt(_e - 1) === r; )
              _e -= 1, fe = !fe;
          } while (fe);
          ge = ["string", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        case w: {
          k.lastIndex = U + 1, k.test(z), k.lastIndex === 0 ? _ = z.length - 1 : _ = k.lastIndex - 2, ge = ["at-word", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        case r: {
          for (_ = U, me = !0; z.charCodeAt(_ + 1) === r; )
            _ += 1, me = !me;
          if (J = z.charCodeAt(_ + 1), me && J !== n && J !== s && J !== i && J !== c && J !== l && J !== o && (_ += 1, x.test(z.charAt(_)))) {
            for (; x.test(z.charAt(_ + 1)); )
              _ += 1;
            z.charCodeAt(_ + 1) === s && (_ += 1);
          }
          ge = ["word", z.slice(U, _ + 1), U, _], U = _;
          break;
        }
        default: {
          J === n && z.charCodeAt(U + 1) === y ? (_ = z.indexOf("*/", U + 2) + 1, _ === 0 && (ne || $e ? _ = z.length : de("comment")), ge = ["comment", z.slice(U, _ + 1), U, _], U = _) : (L.lastIndex = U + 1, L.test(z), L.lastIndex === 0 ? _ = z.length - 1 : _ = L.lastIndex - 2, ge = ["word", z.slice(U, _ + 1), U, _], Q.push(ge), U = _);
          break;
        }
      }
      return U++, ge;
    }
    function ht(ae) {
      K.push(ae);
    }
    return {
      back: ht,
      endOfFile: se,
      nextToken: Xe,
      position: je
    };
  }, ha;
}
var fa, rd;
function dl() {
  if (rd) return fa;
  rd = 1;
  let e = mn();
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
  return fa = t, t.default = t, e.registerAtRule(t), fa;
}
var ma, nd;
function xi() {
  if (nd) return ma;
  nd = 1;
  let e = mn(), t, r;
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
          for (let u of l)
            u.raws.before = o.raws.before;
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
  }, ma = n, n.default = n, e.registerRoot(n), ma;
}
var ga, id;
function jp() {
  if (id) return ga;
  id = 1;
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
      let i = [], s = "", o = !1, c = 0, l = !1, u = "", a = !1;
      for (let h of t)
        a ? a = !1 : h === "\\" ? a = !0 : l ? h === u && (l = !1) : h === '"' || h === "'" ? (l = !0, u = h) : h === "(" ? c += 1 : h === ")" ? c > 0 && (c -= 1) : c === 0 && r.includes(h) && (o = !0), o ? (s !== "" && i.push(s.trim()), s = "", o = !1) : s += h;
      return (n || s !== "") && i.push(s.trim()), i;
    }
  };
  return ga = e, e.default = e, ga;
}
var ya, sd;
function pl() {
  if (sd) return ya;
  sd = 1;
  let e = mn(), t = jp();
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
  return ya = r, r.default = r, e.registerRule(r), ya;
}
var ba, od;
function wv() {
  if (od) return ba;
  od = 1;
  let e = Ls(), t = vv(), r = Is(), n = dl(), i = xi(), s = pl();
  const o = {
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
      let d, p, g, f = !1, y = !1, M = [], w = [];
      for (; !this.tokenizer.endOfFile(); ) {
        if (a = this.tokenizer.nextToken(), d = a[0], d === "(" || d === "[" ? w.push(d === "(" ? ")" : "]") : d === "{" && w.length > 0 ? w.push("}") : d === w[w.length - 1] && w.pop(), w.length === 0)
          if (d === ";") {
            h.source.end = this.getPosition(a[2]), h.source.end.offset++, this.semicolon = !0;
            break;
          } else if (d === "{") {
            y = !0;
            break;
          } else if (d === "}") {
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
          let k = this.stringFrom(a, w);
          k = this.spacesFromEnd(a) + k, k !== " !important" && (d.raws.important = k);
          break;
        } else if (g[1].toLowerCase() === "important") {
          let k = a.slice(0), L = "";
          for (let S = w; S > 0; S--) {
            let x = k[S][0];
            if (L.trim().indexOf("!") === 0 && x !== "space")
              break;
            L = k.pop()[1] + L;
          }
          L.trim().indexOf("!") === 0 && (d.important = !0, d.raws.important = L, a = k);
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
      let h = !1, d = null, p = !1, g = null, f = [], y = a[1].startsWith("--"), M = [], w = a;
      for (; w; ) {
        if (d = w[0], M.push(w), d === "(" || d === "[")
          g || (g = w), f.push(d === "(" ? ")" : "]");
        else if (y && p && d === "{")
          g || (g = w), f.push("}");
        else if (f.length === 0)
          if (d === ";")
            if (p) {
              this.decl(M, y);
              return;
            } else
              break;
          else if (d === "{") {
            this.rule(M);
            return;
          } else if (d === "}") {
            this.tokenizer.back(M.pop()), h = !0;
            break;
          } else d === ":" && (p = !0);
        else d === f[f.length - 1] && (f.pop(), f.length === 0 && (g = null));
        w = this.tokenizer.nextToken();
      }
      if (this.tokenizer.endOfFile() && (h = !0), f.length > 0 && this.unclosedBracket(g), h && p) {
        if (!y)
          for (; M.length && (w = M[M.length - 1][0], !(w !== "space" && w !== "comment")); )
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
    raw(a, h, d, p) {
      let g, f, y = d.length, M = "", w = !0, k, L;
      for (let S = 0; S < y; S += 1)
        g = d[S], f = g[0], f === "space" && S === y - 1 && !p ? w = !1 : f === "comment" ? (L = d[S - 1] ? d[S - 1][0] : "empty", k = d[S + 1] ? d[S + 1][0] : "empty", !o[L] && !o[k] ? M.slice(-1) === "," ? w = !1 : M += g[1] : w = !1) : M += g[1];
      if (!w) {
        let S = d.reduce((x, A) => x + A[1], "");
        a.raws[h] = { raw: S, value: M };
      }
      a[h] = M;
    }
    rule(a) {
      a.pop();
      let h = new s();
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
  return ba = l, ba;
}
var ka, ad;
function hl() {
  if (ad) return ka;
  ad = 1;
  let e = mn(), t = wv(), r = _s();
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
  return ka = n, n.default = n, e.registerParse(n), ka;
}
var va, ld;
function Hp() {
  if (ld) return va;
  ld = 1;
  let { isClean: e, my: t } = ll(), r = Bp(), n = As(), i = mn(), s = cl(), o = qp(), c = ul(), l = hl(), u = xi();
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
  function g(L) {
    return typeof L == "object" && typeof L.then == "function";
  }
  function f(L) {
    let S = !1, x = a[L.type];
    return L.type === "decl" ? S = L.prop.toLowerCase() : L.type === "atrule" && (S = L.name.toLowerCase()), S && L.append ? [
      x,
      x + "-" + S,
      p,
      x + "Exit",
      x + "Exit-" + S
    ] : S ? [x, x + "-" + S, x + "Exit", x + "Exit-" + S] : L.append ? [x, p, x + "Exit"] : [x, x + "Exit"];
  }
  function y(L) {
    let S;
    return L.type === "document" ? S = ["Document", p, "DocumentExit"] : L.type === "root" ? S = ["Root", p, "RootExit"] : S = f(L), {
      eventIndex: 0,
      events: S,
      iterator: 0,
      node: L,
      visitorIndex: 0,
      visitors: []
    };
  }
  function M(L) {
    return L[e] = !1, L.nodes && L.nodes.forEach((S) => M(S)), L;
  }
  let w = {};
  class k {
    constructor(S, x, A) {
      this.stringified = !1, this.processed = !1;
      let P;
      if (typeof x == "object" && x !== null && (x.type === "root" || x.type === "document"))
        P = M(x);
      else if (x instanceof k || x instanceof c)
        P = M(x.root), x.map && (typeof A.map > "u" && (A.map = {}), A.map.inline || (A.map.inline = !1), A.map.prev = x.map);
      else {
        let $ = l;
        A.syntax && ($ = A.syntax.parse), A.parser && ($ = A.parser), $.parse && ($ = $.parse);
        try {
          P = $(x, A);
        } catch (z) {
          this.processed = !0, this.error = z;
        }
        P && !P[t] && i.rebuild(P);
      }
      this.result = new c(S, P, A), this.helpers = { ...w, postcss: w, result: this.result }, this.plugins = this.processor.plugins.map(($) => typeof $ == "object" && $.prepare ? { ...$, ...$.prepare(this.result) } : $);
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
    handleError(S, x) {
      let A = this.result.lastPlugin;
      try {
        if (x && x.addToError(S), this.error = S, S.name === "CssSyntaxError" && !S.plugin)
          S.plugin = A.postcssPlugin, S.setMessage();
        else if (A.postcssVersion && process.env.NODE_ENV !== "production") {
          let P = A.postcssPlugin, $ = A.postcssVersion, z = this.result.processor.version, ne = $.split("."), J = z.split(".");
          (ne[0] !== J[0] || parseInt(ne[1]) > parseInt(J[1])) && console.error(
            "Unknown error from PostCSS plugin. Your current PostCSS version is " + z + ", but " + P + " uses " + $ + ". Perhaps this is the source of the error below."
          );
        }
      } catch (P) {
        console && console.error && console.error(P);
      }
      return S;
    }
    prepareVisitors() {
      this.listeners = {};
      let S = (x, A, P) => {
        this.listeners[A] || (this.listeners[A] = []), this.listeners[A].push([x, P]);
      };
      for (let x of this.plugins)
        if (typeof x == "object")
          for (let A in x) {
            if (!h[A] && /^[A-Z]/.test(A))
              throw new Error(
                `Unknown event ${A} in ${x.postcssPlugin}. Try to update PostCSS (${this.processor.version} now).`
              );
            if (!d[A])
              if (typeof x[A] == "object")
                for (let P in x[A])
                  P === "*" ? S(x, A, x[A][P]) : S(
                    x,
                    A + "-" + P.toLowerCase(),
                    x[A][P]
                  );
              else typeof x[A] == "function" && S(x, A, x[A]);
          }
      this.hasListener = Object.keys(this.listeners).length > 0;
    }
    async runAsync() {
      this.plugin = 0;
      for (let S = 0; S < this.plugins.length; S++) {
        let x = this.plugins[S], A = this.runOnRoot(x);
        if (g(A))
          try {
            await A;
          } catch (P) {
            throw this.handleError(P);
          }
      }
      if (this.prepareVisitors(), this.hasListener) {
        let S = this.result.root;
        for (; !S[e]; ) {
          S[e] = !0;
          let x = [y(S)];
          for (; x.length > 0; ) {
            let A = this.visitTick(x);
            if (g(A))
              try {
                await A;
              } catch (P) {
                let $ = x[x.length - 1].node;
                throw this.handleError(P, $);
              }
          }
        }
        if (this.listeners.OnceExit)
          for (let [x, A] of this.listeners.OnceExit) {
            this.result.lastPlugin = x;
            try {
              if (S.type === "document") {
                let P = S.nodes.map(
                  ($) => A($, this.helpers)
                );
                await Promise.all(P);
              } else
                await A(S, this.helpers);
            } catch (P) {
              throw this.handleError(P);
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
            let x = this.result.root.nodes.map(
              (A) => S.Once(A, this.helpers)
            );
            return g(x[0]) ? Promise.all(x) : x;
          }
          return S.Once(this.result.root, this.helpers);
        } else if (typeof S == "function")
          return S(this.result.root, this.result);
      } catch (x) {
        throw this.handleError(x);
      }
    }
    stringify() {
      if (this.error) throw this.error;
      if (this.stringified) return this.result;
      this.stringified = !0, this.sync();
      let S = this.result.opts, x = n;
      S.syntax && (x = S.syntax.stringify), S.stringifier && (x = S.stringifier), x.stringify && (x = x.stringify);
      let P = new r(x, this.result.root, this.result.opts).generate();
      return this.result.css = P[0], this.result.map = P[1], this.result;
    }
    sync() {
      if (this.error) throw this.error;
      if (this.processed) return this.result;
      if (this.processed = !0, this.processing)
        throw this.getAsyncError();
      for (let S of this.plugins) {
        let x = this.runOnRoot(S);
        if (g(x))
          throw this.getAsyncError();
      }
      if (this.prepareVisitors(), this.hasListener) {
        let S = this.result.root;
        for (; !S[e]; )
          S[e] = !0, this.walkSync(S);
        if (this.listeners.OnceExit)
          if (S.type === "document")
            for (let x of S.nodes)
              this.visitSync(this.listeners.OnceExit, x);
          else
            this.visitSync(this.listeners.OnceExit, S);
      }
      return this.result;
    }
    then(S, x) {
      return process.env.NODE_ENV !== "production" && ("from" in this.opts || o(
        "Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning."
      )), this.async().then(S, x);
    }
    toString() {
      return this.css;
    }
    visitSync(S, x) {
      for (let [A, P] of S) {
        this.result.lastPlugin = A;
        let $;
        try {
          $ = P(x, this.helpers);
        } catch (z) {
          throw this.handleError(z, x.proxyOf);
        }
        if (x.type !== "root" && x.type !== "document" && !x.parent)
          return !0;
        if (g($))
          throw this.getAsyncError();
      }
    }
    visitTick(S) {
      let x = S[S.length - 1], { node: A, visitors: P } = x;
      if (A.type !== "root" && A.type !== "document" && !A.parent) {
        S.pop();
        return;
      }
      if (P.length > 0 && x.visitorIndex < P.length) {
        let [z, ne] = P[x.visitorIndex];
        x.visitorIndex += 1, x.visitorIndex === P.length && (x.visitors = [], x.visitorIndex = 0), this.result.lastPlugin = z;
        try {
          return ne(A.toProxy(), this.helpers);
        } catch (J) {
          throw this.handleError(J, A);
        }
      }
      if (x.iterator !== 0) {
        let z = x.iterator, ne;
        for (; ne = A.nodes[A.indexes[z]]; )
          if (A.indexes[z] += 1, !ne[e]) {
            ne[e] = !0, S.push(y(ne));
            return;
          }
        x.iterator = 0, delete A.indexes[z];
      }
      let $ = x.events;
      for (; x.eventIndex < $.length; ) {
        let z = $[x.eventIndex];
        if (x.eventIndex += 1, z === p) {
          A.nodes && A.nodes.length && (A[e] = !0, x.iterator = A.getIterator());
          return;
        } else if (this.listeners[z]) {
          x.visitors = this.listeners[z];
          return;
        }
      }
      S.pop();
    }
    walkSync(S) {
      S[e] = !0;
      let x = f(S);
      for (let A of x)
        if (A === p)
          S.nodes && S.each((P) => {
            P[e] || this.walkSync(P);
          });
        else {
          let P = this.listeners[A];
          if (P && this.visitSync(P, S.toProxy()))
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
  return k.registerPostcss = (L) => {
    w = L;
  }, va = k, k.default = k, u.registerLazyResult(k), s.registerLazyResult(k), va;
}
var wa, cd;
function xv() {
  if (cd) return wa;
  cd = 1;
  let e = Bp(), t = As(), r = qp(), n = hl();
  const i = ul();
  class s {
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
  return wa = s, s.default = s, wa;
}
var xa, ud;
function Sv() {
  if (ud) return xa;
  ud = 1;
  let e = xv(), t = Hp(), r = cl(), n = xi();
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
  return xa = i, i.default = i, n.registerProcessor(i), r.registerProcessor(i), xa;
}
var Sa, dd;
function Ev() {
  if (dd) return Sa;
  dd = 1;
  let e = Ls(), t = Up(), r = Is(), n = dl(), i = _s(), s = xi(), o = pl();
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
  return Sa = c, c.default = c, Sa;
}
var Ea, pd;
function Cv() {
  if (pd) return Ea;
  pd = 1;
  let e = al(), t = Ls(), r = Hp(), n = mn(), i = Sv(), s = As(), o = Ev(), c = cl(), l = Wp(), u = Is(), a = dl(), h = ul(), d = _s(), p = hl(), g = jp(), f = pl(), y = xi(), M = Ts();
  function w(...k) {
    return k.length === 1 && Array.isArray(k[0]) && (k = k[0]), new i(k);
  }
  return w.plugin = function(L, S) {
    let x = !1;
    function A(...$) {
      console && console.warn && !x && (x = !0, console.warn(
        L + `: postcss.plugin was deprecated. Migration guide:
https://evilmartians.com/chronicles/postcss-8-plugin-migration`
      ), process.env.LANG && process.env.LANG.startsWith("cn") && console.warn(
        L + `: 里面 postcss.plugin 被弃用. 迁移指南:
https://www.w3ctech.com/topic/2226`
      ));
      let z = S(...$);
      return z.postcssPlugin = L, z.postcssVersion = new i().version, z;
    }
    let P;
    return Object.defineProperty(A, "postcss", {
      get() {
        return P || (P = A()), P;
      }
    }), A.process = function($, z, ne) {
      return w([A(ne)]).process($, z);
    }, A;
  }, w.stringify = s, w.parse = p, w.fromJSON = o, w.list = g, w.comment = (k) => new u(k), w.atRule = (k) => new a(k), w.decl = (k) => new t(k), w.rule = (k) => new f(k), w.root = (k) => new y(k), w.document = (k) => new c(k), w.CssSyntaxError = e, w.Declaration = t, w.Container = n, w.Processor = i, w.Document = c, w.Comment = u, w.Warning = l, w.AtRule = a, w.Result = h, w.Input = d, w.Rule = f, w.Root = y, w.Node = M, r.registerPostcss(w), Ea = w, w.default = w, Ea;
}
var Mv = Cv();
const Qe = /* @__PURE__ */ fv(Mv);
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
class fl {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any
  constructor(...t) {
    Vt(this, "parentElement", null), Vt(this, "parentNode", null), Vt(this, "ownerDocument"), Vt(this, "firstChild", null), Vt(this, "lastChild", null), Vt(this, "previousSibling", null), Vt(this, "nextSibling", null), Vt(this, "ELEMENT_NODE", 1), Vt(this, "TEXT_NODE", 3), Vt(this, "nodeType"), Vt(this, "nodeName"), Vt(this, "RRNodeType");
  }
  get childNodes() {
    const t = [];
    let r = this.firstChild;
    for (; r; )
      t.push(r), r = r.nextSibling;
    return t;
  }
  contains(t) {
    if (t instanceof fl) {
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
const hd = {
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
}, fd = {
  Node: ["contains", "getRootNode"],
  ShadowRoot: ["getSelection"],
  Element: [],
  MutationObserver: ["constructor"]
}, Xi = {}, Yp = {}, Rv = () => !!globalThis.Zone;
function ml(e) {
  if (Xi[e])
    return Xi[e];
  const t = globalThis[e], r = t.prototype, n = e in hd ? hd[e] : void 0, i = !!(n && // @ts-expect-error 2345
  n.every(
    (c) => {
      var l, u;
      return !!((u = (l = Object.getOwnPropertyDescriptor(r, c)) == null ? void 0 : l.get) != null && u.toString().includes("[native code]"));
    }
  )), s = e in fd ? fd[e] : void 0, o = !!(s && s.every(
    // @ts-expect-error 2345
    (c) => {
      var l;
      return typeof r[c] == "function" && ((l = r[c]) == null ? void 0 : l.toString().includes("[native code]"));
    }
  ));
  if (i && o && !Rv())
    return Xi[e] = t.prototype, t.prototype;
  try {
    const c = document.createElement("iframe");
    c.style.display = "none", document.body.appendChild(c);
    const l = c.contentWindow;
    if (!l) return t.prototype;
    const u = l[e].prototype;
    if (!u)
      return c.remove(), r;
    const a = navigator.userAgent;
    return a.includes("Safari") && !a.includes("Chrome") ? (c.classList.add("rr-block"), c.setAttribute("__rrwebUntaintedMutationObserver", ""), Yp[e] = () => c.remove()) : c.remove(), Xi[e] = u;
  } catch {
    return r;
  }
}
const Ca = {};
function Cr(e, t, r) {
  var n;
  const i = `${e}.${String(r)}`;
  if (Ca[i])
    return Ca[i].call(
      t
    );
  const s = ml(e), o = (n = Object.getOwnPropertyDescriptor(
    s,
    r
  )) == null ? void 0 : n.get;
  return o ? (Ca[i] = o, o.call(t)) : t[r];
}
const Ma = {};
function Vp(e, t, r) {
  const n = `${e}.${String(r)}`;
  if (Ma[n])
    return Ma[n].bind(
      t
    );
  const s = ml(e)[r];
  return typeof s != "function" ? t[r] : (Ma[n] = s, s.bind(t));
}
function Av(e) {
  return Cr("Node", e, "ownerDocument");
}
function Tv(e) {
  return Cr("Node", e, "childNodes");
}
function Lv(e) {
  return Cr("Node", e, "parentNode");
}
function _v(e) {
  return Cr("Node", e, "parentElement");
}
function Iv(e) {
  return Cr("Node", e, "textContent");
}
function Ov(e, t) {
  return Vp("Node", e, "contains")(t);
}
function Nv(e) {
  return Vp("Node", e, "getRootNode")();
}
function Pv(e) {
  return !e || !("host" in e) ? null : Cr("ShadowRoot", e, "host");
}
function zv(e) {
  return e.styleSheets;
}
function $v(e) {
  return !e || !("shadowRoot" in e) ? null : Cr("Element", e, "shadowRoot");
}
function Dv(e, t) {
  return Cr("Element", e, "querySelector")(t);
}
function Fv(e, t) {
  return Cr("Element", e, "querySelectorAll")(t);
}
function Kp() {
  return [
    ml("MutationObserver").constructor,
    Yp.MutationObserver ?? (() => {
    })
  ];
}
let bi = Date.now;
/* @__PURE__ */ /[1-9][0-9]{12}/.test(Date.now().toString()) || (bi = () => (/* @__PURE__ */ new Date()).getTime());
function gn(e, t, r) {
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
const ke = {
  ownerDocument: Av,
  childNodes: Tv,
  parentNode: Lv,
  parentElement: _v,
  textContent: Iv,
  contains: Ov,
  getRootNode: Nv,
  host: Pv,
  styleSheets: zv,
  shadowRoot: $v,
  querySelector: Dv,
  querySelectorAll: Fv,
  nowTimestamp: bi,
  mutationObserverCtor: Kp,
  patch: gn
};
function Rt(e, t, r = document) {
  const n = { capture: !0, passive: !0 };
  return r.addEventListener(e, t, n), () => r.removeEventListener(e, t, n);
}
const On = `Please stop import mirror directly. Instead of that,\r
now you can use replayer.getMirror() to access the mirror instance of a replayer,\r
or you can use record.mirror to access the mirror instance during recording.`;
let md = {
  map: {},
  getId() {
    return console.error(On), -1;
  },
  getNode() {
    return console.error(On), null;
  },
  removeNodeFromMap() {
    console.error(On);
  },
  has() {
    return console.error(On), !1;
  },
  reset() {
    console.error(On);
  }
};
typeof window < "u" && window.Proxy && window.Reflect && (md = new Proxy(md, {
  get(e, t, r) {
    return t === "map" && console.error(On), Reflect.get(e, t, r);
  }
}));
function ki(e, t, r = {}) {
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
function Gp(e) {
  var t, r, n, i;
  const s = e.document;
  return {
    left: s.scrollingElement ? s.scrollingElement.scrollLeft : e.pageXOffset !== void 0 ? e.pageXOffset : s.documentElement.scrollLeft || (s == null ? void 0 : s.body) && ((t = ke.parentElement(s.body)) == null ? void 0 : t.scrollLeft) || ((r = s == null ? void 0 : s.body) == null ? void 0 : r.scrollLeft) || 0,
    top: s.scrollingElement ? s.scrollingElement.scrollTop : e.pageYOffset !== void 0 ? e.pageYOffset : (s == null ? void 0 : s.documentElement.scrollTop) || (s == null ? void 0 : s.body) && ((n = ke.parentElement(s.body)) == null ? void 0 : n.scrollTop) || ((i = s == null ? void 0 : s.body) == null ? void 0 : i.scrollTop) || 0
  };
}
function Xp() {
  return window.innerHeight || document.documentElement && document.documentElement.clientHeight || document.body && document.body.clientHeight;
}
function Jp() {
  return window.innerWidth || document.documentElement && document.documentElement.clientWidth || document.body && document.body.clientWidth;
}
function Zp(e) {
  return e ? e.nodeType === e.ELEMENT_NODE ? e : ke.parentElement(e) : null;
}
function At(e, t, r, n) {
  if (!e)
    return !1;
  const i = Zp(e);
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
function Uv(e, t) {
  return t.getId(e) !== -1;
}
function Ra(e, t, r) {
  return e.tagName === "TITLE" && r.headTitleMutations ? !0 : t.getId(e) === yi;
}
function Qp(e, t) {
  if (di(e))
    return !1;
  const r = t.getId(e);
  if (!t.has(r))
    return !0;
  const n = ke.parentNode(e);
  return n && n.nodeType === e.DOCUMENT_NODE ? !1 : n ? Qp(n, t) : !0;
}
function Ua(e) {
  return !!e.changedTouches;
}
function Bv(e = window) {
  "NodeList" in e && !e.NodeList.prototype.forEach && (e.NodeList.prototype.forEach = Array.prototype.forEach), "DOMTokenList" in e && !e.DOMTokenList.prototype.forEach && (e.DOMTokenList.prototype.forEach = Array.prototype.forEach);
}
function eh(e, t) {
  return !!(e.nodeName === "IFRAME" && t.getMeta(e));
}
function th(e, t) {
  return !!(e.nodeName === "LINK" && e.nodeType === e.ELEMENT_NODE && e.getAttribute && e.getAttribute("rel") === "stylesheet" && t.getMeta(e));
}
function Ba(e) {
  return e ? e instanceof fl && "shadowRoot" in e ? !!e.shadowRoot : !!ke.shadowRoot(e) : !1;
}
class qv {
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
function rh(e) {
  var t;
  let r = null;
  return "getRootNode" in e && ((t = ke.getRootNode(e)) == null ? void 0 : t.nodeType) === Node.DOCUMENT_FRAGMENT_NODE && ke.host(ke.getRootNode(e)) && (r = ke.host(ke.getRootNode(e))), r;
}
function Wv(e) {
  let t = e, r;
  for (; r = rh(t); )
    t = r;
  return t;
}
function jv(e) {
  const t = ke.ownerDocument(e);
  if (!t) return !1;
  const r = Wv(e);
  return ke.contains(t, r);
}
function nh(e) {
  const t = ke.ownerDocument(e);
  return t ? ke.contains(t, e) || jv(e) : !1;
}
var Re = /* @__PURE__ */ ((e) => (e[e.DomContentLoaded = 0] = "DomContentLoaded", e[e.Load = 1] = "Load", e[e.FullSnapshot = 2] = "FullSnapshot", e[e.IncrementalSnapshot = 3] = "IncrementalSnapshot", e[e.Meta = 4] = "Meta", e[e.Custom = 5] = "Custom", e[e.Plugin = 6] = "Plugin", e[e.Asset = 7] = "Asset", e))(Re || {}), xe = /* @__PURE__ */ ((e) => (e[e.Mutation = 0] = "Mutation", e[e.MouseMove = 1] = "MouseMove", e[e.MouseInteraction = 2] = "MouseInteraction", e[e.Scroll = 3] = "Scroll", e[e.ViewportResize = 4] = "ViewportResize", e[e.Input = 5] = "Input", e[e.TouchMove = 6] = "TouchMove", e[e.MediaInteraction = 7] = "MediaInteraction", e[e.StyleSheetRule = 8] = "StyleSheetRule", e[e.CanvasMutation = 9] = "CanvasMutation", e[e.Font = 10] = "Font", e[e.Log = 11] = "Log", e[e.Drag = 12] = "Drag", e[e.StyleDeclaration = 13] = "StyleDeclaration", e[e.Selection = 14] = "Selection", e[e.AdoptedStyleSheet = 15] = "AdoptedStyleSheet", e[e.CustomElement = 16] = "CustomElement", e))(xe || {}), Pt = /* @__PURE__ */ ((e) => (e[e.MouseUp = 0] = "MouseUp", e[e.MouseDown = 1] = "MouseDown", e[e.Click = 2] = "Click", e[e.ContextMenu = 3] = "ContextMenu", e[e.DblClick = 4] = "DblClick", e[e.Focus = 5] = "Focus", e[e.Blur = 6] = "Blur", e[e.TouchStart = 7] = "TouchStart", e[e.TouchMove_Departed = 8] = "TouchMove_Departed", e[e.TouchEnd = 9] = "TouchEnd", e[e.TouchCancel = 10] = "TouchCancel", e))(Pt || {}), wr = /* @__PURE__ */ ((e) => (e[e.Mouse = 0] = "Mouse", e[e.Pen = 1] = "Pen", e[e.Touch = 2] = "Touch", e))(wr || {}), Vn = /* @__PURE__ */ ((e) => (e[e["2D"] = 0] = "2D", e[e.WebGL = 1] = "WebGL", e[e.WebGL2 = 2] = "WebGL2", e))(Vn || {}), Nn = /* @__PURE__ */ ((e) => (e[e.Play = 0] = "Play", e[e.Pause = 1] = "Pause", e[e.Seeked = 2] = "Seeked", e[e.VolumeChange = 3] = "VolumeChange", e[e.RateChange = 4] = "RateChange", e))(Nn || {}), ih = /* @__PURE__ */ ((e) => (e[e.Document = 0] = "Document", e[e.DocumentType = 1] = "DocumentType", e[e.Element = 2] = "Element", e[e.Text = 3] = "Text", e[e.CDATA = 4] = "CDATA", e[e.Comment = 5] = "Comment", e))(ih || {});
function gd(e) {
  return "__ln" in e;
}
class Hv {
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
    if (t.__ln = r, t.previousSibling && gd(t.previousSibling)) {
      const n = t.previousSibling.__ln.next;
      r.next = n, r.previous = t.previousSibling.__ln, t.previousSibling.__ln.next = r, n && (n.previous = r);
    } else if (t.nextSibling && gd(t.nextSibling) && t.nextSibling.__ln.previous) {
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
const yd = (e, t) => `${e}@${t}`;
class Yv {
  constructor() {
    Z(this, "frozen", !1), Z(this, "locked", !1), Z(this, "texts", []), Z(this, "attributes", []), Z(this, "attributeMap", /* @__PURE__ */ new WeakMap()), Z(this, "removes", []), Z(this, "mapRemoves", []), Z(this, "movedMap", {}), Z(this, "addedSet", /* @__PURE__ */ new Set()), Z(this, "movedSet", /* @__PURE__ */ new Set()), Z(this, "droppedSet", /* @__PURE__ */ new Set()), Z(this, "removesSubTreeCache", /* @__PURE__ */ new Set()), Z(this, "mutationCb"), Z(this, "blockClass"), Z(this, "blockSelector"), Z(this, "maskTextClass"), Z(this, "maskTextSelector"), Z(this, "inlineStylesheet"), Z(this, "maskInputOptions"), Z(this, "maskTextFn"), Z(this, "maskInputFn"), Z(this, "keepIframeSrcFn"), Z(this, "recordCanvas"), Z(this, "inlineImages"), Z(this, "slimDOMOptions"), Z(this, "dataURLOptions"), Z(this, "doc"), Z(this, "mirror"), Z(this, "iframeManager"), Z(this, "stylesheetManager"), Z(this, "shadowDomManager"), Z(this, "canvasManager"), Z(this, "processedNodeManager"), Z(this, "unattachedDoc"), Z(this, "processMutations", (t) => {
      t.forEach(this.processMutation), this.emit();
    }), Z(this, "emit", () => {
      if (this.frozen || this.locked)
        return;
      const t = [], r = /* @__PURE__ */ new Set(), n = new Hv(), i = (l) => {
        let u = l, a = yi;
        for (; a === yi; )
          u = u && u.nextSibling, a = u && this.mirror.getId(u);
        return a;
      }, s = (l) => {
        const u = ke.parentNode(l);
        if (!u || !nh(l))
          return;
        let a = !1;
        if (l.nodeType === Node.TEXT_NODE) {
          const g = u.tagName;
          if (g === "TEXTAREA")
            return;
          g === "STYLE" && this.addedSet.has(u) && (a = !0);
        }
        const h = di(u) ? this.mirror.getId(rh(l)) : this.mirror.getId(u), d = i(l);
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
            eh(g, this.mirror) && this.iframeManager.addIframe(g), th(g, this.mirror) && this.stylesheetManager.trackLinkElement(
              g
            ), Ba(l) && this.shadowDomManager.addShadowRoot(ke.shadowRoot(l), this.doc);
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
        bd(this.removesSubTreeCache, l, this.mirror) && !this.movedSet.has(ke.parentNode(l)) || s(l);
      for (const l of this.addedSet)
        !kd(this.droppedSet, l) && !bd(this.removesSubTreeCache, l, this.mirror) || kd(this.movedSet, l) ? s(l) : this.droppedSet.add(l);
      let o = null;
      for (; n.length; ) {
        let l = null;
        if (o) {
          const u = this.mirror.getId(ke.parentNode(o.value)), a = i(o.value);
          u !== -1 && a !== -1 && (l = o);
        }
        if (!l) {
          let u = n.tail;
          for (; u; ) {
            const a = u;
            if (u = u.previous, a) {
              const h = this.mirror.getId(ke.parentNode(a.value));
              if (i(a.value) === -1) continue;
              if (h !== -1) {
                l = a;
                break;
              } else {
                const p = a.value, g = ke.parentNode(p);
                if (g && g.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
                  const f = ke.host(g);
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
          const u = l.node, a = ke.parentNode(u);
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
        ke.childNodes(t),
        (i) => ke.textContent(i) || ""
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
      if (!Ra(t.target, this.mirror, this.slimDOMOptions))
        switch (t.type) {
          case "characterData": {
            const r = ke.textContent(t.target);
            !At(t.target, this.blockClass, this.blockSelector, !1) && r !== t.oldValue && this.texts.push({
              value: Lp(
                t.target,
                this.maskTextClass,
                this.maskTextSelector,
                !0
                // checkAncestors
              ) && r ? this.maskTextFn ? this.maskTextFn(r, Zp(t.target)) : r.replace(/[\S]/g, "*") : r,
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
            if (At(t.target, this.blockClass, this.blockSelector, !1) || i === t.oldValue)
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
            }, this.attributes.push(s), this.attributeMap.set(t.target, s)), n === "type" && r.tagName === "INPUT" && (t.oldValue || "").toLowerCase() === "password" && r.setAttribute("data-rr-is-password", "true"), !Tp(r.tagName, n))
              if (s.attributes[n] = Ap(
                this.doc,
                pn(r.tagName),
                pn(n),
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
                  const l = r.style.getPropertyValue(c), u = r.style.getPropertyPriority(c);
                  l !== o.style.getPropertyValue(c) || u !== o.style.getPropertyPriority(c) ? u === "" ? s.styleDiff[c] = l : s.styleDiff[c] = [l, u] : s._unchangedStyles[c] = [l, u];
                }
                for (const c of Array.from(o.style))
                  r.style.getPropertyValue(c) === "" && (s.styleDiff[c] = !1);
              } else n === "open" && r.tagName === "DIALOG" && (r.matches("dialog:modal") ? s.attributes.rr_open_mode = "modal" : s.attributes.rr_open_mode = "non-modal");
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
              const n = this.mirror.getId(r), i = di(t.target) ? this.mirror.getId(ke.host(t.target)) : this.mirror.getId(t.target);
              At(t.target, this.blockClass, this.blockSelector, !1) || Ra(r, this.mirror, this.slimDOMOptions) || !Uv(r, this.mirror) || (this.addedSet.has(r) ? (qa(this.addedSet, r), this.droppedSet.add(r)) : this.addedSet.has(t.target) && n === -1 || Qp(t.target, this.mirror) || (this.movedSet.has(r) && this.movedMap[yd(n, i)] ? qa(this.movedSet, r) : (this.removes.push({
                parentId: i,
                id: n,
                isShadow: di(t.target) && pi(t.target) ? !0 : void 0
              }), Vv(r, this.removesSubTreeCache))), this.mapRemoves.push(r));
            });
            break;
          }
        }
    }), Z(this, "genAdds", (t, r) => {
      if (!this.processedNodeManager.inOtherBuffer(t, this) && !(this.addedSet.has(t) || this.movedSet.has(t))) {
        if (this.mirror.hasNode(t)) {
          if (Ra(t, this.mirror, this.slimDOMOptions))
            return;
          this.movedSet.add(t);
          let n = null;
          r && this.mirror.hasNode(r) && (n = this.mirror.getId(r)), n && n !== -1 && (this.movedMap[yd(this.mirror.getId(t), n)] = !0);
        } else
          this.addedSet.add(t), this.droppedSet.delete(t);
        At(t, this.blockClass, this.blockSelector, !1) || (ke.childNodes(t).forEach((n) => this.genAdds(n)), Ba(t) && ke.childNodes(ke.shadowRoot(t)).forEach((n) => {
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
function qa(e, t) {
  e.delete(t), ke.childNodes(t).forEach((r) => qa(e, r));
}
function Vv(e, t) {
  const r = [e];
  for (; r.length; ) {
    const n = r.pop();
    t.has(n) || (t.add(n), ke.childNodes(n).forEach((i) => r.push(i)));
  }
}
function bd(e, t, r) {
  return e.size === 0 ? !1 : Kv(e, t);
}
function Kv(e, t, r) {
  const n = ke.parentNode(t);
  return n ? e.has(n) : !1;
}
function kd(e, t) {
  return e.size === 0 ? !1 : sh(e, t);
}
function sh(e, t) {
  const r = ke.parentNode(t);
  return r ? e.has(r) ? !0 : sh(e, r) : !1;
}
let hi;
function Gv(e) {
  hi = e;
}
function Xv() {
  hi = void 0;
}
const Ee = (e) => hi ? (...r) => {
  try {
    return e(...r);
  } catch (n) {
    if (hi && hi(n) === !0)
      return;
    throw n;
  }
} : e, ln = [];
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
function oh(e, t) {
  const r = new Yv();
  ln.push(r), r.init(e);
  const [n, i] = Kp(), s = new n(
    Ee(r.processMutations.bind(r))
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
function Jv({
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
  const l = ki(
    Ee(
      (h) => {
        const d = Date.now() - c;
        e(
          o.map((p) => (p.timeOffset -= d, p)),
          h
        ), o = [], c = null;
      }
    ),
    s
  ), u = Ee(
    ki(
      Ee((h) => {
        const d = Si(h), { clientX: p, clientY: g } = Ua(h) ? h.changedTouches[0] : h;
        c || (c = bi()), o.push({
          x: p,
          y: g,
          id: n.getId(d),
          timeOffset: bi() - c
        }), l(
          typeof DragEvent < "u" && h instanceof DragEvent ? xe.Drag : h instanceof MouseEvent ? xe.MouseMove : xe.TouchMove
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
  return Ee(() => {
    a.forEach((h) => h());
  });
}
function Zv({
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
  const u = (a) => (h) => {
    const d = Si(h);
    if (At(d, n, i, !0))
      return;
    let p = null, g = a;
    if ("pointerType" in h) {
      switch (h.pointerType) {
        case "mouse":
          p = wr.Mouse;
          break;
        case "touch":
          p = wr.Touch;
          break;
        case "pen":
          p = wr.Pen;
          break;
      }
      p === wr.Touch ? Pt[a] === Pt.MouseDown ? g = "TouchStart" : Pt[a] === Pt.MouseUp && (g = "TouchEnd") : wr.Pen;
    } else Ua(h) && (p = wr.Touch);
    p !== null ? (l = p, (g.startsWith("Touch") && p === wr.Touch || g.startsWith("Mouse") && p === wr.Mouse) && (p = null)) : Pt[a] === Pt.Click && (p = l, l = null);
    const f = Ua(h) ? h.changedTouches[0] : h;
    if (!f)
      return;
    const y = r.getId(d), { clientX: M, clientY: w } = f;
    Ee(e)({
      type: Pt[g],
      id: y,
      x: M,
      y: w,
      ...p !== null && { pointerType: p }
    });
  };
  return Object.keys(Pt).filter(
    (a) => Number.isNaN(Number(a)) && !a.endsWith("_Departed") && o[a] !== !1
  ).forEach((a) => {
    let h = pn(a);
    const d = u(a);
    if (window.PointerEvent)
      switch (Pt[a]) {
        case Pt.MouseDown:
        case Pt.MouseUp:
          h = h.replace(
            "mouse",
            "pointer"
          );
          break;
        case Pt.TouchStart:
        case Pt.TouchEnd:
          return;
      }
    c.push(Rt(h, d, t));
  }), Ee(() => {
    c.forEach((a) => a());
  });
}
function ah({
  scrollCb: e,
  doc: t,
  mirror: r,
  blockClass: n,
  blockSelector: i,
  sampling: s
}) {
  const o = Ee(
    ki(
      Ee((c) => {
        const l = Si(c);
        if (!l || At(l, n, i, !0))
          return;
        const u = r.getId(l);
        if (l === t && t.defaultView) {
          const a = Gp(t.defaultView);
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
      s.scroll || 100
    )
  );
  return Rt("scroll", o, t);
}
function Qv({ viewportResizeCb: e }, { win: t }) {
  let r = -1, n = -1;
  const i = Ee(
    ki(
      Ee(() => {
        const s = Xp(), o = Jp();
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
const e0 = ["INPUT", "TEXTAREA", "SELECT"], vd = /* @__PURE__ */ new WeakMap();
function t0({
  inputCb: e,
  doc: t,
  mirror: r,
  blockClass: n,
  blockSelector: i,
  ignoreClass: s,
  ignoreSelector: o,
  maskInputOptions: c,
  maskInputFn: l,
  sampling: u,
  userTriggeredOnInput: a
}) {
  function h(w) {
    let k = Si(w);
    const L = w.isTrusted, S = k && k.tagName;
    if (k && S === "OPTION" && (k = ke.parentElement(k)), !k || !S || e0.indexOf(S) < 0 || At(k, n, i, !0) || k.classList.contains(s) || o && k.matches(o))
      return;
    let x = k.value, A = !1;
    const P = ps(k) || "";
    P === "radio" || P === "checkbox" ? A = k.checked : (c[S.toLowerCase()] || c[P]) && (x = ds({
      element: k,
      maskInputOptions: c,
      tagName: S,
      type: P,
      value: x,
      maskInputFn: l
    })), d(
      k,
      a ? { text: x, isChecked: A, userTriggered: L } : { text: x, isChecked: A }
    );
    const $ = k.name;
    P === "radio" && $ && A && t.querySelectorAll(`input[type="radio"][name="${$}"]`).forEach((z) => {
      if (z !== k) {
        const ne = z.value;
        d(
          z,
          a ? { text: ne, isChecked: !A, userTriggered: !1 } : { text: ne, isChecked: !A }
        );
      }
    });
  }
  function d(w, k) {
    const L = vd.get(w);
    if (!L || L.text !== k.text || L.isChecked !== k.isChecked) {
      vd.set(w, k);
      const S = r.getId(w);
      Ee(e)({
        ...k,
        id: S
      });
    }
  }
  const g = (u.input === "last" ? ["change"] : ["input", "change"]).map(
    (w) => Rt(w, Ee(h), t)
  ), f = t.defaultView;
  if (!f)
    return () => {
      g.forEach((w) => w());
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
      (w) => Os(
        w[0],
        w[1],
        {
          set() {
            Ee(h)({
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
  ), Ee(() => {
    g.forEach((w) => w());
  });
}
function ms(e) {
  const t = [];
  function r(n, i) {
    if (Ji("CSSGroupingRule") && n.parentRule instanceof CSSGroupingRule || Ji("CSSMediaRule") && n.parentRule instanceof CSSMediaRule || Ji("CSSSupportsRule") && n.parentRule instanceof CSSSupportsRule || Ji("CSSConditionRule") && n.parentRule instanceof CSSConditionRule) {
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
function Pr(e, t, r) {
  let n, i;
  return e ? (e.ownerNode ? n = t.getId(e.ownerNode) : i = r.getId(e), {
    styleId: i,
    id: n
  }) : {};
}
function r0({ styleSheetRuleCb: e, mirror: t, stylesheetManager: r }, { win: n }) {
  if (!n.CSSStyleSheet || !n.CSSStyleSheet.prototype)
    return () => {
    };
  const i = n.CSSStyleSheet.prototype.insertRule;
  n.CSSStyleSheet.prototype.insertRule = new Proxy(i, {
    apply: Ee(
      (a, h, d) => {
        const [p, g] = d, { id: f, styleId: y } = Pr(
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
  const s = n.CSSStyleSheet.prototype.deleteRule;
  n.CSSStyleSheet.prototype.deleteRule = new Proxy(s, {
    apply: Ee(
      (a, h, d) => {
        const [p] = d, { id: g, styleId: f } = Pr(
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
  let o;
  n.CSSStyleSheet.prototype.replace && (o = n.CSSStyleSheet.prototype.replace, n.CSSStyleSheet.prototype.replace = new Proxy(o, {
    apply: Ee(
      (a, h, d) => {
        const [p] = d, { id: g, styleId: f } = Pr(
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
    apply: Ee(
      (a, h, d) => {
        const [p] = d, { id: g, styleId: f } = Pr(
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
  Zi("CSSGroupingRule") ? l.CSSGroupingRule = n.CSSGroupingRule : (Zi("CSSMediaRule") && (l.CSSMediaRule = n.CSSMediaRule), Zi("CSSConditionRule") && (l.CSSConditionRule = n.CSSConditionRule), Zi("CSSSupportsRule") && (l.CSSSupportsRule = n.CSSSupportsRule));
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
        apply: Ee(
          (d, p, g) => {
            const [f, y] = g, { id: M, styleId: w } = Pr(
              p.parentStyleSheet,
              t,
              r.styleMirror
            );
            return (M && M !== -1 || w && w !== -1) && e({
              id: M,
              styleId: w,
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
            }), d.apply(p, g);
          }
        )
      }
    ), h.prototype.deleteRule = new Proxy(
      u[a].deleteRule,
      {
        apply: Ee(
          (d, p, g) => {
            const [f] = g, { id: y, styleId: M } = Pr(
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
            }), d.apply(p, g);
          }
        )
      }
    );
  }), Ee(() => {
    n.CSSStyleSheet.prototype.insertRule = i, n.CSSStyleSheet.prototype.deleteRule = s, o && (n.CSSStyleSheet.prototype.replace = o), c && (n.CSSStyleSheet.prototype.replaceSync = c), Object.entries(l).forEach(([a, h]) => {
      h.prototype.insertRule = u[a].insertRule, h.prototype.deleteRule = u[a].deleteRule;
    });
  });
}
function lh({
  mirror: e,
  stylesheetManager: t
}, r) {
  var n, i, s;
  let o = null;
  r.nodeName === "#document" ? o = e.getId(r) : o = e.getId(ke.host(r));
  const c = r.nodeName === "#document" ? (n = r.defaultView) == null ? void 0 : n.Document : (s = (i = r.ownerDocument) == null ? void 0 : i.defaultView) == null ? void 0 : s.ShadowRoot, l = c != null && c.prototype ? Object.getOwnPropertyDescriptor(
    c == null ? void 0 : c.prototype,
    "adoptedStyleSheets"
  ) : void 0;
  return o === null || o === -1 || !c || !l ? () => {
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
      if (o !== null && o !== -1)
        try {
          t.adoptStyleSheets(u, o);
        } catch {
        }
      return h;
    }
  }), Ee(() => {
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
function n0({
  styleDeclarationCb: e,
  mirror: t,
  ignoreCSSAttributes: r,
  stylesheetManager: n
}, { win: i }) {
  const s = i.CSSStyleDeclaration.prototype.setProperty;
  i.CSSStyleDeclaration.prototype.setProperty = new Proxy(s, {
    apply: Ee(
      (c, l, u) => {
        var a;
        const [h, d, p] = u;
        if (r.has(h))
          return s.apply(l, [h, d, p]);
        const { id: g, styleId: f } = Pr(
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
          index: ms(l.parentRule)
        }), c.apply(l, u);
      }
    )
  });
  const o = i.CSSStyleDeclaration.prototype.removeProperty;
  return i.CSSStyleDeclaration.prototype.removeProperty = new Proxy(o, {
    apply: Ee(
      (c, l, u) => {
        var a;
        const [h] = u;
        if (r.has(h))
          return o.apply(l, [h]);
        const { id: d, styleId: p } = Pr(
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
          index: ms(l.parentRule)
        }), c.apply(l, u);
      }
    )
  }), Ee(() => {
    i.CSSStyleDeclaration.prototype.setProperty = s, i.CSSStyleDeclaration.prototype.removeProperty = o;
  });
}
function i0({
  mediaInteractionCb: e,
  blockClass: t,
  blockSelector: r,
  mirror: n,
  sampling: i,
  doc: s
}) {
  const o = Ee(
    (l) => ki(
      Ee((u) => {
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
    Rt("play", o(Nn.Play), s),
    Rt("pause", o(Nn.Pause), s),
    Rt("seeked", o(Nn.Seeked), s),
    Rt("volumechange", o(Nn.VolumeChange), s),
    Rt("ratechange", o(Nn.RateChange), s)
  ];
  return Ee(() => {
    c.forEach((l) => l());
  });
}
function s0({ fontCb: e, doc: t }) {
  const r = t.defaultView;
  if (!r)
    return () => {
    };
  const n = [], i = /* @__PURE__ */ new WeakMap(), s = r.FontFace;
  r.FontFace = function(l, u, a) {
    const h = new s(l, u, a);
    return i.set(h, {
      family: l,
      buffer: typeof u != "string",
      descriptors: a,
      fontSource: typeof u == "string" ? u : JSON.stringify(Array.from(new Uint8Array(u)))
    }), h;
  };
  const o = gn(
    t.fonts,
    "add",
    function(c) {
      return function(l) {
        return setTimeout(
          Ee(() => {
            const u = i.get(l);
            u && (e(u), i.delete(l));
          }),
          0
        ), c.apply(this, [l]);
      };
    }
  );
  return n.push(() => {
    r.FontFace = s;
  }), n.push(o), Ee(() => {
    n.forEach((c) => c());
  });
}
function o0(e) {
  const { doc: t, mirror: r, blockClass: n, blockSelector: i, selectionCb: s } = e;
  let o = !0;
  const c = Ee(() => {
    const l = t.getSelection();
    if (!l || o && (l != null && l.isCollapsed)) return;
    o = l.isCollapsed || !1;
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
    s({ ranges: u });
  });
  return c(), Rt("selectionchange", c);
}
function a0({
  doc: e,
  customElementCb: t
}) {
  const r = e.defaultView;
  return !r || !r.customElements ? () => {
  } : gn(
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
function l0(e, t) {
  const {
    mutationCb: r,
    mousemoveCb: n,
    mouseInteractionCb: i,
    scrollCb: s,
    viewportResizeCb: o,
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
    t.scroll && t.scroll(...f), s(...f);
  }, e.viewportResizeCb = (...f) => {
    t.viewportResize && t.viewportResize(...f), o(...f);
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
function c0(e, t = {}) {
  const r = e.doc.defaultView;
  if (!r)
    return () => {
    };
  l0(e, t);
  let n, i = () => {
  };
  e.recordDOM && ([n, i] = oh(e, e.doc));
  const s = Jv(e), o = Zv(e), c = ah(e), l = Qv(e, {
    win: r
  }), u = t0(e), a = i0(e);
  let h = () => {
  }, d = () => {
  }, p = () => {
  }, g = () => {
  };
  e.recordDOM && (h = r0(e, { win: r }), d = lh(e, e.doc), p = n0(e, {
    win: r
  }), e.collectFonts && (g = s0(e)));
  const f = o0(e), y = a0(e), M = [];
  for (const w of e.plugins)
    M.push(
      w.observer(w.callback, r, w.options)
    );
  return Ee(() => {
    ln.forEach((w) => w.reset()), n == null || n.disconnect(), i(), s(), o(), c(), l(), u(), a(), h(), d(), p(), g(), f(), y(), M.forEach((w) => w());
  });
}
function Ji(e) {
  return typeof window[e] < "u";
}
function Zi(e) {
  return !!(typeof window[e] < "u" && // Note: Generally, this check _shouldn't_ be necessary
  // However, in some scenarios (e.g. jsdom) this can sometimes fail, so we check for it here
  window[e].prototype && "insertRule" in window[e].prototype && "deleteRule" in window[e].prototype);
}
class wd {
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
class u0 {
  constructor(t) {
    Z(this, "iframes", /* @__PURE__ */ new WeakMap()), Z(this, "crossOriginIframeMap", /* @__PURE__ */ new WeakMap()), Z(this, "crossOriginIframeMirror", new wd(Rp)), Z(this, "crossOriginIframeStyleMirror"), Z(this, "crossOriginIframeRootIdMap", /* @__PURE__ */ new WeakMap()), Z(this, "mirror"), Z(this, "mutationCb"), Z(this, "wrappedEmit"), Z(this, "loadListener"), Z(this, "stylesheetManager"), Z(this, "recordCrossOriginIframes"), this.mutationCb = t.mutationCb, this.wrappedEmit = t.wrappedEmit, this.stylesheetManager = t.stylesheetManager, this.recordCrossOriginIframes = t.recordCrossOriginIframes, this.crossOriginIframeStyleMirror = new wd(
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
      case Re.FullSnapshot: {
        this.crossOriginIframeMirror.reset(t), this.crossOriginIframeStyleMirror.reset(t), this.replaceIdOnNode(r.data.node, t);
        const i = r.data.node.id;
        return this.crossOriginIframeRootIdMap.set(t, i), this.patchRootIdOnNode(r.data.node, i), {
          timestamp: r.timestamp,
          type: Re.IncrementalSnapshot,
          data: {
            source: xe.Mutation,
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
      case Re.Meta:
      case Re.Load:
      case Re.DomContentLoaded:
        return !1;
      case Re.Plugin:
        return r;
      case Re.Custom:
        return this.replaceIds(
          r.data.payload,
          t,
          ["id", "parentId", "previousId", "nextId"]
        ), r;
      case Re.IncrementalSnapshot:
        switch (r.data.source) {
          case xe.Mutation:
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
          case xe.Drag:
          case xe.TouchMove:
          case xe.MouseMove:
            return r.data.positions.forEach((i) => {
              this.replaceIds(i, t, ["id"]);
            }), r;
          case xe.ViewportResize:
            return !1;
          case xe.MediaInteraction:
          case xe.MouseInteraction:
          case xe.Scroll:
          case xe.CanvasMutation:
          case xe.Input:
            return this.replaceIds(r.data, t, ["id"]), r;
          case xe.StyleSheetRule:
          case xe.StyleDeclaration:
            return this.replaceIds(r.data, t, ["id"]), this.replaceStyleIds(r.data, t, ["styleId"]), r;
          case xe.Font:
            return r;
          case xe.Selection:
            return r.data.ranges.forEach((i) => {
              this.replaceIds(i, t, ["start", "end"]);
            }), r;
          case xe.AdoptedStyleSheet:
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
    t.type !== ih.Document && !t.rootId && (t.rootId = r), "childNodes" in t && t.childNodes.forEach((n) => {
      this.patchRootIdOnNode(n, r);
    });
  }
}
class d0 {
  constructor(t) {
    Z(this, "shadowDoms", /* @__PURE__ */ new WeakSet()), Z(this, "mutationCb"), Z(this, "scrollCb"), Z(this, "bypassOptions"), Z(this, "mirror"), Z(this, "restoreHandlers", []), this.mutationCb = t.mutationCb, this.scrollCb = t.scrollCb, this.bypassOptions = t.bypassOptions, this.mirror = t.mirror, this.init();
  }
  init() {
    this.reset(), this.patchAttachShadow(Element, document);
  }
  addShadowRoot(t, r) {
    if (!pi(t) || this.shadowDoms.has(t)) return;
    this.shadowDoms.add(t);
    const [n] = oh(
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
      ah({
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
        this.mirror.getId(ke.host(t))
      ), this.restoreHandlers.push(
        lh(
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
      gn(
        t.prototype,
        "attachShadow",
        function(i) {
          return function(s) {
            const o = i.call(this, s), c = ke.shadowRoot(this);
            return c && nh(this) && n.addShadowRoot(c, r), o;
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
var $n = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", p0 = typeof Uint8Array > "u" ? [] : new Uint8Array(256);
for (var Qi = 0; Qi < $n.length; Qi++)
  p0[$n.charCodeAt(Qi)] = Qi;
var h0 = function(e) {
  var t = new Uint8Array(e), r, n = t.length, i = "";
  for (r = 0; r < n; r += 3)
    i += $n[t[r] >> 2], i += $n[(t[r] & 3) << 4 | t[r + 1] >> 4], i += $n[(t[r + 1] & 15) << 2 | t[r + 2] >> 6], i += $n[t[r + 2] & 63];
  return n % 3 === 2 ? i = i.substring(0, i.length - 1) + "=" : n % 3 === 1 && (i = i.substring(0, i.length - 2) + "=="), i;
};
const xd = /* @__PURE__ */ new Map();
function f0(e, t) {
  let r = xd.get(e);
  return r || (r = /* @__PURE__ */ new Map(), xd.set(e, r)), r.has(t) || r.set(t, []), r.get(t);
}
const ch = (e, t, r) => {
  if (!e || !(dh(e, t) || typeof e == "object"))
    return;
  const n = e.constructor.name, i = f0(r, n);
  let s = i.indexOf(e);
  return s === -1 && (s = i.length, i.push(e)), s;
};
function ns(e, t, r) {
  if (e instanceof Array)
    return e.map((n) => ns(n, t, r));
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
    const n = e.constructor.name, i = h0(e);
    return {
      rr_type: n,
      base64: i
    };
  } else {
    if (e instanceof DataView)
      return {
        rr_type: e.constructor.name,
        args: [
          ns(e.buffer, t, r),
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
          args: [ns(e.data, t, r), e.width, e.height]
        };
      if (dh(e, t) || typeof e == "object") {
        const n = e.constructor.name, i = ch(e, t, r);
        return {
          rr_type: n,
          index: i
        };
      }
    }
  }
  return e;
}
const uh = (e, t, r) => e.map((n) => ns(n, t, r)), dh = (e, t) => !![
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
function m0(e, t, r, n) {
  const i = [], s = Object.getOwnPropertyNames(
    t.CanvasRenderingContext2D.prototype
  );
  for (const o of s)
    try {
      if (typeof t.CanvasRenderingContext2D.prototype[o] != "function")
        continue;
      const c = gn(
        t.CanvasRenderingContext2D.prototype,
        o,
        function(l) {
          return function(...u) {
            return At(this.canvas, r, n, !0) || setTimeout(() => {
              const a = uh(u, t, this);
              e(this.canvas, {
                type: Vn["2D"],
                property: o,
                args: a
              });
            }, 0), l.apply(this, u);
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
              type: Vn["2D"],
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
function g0(e) {
  return e === "experimental-webgl" ? "webgl" : e;
}
function Sd(e, t, r, n) {
  const i = [];
  try {
    const s = gn(
      e.HTMLCanvasElement.prototype,
      "getContext",
      function(o) {
        return function(c, ...l) {
          if (!At(this, t, r, !0)) {
            const u = g0(c);
            if ("__context" in this || (this.__context = u), n && ["webgl", "webgl2"].includes(u))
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
function Ed(e, t, r, n, i, s) {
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
        const u = gn(
          e,
          l,
          function(a) {
            return function(...h) {
              const d = a.apply(this, h);
              if (ch(d, s, this), "tagName" in this.canvas && !At(this.canvas, n, i, !0)) {
                const p = uh(h, s, this), g = {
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
        o.push(u);
      } catch {
        const u = Os(e, l, {
          set(a) {
            r(this.canvas, {
              type: t,
              property: l,
              args: [a],
              setter: !0
            });
          }
        });
        o.push(u);
      }
  return o;
}
function y0(e, t, r, n) {
  const i = [];
  return typeof t.WebGLRenderingContext < "u" && i.push(
    ...Ed(
      t.WebGLRenderingContext.prototype,
      Vn.WebGL,
      e,
      r,
      n,
      t
    )
  ), typeof t.WebGL2RenderingContext < "u" && i.push(
    ...Ed(
      t.WebGL2RenderingContext.prototype,
      Vn.WebGL2,
      e,
      r,
      n,
      t
    )
  ), () => {
    i.forEach((s) => s());
  };
}
const ph = `(function() {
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
`, Cd = typeof self < "u" && self.Blob && new Blob([ph], { type: "text/javascript;charset=utf-8" });
function b0(e) {
  let t;
  try {
    if (t = Cd && (self.URL || self.webkitURL).createObjectURL(Cd), !t) throw "";
    const r = new Worker(t, {
      name: e == null ? void 0 : e.name
    });
    return r.addEventListener("error", () => {
      (self.URL || self.webkitURL).revokeObjectURL(t);
    }), r;
  } catch {
    return new Worker(
      "data:text/javascript;charset=utf-8," + encodeURIComponent(ph),
      {
        name: e == null ? void 0 : e.name
      }
    );
  } finally {
    t && (self.URL || self.webkitURL).revokeObjectURL(t);
  }
}
class k0 {
  constructor(t) {
    Z(this, "pendingCanvasMutations", /* @__PURE__ */ new Map()), Z(this, "rafStamps", { latestId: 0, invokeId: null }), Z(this, "mirror"), Z(this, "mutationCb"), Z(this, "resetObservers"), Z(this, "frozen", !1), Z(this, "locked", !1), Z(this, "processMutation", (l, u) => {
      (this.rafStamps.invokeId && this.rafStamps.latestId !== this.rafStamps.invokeId || !this.rafStamps.invokeId) && (this.rafStamps.invokeId = this.rafStamps.latestId), this.pendingCanvasMutations.has(l) || this.pendingCanvasMutations.set(l, []), this.pendingCanvasMutations.get(l).push(u);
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
    const o = Sd(
      r,
      n,
      i,
      !0
    ), c = /* @__PURE__ */ new Map(), l = new b0();
    l.onmessage = (g) => {
      const { id: f } = g.data;
      if (c.set(f, !1), !("base64" in g.data)) return;
      const { base64: y, type: M, width: w, height: k } = g.data;
      this.mutationCb({
        id: f,
        type: Vn["2D"],
        commands: [
          {
            property: "clearRect",
            // wipe canvas
            args: [0, 0, w, k]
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
        const M = this.mirror.getId(f);
        if (c.get(M) || f.width === 0 || f.height === 0) return;
        if (c.set(M, !0), ["webgl", "webgl2"].includes(f.__context)) {
          const k = f.getContext(f.__context);
          ((y = k == null ? void 0 : k.getContextAttributes()) == null ? void 0 : y.preserveDrawingBuffer) === !1 && k.clear(k.COLOR_BUFFER_BIT);
        }
        const w = await createImageBitmap(f);
        l.postMessage(
          {
            id: M,
            bitmap: w,
            width: f.width,
            height: f.height,
            dataURLOptions: s.dataURLOptions
          },
          [w]
        );
      }), h = requestAnimationFrame(p);
    };
    h = requestAnimationFrame(p), this.resetObservers = () => {
      o(), cancelAnimationFrame(h);
    };
  }
  initCanvasMutationObserver(t, r, n) {
    this.startRAFTimestamping(), this.startPendingCanvasMutationFlusher();
    const i = Sd(
      t,
      r,
      n,
      !1
    ), s = m0(
      this.processMutation.bind(this),
      t,
      r,
      n
    ), o = y0(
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
class v0 {
  constructor(t) {
    Z(this, "trackedLinkElements", /* @__PURE__ */ new WeakSet()), Z(this, "mutationCb"), Z(this, "adoptedStyleSheetCb"), Z(this, "styleMirror", new qv()), this.mutationCb = t.mutationCb, this.adoptedStyleSheetCb = t.adoptedStyleSheetCb;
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
          rule: Ep(c, s.href),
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
class w0 {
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
let nt, is, Aa, gs = !1;
try {
  if (Array.from([1], (e) => e * 2)[0] !== 2) {
    const e = document.createElement("iframe");
    document.body.appendChild(e), Array.from = ((ru = e.contentWindow) == null ? void 0 : ru.Array.from) || Array.from, document.body.removeChild(e);
  }
} catch (e) {
  console.debug("Unable to override Array.from", e);
}
const tr = Ak();
function Wr(e = {}) {
  const {
    emit: t,
    checkoutEveryNms: r,
    checkoutEveryNth: n,
    blockClass: i = "rr-block",
    blockSelector: s = null,
    ignoreClass: o = "rr-ignore",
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
    packFn: M,
    sampling: w = {},
    dataURLOptions: k = {},
    mousemoveWait: L,
    recordDOM: S = !0,
    recordCanvas: x = !1,
    recordCrossOriginIframes: A = !1,
    recordAfter: P = e.recordAfter === "DOMContentLoaded" ? e.recordAfter : "load",
    userTriggeredOnInput: $ = !1,
    collectFonts: z = !1,
    inlineImages: ne = !1,
    plugins: J,
    keepIframeSrcFn: _ = () => !1,
    ignoreCSSAttributes: ze = /* @__PURE__ */ new Set([]),
    errorHandler: Ye
  } = e;
  Gv(Ye);
  const me = A ? window.parent === window : !0;
  let fe = !1;
  if (!me)
    try {
      window.parent.document && (fe = !1);
    } catch {
      fe = !0;
    }
  if (me && !t)
    throw new Error("emit function is required");
  if (!me && !fe)
    return () => {
    };
  L !== void 0 && w.mousemove === void 0 && (w.mousemove = L), tr.reset();
  const _e = h === !0 ? {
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
  } : d !== void 0 ? d : { password: !0 }, Fe = _p(p);
  Bv();
  let Ne, ge = 0;
  const rt = (ae) => {
    for (const $e of J || [])
      $e.eventProcessor && (ae = $e.eventProcessor(ae));
    return M && // Disable packing events which will be emitted to parent frames.
    !fe && (ae = M(ae)), ae;
  };
  nt = (ae, $e) => {
    var we;
    const pe = ae;
    if (pe.timestamp = bi(), (we = ln[0]) != null && we.isFrozen() && pe.type !== Re.FullSnapshot && !(pe.type === Re.IncrementalSnapshot && pe.data.source === xe.Mutation) && ln.forEach((et) => et.unfreeze()), me)
      t == null || t(rt(pe), $e);
    else if (fe) {
      const et = {
        type: "rrweb",
        event: rt(pe),
        origin: window.location.origin,
        isCheckout: $e
      };
      window.parent.postMessage(et, "*");
    }
    if (pe.type === Re.FullSnapshot)
      Ne = pe, ge = 0;
    else if (pe.type === Re.IncrementalSnapshot) {
      if (pe.data.source === xe.Mutation && pe.data.isAttachIframe)
        return;
      ge++;
      const et = n && ge >= n, ye = r && pe.timestamp - Ne.timestamp > r;
      (et || ye) && is(!0);
    }
  };
  const U = (ae) => {
    nt({
      type: Re.IncrementalSnapshot,
      data: {
        source: xe.Mutation,
        ...ae
      }
    });
  }, Q = (ae) => nt({
    type: Re.IncrementalSnapshot,
    data: {
      source: xe.Scroll,
      ...ae
    }
  }), K = (ae) => nt({
    type: Re.IncrementalSnapshot,
    data: {
      source: xe.CanvasMutation,
      ...ae
    }
  }), je = (ae) => nt({
    type: Re.IncrementalSnapshot,
    data: {
      source: xe.AdoptedStyleSheet,
      ...ae
    }
  }), de = new v0({
    mutationCb: U,
    adoptedStyleSheetCb: je
  }), se = new u0({
    mirror: tr,
    mutationCb: U,
    stylesheetManager: de,
    recordCrossOriginIframes: A,
    wrappedEmit: nt
  });
  for (const ae of J || [])
    ae.getMirror && ae.getMirror({
      nodeMirror: tr,
      crossOriginIframeMirror: se.crossOriginIframeMirror,
      crossOriginIframeStyleMirror: se.crossOriginIframeStyleMirror
    });
  const Xe = new w0();
  Aa = new k0({
    recordCanvas: x,
    mutationCb: K,
    win: window,
    blockClass: i,
    blockSelector: s,
    mirror: tr,
    sampling: w.canvas,
    dataURLOptions: k
  });
  const ht = new d0({
    mutationCb: U,
    scrollCb: Q,
    bypassOptions: {
      blockClass: i,
      blockSelector: s,
      maskTextClass: l,
      maskTextSelector: u,
      inlineStylesheet: a,
      maskInputOptions: _e,
      dataURLOptions: k,
      maskTextFn: f,
      maskInputFn: g,
      recordCanvas: x,
      inlineImages: ne,
      sampling: w,
      slimDOMOptions: Fe,
      iframeManager: se,
      stylesheetManager: de,
      canvasManager: Aa,
      keepIframeSrcFn: _,
      processedNodeManager: Xe
    },
    mirror: tr
  });
  is = (ae = !1) => {
    if (!S)
      return;
    nt(
      {
        type: Re.Meta,
        data: {
          href: window.location.href,
          width: Jp(),
          height: Xp()
        }
      },
      ae
    ), de.reset(), ht.init(), ln.forEach((we) => we.lock());
    const $e = Zk(document, {
      mirror: tr,
      blockClass: i,
      blockSelector: s,
      maskTextClass: l,
      maskTextSelector: u,
      inlineStylesheet: a,
      maskAllInputs: _e,
      maskTextFn: f,
      maskInputFn: g,
      slimDOM: Fe,
      dataURLOptions: k,
      recordCanvas: x,
      inlineImages: ne,
      onSerialize: (we) => {
        eh(we, tr) && se.addIframe(we), th(we, tr) && de.trackLinkElement(we), Ba(we) && ht.addShadowRoot(ke.shadowRoot(we), document);
      },
      onIframeLoad: (we, pe) => {
        se.attachIframe(we, pe), ht.observeAttachShadow(we);
      },
      onStylesheetLoad: (we, pe) => {
        de.attachLinkElement(we, pe);
      },
      keepIframeSrcFn: _
    });
    if (!$e)
      return console.warn("Failed to snapshot the document");
    nt(
      {
        type: Re.FullSnapshot,
        data: {
          node: $e,
          initialOffset: Gp(window)
        }
      },
      ae
    ), ln.forEach((we) => we.unlock()), document.adoptedStyleSheets && document.adoptedStyleSheets.length > 0 && de.adoptStyleSheets(
      document.adoptedStyleSheets,
      tr.getId(document)
    );
  };
  try {
    const ae = [], $e = (pe) => {
      var et;
      return Ee(c0)(
        {
          mutationCb: U,
          mousemoveCb: (ye, Ie) => nt({
            type: Re.IncrementalSnapshot,
            data: {
              source: Ie,
              positions: ye
            }
          }),
          mouseInteractionCb: (ye) => nt({
            type: Re.IncrementalSnapshot,
            data: {
              source: xe.MouseInteraction,
              ...ye
            }
          }),
          scrollCb: Q,
          viewportResizeCb: (ye) => nt({
            type: Re.IncrementalSnapshot,
            data: {
              source: xe.ViewportResize,
              ...ye
            }
          }),
          inputCb: (ye) => nt({
            type: Re.IncrementalSnapshot,
            data: {
              source: xe.Input,
              ...ye
            }
          }),
          mediaInteractionCb: (ye) => nt({
            type: Re.IncrementalSnapshot,
            data: {
              source: xe.MediaInteraction,
              ...ye
            }
          }),
          styleSheetRuleCb: (ye) => nt({
            type: Re.IncrementalSnapshot,
            data: {
              source: xe.StyleSheetRule,
              ...ye
            }
          }),
          styleDeclarationCb: (ye) => nt({
            type: Re.IncrementalSnapshot,
            data: {
              source: xe.StyleDeclaration,
              ...ye
            }
          }),
          canvasMutationCb: K,
          fontCb: (ye) => nt({
            type: Re.IncrementalSnapshot,
            data: {
              source: xe.Font,
              ...ye
            }
          }),
          selectionCb: (ye) => {
            nt({
              type: Re.IncrementalSnapshot,
              data: {
                source: xe.Selection,
                ...ye
              }
            });
          },
          customElementCb: (ye) => {
            nt({
              type: Re.IncrementalSnapshot,
              data: {
                source: xe.CustomElement,
                ...ye
              }
            });
          },
          blockClass: i,
          ignoreClass: o,
          ignoreSelector: c,
          maskTextClass: l,
          maskTextSelector: u,
          maskInputOptions: _e,
          inlineStylesheet: a,
          sampling: w,
          recordDOM: S,
          recordCanvas: x,
          inlineImages: ne,
          userTriggeredOnInput: $,
          collectFonts: z,
          doc: pe,
          maskInputFn: g,
          maskTextFn: f,
          keepIframeSrcFn: _,
          blockSelector: s,
          slimDOMOptions: Fe,
          dataURLOptions: k,
          mirror: tr,
          iframeManager: se,
          stylesheetManager: de,
          shadowDomManager: ht,
          processedNodeManager: Xe,
          canvasManager: Aa,
          ignoreCSSAttributes: ze,
          plugins: ((et = J == null ? void 0 : J.filter((ye) => ye.observer)) == null ? void 0 : et.map((ye) => ({
            observer: ye.observer,
            options: ye.options,
            callback: (Ie) => nt({
              type: Re.Plugin,
              data: {
                plugin: ye.name,
                payload: Ie
              }
            })
          }))) || []
        },
        y
      );
    };
    se.addLoadListener((pe) => {
      try {
        ae.push($e(pe.contentDocument));
      } catch (et) {
        console.warn(et);
      }
    });
    const we = () => {
      is(), ae.push($e(document)), gs = !0;
    };
    return ["interactive", "complete"].includes(document.readyState) ? we() : (ae.push(
      Rt("DOMContentLoaded", () => {
        nt({
          type: Re.DomContentLoaded,
          data: {}
        }), P === "DOMContentLoaded" && we();
      })
    ), ae.push(
      Rt(
        "load",
        () => {
          nt({
            type: Re.Load,
            data: {}
          }), P === "load" && we();
        },
        window
      )
    )), () => {
      ae.forEach((pe) => {
        try {
          pe();
        } catch (et) {
          String(et).toLowerCase().includes("cross-origin") || console.warn(et);
        }
      }), Xe.destroy(), gs = !1, Xv();
    };
  } catch (ae) {
    console.warn(ae);
  }
}
Wr.addCustomEvent = (e, t) => {
  if (!gs)
    throw new Error("please add custom event after start recording");
  nt({
    type: Re.Custom,
    data: {
      tag: e,
      payload: t
    }
  });
};
Wr.freezePage = () => {
  ln.forEach((e) => e.freeze());
};
Wr.takeFullSnapshot = (e) => {
  if (!gs)
    throw new Error("please take full snapshot after start recording");
  is(e);
};
Wr.mirror = tr;
var Md;
(function(e) {
  e[e.NotStarted = 0] = "NotStarted", e[e.Running = 1] = "Running", e[e.Stopped = 2] = "Stopped";
})(Md || (Md = {}));
const { addCustomEvent: S1 } = Wr, { freezePage: E1 } = Wr, { takeFullSnapshot: C1 } = Wr, es = 2, Ta = 4;
class x0 {
  constructor(t) {
    zi(this, "events", []);
    zi(this, "lastMeta", null);
    zi(this, "lastFull", null);
    this.opts = t;
  }
  push(t) {
    t.type === Ta && (this.lastMeta = t), t.type === es && (this.lastFull = t, this.events = []), this.events.push(t), this.prune();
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
    const t = [], r = this.events.some((i) => i.type === es), n = this.events.some((i) => i.type === Ta);
    return !r && this.lastFull ? (this.lastMeta && t.push(this.lastMeta), t.push(this.lastFull)) : r && !n && this.lastMeta && t.push(this.lastMeta), [...t, ...this.events];
  }
  /** True when the buffer can produce a scrubbable replay: a full snapshot + at least one event to
   *  play beyond the meta+full pair (a lone meta+full renders a single static frame, not a replay). */
  isPlayable() {
    const t = this.snapshot(), r = t.some((i) => i.type === es), n = t.some((i) => i.type !== es && i.type !== Ta);
    return r && n;
  }
  clear() {
    this.events = [], this.lastMeta = null, this.lastFull = null;
  }
}
function S0(e, t = {}) {
  const r = t.windowMs ?? 6e4, n = new x0({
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
const hh = "klav-sims-live", fh = "klav-sims-overlay", Rd = "klav-sims-ext-css";
let zt = null, on = null, Bt = null, Dn = null;
const Ur = /* @__PURE__ */ new Map(), Gt = /* @__PURE__ */ new Map();
let Ns = 0, ar = !1, cn = null, qn = null, Ei = !1, Sr = null, gl = 0, an = 0, Br = /* @__PURE__ */ new Set(), Mt = null, qr = null, qt = null, fr = [];
const mr = /* @__PURE__ */ new Set();
let Wn = !1, gr = "", ct = null, un = null, xr = null, $r = null, kt = null, dn = null, ir = null, rr = null, nr = null, Wt = null, Fn = null;
const Ps = /* @__PURE__ */ new Set();
function E0(e) {
  return String(e || "").trim().toLowerCase().replace(/\s+/g, " ");
}
function Kn(e) {
  const t = String(e ?? "") || (typeof location < "u" ? location.href : "");
  try {
    const r = new URL(t, typeof location < "u" ? location.href : "http://localhost/"), n = r.hash && r.hash !== "#" ? r.hash : "";
    return (r.pathname || "/") + (r.search || "") + n;
  } catch {
    return t || "/";
  }
}
function C0(e) {
  const t = Kn(e), r = t.indexOf("#"), n = r >= 0 && r < t.length - 1 ? t.slice(r + 1) : (t.split("#")[0].split("?")[0] || "/").split("/").filter(Boolean).pop();
  if (!n) return "Home";
  const i = decodeURIComponent(n).replace(/\.[a-z0-9]{1,5}$/i, "").replace(/[-_+]+/g, " ").trim();
  return i ? i.replace(/\b\w/g, (s) => s.toUpperCase()).slice(0, 48) : "Home";
}
function yl(e, t) {
  return `${Kn(t.pageUrl)}::${e}::${E0(t.text)}`;
}
const M0 = 0.55, R0 = 0.8, bl = [];
function mh(e) {
  const t = String(e || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(), r = /* @__PURE__ */ new Set();
  if (!t) return r;
  const n = `  ${t} `;
  for (let i = 0; i < n.length - 2; i++) r.add(n.slice(i, i + 3));
  return r;
}
function A0(e, t) {
  if (e.size === 0 || t.size === 0) return 0;
  let r = 0;
  for (const n of e) t.has(n) && r++;
  return r / Math.sqrt(e.size * t.size);
}
function T0(e, t) {
  const r = mh(t.text), n = Kn(t.pageUrl);
  return bl.some((i) => i.page === n && A0(r, i.grams) >= (i.simId === e ? M0 : R0));
}
function L0(e, t) {
  Ps.add(yl(e, t)), bl.push({ simId: e, page: Kn(t.pageUrl), grams: mh(t.text) });
}
function gh(e) {
  try {
    document.dispatchEvent(new CustomEvent("klavity:sims-live", { detail: { active: e } }));
  } catch {
  }
}
const _0 = `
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
`, I0 = `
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
function Ad(e, t) {
  const r = e.replace("#", ""), n = (c) => parseInt(c, 16), [i, s, o] = r.length === 3 ? [n(r[0] + r[0]), n(r[1] + r[1]), n(r[2] + r[2])] : [n(r.slice(0, 2)), n(r.slice(2, 4)), n(r.slice(4, 6))];
  return `rgba(${i},${s},${o},${t})`;
}
function O0(e) {
  if (e.suggestedBug) return !0;
  const t = String(e.priority ?? "").trim().toLowerCase();
  if (t && t !== "none") return !0;
  const r = String(e.sentiment ?? "").trim().toLowerCase();
  return r ? !(/* @__PURE__ */ new Set(["positive", "satisfied", "delighted", "neutral", "none"])).has(r) : !1;
}
function Wa() {
  var e, t;
  try {
    return ((t = (e = window.matchMedia) == null ? void 0 : e.call(window, "(prefers-reduced-motion: reduce)")) == null ? void 0 : t.matches) ?? !1;
  } catch {
    return !1;
  }
}
function N0(e) {
  return new Promise((t) => setTimeout(t, e));
}
function jn(e) {
  const t = String(e.priority ?? "").trim().toLowerCase();
  return t === "high" || t === "critical" || t === "urgent" ? "HIGH" : t === "medium" || t === "med" ? "MED" : t === "low" ? "LOW" : e.suggestedBug ? "HIGH" : null;
}
const yh = { HIGH: "h", MED: "m", LOW: "l" }, Td = { HIGH: 0, MED: 1, LOW: 2 };
function P0(e) {
  if (!e) return !1;
  if (e === Bt || e === zt || e.id === fh || e.id === hh || e.id === "klavity-widget-host") return !0;
  const t = e.classList;
  return !!t && t.contains("klav-halo");
}
function z0(e) {
  const t = [];
  for (const r of [Bt, zt])
    r && (t.push({ el: r, vis: r.style.visibility }), r.style.visibility = "hidden");
  try {
    return e();
  } finally {
    for (const { el: r, vis: n } of t) r.style.visibility = n;
  }
}
function bh(e) {
  const t = e.targetViewport;
  return {
    scrollX: Number.isFinite(t == null ? void 0 : t.scrollX) ? Number(t.scrollX) : window.scrollX,
    scrollY: Number.isFinite(t == null ? void 0 : t.scrollY) ? Number(t.scrollY) : window.scrollY,
    width: Math.max(1, Number.isFinite(t == null ? void 0 : t.width) ? Number(t.width) : window.innerWidth),
    height: Math.max(1, Number.isFinite(t == null ? void 0 : t.height) ? Number(t.height) : window.innerHeight)
  };
}
function kh(e, t) {
  return new DOMRect(
    t.scrollX + e.x * t.width,
    t.scrollY + e.y * t.height,
    Math.max(1, e.w * t.width),
    Math.max(1, e.h * t.height)
  );
}
function Ld(e) {
  return Math.max(0, e.width) * Math.max(0, e.height);
}
function $0(e, t) {
  const r = Math.max(e.left, t.left), n = Math.min(e.right, t.right), i = Math.max(e.top, t.top), s = Math.min(e.bottom, t.bottom);
  return Math.max(0, n - r) * Math.max(0, s - i);
}
function D0(e) {
  return new DOMRect(e.left + window.scrollX, e.top + window.scrollY, e.width, e.height);
}
function vh(e) {
  if (!e || !(e instanceof HTMLElement) || e === document.body || e === document.documentElement || P0(e)) return !1;
  const t = e.getBoundingClientRect();
  if (t.width < 8 || t.height < 8) return !1;
  try {
    const r = getComputedStyle(e);
    if (r.display === "none" || r.visibility === "hidden" || Number(r.opacity) === 0) return !1;
  } catch {
  }
  return !0;
}
function F0(e, t) {
  return z0(() => {
    const r = /* @__PURE__ */ new Set(), n = [], i = (o) => {
      let c = o;
      for (; c && c !== document.body && c !== document.documentElement; )
        !r.has(c) && vh(c) && (r.add(c), n.push(c)), c = c.parentElement;
    }, s = typeof document.elementsFromPoint == "function" ? document.elementsFromPoint(e, t) : [document.elementFromPoint(e, t)].filter(Boolean);
    for (const o of s) i(o);
    return n;
  });
}
function U0(e, t) {
  const r = bh(t), n = kh(e, r), i = Math.max(2, Math.min(window.innerWidth - 2, n.left + n.width / 2 - window.scrollX)), s = Math.max(2, Math.min(window.innerHeight - 2, n.top + n.height / 2 - window.scrollY)), o = F0(i, s);
  if (!o.length) return null;
  const c = Math.max(1, Ld(n));
  let l = null, u = -1 / 0;
  for (const a of o) {
    const h = D0(a.getBoundingClientRect()), d = $0(h, n);
    if (d <= 0) continue;
    const p = Math.max(1, Ld(h)), g = d / c, f = Math.max(0, (p - d) / p), y = a.tagName.toLowerCase(), M = /^(button|a|input|textarea|select|label|section|article|nav|header|footer|main|form)$/.test(y) ? 0.18 : 0, w = p > window.innerWidth * window.innerHeight * 0.92 ? 0.8 : 0, k = g - f * 0.35 + M - w;
    k > u && (l = a, u = k);
  }
  return l ?? o[0] ?? null;
}
async function B0(e, t) {
  if (e >= window.scrollX + 80 && e <= window.scrollX + window.innerWidth - 80 && t >= window.scrollY + 80 && t <= window.scrollY + window.innerHeight - 80) return;
  const i = Math.max(0, document.documentElement.scrollHeight - window.innerHeight), s = Math.max(0, document.documentElement.scrollWidth - window.innerWidth), o = Math.max(0, Math.min(i, t - window.innerHeight * 0.38)), c = Math.max(0, Math.min(s, e - window.innerWidth * 0.45));
  try {
    window.scrollTo({ top: o, left: c, behavior: Wa() ? "auto" : "smooth" });
  } catch {
    window.scrollTo(c, o);
  }
  await N0(Wa() ? 80 : 520);
}
const q0 = /* @__PURE__ */ new Set([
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
function W0(e) {
  const t = /* @__PURE__ */ new Set();
  return String(e || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((r) => r.length < 4 || q0.has(r) || t.has(r) ? !1 : (t.add(r), !0));
}
function j0(e) {
  const t = W0(e.text);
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
    if (!vh(o)) continue;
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
    const u = t.reduce((f, y) => f + (l.includes(y) ? 1 : 0), 0);
    if (!u) continue;
    const a = o.tagName.toLowerCase(), h = /^(button|a|input|textarea|select|label|h1|h2|h3|section|article|nav|header|footer|main|form)$/.test(a) ? 0.6 : 0, p = Math.max(1, c.width * c.height) > window.innerWidth * window.innerHeight * 0.85 ? 1.1 : 0, g = u / t.length + h - p;
    g > i && (n = o, i = g);
  }
  return n;
}
async function H0(e, t = {}) {
  if (e.region) {
    const r = bh(e), n = kh(e.region, r);
    t.scroll !== !1 && await B0(n.left + n.width / 2, n.top + n.height / 2);
    const i = U0(e.region, e);
    if (i) return i;
  }
  return j0(e);
}
function Y0() {
  if (zt && on) return on;
  zt = document.createElement("div"), zt.id = hh, zt.setAttribute("data-klavity-ui", "sims-live"), zt.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;", on = zt.attachShadow({ mode: "open" }), _b(on);
  const e = document.createElement("style");
  return e.textContent = _0, on.appendChild(e), document.body.appendChild(zt), on;
}
function wh() {
  if (Bt) return Bt;
  if (!document.getElementById(Rd)) {
    const e = document.createElement("style");
    e.id = Rd, e.textContent = I0, document.head.appendChild(e);
  }
  return Bt = document.createElement("div"), Bt.id = fh, Bt.setAttribute("data-klavity-ui", "sims-live-overlay"), Bt.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;z-index:2147483640;pointer-events:none;overflow:visible;", document.body.appendChild(Bt), Bt;
}
function xh(e, t) {
  return Tb({
    name: e.name,
    initials: e.initials,
    photoUrl: e.photoUrl,
    color: e.accent,
    animate: !1,
    legs: !0,
    size: t
  });
}
function Sh() {
  un && (un.textContent = "", [...Br].slice(0, 3).forEach((e) => {
    const t = Ur.get(e);
    t && un.appendChild(xh(t, 26));
  }));
}
function V0(e, t = {}) {
  if (!(typeof document > "u")) {
    if (!zt || !zt.isConnected) {
      Eh(e.map((r) => r.id), e, t);
      return;
    }
    t.onClose && (Mt = t.onClose), t.simControls && (qr = t.simControls);
    for (const r of e.slice(0, 8))
      Ur.has(r.id) || Ur.set(r.id, { simId: r.id, accent: r.accent || "#6366f1", initials: r.initials || r.name.slice(0, 2).toUpperCase(), name: r.name, photoUrl: r.photoUrl });
    Br = new Set(e.slice(0, 8).map((r) => r.id)), Sh(), yn(), ar && hn();
  }
}
function ys() {
  var e;
  it(qt), qt = null, mr.clear(), gr = "", (e = kt == null ? void 0 : kt.querySelector(".ksl-sims-btn")) == null || e.setAttribute("aria-expanded", "false");
}
function K0(e) {
  if (qt) {
    ys();
    return;
  }
  !kt || !qr || (qt = document.createElement("div"), qt.className = "ksl-simmenu", qt.setAttribute("role", "dialog"), qt.setAttribute("aria-label", "Run or stop Sims"), kt.appendChild(qt), e.setAttribute("aria-expanded", "true"), fr = [], Dr(!0), qr.list().then((t) => {
    fr = t, Dr();
  }).catch((t) => {
    gr = (t == null ? void 0 : t.message) || "Couldn't load your Sims.", Dr();
  }));
}
function G0(e) {
  const t = document.createElement("div"), r = mr.has(e.id);
  t.className = "ksl-sm-row" + (e.active ? e.running ? " is-running" : "" : " is-off") + (r ? " is-sel" : ""), t.dataset.simId = e.id;
  const n = document.createElement("span");
  n.className = "ksl-sm-av", n.style.background = X0(e.accent) || "#6366f1", n.textContent = (e.initials || e.name.slice(0, 2)).slice(0, 2).toUpperCase();
  const i = document.createElement("div");
  i.className = "ksl-sm-meta";
  const s = document.createElement("div");
  s.className = "ksl-sm-name", s.textContent = e.name;
  const o = document.createElement("div");
  if (o.className = "ksl-sm-st", o.textContent = e.active ? e.running ? "Running" : "Not running" : "Deactivated", o.dataset.kind = "run", i.append(s, o), !e.active) {
    t.setAttribute("aria-disabled", "true"), t.tabIndex = 0;
    const a = () => {
      gr = `${e.name} is deactivated. Activate this Sim on the Sims tab to run it.`, Dr();
    };
    return t.addEventListener("click", a), t.addEventListener("keydown", (h) => {
      (h.key === " " || h.key === "Enter") && (h.preventDefault(), a());
    }), t.append(n, i), t;
  }
  const c = document.createElement("span");
  c.className = "ksl-sm-chk" + (r ? " on" : ""), c.innerHTML = r ? ee("check", { size: 11 }) : "", t.setAttribute("role", "checkbox"), t.setAttribute("aria-checked", String(r)), t.tabIndex = 0;
  const l = () => {
    Wn || (r ? mr.delete(e.id) : mr.add(e.id), gr = "", Dr());
  };
  t.addEventListener("click", l), t.addEventListener("keydown", (a) => {
    a.target === t && (a.key === " " || a.key === "Enter") && (a.preventDefault(), l());
  });
  const u = document.createElement("button");
  return u.type = "button", u.className = "ksl-sm-act" + (e.running ? " is-stop" : ""), u.dataset.action = e.running ? "stop" : "run", u.disabled = Wn, u.setAttribute("aria-label", `${e.running ? "Stop" : "Run"} ${e.name}`), u.innerHTML = ee(e.running ? "square" : "play", { size: 11 }) + `<span>${e.running ? "Stop" : "Run"}</span>`, u.addEventListener("click", (a) => {
    a.stopPropagation(), ja(e.running ? "stop" : "run", [e.id]);
  }), u.addEventListener("keydown", (a) => a.stopPropagation()), t.append(c, n, i, u), t;
}
function Dr(e = !1) {
  var x;
  const t = qt;
  if (!t) return;
  const r = ((x = t.querySelector(".ksl-sm-list")) == null ? void 0 : x.scrollTop) ?? 0;
  t.textContent = "";
  const n = fr.filter((A) => A.active), i = n.filter((A) => A.running), s = n.filter((A) => !A.running), o = fr.filter((A) => !A.active), c = document.createElement("div");
  c.className = "ksl-sm-head";
  const l = document.createElement("button");
  l.type = "button", l.className = "ksl-sm-back", l.setAttribute("aria-label", "Back to findings"), l.title = "Back to findings", l.innerHTML = ee("chevron-left", { size: 16 }), l.addEventListener("click", () => ys());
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
    ys(), ss();
  }), d.appendChild(p), Mt) {
    const A = document.createElement("button");
    A.type = "button", A.className = "ksl-icon-btn ksl-close-btn ksl-sm-close", A.title = "Close and stop all Sims", A.setAttribute("aria-label", "Close Sims feedback and stop all Sims"), A.innerHTML = ee("x", { size: 15 }), A.addEventListener("click", () => {
      try {
        Mt == null || Mt();
      } catch {
      }
    }), d.appendChild(A);
  }
  c.append(l, u, d), t.appendChild(c);
  const g = document.createElement("div");
  if (g.className = "ksl-sm-list", e) g.innerHTML = '<div class="ksl-sm-empty">Loading Sims…</div>';
  else if (!fr.length) g.innerHTML = '<div class="ksl-sm-empty">No Sims in this project yet.</div>';
  else {
    if (n.length > 1) {
      const P = n.filter((ze) => mr.has(ze.id)).length, $ = P === n.length, z = document.createElement("div");
      z.className = "ksl-sm-all", z.setAttribute("role", "checkbox"), z.setAttribute("aria-checked", $ ? "true" : P ? "mixed" : "false"), z.tabIndex = 0;
      const ne = document.createElement("span");
      ne.className = "ksl-sm-chk" + ($ ? " on" : P ? " mixed" : ""), ne.innerHTML = $ ? ee("check", { size: 11 }) : P ? '<span style="width:8px;height:2px;background:#fff;border-radius:2px"></span>' : "";
      const J = document.createElement("span");
      J.textContent = "Select all", z.append(ne, J);
      const _ = () => {
        Wn || (n.forEach((ze) => $ ? mr.delete(ze.id) : mr.add(ze.id)), gr = "", Dr());
      };
      z.addEventListener("click", _), z.addEventListener("keydown", (ze) => {
        (ze.key === " " || ze.key === "Enter") && (ze.preventDefault(), _());
      }), g.appendChild(z);
    }
    const A = (P, $, z) => {
      if (!$.length) return;
      const ne = document.createElement("div");
      if (ne.className = "ksl-sm-group", ne.textContent = `${P} · ${$.length}`, g.appendChild(ne), z) {
        const J = document.createElement("div");
        J.className = "ksl-sm-group-note", J.textContent = z, g.appendChild(J);
      }
      for (const J of $) g.appendChild(G0(J));
    };
    A("Running", i), A("Not running", s), A("Deactivated", o, "Activate these on the Sims tab to run them here.");
  }
  if (t.appendChild(g), g.scrollTop = r, gr) {
    const A = document.createElement("div");
    A.className = "ksl-sm-note", A.setAttribute("role", "status"), A.textContent = gr, t.appendChild(A);
  }
  const f = n.filter((A) => mr.has(A.id)), y = f.filter((A) => !A.running).map((A) => A.id), M = f.filter((A) => A.running).map((A) => A.id), w = document.createElement("div");
  w.className = "ksl-sm-foot";
  const k = document.createElement("span");
  k.className = "ksl-sm-cnt", k.textContent = f.length ? `${f.length} selected` : "Tick Sims to run or stop several";
  const L = document.createElement("button");
  L.type = "button", L.className = "ksl-sm-bulk", L.dataset.action = "run-selected", L.disabled = Wn || !y.length, L.innerHTML = ee("play", { size: 11 }) + `<span>Run${y.length ? " " + y.length : ""}</span>`, L.addEventListener("click", () => void ja("run", y));
  const S = document.createElement("button");
  S.type = "button", S.className = "ksl-sm-bulk is-stop", S.dataset.action = "stop-selected", S.disabled = Wn || !M.length, S.innerHTML = ee("square", { size: 11 }) + `<span>Stop${M.length ? " " + M.length : ""}</span>`, S.addEventListener("click", () => void ja("stop", M)), w.append(k, L, S), t.appendChild(w);
}
let La = Promise.resolve(), ts = 0;
async function ja(e, t) {
  if (!qr || !t.length) return;
  const r = qr, n = new Set(t);
  fr = fr.map((s) => s.active && n.has(s.id) ? { ...s, running: e === "run" } : s);
  for (const s of t) mr.delete(s);
  const i = t.length;
  gr = e === "run" ? `${i === 1 ? "Sim is" : `${i} Sims are`} running.` : `${i === 1 ? "Sim" : `${i} Sims`} stopped. Reported issues stay here and in Sim Reports.`, Dr(), ts++, La = La.then(async () => {
    try {
      const s = await (e === "run" ? r.run(t) : r.stop(t));
      ts--, ts || (fr = s);
    } catch (s) {
      ts--, gr = (s == null ? void 0 : s.message) || "Couldn't update the Sims — please try again.";
      try {
        fr = await r.list();
      } catch {
      }
    }
    qt && qt.isConnected && Dr();
  }), await La;
}
function X0(e) {
  return /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(String(e || "")) ? String(e) : null;
}
function Eh(e, t = [], r = {}) {
  if (typeof document > "u") return;
  Ya(), Mt = r.onClose ?? null, qr = r.simControls ?? null;
  const n = Y0();
  wh(), Dn = new AbortController();
  const i = e === "all" ? t : t.filter((d) => e.includes(d.id));
  if (!i.length) {
    console.warn("[KlavitySims] deploy(): no matching Sims — panel not mounted."), Ya();
    return;
  }
  i.slice(0, 8).forEach((d) => {
    const p = d.accent || "#6366f1", g = d.initials || d.name.slice(0, 2).toUpperCase();
    Ur.set(d.id, { simId: d.id, accent: p, initials: g, name: d.name, photoUrl: d.photoUrl });
  });
  const s = document.createElement("div");
  s.className = "ksl-root", n.appendChild(s), Wt = document.createElement("div"), Wt.className = "ksl-sr", Wt.id = "ksl-announcer", Wt.setAttribute("aria-live", "polite"), Wt.setAttribute("aria-atomic", "true"), s.appendChild(Wt), ct = document.createElement("button"), ct.type = "button", ct.className = "ksl-launcher", ct.setAttribute("aria-label", "Open Sims feedback panel"), ct.addEventListener("click", () => Q0());
  const o = document.createElement("span");
  o.className = "ksl-pill", un = document.createElement("span"), un.className = "ksl-pill-avatars", xr = document.createElement("span"), xr.className = "ksl-pill-txt", o.append(un, xr), $r = document.createElement("span"), $r.className = "ksl-pill-badge", $r.hidden = !0, ct.append(o, $r);
  const c = document.createElement("div");
  if (c.className = "ksl-launch-group", c.appendChild(ct), Mt) {
    const d = document.createElement("button");
    d.type = "button", d.className = "ksl-stop-all", d.title = "Stop all Sims", d.setAttribute("aria-label", "Stop all Sims"), d.textContent = "Stop", d.addEventListener("click", (p) => {
      p.stopPropagation();
      try {
        Mt == null || Mt();
      } catch {
      }
    }), c.appendChild(d);
  }
  s.appendChild(c), Br = new Set(i.slice(0, 8).map((d) => d.id)), Sh(), kt = document.createElement("section"), kt.className = "ksl-panel", kt.setAttribute("aria-label", "Sims feedback"), kt.setAttribute("role", "dialog");
  const l = document.createElement("div");
  l.className = "ksl-head";
  const u = document.createElement("div");
  u.className = "ksl-title-row";
  const a = document.createElement("div");
  a.className = "ksl-title", a.textContent = "Sims feedback";
  const h = document.createElement("button");
  if (h.type = "button", h.className = "ksl-icon-btn", h.title = "Minimize", h.setAttribute("aria-label", "Minimize Sims feedback panel"), Mt) {
    h.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>', h.addEventListener("click", () => ss());
    const d = document.createElement("button");
    d.type = "button", d.className = "ksl-icon-btn ksl-close-btn", d.title = "Close and stop all Sims", d.setAttribute("aria-label", "Close Sims feedback and stop all Sims"), d.innerHTML = ee("x", { size: 15 }), d.addEventListener("click", () => {
      try {
        Mt == null || Mt();
      } catch {
      }
    });
    const p = document.createElement("span");
    if (p.className = "ksl-head-btns", qr) {
      const g = document.createElement("button");
      g.type = "button", g.className = "ksl-sims-btn", g.setAttribute("aria-haspopup", "dialog"), g.setAttribute("aria-expanded", "false"), g.title = "Run or stop Sims", g.innerHTML = ee("users", { size: 14 }) + "<span>Sims</span>", g.addEventListener("click", () => K0(g)), p.append(g);
    }
    p.append(h, d), u.append(a, p);
  } else
    h.innerHTML = ee("x", { size: 15 }), h.addEventListener("click", () => ss()), u.append(a, h);
  dn = document.createElement("div"), dn.className = "ksl-count", ir = document.createElement("div"), ir.className = "ksl-status", ir.hidden = !0, ir.setAttribute("role", "status"), rr = document.createElement("div"), rr.className = "ksl-chips", l.append(u, dn, ir, rr), nr = document.createElement("div"), nr.className = "ksl-list", nr.setAttribute("role", "list"), kt.append(l, nr), s.appendChild(kt), document.addEventListener("keydown", (d) => {
    if (d.key === "Escape" && qt) {
      ys();
      return;
    }
    d.key === "Escape" && ar && ss();
  }, { signal: Dn.signal }), gh(!0), yn();
}
function kl(e) {
  Ei = e, ct == null || ct.classList.toggle("is-reviewing", e), yn(), ar && hn();
}
function vl() {
  const e = Br.size || Ur.size, t = e === 1 ? "Sim is" : "Sims are";
  switch (Sr) {
    case "analysing":
      return `${e === 1 ? "Sim is" : `${e} Sims are`} analysing this page…`;
    case "running":
      return `${t} running on this page…`;
    case "completed": {
      const r = Ns - gl;
      return `Sim run completed · ${r ? `${r} new finding${r === 1 ? "" : "s"}` : "no new findings"}`;
    }
    case "failed":
      return "Sim run didn't finish — it will retry on the next change.";
    default:
      return "";
  }
}
function J0(e) {
  e === "analysing" ? (an === 0 && (gl = Ns), an++) : e === "completed" || e === "failed" ? (an = Math.max(0, an - 1), an > 0 && (e = "running")) : e === null && (an = 0), Sr = e, kl(e === "analysing" || e === "running"), Wt && e && (Wt.textContent = vl());
}
function Z0() {
  if (!ir || (ir.hidden = !Sr, ir.className = "ksl-status" + (Sr ? ` is-${Sr}` : ""), ir.textContent = "", !Sr)) return;
  const e = document.createElement("span");
  e.className = "ksl-status-dot";
  const t = document.createElement("span");
  t.className = "ksl-status-txt", t.textContent = vl(), ir.append(e, t);
}
function Q0() {
  !kt || !ct || (ar = !0, kt.classList.add("is-open"), ct.hidden = !0, ct.parentElement && (ct.parentElement.hidden = !0), hn());
}
function ss() {
  !kt || !ct || (ar = !1, kt.classList.remove("is-open"), ct.hidden = !1, ct.parentElement && (ct.parentElement.hidden = !1), yn());
}
function Ch() {
  const e = Array.from(Gt.values()), t = new Set(e.map((n) => n.entry.simId)), r = e.filter((n) => jn(n.obs) === "HIGH").length;
  return { total: e.length, sims: t.size, high: r };
}
function yn() {
  const e = Ch();
  if (xr)
    if (Sr === "analysing" || Sr === "running")
      xr.textContent = vl();
    else if (Ei && e.total === 0)
      xr.innerHTML = "Your Sims are reviewing…";
    else if (e.total === 0) {
      const t = Br.size || Ur.size;
      xr.innerHTML = `${t} Sim${t === 1 ? " is" : "s are"} running on this page`;
    } else
      xr.innerHTML = `<b>${e.total}</b> finding${e.total === 1 ? "" : "s"} from your Sims`;
  $r && ($r.hidden = e.high === 0, $r.textContent = `${e.high} high`), Z0(), ar && Mh(e);
}
function Mh(e) {
  dn && (e.total === 0 ? dn.innerHTML = Ei ? "Your Sims are reviewing this page…" : "No findings yet — your Sims are watching." : dn.innerHTML = `<b>${e.total}</b> finding${e.total === 1 ? "" : "s"} from <b>${e.sims}</b> Sim${e.sims === 1 ? "" : "s"}` + (e.high > 0 ? ` · <span class="ksl-hi">${e.high} high</span>` : "")), e1();
}
function e1() {
  if (!rr) return;
  const e = Array.from(Gt.values());
  if (rr.hidden = e.length === 0, rr.textContent = "", !e.length) return;
  const t = document.createElement("span");
  t.className = "ksl-chips-label", t.textContent = "Sim", rr.appendChild(t);
  const r = /* @__PURE__ */ new Map();
  e.forEach((i) => {
    const s = r.get(i.entry.simId) ?? { entry: i.entry, n: 0 };
    s.n += 1, r.set(i.entry.simId, s);
  }), r.forEach(({ entry: i, n: s }) => {
    const o = document.createElement("button");
    o.type = "button", o.className = "ksl-chip" + (cn === i.simId ? " is-on" : ""), o.setAttribute("aria-pressed", String(cn === i.simId));
    const c = document.createElement("span");
    c.className = "ksl-dot", c.style.background = i.accent, o.append(c, document.createTextNode(`${i.initials} · ${s}`)), o.addEventListener("click", () => {
      cn = cn === i.simId ? null : i.simId, hn();
    }), rr.appendChild(o);
  });
  const n = document.createElement("span");
  n.className = "ksl-chips-label", n.style.marginLeft = "6px", n.textContent = "Priority", rr.appendChild(n), ["HIGH", "MED", "LOW"].forEach((i) => {
    const s = e.filter((l) => jn(l.obs) === i).length;
    if (!s) return;
    const o = document.createElement("button");
    o.type = "button";
    const c = qn === i;
    o.className = "ksl-chip" + (c ? ` sev-on-${yh[i]}` : ""), o.setAttribute("aria-pressed", String(c)), o.textContent = `${i} · ${s}`, o.addEventListener("click", () => {
      qn = qn === i ? null : i, hn();
    }), rr.appendChild(o);
  });
}
function t1() {
  return Array.from(Gt.values()).filter((e) => !cn || e.entry.simId === cn).filter((e) => !qn || jn(e.obs) === qn).sort((e, t) => {
    const r = jn(e.obs), n = jn(t.obs), i = r ? Td[r] : 3, s = n ? Td[n] : 3;
    return i - s;
  });
}
function r1(e) {
  const { entry: t, obs: r } = e, n = jn(r), i = document.createElement("div");
  i.className = "ksl-row", i.setAttribute("role", "listitem"), i.dataset.id = e.id, i.style.borderLeftColor = t.accent;
  const s = document.createElement("div");
  s.className = "ksl-r-head", s.appendChild(xh(t, 26));
  const o = document.createElement("span");
  o.className = "ksl-r-name", o.style.color = t.accent, o.textContent = t.name, s.appendChild(o);
  const c = String(r.sentiment ?? "").trim();
  if (c) {
    const g = document.createElement("span");
    g.className = "ksl-r-sent", g.textContent = c, s.appendChild(g);
  }
  if (n) {
    const g = document.createElement("span");
    g.className = `ksl-sev ${yh[n]}`, g.setAttribute("aria-label", `Priority: ${n}`), g.textContent = n, s.appendChild(g);
  }
  i.appendChild(s);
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
  h.type = "button", h.className = "ksl-r-act track", h.innerHTML = ee("bug", { size: 12 }) + " Track as Bug", h.setAttribute("aria-label", `Track feedback from ${t.name} as a bug`), h.addEventListener("click", () => {
    var g;
    (g = os.onTriage) == null || g.call(os, r, t.name), _d(e.id);
  });
  const d = document.createElement("button");
  d.type = "button", d.className = "ksl-r-act jump", d.innerHTML = ee("map-pin", { size: 12 }) + " Jump to on page", d.setAttribute("aria-label", `Jump to where ${t.name} flagged this`), d.addEventListener("click", () => {
    i1(e.id);
  });
  const p = document.createElement("button");
  return p.type = "button", p.className = "ksl-r-act dismiss", p.textContent = "Dismiss", p.setAttribute("aria-label", `Dismiss feedback from ${t.name}`), p.addEventListener("click", () => {
    _d(e.id);
  }), a.append(h, d, p), i.appendChild(a), i;
}
function n1(e) {
  e.querySelectorAll(".ksl-row").forEach((t) => {
    const r = t.querySelector(".ksl-r-obs");
    r && r.scrollHeight - r.clientHeight > 4 && t.classList.add("is-clamped");
  });
}
function hn() {
  if (!nr || !ar) {
    yn();
    return;
  }
  const e = Ch();
  Mh(e);
  const t = t1();
  if (nr.textContent = "", !t.length) {
    const c = document.createElement("div");
    c.className = "ksl-empty";
    const l = Gt.size > 0;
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
    nr.appendChild(c), Gt.forEach((u) => {
      u.rowEl = null;
    });
    return;
  }
  const r = [], n = /* @__PURE__ */ new Map();
  for (const c of t) {
    let l = n.get(c.page);
    l || (l = { page: c.page, label: c.pageLabel, items: [] }, n.set(c.page, l), r.push(l)), l.items.push(c);
  }
  const i = Kn(typeof location < "u" ? location.href : ""), s = r.length > 1;
  for (const c of r) {
    if (s || c.page !== i) {
      const l = document.createElement("div");
      l.className = "ksl-pagegroup" + (c.page === i ? " is-current" : ""), l.setAttribute("role", "presentation");
      const u = document.createElement("span");
      u.className = "ksl-pagegroup-name", u.textContent = c.label, u.title = c.page;
      const a = document.createElement("span");
      if (a.className = "ksl-pagegroup-count", a.textContent = String(c.items.length), l.append(u, a), c.page === i) {
        const h = document.createElement("span");
        h.className = "ksl-pagegroup-here", h.textContent = "this page", l.appendChild(h);
      }
      nr.appendChild(l);
    }
    for (const l of c.items) {
      const u = r1(l);
      l.rowEl = u, nr.appendChild(u);
    }
  }
  const o = new Set(t.map((c) => c.id));
  Gt.forEach((c) => {
    o.has(c.id) || (c.rowEl = null);
  }), n1(nr);
}
function Ha() {
  Fn == null || Fn(), Fn = null;
}
async function i1(e) {
  const t = Gt.get(e);
  if (!t) return;
  const r = await H0(t.obs, { scroll: !0 });
  !r || !Bt || s1(r, t.entry.accent);
}
function s1(e, t) {
  Ha();
  const r = wh(), n = document.createElement("div");
  n.className = "klav-halo", n.style.borderColor = t, n.style.boxShadow = `0 0 0 4px ${Ad(t, 0.16)},0 0 24px ${Ad(t, 0.2)}`, r.appendChild(n);
  const i = new AbortController(), s = () => {
    const u = e.getBoundingClientRect(), a = u.width > 0 && u.height > 0 && u.bottom > 0 && u.right > 0 && u.top < window.innerHeight && u.left < window.innerWidth;
    n.style.display = a ? "" : "none", a && (n.style.left = `${u.left - 5}px`, n.style.top = `${u.top - 5}px`, n.style.width = `${u.width + 10}px`, n.style.height = `${u.height + 10}px`);
  }, o = () => requestAnimationFrame(s);
  s(), window.addEventListener("scroll", o, { passive: !0, signal: i.signal }), window.addEventListener("resize", o, { signal: i.signal });
  const c = setTimeout(() => {
    n.style.opacity = "0", n.style.transition = "opacity .3s ease", setTimeout(() => {
      Fn === l && Ha();
    }, 320);
  }, 3200), l = () => {
    clearTimeout(c), i.abort(), it(n);
  };
  Fn = l;
}
function o1(e, t) {
  const r = `f_${e.simId}_${++Ns}`;
  Gt.set(r, { id: r, entry: e, obs: t, rowEl: null, page: Kn(t.pageUrl), pageLabel: C0(t.pageUrl) }), ar ? hn() : yn(), Wt && (Wt.textContent = "", requestAnimationFrame(() => {
    Wt && (Wt.textContent = `${e.name}: ${t.text || ""}`);
  }));
}
function a1(e) {
  const t = Gt.get(e);
  if (!t) return;
  const r = () => {
    Gt.delete(e), ar ? hn() : yn();
  };
  t.rowEl && ar ? (t.rowEl.classList.add("is-removing"), setTimeout(r, Wa() ? 0 : 300)) : r();
}
function _d(e) {
  const t = Gt.get(e);
  t && (Ps.add(yl(t.entry.simId, t.obs)), a1(e));
}
function l1(e, t, r) {
  if (!zt) return;
  const n = Ur.get(e);
  if (!n) {
    console.warn(`[KlavitySims] renderFeedback: simId "${e}" not registered`);
    return;
  }
  if (r.length && !(Br.size && !Br.has(e))) {
    kl(!1);
    for (const i of r) {
      if (!O0(i)) continue;
      const s = yl(e, i);
      Ps.has(s) || T0(e, i) || (L0(e, i), o1(n, i));
    }
  }
}
function Ya() {
  Ha(), Gt.clear(), Ns = 0, Ur.clear(), Ps.clear(), bl.length = 0, ar = !1, cn = null, qn = null, Ei = !1, Sr = null, gl = 0, an = 0, Br = /* @__PURE__ */ new Set(), Mt = null, qr = null, qt = null, fr = [], mr.clear(), Wn = !1, gr = "", Dn == null || Dn.abort(), Dn = null, ct = null, un = null, xr = null, $r = null, kt = null, dn = null, ir = null, rr = null, nr = null, Wt = null, it(Bt), Bt = null, it(zt), zt = null, on = null, gh(!1);
}
const os = {
  deploy: Eh,
  updateSims: V0,
  setReviewing: kl,
  setRunStatus: J0,
  renderFeedback: l1,
  undeploy: Ya,
  onTriage: null
};
function c1() {
  typeof window > "u" || window.KlavitySims || (window.KlavitySims = os);
}
typeof window < "u" && c1();
const Id = "klav-ao-css", u1 = "klav-ao-overlay";
function d1(e, t, r, n, i, s = 10) {
  const l = !(e.y - r - 14 >= s), u = l ? e.y + e.h + 14 : e.y - r - 14, a = Math.max(s, Math.min(u, i - r - s));
  return { left: Math.max(s, Math.min(e.x, n - t - s)), top: a, below: l };
}
const p1 = `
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
let sn = null, h1 = 1;
const bs = /* @__PURE__ */ new Map();
function Od(e, t) {
  const r = e.replace("#", ""), n = (c) => parseInt(c, 16), [i, s, o] = r.length === 3 ? [n(r[0] + r[0]), n(r[1] + r[1]), n(r[2] + r[2])] : [n(r.slice(0, 2)), n(r.slice(2, 4)), n(r.slice(4, 6))];
  return `rgba(${i},${s},${o},${t})`;
}
function f1() {
  if (sn) return sn;
  if (!document.getElementById(Id)) {
    const e = document.createElement("style");
    e.id = Id, e.textContent = p1, document.head.appendChild(e);
  }
  return sn = document.createElement("div"), sn.id = u1, sn.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;pointer-events:none;overflow:visible;z-index:2147483640;", document.body.appendChild(sn), sn;
}
function M1(e, t, r = {}) {
  const n = f1(), i = r.color ?? "#6366f1", s = `klav-ao-${h1++}`, o = 5, c = document.createElement("div");
  c.className = "klav-ao-halo", c.dataset.aoId = s, c.style.left = e.x - o + "px", c.style.top = e.y - o + "px", c.style.width = e.w + o * 2 + "px", c.style.height = e.h + o * 2 + "px", c.style.borderColor = i, c.style.boxShadow = `0 0 0 4px ${Od(i, 0.14)},0 0 24px ${Od(i, 0.18)}`, n.appendChild(c);
  let l = null;
  if (t) {
    const h = { x: e.x - o, y: e.y - o, w: e.w + o * 2, h: e.h + o * 2 }, { left: d, top: p, below: g } = d1(
      h,
      224,
      96,
      window.innerWidth,
      window.innerHeight
    );
    l = document.createElement("div"), l.className = "klav-ao-pin" + (g ? " tail-top" : ""), l.dataset.aoId = s, l.style.borderLeftColor = i, l.style.left = d + "px", l.style.top = p + "px", l.setAttribute("role", "status"), l.setAttribute("aria-label", `Annotation: ${t}`);
    const f = document.createElement("div");
    f.className = "klav-ao-hd";
    const y = document.createElement("span");
    y.className = "klav-ao-lbl", y.style.color = i, y.textContent = t, f.appendChild(y);
    const M = r.priority ?? r.severity;
    if (M) {
      const k = M === "medium" ? " sev-m" : M === "low" ? " sev-l" : "", L = document.createElement("span");
      L.className = `klav-ao-sev${k}`, L.textContent = M, f.appendChild(L);
    }
    const w = document.createElement("button");
    w.className = "klav-ao-dismiss", w.textContent = "Dismiss", w.addEventListener("click", () => Rh(s)), l.appendChild(f), l.appendChild(w), n.appendChild(l);
  }
  return bs.set(s, { halo: c, pin: l }), s;
}
function Rh(e) {
  const t = bs.get(e);
  if (!t) return;
  bs.delete(e);
  const { halo: r, pin: n } = t;
  n ? (n.classList.add("is-out"), r.style.animation = "klav-ao-pin-out .22s ease-in forwards", setTimeout(() => {
    it(n), it(r);
  }, 240)) : it(r);
}
function R1() {
  for (const e of [...bs.keys()]) Rh(e);
}
let wl = In, zr = "";
const Ah = { consoleErrors: [], networkFailures: [] };
let xl, Th, Hn = null;
function _n() {
  return wl.backendUrl || sp;
}
const m1 = 15e3;
function li(e, t = {}, r = m1) {
  const n = new AbortController(), i = setTimeout(() => n.abort(), r);
  return fetch(e, { ...t, signal: n.signal }).finally(() => clearTimeout(i));
}
function Lh(e) {
  const t = {};
  for (const [r, n] of Object.entries(e))
    n != null && (t[String(r).slice(0, 64)] = String(n).slice(0, 1e3));
  return t;
}
async function Nd() {
  return zg(document.body, {
    filter: (e) => e.id !== "klavity-sdk-host"
  });
}
function g1() {
  return Qg(Ah, { identity: xl, metadata: Th });
}
async function y1(e) {
  return Vg(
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
      projectId: zr || void 0,
      replayEvents: e.replayEvents
    },
    wl,
    { backend: Pb }
  );
}
function Sl(e = "bug") {
  const t = vb(e, {
    onCaptureFull: Nd,
    // #638: render the "Attach console logs" toggle (default OFF). Console errors ride the report only when
    // the reporter opts in (p.attachConsole) — parity with the widget's privacy-preserving default.
    consoleAttachToggle: !0,
    // Pre-compress each screenshot as it's captured (runs while the reporter types), same as the widget —
    // by submit time the promise is settled so there's zero compression delay before upload.
    compressImage: tu,
    // ── KLA-729 composer AI-assist (parity with widget.ts) — all best-effort, all resolve null on failure ──
    // KLAVITYKLA-241 pre-submit known-issue check: as the reporter types, ask the backend whether this
    // project already tracks a matching issue so they don't file a blind duplicate.
    onCheckKnown: async (r) => {
      try {
        const n = await li(_n() + "/api/widget/known-check", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ project: zr, text: r, url: location.href })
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
        const i = await li(_n() + "/api/report/clarity", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ projectId: zr, text: r, pageUrl: location.href, images: (n == null ? void 0 : n.images) ?? 0, client: xo() })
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
        const i = await li(_n() + "/api/report/enhance", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            projectId: zr,
            text: r,
            pageUrl: location.href,
            shot: (n == null ? void 0 : n.shot) || "",
            annotations: (n == null ? void 0 : n.annotations) || null,
            annotationTexts: (n == null ? void 0 : n.annotationTexts) || [],
            picked: (n == null ? void 0 : n.picked) || null,
            images: (n == null ? void 0 : n.images) ?? 0,
            client: xo()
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
        s.append("projectId", zr), s.append("audio", r, "recording.webm"), r.type && s.append("mime", r.type), s.append("pageUrl", location.href), n != null && n.text && s.append("text", n.text), (i = n == null ? void 0 : n.frames) != null && i.length && s.append("frames", JSON.stringify(n.frames));
        const o = await li(_n() + "/api/report/split", { method: "POST", body: s }, 9e4);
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
        n.append("projectId", zr), n.append("audio", r, "dictation.webm"), r.type && n.append("mime", r.type);
        const i = await li(_n() + "/api/voice/transcribe", { method: "POST", body: n });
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
        const r = new URL(_n() + "/api/voice/stream");
        return r.protocol = r.protocol === "https:" ? "wss:" : "ws:", r.searchParams.set("project", zr), r.toString();
      } catch {
        return;
      }
    })(),
    // KLAVITYKLA-438 "Record me": expose the button when the browser can screen-record, driving the
    // consent → record overlay from the shared sdk recorder (same as the widget).
    allowRecording: (() => {
      try {
        return kp();
      } catch {
        return !1;
      }
    })(),
    onRecord: (r) => rk({ onPhase: r }),
    // PX4 #425: allow non-image file attachments through the unified attach control (parity with widget).
    allowFileAttachments: !0,
    // Files over the single-request caps upload in chunks first (core submitReport → large-upload).
    largeFileUploads: !0,
    onSubmit: async (r) => {
      const n = await Promise.all(r.screenshots.map((o) => tu(o))), i = await Promise.all(n.map((o) => nk(o))), s = g1();
      return r.attachConsole !== !0 && (s.consoleErrors = []), y1({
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
        reporter: xl,
        clientInfo: xo(),
        referrer: typeof document < "u" && document.referrer || void 0,
        replayEvents: (Hn == null ? void 0 : Hn.getEvents()) ?? []
      });
    }
  });
  setTimeout(async () => {
    try {
      const r = await Nd();
      t.addScreenshot(r);
    } catch {
    }
  }, 200);
}
function b1() {
  if (typeof document > "u" || !document.body) return;
  let e = document.getElementById("klavity-sdk-host");
  e || (e = document.createElement("div"), e.id = "klavity-sdk-host", e.style.cssText = "display:none!important;position:fixed;width:0;height:0;pointer-events:none;", document.body.appendChild(e)), e.setAttribute("data-klavity-ui", "sdk");
}
function k1() {
  ey(Ah, { consoleLevels: !0 });
}
function _h(e) {
  xl = e ? Lh(e) : void 0;
}
function Ih(e) {
  Th = e ? Lh(e) : void 0;
}
function v1() {
  if (typeof document > "u" || document.getElementById("klavity-sdk-menu-anim")) return;
  const e = document.createElement("style");
  e.id = "klavity-sdk-menu-anim", e.textContent = zb, (document.head || document.documentElement).appendChild(e);
}
function w1() {
  document.addEventListener("contextmenu", (e) => {
    if (tb(e.target)) return;
    e.preventDefault(), v1();
    const t = document.createElement("div");
    t.className = "klm-menu", t.style.cssText = "position:fixed;z-index:2147483647;width:200px;max-width:calc(100vw - 16px);border-radius:20px;overflow:hidden;font-family:system-ui,-apple-system,sans-serif;transform-origin:top left;padding:8px;display:flex;flex-direction:column;gap:7px;box-sizing:border-box;pointer-events:auto;background:radial-gradient(135% 90% at 50% -12%, rgba(139,92,246,.18), rgba(139,92,246,0) 55%), linear-gradient(180deg, rgba(250,247,240,.95), rgba(243,236,225,.96));border:1px solid rgba(255,255,255,.55);box-shadow:0 24px 60px -12px rgba(76,40,130,.32), 0 8px 22px rgba(99,102,241,.16), 0 1.5px 4px rgba(25,20,15,.10), inset 0 1px 0 rgba(255,255,255,.75);";
    const r = (u, a, h, d, p = {}) => {
      const g = Db(document, { iconHtml: ee(u), label: a, desc: h, primary: p.primary });
      return g.addEventListener("click", () => {
        o(), Sl(d);
      }), g;
    };
    t.appendChild(r("zap", "Report a Bug", "Snap the page and tell us what broke.", "bug", { primary: !0 })), t.appendChild(r("lightbulb", "Request a Feature", "Suggest something you'd love to see.", "feature")), t.style.left = e.clientX + "px", t.style.top = "-9999px", document.body.appendChild(t);
    const n = 8, i = Math.max(n, Math.min(e.clientX, window.innerWidth - t.offsetWidth - n)), s = Math.max(n, Math.min(e.clientY, window.innerHeight - t.offsetHeight - n));
    t.style.left = i + "px", t.style.top = s + "px";
    const o = () => {
      it(t), document.removeEventListener("click", c), document.removeEventListener("keydown", l, !0);
    }, c = (u) => {
      (!u || !t.contains(u.target)) && o();
    }, l = (u) => {
      u.key === "Escape" && o();
    };
    setTimeout(() => {
      document.addEventListener("click", c), document.addEventListener("keydown", l, !0);
    }, 0);
  });
}
function Oh(e = {}) {
  if (wl = {
    ...In,
    ...e,
    jira: { ...In.jira, ...e.jira },
    linear: { ...In.linear, ...e.linear },
    github: { ...In.github, ...e.github },
    plane: { ...In.plane, ...e.plane }
  }, typeof e.projectId == "string" && (zr = e.projectId), k1(), b1(), w1(), !Hn)
    try {
      Hn = S0(Wr);
    } catch {
      Hn = null;
    }
}
typeof window < "u" && (window.KlavitySnap = { init: Oh, openModal: Sl, identify: _h, setMetadata: Ih });
const A1 = { init: Oh, openModal: Sl, identify: _h, setMetadata: Ih };
export {
  os as KlavitySims,
  os as SimsLive,
  Rh as clearAnnotation,
  R1 as clearAnnotations,
  A1 as default,
  _h as identify,
  Oh as init,
  c1 as installKlavitySims,
  Sl as openModal,
  Ih as setMetadata,
  M1 as showAnnotation
};
