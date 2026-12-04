function dataUrlToFile(dataUrl, filename) {
  const parts = String(dataUrl || "").split(",");
  const mime = (parts[0].match(/:(.*?);/) || [])[1] || "image/png";
  const bin = atob(parts[1] || "");
  const len = bin.length;
  const u8 = new Uint8Array(len);
  for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
  return new File([u8], filename, { type: mime });
}

function formatShareHeader(nombreReporte, filas, fechaIso) {
  const fundos = uniq((filas || []).map(r => String(r?.fundo || "").trim()).filter(Boolean));
  const fundoTxt = fundos.length ? fundos.join(", ") : (parseList(S.fundo).filter(f => normK(f) !== "TODOS").join(", ") || "General");
  const fecShort = fechaIso && /^\d{4}-\d{2}-\d{2}$/.test(String(fechaIso)) ? fmtDMY2(fechaIso) : String(fechaIso || fmtDMY2(hoyISO()));
  return `*${nombreReporte} ${fundoTxt} (${fecShort})*`;
}


// =========================================================================
// GENERADOR DE IMÁGENES PNG Y EXCEL SAP / REPORTES
// =========================================================================
const PNG_PALETTES = {
  asistencia: { hdr: "#1e293b", sub: "#cbd5e1", th: "#334155", totBg: "#e2e8f0", totFg: "#0f172a" }, // Gris oscuro
  ajuste: { hdr: "#0284c7", sub: "#e0f2fe", th: "#0ea5e9", totBg: "#e0f2fe", totFg: "#0369a1" }, // Celeste
  proyeccion: { hdr: "#064e3b", sub: "#a7f3d0", th: "#059669", totBg: "#d1fae5", totFg: "#064e3b" }, // Verde oscuro
  kg_final: { hdr: "#1e3a8a", sub: "#bfdbfe", th: "#1d4ed8", totBg: "#dbeafe", totFg: "#1e3a8a" }  // Azul oscuro
};

function renderTablaPng(titulo, subtitulo, cols, rows, themeKey = "proyeccion") {
  const pal = PNG_PALETTES[themeKey] || PNG_PALETTES.proyeccion;
  const pad = 24;
  const rowH = 30;
  const hdrH = 74;
  const thH = 34;
  const colW = Math.max(96, Math.floor(920 / Math.max(cols.length, 1)));
  const W = Math.max(700, pad * 2 + cols.length * colW);
  const H = hdrH + thH + Math.max(rows.length, 1) * rowH + pad;
  const cv = document.createElement("canvas");
  cv.width = W * 2;
  cv.height = H * 2;
  const ctx = cv.getContext("2d");
  ctx.scale(2, 2);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = pal.hdr;
  ctx.fillRect(0, 0, W, hdrH);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 17px -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif";
  ctx.fillText(titulo, pad, 30);

  ctx.fillStyle = pal.sub;
  ctx.font = "600 12px -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif";
  ctx.fillText(subtitulo, pad, 52);

  const yTh = hdrH;
  ctx.fillStyle = pal.th;
  ctx.fillRect(pad, yTh, W - pad * 2, thH);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 11px -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif";
  cols.forEach((c, ci) => {
    ctx.fillText(String(c || "").toUpperCase(), pad + ci * colW + 7, yTh + 21);
  });

  rows.forEach((r, ri) => {
    const y = yTh + thH + ri * rowH;
    const isLast = ri === rows.length - 1 && String(r[0] || "").toUpperCase().includes("TOTAL");
    ctx.fillStyle = isLast ? pal.totBg : (ri % 2 === 0 ? "#f8fafc" : "#ffffff");
    ctx.fillRect(pad, y, W - pad * 2, rowH);
    ctx.strokeStyle = "#e2e8f0";
    ctx.strokeRect(pad, y, W - pad * 2, rowH);
    ctx.fillStyle = isLast ? pal.totFg : "#0f172a";
    ctx.font = isLast ? "bold 11.5px -apple-system, sans-serif" : "600 11px -apple-system, sans-serif";
    r.forEach((val, ci) => {
      const txt = String(val ?? "");
      ctx.fillText(txt.length > 20 ? txt.slice(0, 19) + "…" : txt, pad + ci * colW + 7, y + 19);
    });
  });

  return cv.toDataURL("image/png");
}

function descargarTareoSAP(filas, fechaTag) {
  if (typeof XLSX === "undefined") return toast("Cargando librería Excel...");
  const valid = (filas || []).filter(r => normDni(r.dni));
  if (!valid.length) return toast("No hay filas válidas para exportar");

  const fmtSAPTime = mins => {
    const hh = Math.floor(mins / 60);
    const mm = Math.round(mins % 60);
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00:00`;
  };

  const fmtSAPDate = iso => {
    const p = String(iso || "").split("-");
    return p.length === 3 ? `${Number(p[2])}/${Number(p[1])}/${p[0]}` : String(iso || "");
  };

  const aoa = [[
    "Ubicacion",
    "Labor",
    "DNI",
    "Hora_Inicio",
    "Hora_InicioRefrigerio",
    "Hora_FinRefrigerio",
    "Fecha_Inicio",
    "Fecha_Fin",
    "Hora_Fin",
    "Avance",
    "Unidad_de_Medida",
    "Observacion"
  ]];

  valid.forEach(r => {
    const codLabor = String(r.codigo || "").trim();
    const ubicacion = codLabor === "11000" ? "B01-B04-BI" : "LLENAR";
    const dni = normDni(r.dni);
    const hrs = Math.max(0, toNum(r.horas) || 8);

    // Inicio siempre 08:00 (480 min). Si pasa de 4h (llega o pasa las 12:00), suma 1h de refrigerio (12:00 a 13:00).
    const iniMins = 8 * 60;
    const tieneRefri = hrs > 4;
    const finMins = iniMins + Math.round(hrs * 60) + (tieneRefri ? 60 : 0);

    const horaInicio = "08:00:00:00";
    const horaIniRefri = tieneRefri ? "12:00:00:00" : "";
    const horaFinRefri = tieneRefri ? "13:00:00:00" : "";
    const horaFin = fmtSAPTime(finMins);

    const fIso = r.fecha || (fechaTag.length === 10 ? fechaTag : hoyISO());
    const fechaSap = fmtSAPDate(fIso);
    const fundo = String(r.fundo || S.fundo || "").trim();

    aoa.push([
      ubicacion,
      codLabor,
      dni,
      horaInicio,
      horaIniRefri,
      horaFinRefri,
      fechaSap,
      fechaSap,
      horaFin,
      0,
      0,
      fundo
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Tareo_SAP");
  XLSX.writeFile(wb, `Tareo_SAP_${fechaTag}.xlsx`);
}

function repExcel(tp, filas, fechaTag) {
  if (typeof XLSX === "undefined") return toast("Cargando Excel...");
  const m = repMeta(tp);
  const aoa = [];
  if (tp === "kg_final") {
    aoa.push(["Semana", "Fecha", "Tipo", "Fundo", "Módulo", "Variedad", "Ciclo", "Responsable", "Formato", "Destino", "Frecuencia", "Ha", "Jornales (Cosechador)", "Kilos", "Kg/Ha", "Kg/Jornales", "Hra Inicio", "Hra Fin", "Jns Totales", "Hora Inicio 2", "Hora Fin 2"]);
    (filas || []).forEach(r => {
      const fIso = r.fecha || fechaTag;
      const c = repCalc(r, tp);
      const hIni2 = r.hraInicio || "08:00";
      const hFin2 = r.hraFin || "17:00";
      const hraNet = calcHorasNetas(hIni2, hFin2);
      aoa.push([
        isoWeek(fIso),
        fmtDMY(fIso),
        "Cosecha",
        r.fundo || "",
        r.modulo || "",
        r.variedad || "",
        r.ciclo || "",
        r.responsable || S.nombre || "",
        r.formato || "",
        r.destino || "",
        toNum(getFrecuenciaVal(r)),
        Number(c.ha.toFixed(2)),
        c.jn,
        Math.round(c.kilos),
        Math.round(c.kgHa),
        Math.round(c.prom),
        hraNet.toFixed(1),
        hraNet.toFixed(1),
        c.jn,
        hIni2.length === 5 ? hIni2 + ":00" : hIni2,
        hFin2.length === 5 ? hFin2 + ":00" : hFin2
      ]);
    });
  } else if (tp === "proyeccion") {
    aoa.push(["Semana", "Fecha", "Tipo", "Fundo", "Módulo", "Variedad", "Ciclo", "Formato", "Destino", "Días de Reingreso", "Ha", "Kg/Ha", "Jornales (Cosechador)", "Kilos", "Kg/Jornales"]);
    (filas || []).forEach(r => {
      const fIso = r.fecha || fechaTag;
      const c = repCalc(r, tp);
      aoa.push([
        isoWeek(fIso),
        fmtDMY(fIso),
        "Cosecha",
        r.fundo || "",
        r.modulo || "",
        r.variedad || "",
        r.ciclo || "",
        r.formato || S.M.formatos[0] || "Granel",
        r.destino || S.M.destinos[0] || "USA",
        toNum(getFrecuenciaVal(r)),
        Number(c.ha.toFixed(2)),
        Math.round(c.kgHa),
        c.jn,
        Math.round(c.kilos),
        Number(c.prom.toFixed(1))
      ]);
    });
  } else {
    aoa.push(["Semana", "Fecha", "Tipo", "Fundo", "Módulo", "Variedad", "Ciclo", "Responsable", "Formato", "Destino", "Días de Reingreso", "Ha", "Kg/Ha", "Jornales (Cosechador)", "Kilos", "Kg/Jornales"]);
    (filas || []).forEach(r => {
      const fIso = r.fecha || fechaTag;
      const c = repCalc(r, tp);
      aoa.push([
        isoWeek(fIso),
        fmtDMY(fIso),
        "Cosecha",
        r.fundo || "",
        r.modulo || "",
        r.variedad || "",
        r.ciclo || "",
        r.responsable || S.nombre || "",
        r.formato || "",
        r.destino || "",
        toNum(getFrecuenciaVal(r)),
        Number(c.ha.toFixed(2)),
        Math.round(c.kgHa),
        c.jn,
        Math.round(c.kilos),
        Number(c.prom.toFixed(1))
      ]);
    });
  }
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, m.short);
  XLSX.writeFile(wb, `${m.short.replace(/\s+/g, "_")}_${fechaTag}.xlsx`);
}

function repImagen(tp, filas, fechaTag, fechaIso) {
  const m = repMeta(tp);
  const valid = (filas || []).filter(r => toNum(r.ha) > 0 || toNum(r.jornales) > 0 || toNum(r.kilos) > 0 || toNum(r.kgHa) > 0);
  if (!valid.length) return toast("No hay filas con datos para generar imagen");

  let cols = [], rows = [];
  let totHa = 0, totJn = 0, totKg = 0;

  if (tp === "kg_final") {
    cols = ["Fundo", "Mód", "Variedad", "Ciclo", "Formato", "Destino", "Frec.", "Ha", "Jorn.", "Kilos", "Kg/Ha", "Kg/Jn", "Horario"];
    rows = valid.map(r => {
      const c = repCalc(r, tp);
      const frec = getFrecuenciaVal(r);
      totHa += c.ha; totJn += c.jn; totKg += c.kilos;
      return [r.fundo, r.modulo, r.variedad, r.ciclo || "—", r.formato, r.destino, frec || "—", c.ha.toFixed(2), c.jn, Math.round(c.kilos).toLocaleString("en-US"), Math.round(c.kgHa), Math.round(c.prom), `${r.hraInicio || "08:00"}-${r.hraFin || "17:00"}`];
    });
    const promTot = totJn > 0 ? Math.round(totKg / totJn) : 0;
    rows.push(["TOTAL", `${valid.length} mód.`, "—", "—", "—", "—", "—", totHa.toFixed(2), totJn, Math.round(totKg).toLocaleString("en-US"), totHa > 0 ? Math.round(totKg / totHa) : 0, promTot, "—"]);
  } else if (tp === "proyeccion") {
    cols = ["Fecha", "Fundo", "Mód", "Variedad", "Ciclo", "D.Reing", "Ha", "Kg/Ha", "Jorn.", "Kilos", "Kg/Jn"];
    rows = valid.map(r => {
      const c = repCalc(r, tp);
      const frec = getFrecuenciaVal(r);
      totHa += c.ha; totJn += c.jn; totKg += c.kilos;
      return [fmtDMY(r.fecha || fechaIso), r.fundo, r.modulo, r.variedad, r.ciclo || "—", frec || "—", c.ha.toFixed(2), Math.round(c.kgHa), c.jn, Math.round(c.kilos).toLocaleString("en-US"), c.prom.toFixed(1)];
    });
    const promTot = totJn > 0 ? (totKg / totJn).toFixed(1) : "0.0";
    rows.push(["TOTAL", `${valid.length} mód.`, "—", "—", "—", "—", totHa.toFixed(2), totHa > 0 ? Math.round(totKg / totHa) : 0, totJn, Math.round(totKg).toLocaleString("en-US"), promTot]);
  } else {
    cols = ["Fecha", "Fundo", "Mód", "Variedad", "Ciclo", "Formato", "Destino", "D.Reing", "Ha", "Kg/Ha", "Jorn.", "Kilos", "Kg/Jn"];
    rows = valid.map(r => {
      const c = repCalc(r, tp);
      const frec = getFrecuenciaVal(r);
      totHa += c.ha; totJn += c.jn; totKg += c.kilos;
      return [fmtDMY(r.fecha || fechaIso), r.fundo, r.modulo, r.variedad, r.ciclo || "—", r.formato, r.destino, frec || "—", c.ha.toFixed(2), Math.round(c.kgHa), c.jn, Math.round(c.kilos).toLocaleString("en-US"), c.prom.toFixed(1)];
    });
    const promTot = totJn > 0 ? Math.round(totKg / totJn) : 0;
    rows.push(["TOTAL", `${valid.length} mód.`, "—", "—", "—", "—", "—", totHa.toFixed(2), totJn, Math.round(totKg).toLocaleString("en-US"), totHa > 0 ? Math.round(totKg / totHa) : 0, promTot, "—"]);
  }

  const url = renderTablaPng(`${m.title.toUpperCase()} · ${fechaTag}`, `Responsable: ${S.nombre}`, cols, rows, tp);
  const cap = formatShareHeader(m.title, valid, fechaIso || fechaTag);
  abrirModalImagen(`${m.title} · ${fechaTag}`, `Total: ${Math.round(totKg).toLocaleString("en-US")} kg · ${totJn} jornales`, url, `${m.short.replace(/\s+/g, "_")}_${fechaTag}.png`, cap);
}

function exportarConsolidado(rs, inScope) {
  if (typeof XLSX === "undefined") return toast("Cargando Excel...");
  const recs = (rs.data || []).filter(inScope);
  const tag = `${rs.desde}_a_${rs.hasta}`;
  if (rs.tipo === "tareos") {
    const aoa = [["FECHA", "C.LABOR", "LABOR", "DNI", "NOMBRES", "HORAS", "FUNDO", "USUARIO"]];
    recs.forEach(r => (r.filas || []).forEach(f => { if (normDni(f.dni)) aoa.push([fmtDMY(r.fecha), f.codigo, f.labor, f.dni, f.nombre, toNum(f.horas), r.fundo, r.usuario]); }));
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Consolidado_Tareos");
    XLSX.writeFile(wb, `Consolidado_Tareos_${tag}.xlsx`);
  } else if (rs.tipo === "asistencia") {
    const aoa = [["FECHA", "FUNDO", "GRUPO", "SUPERVISOR", "COSECHA", "SUP. CICLO", "SUP. CUADRILLA", "JABERO", "LIMPIEZA", "RIEGO", "OTROS", "TOTAL", "USUARIO"]];
    recs.forEach(r => (r.filas || []).forEach(f => aoa.push([fmtDMY(r.fecha), f.fundo, f.grupo, f.supervisor, toNum(f.cosecha), toNum(f.supCiclo), toNum(f.supCuadrilla), toNum(f.jabero), toNum(f.limpieza), toNum(f.riego), toNum(f.otros), totAsis(f), r.usuario])));
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Consolidado_Asistencia");
    XLSX.writeFile(wb, `Consolidado_Asistencia_${tag}.xlsx`);
  } else {
    const rows = [];
    recs.forEach(r => (r.filas || []).forEach(f => rows.push({ ...f, fecha: f.fecha || r.fecha, responsable: f.responsable || r.usuario })));
    repExcel(rs.tipo, rows, tag);
  }
}

function descargarImagenPng(dataUrl, filename) {
  try {
    const a = document.createElement("a");
    a.download = filename;
    a.href = dataUrl;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast("Imagen PNG descargada");
  } catch (_) {
    window.open(dataUrl, "_blank");
  }
}
