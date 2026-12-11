const APP_NAME = "Reportes · Cosecha";
const TTL_MS = 12 * 3600 * 1000;
const TXT_NO_CONTRACT = "NO TIENE CONTRATO";
const MULTI_SUP_PIN = "0105";

const BD_FILES = {
  ciclos: "BD_CICLOS.json",
  formatos: "BD_FORMATOS.json",
  destinos: "BD_DESTINOS.json"
};

const CK = {
  TH: "ab_v1_theme",
  BG: "ab_v1_bg",
  SES: "ab_v1_ses_",
  PERS: "ab_v1_pers",
  LAB: "ab_v1_lab",
  ZF: "ab_v1_zf",
  USR: "ab_v1_usr",
  MAE: "ab_v1_mae_",
  SUP: "ab_v1_sup_",
  FIJ: "ab_v1_fij_",
  TAR: "ab_v1_tar_",
  ASI: "ab_v1_asi_",
  REPD: "ab_v1_repd_",
  RES: "ab_v1_res_",
  DASH: "ab_v1_dash_",
  DCFG: "ab_v1_dcfg",
  RLAB: "ab_v1_rlab_",
  ALM: "ab_v1_alm_diario"
};


const SVG = {
  folder: `<svg viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
  menu: `<svg viewBox="0 0 24 24"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
  logout: `<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  image: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`
};

let __cloudUid = 0;
function cloudStatusHtml(id, mode = "pend") {
  const uid = `cl_cp_${++__cloudUid}`;
  const cls = mode === "done" ? "st-done" : (mode === "load" ? "st-load" : "st-pend");
  const title = mode === "done" ? "Sincronizado con el servidor" : (mode === "load" ? "Guardando en servidor..." : "Pendiente de guardar");
  const fy = mode === "done" ? "2" : (mode === "load" ? "10" : "18");
  const fh = mode === "done" ? "22" : (mode === "load" ? "14" : "6");
  const fcol = mode === "done" ? "rgba(16,185,129,0.28)" : "rgba(245,158,11,0.34)";
  const dPath = "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z";
  return `<span id="${id}" class="cloud-st ${cls}" title="${title}" aria-label="${title}"><svg viewBox="0 0 24 24"><defs><clipPath id="${uid}"><path d="${dPath}"/></clipPath></defs><g clip-path="url(#${uid})"><rect class="c-fill" x="0" y="${fy}" width="24" height="${fh}" fill="${fcol}"/></g><path d="${dPath}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${mode === "done" ? `<polyline points="9.5 13.5 11.5 15.5 15.5 11.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : ""}</svg></span>`;
}

function setCloudStatus(id, mode) {
  const el = $(id);
  if (!el) return;
  el.outerHTML = cloudStatusHtml(id, mode);
}

function isMobileOrAndroidDevice() {
  try {
    const ua = navigator.userAgent || "";
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
    if (navigator.userAgentData && navigator.userAgentData.mobile) return true;
    const hasCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    const w = window.innerWidth || document.documentElement?.clientWidth || 1024;
    return Boolean(hasCoarse && w < 820);
  } catch (_) {
    return false;
  }
}

function saveDesktopSession(userObj) {
  if (userObj && typeof userObj === "object") setStoredUser(userObj);
}

function clearDesktopSession() {
  setToken("");
  setStoredUser(null);
  store.del(`${CK.SES}live`);
  store.del(`${CK.SES}demo`);
}

function getSavedDesktopSession() {
  if (!getToken()) return null;
  return getStoredUser();
}

window.__MEM = window.__MEM || {};
const idbStore = {
  _db: null,
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise(res => {
      try {
        if (!window.indexedDB) return res(null);
        const req = indexedDB.open("AgroBerriesFastDB", 1);
        req.onupgradeneeded = e => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
        };
        req.onsuccess = e => { this._db = e.target.result; res(this._db); };
        req.onerror = () => res(null);
      } catch (_) { res(null); }
    });
  },
  async get(k) {
    const db = await this.open();
    if (!db) return null;
    return new Promise(res => {
      try {
        const tx = db.transaction("kv", "readonly");
        const r = tx.objectStore("kv").get(k);
        r.onsuccess = () => res(r.result ?? null);
        r.onerror = () => res(null);
      } catch (_) { res(null); }
    });
  },
  async set(k, val) {
    const db = await this.open();
    if (!db) return;
    try {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(val, k);
    } catch (_) { }
  }
};

const store = {
  modeKey(k) {
    const dataPrefixes = [CK.PERS, CK.LAB, CK.ZF, CK.USR, CK.MAE, CK.SUP, CK.FIJ, CK.TAR, CK.ASI, CK.REPD, CK.RES, CK.DASH, CK.RLAB, CK.ALM];
    return S.demo && dataPrefixes.some(prefix => k.startsWith(prefix)) ? `${k}__demo` : k;
  },
  getRaw(k, fb = "") {
    const key = store.modeKey(k);
    try { const v = localStorage.getItem(key); if (v !== null) return v; } catch (_) { }
    return Object.prototype.hasOwnProperty.call(window.__MEM, key) ? window.__MEM[key] : fb;
  },
  setRaw(k, v) {
    const key = store.modeKey(k);
    const s = String(v);
    window.__MEM[key] = s;
    try { localStorage.setItem(key, s); } catch (_) { }
  },
  get(k, fb) {
    try { const r = store.getRaw(k, ""); return r ? JSON.parse(r) : fb; } catch (_) { return fb; }
  },
  set(k, v) {
    const key = store.modeKey(k);
    window.__MEM[key] = JSON.stringify(v);
    if (key === CK.PERS || key === CK.MAE + "ciclos") idbStore.set(key, v);
    try { localStorage.setItem(key, window.__MEM[key]); } catch (_) { }
  },
  del(k) {
    const key = store.modeKey(k);
    delete window.__MEM[key];
    try { localStorage.removeItem(key); } catch (_) { }
  },
  keys() {
    const s = new Set(Object.keys(window.__MEM));
    try { for (let i = 0; i < localStorage.length; i++) s.add(localStorage.key(i)); } catch (_) { }
    return [...s].filter(Boolean);
  }
};

const PENDING_REPORT_QUEUE_KEY = "reportes_pending_report_queue_v1";

function pendingReportKey(payload) {
  return [
    payload?.accion || "",
    payload?.fecha || "",
    payload?.tipo || "",
    payload?.usuarioId || getUserKey() || ""
  ].join("|");
}

function getPendingReportQueue() {
  try {
    const raw = localStorage.getItem(PENDING_REPORT_QUEUE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (_) {
    return [];
  }
}

function savePendingReportQueue(list) {
  try {
    localStorage.setItem(PENDING_REPORT_QUEUE_KEY, JSON.stringify(list));
  } catch (_) {
  }
}

function queuePendingReport(payload) {
  if (!payload || !String(payload.accion || "").startsWith("guardar")) return;
  const list = getPendingReportQueue();
  const key = pendingReportKey(payload);
  const cleaned = list.filter(item => pendingReportKey(item.payload) !== key);
  cleaned.push({ payload: JSON.parse(JSON.stringify(payload)), ts: Date.now() });
  savePendingReportQueue(cleaned);
  setSync(`Pendientes · ${cleaned.length}`, true);
}

function removePendingReport(payload) {
  const key = pendingReportKey(payload);
  const list = getPendingReportQueue().filter(item => pendingReportKey(item.payload) !== key);
  savePendingReportQueue(list);
  if (!list.length) setSync(`Conectado · ${S.nombre}`, false);
  else setSync(`Pendientes · ${list.length}`, true);
}

async function flushPendingReports() {
  if (!getToken()) return 0;
  const list = getPendingReportQueue();
  let sent = 0;
  for (const item of list) {
    try {
      const response = await api(item.payload);
      if (response?.ok) {
        removePendingReport(item.payload);
        sent++;
      }
    } catch (_) {
      break;
    }
  }
  if (sent) {
    toast(`${sent} reporte${sent === 1 ? "" : "s"} pendiente${sent === 1 ? "" : "s"} enviado${sent === 1 ? "" : "s"}`);
  }
  return sent;
}

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const localISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hoyISO = () => localISO();
const isHoyISO = iso => String(iso || "").trim() === hoyISO();
const isoManana = () => { const d = new Date(); d.setDate(d.getDate() + 1); return localISO(d); };
const isoHaceDias = n => { const d = new Date(); d.setDate(d.getDate() - n); return localISO(d); };
const fmtDMY = iso => { const p = String(iso || "").split("-"); return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : ""; };
const fmtDMY2 = iso => { const p = String(iso || "").split("-"); return p.length === 3 ? `${p[2]}/${p[1]}/${p[0].slice(-2)}` : ""; };
const normH = h => String(h ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9 /()]/g, "").trim();
const normK = s => normH(s).replace(/\s+/g, " ");
const fundoKey = f => normK(f).replace(/^(LA|EL|LOS|LAS) /, "");
const modKey = v => { const t = String(v ?? "").trim(); if (!t) return ""; const n = Number(t); return Number.isFinite(n) ? String(n) : normK(t); };
const normDni = v => String(v ?? "").replace(/\D/g, "");
const uniq = arr => [...new Set(arr)];
const fixCommaStr = v => String(v ?? "").replace(/,/g, ".");
const DECIMAL_KEYS = new Set(["horas", "dias", "frecuencia", "ha", "kgHa", "jornales", "kilos", "cosecha", "supCiclo", "supCuadrilla", "jabero", "limpieza", "riego", "otros", "almuerzos", "comedor"]);
function isDecimalInputEl(el) {
  if (!el || (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA")) return false;
  return el.getAttribute("inputmode") === "decimal"
    || el.dataset.dec === "1"
    || DECIMAL_KEYS.has(el.dataset.tf)
    || DECIMAL_KEYS.has(el.dataset.af)
    || DECIMAL_KEYS.has(el.dataset.rf)
    || DECIMAL_KEYS.has(el.dataset.jnf)
    || DECIMAL_KEYS.has(el.dataset.edf)
    || DECIMAL_KEYS.has(el.dataset.almf);
}
function applyCommaToDotOnEl(el) {
  if (!isDecimalInputEl(el)) return;
  if (typeof el.value === "string" && el.value.includes(",")) {
    const pos = el.selectionStart;
    el.value = fixCommaStr(el.value);
    if (typeof pos === "number") { try { el.setSelectionRange(pos, pos); } catch (_) { } }
  }
}
document.addEventListener("input", e => applyCommaToDotOnEl(e.target), true);
document.addEventListener("paste", e => {
  const el = e.target;
  if (!isDecimalInputEl(el)) return;
  const txt = (e.clipboardData || window.clipboardData)?.getData("text");
  if (typeof txt === "string" && txt.includes(",")) {
    e.preventDefault();
    const clean = fixCommaStr(txt);
    const start = typeof el.selectionStart === "number" ? el.selectionStart : el.value.length;
    const end = typeof el.selectionEnd === "number" ? el.selectionEnd : el.value.length;
    el.value = el.value.slice(0, start) + clean + el.value.slice(end);
    const nextPos = start + clean.length;
    try { el.setSelectionRange(nextPos, nextPos); } catch (_) { }
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
}, true);
function sanitizeDecimalFields(obj) {
  if (!obj || typeof obj !== "object") return obj;
  Object.keys(obj).forEach(k => {
    if (DECIMAL_KEYS.has(k) && typeof obj[k] === "string" && obj[k].includes(",")) {
      obj[k] = fixCommaStr(obj[k]);
    }
  });
  return obj;
}
const toNum = v => {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  let s = String(v ?? "").trim();
  if (!s) return 0;
  if (s.includes(",") && !s.includes(".")) s = s.replace(",", ".");
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const parseList = v => Array.isArray(v) ? v.map(x => String(x || "").trim()).filter(Boolean) : String(v || "").split(/[,;|]+/).map(x => x.trim()).filter(Boolean);

function getFrecuenciaVal(r) {
  if (!r || typeof r !== "object") return "";
  const direct = r.frecuencia ?? r.diasReingreso ?? r.dias_reingreso ?? r.dias ?? r.frec ?? r.reingreso;
  if (direct !== undefined && direct !== null && String(direct).trim() !== "") {
    return String(direct).trim();
  }
  const key = Object.keys(r).find(k => /^(FRECUENCIA|FREC|DIAS.*REING|REINGRESO|DIAS)$/i.test(normH(k)));
  if (key && r[key] !== undefined && r[key] !== null && String(r[key]).trim() !== "") {
    return String(r[key]).trim();
  }
  return "";
}

function isoWeek(iso) {
  const p = String(iso || "").split("-").map(Number);
  if (p.length < 3 || p.some(isNaN)) return "";
  const dt = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  dt.setUTCDate(dt.getUTCDate() + 4 - (dt.getUTCDay() || 7));
  const y0 = Date.UTC(dt.getUTCFullYear(), 0, 1);
  return Math.ceil(((dt - y0) / 86400000 + 1) / 7);
}

function calcHorasNetas(hraInicio, hraFin) {
  const parseMins = t => {
    const m = String(t || "").trim().match(/^(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  };
  const ini = parseMins(hraInicio);
  const fin = parseMins(hraFin);
  if (ini === null || fin === null) return 0;
  let diffMins = fin - ini;
  if (diffMins < 0) diffMins += 24 * 60;
  let hrs = diffMins / 60;
  if (ini < 12 * 60 && fin > 12 * 60) {
    hrs = Math.max(0, hrs - 1);
  }
  return Math.round(hrs * 10) / 10;
}

function toast(msg, ms = 2500) {
  const t = $("toast");
  if (!t) return;
  t.textContent = msg;
  t.style.display = "block";
  clearTimeout(t._tm);
  t._tm = setTimeout(() => { t.style.display = "none"; }, ms);
}

function confirmar(titulo, cuerpo) {
  return new Promise(res => {
    $("c-title").textContent = titulo;
    $("c-body").textContent = cuerpo;
    $("confirm-modal").style.display = "flex";
    const done = v => { $("confirm-modal").style.display = "none"; $("c-yes").onclick = null; $("c-no").onclick = null; res(v); };
    $("c-yes").onclick = () => done(true);
    $("c-no").onclick = () => done(false);
  });
}

function abrirModalImagen(titulo, sub, dataUrl, filename, shareCaption = "") {
  const cleanTitle = String(titulo || "").replace(/^Vista previa\s*·\s*/i, "").trim();
  const textToShare = shareCaption || `*${cleanTitle}*`;
  $("im-title").textContent = cleanTitle;
  $("im-sub").textContent = sub;
  $("im-prev").src = dataUrl;
  $("img-modal").style.display = "flex";
  const cerrar = () => {
    $("img-modal").style.display = "none";
    if ($("im-dl")) $("im-dl").onclick = null;
    if ($("im-save-btn")) $("im-save-btn").onclick = null;
    if ($("im-close")) $("im-close").onclick = null;
    if ($("im-x")) $("im-x").onclick = null;
  };
  $("im-close").onclick = cerrar;
  $("im-x").onclick = cerrar;

  const descargarPng = () => descargarImagenPng(dataUrl, filename);

  const footerRow = $("im-dl")?.parentElement;
  if (footerRow && !$("im-save-btn")) {
    const btnSave = document.createElement("button");
    btnSave.id = "im-save-btn";
    btnSave.type = "button";
    btnSave.className = "btn btn-inf";
    btnSave.textContent = "Guardar PNG";
    footerRow.insertBefore(btnSave, $("im-dl"));
  }
  if ($("im-save-btn")) $("im-save-btn").onclick = descargarPng;

  $("im-dl").onclick = async () => {
    try {
      const file = dataUrlToFile(dataUrl, filename);
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({
          title: cleanTitle,
          text: textToShare,
          files: [file]
        });
        toast("Compartido con éxito");
        return;
      }
    } catch (err) {
      if (err && err.name === "AbortError") {
        toast("Compartir cancelado");
        return;
      }
    }
    descargarPng();
  };
}

function applyTheme(t) {
  const isLight = t !== "dark";
  document.body.classList.toggle("light", isLight);
  const b = $("btn-theme");
  if (b) b.textContent = isLight ? "Oscuro" : "Claro";
}

function applyBg(url) {
  const u = String(url || "").trim();
  const l = $("bg-layer");
  if (!l) return;
  if (u) { l.style.backgroundImage = `url("${u.replace(/"/g, '\\"')}")`; document.body.classList.add("has-bg"); }
  else { l.style.backgroundImage = ""; document.body.classList.remove("has-bg"); }
}

function normRole(rol) {
  const r = normK(rol);
  if (r.includes("ADMIN") || r === "ADMI") return "admin";
  if (r.includes("AUX")) return "auxiliar";
  return "supervisor";
}

const DEFAULT_ZF = [
  { zona: "Trujillo", fundos: ["Linderos 1", "Linderos 2", "Lomas", "La Quebrada", "La Duna", "Pampa Alta", "Escalante 1", "Escalante 2", "San Carlos", "Angostura"] },
  { zona: "Santa", fundos: ["Santa Rosa", "Santa María"] },
  { zona: "Olmos", fundos: ["El Retiro"] }
];

const DEFAULT_LAB = [
  { nombre: "COSECHA ARANDANO", codigo: "101" },
  { nombre: "PODA", codigo: "102" },
  { nombre: "DESHIERBO", codigo: "103" },
  { nombre: "RIEGO", codigo: "104" },
  { nombre: "LIMPIEZA DE CAMPO", codigo: "105" },
  { nombre: "JABERO / ACOPIO", codigo: "106" },
  { nombre: "SUPERVISION", codigo: "107" }
];

const DEMO_CICLOS = [
  ["Trujillo", "Linderos 1", "EB 9-2", 1, 28.93, 1.1], ["Trujillo", "Linderos 2", "Ventura", 4, 29.3617, 1.1],
  ["Trujillo", "Pampa Alta", "EB 9-2", 1, 2.90, 5.1], ["Trujillo", "Pampa Alta", "Ventura", 1, 3.50, 5.1],
  ["Trujillo", "Pampa Alta", "Sekoya Pop", 4, 7.23, 5.2], ["Trujillo", "Pampa Alta", "EB 9-2", 3, 2.50, 5.3],
  ["Trujillo", "Pampa Alta", "EB 9-2", 5, 4.52, 5.3], ["Trujillo", "Angostura", "EB 9-2", 2, 2.91, 8.2],
  ["Trujillo", "Angostura", "Ventura", 2, 2.10, 8.2], ["Santa", "Santa Rosa", "Sekoya Pop", 1, 23.63, 9.1],
  ["Olmos", "El Retiro", "Sekoya Pop", 1, 26.5597, 10.1]
].map(a => ({ zona: a[0], fundo: a[1], variedad: a[2], modulo: a[3], area: a[4], ciclo: a[5] }));

const DEMO = {
  users: [
    { id: "demo-admin", pin: "0000", nombre: "Administrador Maestro", rol: "admin", zona: "TODAS", zonas: ["TODAS"], fundo: "TODOS", fundos: ["TODOS"], reportesPermitidos: [], reportes: [] },
    { id: "demo-supervisor", pin: MULTI_SUP_PIN, nombre: "Pruebas", rol: "supervisor", zona: "Trujillo, Santa, Olmos", zonas: ["Trujillo", "Santa", "Olmos"], fundo: "TODOS", fundos: ["TODOS"], reportesPermitidos: [], reportes: [] },
    { id: "demo-auxiliar", pin: "0505", nombre: "Auxiliar Norte", rol: "auxiliar", zona: "Trujillo, Santa", zonas: ["Trujillo", "Santa"], fundo: "", fundos: [], reportesPermitidos: [], reportes: [] }
  ],
  personal: [
    { dni: "72345678", nombre: "PEREZ GOMEZ JUAN CARLOS", estado: "ACTIVO" },
    { dni: "45678912", nombre: "QUISPE MAMANI MARIA ELENA", estado: "ACTIVO" },
    { dni: "70981234", nombre: "RODRIGUEZ SILVA LUIS MIGUEL", estado: "ACTIVO" }
  ],
  labores: DEFAULT_LAB.map(x => ({ ...x })),
  zf: DEFAULT_ZF.map(z => ({ zona: z.zona, fundos: [...z.fundos] })),
  tareos: {},
  asistencia: {},
  rep: {},
  supMaestros: {},
  almuerzos: null,
  maestros: { ciclos: DEMO_CICLOS.slice(), formatos: ["Granel", "Bulk", "Hand Packed", "Bulk/Granel"], destinos: ["USA", "EU", "EU/USA"] }
};

const S = {
  demo: false, userId: null, nombre: "", rol: "supervisor", zona: "", zonas: [], fundo: "", fundos: [],
  users: [], zonasFundos: [],
  supMaestro: [],
  fijosMaestro: [],
  almDiario: { fecha: hoyISO(), registros: [] },
  activeTab: "tareo", menuSec: "usuarios", token: 0,
  tareo: { fecha: hoyISO(), filas: [], estado: "NUEVO", dirty: false, hist: [], histOk: false, rapido: true, rapLabor: "" },
  asis: { fecha: hoyISO(), filas: [], estado: "NUEVO", dirty: false, hist: [], histOk: false, openIdx: 0 },
  res: { desde: hoyISO(), hasta: hoyISO(), rango: false, tipo: "tareos", data: [], counts: { tareos: 0, asistencia: 0, ajuste: 0, proyeccion: 0, kg_final: 0 } },
  editAdm: { fecha: hoyISO(), mod: "tareos", repList: [], repOpenKey: "", repDirty: {} },
  dash: {
    fecha: hoyISO(),
    fundoFilter: "",
    cache: {},
    timer: null,
    persChartType: "bar",
    ajuChartType: "bar",
    drillCargo: null,
    drillLabor: null,
    drillPersFecha: null
  },
  M: { ciclos: [], formatos: [], destinos: [] },
  rep: {}
};

const ALL_REPORT_TABS = [
  { id: "tareo", label: "Tareo" },
  { id: "asistencia", label: "Asistencia" },
  { id: "ajuste", label: "Ajuste" },
  { id: "proyeccion", label: "Proyección" },
  { id: "kg_final", label: "Kg Final" }
];

const isAdmin = () => S.rol === "admin";
const isAux = () => S.rol === "auxiliar";
const canCons = () => isAdmin() || isAux() || !isMobileOrAndroidDevice();
const canDash = () => isAdmin() || isAux();
const canEditAdmin = () => isAdmin();
const canAccessReportTab = tabId => {
  if (isAux()) return false;
  return true;
};
const getUserKey = () => String(S.userId || normK(S.nombre) || "usr");

function getSavedDashChartPrefs() {
  const cfg = store.get(CK.DCFG, null);
  return {
    persChartType: cfg?.persChartType === "curve" ? "curve" : "bar",
    ajuChartType: cfg?.ajuChartType === "curve" ? "curve" : "bar"
  };
}

function saveDashChartPrefs() {
  store.set(CK.DCFG, {
    persChartType: S.dash.persChartType === "curve" ? "curve" : "bar",
    ajuChartType: S.dash.ajuChartType === "curve" ? "curve" : "bar"
  });
}

// =========================================================================
// UTILIDADES DE PERSONAL, TAREO, ASISTENCIA Y REPORTES
// =========================================================================
function lookupTrabajador(dniRaw) {
  const d = normDni(dniRaw);
  if (!d) return null;
  return S.personalMap?.get(d) || null;
}

function getSavedRapidoLabor() {
  const saved = store.getRaw(`${CK.RLAB}${getUserKey()}`, "");
  if (saved && S.labores.some(l => normK(l.nombre) === normK(saved))) {
    return S.labores.find(l => normK(l.nombre) === normK(saved)).nombre;
  }
  return S.labores[0]?.nombre || "COSECHA ARANDANO";
}

function nuevaFilaTareo() {
  const lab = getSavedRapidoLabor();
  const cod = S.laboresMap?.get(normK(lab)) || S.labores[0]?.codigo || "101";
  return { dni: "", nombre: "", estado: "", sinContrato: false, labor: lab, codigo: cod, horas: "8" };
}

function evalFilaTareoContrato(r) {
  const d = normDni(r.dni);
  r.dni = d;
  if (!d) {
    r.nombre = "";
    r.estado = "";
    r.sinContrato = false;
    return r;
  }
  const p = lookupTrabajador(d);
  if (p) {
    r.nombre = String(p.nombre || "").trim().toUpperCase();
    r.estado = String(p.estado || "ACTIVO").trim().toUpperCase();
    r.sinContrato = false;
  } else if (S.personal && S.personal.length > 0) {
    if (!r.nombre || r.nombre === TXT_NO_CONTRACT) {
      r.nombre = TXT_NO_CONTRACT;
      r.estado = "SIN CONTRATO";
      r.sinContrato = true;
    }
  } else {
    r.nombre = r.nombre || "";
    r.sinContrato = r.nombre === TXT_NO_CONTRACT;
  }
  if (r.labor) {
    r.codigo = S.laboresMap?.get(normK(r.labor)) || r.codigo || "";
  }
  return r;
}

function totAsis(r) {
  if (!r) return 0;
  return toNum(r.cosecha) + toNum(r.supCiclo) + toNum(r.supCuadrilla) + toNum(r.jabero) + toNum(r.limpieza) + toNum(r.riego) + toNum(r.otros);
}

function repMeta(tp) {
  if (tp === "proyeccion") return { title: "Proyección de Cosecha", short: "Proyección", allowAnyDate: true };
  if (tp === "kg_final") return { title: "Reporte Kg Final", short: "Kg Final", allowAnyDate: false };
  return { title: "Reporte Ajuste", short: "Ajuste", allowAnyDate: false };
}

function repModulosDe(fundo) {
  const fk = fundoKey(fundo);
  const list = (S.M.ciclos || []).filter(c => !fk || fundoKey(c.fundo) === fk).map(c => String(c.modulo ?? "").trim()).filter(Boolean);
  const u = uniq(list).sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
  return u.length ? u : ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
}

function repVariedadesDe(fundo, modulo) {
  const fk = fundoKey(fundo);
  const mk = modKey(modulo);
  return uniq((S.M.ciclos || [])
    .filter(c => (!fk || fundoKey(c.fundo) === fk) && (!mk || modKey(c.modulo) === mk))
    .map(c => String(c.variedad ?? "").trim())
    .filter(Boolean));
}

function repVariedadesOptions(fundo, modulo, selectedVariedad) {
  const variedades = repVariedadesDe(fundo, modulo);
  const selectedIsAvailable = variedades.some(v => normK(v) === normK(selectedVariedad));
  const options = variedades.map(v =>
    `<option value="${esc(v)}" ${normK(v) === normK(selectedVariedad) ? "selected" : ""}>${esc(v)}</option>`
  ).join("");
  if (selectedVariedad && !selectedIsAvailable) {
    return `<option value="${esc(selectedVariedad)}" selected disabled>${esc(selectedVariedad)} (no está en el maestro)</option>${options}`;
  }
  if (!variedades.length) return `<option value="" selected disabled>Sin variedades para este módulo</option>`;
  if (!selectedVariedad) return `<option value="" selected disabled>Selecciona una variedad</option>${options}`;
  return options;
}

function repCicloHit(fundo, modulo, variedad) {
  const fk = fundoKey(fundo);
  const mk = modKey(modulo);
  const vk = normK(variedad);
  return (S.M.ciclos || []).find(c =>
    (!fk || fundoKey(c.fundo) === fk) &&
    (!mk || modKey(c.modulo) === mk) &&
    (!vk || normK(c.variedad) === vk)
  ) || (S.M.ciclos || []).find(c =>
    (!fk || fundoKey(c.fundo) === fk) &&
    (!vk || normK(c.variedad) === vk)
  ) || null;
}

function repCiclo(fundo, modulo, variedad) {
  if (!String(variedad ?? "").trim()) return "";
  const hit = repCicloHit(fundo, modulo, variedad);
  return hit && hit.ciclo !== undefined && hit.ciclo !== null ? String(hit.ciclo) : "";
}

function repArea(fundo, modulo, variedad) {
  const hit = repCicloHit(fundo, modulo, variedad);
  return hit ? toNum(hit.area) : 0;
}

function repFilaVacia(tp, fecha) {
  const sc = getScope();
  const defF = sc.fundos[0] || "";
  const defM = repModulosDe(defF)[0] || "1";
  const defV = repVariedadesDe(defF, defM)[0] || "";
  return {
    fecha: fecha || (tp === "proyeccion" ? isoManana() : hoyISO()),
    tipoActividad: "Cosecha",
    fundo: defF,
    modulo: defM,
    variedad: defV,
    ciclo: repCiclo(defF, defM, defV),
    ha: "",
    frecuencia: "",
    kgHa: "",
    jornales: "",
    kilos: "",
    formato: S.M.formatos[0] || "Granel",
    destino: S.M.destinos[0] || "USA",
    responsable: S.nombre || "",
    hraInicio: "08:00",
    hraFin: "17:00"
  };
}

function repCalc(r, tp) {
  const ha = toNum(r.ha);
  const jn = toNum(r.jornales);
  let kgHa = toNum(r.kgHa);
  let kilos = toNum(r.kilos);
  if (tp === "kg_final") {
    kgHa = ha > 0 ? kilos / ha : 0;
  } else {
    kilos = ha * kgHa;
  }
  const prom = jn > 0 ? kilos / jn : 0;
  const jnHa = ha > 0 ? jn / ha : 0;
  const hraNet = tp === "kg_final" ? calcHorasNetas(r.hraInicio || "08:00", r.hraFin || "17:00") : 0;
  return { ha, jn, kgHa, kilos, prom, jnHa, hraNet };
}

// =========================================================================
// MAESTRO INDEPENDIENTE DE GRUPOS Y SUPERVISORES POR USUARIO (POSTGRESQL)
// =========================================================================
const supKeyOf = (uid = getUserKey()) => `supervisores_${String(uid || "").trim()}`;
const supCacheKey = (uid = getUserKey()) => `${CK.SUP}live_${String(uid || "").trim()}`;

function normSupList(raw) {
  let arr = Array.isArray(raw) ? raw : (raw?.data || raw?.filas || raw?.supervisores || []);
  const map = new Map();
  (arr || []).forEach(item => {
    if (!item) return;
    const grupo = String(item.grupo ?? item.numero ?? item.nro ?? item.id ?? "").trim();
    const supervisor = String(item.supervisor ?? item.nombre ?? item.responsable ?? "").trim();
    if (!grupo || !supervisor) return;
    map.set(normK(grupo), { grupo, supervisor });
  });
  return [...map.values()].sort((a, b) => (Number(a.grupo) - Number(b.grupo)) || a.grupo.localeCompare(b.grupo));
}

function extractSupFromAsisRows(filas) {
  const map = new Map();
  (filas || []).forEach(r => {
    const g = String(r?.grupo || "").trim();
    const s = String(r?.supervisor || "").trim();
    if (g && s) map.set(normK(g), { grupo: g, supervisor: s });
  });
  return [...map.values()];
}

function loadSupMaestroCache(uid = getUserKey()) {
  if (!uid) { S.supMaestro = []; return []; }
  const c = store.get(supCacheKey(uid), null);
  S.supMaestro = normSupList(c?.data || c || []);
  return S.supMaestro;
}

async function syncSupMaestroDrive(uidSnap = getUserKey(), silent = true) {
  if (!uidSnap || !getToken()) return [];
  const r = await api({ accion: "getMaestro", nombre: supKeyOf(uidSnap) });
  if (getUserKey() !== uidSnap) return S.supMaestro;
  let foundList = (r?.ok && r.data) ? normSupList(r.data) : [];
  if (!foundList.length && Array.isArray(S.asis?.filas) && S.asis.filas.length) {
    foundList = extractSupFromAsisRows(S.asis.filas);
  }
  if (foundList.length) {
    S.supMaestro = foundList;
    store.set(supCacheKey(uidSnap), { data: foundList, ts: Date.now() });
    if (!silent) toast(`Supervisores actualizados (${foundList.length})`);
    return foundList;
  }
  if (!silent) toast(S.supMaestro.length ? `Usando caché local (${S.supMaestro.length})` : "Sin grupos registrados");
  return S.supMaestro;
}

async function saveSupMaestroDrive(uidSnap = getUserKey()) {
  if (!uidSnap) return false;
  const clean = normSupList(S.supMaestro);
  S.supMaestro = clean;
  store.set(supCacheKey(uidSnap), { data: clean, ts: Date.now() });
  const r = await api({ accion: "cargarMaestro", nombre: supKeyOf(uidSnap), data: clean });
  return Boolean(r && r.ok);
}

function openSupModal() {
  if (!S.userId) return;
  const uid = getUserKey();
  loadSupMaestroCache(uid);
  $("sup-sub").textContent = `Usuario: ${S.nombre} · Maestro personal`;
  $("sup-in-grp").value = "";
  $("sup-in-nom").value = "";
  $("sup-status").textContent = `${S.supMaestro.length} grupo(s) registrados.`;
  $("sup-modal").style.display = "flex";

  const paintRows = () => {
    const tb = $("sup-tbody");
    if (!tb) return;
    if (!S.supMaestro.length) {
      tb.innerHTML = `<tr><td colspan="3" class="m" style="text-align:center;padding:12px">Aún no tienes grupos registrados. Agrega N° Grupo y Supervisor arriba.</td></tr>`;
      return;
    }
    tb.innerHTML = S.supMaestro.map((item, idx) => `
      <tr>
        <td><span class="badge b-env" style="font-size:11px">${esc(item.grupo)}</span></td>
        <td style="font-weight:700;font-size:11.5px">${esc(item.supervisor)}</td>
        <td style="text-align:center"><button type="button" class="btn btn-d btn-xs" data-supdel="${idx}" title="Eliminar">✕</button></td>
      </tr>
    `).join("");
  };

  const closeModal = () => {
    $("sup-modal").style.display = "none";
    if (S.activeTab === "asistencia") renderAsistencia(++S.token);
  };

  $("sup-x").onclick = closeModal;
  $("sup-done").onclick = closeModal;
  $("sup-ref").onclick = async () => {
    $("sup-ref").disabled = true;
    $("sup-status").textContent = "Sincronizando con servidor...";
    await syncSupMaestroDrive(uid, false);
    $("sup-ref").disabled = false;
    $("sup-status").textContent = `${S.supMaestro.length} grupo(s) sincronizados`;
    paintRows();
  };

  const addPair = async () => {
    const grupo = String($("sup-in-grp").value || "").trim();
    const supervisor = String($("sup-in-nom").value || "").trim();
    if (!grupo) { toast("Ingresa el N° de Grupo"); $("sup-in-grp").focus(); return; }
    if (!supervisor) { toast("Ingresa el nombre del Supervisor"); $("sup-in-nom").focus(); return; }

    const idx = S.supMaestro.findIndex(x => normK(x.grupo) === normK(grupo));
    if (idx >= 0) S.supMaestro[idx] = { grupo, supervisor };
    else S.supMaestro.push({ grupo, supervisor });

    $("sup-in-grp").value = "";
    $("sup-in-nom").value = "";
    paintRows();
    $("sup-status").textContent = "Guardando en base de datos...";
    const ok = await saveSupMaestroDrive(uid);
    $("sup-status").textContent = ok
      ? `Guardado en servidor · ${S.supMaestro.length} grupo(s)`
      : `Guardado en caché local · ${S.supMaestro.length} grupo(s)`;
    toast(ok ? "Supervisor guardado" : "Guardado localmente");
    $("sup-in-grp").focus();
  };

  $("sup-add-btn").onclick = addPair;
  $("sup-in-grp").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("sup-in-nom").focus(); } };
  $("sup-in-nom").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); addPair(); } };

  $("sup-tbody").onclick = async e => {
    const btn = e.target.closest("[data-supdel]");
    if (!btn) return;
    const idx = Number(btn.dataset.supdel);
    if (Number.isNaN(idx) || !S.supMaestro[idx]) return;
    S.supMaestro.splice(idx, 1);
    paintRows();
    $("sup-status").textContent = "Actualizando servidor...";
    const ok = await saveSupMaestroDrive(uid);
    $("sup-status").textContent = ok
      ? `Actualizado · ${S.supMaestro.length} grupo(s)`
      : `Actualizado localmente · ${S.supMaestro.length} grupo(s)`;
    toast(ok ? "Fila eliminada" : "Fila eliminada localmente");
  };

  paintRows();
  syncSupMaestroDrive(uid, true).then(() => {
    if ($("sup-modal").style.display === "flex") {
      $("sup-status").textContent = `${S.supMaestro.length} grupo(s) registrados`;
      paintRows();
    }
  });
}

// =========================================================================
// MAESTRO INDIVIDUAL DE PERSONAL FIJO POR USUARIO (BD_MAESTRO_FIJOS_<PIN>.json)
// =========================================================================
const fijosKeyOf = (uid = getUserKey()) => `fijos_${String(uid || "").trim()}`;
const fijosCacheKey = (uid = getUserKey()) => `${CK.FIJ}live_${String(uid || "").trim()}`;

function normFijosList(raw) {
  let arr = Array.isArray(raw) ? raw : (raw?.data || raw?.filas || []);
  const map = new Map();
  (arr || []).forEach(item => {
    if (!item) return;
    const dni = normDni(item.dni ?? item[0] ?? "");
    if (!dni) return;
    const p = lookupTrabajador(dni);
    const nombre = String(item.nombre || p?.nombre || TXT_NO_CONTRACT).trim().toUpperCase();
    const labor = String(item.labor || S.labores[0]?.nombre || "COSECHA ARANDANO").trim().toUpperCase();
    const codigo = String(item.codigo || S.laboresMap.get(normK(labor)) || "101").trim();
    const horas = String(toNum(item.horas) || 8);
    map.set(dni, { dni, nombre, labor, codigo, horas });
  });
  return [...map.values()];
}

function loadFijosMaestroCache(uid = getUserKey()) {
  if (!uid) { S.fijosMaestro = []; return []; }
  const c = store.get(fijosCacheKey(uid), null);
  S.fijosMaestro = normFijosList(c?.data || c || []);
  return S.fijosMaestro;
}

async function syncFijosMaestroDrive(uidSnap = getUserKey(), silent = true) {
  if (!uidSnap || !getToken()) return [];
  const r = await api({ accion: "getMaestro", nombre: fijosKeyOf(uidSnap) });
  if (getUserKey() !== uidSnap) return S.fijosMaestro;
  if (r?.ok && r.data !== undefined && r.data !== null) {
    const list = normFijosList(r.data);
    S.fijosMaestro = list;
    store.set(fijosCacheKey(uidSnap), { data: list, ts: Date.now() });
    if (!silent) toast(`Personal fijo actualizado (${list.length})`);
    return list;
  }
  if (!silent) toast("Usando caché local de personal fijo");
  return S.fijosMaestro;
}

async function saveFijosMaestroDrive(uidSnap = getUserKey()) {
  if (!uidSnap) return false;
  const clean = normFijosList(S.fijosMaestro);
  S.fijosMaestro = clean;
  store.set(fijosCacheKey(uidSnap), { data: clean, ts: Date.now() });
  const r = await api({ accion: "cargarMaestro", nombre: fijosKeyOf(uidSnap), data: clean });
  return Boolean(r && r.ok);
}

function openFijosModal() {
  if (!S.userId || isAux()) return;
  const uid = getUserKey();
  const esHoy = isHoyISO(S.tareo.fecha);
  loadFijosMaestroCache(uid);
  $("fij-sub").textContent = `Usuario: ${S.nombre} · Personal fijo`;
  const dniIn = $("fij-in-dni");
  const nomIn = $("fij-in-nom");
  const labSel = $("fij-in-lab");
  const hrsIn = $("fij-in-hrs");
  const listEl = $("fij-list");
  const insBtn = $("fij-insert-btn");
  const selAllBtn = $("fij-sel-all");

  dniIn.value = "";
  nomIn.value = "";
  hrsIn.value = "8";
  const defLab = getSavedRapidoLabor();
  labSel.innerHTML = S.labores.map(l => `<option value="${esc(l.nombre)}" ${normK(l.nombre) === normK(defLab) ? "selected" : ""}>${esc(l.nombre)} (${esc(l.codigo)})</option>`).join("");

  const selectedDnis = new Set(S.fijosMaestro.map(x => x.dni));

  const updateInsertBtn = () => {
    const cnt = selectedDnis.size;
    insBtn.textContent = esHoy ? `Insertar al Tareo (${cnt})` : "Solo lectura hoy";
    insBtn.disabled = !esHoy || cnt === 0;
    const allChecked = S.fijosMaestro.length > 0 && S.fijosMaestro.every(x => selectedDnis.has(x.dni));
    selAllBtn.textContent = allChecked ? "Desmarcar" : "Marcar todos";
  };

  const paintList = () => {
    $("fij-status").textContent = `${S.fijosMaestro.length} persona(s) fija(s) guardada(s)`;
    if (!S.fijosMaestro.length) {
      listEl.innerHTML = `<div class="m" style="text-align:center;padding:14px 8px">Aún no tienes personal fijo guardado. Digita el DNI arriba, verifica el nombre, labor y horas y pulsa "+ Guardar".</div>`;
      updateInsertBtn();
      return;
    }
    listEl.innerHTML = S.fijosMaestro.map((item, idx) => {
      const chk = selectedDnis.has(item.dni);
      const sinC = item.nombre === TXT_NO_CONTRACT;
      return `
        <div class="rap-row ${sinC ? "no-contract" : ""}" data-fijrow="${esc(item.dni)}" style="cursor:pointer;margin-bottom:4px;border-color:${chk ? "var(--pri)" : "var(--brd)"}">
          <input type="checkbox" data-fijchk="${esc(item.dni)}" ${chk ? "checked" : ""} style="width:17px;height:17px;accent-color:var(--pri);flex-shrink:0;cursor:pointer" />
          <span class="rap-dni" style="width:64px">${esc(item.dni)}</span>
          <div class="rap-mid">
            <div class="rap-nom" style="color:${sinC ? "var(--dng)" : "var(--txt)"}">${esc(item.nombre)}</div>
            <div class="rap-sub">${esc(item.codigo)} · ${esc(item.labor)} · <b>${esc(item.horas)}h</b></div>
          </div>
          <button type="button" class="btn btn-d btn-xs" data-fijdel="${idx}" title="Eliminar del maestro">✕</button>
        </div>
      `;
    }).join("");
    updateInsertBtn();
  };

  dniIn.oninput = () => {
    const d = normDni(dniIn.value);
    if (!d) { nomIn.value = ""; nomIn.style.color = "var(--txt)"; return; }
    const p = lookupTrabajador(d);
    if (p) { nomIn.value = p.nombre; nomIn.style.color = "var(--pri)"; }
    else if (d.length >= 8) { nomIn.value = TXT_NO_CONTRACT; nomIn.style.color = "var(--dng)"; }
    else { nomIn.value = ""; nomIn.style.color = "var(--txt)"; }
  };

  const addFijo = async () => {
    const dni = normDni(dniIn.value);
    if (!dni || dni.length < 6) { toast("Ingresa un DNI válido"); dniIn.focus(); return; }
    const p = lookupTrabajador(dni);
    const nombre = (p?.nombre || nomIn.value.trim() || TXT_NO_CONTRACT).toUpperCase();
    const labor = labSel.value || S.labores[0]?.nombre || "COSECHA ARANDANO";
    const codigo = S.laboresMap.get(normK(labor)) || "101";
    const horas = String(toNum(hrsIn.value) || 8);

    const idx = S.fijosMaestro.findIndex(x => x.dni === dni);
    const obj = { dni, nombre, labor, codigo, horas };
    if (idx >= 0) S.fijosMaestro[idx] = obj;
    else S.fijosMaestro.push(obj);

    selectedDnis.add(dni);
    dniIn.value = "";
    nomIn.value = "";
    nomIn.style.color = "var(--txt)";
    paintList();
    $("fij-status").textContent = "Guardando en servidor...";
    const ok = await saveFijosMaestroDrive(uid);
    $("fij-status").textContent = ok
      ? `Guardado en servidor · ${S.fijosMaestro.length} fijo(s)`
      : `Guardado local · ${S.fijosMaestro.length} fijo(s)`;
    toast(ok ? "Personal fijo guardado" : "Guardado localmente");
    dniIn.focus();
  };

  $("fij-add-btn").onclick = addFijo;
  dniIn.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); addFijo(); } };

  selAllBtn.onclick = () => {
    const allChecked = S.fijosMaestro.length > 0 && S.fijosMaestro.every(x => selectedDnis.has(x.dni));
    if (allChecked) selectedDnis.clear();
    else S.fijosMaestro.forEach(x => selectedDnis.add(x.dni));
    paintList();
  };

  listEl.onclick = async e => {
    const del = e.target.closest("[data-fijdel]");
    if (del) {
      const idx = Number(del.dataset.fijdel);
      const item = S.fijosMaestro[idx];
      if (!item) return;
      selectedDnis.delete(item.dni);
      S.fijosMaestro.splice(idx, 1);
      paintList();
      $("fij-status").textContent = "Actualizando servidor...";
      await saveFijosMaestroDrive(uid);
      $("fij-status").textContent = `${S.fijosMaestro.length} persona(s) fija(s) guardada(s)`;
      toast("Eliminado de tu maestro de fijos");
      return;
    }
    const row = e.target.closest("[data-fijrow]");
    if (row) {
      const d = row.dataset.fijrow;
      if (selectedDnis.has(d)) selectedDnis.delete(d);
      else selectedDnis.add(d);
      paintList();
    }
  };

  insBtn.onclick = () => {
    if (!esHoy) return toast("Solo el tareo de la fecha actual puede editarse");
    const elegidos = S.fijosMaestro.filter(x => selectedDnis.has(x.dni));
    if (!elegidos.length) return toast("Selecciona al menos una persona fija");

    const st = S.tareo;
    const ck = `${CK.TAR}live_${st.fecha}_${uid}`;
    const existentes = st.filas.filter(x => normDni(x.dni));
    const mapExist = new Map(existentes.map(x => [normDni(x.dni), x]));

    let agregados = 0, actualizados = 0;
    elegidos.forEach(f => {
      const cod = S.laboresMap.get(normK(f.labor)) || f.codigo || "101";
      const fila = evalFilaTareoContrato({
        dni: f.dni,
        nombre: f.nombre,
        estado: "",
        sinContrato: false,
        labor: f.labor,
        codigo: cod,
        horas: String(toNum(f.horas) || 8)
      });
      if (mapExist.has(f.dni)) {
        Object.assign(mapExist.get(f.dni), fila);
        actualizados++;
      } else {
        existentes.push(fila);
        mapExist.set(f.dni, fila);
        agregados++;
      }
    });

    st.filas = existentes;
    st.dirty = true;
    store.set(ck, { filas: st.filas, estado: st.estado, dirty: true });
    $("fijos-modal").style.display = "none";
    renderTareo(++S.token);
    toast(`Fijos insertados: ${agregados} nuevo(s)${actualizados ? `, ${actualizados} actualizado(s)` : ""}`);
  };

  const closeFijos = () => { $("fijos-modal").style.display = "none"; };
  $("fij-x").onclick = closeFijos;
  $("fij-done").onclick = closeFijos;
  $("fij-ref").onclick = async () => {
    $("fij-ref").disabled = true;
    $("fij-status").textContent = "Sincronizando con servidor...";
    await syncFijosMaestroDrive(uid, false);
    $("fij-ref").disabled = false;
    S.fijosMaestro.forEach(x => selectedDnis.add(x.dni));
    paintList();
  };

  $("fijos-modal").style.display = "flex";
  paintList();
  syncFijosMaestroDrive(uid, true).then(() => {
    if ($("fijos-modal").style.display === "flex") {
      S.fijosMaestro.forEach(x => selectedDnis.add(x.dni));
      paintList();
    }
  });
}

// =========================================================================
// ALMUERZOS DIARIOS POR SUPERVISOR (POSTGRESQL)
// =========================================================================
const almUserCacheKey = (uid = getUserKey()) => `${CK.ALM}_live_${String(uid || "").trim()}`;

async function processDailyAlmuerzosPayload(raw) {
  const hoy = hoyLima();
  const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.registros) ? raw.registros : []);
  S.almDiario = { fecha: hoy, registros: list };
  store.set(almUserCacheKey(), S.almDiario);
}

async function ensureFreshDailyAlmuerzos() {
  const hoy = hoyLima();
  if (!getToken()) return { fecha: hoy, registros: [] };
  const r = await api({ accion: "getMaestro", nombre: "almuerzos_diario", fecha: hoy });
  if (r?.ok && r.data !== undefined && r.data !== null) {
    await processDailyAlmuerzosPayload(r.data);
  }
  return S.almDiario;
}

function openAlmuerzosModal() {
  const hoy = hoyLima();
  const uid = getUserKey();
  $("alm-sub").textContent = `Fecha: ${fmtDMY(hoy)} · Tus grupos de asistencia y extras`;
  $("alm-img").innerHTML = SVG.image;

  const cached = store.get(almUserCacheKey(uid), null);
  let savedUserRegs = (cached && cached.fecha === hoy && Array.isArray(cached.registros))
    ? cached.registros.map(x => ({ ...x }))
    : [];

  const asisFilas = Array.isArray(S.asis?.filas) ? S.asis.filas : [];
  const baseGrupos = asisFilas.length
    ? asisFilas.map((x, idx) => ({
      grupo: String(x.grupo || (idx + 1)).trim(),
      supervisor: String(x.supervisor || "").trim(),
      almuerzos: "",
      comedor: ""
    }))
    : (S.supMaestro.length
      ? S.supMaestro.map(x => ({ grupo: String(x.grupo || "").trim(), supervisor: String(x.supervisor || "").trim(), almuerzos: "", comedor: "" }))
      : [{ grupo: "1", supervisor: S.nombre || "", almuerzos: "", comedor: "" }]);

  let regs = [];
  const usedSavedIdx = new Set();
  baseGrupos.forEach(bg => {
    const foundIdx = savedUserRegs.findIndex((sr, idx) =>
      !usedSavedIdx.has(idx) &&
      normK(sr.grupo) === normK(bg.grupo) &&
      (!bg.supervisor || !sr.supervisor || normK(sr.supervisor) === normK(bg.supervisor))
    );
    if (foundIdx >= 0) {
      usedSavedIdx.add(foundIdx);
      const sr = savedUserRegs[foundIdx];
      regs.push({
        grupo: bg.grupo,
        supervisor: bg.supervisor || sr.supervisor || "",
        almuerzos: sr.almuerzos ?? "",
        comedor: sr.comedor ?? ""
      });
    } else {
      regs.push({ ...bg });
    }
  });

  savedUserRegs.forEach((sr, idx) => {
    if (!usedSavedIdx.has(idx)) {
      regs.push({
        grupo: String(sr.grupo || "").trim(),
        supervisor: String(sr.supervisor || "").trim(),
        almuerzos: sr.almuerzos ?? "",
        comedor: sr.comedor ?? ""
      });
    }
  });

  const paintAlm = () => {
    const tb = $("alm-tbody");
    tb.innerHTML = regs.map((r, i) => `
      <tr>
        <td><input data-almf="grupo" data-ai="${i}" value="${esc(r.grupo || "")}" style="padding:4px 3px;text-align:center;font-weight:700" /></td>
        <td><input data-almf="supervisor" data-ai="${i}" value="${esc(r.supervisor || "")}" style="padding:4px 5px;font-weight:700" /></td>
        <td><input data-almf="almuerzos" data-ai="${i}" inputmode="decimal" value="${esc(r.almuerzos || "")}" style="padding:4px 3px;text-align:center;font-weight:800" /></td>
        <td><input data-almf="comedor" data-ai="${i}" inputmode="decimal" value="${esc(r.comedor || "")}" style="padding:4px 3px;text-align:center;font-weight:700" /></td>
        <td><button type="button" class="btn btn-d btn-xs" data-almdel="${i}">✕</button></td>
      </tr>
    `).join("");
    const tot = regs.reduce((s, r) => s + toNum(r.almuerzos), 0);
    $("alm-tot").textContent = tot;
  };

  $("alm-tbody").oninput = e => {
    const f = e.target.dataset.almf;
    const i = Number(e.target.dataset.ai);
    if (!f || Number.isNaN(i) || !regs[i]) return;
    regs[i][f] = e.target.value;
    const tot = regs.reduce((s, r) => s + toNum(r.almuerzos), 0);
    $("alm-tot").textContent = tot;
  };

  $("alm-tbody").onclick = e => {
    const b = e.target.closest("[data-almdel]");
    if (!b) return;
    regs.splice(Number(b.dataset.almdel), 1);
    paintAlm();
  };

  $("alm-add").onclick = () => {
    regs.push({ grupo: "EXTRA", supervisor: "", almuerzos: "", comedor: "" });
    paintAlm();
    const tb = $("alm-tbody");
    const lastSup = tb?.querySelector(`input[data-almf="supervisor"][data-ai="${regs.length - 1}"]`);
    if (lastSup) lastSup.focus();
  };

  $("alm-save").onclick = async () => {
    const clean = regs.filter(r => String(r.supervisor || "").trim() || toNum(r.almuerzos) > 0 || toNum(r.comedor) > 0);
    store.set(almUserCacheKey(uid), { fecha: hoy, registros: clean });
    $("alm-save").disabled = true;
    $("alm-save").textContent = "Guardando...";
    const r = await api({
      accion: "cargarMaestro",
      nombre: "almuerzos_diario",
      fecha: hoy,
      data: clean
    });
    $("alm-save").disabled = false;
    $("alm-save").textContent = "Guardar";
    toast(r?.ok ? "Almuerzos guardados en el servidor" : (r?.error || "Guardado localmente"));
  };

  $("alm-img").onclick = () => {
    const cols = ["Grupo", "Supervisor", "Almuerzos", "Comedor"];
    const rows = regs.filter(r => String(r.supervisor || "").trim() || toNum(r.almuerzos) > 0).map(r => [r.grupo || "—", r.supervisor || "—", String(toNum(r.almuerzos)), String(toNum(r.comedor))]);
    const totA = regs.reduce((s, r) => s + toNum(r.almuerzos), 0);
    const totC = regs.reduce((s, r) => s + toNum(r.comedor), 0);
    rows.push(["TOTAL", `${rows.length} filas`, String(totA), String(totC)]);
    const url = renderTablaPng(`ALMUERZOS · ${fmtDMY(hoy)}`, `Responsable: ${S.nombre}`, cols, rows);
    abrirModalImagen(`Almuerzos ${fmtDMY(hoy)}`, `Total: ${totA} almuerzos`, url, `Almuerzos_${hoy}.png`);
  };

  $("alm-x").onclick = () => { $("alm-modal").style.display = "none"; };
  $("alm-modal").style.display = "flex";
  paintAlm();

  api({ accion: "getMaestro", nombre: "almuerzos_diario", fecha: hoy }).then(r => {
    if (r?.ok && Array.isArray(r.data) && r.data.length && $("alm-modal").style.display === "flex") {
      regs = r.data.map(x => ({ ...x }));
      store.set(almUserCacheKey(uid), { fecha: hoy, registros: regs });
      paintAlm();
    }
  });
}

function renderTareo(tk) {
  const pane = $("pane-tareo");
  if (!pane || !canAccessReportTab("tareo")) return;
  const st = S.tareo;
  const esHoy = isHoyISO(st.fecha);
  const ck = `${CK.TAR}live_${st.fecha}_${getUserKey()}`;
  const cached = store.get(ck, null);

  if (cached && Array.isArray(cached.filas) && !st.filas.length && !st.dirty) {
    st.filas = cached.filas.map(x => evalFilaTareoContrato(sanitizeDecimalFields({ ...x })));
    st.estado = cached.estado || "BORRADOR";
    st.dirty = Boolean(cached.dirty);
  }

  const validRows = st.filas.filter(r => normDni(r.dni));
  const totHrs = validRows.reduce((s, r) => s + toNum(r.horas), 0);
  const sinContratoCnt = validRows.filter(r => r.sinContrato || r.nombre === TXT_NO_CONTRACT).length;
  const cMode = st.dirty ? "pend" : (st.estado === "GUARDADO" ? "done" : "pend");
  const labOpts = S.labores.map(l => `<option value="${esc(l.nombre)}">${esc(l.nombre)} (${esc(l.codigo)})</option>`).join("");
  const defRapLab = st.rapLabor || getSavedRapidoLabor();
  st.rapLabor = defRapLab;

  pane.innerHTML = `
    <div class="card">
      <div class="row sp" style="margin-bottom:6px">
        <div class="row" style="gap:5px">
          <input type="date" id="t-fec" value="${st.fecha}" />
          <button id="t-folder" type="button" class="icon-btn inf" title="Historial últimos 30 días" style="width:30px;height:30px;border-radius:8px">${SVG.folder}</button>
          <button id="t-fijos" type="button" class="btn btn-inf btn-xs">Fijos (${S.fijosMaestro.length})</button>
        </div>
        <div class="row" style="gap:5px">
          ${cloudStatusHtml("t-cloud", cMode)}
          <button id="t-mode-tog" type="button" class="btn ${st.rapido ? "" : "btn-s"} btn-xs">${st.rapido ? "⚡ Rápido" : "✎ Detalle"}</button>
        </div>
      </div>
      <div class="row sp">
        <span class="m">Trabajadores: <b id="t-cnt">${validRows.length}</b> · Horas: <b id="t-hrs">${totHrs.toFixed(1).replace(/\.0$/, "")}</b>${sinContratoCnt ? ` · <b style="color:var(--dng)">${sinContratoCnt} sin contrato</b>` : ""}</span>
        <div class="row" style="gap:5px">
          <button id="t-img" type="button" class="icon-btn inf" title="Exportar imagen del tareo" aria-label="Imagen" style="width:28px;height:28px;border-radius:7px">${SVG.image}</button>
          ${isAdmin() ? `<button id="t-sap" type="button" class="btn btn-s btn-xs">SAP</button>` : ""}
          ${!esHoy ? `<span class="badge b-new">Solo lectura</span>` : ""}
        </div>
      </div>
    </div>

    ${esHoy && st.rapido ? `
      <div class="rap-box">
        <div class="rap-lbl">
          <span>Registro Rápido · Escanea o digita DNI</span>
          <span>${esc(S.laboresMap.get(normK(defRapLab)) || "")}</span>
        </div>
        <select id="t-rap-lab" class="rap-lab-sel">
          ${S.labores.map(l => `<option value="${esc(l.nombre)}" ${normK(l.nombre) === normK(defRapLab) ? "selected" : ""}>${esc(l.nombre)} (${esc(l.codigo)})</option>`).join("")}
        </select>
        <div class="rap-dni-row">
          <input id="t-rap-dni" type="text" inputmode="numeric" maxlength="12" placeholder="DNI (8 dígitos)..." autocomplete="off" />
          <button id="t-rap-go" type="button" class="rap-arrow-btn" title="Agregar"><svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></button>
        </div>
      </div>
    ` : ""}

    <div id="t-list"></div>

    ${esHoy ? `
      <div class="row sp" style="margin-top:8px;gap:6px">
        <button id="t-add" type="button" class="btn btn-s btn-xs">+ Fila manual</button>
      </div>
      <div class="row" style="margin-top:12px;gap:8px;flex-wrap:nowrap">
        <button id="t-save" type="button" class="btn ${st.estado === "GUARDADO" ? "btn-w" : ""}" style="flex:1;padding:11px 14px;font-size:13px;border-radius:11px;box-shadow:var(--shd)">${st.estado === "GUARDADO" ? "Actualizar" : "Enviar"}</button>
        <button id="t-clear" type="button" class="btn btn-d" style="padding:11px 14px;font-size:13px;border-radius:11px;box-shadow:var(--shd)">Eliminar</button>
      </div>
    ` : ""}
  `;

  const paintRows = () => {
    const box = $("t-list");
    if (!box) return;
    const rows = st.filas;
    if (!rows.length) {
      box.innerHTML = `<div class="card"><div class="m" style="text-align:center;padding:14px">${esHoy ? "Aún no hay trabajadores en este tareo. Digita un DNI arriba o usa 'Fijos'." : "No hay registros guardados para esta fecha."}</div></div>`;
      return;
    }
    if (st.rapido) {
      box.innerHTML = rows.map((r, i) => {
        const sinC = r.sinContrato || r.nombre === TXT_NO_CONTRACT;
        return `
          <div class="rap-row ${sinC ? "no-contract" : ""}">
            <span class="t-num">${i + 1}</span>
            <span class="rap-dni">${esc(r.dni || "—")}</span>
            <div class="rap-mid">
              <div class="rap-nom" style="color:${sinC ? "var(--dng)" : "var(--txt)"}">${esc(r.nombre || "Sin nombre")}</div>
              <div class="rap-sub">${esc(r.codigo || "")} · ${esc(r.labor || "")}</div>
            </div>
            <input class="rap-hrs" data-tf="horas" data-ti="${i}" inputmode="decimal" value="${esc(r.horas || "8")}" ${!esHoy ? "disabled" : ""} />
            ${esHoy ? `<button type="button" class="btn btn-d btn-xs" data-tdel="${i}">✕</button>` : ""}
          </div>
        `;
      }).join("");
    } else {
      box.innerHTML = rows.map((r, i) => {
        const sinC = r.sinContrato || r.nombre === TXT_NO_CONTRACT;
        return `
          <div class="t-item ${sinC ? "no-contract" : ""}">
            <div class="t-top">
              <span class="t-num">${i + 1}</span>
              <input class="dni-in" data-tf="dni" data-ti="${i}" inputmode="numeric" maxlength="12" placeholder="DNI" value="${esc(r.dni || "")}" ${!esHoy ? "disabled" : ""} />
              ${esHoy ? `<button type="button" class="btn btn-d btn-xs" data-tdel="${i}">✕</button>` : ""}
            </div>
            <div class="t-name">
              <span data-tnom="${i}" style="color:${sinC ? "var(--dng)" : "var(--txt)"}">${esc(r.nombre || "Escribe DNI...")}</span>
              <span class="code-pill" data-tcod="${i}">${esc(r.codigo || "—")}</span>
            </div>
            <div class="t-bot">
              <select data-tf="labor" data-ti="${i}" style="flex:1" ${!esHoy ? "disabled" : ""}>
                ${r.labor && !S.labores.some(l => normK(l.nombre) === normK(r.labor)) ? `<option value="${esc(r.labor)}" selected>${esc(r.labor)}</option>` : ""}
                ${labOpts}
              </select>
              <div class="hrs-box">
                ${esHoy ? `<button type="button" data-thstep="-1" data-ti="${i}">−</button>` : ""}
                <input data-tf="horas" data-ti="${i}" inputmode="decimal" value="${esc(r.horas || "8")}" ${!esHoy ? "disabled" : ""} />
                ${esHoy ? `<button type="button" data-thstep="1" data-ti="${i}">+</button>` : ""}
              </div>
            </div>
          </div>
        `;
      }).join("");
      rows.forEach((r, i) => {
        const sel = box.querySelector(`select[data-tf="labor"][data-ti="${i}"]`);
        if (sel && r.labor) sel.value = r.labor;
      });
    }
  };

  const updateSummary = () => {
    const v = st.filas.filter(r => normDni(r.dni));
    const h = v.reduce((s, r) => s + toNum(r.horas), 0);
    if ($("t-cnt")) $("t-cnt").textContent = v.length;
    if ($("t-hrs")) $("t-hrs").textContent = h.toFixed(1).replace(/\.0$/, "");
    store.set(ck, { filas: st.filas, estado: st.estado, dirty: st.dirty });
  };

  const addRapidoDni = (raw) => {
    const d = normDni(raw);
    if (!d || d.length < 6) return toast("Ingresa un DNI válido (mínimo 6 dígitos)");
    const lab = $("t-rap-lab")?.value || st.rapLabor || getSavedRapidoLabor();
    const cod = S.laboresMap.get(normK(lab)) || "101";
    const idxExist = st.filas.findIndex(x => normDni(x.dni) === d);
    if (idxExist >= 0) {
      st.filas[idxExist].labor = lab;
      st.filas[idxExist].codigo = cod;
      toast(`DNI ${d} actualizado a ${lab}`);
    } else {
      const nueva = evalFilaTareoContrato({ dni: d, nombre: "", estado: "", sinContrato: false, labor: lab, codigo: cod, horas: "8" });
      st.filas.unshift(nueva);
      if (nueva.sinContrato) toast(`Alerta: ${d} sin contrato en maestro`);
    }
    st.dirty = true;
    setCloudStatus("t-cloud", "pend");
    updateSummary();
    paintRows();
    if ($("t-rap-dni")) { $("t-rap-dni").value = ""; $("t-rap-dni").focus(); }
  };

  $("t-fec").onchange = e => {
    if (!e.target.value) return;
    st.fecha = e.target.value;
    st.filas = [];
    st.dirty = false;
    st.estado = "NUEVO";
    renderTareo(++S.token);
  };

  $("t-mode-tog").onclick = () => { st.rapido = !st.rapido; renderTareo(++S.token); };
  $("t-fijos").onclick = openFijosModal;
  if ($("t-sap")) $("t-sap").onclick = () => descargarTareoSAP(st.filas, st.fecha);
  $("t-img").onclick = () => {
    const valid = st.filas.filter(r => normDni(r.dni));
    if (!valid.length) return toast("No hay trabajadores registrados para generar imagen");
    const cols = ["Labor", "DNI", "Nombres"];
    const rows = valid.map(r => [r.labor || "—", normDni(r.dni), r.nombre || "—"]);
    rows.push(["TOTAL", `${valid.length} trab.`, "—"]);
    const url = renderTablaPng(`TAREO DIARIO · ${fmtDMY(st.fecha)}`, `Responsable: ${S.nombre}`, cols, rows, "proyeccion");
    const cap = formatShareHeader("Tareo", valid, st.fecha);
    abrirModalImagen(`Tareo · ${fmtDMY(st.fecha)}`, `Total: ${valid.length} trabajadores`, url, `Tareo_${st.fecha}.png`, cap);
  };
  $("t-folder").onclick = () => openFolderHistoryModal();

  if ($("t-rap-lab")) {
    $("t-rap-lab").onchange = e => {
      st.rapLabor = e.target.value;
      store.setRaw(`${CK.RLAB}${getUserKey()}`, st.rapLabor);
      renderTareo(++S.token);
    };
  }
  if ($("t-rap-go")) $("t-rap-go").onclick = () => addRapidoDni($("t-rap-dni").value);
  if ($("t-rap-dni")) {
    $("t-rap-dni").oninput = e => {
      const d = normDni(e.target.value);
      if (d.length === 8) addRapidoDni(d);
    };
    $("t-rap-dni").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); addRapidoDni($("t-rap-dni").value); } };
  }

  if ($("t-add")) {
    $("t-add").onclick = () => {
      st.rapido = false;
      st.filas.push(nuevaFilaTareo());
      st.dirty = true;
      renderTareo(++S.token);
    };
  }

  if ($("t-clear")) {
    $("t-clear").onclick = async () => {
      if (!esHoy) return toast("Solo el tareo de hoy puede modificarse");
      if (!(await confirmar("Eliminar tareo", "¿Vaciar todas las filas de este tareo y actualizarlo vacío en la nube?"))) return;
      setCloudStatus("t-cloud", "load");
      $("t-clear").disabled = true;
      if ($("t-save")) $("t-save").disabled = true;
      const r = await api({
        accion: "eliminarTareo",
        fecha: st.fecha
      });
      $("t-clear").disabled = false;
      if ($("t-save")) $("t-save").disabled = false;
      st.filas = [];
      st.estado = r?.ok ? "GUARDADO" : "BORRADOR";
      st.dirty = !r?.ok;
      store.set(ck, { filas: [], estado: st.estado, dirty: st.dirty, ts: Date.now() });
      purgeSharedRecordCache("tareos", st.fecha);
      renderTareo(++S.token);
      toast(r?.ok ? "Tareo vaciado y actualizado en el servidor" : "Filas eliminadas localmente");
    };
  }

  $("t-list").oninput = e => {
    const f = e.target.dataset.tf;
    const i = Number(e.target.dataset.ti);
    if (!f || Number.isNaN(i) || !st.filas[i]) return;
    st.filas[i][f] = e.target.value;
    st.dirty = true;
    setCloudStatus("t-cloud", "pend");
    if (f === "dni") {
      evalFilaTareoContrato(st.filas[i]);
      const nom = $("t-list").querySelector(`[data-tnom="${i}"]`);
      const cod = $("t-list").querySelector(`[data-tcod="${i}"]`);
      if (nom) { nom.textContent = st.filas[i].nombre || "Escribe DNI..."; nom.style.color = st.filas[i].sinContrato ? "var(--dng)" : "var(--txt)"; }
      if (cod) cod.textContent = st.filas[i].codigo || "—";
    }
    updateSummary();
  };

  $("t-list").onchange = e => {
    const f = e.target.dataset.tf;
    const i = Number(e.target.dataset.ti);
    if (f !== "labor" || Number.isNaN(i) || !st.filas[i]) return;
    st.filas[i].labor = e.target.value;
    st.filas[i].codigo = S.laboresMap.get(normK(e.target.value)) || st.filas[i].codigo || "";
    st.dirty = true;
    setCloudStatus("t-cloud", "pend");
    const cod = $("t-list").querySelector(`[data-tcod="${i}"]`);
    if (cod) cod.textContent = st.filas[i].codigo || "—";
    updateSummary();
  };

  $("t-list").onclick = e => {
    const del = e.target.closest("[data-tdel]");
    if (del) {
      st.filas.splice(Number(del.dataset.tdel), 1);
      st.dirty = true;
      updateSummary();
      renderTareo(++S.token);
      return;
    }
    const stp = e.target.closest("[data-thstep]");
    if (stp) {
      const i = Number(stp.dataset.ti);
      const delta = Number(stp.dataset.thstep);
      if (!st.filas[i]) return;
      const next = Math.max(0, Math.min(24, toNum(st.filas[i].horas) + delta));
      st.filas[i].horas = String(next);
      st.dirty = true;
      updateSummary();
      renderTareo(++S.token);
    }
  };

  if ($("t-save")) {
    $("t-save").onclick = async () => {
      if (!esHoy) return toast("Solo el tareo de la fecha actual puede editarse");
      const clean = st.filas.filter(r => normDni(r.dni)).map(r => evalFilaTareoContrato({ ...r }));
      if (!clean.length) return toast("Agrega al menos un trabajador con DNI");
      setCloudStatus("t-cloud", "load");
      $("t-save").disabled = true;
      const savePayload = {
        accion: "guardarTareo",
        usuario: S.nombre,
        rol: S.rol,
        zona: S.zona,
        fundo: S.fundo,
        fecha: st.fecha,
        filas: clean
      };
      const r = await api(savePayload);
      $("t-save").disabled = false;
      if (r?.ok) {
        removePendingReport(savePayload);
        st.filas = clean;
        st.estado = "GUARDADO";
        st.dirty = false;
        store.set(ck, { filas: clean, estado: "GUARDADO", dirty: false, ts: Date.now() });
        setCloudStatus("t-cloud", "done");
        $("t-save").textContent = "Actualizar";
        $("t-save").classList.add("btn-w");
        toast("Tareo enviado al servidor");
      } else {
        store.set(ck, { filas: clean, estado: "BORRADOR", dirty: true });
        queuePendingReport(savePayload);
        setCloudStatus("t-cloud", "pend");
        toast(r?.error || "Guardado localmente (sin conexión)");
      }
    };
  }

  paintRows();

  if (!st.dirty) {
    api({ accion: "getTareo", fecha: st.fecha }, { timeout: 9000 }).then(r => {
      if (S.token !== tk || S.activeTab !== "tareo" || st.dirty) return;
      if (r?.ok && r.data && Array.isArray(r.data.filas) && r.data.filas.length > 0) {
        st.filas = r.data.filas.map(x => evalFilaTareoContrato(sanitizeDecimalFields({ ...x })));
        st.estado = "GUARDADO";
        st.dirty = false;
        store.set(ck, { filas: st.filas, estado: "GUARDADO", dirty: false, ts: Date.now() });
        setCloudStatus("t-cloud", "done");
        if ($("t-save")) {
          $("t-save").textContent = "Actualizar";
          $("t-save").classList.add("btn-w");
        }
        updateSummary();
        paintRows();
      }
    });
  }
}

function openFolderHistoryModal() {
  const m = $("folder-modal");
  const list = $("folder-list");
  $("folder-sub").textContent = `Usuario: ${S.nombre} · Últimos 30 días`;
  m.style.display = "flex";

  const loadHist = async () => {
    list.innerHTML = `<div class="m" style="text-align:center;padding:12px">Cargando historial de los últimos 30 días...</div>`;
    const d1 = isoHaceDias(30);
    const d2 = hoyISO();
    const r = await api({ accion: "listarConsolidado", tipo: "tareos", desde: d1, hasta: d2 }, { timeout: 11000 });
    const arr = (r?.ok && Array.isArray(r.data)) ? r.data.filter(x => true) : [];
    arr.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
    if (!arr.length) {
      list.innerHTML = `<div class="m" style="text-align:center;padding:14px">No se encontraron tareos enviados en los últimos 30 días.</div>`;
      return;
    }
    list.innerHTML = arr.map(item => {
      const cnt = (item.filas || []).filter(f => normDni(f.dni)).length;
      const hrs = (item.filas || []).reduce((s, f) => s + toNum(f.horas), 0);
      const isCur = item.fecha === S.tareo.fecha;
      return `
        <div class="folder-item ${isCur ? "cur" : ""}">
          <div>
            <div style="font-weight:800;font-size:12px">${fmtDMY(item.fecha)} ${isHoyISO(item.fecha) ? `<span class="badge b-env">HOY</span>` : `<span class="badge b-new">SOLO LECTURA</span>`}</div>
            <div class="m" style="font-size:10.5px">${cnt} trabajadores · ${hrs.toFixed(1).replace(/\.0$/, "")} hrs</div>
          </div>
          <button type="button" class="btn btn-xs" data-fdate="${esc(item.fecha)}">Abrir</button>
        </div>
      `;
    }).join("");
  };

  list.onclick = e => {
    const b = e.target.closest("[data-fdate]");
    if (!b) return;
    S.tareo.fecha = b.dataset.fdate;
    S.tareo.filas = [];
    S.tareo.dirty = false;
    m.style.display = "none";
    renderTareo(++S.token);
  };

  $("folder-x").onclick = () => { m.style.display = "none"; };
  $("folder-ref").onclick = loadHist;
  loadHist();
}

// =========================================================================
// MÓDULO ASISTENCIA (CON ALMUERZOS Y MAESTRO DE SUPERVISORES)
// =========================================================================
function renderAsistencia(tk) {
  const pane = $("pane-asistencia");
  if (!pane || !canAccessReportTab("asistencia")) return;
  const st = S.asis;
  const esHoy = isHoyISO(st.fecha);
  const ck = `${CK.ASI}live_${st.fecha}_${getUserKey()}`;
  const cached = store.get(ck, null);

  if (cached && Array.isArray(cached.filas) && !st.filas.length && !st.dirty) {
    st.filas = cached.filas.map(x => sanitizeDecimalFields({ ...x }));
    st.estado = cached.estado || "BORRADOR";
    st.dirty = Boolean(cached.dirty);
  }

  if (!st.filas.length && esHoy && !st.clearedEmpty) {
    const sc = getScope();
    const defF = sc.fundos[0] || "";
    if (S.supMaestro.length) {
      st.filas = S.supMaestro.map(s => ({
        fundo: defF, grupo: s.grupo, supervisor: s.supervisor,
        cosecha: "", supCiclo: "", supCuadrilla: "", jabero: "", limpieza: "", riego: "", otros: ""
      }));
    } else {
      st.filas = [{
        fundo: defF, grupo: "1", supervisor: S.nombre || "",
        cosecha: "", supCiclo: "", supCuadrilla: "", jabero: "", limpieza: "", riego: "", otros: ""
      }];
    }
  }

  const sc = getScope();
  const fundosList = sc.fundos.length ? sc.fundos : DEFAULT_ZF.flatMap(z => z.fundos);
  const totPers = st.filas.reduce((s, r) => s + totAsis(r), 0);
  const totCos = st.filas.reduce((s, r) => s + toNum(r.cosecha), 0);
  const cMode = st.dirty ? "pend" : (st.estado === "GUARDADO" ? "done" : "pend");

  pane.innerHTML = `
    <div class="card">
      <div class="row sp" style="margin-bottom:6px">
        <div class="row" style="gap:5px">
          <input type="date" id="a-fec" value="${st.fecha}" />
          <button id="a-sup-btn" type="button" class="btn btn-inf btn-xs">Supervisores (${S.supMaestro.length})</button>
          <button id="a-alm-btn" type="button" class="btn btn-w btn-xs">Almuerzos</button>
        </div>
        <div class="row" style="gap:5px">
          ${cloudStatusHtml("a-cloud", cMode)}
          <button id="a-img" type="button" class="icon-btn inf" title="Imagen resumen" style="width:28px;height:28px;border-radius:7px">${SVG.image}</button>
        </div>
      </div>
      <div class="row sp">
        <span class="m">Grupos: <b>${st.filas.length}</b> · Cosecha: <b id="a-cos">${totCos}</b> · Total: <b id="a-tot" style="color:var(--pri)">${totPers}</b></span>
        ${!esHoy ? `<span class="badge b-new">Solo lectura</span>` : ""}
      </div>
    </div>

    <div id="a-list"></div>

    ${esHoy ? `
      <div class="row" style="margin-top:8px;gap:6px">
        <button id="a-add" type="button" class="btn btn-s btn-xs">+ Agregar grupo</button>
      </div>
      <div class="row" style="margin-top:12px;gap:8px;flex-wrap:nowrap">
        <button id="a-save" type="button" class="btn ${st.estado === "GUARDADO" ? "btn-w" : ""}" style="flex:1;padding:11px 14px;font-size:13px;border-radius:11px;box-shadow:var(--shd)">${st.estado === "GUARDADO" ? "Actualizar" : "Enviar"}</button>
        <button id="a-clear" type="button" class="btn btn-d" style="padding:11px 14px;font-size:13px;border-radius:11px;box-shadow:var(--shd)">Eliminar</button>
      </div>
    ` : ""}
  `;

  const paintRows = () => {
    const box = $("a-list");
    if (!box) return;
    if (!st.filas.length) {
      box.innerHTML = `<div class="card"><div class="m" style="text-align:center;padding:14px">Sin grupos de asistencia para esta fecha.</div></div>`;
      return;
    }
    box.innerHTML = st.filas.map((r, i) => {
      const isOpen = st.openIdx === i;
      const t = totAsis(r);
      if (!isOpen) {
        return `
          <div class="flt-row" data-aopen="${i}">
            <span class="t-num">${esc(r.grupo || (i + 1))}</span>
            <div class="flt-mid">
              <div class="flt-tit">${esc(r.supervisor || "Sin supervisor")}</div>
              <div class="flt-sub">${esc(r.fundo || "—")} · Cos: ${toNum(r.cosecha)} · Ind: ${t - toNum(r.cosecha)}</div>
            </div>
            <div class="flt-pill">${t} pers.</div>
            <span class="flt-edit-ico">✎</span>
          </div>
        `;
      }
      const of = `<select data-af="fundo" data-ai="${i}" ${!esHoy ? "disabled" : ""}>${uniq([...fundosList, r.fundo].filter(Boolean)).map(f => `<option value="${esc(f)}" ${fundoKey(f) === fundoKey(r.fundo) ? "selected" : ""}>${esc(f)}</option>`).join("")}</select>`;
      return `
        <div class="dist-card">
          <div class="row sp" style="margin-bottom:4px">
            <span class="badge b-env">Grupo #${esc(r.grupo || (i + 1))} · ${esc(r.supervisor || "")}</span>
            <div class="row" style="gap:4px">
              ${esHoy && st.filas.length > 1 ? `<button type="button" class="btn btn-d btn-xs" data-adel="${i}">✕</button>` : ""}
              <button type="button" class="btn btn-s btn-xs" data-aclose="1">▲</button>
            </div>
          </div>
          <div class="dist-grid" style="grid-template-columns:1.1fr .75fr 1.15fr">
            <div class="dist-cell"><label>Fundo</label>${of}</div>
            <div class="dist-cell"><label>Grupo</label>${S.supMaestro.length
          ? `<select data-af="grupo" data-ai="${i}" ${!esHoy ? "disabled" : ""}>
                    ${r.grupo && !S.supMaestro.some(s => normK(s.grupo) === normK(r.grupo)) ? `<option value="${esc(r.grupo)}" selected>${esc(r.grupo)}</option>` : ""}
                    ${S.supMaestro.map(s => `<option value="${esc(s.grupo)}" ${normK(s.grupo) === normK(r.grupo) ? "selected" : ""}>${esc(s.grupo)}</option>`).join("")}
                  </select>`
          : `<input data-af="grupo" data-ai="${i}" value="${esc(r.grupo || "")}" ${!esHoy ? "disabled" : ""} />`
        }</div>
            <div class="dist-cell"><label>Supervisor</label><input data-af="supervisor" data-ai="${i}" value="${esc(r.supervisor || "")}" ${!esHoy ? "disabled" : ""} /></div>
          </div>
          <div class="dist-grid">
            <div class="dist-cell"><label>Cosecha</label><input data-af="cosecha" data-ai="${i}" inputmode="decimal" value="${esc(r.cosecha || "")}" ${!esHoy ? "disabled" : ""} /></div>
            <div class="dist-cell"><label>Sup. Ciclo</label><input data-af="supCiclo" data-ai="${i}" inputmode="decimal" value="${esc(r.supCiclo || "")}" ${!esHoy ? "disabled" : ""} /></div>
            <div class="dist-cell"><label>Sup. Cuad.</label><input data-af="supCuadrilla" data-ai="${i}" inputmode="decimal" value="${esc(r.supCuadrilla || "")}" ${!esHoy ? "disabled" : ""} /></div>
            <div class="dist-cell"><label>Jabero</label><input data-af="jabero" data-ai="${i}" inputmode="decimal" value="${esc(r.jabero || "")}" ${!esHoy ? "disabled" : ""} /></div>
          </div>
          <div class="dist-grid">
            <div class="dist-cell"><label>Limpieza</label><input data-af="limpieza" data-ai="${i}" inputmode="decimal" value="${esc(r.limpieza || "")}" ${!esHoy ? "disabled" : ""} /></div>
            <div class="dist-cell"><label>Riego</label><input data-af="riego" data-ai="${i}" inputmode="decimal" value="${esc(r.riego || "")}" ${!esHoy ? "disabled" : ""} /></div>
            <div class="dist-cell"><label>Otros</label><input data-af="otros" data-ai="${i}" inputmode="decimal" value="${esc(r.otros || "")}" ${!esHoy ? "disabled" : ""} /></div>
            <div class="dist-cell"><label>Total</label><div class="dist-total-box" data-atot="${i}">${t}</div></div>
          </div>
        </div>
      `;
    }).join("");
  };

  const updateTotals = () => {
    const tp = st.filas.reduce((s, r) => s + totAsis(r), 0);
    const tc = st.filas.reduce((s, r) => s + toNum(r.cosecha), 0);
    if ($("a-tot")) $("a-tot").textContent = tp;
    if ($("a-cos")) $("a-cos").textContent = tc;
    store.set(ck, { filas: st.filas, estado: st.estado, dirty: st.dirty });
  };

  $("a-fec").onchange = e => {
    if (!e.target.value) return;
    st.fecha = e.target.value;
    st.filas = [];
    st.dirty = false;
    st.clearedEmpty = false;
    st.estado = "NUEVO";
    renderAsistencia(++S.token);
  };

  $("a-sup-btn").onclick = openSupModal;
  $("a-alm-btn").onclick = openAlmuerzosModal;

  $("a-img").onclick = () => {
    const valid = st.filas.filter(r => totAsis(r) > 0 || String(r.supervisor || "").trim());
    if (!valid.length) return toast("Sin registros para generar imagen");
    const cols = ["Fundo", "N° Grupo", "Supervisor", "Cosecha", "S. Ciclo", "S. Cuadrilla", "Jabero", "Limpieza", "Riego", "Otros", "Total"];
    const rows = valid.map(r => [r.fundo, r.grupo, r.supervisor, toNum(r.cosecha), toNum(r.supCiclo), toNum(r.supCuadrilla), toNum(r.jabero), toNum(r.limpieza), toNum(r.riego), toNum(r.otros), totAsis(r)]);
    const tot = valid.reduce((s, r) => s + totAsis(r), 0);
    rows.push(["TOTAL", `${valid.length}`, "—", valid.reduce((s, r) => s + toNum(r.cosecha), 0), valid.reduce((s, r) => s + toNum(r.supCiclo), 0), valid.reduce((s, r) => s + toNum(r.supCuadrilla), 0), valid.reduce((s, r) => s + toNum(r.jabero), 0), valid.reduce((s, r) => s + toNum(r.limpieza), 0), valid.reduce((s, r) => s + toNum(r.riego), 0), valid.reduce((s, r) => s + toNum(r.otros), 0), tot]);
    const url = renderTablaPng(`ASISTENCIA DIARIA · ${fmtDMY(st.fecha)}`, `Responsable: ${S.nombre}`, cols, rows, "asistencia");
    const cap = formatShareHeader("Asistencia", valid, st.fecha);
    abrirModalImagen(`Asistencia · ${fmtDMY(st.fecha)}`, `Total Personal: ${tot}`, url, `Asistencia_${st.fecha}.png`, cap);
  };

  if ($("a-add")) {
    $("a-add").onclick = () => {
      st.clearedEmpty = false;
      st.filas.push({ fundo: fundosList[0] || "", grupo: String(st.filas.length + 1), supervisor: "", cosecha: "", supCiclo: "", supCuadrilla: "", jabero: "", limpieza: "", riego: "", otros: "" });
      st.openIdx = st.filas.length - 1;
      st.dirty = true;
      renderAsistencia(++S.token);
    };
  }

  if ($("a-clear")) {
    $("a-clear").onclick = async () => {
      if (!esHoy) return toast("Solo la asistencia de hoy puede modificarse");
      if (!(await confirmar("Eliminar asistencia", "¿Vaciar todas las filas de asistencia y actualizarla vacía en la nube?"))) return;
      setCloudStatus("a-cloud", "load");
      $("a-clear").disabled = true;
      if ($("a-save")) $("a-save").disabled = true;
      const r = await api({
        accion: "eliminarAsistencia",
        fecha: st.fecha
      });
      $("a-clear").disabled = false;
      if ($("a-save")) $("a-save").disabled = false;
      st.filas = [];
      st.clearedEmpty = true;
      st.estado = r?.ok ? "GUARDADO" : "BORRADOR";
      st.dirty = !r?.ok;
      store.set(ck, { filas: [], estado: st.estado, dirty: st.dirty, ts: Date.now() });
      purgeSharedRecordCache("asistencia", st.fecha);
      renderAsistencia(++S.token);
      toast(r?.ok ? "Asistencia vaciada y actualizada en el servidor" : "Filas eliminadas localmente");
    };
  }

  $("a-list").onclick = e => {
    const op = e.target.closest("[data-aopen]");
    if (op) { st.openIdx = Number(op.dataset.aopen); paintRows(); return; }
    if (e.target.closest("[data-aclose]")) { st.openIdx = -1; paintRows(); return; }
    const del = e.target.closest("[data-adel]");
    if (del) {
      st.filas.splice(Number(del.dataset.adel), 1);
      st.openIdx = 0;
      st.dirty = true;
      updateTotals();
      renderAsistencia(++S.token);
    }
  };

  $("a-list").oninput = e => {
    const f = e.target.dataset.af;
    const i = Number(e.target.dataset.ai);
    if (!f || Number.isNaN(i) || !st.filas[i]) return;
    st.filas[i][f] = e.target.value;
    st.dirty = true;
    setCloudStatus("a-cloud", "pend");
    const boxTot = $("a-list").querySelector(`[data-atot="${i}"]`);
    if (boxTot) boxTot.textContent = totAsis(st.filas[i]);
    updateTotals();
  };

  $("a-list").onchange = e => {
    const f = e.target.dataset.af;
    const i = Number(e.target.dataset.ai);
    if (!f || Number.isNaN(i) || !st.filas[i]) return;
    if (f === "fundo") {
      st.filas[i].fundo = e.target.value;
      st.dirty = true;
      setCloudStatus("a-cloud", "pend");
      updateTotals();
    } else if (f === "grupo") {
      const val = e.target.value;
      st.filas[i].grupo = val;
      const hitSup = S.supMaestro.find(s => normK(s.grupo) === normK(val));
      if (hitSup) st.filas[i].supervisor = hitSup.supervisor;
      st.dirty = true;
      setCloudStatus("a-cloud", "pend");
      updateTotals();
      paintRows();
    }
  };

  if ($("a-save")) {
    $("a-save").onclick = async () => {
      if (!esHoy) return toast("Solo la asistencia de hoy puede editarse");
      const clean = st.filas.filter(r => totAsis(r) > 0 || String(r.supervisor || "").trim());
      if (!clean.length) return toast("Ingresa al menos un grupo con personal");
      setCloudStatus("a-cloud", "load");
      $("a-save").disabled = true;
      const savePayload = {
        accion: "guardarAsistencia",
        usuario: S.nombre,
        rol: S.rol,
        zona: S.zona,
        fundo: S.fundo,
        fecha: st.fecha,
        filas: clean
      };
      const r = await api(savePayload);
      $("a-save").disabled = false;
      if (r?.ok) {
        removePendingReport(savePayload);
        st.filas = clean;
        st.clearedEmpty = false;
        st.estado = "GUARDADO";
        st.dirty = false;
        store.set(ck, { filas: clean, estado: "GUARDADO", dirty: false, ts: Date.now() });
        setCloudStatus("a-cloud", "done");
        $("a-save").textContent = "Actualizar";
        $("a-save").classList.add("btn-w");
        toast("Asistencia enviada al servidor");
      } else {
        store.set(ck, { filas: clean, estado: "BORRADOR", dirty: true });
        queuePendingReport(savePayload);
        setCloudStatus("a-cloud", "pend");
        toast(r?.error || "Guardado localmente");
      }
    };
  }

  paintRows();

  if (!st.dirty && !st.clearedEmpty) {
    api({ accion: "getAsistencia", fecha: st.fecha }, { timeout: 9000 }).then(r => {
      if (S.token !== tk || S.activeTab !== "asistencia" || st.dirty || st.clearedEmpty) return;
      if (r?.ok && r.data && Array.isArray(r.data.filas) && r.data.filas.length > 0) {
        st.filas = r.data.filas.map(x => sanitizeDecimalFields({ ...x }));
        st.estado = "GUARDADO";
        st.dirty = false;
        store.set(ck, { filas: st.filas, estado: "GUARDADO", dirty: false, ts: Date.now() });
        if ($("a-save")) {
          $("a-save").textContent = "Actualizar";
          $("a-save").classList.add("btn-w");
        }
        if (!S.supMaestro.length) {
          const extracted = extractSupFromAsisRows(st.filas);
          if (extracted.length) {
            S.supMaestro = extracted;
            store.set(supCacheKey(getUserKey()), { data: extracted, ts: Date.now() });
            const supBtn = $("a-sup-btn");
            if (supBtn) supBtn.textContent = `Supervisores (${S.supMaestro.length})`;
          }
        }
        setCloudStatus("a-cloud", "done");
        updateTotals();
        paintRows();
      }
    });
  }
}

// =========================================================================
// MÓDULO REPORTES OPERATIVOS (1. KG FINALES · 2. PROYECCIÓN · 3. AJUSTE)
// =========================================================================
function renderRepIngreso(tp) {
  const pane = $(`pane-${tp}`);
  if (!pane || !canAccessReportTab(tp)) return;
  const st = S.rep[tp];
  const meta = repMeta(tp);
  const editable = meta.allowAnyDate ? (st.fecha >= hoyISO()) : isHoyISO(st.fecha);
  const ck = `${CK.REPD}live_${tp}_${st.fecha}_${getUserKey()}`;
  const cached = store.get(ck, null);

  if (cached && Array.isArray(cached.filas) && !st.filas.length && !st.dirty) {
    st.filas = cached.filas.map(x => sanitizeDecimalFields({ ...x }));
    st.estado = cached.estado || "BORRADOR";
    st.dirty = Boolean(cached.dirty);
  }

  if (!st.filas.length && editable && !st.clearedEmpty) {
    st.filas = [repFilaVacia(tp, st.fecha)];
  }

  const sc = getScope();
  const fundosList = sc.fundos.length ? sc.fundos : DEFAULT_ZF.flatMap(z => z.fundos);
  const tots = st.filas.reduce((a, r) => {
    const c = repCalc(r, tp);
    a.ha += c.ha; a.jn += c.jn; a.kg += c.kilos;
    return a;
  }, { ha: 0, jn: 0, kg: 0 });
  const cMode = st.dirty ? "pend" : (st.estado === "GUARDADO" ? "done" : "pend");

  pane.innerHTML = `
    <div class="card">
      <div class="row sp" style="margin-bottom:6px">
        <div class="row" style="gap:5px">
          <input type="date" id="r-fec-${tp}" value="${st.fecha}" />
          <button id="r-jnmode-${tp}" type="button" class="btn ${st.jnMode ? "" : "btn-s"} btn-xs">Cuadre JN</button>
        </div>
        <div class="row" style="gap:5px">
          ${cloudStatusHtml(`r-cloud-${tp}`, cMode)}
          <button id="r-img-${tp}" type="button" class="icon-btn inf" title="Imagen" style="width:28px;height:28px;border-radius:7px">${SVG.image}</button>
          <button id="r-xls-${tp}" type="button" class="btn btn-inf btn-xs">Excel</button>
        </div>
      </div>
      <div class="row sp">
        <span class="m">Ha: <b id="r-ha-${tp}">${tots.ha.toFixed(2)}</b> · Jorn: <b id="r-jn-${tp}">${tots.jn}</b> · Kilos: <b id="r-kg-${tp}" style="color:var(--pri)">${Math.round(tots.kg).toLocaleString("en-US")}</b></span>
        ${!editable ? `<span class="badge b-new">Solo lectura</span>` : ""}
      </div>
    </div>

    <div id="r-list-${tp}"></div>

    ${editable ? `
      <div class="row" style="margin-top:8px;gap:6px">
        <button id="r-add-${tp}" type="button" class="btn btn-s btn-xs">+ Agregar módulo</button>
      </div>
      <div class="row" style="margin-top:12px;gap:8px;flex-wrap:nowrap">
        <button id="r-save-${tp}" type="button" class="btn ${st.estado === "GUARDADO" ? "btn-w" : ""}" style="flex:1;padding:11px 14px;font-size:13px;border-radius:11px;box-shadow:var(--shd)">${st.estado === "GUARDADO" ? "Actualizar" : "Enviar"}</button>
        <button id="r-clear-${tp}" type="button" class="btn btn-d" style="padding:11px 14px;font-size:13px;border-radius:11px;box-shadow:var(--shd)">Eliminar</button>
      </div>
    ` : ""}
  `;

  const paintRows = () => {
    const box = $(`r-list-${tp}`);
    if (!box) return;
    if (!st.filas.length) {
      box.innerHTML = `<div class="card"><div class="m" style="text-align:center;padding:14px">Sin módulos registrados para esta fecha.</div></div>`;
      return;
    }

    if (st.jnMode && tp === "kg_final") {
      box.innerHTML = `
        <div class="jn-card">
          <div class="jn-hdr" style="grid-template-columns:1fr 78px 66px">
            <span>Fundo / Módulo</span>
            <span style="text-align:center">Jornales</span>
            <span style="text-align:center">Kg / Jn</span>
          </div>
          ${st.filas.map((r, i) => {
        const c = repCalc(r, tp);
        return `
              <div class="jn-row" style="grid-template-columns:1fr 78px 66px">
                <div class="jn-mod">
                  <div class="jn-mod-t">${esc(r.fundo)} · M${esc(r.modulo || "—")}</div>
                  <div class="jn-mod-s">${esc(r.variedad)} · ${c.ha.toFixed(2)} ha · ${Math.round(c.kilos).toLocaleString("en-US")} kg</div>
                </div>
                <input class="jn-in" data-rf="jornales" data-ri="${i}" inputmode="decimal" value="${esc(r.jornales || "")}" ${!editable ? "disabled" : ""} />
                <div class="jn-kgjn-pill" data-rprom="${i}">${c.prom ? Math.round(c.prom) : "0"}</div>
              </div>
            `;
      }).join("")}
        </div>
      `;
      return;
    }

    if (st.jnMode && tp !== "kg_final") {
      box.innerHTML = `
        <div class="jn-card">
          <div class="jn-hdr">
            <span>Fundo / Módulo</span>
            <span style="text-align:center">Jornales</span>
            <span style="text-align:center">Kg / Ha</span>
            <span style="text-align:center">Kg / Jn</span>
          </div>
          ${st.filas.map((r, i) => {
        const c = repCalc(r, tp);
        return `
            <div class="jn-row">
              <div class="jn-mod">
                <div class="jn-mod-t">${esc(r.fundo)} · M${esc(r.modulo || "—")}</div>
                <div class="jn-mod-s">${esc(r.variedad)} · ${c.ha.toFixed(2)} ha · ${Math.round(c.kilos).toLocaleString("en-US")} kg</div>
              </div>
              <input class="jn-in" data-rf="jornales" data-ri="${i}" inputmode="decimal" value="${esc(r.jornales || "")}" ${!editable ? "disabled" : ""} />
              <input class="jn-kgha-in" data-rf="kgHa" data-ri="${i}" inputmode="decimal" value="${esc(r.kgHa || "")}" ${!editable ? "disabled" : ""} />
              <div class="jn-kgjn-pill" data-rprom="${i}">${c.prom ? c.prom.toFixed(1) : "0.0"}</div>
            </div>
          `;
      }).join("")}
        </div>
      `;
      return;
    }

    box.innerHTML = st.filas.map((r, i) => {
      const isOpen = st.openIdx === i;
      const c = repCalc(r, tp);
      if (!isOpen) {
        return `
          <div class="flt-row" data-ropen="${i}">
            <span class="t-num">M${esc(r.modulo || "?")}</span>
            <div class="flt-mid">
              <div class="flt-tit">${esc(r.fundo)} · ${esc(r.variedad)}</div>
              <div class="flt-sub">Ciclo ${esc(r.ciclo || "—")} · ${c.ha.toFixed(2)} ha · ${c.jn} jn · ${c.prom.toFixed(1)} kg/jn</div>
            </div>
            <div class="flt-pill">${Math.round(c.kilos).toLocaleString("en-US")} kg</div>
            <span class="flt-edit-ico">✎</span>
          </div>
        `;
      }

      const mods = repModulosDe(r.fundo);
      const modOptions = uniq([...mods, r.modulo].filter(Boolean));
      const of = `<select data-rf="fundo" data-ri="${i}" ${!editable ? "disabled" : ""}>${uniq([...fundosList, r.fundo].filter(Boolean)).map(f => `<option value="${esc(f)}" ${fundoKey(f) === fundoKey(r.fundo) ? "selected" : ""}>${esc(f)}</option>`).join("")}</select>`;
      const om = `<select data-rf="modulo" data-ri="${i}" ${!editable ? "disabled" : ""}>${modOptions.map(x => `<option value="${esc(x)}" ${modKey(x) === modKey(r.modulo) ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>`;
      const ov = `<select data-rf="variedad" data-ri="${i}" ${!editable ? "disabled" : ""}>${repVariedadesOptions(r.fundo, r.modulo, r.variedad)}</select>`;
      const fmts = uniq([...S.M.formatos, r.formato].filter(Boolean));
      const dsts = uniq([...S.M.destinos, r.destino].filter(Boolean));

      if (tp === "kg_final") {
        return `
          <div class="dist-card">
            <div class="row sp" style="margin-bottom:4px">
              <span class="badge b-env">Kg Final #${i + 1} · Ciclo ${esc(r.ciclo || "—")}</span>
              <div class="row" style="gap:4px">
                ${editable && st.filas.length > 1 ? `<button type="button" class="btn btn-d btn-xs" data-rdel="${i}">✕</button>` : ""}
                <button type="button" class="btn btn-s btn-xs" data-rclose="1">▲</button>
              </div>
            </div>
            <div class="dist-grid rep-grid">
              <div class="dist-cell"><label>Fundo</label>${of}</div>
              <div class="dist-cell"><label>Módulo</label>${om}</div>
              <div class="dist-cell"><label>Variedad</label>${ov}</div>
              <div class="dist-cell"><label>Ciclo (Auto)</label><div class="dist-total-box rep-cic" data-rcic="${i}">${esc(r.ciclo || "—")}</div></div>
              <div class="dist-cell"><label>Formato</label><select data-rf="formato" data-ri="${i}" ${!editable ? "disabled" : ""}>${fmts.map(x => `<option value="${esc(x)}" ${x === r.formato ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>
              <div class="dist-cell"><label>Destino</label><select data-rf="destino" data-ri="${i}" ${!editable ? "disabled" : ""}>${dsts.map(x => `<option value="${esc(x)}" ${x === r.destino ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>
              <div class="dist-cell"><label>Frecuencia</label><input data-rf="frecuencia" data-ri="${i}" inputmode="decimal" value="${esc(getFrecuenciaVal(r))}" ${!editable ? "disabled" : ""} /></div>
              <div class="dist-cell"><label>Ha</label><input data-rf="ha" data-ri="${i}" inputmode="decimal" placeholder="0.00" value="${esc(r.ha || "")}" ${!editable ? "disabled" : ""} /></div>
              <div class="dist-cell"><label>Jornales (Cos.)</label><input data-rf="jornales" data-ri="${i}" inputmode="decimal" value="${esc(r.jornales || "")}" ${!editable ? "disabled" : ""} /></div>
              <div class="dist-cell"><label>Kilos</label><input data-rf="kilos" data-ri="${i}" inputmode="decimal" value="${esc(r.kilos || "")}" ${!editable ? "disabled" : ""} /></div>
              <div class="dist-cell"><label>Kg/Ha (Auto)</label><div class="dist-total-box" data-rkg="${i}">${c.kgHa ? Math.round(c.kgHa) : "0"}</div></div>
              <div class="dist-cell"><label>Kg/Jornales</label><div class="dist-total-box" data-rprom="${i}" style="color:var(--inf);border-color:rgba(14,165,233,.35);background:rgba(14,165,233,.10)">${c.prom ? Math.round(c.prom) : "0"}</div></div>
              <div class="dist-cell"><label>Hora Inicio 2</label><input type="time" data-rf="hraInicio" data-ri="${i}" value="${esc(r.hraInicio || "08:00")}" ${!editable ? "disabled" : ""} /></div>
              <div class="dist-cell"><label>Hora Fin 2</label><input type="time" data-rf="hraFin" data-ri="${i}" value="${esc(r.hraFin || "17:00")}" ${!editable ? "disabled" : ""} /></div>
              <div class="dist-cell"><label>Hrs Netas (-Ref.)</label><div class="dist-total-box" data-rnet="${i}" style="color:var(--wrn);border-color:rgba(245,158,11,.35);background:rgba(245,158,11,.10)">${c.hraNet.toFixed(1)}h</div></div>
            </div>
          </div>
        `;
      }

      if (tp === "proyeccion") {
        return `
          <div class="dist-card">
            <div class="row sp" style="margin-bottom:4px">
              <span class="badge b-env">Proyección #${i + 1} · Ciclo ${esc(r.ciclo || "—")}</span>
              <div class="row" style="gap:4px">
                ${editable && st.filas.length > 1 ? `<button type="button" class="btn btn-d btn-xs" data-rdel="${i}">✕</button>` : ""}
                <button type="button" class="btn btn-s btn-xs" data-rclose="1">▲</button>
              </div>
            </div>
            <div class="dist-grid rep-grid">
              <div class="dist-cell"><label>Fundo</label>${of}</div>
              <div class="dist-cell"><label>Módulo</label>${om}</div>
              <div class="dist-cell"><label>Variedad</label>${ov}</div>
              <div class="dist-cell"><label>Ciclo (Auto)</label><div class="dist-total-box rep-cic" data-rcic="${i}">${esc(r.ciclo || "—")}</div></div>
              <div class="dist-cell"><label>Días Reingreso</label><input data-rf="frecuencia" data-ri="${i}" inputmode="decimal" value="${esc(getFrecuenciaVal(r))}" ${!editable ? "disabled" : ""} /></div>
              <div class="dist-cell"><label>Ha</label><input data-rf="ha" data-ri="${i}" inputmode="decimal" placeholder="0.00" value="${esc(r.ha || "")}" ${!editable ? "disabled" : ""} /></div>
              <div class="dist-cell"><label>Kg/Ha</label><input data-rf="kgHa" data-ri="${i}" inputmode="decimal" value="${esc(r.kgHa || "")}" ${!editable ? "disabled" : ""} /></div>
              <div class="dist-cell"><label>Jornales (Cos.)</label><input data-rf="jornales" data-ri="${i}" inputmode="decimal" value="${esc(r.jornales || "")}" ${!editable ? "disabled" : ""} /></div>
              <div class="dist-cell"><label>Kilos (Auto)</label><div class="dist-total-box" data-rkg="${i}">${Math.round(c.kilos).toLocaleString("en-US")}</div></div>
              <div class="dist-cell"><label>Kg / Jornales</label><div class="dist-total-box" data-rprom="${i}" style="color:var(--inf);border-color:rgba(14,165,233,.35);background:rgba(14,165,233,.10)">${c.prom ? c.prom.toFixed(1) : "0.0"}</div></div>
            </div>
          </div>
        `;
      }

      // Ajuste
      return `
        <div class="dist-card">
          <div class="row sp" style="margin-bottom:4px">
            <span class="badge b-env">Ajuste #${i + 1} · Ciclo ${esc(r.ciclo || "—")}</span>
            <div class="row" style="gap:4px">
              ${editable && st.filas.length > 1 ? `<button type="button" class="btn btn-d btn-xs" data-rdel="${i}">✕</button>` : ""}
              <button type="button" class="btn btn-s btn-xs" data-rclose="1">▲</button>
            </div>
          </div>
          <div class="dist-grid rep-grid">
            <div class="dist-cell"><label>Fundo</label>${of}</div>
            <div class="dist-cell"><label>Módulo</label>${om}</div>
            <div class="dist-cell"><label>Variedad</label>${ov}</div>
            <div class="dist-cell"><label>Ciclo (Auto)</label><div class="dist-total-box rep-cic" data-rcic="${i}">${esc(r.ciclo || "—")}</div></div>
            <div class="dist-cell"><label>Formato</label><select data-rf="formato" data-ri="${i}" ${!editable ? "disabled" : ""}>${fmts.map(x => `<option value="${esc(x)}" ${x === r.formato ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>
            <div class="dist-cell"><label>Destino</label><select data-rf="destino" data-ri="${i}" ${!editable ? "disabled" : ""}>${dsts.map(x => `<option value="${esc(x)}" ${x === r.destino ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>
            <div class="dist-cell"><label>Días Reingreso</label><input data-rf="frecuencia" data-ri="${i}" inputmode="decimal" value="${esc(getFrecuenciaVal(r))}" ${!editable ? "disabled" : ""} /></div>
            <div class="dist-cell"><label>Ha</label><input data-rf="ha" data-ri="${i}" inputmode="decimal" placeholder="0.00" value="${esc(r.ha || "")}" ${!editable ? "disabled" : ""} /></div>
            <div class="dist-cell"><label>Kg/Ha</label><input data-rf="kgHa" data-ri="${i}" inputmode="decimal" value="${esc(r.kgHa || "")}" ${!editable ? "disabled" : ""} /></div>
            <div class="dist-cell"><label>Jornales (Cos.)</label><input data-rf="jornales" data-ri="${i}" inputmode="decimal" value="${esc(r.jornales || "")}" ${!editable ? "disabled" : ""} /></div>
            <div class="dist-cell"><label>Kilos (Auto)</label><div class="dist-total-box" data-rkg="${i}">${Math.round(c.kilos).toLocaleString("en-US")}</div></div>
            <div class="dist-cell"><label>Kg / Jornales</label><div class="dist-total-box" data-rprom="${i}" style="color:var(--inf);border-color:rgba(14,165,233,.35);background:rgba(14,165,233,.10)">${c.prom ? c.prom.toFixed(1) : "0.0"}</div></div>
          </div>
        </div>
      `;
    }).join("");
  };

  const updateRepSummary = () => {
    const t = st.filas.reduce((a, r) => {
      const c = repCalc(r, tp);
      a.ha += c.ha; a.jn += c.jn; a.kg += c.kilos;
      return a;
    }, { ha: 0, jn: 0, kg: 0 });
    if ($(`r-ha-${tp}`)) $(`r-ha-${tp}`).textContent = t.ha.toFixed(2);
    if ($(`r-jn-${tp}`)) $(`r-jn-${tp}`).textContent = t.jn;
    if ($(`r-kg-${tp}`)) $(`r-kg-${tp}`).textContent = Math.round(t.kg).toLocaleString("en-US");
    store.set(ck, { filas: st.filas, estado: st.estado, dirty: st.dirty });
  };

  $(`r-fec-${tp}`).onchange = e => {
    if (!e.target.value) return;
    st.fecha = e.target.value;
    st.filas = [];
    st.dirty = false;
    st.clearedEmpty = false;
    st.estado = "NUEVO";
    renderRepIngreso(tp);
  };

  if ($(`r-jnmode-${tp}`)) {
    $(`r-jnmode-${tp}`).onclick = () => { st.jnMode = !st.jnMode; renderRepIngreso(tp); };
  }

  $(`r-img-${tp}`).onclick = () => repImagen(tp, st.filas, fmtDMY(st.fecha), st.fecha);
  $(`r-xls-${tp}`).onclick = () => repExcel(tp, st.filas, st.fecha);

  if ($(`r-add-${tp}`)) {
    $(`r-add-${tp}`).onclick = () => {
      st.clearedEmpty = false;
      const prev = st.filas[st.filas.length - 1];
      const nRow = repFilaVacia(tp, st.fecha);
      if (prev && prev.fundo) {
        nRow.fundo = prev.fundo;
        const mods = repModulosDe(nRow.fundo);
        const nextM = mods.find(m => !st.filas.some(x => fundoKey(x.fundo) === fundoKey(nRow.fundo) && modKey(x.modulo) === modKey(m))) || mods[0] || "1";
        nRow.modulo = nextM;
        nRow.variedad = repVariedadesDe(nRow.fundo, nRow.modulo)[0] || "";
        nRow.ciclo = repCiclo(nRow.fundo, nRow.modulo, nRow.variedad);
        nRow.ha = "";
      }
      st.filas.push(nRow);
      st.openIdx = st.filas.length - 1;
      st.dirty = true;
      renderRepIngreso(tp);
    };
  }

  if ($(`r-clear-${tp}`)) {
    $(`r-clear-${tp}`).onclick = async () => {
      if (!editable) return toast("Esta fecha es solo de lectura");
      if (!(await confirmar(`Eliminar ${meta.short}`, `¿Vaciar todas las filas de ${meta.short} y actualizarlo vacío en la nube?`))) return;
      setCloudStatus(`r-cloud-${tp}`, "load");
      $(`r-clear-${tp}`).disabled = true;
      if ($(`r-save-${tp}`)) $(`r-save-${tp}`).disabled = true;
      const r = await api({
        accion: "eliminarReporte",
        tipo: tp,
        fecha: st.fecha
      });
      $(`r-clear-${tp}`).disabled = false;
      if ($(`r-save-${tp}`)) $(`r-save-${tp}`).disabled = false;
      st.filas = [];
      st.clearedEmpty = true;
      st.estado = r?.ok ? "GUARDADO" : "BORRADOR";
      st.dirty = !r?.ok;
      store.set(ck, { filas: [], estado: st.estado, dirty: st.dirty, ts: Date.now() });
      purgeSharedRecordCache(tp, st.fecha);
      renderRepIngreso(tp);
      toast(r?.ok ? `${meta.short} vaciado y actualizado en el servidor` : "Filas eliminadas localmente");
    };
  }

  const listEl = $(`r-list-${tp}`);
  listEl.onclick = e => {
    const op = e.target.closest("[data-ropen]");
    if (op) { st.openIdx = Number(op.dataset.ropen); paintRows(); return; }
    if (e.target.closest("[data-rclose]")) { st.openIdx = -1; paintRows(); return; }
    const del = e.target.closest("[data-rdel]");
    if (del) {
      st.filas.splice(Number(del.dataset.rdel), 1);
      st.openIdx = 0;
      st.dirty = true;
      updateRepSummary();
      renderRepIngreso(tp);
    }
  };

  listEl.oninput = e => {
    const f = e.target.dataset.rf;
    const i = Number(e.target.dataset.ri);
    if (!f || Number.isNaN(i) || !st.filas[i]) return;
    const row = st.filas[i];
    row[f] = e.target.value;
    st.dirty = true;
    setCloudStatus(`r-cloud-${tp}`, "pend");
    const c = repCalc(row, tp);
    const kgEl = listEl.querySelector(`[data-rkg="${i}"]`);
    const prEl = listEl.querySelector(`[data-rprom="${i}"]`);
    const netEl = listEl.querySelector(`[data-rnet="${i}"]`);
    if (kgEl) kgEl.textContent = tp === "kg_final" ? (c.kgHa ? Math.round(c.kgHa) : "0") : Math.round(c.kilos).toLocaleString("en-US");
    if (prEl) prEl.textContent = c.prom ? (tp === "kg_final" ? Math.round(c.prom) : c.prom.toFixed(1)) : (tp === "kg_final" ? "0" : "0.0");
    if (netEl) netEl.textContent = `${c.hraNet.toFixed(1)}h`;
    updateRepSummary();
  };

  listEl.onchange = e => {
    const f = e.target.dataset.rf;
    const i = Number(e.target.dataset.ri);
    if (!f || Number.isNaN(i) || !st.filas[i]) return;
    const row = st.filas[i];
    row[f] = e.target.value;
    st.dirty = true;
    setCloudStatus(`r-cloud-${tp}`, "pend");
    if (["fundo", "modulo", "variedad"].includes(f)) {
      if (f === "fundo") {
        row.modulo = repModulosDe(row.fundo)[0] || "1";
        row.variedad = repVariedadesDe(row.fundo, row.modulo)[0] || "";
      } else if (f === "modulo") {
        row.variedad = repVariedadesDe(row.fundo, row.modulo)[0] || "";
      }
      row.ciclo = repCiclo(row.fundo, row.modulo, row.variedad);
      paintRows();
    }
    updateRepSummary();
  };

  if ($(`r-save-${tp}`)) {
    $(`r-save-${tp}`).onclick = async () => {
      if (!editable) return toast("Esta fecha es solo de lectura");
      const clean = st.filas.map(r => {
        const c = repCalc(r, tp);
        const frecVal = getFrecuenciaVal(r);
        return {
          ...r,
          frecuencia: frecVal,
          diasReingreso: frecVal,
          fecha: st.fecha,
          tipoActividad: "Cosecha",
          sem: isoWeek(st.fecha),
          kgHa: Math.round(c.kgHa * 100) / 100,
          kilos: Math.round(c.kilos * 100) / 100,
          prom: Math.round(c.prom * 100) / 100,
          jnHa: Math.round(c.jnHa * 100) / 100,
          hraNet: c.hraNet
        };
      }).filter(r => toNum(r.ha) > 0 || toNum(r.jornales) > 0 || toNum(r.kilos) > 0 || toNum(r.kgHa) > 0);
      if (!clean.length) return toast("Completa al menos un módulo con datos");
      setCloudStatus(`r-cloud-${tp}`, "load");
      $(`r-save-${tp}`).disabled = true;
      const savePayload = {
        accion: "guardarReporte",
        usuario: S.nombre,
        rol: S.rol,
        zona: S.zona,
        fundo: S.fundo,
        tipo: tp,
        fecha: st.fecha,
        filas: clean
      };
      const r = await api(savePayload);
      $(`r-save-${tp}`).disabled = false;
      if (r?.ok) {
        removePendingReport(savePayload);
        st.filas = clean;
        st.clearedEmpty = false;
        st.estado = "GUARDADO";
        st.dirty = false;
        store.set(ck, { filas: clean, estado: "GUARDADO", dirty: false, ts: Date.now() });
        setCloudStatus(`r-cloud-${tp}`, "done");
        $(`r-save-${tp}`).textContent = "Actualizar";
        $(`r-save-${tp}`).classList.add("btn-w");
        toast(`${meta.short} enviado al servidor`);
      } else {
        store.set(ck, { filas: clean, estado: "BORRADOR", dirty: true });
        queuePendingReport(savePayload);
        setCloudStatus(`r-cloud-${tp}`, "pend");
        toast(r?.error || "Guardado localmente");
      }
    };
  }

  paintRows();

  const tkSnap = S.token;
  if (!st.dirty && !st.clearedEmpty) {
    api({ accion: "getReporte", tipo: tp, fecha: st.fecha }, { timeout: 9000 }).then(r => {
      if (S.token !== tkSnap || S.activeTab !== tp || st.dirty || st.clearedEmpty) return;
      if (r?.ok && r.data && Array.isArray(r.data.filas) && r.data.filas.length > 0) {
        st.filas = r.data.filas.map(x => sanitizeDecimalFields({ ...x }));
        st.estado = "GUARDADO";
        st.dirty = false;
        store.set(ck, { filas: st.filas, estado: "GUARDADO", dirty: false, ts: Date.now() });
        setCloudStatus(`r-cloud-${tp}`, "done");
        if ($(`r-save-${tp}`)) {
          $(`r-save-${tp}`).textContent = "Actualizar";
          $(`r-save-${tp}`).classList.add("btn-w");
        }
        updateRepSummary();
        paintRows();
      }
    });
  }
}

// =========================================================================
// MENÚ LATERAL (GESTIÓN DE USUARIOS, MAESTROS Y APARIENCIA)
// =========================================================================
function openMenu() {
  const bd = $("menu-bd");
  const dr = $("menu-dr");
  if (!bd || !dr) return;
  bd.style.display = "block";
  dr.style.display = "flex";

  const isLight = document.body.classList.contains("light");
  dr.innerHTML = `
    <div class="row sp" style="margin-bottom:8px">
      <div style="font-weight:800;font-size:14px">Menú · ${esc(S.nombre)}</div>
      <button id="m-close" type="button" class="btn btn-s btn-xs">✕</button>
    </div>

    <div class="menu-sec">Apariencia y Conexión</div>
    <button id="dr-theme" type="button" class="menu-btn">
      <span>Tema visual</span>
      <span class="badge b-env">${isLight ? "Claro" : "Oscuro"}</span>
    </button>
    <button id="dr-mode" type="button" class="menu-btn">
      <span>Fuente de datos</span>
      <span class="badge ${S.demo ? "b-bor" : "b-env"}">${S.demo ? "Modo Demo" : "PostgreSQL Live"}</span>
    </button>
    <button id="dr-sync" type="button" class="menu-btn">
      <span>Sincronizar maestros ahora</span>
      <span>↻</span>
    </button>

    ${!isAux() ? `
      <div class="menu-sec">Mis Maestros Personales</div>
      <button id="dr-sup" type="button" class="menu-btn"><span>Grupos y Supervisores (.txt)</span><span>→</span></button>
      <button id="dr-fij" type="button" class="menu-btn"><span>Personal Fijo (.json)</span><span>→</span></button>
    ` : ""}

    ${isAdmin() ? `
      <div class="menu-sec">Administración Maestro (ADMI)</div>
      <button id="dr-usr" type="button" class="menu-btn"><span>Gestión de Usuarios y PINs</span><span>${S.users.length}</span></button>
      <button id="dr-pers" type="button" class="menu-btn"><span>Maestro de Personal (Excel / Alta)</span><span>${S.personal.length}</span></button>
      <button id="dr-mae" type="button" class="menu-btn"><span>Maestros (Ciclos, Formatos, Destinos)</span><span>⚙</span></button>
      <button id="dr-cache" type="button" class="menu-btn"><span>Limpiar caché local</span><span>🗑</span></button>
    ` : ""}

    <div id="dr-panel" style="margin-top:8px"></div>
  `;

  $("m-close").onclick = closeMenu;
  bd.onclick = closeMenu;
  $("dr-theme").onclick = () => {
    const next = document.body.classList.contains("light") ? "dark" : "light";
    store.setRaw(CK.TH, next);
    applyTheme(next);
    openMenu();
  };
  $("dr-mode").onclick = () => { closeMenu(); setMode(!S.demo); };
  $("dr-sync").onclick = async () => {
    toast("Sincronizando bases de datos...");
    await syncThirdPlaneDatabases();
    toast("Maestros sincronizados");
  };
  if ($("dr-sup")) $("dr-sup").onclick = () => { closeMenu(); openSupModal(); };
  if ($("dr-fij")) $("dr-fij").onclick = () => { closeMenu(); openFijosModal(); };
  if ($("dr-cache")) $("dr-cache").onclick = async () => {
    if (!(await confirmar("Limpiar caché", "¿Borrar caché local temporal y recargar desdel servidor?"))) return;
    store.keys().filter(k => k.startsWith("ab_v1_") && !k.startsWith(CK.SES)).forEach(k => store.del(k));
    toast("Caché limpiada");
    closeMenu();
    syncThirdPlaneDatabases();
  };
  if ($("dr-usr")) $("dr-usr").onclick = () => renderAdminUsersPanel($("dr-panel"));
  if ($("dr-pers")) $("dr-pers").onclick = () => renderAdminPersonalPanel($("dr-panel"));
  if ($("dr-mae")) $("dr-mae").onclick = () => renderAdminMaestrosPanel($("dr-panel"));
}

function closeMenu() {
  if ($("menu-bd")) $("menu-bd").style.display = "none";
  if ($("menu-dr")) $("menu-dr").style.display = "none";
}

async function readPersonalWorkbook(file) {
  if (typeof XLSX === "undefined") throw new Error("La librería Excel no está disponible. Recarga la página e inténtalo otra vez.");
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) throw new Error("El archivo no contiene una hoja para leer.");
  const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: "", raw: false });
  let headerRow = -1;
  let columns = null;

  for (let i = 0; i < Math.min(rows.length, 25); i++) {
    const headers = (rows[i] || []).map(normH);
    const find = pattern => headers.findIndex(header => pattern.test(header));
    const found = {
      dni: find(/^(DNI|NRO\s*DOC(?:UMENTO)?|NUM(?:ERO)?\s*DOC(?:UMENTO)?|DOCUMENTO|CODIGO\s*TRAB)$/),
      fullName: find(/^(NOMBRE\s*TRABAJADOR|APELLIDOS.*NOMBRES|NOMBRES.*APELLIDOS|NOMBRE\s*COMPLETO|TRABAJADOR)$/),
      paternal: find(/APELLIDO.*PAT|PATERNO/),
      maternal: find(/APELLIDO.*MAT|MATERNO/),
      given: find(/^(NOMBRES|NOMBRE)$/),
      state: find(/^(ESTADO|SITUACION)$/)
    };
    if (found.dni >= 0 && (found.fullName >= 0 || found.given >= 0 || found.paternal >= 0 || found.maternal >= 0)) {
      headerRow = i;
      columns = found;
      break;
    }
  }
  if (headerRow < 0 || !columns) {
    throw new Error("No se encontró una fila de encabezados con DNI y nombre.");
  }

  const personal = new Map();
  let ignored = 0;
  let duplicates = 0;
  for (let i = headerRow + 1; i < rows.length; i++) {
    const row = rows[i] || [];
    let dni = normDni(row[columns.dni]);
    if (dni.length === 7) dni = `0${dni}`;
    const nameParts = [columns.paternal, columns.maternal, columns.given]
      .filter(index => index >= 0)
      .map(index => String(row[index] || "").trim())
      .filter(Boolean);
    const nameFromColumn = columns.fullName >= 0 ? String(row[columns.fullName] || "").trim() : "";
    const nombre = (nameFromColumn || nameParts.join(" ")).replace(/\s+/g, " ").trim().toUpperCase();
    const estado = String(columns.state >= 0 ? row[columns.state] || "ACTIVO" : "ACTIVO").trim().toUpperCase();
    if (!dni || !nombre) {
      if (row.some(cell => String(cell || "").trim())) ignored++;
      continue;
    }
    if (dni.length !== 8 || nombre.length > 180 || estado.length > 30) {
      ignored++;
      continue;
    }
    if (personal.has(dni)) duplicates++;
    personal.set(dni, {
      dni,
      nombre,
      estado
    });
  }
  if (!personal.size) throw new Error("No se encontraron trabajadores válidos con DNI de 8 dígitos y nombre.");
  return { personal: [...personal.values()], ignored, duplicates };
}

function renderAdminPersonalPanel(box) {
  if (!box || !isAdmin()) return;
  box.innerHTML = `
    <div class="card" style="padding:10px">
      <div class="row sp" style="margin-bottom:6px">
        <div style="font-weight:800;font-size:12px">Maestro Global de Personal</div>
        <span id="mae-pers-count" class="badge b-env">${S.personal.length.toLocaleString("en-US")} trabajadores</span>
      </div>
      <div class="m" style="font-size:10.5px;margin-bottom:8px;line-height:1.4">
        Carga un archivo Excel o CSV con columnas <b>DNI</b> y <b>Nombre</b>. La carga masiva reemplaza el padrón completo.
      </div>
      <label class="excel-drop" style="padding:11px;margin-bottom:6px">
        <input type="file" id="mae-pers-xls" accept=".xlsx,.xls,.csv" style="display:none" disabled />
        <span style="font-weight:800;font-size:11.5px;color:var(--pri)">📂 Cargar Excel/CSV de Personal</span>
      </label>
      <div id="mae-pers-status" class="m" style="font-size:10px">Conectando con el servidor...</div>
    </div>

    <div class="card" style="padding:10px">
      <div style="font-weight:800;font-size:12px;margin-bottom:4px">Alta individual</div>
      <div class="m" style="font-size:10.5px;margin-bottom:8px;line-height:1.4">Agrega o actualiza un trabajador por DNI sin borrar el resto del padrón.</div>
      <input id="mae-pers-dni" inputmode="numeric" maxlength="8" placeholder="DNI (8 dígitos)" style="margin-bottom:6px;font-family:ui-monospace,monospace;font-weight:700" disabled />
      <input id="mae-pers-nom" maxlength="180" placeholder="APELLIDOS Y NOMBRES" style="margin-bottom:8px;font-weight:700" disabled />
      <button id="mae-pers-add" type="button" class="btn" style="width:100%" disabled>+ Guardar trabajador</button>
    </div>
  `;

  const fileInput = $("mae-pers-xls");
  const dniInput = $("mae-pers-dni");
  const nameInput = $("mae-pers-nom");
  const addButton = $("mae-pers-add");
  const status = $("mae-pers-status");
  let ready = false;

  const setControlsDisabled = disabled => {
    [fileInput, dniInput, nameInput, addButton].forEach(control => { control.disabled = disabled; });
  };
  const updateCount = () => {
    $("mae-pers-count").textContent = `${S.personal.length.toLocaleString("en-US")} trabajadores`;
    const menuCount = $("dr-pers")?.querySelector("span:last-child");
    if (menuCount) menuCount.textContent = String(S.personal.length);
  };
  const savePersonal = async list => {
    const clean = normalizePersonalList(list);
    if (!clean.length) throw new Error("El padrón no contiene trabajadores válidos.");
    const response = await api({
      accion: "cargarMaestro",
      nombre: "personal",
      reemplazar: true,
      data: clean
    });
    if (!response?.ok) throw new Error(response?.error || "El servidor no confirmó el guardado.");
    S.personal = clean;
    store.set(CK.PERS, clean);
    rebuildIndexes();
    updateCount();
    return clean.length;
  };

  fileInput.onchange = async event => {
    const file = event.target.files?.[0];
    if (!file || !ready) return;
    setControlsDisabled(true);
    status.textContent = `Leyendo ${file.name}...`;
    try {
      const result = await readPersonalWorkbook(file);
      const total = await savePersonal(result.personal);
      status.textContent = `Padrón actualizado: ${total.toLocaleString("en-US")} trabajadores. ${result.ignored} fila(s) ignorada(s), ${result.duplicates} DNI duplicado(s).`;
      toast(`${total.toLocaleString("en-US")} trabajadores guardados en el servidor`);
    } catch (error) {
      status.textContent = "No se pudo actualizar el padrón.";
      toast(`No se importó el archivo: ${error.message || "error inesperado"}`);
    } finally {
      event.target.value = "";
      setControlsDisabled(!ready);
    }
  };

  addButton.onclick = async () => {
    let dni = normDni(dniInput.value);
    if (dni.length === 7) dni = `0${dni}`;
    const nombre = String(nameInput.value || "").replace(/\s+/g, " ").trim().toUpperCase();
    if (dni.length !== 8) return toast("Ingresa un DNI válido de 8 dígitos");
    if (!nombre) return toast("Ingresa los apellidos y nombres");
    if (nombre.length > 180) return toast("El nombre no debe superar 180 caracteres");

    const personal = new Map(S.personal.map(item => [normDni(item.dni), item]));
    personal.set(dni, { dni, nombre, estado: "ACTIVO" });
    setControlsDisabled(true);
    status.textContent = "Guardando trabajador...";
    try {
      const total = await savePersonal([...personal.values()]);
      status.textContent = `Guardado correctamente. Padrón: ${total.toLocaleString("en-US")} trabajadores.`;
      dniInput.value = "";
      nameInput.value = "";
      toast("Trabajador guardado en el maestro global");
    } catch (error) {
      status.textContent = "No se pudo guardar el trabajador.";
      toast(`No se guardó el trabajador: ${error.message || "error inesperado"}`);
    } finally {
      setControlsDisabled(!ready);
    }
  };

  (async () => {
    try {
      const response = await api({ accion: "getMaestro", nombre: "personal" });
      if (!response?.ok) throw new Error(response?.error || "El servidor no devolvió el maestro.");
      S.personal = normalizePersonalList(response.data);
      store.set(CK.PERS, S.personal);
      rebuildIndexes();
      updateCount();
      ready = true;
      status.textContent = `Maestro sincronizado · ${S.personal.length.toLocaleString("en-US")} trabajadores.`;
      setControlsDisabled(false);
    } catch (error) {
      status.textContent = "No se pudo cargar el maestro. No se habilitaron cambios para evitar sobrescribir datos.";
      toast(`Error al cargar el maestro de personal: ${error.message || "error inesperado"}`);
    }
  })();
}

function renderAdminMaestrosPanel(box) {
  if (!box || !isAdmin()) return;
  box.innerHTML = `
    <div class="card" style="padding:8px">
      <div style="font-weight:800;font-size:11.5px;margin-bottom:6px">Maestro de Labores (${S.labores.length})</div>
      <div class="m" style="font-size:10px;margin-bottom:6px">Registra el <b>código</b> y el <b>nombre</b>. Ambos son obligatorios y el código debe ser único.</div>
      <div class="row" style="flex-wrap:nowrap;margin-bottom:6px">
        <input id="mae-lab-cod" maxlength="20" placeholder="Código" style="width:82px;font-family:ui-monospace,monospace;font-weight:700" />
        <input id="mae-lab-nom" maxlength="150" placeholder="Nombre de la labor" style="flex:1;font-weight:700" />
        <button id="mae-lab-save" type="button" class="btn btn-xs">Guardar</button>
        <button id="mae-lab-cancel" type="button" class="btn btn-s btn-xs" style="display:none">Cancelar</button>
      </div>
      <div id="mae-lab-status" class="m" style="font-size:10px;margin-bottom:6px"></div>
      <div class="table-wrap"><table class="res-tbl">
        <thead><tr><th>Código</th><th>Nombre</th><th style="text-align:right">Acciones</th></tr></thead>
        <tbody id="mae-lab-list">
          ${S.labores.map(l => `<tr><td><b>${esc(l.codigo || l.código || "")}</b></td><td>${esc(l.nombre)}</td><td style="text-align:right"><button type="button" class="btn btn-s btn-xs" data-labedit="${esc(l.codigo || l.código || "")}">Editar</button> <button type="button" class="btn btn-d btn-xs" data-labdel="${esc(l.codigo || l.código || "")}">Eliminar</button></td></tr>`).join("")}
        </tbody>
      </table></div>
    </div>

    <div class="card" style="padding:8px">
      <div style="font-weight:800;font-size:11.5px;margin-bottom:6px">Maestro de Ciclos (Carga Masiva Excel)</div>
      <div class="m" style="font-size:10px;margin-bottom:6px">Columnas: <b>Zona | Fundo | Módulo | Variedad | Área | Ciclo</b> (${S.M.ciclos.length} registros)</div>
      <label class="excel-drop" style="padding:8px;margin-bottom:6px">
        <input type="file" id="mae-cic-xls" accept=".xlsx,.xls,.csv" style="display:none" />
        <span style="font-weight:800;font-size:11px;color:var(--pri)">📂 Subir Excel de Ciclos</span>
      </label>
    </div>

    <div class="card" style="padding:8px">
      <div style="font-weight:800;font-size:11.5px;margin-bottom:6px">Maestro de Formatos (${S.M.formatos.length})</div>
      <div class="row" style="flex-wrap:nowrap;margin-bottom:6px">
        <input id="mae-fmt-in" placeholder="Nuevo formato (ej. Bulk)" style="flex:1" />
        <button id="mae-fmt-add" type="button" class="btn btn-xs">+</button>
      </div>
      <div class="chips-box" id="mae-fmt-list">
        ${S.M.formatos.map((f, i) => `<span class="sel-chip on">${esc(f)} <b data-delfmt="${i}" style="margin-left:3px;color:var(--dng)">✕</b></span>`).join("")}
      </div>
    </div>

    <div class="card" style="padding:8px">
      <div style="font-weight:800;font-size:11.5px;margin-bottom:6px">Maestro de Destinos (${S.M.destinos.length})</div>
      <div class="row" style="flex-wrap:nowrap;margin-bottom:6px">
        <input id="mae-dst-in" placeholder="Nuevo destino (ej. USA)" style="flex:1" />
        <button id="mae-dst-add" type="button" class="btn btn-xs">+</button>
      </div>
      <div class="chips-box" id="mae-dst-list">
        ${S.M.destinos.map((d, i) => `<span class="sel-chip on">${esc(d)} <b data-deldst="${i}" style="margin-left:3px;color:var(--dng)">✕</b></span>`).join("")}
      </div>
    </div>
  `;

  let editingLaborCode = null;
  const laborStatus = $("mae-lab-status");
  const laborCodeInput = $("mae-lab-cod");
  const laborNameInput = $("mae-lab-nom");

  const reloadLabores = async () => {
    const response = await api({ accion: "getMaestro", nombre: "labores" });
    if (response?.ok) {
      S.labores = normalizeLaborList(response.data);
      store.set(CK.LAB, S.labores);
      rebuildIndexes();
      renderAdminMaestrosPanel(box);
    }
  };

  $("mae-lab-save").onclick = async () => {
    const codigo = String(laborCodeInput.value || "").trim();
    const nombre = String(laborNameInput.value || "").trim();
    if (!codigo) return toast("Ingresa el código de la labor");
    if (!nombre) return toast("Ingresa el nombre de la labor");
    if (codigo.length > 20 || nombre.length > 150) return toast("Código o nombre demasiado largo");
    $("mae-lab-save").disabled = true;
    try {
      const response = editingLaborCode
        ? await api({ accion: "actualizarLabor", codigoActual: editingLaborCode, codigoNuevo: codigo, codigo, nombre })
        : await api({ accion: "crearLabor", codigo, nombre });
      if (!response?.ok) throw new Error(response?.error || "No se pudo guardar la labor");
      laborStatus.textContent = editingLaborCode ? "Labor actualizada." : "Labor registrada.";
      toast(editingLaborCode ? "Labor actualizada" : "Labor registrada");
      await reloadLabores();
    } catch (error) {
      laborStatus.textContent = error.message || "No se pudo guardar la labor";
      toast(laborStatus.textContent);
    } finally {
      $("mae-lab-save").disabled = false;
    }
  };

  $("mae-lab-list").onclick = async e => {
    const editButton = e.target.closest("[data-labedit]");
    const deleteButton = e.target.closest("[data-labdel]");
    if (editButton) {
      const code = editButton.dataset.labedit;
      const labor = S.labores.find(l => String(l.codigo || l.código || "") === code);
      if (!labor) return;
      editingLaborCode = code;
      laborCodeInput.value = code;
      laborNameInput.value = labor.nombre;
      $("mae-lab-cancel").style.display = "";
      laborStatus.textContent = `Editando la labor ${code}`;
    }
    if (deleteButton) {
      const code = deleteButton.dataset.labdel;
      if (!(await confirmar("Eliminar labor", `¿Eliminar la labor ${code}?`))) return;
      try {
        const response = await api({ accion: "eliminarLabor", codigo: code });
        if (!response?.ok) throw new Error(response?.error || "No se pudo eliminar la labor");
        toast("Labor eliminada");
        await reloadLabores();
      } catch (error) {
        toast(error.message || "No se pudo eliminar la labor");
      }
    }
  };

  $("mae-lab-cancel").onclick = () => {
    editingLaborCode = null;
    laborCodeInput.value = "";
    laborNameInput.value = "";
    $("mae-lab-cancel").style.display = "none";
    laborStatus.textContent = "";
  };

  $("mae-cic-xls").onchange = async e => {
    const file = e.target.files?.[0];
    if (!file || typeof XLSX === "undefined") return;
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
    const parsed = [];
    rows.forEach(r => {
      const keys = Object.keys(r);
      const getCol = pat => {
        const k = keys.find(x => pat.test(normH(x)));
        return k ? String(r[k] ?? "").trim() : "";
      };
      const zona = getCol(/ZONA/);
      const fundo = getCol(/FUNDO/);
      const modulo = getCol(/MODULO/);
      const variedad = getCol(/VARIEDAD/);
      const area = toNum(getCol(/AREA|HA/));
      const ciclo = getCol(/CICLO/);
      if (fundo && ciclo) {
        parsed.push({ zona, fundo, modulo, variedad, area, ciclo });
      }
    });
    if (!parsed.length) return toast("No se detectaron columnas válidas (Fundo, Módulo, Variedad, Ciclo)");
    S.M.ciclos = parsed;
    store.set(CK.MAE + "ciclos", parsed);
    await api({ accion: "cargarMaestro", nombre: "ciclos", archivo: BD_FILES.ciclos, reemplazar: true, data: parsed });
    toast(`${parsed.length} ciclos cargados en el servidor`);
    renderAdminMaestrosPanel(box);
  };

  $("mae-fmt-add").onclick = async () => {
    const val = String($("mae-fmt-in").value || "").trim();
    if (!val) return;
    S.M.formatos = uniq([...S.M.formatos, val]);
    store.set(CK.MAE + "formatos", S.M.formatos);
    await api({ accion: "cargarMaestro", nombre: "formatos", archivo: BD_FILES.formatos, reemplazar: true, data: S.M.formatos });
    toast("Formato guardado en el servidor");
    renderAdminMaestrosPanel(box);
  };

  $("mae-fmt-list").onclick = async e => {
    const b = e.target.closest("[data-delfmt]");
    if (!b) return;
    S.M.formatos.splice(Number(b.dataset.delfmt), 1);
    store.set(CK.MAE + "formatos", S.M.formatos);
    await api({ accion: "cargarMaestro", nombre: "formatos", archivo: BD_FILES.formatos, reemplazar: true, data: S.M.formatos });
    renderAdminMaestrosPanel(box);
  };

  $("mae-dst-add").onclick = async () => {
    const val = String($("mae-dst-in").value || "").trim();
    if (!val) return;
    S.M.destinos = uniq([...S.M.destinos, val]);
    store.set(CK.MAE + "destinos", S.M.destinos);
    await api({ accion: "cargarMaestro", nombre: "destinos", archivo: BD_FILES.destinos, reemplazar: true, data: S.M.destinos });
    toast("Destino guardado en el servidor");
    renderAdminMaestrosPanel(box);
  };

  $("mae-dst-list").onclick = async e => {
    const b = e.target.closest("[data-deldst]");
    if (!b) return;
    S.M.destinos.splice(Number(b.dataset.deldst), 1);
    store.set(CK.MAE + "destinos", S.M.destinos);
    await api({ accion: "cargarMaestro", nombre: "destinos", archivo: BD_FILES.destinos, reemplazar: true, data: S.M.destinos });
    renderAdminMaestrosPanel(box);
  };
}

function renderAdminUsersPanel(box) {
  if (!box || !isAdmin()) return;
  const allZonas = (S.zonasFundos || []).map(z => z.zona);
  const allFundos = uniq((S.zonasFundos || []).flatMap(z => z.fundos || []));
  let selZonas = new Set(["TODAS"]);
  let selFundos = new Set(["TODOS"]);
  let editingId = null;

  const paintUserForm = (editUser = null) => {
    if (editUser) {
      editingId = editUser.id;
      const uz = parseList(editUser.zonas?.length ? editUser.zonas : editUser.zona);
      const uf = parseList(editUser.fundos?.length ? editUser.fundos : editUser.fundo);
      selZonas = new Set(uz.length ? uz : ["TODAS"]);
      selFundos = new Set(uf.length ? uf : ["TODOS"]);
    }

    const curRol = editUser ? editUser.rol : ($("u-rol")?.value || "supervisor");
    const curNom = editUser ? editUser.nombre : ($("u-nom")?.value || "");
    const isEditing = Boolean(editingId);

    const zChips = ["TODAS", ...allZonas].map(z => {
      const on = [...selZonas].some(x => normK(x) === normK(z));
      return `<span class="sel-chip ${on ? "on" : ""}" data-uzchip="${esc(z)}">${z === "TODAS" ? "Todas las Zonas" : esc(z)}</span>`;
    }).join("");

    const fChips = ["TODOS", ...allFundos].map(f => {
      const on = [...selFundos].some(x => normK(x) === normK(f));
      return `<span class="sel-chip ${on ? "on" : ""}" data-ufchip="${esc(f)}">${f === "TODOS" ? "Todos los Fundos" : esc(f)}</span>`;
    }).join("");

    box.innerHTML = `
      <div class="card" style="padding:8px">
        <div class="row sp" style="margin-bottom:6px">
          <div style="font-weight:800;font-size:11.5px">${isEditing ? `Editando Usuario #${esc(editingId)}` : "Nuevo Usuario"}</div>
          ${isEditing ? `<button id="u-cancel-edit" type="button" class="btn btn-s btn-xs">Cancelar</button>` : ""}
        </div>
        <div class="row" style="margin-bottom:5px">
          <input id="u-pin" type="password" placeholder="${isEditing ? "Nuevo PIN (opcional)" : "PIN (4-8 dígitos)"}" inputmode="numeric" maxlength="8" value="" style="width:135px" autocomplete="new-password" />
          <select id="u-rol" style="flex:1">
            <option value="supervisor" ${curRol === "supervisor" ? "selected" : ""}>Supervisor</option>
            <option value="auxiliar" ${curRol === "auxiliar" ? "selected" : ""}>Auxiliar</option>
            <option value="admin" ${curRol === "admin" ? "selected" : ""}>ADMI</option>
          </select>
        </div>
        <input id="u-nom" placeholder="Nombre completo" value="${esc(curNom)}" style="margin-bottom:6px" />

        <div class="m" style="font-size:10px;font-weight:700;margin-bottom:3px">Zonas asignadas:</div>
        <div class="chips-box" id="u-zon-chips" style="margin-bottom:6px">${zChips}</div>

        <div class="m" style="font-size:10px;font-weight:700;margin-bottom:3px">Fundos asignados:</div>
        <div class="chips-box" id="u-fun-chips" style="margin-bottom:7px">${fChips}</div>

        <button id="u-save" type="button" class="btn btn-xs" style="width:100%">${isEditing ? "Actualizar Usuario" : "Crear Usuario"}</button>
      </div>
      <div style="max-height:220px;overflow-y:auto">
        ${(S.users || []).map(u => `
          <div class="folder-item" style="padding:6px 8px">
            <div style="min-width:0;flex:1;cursor:pointer" data-uedit="${esc(u.id)}" title="Toca para editar">
              <div style="font-weight:800;font-size:11px">${esc(u.nombre)} <span class="badge b-new">${esc(u.rol)}</span></div>
              <div class="m" style="font-size:10px">Z: ${esc(u.zona || "—")} · F: ${esc(u.fundo || "—")}</div>
            </div>
            <div class="row" style="gap:4px">
              <button type="button" class="btn btn-s btn-xs" data-uedit="${esc(u.id)}">✎</button>
              ${u.rol !== "admin" ? `<button type="button" class="btn btn-d btn-xs" data-udel="${esc(u.id)}">✕</button>` : ""}
            </div>
          </div>
        `).join("")}
      </div>
    `;
  };

  box.onclick = async e => {
    if (e.target.closest("#u-cancel-edit")) {
      editingId = null;
      selZonas = new Set(["TODAS"]);
      selFundos = new Set(["TODOS"]);
      paintUserForm({ id: null, nombre: "", rol: "supervisor", zonas: ["TODAS"], fundos: ["TODOS"] });
      editingId = null;
      return;
    }

    const zc = e.target.closest("[data-uzchip]");
    if (zc) {
      const val = zc.dataset.uzchip;
      if (normK(val) === "TODAS") selZonas = new Set(["TODAS"]);
      else {
        selZonas.delete("TODAS");
        const existing = [...selZonas].find(x => normK(x) === normK(val));
        if (existing) selZonas.delete(existing);
        else selZonas.add(val);
        if (!selZonas.size) selZonas.add("TODAS");
      }
      paintUserForm();
      return;
    }

    const fc = e.target.closest("[data-ufchip]");
    if (fc) {
      const val = fc.dataset.ufchip;
      if (normK(val) === "TODOS") selFundos = new Set(["TODOS"]);
      else {
        selFundos.delete("TODOS");
        const existing = [...selFundos].find(x => normK(x) === normK(val));
        if (existing) selFundos.delete(existing);
        else selFundos.add(val);
        if (!selFundos.size) selFundos.add("TODOS");
      }
      paintUserForm();
      return;
    }

    const edBtn = e.target.closest("[data-uedit]");
    if (edBtn) {
      const uObj = (S.users || []).find(u => String(u.id) === String(edBtn.dataset.uedit));
      if (uObj) paintUserForm(uObj);
      return;
    }

    if (e.target.closest("#u-save")) {
      const pin = String($("u-pin").value || "").trim();
      const nombre = String($("u-nom").value || "").trim();
      const rol = $("u-rol").value;
      const zonasArr = [...selZonas];
      const fundosArr = [...selFundos];
      if (!nombre) return toast("Ingresa el nombre completo");
      if (!editingId && pin.length < 4) return toast("Ingresa un PIN de 4 a 8 dígitos");

      $("u-save").disabled = true;
      const r = editingId
        ? await api({ accion: "actualizarUsuario", id: editingId, pin, nombre, rol, zonas: zonasArr, fundos: fundosArr })
        : await api({ accion: "crearUsuario", pin, nombre, rol, zonas: zonasArr, fundos: fundosArr });
      $("u-save").disabled = false;

      if (!r?.ok) return toast(r?.error || "Error al guardar usuario");
      await refrescarUsuariosTiempoReal(true);
      toast(editingId ? "Usuario actualizado" : "Usuario creado");
      editingId = null;
      selZonas = new Set(["TODAS"]);
      selFundos = new Set(["TODOS"]);
      paintUserForm({ id: null, nombre: "", rol: "supervisor", zonas: ["TODAS"], fundos: ["TODOS"] });
      editingId = null;
      return;
    }

    const b = e.target.closest("[data-udel]");
    if (b) {
      const targetId = b.dataset.udel;
      if (!(await confirmar("Eliminar usuario", "¿Eliminar este usuario del sistema?"))) return;
      const r = await api({ accion: "eliminarUsuario", id: targetId });
      if (!r?.ok) return toast(r?.error || "No se pudo eliminar");
      await refrescarUsuariosTiempoReal(true);
      toast("Usuario eliminado");
      paintUserForm({ id: null, nombre: "", rol: "supervisor", zonas: ["TODAS"], fundos: ["TODOS"] });
      editingId = null;
    }
  };

  paintUserForm();
}

// =========================================================================
// SHELL PRINCIPAL Y NAVEGACIÓN DE PESTAÑAS
// =========================================================================
function getAvailableTabs() {
  const list = [];
  if (canDash()) list.push({ id: "dashboard", label: "Dashboard" });
  if (!isAux()) {
    ALL_REPORT_TABS.forEach(t => list.push(t));
  }
  if (canCons()) list.push({ id: "resumen", label: "Consolidados" });
  if (canEditAdmin()) list.push({ id: "editar_admin", label: "Editar" });
  return list;
}

function activateTab(tabId) {
  const tabs = getAvailableTabs();
  if (!tabs.some(t => t.id === tabId)) {
    tabId = tabs[0]?.id || "tareo";
  }
  S.activeTab = tabId;
  S.token++;

  document.querySelectorAll("[data-tab]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });
  document.querySelectorAll(".tab-pane").forEach(p => {
    p.classList.toggle("active-pane", p.id === `pane-${tabId}`);
  });

  const tk = S.token;
  if (tabId === "dashboard") renderDashboard(tk, false, false);
  else if (tabId === "tareo") renderTareo(tk);
  else if (tabId === "asistencia") renderAsistencia(tk);
  else if (["ajuste", "proyeccion", "kg_final"].includes(tabId)) renderRepIngreso(tabId);
  else if (tabId === "resumen") renderConsolidados(tk, false);
  else if (tabId === "editar_admin") renderEditarAdmin(tk);
}

function renderShell() {
  const isPcMode = !isMobileOrAndroidDevice();
  document.body.classList.toggle("is-desktop", isPcMode);
  const tabs = getAvailableTabs();
  if (!tabs.some(t => t.id === S.activeTab)) {
    S.activeTab = tabs[0]?.id || "tareo";
  }

  const roleLabel = isAdmin() ? "ADMI" : (isAux() ? "AUXILIAR" : "SUPERVISOR");
  const scopeTxt = isAdmin() ? "Todas las zonas y fundos" : (S.fundo || S.zona || "Sin alcance");

  $("app").innerHTML = `
    ${isPcMode ? `
      <aside class="pc-rail">
        <div class="pc-brand">
          <span class="dot"></span>
          <span>Reportes Cosecha</span>
        </div>
        <nav class="pc-nav">
          ${tabs.map(t => `<button type="button" data-tab="${t.id}" class="${t.id === S.activeTab ? "active" : ""}"><span>${esc(t.label)}</span><span>›</span></button>`).join("")}
        </nav>
        <div class="pc-rail-foot">
          <div><b>${esc(S.nombre)}</b></div>
          <div>${roleLabel} · Sesión JWT</div>
        </div>
      </aside>
    ` : ""}

    <div class="wrap">
      <div class="card user-bar">
        <div class="user-info">
          <div class="user-title">
            <span>${esc(S.nombre)}</span>
            <span class="badge b-role">${roleLabel}</span>
          </div>
          <div class="user-sub">${esc(scopeTxt)}</div>
        </div>
        <div class="icon-bar">
          <button id="sh-ref" type="button" class="icon-btn inf" title="Sincronizar">${SVG.refresh}</button>
          <button id="sh-menu" type="button" class="icon-btn" title="Menú">${SVG.menu}</button>
          <button id="sh-out" type="button" class="icon-btn dng" title="Cerrar sesión">${SVG.logout}</button>
        </div>
      </div>

      <div class="tabs" id="m-tabs">
        ${tabs.map(t => `<button type="button" data-tab="${t.id}" class="${t.id === S.activeTab ? "active" : ""}">${esc(t.label)}</button>`).join("")}
      </div>

      ${tabs.map(t => `<div id="pane-${t.id}" class="tab-pane ${t.id === S.activeTab ? "active-pane" : ""}"></div>`).join("")}
    </div>
  `;

  document.querySelectorAll("[data-tab]").forEach(btn => {
    btn.onclick = () => activateTab(btn.dataset.tab);
  });

  $("sh-ref").onclick = async () => {
    $("sh-ref").disabled = true;
    toast("Actualizando datos...");
    await syncThirdPlaneDatabases();
    $("sh-ref").disabled = false;
    activateTab(S.activeTab);
  };

  $("sh-menu").onclick = openMenu;

  $("sh-out").onclick = () => {
    if (S.dash && S.dash.timer) { clearInterval(S.dash.timer); S.dash.timer = null; }
    clearDesktopSession();
    S.userId = null;
    S.nombre = "";
    renderLogin();
  };

  activateTab(S.activeTab);
}

// =========================================================================
// GESTIÓN DE SESIÓN JWT Y SINCRONIZACIÓN CON POSTGRESQL
// =========================================================================
function resetUserWorkspaceState() {
  S.token++;
  S.supMaestro = [];
  S.fijosMaestro = [];
  S.tareo = { fecha: hoyISO(), filas: [], estado: "NUEVO", dirty: false, hist: [], histOk: false, rapido: true, rapLabor: "" };
  S.asis = { fecha: hoyISO(), filas: [], estado: "NUEVO", dirty: false, clearedEmpty: false, hist: [], histOk: false, openIdx: 0 };
  S.res = { desde: hoyISO(), hasta: hoyISO(), rango: false, tipo: "tareos", data: [], counts: { tareos: 0, asistencia: 0, ajuste: 0, proyeccion: 0, kg_final: 0 }, preloading: false };
  S.editAdm = { fecha: hoyISO(), mod: "tareos", repList: [], repOpenKey: "", repDirty: {} };
  const prefs = getSavedDashChartPrefs();
  S.dash = {
    fecha: hoyISO(),
    fundoFilter: "",
    cache: {},
    timer: null,
    persChartType: prefs.persChartType,
    ajuChartType: prefs.ajuChartType,
    drillCargo: null,
    drillLabor: null,
    drillPersFecha: null
  };
  S.rep = {
    kg_final: { fecha: hoyISO(), filas: [], estado: "NUEVO", dirty: false, clearedEmpty: false, vista: "mio", vistaInit: false, cons: null, hist: [], histOk: false, openIdx: 0, jnMode: false },
    proyeccion: { fecha: isoManana(), filas: [], estado: "NUEVO", dirty: false, clearedEmpty: false, vista: "mio", vistaInit: false, cons: null, hist: [], histOk: false, openIdx: 0, jnMode: false },
    ajuste: { fecha: hoyISO(), filas: [], estado: "NUEVO", dirty: false, clearedEmpty: false, vista: "mio", vistaInit: false, cons: null, hist: [], histOk: false, openIdx: 0, jnMode: false }
  };
}

function rebuildIndexes() {
  S.personalMap = new Map();
  (S.personal || []).forEach(p => {
    const d = normDni(p.dni);
    if (!d) return;
    S.personalMap.set(d, p);
    if (d.length === 8 && d.startsWith("0")) S.personalMap.set(d.slice(1), p);
    if (d.length === 7) S.personalMap.set("0" + d, p);
  });
  S.laboresMap = new Map();
  (S.labores || []).forEach(l => {
    const n = normK(l.nombre);
    if (n) S.laboresMap.set(n, String(l.codigo || l.código || "").trim());
  });
}

function normalizeLaborList(raw) {
  const entries = Array.isArray(raw) ? raw : [];
  const labores = new Map();
  entries.forEach(item => {
    if (!item || typeof item !== "object") return;
    const codigo = String(item.codigo || item.código || "").trim();
    const nombre = String(item.nombre || "").replace(/\s+/g, " ").trim().toUpperCase();
    if (!codigo || !nombre || codigo.length > 20 || nombre.length > 150) return;
    labores.set(nombre, { codigo, nombre });
  });
  return [...labores.values()];
}

function normalizePersonalList(raw) {
  const entries = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object"
      ? Object.entries(raw).map(([dni, value]) => ({
        ...(value && typeof value === "object" ? value : { nombre: value }),
        dni: value && typeof value === "object" && value.dni ? value.dni : dni
      }))
      : [];
  const personal = new Map();
  entries.forEach(item => {
    if (!item || typeof item !== "object") return;
    let dni = normDni(item.dni ?? item.documento ?? "");
    if (dni.length === 7) dni = `0${dni}`;
    const nombre = String(item.nombre ?? item.nombres ?? "").replace(/\s+/g, " ").trim().toUpperCase();
    const estado = String(item.estado || "ACTIVO").trim().toUpperCase();
    if (dni.length !== 8 || !nombre || nombre.length > 180 || estado.length > 30) return;
    personal.set(dni, { dni, nombre, estado });
  });
  return [...personal.values()];
}

function normalizeUserEntry(u, prev = {}) {
  const id = u.id ?? prev.id ?? null;
  const zonas = parseList(u.zonas?.length ? u.zonas : (u.zona || prev.zona));
  const fundos = parseList(u.fundos?.length ? u.fundos : (u.fundo || prev.fundo));
  const rol = normRole(u.rol || u.perfil || prev.rol);
  const nombre = String(u.nombre || prev.nombre || "Usuario").trim();
  return {
    id, nombre, rol, perfil: rol,
    zona: rol === "admin" ? "TODAS" : zonas.join(", "),
    zonas: rol === "admin" ? ["TODAS"] : zonas,
    fundo: rol === "admin" ? "TODOS" : fundos.join(", "),
    fundos: rol === "admin" ? ["TODOS"] : fundos,
    activo: u.activo !== false
  };
}

function mergeUsers(list, replaceAll = false) {
  const prevMap = new Map();
  (S.users || []).forEach(u => {
    const k = u.id ? `id_${u.id}` : normK(u.nombre);
    if (k) prevMap.set(k, u);
  });
  const m = replaceAll ? new Map() : new Map(prevMap);
  (list || []).forEach(u => {
    if (!u || !u.nombre) return;
    const k = u.id ? `id_${u.id}` : normK(u.nombre);
    m.set(k, normalizeUserEntry(u, prevMap.get(k) || {}));
  });
  S.users = [...m.values()];
  store.set(CK.USR, S.users);
}

function hydrateCache() {
  const p = store.get(CK.PERS, null);
  S.personal = Array.isArray(p) && p.length ? p : [];
  const l = store.get(CK.LAB, null);
  S.labores = Array.isArray(l) && l.length ? l : DEFAULT_LAB.map(x => ({ ...x }));
  const z = store.get(CK.ZF, null);
  S.zonasFundos = Array.isArray(z) && z.length ? z : DEFAULT_ZF.map(x => ({ zona: x.zona, fundos: [...x.fundos] }));
  const u = store.get(CK.USR, null);
  S.users = Array.isArray(u) && u.length ? u.map(x => normalizeUserEntry(x)) : [];
  S.M.ciclos = store.get(CK.MAE + "ciclos", null) || DEMO_CICLOS.slice();
  S.M.formatos = store.get(CK.MAE + "formatos", null) || ["Granel", "Bulk", "Hand Packed", "Bulk/Granel"];
  S.M.destinos = store.get(CK.MAE + "destinos", null) || ["USA", "EU", "EU/USA"];
  rebuildIndexes();
}

function getScope() {
  const allF = uniq([...(S.zonasFundos || []).flatMap(z => z.fundos || []), ...(S.M.ciclos || []).map(c => c.fundo)].filter(Boolean));
  if (isAdmin()) return { zonas: ["TODAS"], fundos: allF };
  const zonas = (S.zonas?.length ? S.zonas : parseList(S.zona)).filter(z => normK(z) !== "TODAS");
  const rawFundos = S.fundos?.length ? S.fundos : parseList(S.fundo);
  const hasTodosFundos = rawFundos.some(f => normK(f) === "TODOS");
  let fundos = rawFundos.filter(f => normK(f) !== "TODOS");
  if (hasTodosFundos && !fundos.length) {
    fundos = zonas.length ? getFundosByZonas(zonas) : allF;
  } else if (!fundos.length && zonas.length) {
    fundos = getFundosByZonas(zonas);
  }
  return { zonas, fundos };
}

function getGlobalDashboardFundos() {
  return uniq([...(S.zonasFundos || []).flatMap(z => z.fundos || []), ...(S.M.ciclos || []).map(c => c.fundo)].filter(Boolean));
}

function getFundosByZonas(zonas) {
  const zk = new Set((zonas || []).map(normK));
  const out = [];
  (S.zonasFundos || []).forEach(z => { if (zk.has(normK(z.zona))) out.push(...(z.fundos || [])); });
  (S.M.ciclos || []).forEach(c => { if (zk.has(normK(c.zona))) out.push(c.fundo); });
  return uniq(out.filter(Boolean));
}

function inScope(rec) {
  if (isAdmin()) return true;
  const sc = getScope();
  if (sc.zonas.some(z => normK(z) === "TODAS")) return true;
  const rf = fundoKey(rec.fundo || "");
  const rz = normK(rec.zona || "");
  const allRecFundos = parseList(rec.fundo).filter(f => normK(f) !== "TODOS");
  const allRecZonas = parseList(rec.zona).filter(z => normK(z) !== "TODAS");

  if (sc.fundos.length && allRecFundos.length) {
    return allRecFundos.some(f => sc.fundos.some(sf => fundoKey(sf) === fundoKey(f)));
  }
  if (sc.zonas.length) {
    if (allRecZonas.length && allRecZonas.some(z => sc.zonas.some(sz => normK(sz) === normK(z)))) return true;
    if (allRecFundos.length) {
      const allowedByZ = getFundosByZonas(sc.zonas);
      return allRecFundos.some(f => allowedByZ.some(af => fundoKey(af) === fundoKey(f)));
    }
    if (rz && sc.zonas.some(z => normK(z) === rz)) return true;
    if (rf) return getFundosByZonas(sc.zonas).some(f => fundoKey(f) === rf);
    return false;
  }
  return true;
}

function setSync(txt, warn = false) {
  if ($("sync-ind")) $("sync-ind").textContent = txt;
  if ($("sync-dot")) $("sync-dot").className = warn ? "dot warn" : "dot";
}

async function refrescarUsuariosTiempoReal(silencioso = false) {
  if (!getToken() || !isAdmin()) return S.users;
  const rList = await api({ accion: "listarUsuarios" });
  const arr = Array.isArray(rList?.usuarios) ? rList.usuarios : (Array.isArray(rList?.data) ? rList.data : null);
  if (Array.isArray(arr)) {
    mergeUsers(arr, true);
    if (!silencioso) toast(`${S.users.length} usuarios actualizados`);
  }
  return S.users;
}

function refreshActiveTabAfterMasterSync(uidSnap) {
  if (getUserKey() !== uidSnap) return;
  if (S.activeTab === "tareo" && !S.tareo.dirty) {
    S.tareo.filas.forEach(r => { if (normDni(r.dni) && S.personal.length) evalFilaTareoContrato(r); });
    renderTareo(++S.token);
  } else if (S.activeTab === "asistencia" && !S.asis.dirty) {
    renderAsistencia(++S.token);
  } else if (["ajuste", "proyeccion", "kg_final"].includes(S.activeTab) && !S.rep[S.activeTab]?.dirty) {
    const tp = S.activeTab;
    S.rep[tp].filas.forEach(r => { r.ciclo = repCiclo(r.fundo, r.modulo, r.variedad); });
    renderRepIngreso(tp);
  }
}

async function syncThirdPlaneDatabases() {
  if (!getToken()) return;
  const uidSnap = getUserKey();
  const rInit = await api({ accion: "getDatosIniciales" });
  if (!rInit?.ok || getUserKey() !== uidSnap) return;

  if (rInit.personal !== undefined && rInit.personal !== null) {
    S.personal = normalizePersonalList(rInit.personal);
    store.set(CK.PERS, S.personal);
  }
  if (Array.isArray(rInit.labores)) { S.labores = normalizeLaborList(rInit.labores); store.set(CK.LAB, S.labores); }
  if (Array.isArray(rInit.zonasFundos)) { S.zonasFundos = rInit.zonasFundos; store.set(CK.ZF, S.zonasFundos); }
  if (Array.isArray(rInit.ciclos)) { S.M.ciclos = rInit.ciclos; store.set(CK.MAE + "ciclos", S.M.ciclos); }
  if (Array.isArray(rInit.formatos)) { S.M.formatos = rInit.formatos; store.set(CK.MAE + "formatos", S.M.formatos); }
  if (Array.isArray(rInit.destinos)) { S.M.destinos = rInit.destinos; store.set(CK.MAE + "destinos", S.M.destinos); }

  if (Array.isArray(rInit.supervisores)) {
    S.supMaestro = normSupList(rInit.supervisores);
    store.set(supCacheKey(uidSnap), { data: S.supMaestro, ts: Date.now() });
  }
  if (Array.isArray(rInit.personalFijo)) {
    S.fijosMaestro = normFijosList(rInit.personalFijo);
    store.set(fijosCacheKey(uidSnap), { data: S.fijosMaestro, ts: Date.now() });
  }

  if (isAdmin()) {
    await refrescarUsuariosTiempoReal(true);
  }

  rebuildIndexes();
  if (getUserKey() === uidSnap) {
    setSync(`Conectado · ${S.nombre}`, false);
    refreshActiveTabAfterMasterSync(uidSnap);
  }
}

function launchMasterSyncImmediate(uidSnap) {
  if (getUserKey() !== uidSnap) return;
  if (S.dash && S.dash.timer) { clearInterval(S.dash.timer); S.dash.timer = null; }
  setTimeout(() => {
    if (getUserKey() === uidSnap) {
      flushPendingReports();
      syncThirdPlaneDatabases();
    }
  }, 150);
  S.dash.timer = setInterval(() => {
    if (getUserKey() !== uidSnap || !getToken()) {
      clearInterval(S.dash.timer);
      S.dash.timer = null;
      return;
    }
    flushPendingReports();
    syncThirdPlaneDatabases();
    if (S.activeTab === "dashboard" && canDash()) {
      renderDashboard(S.token, true, true);
    }
  }, 20000);
}

function applyUser(u) {
  resetUserWorkspaceState();
  const normU = normalizeUserEntry(u);
  S.userId = normU.id;
  S.nombre = normU.nombre;
  S.rol = normU.rol;
  S.zonas = isAdmin() ? ["TODAS"] : normU.zonas;
  S.zona = isAdmin() ? "TODAS" : normU.zona;
  S.fundos = isAdmin() ? ["TODOS"] : normU.fundos;
  S.fundo = isAdmin() ? "TODOS" : normU.fundo;
  S.reportesPermitidos = isAux() ? [] : ALL_REPORT_TABS.map(t => t.id);
  const uid = getUserKey();
  loadSupMaestroCache(uid);
  loadFijosMaestroCache(uid);
  saveDesktopSession(normU);
  S.activeTab = canDash() ? "dashboard" : "tareo";
}

async function doLogin(rawPin) {
  const pin = String(rawPin || "").trim();
  if (pin.length < 4) return toast("Ingresa un PIN válido (4 a 8 dígitos)");

  const btn = $("btn-login");
  if (btn) { btn.disabled = true; btn.textContent = "Validando..."; }
  const r = await api({ accion: "login", pin });
  if (btn) { btn.disabled = false; btn.textContent = "Entrar"; }

  if (!r?.ok || !r.usuario) {
    return toast(r?.error || "PIN incorrecto o usuario inactivo");
  }

  applyUser(r.usuario);
  renderShell();
  if (!S.demo) launchMasterSyncImmediate(getUserKey());
}

function renderLogin() {
  closeMenu();
  const isPcMode = !isMobileOrAndroidDevice();
  document.body.classList.toggle("is-desktop", isPcMode);
  $("app").innerHTML = `
    <div class="login-wrap">
      <div class="card login-card">
        <div style="font-weight:800;font-size:16px;margin-bottom:2px">Reportes · AgroBerries</div>
        <div class="m" style="margin-bottom:12px">Ingresa tu PIN personal</div>
        <div class="login-row">
          <input id="pin-in" type="password" inputmode="numeric" maxlength="8" placeholder="••••" autocomplete="off" />
          <button id="btn-login" type="button" class="btn">Entrar</button>
        </div>
        <div class="keypad" id="pin-pad">
          ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"].map(k => `<button type="button" data-k="${k}">${k}</button>`).join("")}
        </div>
        <div class="m" style="margin-top:11px;font-size:10.5px">${S.demo ? "Demo local · Admin: 0000 | Supervisor: 0105 | Auxiliar: 0505" : "Autenticación segura JWT · Uso estrictamente personal"}</div>
      </div>
    </div>
  `;
  const inp = $("pin-in");
  $("btn-login").onclick = () => doLogin(inp.value);
  inp.onkeydown = e => { if (e.key === "Enter") doLogin(inp.value); };
  $("pin-pad").onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    const k = b.dataset.k;
    if (k === "⌫") inp.value = inp.value.slice(0, -1);
    else if (k === "OK") doLogin(inp.value);
    else if (inp.value.length < 8) {
      inp.value += k;
    }
  };
}

// =========================================================================
// MOTOR DE CONSULTA PARA CONSOLIDADOS Y DASHBOARD (POSTGRESQL)
// =========================================================================
function hasValidRecRows(item, tipoKey) {
  if (!item || !Array.isArray(item.filas) || !item.filas.length) return false;
  if (tipoKey === "tareos") return item.filas.some(f => normDni(f.dni));
  if (tipoKey === "asistencia") return item.filas.some(f => totAsis(f) > 0 || String(f.supervisor || "").trim());
  return item.filas.some(f => toNum(f.ha) > 0 || toNum(f.jornales) > 0 || toNum(f.kilos) > 0 || toNum(f.kgHa) > 0);
}

function purgeSharedRecordCache(tipoKey, fechaIso) {
  const dashKeyMap = { tareos: "tar", asistencia: "asis", ajuste: "aju", proyeccion: "proy", kg_final: "kgf" };
  const dKey = dashKeyMap[tipoKey];
  if (dKey && S.dash && S.dash.cache) {
    Object.values(S.dash.cache).forEach(pack => {
      if (pack && Array.isArray(pack[dKey])) pack[dKey] = pack[dKey].filter(it => it && String(it.fecha || "") !== String(fechaIso || ""));
    });
  }
}

function collectSharedCachedRecords(tipoKey, d1, d2) {
  const map = new Map();
  const dashKeyMap = { tareos: "tar", asistencia: "asis", ajuste: "aju", proyeccion: "proy", kg_final: "kgf" };
  const dKey = dashKeyMap[tipoKey];
  if (dKey && S.dash && S.dash.cache) {
    Object.values(S.dash.cache).forEach(pack => {
      if (pack && Array.isArray(pack[dKey])) {
        pack[dKey].forEach(item => {
          if (item && item.fecha >= d1 && item.fecha <= d2 && hasValidRecRows(item, tipoKey)) {
            map.set(`${item.fecha}_${String(item.usuarioId || item.usuario || "").trim()}`, item);
          }
        });
      }
    });
  }
  return [...map.values()];
}

async function fetchTurboRecords(tipoKey, d1, d2, onProgress = null) {
  if (!getToken()) return [];
  const isConsTipo = tipoKey === "tareos" || tipoKey === "asistencia";
  const payload = isConsTipo
    ? { accion: "listarConsolidado", tipo: tipoKey, desde: d1, hasta: d2 }
    : { accion: "listarReportes", tipo: tipoKey, desde: d1, hasta: d2 };

  const r = await api(payload);
  const arr = (r?.ok && Array.isArray(r.data)) ? r.data.filter(it => hasValidRecRows(it, tipoKey)) : [];
  if (typeof onProgress === "function") onProgress(arr);
  return arr;
}

function renderConsolidados(tk, fromPrefetch = false) {
  const pane = $("pane-resumen");
  if (!pane || !canCons()) return;
  const rs = S.res;
  const isRepTipo = ["ajuste", "proyeccion", "kg_final"].includes(rs.tipo);
  const isRango = Boolean(rs.rango);
  if (!isRango) rs.hasta = rs.desde;

  pane.innerHTML = `
    <div class="card">
      <div class="row sp" style="margin-bottom:6px">
        <div style="font-weight:800;font-size:13px">Consolidados Globales (${isAdmin() ? "ADMI" : "Auxiliar"})</div>
        <span class="badge b-env">${esc(isAdmin() ? "Todas las zonas y fundos" : (S.zona || "Alcance asignado"))}</span>
      </div>
      <div class="row" style="margin-bottom:6px">
        <input type="date" id="res-d1" value="${rs.desde}" title="${isRango ? "Fecha inicio" : "Fecha"}" />
        ${isRango ? `<input type="date" id="res-d2" value="${rs.hasta}" title="Fecha fin" />` : ""}
        <button id="res-rng" type="button" class="btn ${isRango ? "" : "btn-s"} btn-xs" style="padding:6px 9px">${isRango ? "1 día" : "Rango"}</button>
        <select id="res-tp" style="flex:1;min-width:120px">
          <option value="tareos" ${rs.tipo === "tareos" ? "selected" : ""}>Tareos</option>
          <option value="asistencia" ${rs.tipo === "asistencia" ? "selected" : ""}>Asistencia</option>
          <option value="ajuste" ${rs.tipo === "ajuste" ? "selected" : ""}>Ajuste</option>
          <option value="proyeccion" ${rs.tipo === "proyeccion" ? "selected" : ""}>Proyección</option>
          <option value="kg_final" ${rs.tipo === "kg_final" ? "selected" : ""}>Kg Final</option>
        </select>
      </div>
      <div class="row">
        <button id="res-all" type="button" class="btn" style="flex:1">Actualizar</button>
        <button id="res-xls" type="button" class="btn btn-inf">Excel</button>
        ${rs.tipo === "tareos" ? `<button id="res-sap" type="button" class="btn">SAP</button>` : ""}
        ${isRepTipo ? `<button id="res-img" type="button" class="icon-btn inf" title="Generar imagen" aria-label="Imagen" style="width:32px;height:32px;border-radius:8px">${SVG.image}</button>` : ""}
      </div>
      <div id="res-st" class="m" style="margin-top:6px"></div>
    </div>
    <div id="res-out"></div>
  `;

  const paint = () => {
    const out = $("res-out");
    if (!out) return;
    const recs = (rs.data || []).filter(r => inScope(r) && hasValidRecRows(r, rs.tipo));
    const fTag = rs.desde === rs.hasta ? fmtDMY(rs.desde) : `${fmtDMY(rs.desde)} al ${fmtDMY(rs.hasta)}`;

    if (rs.tipo === "tareos") {
      const rows = [];
      recs.forEach(r => (r.filas || []).forEach(f => {
        if (normDni(f.dni)) rows.push({ fecha: r.fecha, usr: r.usuario, fundo: r.fundo, ...f });
      }));
      const dnis = new Set(rows.map(x => normDni(x.dni)));
      const hrs = rows.reduce((s, x) => s + toNum(x.horas), 0);
      out.innerHTML = `
        <div class="kpis kpis-4">
          <div class="kpi"><span class="m">Registros</span><b>${recs.length}</b></div>
          <div class="kpi"><span class="m">Filas</span><b>${rows.length}</b></div>
          <div class="kpi"><span class="m">Trabajadores Únicos</span><b>${dnis.size}</b></div>
          <div class="kpi"><span class="m">Total Horas</span><b>${hrs.toFixed(1).replace(/\.0$/, "")}</b></div>
        </div>
        <div class="card"><div class="table-wrap"><table class="res-tbl">
          <thead><tr><th>Fecha</th><th>Cód.</th><th>DNI</th><th>Nombres</th><th>Labor</th><th>Horas</th><th>Fundo</th><th>Usuario</th></tr></thead>
          <tbody>${rows.length ? rows.map(r => `<tr><td>${fmtDMY(r.fecha)}</td><td><b>${esc(r.codigo)}</b></td><td>${esc(r.dni)}</td><td>${esc(r.nombre)}</td><td>${esc(r.labor)}</td><td><b>${esc(r.horas)}</b></td><td>${esc(r.fundo)}</td><td>${esc(r.usr)}</td></tr>`).join("") : `<tr><td colspan="8" class="m" style="text-align:center;padding:12px">Sin registros en este rango</td></tr>`}</tbody>
        </table></div></div>
      `;
    } else if (rs.tipo === "asistencia") {
      const rows = [];
      recs.forEach(r => (r.filas || []).forEach(f => rows.push({ fecha: r.fecha, usr: r.usuario, ...f })));
      const tot = rows.reduce((s, r) => s + totAsis(r), 0);
      const cos = rows.reduce((s, r) => s + toNum(r.cosecha), 0);
      const jab = rows.reduce((s, r) => s + toNum(r.jabero), 0);
      out.innerHTML = `
        <div class="kpis kpis-4">
          <div class="kpi"><span class="m">Grupos</span><b>${rows.length}</b></div>
          <div class="kpi"><span class="m">Cosechadores</span><b>${cos}</b></div>
          <div class="kpi"><span class="m">Jaberos</span><b>${jab}</b></div>
          <div class="kpi"><span class="m">Total Personal</span><b>${tot}</b></div>
        </div>
        <div class="card"><div class="table-wrap"><table class="res-tbl">
          <thead><tr><th>Fecha</th><th>Fundo</th><th>Grp</th><th>Supervisor</th><th>Cos.</th><th>S.Cic</th><th>S.Cua</th><th>Jab.</th><th>Limp.</th><th>Riego</th><th>Otros</th><th>Total</th></tr></thead>
          <tbody>${rows.length ? rows.map(r => `<tr><td>${fmtDMY(r.fecha)}</td><td>${esc(r.fundo)}</td><td>${esc(r.grupo)}</td><td>${esc(r.supervisor)}</td><td>${toNum(r.cosecha)}</td><td>${toNum(r.supCiclo)}</td><td>${toNum(r.supCuadrilla)}</td><td>${toNum(r.jabero)}</td><td>${toNum(r.limpieza)}</td><td>${toNum(r.riego)}</td><td>${toNum(r.otros)}</td><td><b>${totAsis(r)}</b></td></tr>`).join("") : `<tr><td colspan="12" class="m" style="text-align:center;padding:12px">Sin registros en este rango</td></tr>`}</tbody>
        </table></div></div>
      `;
    } else {
      const tp = rs.tipo;
      const rows = [];
      recs.forEach(r => (r.filas || []).forEach(f => rows.push({ ...f, fecha: f.fecha || r.fecha, responsable: f.responsable || r.usuario })));
      const tot = rows.reduce((a, r) => { const c = repCalc(r, tp); a.ha += c.ha; a.jn += c.jn; a.kg += c.kilos; return a; }, { ha: 0, jn: 0, kg: 0 });
      out.innerHTML = `
        <div class="kpis kpis-4">
          <div class="kpi"><span class="m">Módulos</span><b>${rows.length}</b></div>
          <div class="kpi"><span class="m">Total Ha</span><b>${tot.ha.toFixed(2)}</b></div>
          <div class="kpi"><span class="m">Jornales</span><b>${tot.jn.toFixed(1).replace(/\.0$/, "")}</b></div>
          <div class="kpi"><span class="m">Total Kilos</span><b>${Math.round(tot.kg).toLocaleString("en-US")}</b></div>
        </div>
        <div class="card"><div class="table-wrap"><table class="res-tbl">
          ${tp === "kg_final" ? `
            <thead><tr><th>Sem</th><th>Fecha</th><th>Tipo</th><th>Fundo</th><th>Mód</th><th>Variedad</th><th>Ciclo</th><th>Resp.</th><th>Formato</th><th>Destino</th><th>Frec.</th><th>Ha</th><th>Jorn.</th><th>Kilos</th><th>Kg/Ha</th><th>Kg/Jn</th><th>H.Ini</th><th>H.Fin</th><th>Jns Tot</th><th>Ini 2</th><th>Fin 2</th></tr></thead>
            <tbody>${rows.length ? rows.map(r => {
        const fIso = r.fecha || rs.desde;
        const c = repCalc(r, tp);
        const hIni2 = r.hraInicio || "08:00";
        const hFin2 = r.hraFin || "17:00";
        const hraNet = calcHorasNetas(hIni2, hFin2).toFixed(1);
        return `<tr><td>${isoWeek(fIso)}</td><td>${fmtDMY(fIso)}</td><td>Cosecha</td><td>${esc(r.fundo)}</td><td>${esc(r.modulo)}</td><td>${esc(r.variedad)}</td><td>${esc(r.ciclo)}</td><td>${esc(r.responsable)}</td><td>${esc(r.formato)}</td><td>${esc(r.destino)}</td><td>${toNum(getFrecuenciaVal(r))}</td><td>${c.ha.toFixed(2)}</td><td>${c.jn}</td><td><b>${Math.round(c.kilos).toLocaleString("en-US")}</b></td><td>${Math.round(c.kgHa)}</td><td>${Math.round(c.prom)}</td><td>${hraNet}</td><td>${hraNet}</td><td>${c.jn}</td><td>${esc(hIni2)}</td><td>${esc(hFin2)}</td></tr>`;
      }).join("") : `<tr><td colspan="21" class="m" style="text-align:center;padding:12px">Sin reportes en este rango (${fTag})</td></tr>`}</tbody>
          ` : tp === "proyeccion" ? `
            <thead><tr><th>Sem</th><th>Fecha</th><th>Tipo</th><th>Fundo</th><th>Mód</th><th>Variedad</th><th>Ciclo</th><th>Formato</th><th>Destino</th><th>D.Reing</th><th>Ha</th><th>Kg/Ha</th><th>Jorn.</th><th>Kilos</th><th>Kg/Jn</th></tr></thead>
            <tbody>${rows.length ? rows.map(r => {
        const fIso = r.fecha || rs.desde;
        const c = repCalc(r, tp);
        return `<tr><td>${isoWeek(fIso)}</td><td>${fmtDMY(fIso)}</td><td>Cosecha</td><td>${esc(r.fundo)}</td><td>${esc(r.modulo)}</td><td>${esc(r.variedad)}</td><td>${esc(r.ciclo)}</td><td>${esc(r.formato)}</td><td>${esc(r.destino)}</td><td>${toNum(getFrecuenciaVal(r))}</td><td>${c.ha.toFixed(2)}</td><td>${Math.round(c.kgHa)}</td><td>${c.jn}</td><td><b>${Math.round(c.kilos).toLocaleString("en-US")}</b></td><td>${c.prom.toFixed(1)}</td></tr>`;
      }).join("") : `<tr><td colspan="15" class="m" style="text-align:center;padding:12px">Sin reportes en este rango (${fTag})</td></tr>`}</tbody>
          ` : `
            <thead><tr><th>Sem</th><th>Fecha</th><th>Tipo</th><th>Fundo</th><th>Mód</th><th>Variedad</th><th>Ciclo</th><th>Resp.</th><th>Formato</th><th>Destino</th><th>D.Reing</th><th>Ha</th><th>Kg/Ha</th><th>Jorn.</th><th>Kilos</th><th>Kg/Jn</th></tr></thead>
            <tbody>${rows.length ? rows.map(r => {
        const fIso = r.fecha || rs.desde;
        const c = repCalc(r, tp);
        return `<tr><td>${isoWeek(fIso)}</td><td>${fmtDMY(fIso)}</td><td>Cosecha</td><td>${esc(r.fundo)}</td><td>${esc(r.modulo)}</td><td>${esc(r.variedad)}</td><td>${esc(r.ciclo)}</td><td>${esc(r.responsable)}</td><td>${esc(r.formato)}</td><td>${esc(r.destino)}</td><td>${toNum(getFrecuenciaVal(r))}</td><td>${c.ha.toFixed(2)}</td><td>${Math.round(c.kgHa)}</td><td>${c.jn}</td><td><b>${Math.round(c.kilos).toLocaleString("en-US")}</b></td><td>${c.prom.toFixed(1)}</td></tr>`;
      }).join("") : `<tr><td colspan="16" class="m" style="text-align:center;padding:12px">Sin reportes en este rango (${fTag})</td></tr>`}</tbody>
          `}
        </table></div></div>
      `;
    }
  };

  const fetchAll = async (force = false) => {
    rs.desde = $("res-d1").value || hoyISO();
    rs.hasta = rs.rango ? ($("res-d2")?.value || rs.desde) : rs.desde;
    if (rs.hasta < rs.desde) {
      rs.hasta = rs.desde;
      if ($("res-d2")) $("res-d2").value = rs.hasta;
    }
    rs.tipo = $("res-tp").value;
    const ck = `${CK.RES}live_${rs.tipo}_${rs.desde}_${rs.hasta}_${getUserKey()}`;
    const cached = store.get(ck, null);

    const sharedFast = collectSharedCachedRecords(rs.tipo, rs.desde, rs.hasta);
    if (sharedFast.length) {
      rs.data = sharedFast;
      paint();
      if ($("res-st")) $("res-st").textContent = `${rs.data.filter(inScope).length} registro(s) listos · Sincronizando Drive...`;
    } else if (cached && Array.isArray(cached.data) && cached.data.length) {
      rs.data = cached.data;
      paint();
    } else {
      paint();
      if ($("res-st")) $("res-st").textContent = "Descargando del servidor en paralelo...";
    }

    const btn = $("res-all");
    if (btn) { btn.disabled = true; btn.textContent = "Cargando..."; }

    const latestList = await fetchTurboRecords(rs.tipo, rs.desde, rs.hasta, (partialArr) => {
      if (S.token !== tk || S.activeTab !== "resumen") return;
      rs.data = partialArr;
      paint();
      if ($("res-st")) $("res-st").textContent = `${partialArr.filter(inScope).length} registro(s) recibidos...`;
    }, 12000);

    if (btn) { btn.disabled = false; btn.textContent = "Actualizar"; }
    if (S.token !== tk || S.activeTab !== "resumen") return;

    if (Array.isArray(latestList)) {
      rs.data = latestList;
      store.set(ck, { data: latestList, ts: Date.now() });
      const vis = latestList.filter(inScope).length;
      if ($("res-st")) $("res-st").textContent = vis ? `${vis} registro(s) actualizados desdel servidor` : "Sin registros en el servidor para estas fechas";
    }
    paint();
  };

  $("res-all").onclick = () => fetchAll(true);
  $("res-rng").onclick = () => {
    rs.rango = !rs.rango;
    if (!rs.rango) rs.hasta = rs.desde;
    renderConsolidados(++S.token);
  };
  $("res-tp").onchange = () => {
    const nextTipo = $("res-tp").value;
    if (nextTipo === "proyeccion") {
      const man = isoManana();
      rs.desde = man;
      rs.hasta = man;
      $("res-d1").value = man;
      if ($("res-d2")) $("res-d2").value = man;
    }
    rs.tipo = nextTipo;
    renderConsolidados(++S.token);
  };
  $("res-d1").onchange = () => {
    if (!rs.rango) rs.hasta = $("res-d1").value || hoyISO();
    fetchAll(false);
  };
  if ($("res-d2")) $("res-d2").onchange = () => fetchAll(false);

  if ($("res-img")) {
    $("res-img").onclick = () => {
      const rows = [];
      (rs.data || []).filter(inScope).forEach(r => (r.filas || []).forEach(f => rows.push({ ...f, fecha: f.fecha || r.fecha, responsable: f.responsable || r.usuario })));
      const tag = rs.desde === rs.hasta ? fmtDMY(rs.desde) : `${fmtDMY(rs.desde)}_${fmtDMY(rs.hasta)}`;
      const fIsoRef = rs.desde === rs.hasta ? rs.desde : tag;
      repImagen(rs.tipo, rows, tag, fIsoRef);
    };
  }

  if ($("res-sap")) {
    $("res-sap").onclick = () => {
      const recs = (rs.data || []).filter(inScope);
      const rows = [];
      recs.forEach(r => (r.filas || []).forEach(f => {
        if (normDni(f.dni)) rows.push({ ...f, fecha: r.fecha, fundo: r.fundo });
      }));
      const tag = rs.desde === rs.hasta ? rs.desde : `${rs.desde}_a_${rs.hasta}`;
      descargarTareoSAP(rows, tag);
    };
  }

  $("res-xls").onclick = () => exportarConsolidado(rs, inScope);

  if (fromPrefetch) paint();
  else fetchAll(false);
}

// =========================================================================
// MÓDULO EDITAR (EXCLUSIVO ADMI: TAREO, ASISTENCIA Y REPORTES DE CUALQUIER USUARIO)
// =========================================================================
function renderEditarAdmin(tk) {
  const pane = $("pane-editar_admin");
  if (!pane || !canEditAdmin()) return;
  const ed = S.editAdm;
  const mods = [
    { id: "tareos", label: "Tareo" },
    { id: "asistencia", label: "Asistencia" },
    { id: "ajuste", label: "Ajuste" },
    { id: "proyeccion", label: "Proyección" },
    { id: "kg_final", label: "Kg Final" }
  ];

  pane.innerHTML = `
    <div class="card">
      <div class="row sp" style="margin-bottom:6px">
        <div style="font-weight:800;font-size:13px">Editor Maestro ADMI</div>
        <span class="badge b-role">Edición Total Drive</span>
      </div>
      <div class="row" style="margin-bottom:6px">
        <input type="date" id="ed-fec" value="${ed.fecha}" />
        <select id="ed-mod" style="flex:1;min-width:140px">
          ${mods.map(m => `<option value="${m.id}" ${ed.mod === m.id ? "selected" : ""}>${m.label}</option>`).join("")}
        </select>
        <button id="ed-ref" type="button" class="btn btn-inf">Actualizar</button>
      </div>
      <div id="ed-st" class="m" style="font-size:10.5px">Selecciona la fecha y el módulo para editar registros de cualquier usuario y actualizar Drive.</div>
    </div>
    <div id="ed-body"></div>
  `;

  $("ed-fec").onchange = e => {
    if (!e.target.value) return;
    ed.fecha = e.target.value;
    ed.repOpenKey = "";
    ed.repDirty = {};
    loadModuleRecords(true);
  };
  $("ed-mod").onchange = e => {
    ed.mod = e.target.value;
    ed.repOpenKey = "";
    ed.repDirty = {};
    loadModuleRecords(true);
  };
  $("ed-ref").onclick = () => loadModuleRecords(true);

  const userKeyOf = (rec, idx) => String(rec.usuarioId || rec.usuario || `idx_${idx}`).trim();

  const buildMergedUserRecords = (rawList) => {
    const map = new Map();
    (S.users || []).forEach(u => {
      if (u.rol === "admin" || u.rol === "auxiliar") return;
      const uid = String(u.id || "").trim();
      if (!uid) return;
      map.set(uid, {
        usuarioId: u.id,
        usuario: u.nombre || `Usuario #${uid}`,
        rol: u.rol || "supervisor",
        zona: u.zona || "TODAS",
        fundo: u.fundo || "TODOS",
        fecha: ed.fecha,
        filas: [],
        hasCloud: false
      });
    });
    (rawList || []).forEach((r, idx) => {
      const uid = String(r.usuarioId || "").trim();
      const key = uid || String(r.usuario || `idx_${idx}`).trim();
      const uObj = uid ? (S.users || []).find(u => String(u.id).trim() === uid) : null;
      map.set(key, {
        usuarioId: r.usuarioId || uObj?.id || null,
        usuario: r.usuario || uObj?.nombre || "Sin nombre",
        rol: r.rol || uObj?.rol || "supervisor",
        zona: r.zona || uObj?.zona || "TODAS",
        fundo: r.fundo || uObj?.fundo || "TODOS",
        fecha: r.fecha || ed.fecha,
        filas: Array.isArray(r.filas) ? r.filas.map(x => sanitizeDecimalFields({ ...x })) : [],
        hasCloud: true
      });
    });
    return [...map.values()].sort((a, b) => {
      const aHas = a.filas.length > 0 || a.hasCloud ? 0 : 1;
      const bHas = b.filas.length > 0 || b.hasCloud ? 0 : 1;
      if (aHas !== bHas) return aHas - bHas;
      return String(a.usuario).localeCompare(String(b.usuario));
    });
  };

  const paintRecords = () => {
    const box = $("ed-body");
    if (!box) return;
    const list = ed.repList || [];
    if (!list.length) {
      box.innerHTML = `<div class="card"><div class="m" style="text-align:center;padding:14px">No hay registros ni usuarios disponibles para esta fecha.</div></div>`;
      return;
    }

    const labOpts = S.labores.map(l => `<option value="${esc(l.nombre)}">${esc(l.nombre)}</option>`).join("");
    const allFundos = uniq([...(S.zonasFundos || []).flatMap(z => z.fundos || []), ...(S.M.ciclos || []).map(c => c.fundo)].filter(Boolean));

    box.innerHTML = list.map((rec, idx) => {
      const uKey = userKeyOf(rec, idx);
      const isOpen = ed.repOpenKey === uKey;
      const isDirty = Boolean(ed.repDirty[uKey]);
      const filas = rec.filas || [];
      let resumen = "";
      if (ed.mod === "tareos") {
        const valid = filas.filter(f => normDni(f.dni));
        const hrs = valid.reduce((s, f) => s + toNum(f.horas), 0);
        resumen = `${valid.length} trab. · ${hrs.toFixed(1).replace(/\.0$/, "")} hrs`;
      } else if (ed.mod === "asistencia") {
        const pers = filas.reduce((s, f) => s + totAsis(f), 0);
        resumen = `${filas.length} grupo(s) · ${pers} pers.`;
      } else {
        const kg = filas.reduce((s, f) => s + repCalc(f, ed.mod).kilos, 0);
        resumen = `${filas.length} mód. · ${Math.round(kg).toLocaleString("en-US")} kg`;
      }

      let bodyHtml = "";
      if (isOpen) {
        if (ed.mod === "tareos") {
          bodyHtml = `
            <div class="ed-user-bd">
              <div id="ed-rows-${idx}">
                ${filas.length ? filas.map((r, ri) => {
            const sinC = r.sinContrato || r.nombre === TXT_NO_CONTRACT;
            return `
                    <div class="t-item ${sinC ? "no-contract" : ""}" style="margin-bottom:5px">
                      <div class="t-top">
                        <span class="t-num">${ri + 1}</span>
                        <input class="dni-in" data-edf="dni" data-ri="${ri}" inputmode="numeric" maxlength="12" placeholder="DNI" value="${esc(r.dni || "")}" style="flex:1" />
                        <button type="button" class="btn btn-d btn-xs" data-eddel="${ri}">✕</button>
                      </div>
                      <div class="t-name">
                        <span data-ednom="${ri}" style="color:${sinC ? "var(--dng)" : "var(--txt)"}">${esc(r.nombre || "Escribe DNI...")}</span>
                        <span class="badge ${sinC ? "b-bad" : "b-env"}" data-edcod="${ri}">${esc(r.codigo || "—")}</span>
                      </div>
                      <div class="t-bot">
                        <select data-edf="labor" data-ri="${ri}" style="flex:1">
                          ${r.labor && !S.labores.some(l => normK(l.nombre) === normK(r.labor)) ? `<option value="${esc(r.labor)}" selected>${esc(r.labor)}</option>` : ""}
                          ${labOpts}
                        </select>
                        <div class="hrs-box">
                          <input data-edf="horas" data-ri="${ri}" inputmode="decimal" value="${esc(r.horas || "8")}" style="width:44px" />
                        </div>
                      </div>
                    </div>
                  `;
          }).join("") : `<div class="m" style="text-align:center;padding:8px">Sin trabajadores en este tareo.</div>`}
              </div>
              <div class="row" style="margin-top:6px">
                <button type="button" class="btn btn-s btn-xs" data-edadd="1">+ Agregar trabajador</button>
                <button type="button" class="btn btn-w btn-xs" data-edclear="1">Vaciar (0)</button>
                <button type="button" class="btn btn-xs" data-edsave="1" style="flex:1">Actualizar Drive</button>
              </div>
            </div>
          `;
        } else if (ed.mod === "asistencia") {
          bodyHtml = `
            <div class="ed-user-bd">
              <div id="ed-rows-${idx}">
                ${filas.length ? filas.map((r, ri) => {
            const of = allFundos.length
              ? `<select data-edf="fundo" data-ri="${ri}">${uniq([...allFundos, r.fundo].filter(Boolean)).map(f => `<option value="${esc(f)}" ${fundoKey(f) === fundoKey(r.fundo) ? "selected" : ""}>${esc(f)}</option>`).join("")}</select>`
              : `<input data-edf="fundo" data-ri="${ri}" value="${esc(r.fundo || "")}" />`;
            return `
                    <div class="dist-card" style="padding:8px;margin-bottom:6px">
                      <div class="row sp" style="margin-bottom:4px">
                        <span class="badge b-env">Grupo #${ri + 1}</span>
                        <button type="button" class="btn btn-d btn-xs" data-eddel="${ri}">✕</button>
                      </div>
                      <div class="dist-grid" style="grid-template-columns:1.1fr .65fr 1.25fr">
                        <div class="dist-cell"><label>Fundo</label>${of}</div>
                        <div class="dist-cell"><label>Grupo</label><input data-edf="grupo" data-ri="${ri}" value="${esc(r.grupo || "")}" /></div>
                        <div class="dist-cell"><label>Supervisor</label><input data-edf="supervisor" data-ri="${ri}" value="${esc(r.supervisor || "")}" /></div>
                      </div>
                      <div class="dist-grid">
                        <div class="dist-cell"><label>Cosecha</label><input data-edf="cosecha" data-ri="${ri}" inputmode="decimal" value="${esc(r.cosecha || "")}" /></div>
                        <div class="dist-cell"><label>Sup. Ciclo</label><input data-edf="supCiclo" data-ri="${ri}" inputmode="decimal" value="${esc(r.supCiclo || "")}" /></div>
                        <div class="dist-cell"><label>Sup. Cuad.</label><input data-edf="supCuadrilla" data-ri="${ri}" inputmode="decimal" value="${esc(r.supCuadrilla || "")}" /></div>
                        <div class="dist-cell"><label>Jabero</label><input data-edf="jabero" data-ri="${ri}" inputmode="decimal" value="${esc(r.jabero || "")}" /></div>
                      </div>
                      <div class="dist-grid">
                        <div class="dist-cell"><label>Limpieza</label><input data-edf="limpieza" data-ri="${ri}" inputmode="decimal" value="${esc(r.limpieza || "")}" /></div>
                        <div class="dist-cell"><label>Riego</label><input data-edf="riego" data-ri="${ri}" inputmode="decimal" value="${esc(r.riego || "")}" /></div>
                        <div class="dist-cell"><label>Otros</label><input data-edf="otros" data-ri="${ri}" inputmode="decimal" value="${esc(r.otros || "")}" /></div>
                        <div class="dist-cell"><label>Total</label><div class="dist-total-box" data-edtot="${ri}">${totAsis(r)}</div></div>
                      </div>
                    </div>
                  `;
          }).join("") : `<div class="m" style="text-align:center;padding:8px">Sin grupos de asistencia.</div>`}
              </div>
              <div class="row" style="margin-top:6px">
                <button type="button" class="btn btn-s btn-xs" data-edadd="1">+ Agregar grupo</button>
                <button type="button" class="btn btn-w btn-xs" data-edclear="1">Vaciar (0)</button>
                <button type="button" class="btn btn-xs" data-edsave="1" style="flex:1">Actualizar Drive</button>
              </div>
            </div>
          `;
        } else {
          const tp = ed.mod;
          bodyHtml = `
            <div class="ed-user-bd">
              <div id="ed-rows-${idx}">
                ${filas.length ? filas.map((r, ri) => {
            const c = repCalc(r, tp);
            const fOpts = uniq([...allFundos, r.fundo].filter(Boolean));
            const mods = repModulosDe(r.fundo);
            const modOptions = uniq([...mods, r.modulo].filter(Boolean));
            const of = fOpts.length ? `<select data-edf="fundo" data-ri="${ri}">${fOpts.map(f => `<option value="${esc(f)}" ${fundoKey(f) === fundoKey(r.fundo) ? "selected" : ""}>${esc(f)}</option>`).join("")}</select>` : `<input data-edf="fundo" data-ri="${ri}" value="${esc(r.fundo || "")}" />`;
            const om = `<select data-edf="modulo" data-ri="${ri}">${modOptions.map(x => `<option value="${esc(x)}" ${modKey(x) === modKey(r.modulo) ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>`;
            const ov = `<select data-edf="variedad" data-ri="${ri}">${repVariedadesOptions(r.fundo, r.modulo, r.variedad)}</select>`;
            const fmts = uniq([...S.M.formatos, r.formato].filter(Boolean));
            const dsts = uniq([...S.M.destinos, r.destino].filter(Boolean));
            return `
                    <div class="dist-card" style="padding:8px;margin-bottom:6px">
                      <div class="row sp" style="margin-bottom:4px">
                        <span class="badge b-env">Módulo #${ri + 1} · Ciclo ${esc(r.ciclo || "—")}</span>
                        <button type="button" class="btn btn-d btn-xs" data-eddel="${ri}">✕</button>
                      </div>
                      <div class="dist-grid rep-grid">
                        <div class="dist-cell"><label>Fundo</label>${of}</div>
                        <div class="dist-cell"><label>Módulo</label>${om}</div>
                        <div class="dist-cell"><label>Variedad</label>${ov}</div>
                        <div class="dist-cell"><label>Ciclo</label><div class="dist-total-box rep-cic" data-edcic="${ri}">${esc(r.ciclo || "—")}</div></div>
                        <div class="dist-cell"><label>Ha</label><input data-edf="ha" data-ri="${ri}" inputmode="decimal" placeholder="0.00" value="${esc(r.ha || "")}" /></div>
                        <div class="dist-cell"><label>${tp === "kg_final" ? "Frecuencia" : "Días Reing."}</label><input data-edf="frecuencia" data-ri="${ri}" inputmode="decimal" value="${esc(getFrecuenciaVal(r))}" /></div>
                        ${tp === "kg_final" ? `
                          <div class="dist-cell"><label>Jornales</label><input data-edf="jornales" data-ri="${ri}" inputmode="decimal" value="${esc(r.jornales || "")}" /></div>
                          <div class="dist-cell"><label>Kilos</label><input data-edf="kilos" data-ri="${ri}" inputmode="decimal" value="${esc(r.kilos || "")}" /></div>
                          <div class="dist-cell"><label>Kg/Ha</label><div class="dist-total-box" data-edkg="${ri}">${c.kgHa ? Math.round(c.kgHa) : "0"}</div></div>
                        ` : `
                          <div class="dist-cell"><label>Kg/Ha</label><input data-edf="kgHa" data-ri="${ri}" inputmode="decimal" value="${esc(r.kgHa || "")}" /></div>
                          <div class="dist-cell"><label>Jornales</label><input data-edf="jornales" data-ri="${ri}" inputmode="decimal" value="${esc(r.jornales || "")}" /></div>
                          <div class="dist-cell"><label>Kilos</label><div class="dist-total-box" data-edkg="${ri}">${Math.round(c.kilos).toLocaleString("en-US")}</div></div>
                        `}
                        <div class="dist-cell"><label>Kg / Jornal</label><div class="dist-total-box" data-edprom="${ri}" style="color:var(--inf);border-color:rgba(14,165,233,.35);background:rgba(14,165,233,.10)">${c.prom ? c.prom.toFixed(1) : "0.0"}</div></div>
                        ${tp !== "proyeccion" ? `
                          <div class="dist-cell"><label>Formato</label><select data-edf="formato" data-ri="${ri}">${fmts.map(x => `<option value="${esc(x)}" ${x === r.formato ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>
                          <div class="dist-cell"><label>Destino</label><select data-edf="destino" data-ri="${ri}">${dsts.map(x => `<option value="${esc(x)}" ${x === r.destino ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>
                        ` : ""}
                        ${tp === "kg_final" ? `
                          <div class="dist-cell"><label>Hora Inicio 2</label><input type="time" data-edf="hraInicio" data-ri="${ri}" value="${esc(r.hraInicio || "08:00")}" /></div>
                          <div class="dist-cell"><label>Hora Fin 2</label><input type="time" data-edf="hraFin" data-ri="${ri}" value="${esc(r.hraFin || "17:00")}" /></div>
                        ` : ""}
                      </div>
                    </div>
                  `;
          }).join("") : `<div class="m" style="text-align:center;padding:8px">Sin módulos en este reporte.</div>`}
              </div>
              <div class="row" style="margin-top:6px">
                <button type="button" class="btn btn-s btn-xs" data-edadd="1">+ Agregar módulo</button>
                <button type="button" class="btn btn-w btn-xs" data-edclear="1">Vaciar (0)</button>
                <button type="button" class="btn btn-xs" data-edsave="1" style="flex:1">Actualizar Drive</button>
              </div>
            </div>
          `;
        }
      }

      return `
        <div class="ed-user-card ${isOpen ? "open" : ""}" data-uidx="${idx}" data-ukey="${esc(uKey)}">
          <div class="ed-user-hd" data-edtoggle="${esc(uKey)}">
            <div style="min-width:0;flex:1">
              <div style="font-weight:800;font-size:12px;display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                <span>${esc(rec.usuario)}</span>
                ${isDirty ? `<span class="badge b-bor">EDITADO</span>` : (rec.hasCloud ? `<span class="badge b-env">EN DRIVE</span>` : `<span class="badge b-new">SIN ENVÍO</span>`)}
              </div>
              <div class="m" style="font-size:10.5px;margin-top:2px">${esc(rec.fundo || rec.zona || "Todas")} · <b>${esc(resumen)}</b></div>
            </div>
            <span class="flt-edit-ico">${isOpen ? "▲" : "✎"}</span>
          </div>
          ${bodyHtml}
        </div>
      `;
    }).join("");

    list.forEach((rec, idx) => {
      const uKey = userKeyOf(rec, idx);
      if (ed.repOpenKey === uKey && ed.mod === "tareos") {
        const card = box.querySelector(`.ed-user-card[data-uidx="${idx}"]`);
        (rec.filas || []).forEach((r, ri) => {
          const sel = card?.querySelector(`select[data-edf="labor"][data-ri="${ri}"]`);
          if (sel && r.labor) sel.value = r.labor;
        });
      }
    });
  };

  const loadModuleRecords = async (force = false) => {
    if ($("ed-st")) $("ed-st").textContent = "Cargando registros de todos los usuarios desdel servidor...";
    if ($("ed-ref")) $("ed-ref").disabled = true;
    const r = (ed.mod === "tareos" || ed.mod === "asistencia")
      ? await api({ accion: "listarConsolidado", tipo: ed.mod, desde: ed.fecha, hasta: ed.fecha }, { timeout: 14000 })
      : await api({ accion: "listarReportes", tipo: ed.mod, desde: ed.fecha, hasta: ed.fecha }, { timeout: 14000 });
    if ($("ed-ref")) $("ed-ref").disabled = false;
    if (S.token !== tk || S.activeTab !== "editar_admin") return;

    const raw = (r?.ok && Array.isArray(r.data)) ? r.data : [];
    ed.repList = buildMergedUserRecords(raw);
    if (!ed.repOpenKey && ed.repList.length) {
      ed.repOpenKey = userKeyOf(ed.repList[0], 0);
    }
    if ($("ed-st")) {
      $("ed-st").textContent = `${raw.length} registro(s) en el servidor para ${fmtDMY(ed.fecha)} · Pulsa un usuario para editar`;
    }
    paintRecords();
  };

  const saveSingleRecord = async (rec, uKey, btnEl) => {
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "Subiendo..."; }
    let ok = false;
    let savePayload = null;
    if (ed.mod === "tareos") {
      const clean = (rec.filas || []).filter(f => normDni(f.dni)).map(f => evalFilaTareoContrato({ ...f }));
      savePayload = {
        accion: "guardarTareo",
        usuarioId: rec.usuarioId,
        usuario: rec.usuario,
        rol: rec.rol || "supervisor",
        zona: rec.zona || "TODAS",
        fundo: rec.fundo || "TODOS",
        fecha: ed.fecha,
        filas: clean
      };
      const r = await api(savePayload);
      ok = Boolean(r && r.ok);
      rec.filas = clean;
      if (rec.pin) store.set(`${CK.TAR}${S.demo ? "demo" : "live"}_${ed.fecha}_${rec.pin}`, { filas: clean, estado: "GUARDADO", dirty: false, ts: Date.now() });
    } else if (ed.mod === "asistencia") {
      const clean = (rec.filas || []).filter(f => totAsis(f) > 0 || String(f.supervisor || "").trim());
      savePayload = {
        accion: "guardarAsistencia",
        usuarioId: rec.usuarioId,
        usuario: rec.usuario,
        rol: rec.rol || "supervisor",
        zona: rec.zona || "TODAS",
        fundo: rec.fundo || "TODOS",
        fecha: ed.fecha,
        filas: clean
      };
      const r = await api(savePayload);
      ok = Boolean(r && r.ok);
      rec.filas = clean;
      if (rec.pin) store.set(`${CK.ASI}${S.demo ? "demo" : "live"}_${ed.fecha}_${rec.pin}`, { filas: clean, estado: "GUARDADO", dirty: false, ts: Date.now() });
    } else {
      const tp = ed.mod;
      const clean = (rec.filas || []).map(f => {
        const c = repCalc(f, tp);
        const frecVal = getFrecuenciaVal(f);
        return { ...f, frecuencia: frecVal, diasReingreso: frecVal, fecha: ed.fecha, tipoActividad: "Cosecha", sem: isoWeek(ed.fecha), kgHa: Math.round(c.kgHa * 100) / 100, kilos: Math.round(c.kilos * 100) / 100, prom: Math.round(c.prom * 100) / 100, jnHa: Math.round(c.jnHa * 100) / 100, hraNet: c.hraNet };
      }).filter(f => toNum(f.ha) > 0 || toNum(f.jornales) > 0 || toNum(f.kilos) > 0);
      savePayload = {
        accion: "guardarReporte",
        usuarioId: rec.usuarioId,
        usuario: rec.usuario,
        rol: rec.rol || "supervisor",
        zona: rec.zona || "TODAS",
        fundo: rec.fundo || "TODOS",
        tipo: tp,
        fecha: ed.fecha,
        filas: clean
      };
      const r = await api(savePayload);
      ok = Boolean(r && r.ok);
      rec.filas = clean;
      if (rec.pin) store.set(`${CK.REPD}${S.demo ? "demo" : "live"}_${tp}_${ed.fecha}_${rec.pin}`, { filas: clean, estado: "GUARDADO", dirty: false, ts: Date.now() });
    }
    if (ok) {
      rec.hasCloud = true;
      delete ed.repDirty[uKey];
      removePendingReport(savePayload);
    } else if (savePayload) {
      rec.hasCloud = false;
      ed.repDirty[uKey] = true;
      queuePendingReport(savePayload);
    }
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = "Actualizar Drive"; }
    paintRecords();
    toast(ok ? `Registro de ${rec.usuario} actualizado en el servidor` : "Actualizado localmente");
  };

  const bodyEl = $("ed-body");
  bodyEl.onclick = async e => {
    const card = e.target.closest(".ed-user-card");
    if (!card) return;
    const idx = Number(card.dataset.uidx);
    const uKey = card.dataset.ukey;
    const rec = ed.repList[idx];
    if (!rec) return;

    const tog = e.target.closest("[data-edtoggle]");
    if (tog) {
      ed.repOpenKey = ed.repOpenKey === uKey ? "" : uKey;
      paintRecords();
      return;
    }

    const del = e.target.closest("[data-eddel]");
    if (del) {
      const ri = Number(del.dataset.eddel);
      rec.filas.splice(ri, 1);
      ed.repDirty[uKey] = true;
      paintRecords();
      return;
    }

    if (e.target.closest("[data-edadd]")) {
      if (ed.mod === "tareos") rec.filas.push(nuevaFilaTareo());
      else if (ed.mod === "asistencia") {
        const uFundos = parseList(rec.fundo).filter(x => normK(x) !== "TODOS");
        rec.filas.push({ fundo: uFundos[0] || allFundos[0] || "", grupo: String(rec.filas.length + 1), supervisor: rec.usuario || "", cosecha: "", supCiclo: "", supCuadrilla: "", jabero: "", limpieza: "", riego: "", otros: "" });
      } else {
        const nRow = repFilaVacia(ed.mod, ed.fecha);
        const uFundos = parseList(rec.fundo).filter(x => normK(x) !== "TODOS");
        if (uFundos.length) {
          nRow.fundo = uFundos[0];
          nRow.modulo = repModulosDe(nRow.fundo)[0] || "1";
          nRow.variedad = repVariedadesDe(nRow.fundo, nRow.modulo)[0] || "";
          nRow.ciclo = repCiclo(nRow.fundo, nRow.modulo, nRow.variedad);
        }
        nRow.responsable = rec.usuario || S.nombre;
        rec.filas.push(nRow);
      }
      ed.repDirty[uKey] = true;
      paintRecords();
      return;
    }

    if (e.target.closest("[data-edclear]")) {
      if (!(await confirmar("Vaciar registro", `¿Vaciar todas las filas de ${rec.usuario} (${fmtDMY(ed.fecha)}) y actualizar en el servidor con 0?`))) return;
      rec.filas = [];
      await saveSingleRecord(rec, uKey, e.target.closest("[data-edclear]"));
      return;
    }

    const sv = e.target.closest("[data-edsave]");
    if (sv) {
      await saveSingleRecord(rec, uKey, sv);
    }
  };

  bodyEl.oninput = e => {
    const inp = e.target;
    const f = inp.dataset.edf;
    const ri = Number(inp.dataset.ri);
    const card = inp.closest(".ed-user-card");
    if (!card || !f || Number.isNaN(ri)) return;
    const idx = Number(card.dataset.uidx);
    const uKey = card.dataset.ukey;
    const rec = ed.repList[idx];
    if (!rec || !rec.filas[ri]) return;

    if (DECIMAL_KEYS.has(f) && typeof inp.value === "string" && inp.value.includes(",")) {
      const pos = inp.selectionStart;
      inp.value = fixCommaStr(inp.value);
      if (typeof pos === "number") { try { inp.setSelectionRange(pos, pos); } catch (_) { } }
    }
    const row = rec.filas[ri];
    row[f] = DECIMAL_KEYS.has(f) ? fixCommaStr(inp.value) : inp.value;
    ed.repDirty[uKey] = true;

    if (ed.mod === "tareos" && f === "dni") {
      evalFilaTareoContrato(row);
      const nomEl = card.querySelector(`[data-ednom="${ri}"]`);
      const codEl = card.querySelector(`[data-edcod="${ri}"]`);
      if (nomEl) {
        nomEl.textContent = row.nombre || "Escribe DNI...";
        nomEl.style.color = row.sinContrato ? "var(--dng)" : "var(--txt)";
      }
      if (codEl) codEl.textContent = row.codigo || "—";
    } else if (ed.mod === "asistencia") {
      const totEl = card.querySelector(`[data-edtot="${ri}"]`);
      if (totEl) totEl.textContent = totAsis(row);
    } else if (["ajuste", "proyeccion", "kg_final"].includes(ed.mod)) {
      const c = repCalc(row, ed.mod);
      const kgEl = card.querySelector(`[data-edkg="${ri}"]`);
      const prEl = card.querySelector(`[data-edprom="${ri}"]`);
      if (kgEl) kgEl.textContent = ed.mod === "kg_final" ? (c.kgHa ? Math.round(c.kgHa) : "0") : Math.round(c.kilos).toLocaleString("en-US");
      if (prEl) prEl.textContent = c.prom ? c.prom.toFixed(1) : "0.0";
    }
  };

  bodyEl.onchange = e => {
    const sel = e.target;
    const f = sel.dataset.edf;
    const ri = Number(sel.dataset.ri);
    const card = sel.closest(".ed-user-card");
    if (!card || !f || Number.isNaN(ri)) return;
    const idx = Number(card.dataset.uidx);
    const uKey = card.dataset.ukey;
    const rec = ed.repList[idx];
    if (!rec || !rec.filas[ri]) return;
    const row = rec.filas[ri];
    row[f] = sel.value;
    ed.repDirty[uKey] = true;

    if (ed.mod === "tareos" && f === "labor") {
      row.codigo = S.laboresMap.get(normK(row.labor)) || row.codigo || "";
      const codEl = card.querySelector(`[data-edcod="${ri}"]`);
      if (codEl) codEl.textContent = row.codigo || "—";
    } else if (["ajuste", "proyeccion", "kg_final"].includes(ed.mod) && ["fundo", "modulo", "variedad"].includes(f)) {
      if (f === "fundo") {
        row.modulo = repModulosDe(row.fundo)[0] || "1";
        row.variedad = repVariedadesDe(row.fundo, row.modulo)[0] || "";
      } else if (f === "modulo") {
        row.variedad = repVariedadesDe(row.fundo, row.modulo)[0] || "";
      }
      row.ciclo = repCiclo(row.fundo, row.modulo, row.variedad);
      paintRecords();
    }
  };

  loadModuleRecords(false);
}

// =========================================================================
// DASHBOARD GERENCIAL (SOLO ADMI Y AUXILIAR · INTERACTIVO + TIPO DE GRÁFICO)
// =========================================================================
function renderChartCanvas(items, opts = {}) {
  const { type = "bar", isInf = false, clickAttr = "", fmtVal = v => String(v), color = "#10b981" } = opts;
  if (!items.length) return `<div class="m" style="padding:14px;text-align:center">Sin datos</div>`;

  if (type === "curve") {
    const W = 440, H = 172, pL = 26, pR = 26, pT = 28, pB = 28;
    const maxV = Math.max(...items.map(x => x.val), 1);
    const n = items.length;
    const pts = items.map((d, idx) => {
      const x = n === 1 ? W / 2 : pL + (idx * (W - pL - pR)) / (n - 1);
      const y = d.val <= 0 ? (H - pB) : (pT + (1 - d.val / maxV) * (H - pT - pB));
      return { x, y, ...d };
    });

    let lineD = "";
    pts.forEach((p, idx) => {
      if (idx === 0) lineD += `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      else {
        const prev = pts[idx - 1];
        const cx = ((prev.x + p.x) / 2).toFixed(1);
        lineD += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }
    });
    const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${(H - pB).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(H - pB).toFixed(1)} Z`;
    const gradId = `cg_${Math.random().toString(36).slice(2, 8)}`;

    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:178px;display:block;overflow:visible">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.34" />
            <stop offset="100%" stop-color="${color}" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <line x1="${pL - 8}" y1="${H - pB}" x2="${W - pR + 8}" y2="${H - pB}" stroke="var(--brd)" stroke-width="1" />
        <path d="${areaD}" fill="url(#${gradId})" />
        <path d="${lineD}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" />
        ${pts.map(p => {
      const attr = clickAttr ? `${clickAttr}="${esc(p.key)}" style="cursor:pointer"` : "";
      const lblY = p.val <= 0 ? (H - pB - 8) : Math.max(12, p.y - 9);
      return `
            <g ${attr}>
              ${p.val > 0 ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="${color}" stroke="var(--card)" stroke-width="1.6" />` : ""}
              <text x="${p.x.toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="middle" fill="var(--txt)" font-size="10" font-weight="800">${esc(fmtVal(p.val))}</text>
              <text x="${p.x.toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="var(--mut)" font-size="10" font-weight="700">${esc(p.lbl)}</text>
            </g>
          `;
    }).join("")}
      </svg>
    `;
  }

  const maxV = Math.max(...items.map(x => x.val), 1);
  return `
    <div class="bar-chart">
      ${items.map(d => {
    const pct = d.val <= 0 ? 0 : Math.max(8, Math.round((d.val / maxV) * 100));
    const attr = clickAttr ? `${clickAttr}="${esc(d.key)}"` : "";
    return `
          <div class="bar-col ${clickAttr ? "clickable" : ""}" ${attr}>
            <span class="bar-val">${esc(fmtVal(d.val))}</span>
            <div class="bar-fill ${isInf ? "inf" : ""} ${d.val <= 0 ? "zero" : ""}" style="height:${pct}%"></div>
          </div>
        `;
  }).join("")}
    </div>
    <div class="bar-lbls">
      ${items.map(d => {
    const attr = clickAttr ? `${clickAttr}="${esc(d.key)}"` : "";
    return `<span class="bar-lbl ${clickAttr ? "clickable" : ""}" ${attr}>${esc(d.lbl)}</span>`;
  }).join("")}
    </div>
  `;
}

function renderDashboard(tk, force = false, silentBg = false) {
  const pane = $("pane-dashboard");
  if (!pane || !canDash()) return;
  const ds = S.dash;
  const fAct = ds.fecha || hoyISO();
  const d7 = isoHaceDias(6);
  const dManana = new Date(fAct + "T12:00:00");
  dManana.setDate(dManana.getDate() + 1);
  const fManana = localISO(dManana);
  const dFut = new Date(fAct + "T12:00:00");
  dFut.setDate(dFut.getDate() + 14);
  const fFuturoAct = localISO(dFut);
  const ck = `${CK.DASH}live_${fAct}_${getUserKey()}`;
  const cached = store.get(ck, null);

  const allowedFundos = getGlobalDashboardFundos();

  const buildCharts = (pack) => {
    const body = $("dash-body");
    if (!body) return;
    const selFundo = ds.fundoFilter || "";
    const matchFundo = f => !selFundo || fundoKey(f) === fundoKey(selFundo);

    const rAsis = pack.asis || [];
    const rTar = pack.tar || [];
    const rAju = pack.aju || [];
    const rProy = pack.proy || [];
    const rKgf = pack.kgf || [];

    const asisHoy = rAsis.filter(r => r.fecha === fAct);
    const cargoMap = { "Cosecha": 0, "Jabero": 0, "Sup. Ciclo": 0, "Sup. Cuad.": 0, "Limpieza": 0, "Riego": 0, "Otros": 0 };
    const cargoByFundo = { "Cosecha": {}, "Jabero": {}, "Sup. Ciclo": {}, "Sup. Cuad.": {}, "Limpieza": {}, "Riego": {}, "Otros": {} };
    let totAsisHoy = 0;

    asisHoy.forEach(r => (r.filas || []).forEach(f => {
      const fn = String(f.fundo || r.fundo || "Sin fundo").trim();
      if (!matchFundo(fn)) return;
      const t = totAsis(f);
      totAsisHoy += t;
      const pairs = [
        ["Cosecha", toNum(f.cosecha)],
        ["Jabero", toNum(f.jabero)],
        ["Sup. Ciclo", toNum(f.supCiclo)],
        ["Sup. Cuad.", toNum(f.supCuadrilla)],
        ["Limpieza", toNum(f.limpieza)],
        ["Riego", toNum(f.riego)],
        ["Otros", toNum(f.otros)]
      ];
      pairs.forEach(([k, val]) => {
        cargoMap[k] += val;
        if (val > 0) cargoByFundo[k][fn] = (cargoByFundo[k][fn] || 0) + val;
      });
    }));

    const totIndirectos = totAsisHoy - cargoMap["Cosecha"];

    const tarHoy = rTar.filter(r => r.fecha === fAct);
    const dniSetHoy = new Set();
    tarHoy.forEach(r => {
      const rFundos = parseList(r.fundo).filter(x => normK(x) !== "TODOS");
      if (selFundo && !rFundos.some(x => fundoKey(x) === fundoKey(selFundo)) && fundoKey(r.fundo) !== fundoKey(selFundo)) return;
      (r.filas || []).forEach(f => {
        const d = normDni(f.dni);
        if (!d) return;
        dniSetHoy.add(d);
      });
    });

    const laborArr = Object.entries(cargoMap).sort((a, b) => b[1] - a[1]);

    const dias7 = [];
    const persByFundoFecha = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(fAct + "T12:00:00");
      d.setDate(d.getDate() - i);
      const iso = localISO(d);
      persByFundoFecha[iso] = {};
      const sumA = rAsis.filter(r => r.fecha === iso).reduce((s, r) => s + (r.filas || []).reduce((a, f) => {
        const fn = String(f.fundo || r.fundo || "Sin fundo").trim();
        if (!matchFundo(fn)) return a;
        const v = totAsis(f);
        if (v > 0) persByFundoFecha[iso][fn] = (persByFundoFecha[iso][fn] || 0) + v;
        return a + v;
      }, 0), 0);
      const sumT = rTar.filter(r => r.fecha === iso).reduce((s, r) => {
        const rFundos = parseList(r.fundo).filter(x => normK(x) !== "TODOS");
        if (selFundo && !rFundos.some(x => fundoKey(x) === fundoKey(selFundo)) && fundoKey(r.fundo) !== fundoKey(selFundo)) return s;
        return s + (r.filas || []).filter(f => normDni(f.dni)).length;
      }, 0);
      dias7.push({ iso, lbl: fmtDMY(iso).slice(0, 5), val: sumA || sumT });
    }

    const dias5Aju = [];
    for (let i = 4; i >= 0; i--) {
      const d = new Date(fAct + "T12:00:00");
      d.setDate(d.getDate() - i);
      const iso = localISO(d);
      let kgDia = 0;
      rAju.filter(r => r.fecha === iso).forEach(r => (r.filas || []).forEach(f => {
        if (!matchFundo(f.fundo || r.fundo)) return;
        kgDia += repCalc(f, "ajuste").kilos;
      }));
      dias5Aju.push({ iso, lbl: fmtDMY(iso).slice(0, 5), val: Math.round(kgDia) });
    }

    let kgAjuHoy = 0, kgProyHoy = 0, kgFinalHoy = 0;
    rAju.filter(r => r.fecha === fAct).forEach(r => (r.filas || []).forEach(f => {
      if (!matchFundo(f.fundo || r.fundo)) return;
      const c = repCalc(f, "ajuste");
      if (c.kilos > 0 || c.ha > 0) kgAjuHoy += c.kilos;
    }));
    rProy.filter(r => r.fecha === fAct).forEach(r => (r.filas || []).forEach(f => {
      if (!matchFundo(f.fundo || r.fundo)) return;
      const c = repCalc(f, "proyeccion");
      if (c.kilos > 0 || c.ha > 0) kgProyHoy += c.kilos;
    }));
    rKgf.filter(r => r.fecha === fAct).forEach(r => (r.filas || []).forEach(f => {
      if (!matchFundo(f.fundo || r.fundo)) return;
      const c = repCalc(f, "kg_final");
      if (c.kilos > 0 || c.ha > 0) kgFinalHoy += c.kilos;
    }));

    const supUsers = (S.users || []).filter(u => u.rol === "supervisor" && true);
    const enviaronHoy = supUsers.map(u => {
      const p = String(u.pin);
      const uFundos = parseList(u.fundos?.length ? u.fundos : u.fundo).filter(x => normK(x) !== "TODOS");
      const okFundo = !selFundo || uFundos.some(x => fundoKey(x) === fundoKey(selFundo));
      return {
        nombre: u.nombre,
        fundo: u.fundo || u.zona || "—",
        okFundo,
        t: rTar.some(x => x.fecha === fAct && (String(x.usuarioId || "") === String(u.id || "") || normK(x.usuario) === normK(u.nombre)) && (x.filas || []).some(fl => normDni(fl.dni))),
        a: rAsis.some(x => x.fecha === fAct && (String(x.usuarioId || "") === String(u.id || "") || normK(x.usuario) === normK(u.nombre)) && (x.filas || []).length > 0),
        aj: rAju.some(x => x.fecha === fAct && (String(x.usuarioId || "") === String(u.id || "") || normK(x.usuario) === normK(u.nombre)) && (x.filas || []).length > 0),
        pr: rProy.some(x => x.fecha > fAct && (String(x.usuarioId || "") === String(u.id || "") || normK(x.usuario) === normK(u.nombre)) && (x.filas || []).length > 0),
        kf: rKgf.some(x => x.fecha === fAct && (String(x.usuarioId || "") === String(u.id || "") || normK(x.usuario) === normK(u.nombre)) && (x.filas || []).length > 0)
      };
    }).filter(u => u.okFundo);

    const piePalette = ["#10b981", "#0ea5e9", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6", "#64748b"];
    const cargoEntries = Object.entries(cargoMap);
    let accDeg = 0;
    const pieSlices = totAsisHoy > 0 ? cargoEntries.map(([k, v], idx) => {
      const deg = (v / totAsisHoy) * 360;
      const start = accDeg;
      accDeg += deg;
      return { k, v, pct: Math.round((v / totAsisHoy) * 100), start, end: accDeg, color: piePalette[idx % piePalette.length] };
    }) : [];

    const polar = (cx, cy, r, deg) => {
      const rad = (deg - 90) * Math.PI / 180;
      return `${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`;
    };
    const arcPath = (cx, cy, r, s, e) => {
      if (e - s >= 359.9) return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.1} ${cy - r} Z`;
      const lg = (e - s) > 180 ? 1 : 0;
      return `M ${cx} ${cy} L ${polar(cx, cy, r, s)} A ${r} ${r} 0 ${lg} 1 ${polar(cx, cy, r, e)} Z`;
    };

    const renderDrillBox = (title, mapObj, isInf = false) => {
      const entries = Object.entries(mapObj || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
      const totD = entries.reduce((s, [, v]) => s + v, 0);
      return `
        <div class="drill-list">
          ${entries.length ? entries.map(([fn, val]) => {
        const pct = totD > 0 ? Math.round((val / totD) * 100) : 0;
        return `
              <div class="drill-row">
                <div class="drill-top">
                  <span>${esc(fn)}</span>
                  <span style="color:${isInf ? "var(--inf)" : "var(--pri)"}">${val.toLocaleString("en-US")} pers. (${pct}%)</span>
                </div>
                <div class="drill-bar-bg"><div class="drill-bar-fg ${isInf ? "inf" : ""}" style="width:${pct}%"></div></div>
              </div>
            `;
      }).join("") : `<div class="m" style="text-align:center;padding:12px">Sin detalle por fundo para ${esc(title)}</div>`}
        </div>
      `;
    };

    const d7StartLbl = dias7[0]?.lbl || "";
    const d7EndLbl = dias7[dias7.length - 1]?.lbl || "";
    const d5StartLbl = dias5Aju[0]?.lbl || "";
    const d5EndLbl = dias5Aju[dias5Aju.length - 1]?.lbl || "";

    body.innerHTML = `
      <div class="kpis kpis-6">
        <div class="kpi"><span class="m">Personal del día</span><b>${totAsisHoy.toLocaleString("en-US")}</b></div>
        <div class="kpi"><span class="m">Total personas tareadas</span><b>${dniSetHoy.size.toLocaleString("en-US")}</b></div>
        <div class="kpi"><span class="m">Total indirectos</span><b>${totIndirectos.toLocaleString("en-US")}</b></div>
        <div class="kpi"><span class="m">Kilos proyectados (${fmtDMY(fAct).slice(0, 5)})</span><b>${Math.round(kgProyHoy).toLocaleString("en-US")}</b></div>
        <div class="kpi"><span class="m">Ajuste hoy (Kg)</span><b>${Math.round(kgAjuHoy).toLocaleString("en-US")}</b></div>
        <div class="kpi"><span class="m">Kg Final (${fmtDMY(fAct).slice(0, 5)})</span><b>${Math.round(kgFinalHoy).toLocaleString("en-US")}</b></div>
      </div>

      <div class="dash-grid">
        <div class="card">
          <div class="row sp" style="margin-bottom:6px">
            <div>
              <div style="font-weight:800;font-size:12px">${ds.drillCargo ? `Asistencia · ${esc(ds.drillCargo)} por Fundo` : "Distribución por Categoría de Cargos"}</div>
              <div class="m" style="font-size:10px">${ds.drillCargo ? "Detalle por fundo" : `Asistencia del ${fmtDMY(fAct)} · Total ${totAsisHoy} personas`}</div>
            </div>
            ${ds.drillCargo ? `<button type="button" id="d-back-cargo" class="btn btn-s btn-xs">← Todos los cargos</button>` : ""}
          </div>
          ${ds.drillCargo ? renderDrillBox(ds.drillCargo, cargoByFundo[ds.drillCargo], false) : (totAsisHoy > 0 ? `
            <div class="pie-wrap">
              <svg class="pie-svg" viewBox="0 0 160 160">
                ${pieSlices.filter(s => s.v > 0).map(s => `<path d="${arcPath(80, 80, 68, s.start, s.end)}" fill="${s.color}" stroke="var(--card)" stroke-width="1.5" data-dcargo="${esc(s.k)}" style="cursor:pointer" />`).join("")}
                <circle cx="80" cy="80" r="34" fill="var(--card)" />
                <text x="80" y="77" text-anchor="middle" fill="var(--txt)" font-size="14" font-weight="800">${totAsisHoy}</text>
                <text x="80" y="91" text-anchor="middle" fill="var(--mut)" font-size="9" font-weight="700">personas</text>
              </svg>
              <div class="pie-leg">
                ${pieSlices.map(s => `
                  <div class="pie-item clickable" data-dcargo="${esc(s.k)}">
                    <span style="display:flex;align-items:center;gap:5px;min-width:0"><i class="pie-dot" style="background:${s.color}"></i><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.k)}</span></span>
                    <b>${s.v} (${s.pct}%)</b>
                  </div>
                `).join("")}
              </div>
            </div>
          ` : `<div class="m" style="padding:14px;text-align:center">Sin asistencia registrada para ${fmtDMY(fAct)}</div>`)}
        </div>

        <div class="card">
          <div class="row sp" style="margin-bottom:6px">
            <div>
              <div style="font-weight:800;font-size:12px">${ds.drillLabor ? `Distribución por Labor · ${esc(ds.drillLabor)} por Fundo` : `Distribución por Labor · ${fmtDMY(fAct)}`}</div>
              <div class="m" style="font-size:10px">${ds.drillLabor ? "Detalle por fundo" : `Asistencia por labor (${totAsisHoy} personas)`}</div>
            </div>
            ${ds.drillLabor ? `<button type="button" id="d-back-labor" class="btn btn-s btn-xs">← Todas las labores</button>` : ""}
          </div>
          ${ds.drillLabor
        ? renderDrillBox(ds.drillLabor, cargoByFundo[ds.drillLabor], true)
        : (totAsisHoy > 0
          ? renderChartCanvas(
            laborArr.map(([lb, cnt]) => ({ key: lb, lbl: lb.length > 10 ? lb.slice(0, 9) + "…" : lb, val: cnt })),
            { type: "bar", isInf: false, clickAttr: "data-dlabor", fmtVal: v => String(v), color: "#10b981" }
          )
          : `<div class="m" style="padding:14px;text-align:center">Sin asistencia registrada para ${fmtDMY(fAct)}</div>`
        )
      }
        </div>

        <div class="dash-grid-2">
          <div class="card">
            <div class="row sp" style="margin-bottom:4px">
              <div>
                <div style="font-weight:800;font-size:12px">${ds.drillPersFecha ? `Personal ${fmtDMY(ds.drillPersFecha)} por Fundo` : "Personal Diario · 7 Días"}</div>
                <div class="m" style="font-size:10px">${ds.drillPersFecha ? "Desglose por fundo" : `Del ${d7StartLbl} al ${d7EndLbl}`}</div>
              </div>
              <div class="row" style="gap:4px">
                ${ds.drillPersFecha ? `<button type="button" id="d-back-pers" class="btn btn-s btn-xs">← 7 días</button>` : ""}
                <button type="button" id="d-tog-pers" class="btn ${ds.persChartType === "bar" ? "" : "btn-s"} btn-xs">Barras</button>
                <button type="button" id="d-tog-pers-c" class="btn ${ds.persChartType === "curve" ? "" : "btn-s"} btn-xs">Curva</button>
              </div>
            </div>
            ${ds.drillPersFecha
        ? renderDrillBox(fmtDMY(ds.drillPersFecha), persByFundoFecha[ds.drillPersFecha], false)
        : renderChartCanvas(
          dias7.map(d => ({ key: d.iso, lbl: d.lbl, val: d.val })),
          { type: ds.persChartType, isInf: false, clickAttr: "data-dpers", fmtVal: v => String(v), color: "#10b981" }
        )
      }
          </div>

          <div class="card">
            <div class="row sp" style="margin-bottom:4px">
              <div>
                <div style="font-weight:800;font-size:12px">Ajuste Diario · 5 Días (Solo Kilos)</div>
                <div class="m" style="font-size:10px">Del ${d5StartLbl} al ${d5EndLbl}</div>
              </div>
              <div class="row" style="gap:4px">
                <button type="button" id="d-tog-aju" class="btn ${ds.ajuChartType === "bar" ? "" : "btn-s"} btn-xs">Barras</button>
                <button type="button" id="d-tog-aju-c" class="btn ${ds.ajuChartType === "curve" ? "" : "btn-s"} btn-xs">Curva</button>
              </div>
            </div>
            ${renderChartCanvas(
        dias5Aju.map(d => ({ key: d.iso, lbl: d.lbl, val: d.val })),
        {
          type: ds.ajuChartType,
          isInf: true,
          clickAttr: "",
          fmtVal: v => Math.round(v).toLocaleString("en-US"),
          color: "#0ea5e9"
        }
      )}
          </div>
        </div>

        <div class="card dash-span-2">
          <div class="row sp" style="margin-bottom:6px">
            <div style="font-weight:800;font-size:12px">Cumplimiento de Envío por Supervisor (${fmtDMY(fAct)})</div>
            <span class="badge b-env">${enviaronHoy.filter(u => u.t || u.a || u.aj || u.pr || u.kf).length}/${enviaronHoy.length} activos</span>
          </div>
          <div class="table-wrap"><table class="res-tbl">
            <thead><tr><th>Supervisor</th><th>Fundo</th><th>Tareo</th><th>Asist.</th><th>Ajuste</th><th>Proy.</th><th>Kg Final</th></tr></thead>
            <tbody>${enviaronHoy.length ? enviaronHoy.map(u => `
              <tr>
                <td><b>${esc(u.nombre)}</b></td>
                <td>${esc(u.fundo)}</td>
                <td><span class="st-pill ${u.t ? "st-ok" : "st-no"}">${u.t ? "✓" : "—"}</span></td>
                <td><span class="st-pill ${u.a ? "st-ok" : "st-no"}">${u.a ? "✓" : "—"}</span></td>
                <td><span class="st-pill ${u.aj ? "st-ok" : "st-no"}">${u.aj ? "✓" : "—"}</span></td>
                <td><span class="st-pill ${u.pr ? "st-ok" : "st-no"}">${u.pr ? "✓" : "—"}</span></td>
                <td><span class="st-pill ${u.kf ? "st-ok" : "st-no"}">${u.kf ? "✓" : "—"}</span></td>
              </tr>
            `).join("") : `<tr><td colspan="7" class="m" style="text-align:center;padding:10px">Sin supervisores en el filtro seleccionado</td></tr>`}</tbody>
          </table></div>
        </div>
      </div>
    `;

    body.querySelectorAll("[data-dcargo]").forEach(el => {
      el.onclick = () => { ds.drillCargo = el.dataset.dcargo; buildCharts(pack); };
    });
    if ($("d-back-cargo")) $("d-back-cargo").onclick = () => { ds.drillCargo = null; buildCharts(pack); };

    body.querySelectorAll("[data-dlabor]").forEach(el => {
      el.onclick = () => { ds.drillLabor = el.dataset.dlabor; buildCharts(pack); };
    });
    if ($("d-back-labor")) $("d-back-labor").onclick = () => { ds.drillLabor = null; buildCharts(pack); };

    body.querySelectorAll("[data-dpers]").forEach(el => {
      el.onclick = () => { ds.drillPersFecha = el.dataset.dpers; buildCharts(pack); };
    });
    if ($("d-back-pers")) $("d-back-pers").onclick = () => { ds.drillPersFecha = null; buildCharts(pack); };

    if ($("d-tog-pers")) $("d-tog-pers").onclick = () => {
      ds.persChartType = "bar";
      saveDashChartPrefs();
      buildCharts(pack);
    };
    if ($("d-tog-pers-c")) $("d-tog-pers-c").onclick = () => {
      ds.persChartType = "curve";
      saveDashChartPrefs();
      buildCharts(pack);
    };
    if ($("d-tog-aju")) $("d-tog-aju").onclick = () => {
      ds.ajuChartType = "bar";
      saveDashChartPrefs();
      buildCharts(pack);
    };
    if ($("d-tog-aju-c")) $("d-tog-aju-c").onclick = () => {
      ds.ajuChartType = "curve";
      saveDashChartPrefs();
      buildCharts(pack);
    };
  };

  if (!silentBg || !$("dash-body")) {
    pane.innerHTML = `
      <div class="card">
        <div class="row sp" style="gap:6px">
          <div class="row" style="gap:6px;flex-wrap:nowrap">
            <input type="date" id="dash-fec" value="${fAct}" />
            <button id="dash-ref" type="button" class="btn btn-inf btn-xs">↻ Actualizar</button>
          </div>
          <select id="dash-fundo" class="dash-fundo-sel" title="Filtrar por fundo">
            <option value="">Todas las zonas y fundos</option>
            ${allowedFundos.map(f => `<option value="${esc(f)}" ${fundoKey(f) === fundoKey(ds.fundoFilter) ? "selected" : ""}>${esc(f)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div id="dash-body"></div>
    `;

    $("dash-fec").onchange = e => {
      if (e.target.value) {
        ds.fecha = e.target.value;
        ds.drillCargo = null;
        ds.drillLabor = null;
        ds.drillPersFecha = null;
        renderDashboard(++S.token, true, false);
      }
    };
    $("dash-fundo").onchange = e => {
      ds.fundoFilter = e.target.value;
      buildCharts(ds.cache[fAct] || { asis: [], tar: [], aju: [], proy: [], kgf: [] });
    };
    $("dash-ref").onclick = () => {
      $("dash-ref").disabled = true;
      renderDashboard(++S.token, true, false);
    };
  }

  const initialPack = ds.cache[fAct] || cached?.pack || { asis: [], tar: [], aju: [], proy: [], kgf: [] };

  const mergeWithConsCache = (apiArr, tipoKey, rangeFrom = null, rangeTo = null) => {
    const map = new Map();
    collectSharedCachedRecords(tipoKey, "2020-01-01", "2099-12-31").forEach(item => {
      if (item && item.fecha && hasValidRecRows(item, tipoKey)) map.set(`${item.fecha}_${item.pin || item.usuario || ""}`, item);
    });
    if (Array.isArray(apiArr)) {
      if (rangeFrom && rangeTo) {
        const validIds = new Set();
        apiArr.forEach(item => {
          if (item && item.fecha && hasValidRecRows(item, tipoKey)) {
            validIds.add(`${item.fecha}_${item.pin || item.usuario || ""}`);
          }
        });
        for (const k of [...map.keys()]) {
          const it = map.get(k);
          if (it && it.fecha >= rangeFrom && it.fecha <= rangeTo && !validIds.has(k)) {
            map.delete(k);
            purgeSharedRecordCache(tipoKey, it.fecha, it.pin);
          }
        }
      }
      apiArr.forEach(item => {
        if (!item || !item.fecha) return;
        const id = `${item.fecha}_${item.pin || item.usuario || ""}`;
        if (!hasValidRecRows(item, tipoKey)) {
          map.delete(id);
          return;
        }
        map.set(id, item);
      });
    }
    return [...map.values()];
  };

  const livePack = {
    asis: mergeWithConsCache(initialPack.asis, "asistencia"),
    tar: mergeWithConsCache(initialPack.tar, "tareos"),
    aju: mergeWithConsCache(initialPack.aju, "ajuste"),
    proy: mergeWithConsCache(initialPack.proy, "proyeccion"),
    kgf: mergeWithConsCache(initialPack.kgf, "kg_final")
  };
  ds.cache[fAct] = livePack;
  if (!silentBg) buildCharts(livePack);

  const dashReqId = (ds.reqId = (ds.reqId || 0) + 1);
  const syncSlice = (packKey, tipoKey, arr, rangeFrom = null, rangeTo = null) => {
    if (ds.fecha !== fAct || ds.reqId !== dashReqId) return;
    livePack[packKey] = mergeWithConsCache(arr, tipoKey, rangeFrom, rangeTo);
    ds.cache[fAct] = livePack;
    store.set(ck, { pack: livePack, ts: Date.now() });
    if (S.activeTab === "dashboard") buildCharts(livePack);
  };

  Promise.allSettled([
    fetchTurboRecords("asistencia", fAct, fAct, arr => syncSlice("asis", "asistencia", arr, fAct, fAct), 10000)
      .then(arr => syncSlice("asis", "asistencia", arr, fAct, fAct)),
    fetchTurboRecords("proyeccion", fAct, fAct, arr => syncSlice("proy", "proyeccion", arr, fAct, fAct), 10000)
      .then(arr => syncSlice("proy", "proyeccion", arr, fAct, fAct)),
    fetchTurboRecords("proyeccion", fManana, fManana, arr => syncSlice("proy", "proyeccion", arr, fManana, fManana), 10000)
      .then(arr => syncSlice("proy", "proyeccion", arr, fManana, fManana)),
    fetchTurboRecords("kg_final", fAct, fAct, arr => syncSlice("kgf", "kg_final", arr, fAct, fAct), 10000)
      .then(arr => syncSlice("kgf", "kg_final", arr, fAct, fAct)),
    fetchTurboRecords("ajuste", fAct, fAct, arr => syncSlice("aju", "ajuste", arr, fAct, fAct), 10000)
      .then(arr => syncSlice("aju", "ajuste", arr, fAct, fAct)),
    fetchTurboRecords("tareos", fAct, fAct, arr => syncSlice("tar", "tareos", arr, fAct, fAct), 10000)
      .then(arr => syncSlice("tar", "tareos", arr, fAct, fAct))
  ]).then(() => {
    if (ds.fecha !== fAct || ds.reqId !== dashReqId) return;
    return Promise.allSettled([
      api({ accion: "listarConsolidado", tipo: "asistencia", desde: d7, hasta: fAct }, { timeout: 14000 })
        .then(r => { if (r?.ok && Array.isArray(r.data)) syncSlice("asis", "asistencia", r.data, d7, fAct); }),
      api({ accion: "listarReportes", tipo: "ajuste", desde: d7, hasta: fAct }, { timeout: 14000 })
        .then(r => { if (r?.ok && Array.isArray(r.data)) syncSlice("aju", "ajuste", r.data, d7, fAct); }),
      api({ accion: "listarConsolidado", tipo: "tareos", desde: d7, hasta: fAct }, { timeout: 14000 })
        .then(r => { if (r?.ok && Array.isArray(r.data)) syncSlice("tar", "tareos", r.data, d7, fAct); }),
      api({ accion: "listarReportes", tipo: "proyeccion", desde: fAct, hasta: fFuturoAct }, { timeout: 14000 })
        .then(r => { if (r?.ok && Array.isArray(r.data)) syncSlice("proy", "proyeccion", r.data, fAct, fFuturoAct); })
    ]);
  }).finally(() => {
    if ($("dash-ref")) $("dash-ref").disabled = false;
  });
}

// =========================================================================
// ARRANQUE INICIAL
// =========================================================================
function setMode(demo) {
  const previousMode = S.demo;
  S.demo = Boolean(demo);
  try {
    setApiDemoMode(S.demo, DEMO);
  } catch (error) {
    S.demo = previousMode;
    setSync("No se pudo iniciar el modo seleccionado", true);
    toast(error.message || "No se pudo iniciar el modo seleccionado");
    return;
  }
  $("m-script").className = !S.demo ? "on-s" : "";
  $("m-demo").className = S.demo ? "on-d" : "";
  setSync(S.demo ? "Modo Demo" : "PostgreSQL API", S.demo);
  if (S.demo) {
    mergeUsers(DEMO.users, true);
    S.personal = DEMO.personal.slice();
    S.labores = DEMO.labores.slice();
    S.zonasFundos = DEMO.zf.slice();
    S.M = { ciclos: DEMO.maestros.ciclos.slice(), formatos: DEMO.maestros.formatos.slice(), destinos: DEMO.maestros.destinos.slice() };
    rebuildIndexes();
  } else {
    hydrateCache();
  }
  if (previousMode !== S.demo && S.userId) {
    if (S.dash?.timer) clearInterval(S.dash.timer);
    resetUserWorkspaceState();
    S.userId = null;
    S.nombre = "";
    S.rol = "supervisor";
    S.zona = "";
    S.zonas = [];
    S.fundo = "";
    S.fundos = [];
    renderLogin();
    return;
  }
  if (S.userId) {
    const hit = (S.users || []).find(u => String(u.id) === String(S.userId));
    if (hit) applyUser(hit);
    renderShell();
    if (!S.demo) launchMasterSyncImmediate(getUserKey());
  } else {
    renderLogin();
  }
}

$("btn-theme").onclick = () => {
  const next = document.body.classList.contains("light") ? "dark" : "light";
  store.setRaw(CK.TH, next);
  applyTheme(next);
};
$("m-script").onclick = () => setMode(false);
$("m-demo").onclick = () => setMode(true);

window.addEventListener("resize", () => {
  const isPc = !isMobileOrAndroidDevice();
  const wasPc = document.body.classList.contains("is-desktop");
  if (isPc !== wasPc) {
    if (S.userId) renderShell();
    else renderLogin();
  }
});

(function init() {
  applyTheme(store.getRaw(CK.TH, "light"));
  applyBg(store.getRaw(CK.BG, ""));
  hydrateCache();
  if ($("m-script")) $("m-script").className = "on-s";
  setSync("PostgreSQL API", false);

  const savedUser = getSavedDesktopSession();
  if (savedUser && getToken()) {
    applyUser(savedUser);
    renderShell();
    launchMasterSyncImmediate(getUserKey());
    return;
  }
  renderLogin();
})();