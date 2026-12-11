// ==================== CONEXIÓN A BACKEND SPRING BOOT + JWT ====================
const API_BASE = ['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? `${window.location.origin}/api`
    : 'https://reportescosechav2.onrender.com/api';
let _cacheMaestros = null;
const DEMO_DB_KEY = 'reportes_demo_db_v1';
const SESSION_AUTH_KEY = 'reportes_session_authenticated';
let _demoMode = false;
let _demoUser = null;
let _demoSeed = {};
let _demoDb = null;

function getJwtToken() {
    return localStorage.getItem('jwt_token') || '';
}

function hasSessionAuthentication() {
    try {
        return localStorage.getItem(SESSION_AUTH_KEY) === '1';
    } catch {
        return false;
    }
}

function setSessionAuthentication(authenticated) {
    try {
        if (authenticated) localStorage.setItem(SESSION_AUTH_KEY, '1');
        else localStorage.removeItem(SESSION_AUTH_KEY);
    } catch {
        if (authenticated) throw new Error('No se pudo guardar el estado de sesión en esta pestaña');
    }
}

function getToken() {
    if (_demoMode) return _demoUser ? 'demo-session' : '';
    return getJwtToken() || (hasSessionAuthentication() ? 'session-authenticated' : '');
}

function setToken(token) {
    if (_demoMode) {
        if (!token) _demoUser = null;
        return;
    }
    if (token) {
        localStorage.setItem('jwt_token', token);
        setSessionAuthentication(false);
    } else {
        localStorage.removeItem('jwt_token');
        setSessionAuthentication(false);
    }
}

function getStoredUser() {
    if (_demoMode) return _demoUser ? { ..._demoUser } : null;
    try {
        const raw = localStorage.getItem('jwt_user');
        return raw ? JSON.parse(raw) : null;
    } catch (_) {
        return null;
    }
}

function setStoredUser(user) {
    if (_demoMode) {
        if (!user) {
            _demoUser = null;
            return;
        }
        _demoUser = { ...user };
        delete _demoUser.pin;
        delete _demoUser.pinHash;
        return;
    }
    if (user) {
        const clean = { ...user };
        delete clean.pin;
        delete clean.pinHash;
        localStorage.setItem('jwt_user', JSON.stringify(clean));
    } else {
        localStorage.removeItem('jwt_user');
    }
}

function cloneData(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
}

function saveDemoDatabase() {
    if (!_demoDb) throw new Error('El modo Demo no está inicializado');
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(_demoDb));
}

function loadDemoDatabase(seed) {
    let saved = null;
    const raw = localStorage.getItem(DEMO_DB_KEY);
    if (raw) {
        try {
            saved = JSON.parse(raw);
        } catch {
            throw new Error('Los datos locales del modo Demo están dañados. Borra el almacenamiento local de Demo para reiniciarlo.');
        }
    }

    const seededMasters = {
        personal: seed.personal || [],
        labores: seed.labores || [],
        zonasFundos: seed.zf || [],
        ciclos: seed.maestros?.ciclos || [],
        formatos: seed.maestros?.formatos || [],
        destinos: seed.maestros?.destinos || []
    };
    const users = Array.isArray(saved?.users) && saved.users.length
        ? saved.users
        : (seed.users || []);
    return {
        users: cloneData(users),
        maestros: { ...cloneData(seededMasters), ...(saved?.maestros || {}) },
        operaciones: {
            tareos: saved?.operaciones?.tareos || {},
            asistencia: saved?.operaciones?.asistencia || {},
            reportes: saved?.operaciones?.reportes || {}
        },
        almuerzos: saved?.almuerzos || {},
        maestrosPorUsuario: saved?.maestrosPorUsuario || {}
    };
}

function setApiDemoMode(enabled, seed = {}) {
    _demoMode = Boolean(enabled);
    _cacheMaestros = null;
    if (!_demoMode) {
        _demoUser = null;
        _demoSeed = {};
        _demoDb = null;
        return;
    }
    _demoSeed = seed || {};
    _demoDb = loadDemoDatabase(_demoSeed);
    if (!localStorage.getItem(DEMO_DB_KEY)) saveDemoDatabase();
}

function demoSafeUser(user) {
    const clean = { ...user };
    delete clean.pin;
    delete clean.pinHash;
    return clean;
}

function demoUserId(user = _demoUser) {
    return String(user?.id ?? user?.nombre ?? '');
}

function requireDemoUser() {
    if (!_demoUser || !_demoDb) throw new Error('Inicia sesión en el modo Demo para continuar');
    return _demoUser;
}

function demoOwnerId(requestedId) {
    const current = requireDemoUser();
    if (!requestedId || current.rol !== 'admin') return demoUserId(current);
    const target = _demoDb.users.find(user => String(user.id) === String(requestedId));
    if (!target) throw new Error('No se encontró el usuario Demo solicitado');
    return String(target.id);
}

function demoGetRecord(type, fecha, ownerId, tipoReporte = '') {
    const bucket = type === 'reportes'
        ? (_demoDb.operaciones.reportes[tipoReporte] || {})
        : _demoDb.operaciones[type];
    const record = bucket[ownerId]?.[fecha];
    return cloneData(record || {
        fecha,
        usuarioId: ownerId,
        filas: [],
        estado: 'NUEVO'
    });
}

function demoSaveRecord(type, payload, tipoReporte = '') {
    const current = requireDemoUser();
    const fecha = String(payload.fecha || hoyLima());
    const ownerId = demoOwnerId(payload.usuarioId);
    let bucket;
    if (type === 'reportes') {
        if (!['ajuste', 'proyeccion', 'kg_final'].includes(tipoReporte)) {
            throw new Error('Tipo de reporte inválido. Tipos permitidos: ajuste, proyeccion, kg_final');
        }
        if (!_demoDb.operaciones.reportes[tipoReporte]) _demoDb.operaciones.reportes[tipoReporte] = {};
        bucket = _demoDb.operaciones.reportes[tipoReporte];
    } else {
        bucket = _demoDb.operaciones[type];
    }
    if (!bucket[ownerId]) bucket[ownerId] = {};
    const targetUser = _demoDb.users.find(user => String(user.id) === ownerId);
    const record = {
        fecha,
        usuarioId: ownerId,
        usuario: targetUser?.nombre || current.nombre,
        rol: targetUser?.rol || current.rol,
        filas: cloneData(payload.filas || payload.datos || []),
        estado: 'GUARDADO'
    };
    bucket[ownerId][fecha] = record;
    saveDemoDatabase();
    return { ok: true, data: cloneData(record) };
}

function demoRecords(action, payload) {
    const current = requireDemoUser();
    const isReport = action === 'listarReportes';
    const tipo = String(payload.tipo || '').toLowerCase();
    const type = isReport ? 'reportes' : (tipo === 'asistencia' ? 'asistencia' : 'tareos');
    if (isReport && !['ajuste', 'proyeccion', 'kg_final'].includes(tipo)) {
        throw new Error('Tipo de reporte inválido. Tipos permitidos: ajuste, proyeccion, kg_final');
    }
    const ownerIds = current.rol === 'admin'
        ? _demoDb.users.map(user => String(user.id))
        : [demoUserId(current)];
    const desde = String(payload.desde || '');
    const hasta = String(payload.hasta || '');
    const records = [];
    ownerIds.forEach(ownerId => {
        const bucket = isReport
            ? (_demoDb.operaciones.reportes[tipo]?.[ownerId] || {})
            : (_demoDb.operaciones[type][ownerId] || {});
        Object.values(bucket).forEach(record => {
            const fecha = String(record.fecha || '');
            if ((!desde || fecha >= desde) && (!hasta || fecha <= hasta)) records.push(cloneData(record));
        });
    });
    records.sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    return { ok: true, registros: records, data: records };
}

function demoApi(action, payload) {
    if (action === 'login' || action === 'validarPin') {
        const pin = String(payload.pin || '').trim();
        const found = _demoDb?.users.find(user => user.activo !== false && String(user.pin || '').trim() === pin);
        if (!found) return { ok: false, error: 'PIN incorrecto o usuario Demo inactivo' };
        _demoUser = demoSafeUser(found);
        return { ok: true, user: { ..._demoUser }, usuario: { ..._demoUser }, token: 'demo-session' };
    }

    const current = requireDemoUser();
    switch (action) {
        case 'getDatosIniciales':
        case 'getMaestros':
        case 'init': {
            const personal = _demoDb.maestrosPorUsuario[demoUserId()] || {};
            return {
                ok: true,
                ...cloneData(_demoDb.maestros),
                supervisores: cloneData(personal.supervisores || []),
                personalFijo: cloneData(personal.personalFijo || [])
            };
        }
        case 'getMaestro': {
            const nombre = String(payload.nombre || '').toLowerCase();
            if (nombre === 'almuerzos_diario') {
                return { ok: true, data: cloneData(_demoDb.almuerzos[demoUserId()]?.[payload.fecha || hoyLima()] || []) };
            }
            if (nombre.startsWith('supervisores')) {
                return { ok: true, data: cloneData(_demoDb.maestrosPorUsuario[demoUserId()]?.supervisores || []) };
            }
            if (nombre.startsWith('fijos')) {
                return { ok: true, data: cloneData(_demoDb.maestrosPorUsuario[demoUserId()]?.personalFijo || []) };
            }
            if (nombre === 'usuarios_acl' || nombre === 'usuarios') {
                if (current.rol !== 'admin') throw new Error('Acceso denegado: requiere rol administrador');
                return { ok: true, data: _demoDb.users.map(demoSafeUser) };
            }
            const masterKey = {
                personal: 'personal',
                labores: 'labores',
                zonas_fundos: 'zonasFundos',
                ciclos: 'ciclos',
                formatos: 'formatos',
                destinos: 'destinos'
            }[nombre];
            return { ok: true, data: masterKey ? cloneData(_demoDb.maestros[masterKey] || []) : null };
        }
        case 'cargarMaestro':
        case 'saveMaestro':
        case 'guardarMaestro': {
            const nombre = String(payload.nombre || '').toLowerCase();
            const data = payload.data !== undefined ? payload.data : payload.datos;
            if (nombre === 'almuerzos_diario') {
                const fecha = String(payload.fecha || hoyLima());
                if (!_demoDb.almuerzos[demoUserId()]) _demoDb.almuerzos[demoUserId()] = {};
                _demoDb.almuerzos[demoUserId()][fecha] = cloneData(Array.isArray(data) ? data : []);
            } else if (nombre.startsWith('supervisores') || nombre.startsWith('fijos')) {
                const uid = demoUserId();
                if (!_demoDb.maestrosPorUsuario[uid]) _demoDb.maestrosPorUsuario[uid] = {};
                const key = nombre.startsWith('supervisores') ? 'supervisores' : 'personalFijo';
                _demoDb.maestrosPorUsuario[uid][key] = cloneData(Array.isArray(data) ? data : []);
            } else {
                const masterKey = {
                    personal: 'personal',
                    labores: 'labores',
                    zonas_fundos: 'zonasFundos',
                    ciclos: 'ciclos',
                    formatos: 'formatos',
                    destinos: 'destinos'
                }[nombre];
                if (masterKey) _demoDb.maestros[masterKey] = cloneData(data || []);
            }
            saveDemoDatabase();
            return { ok: true, data: cloneData(data) };
        }
        case 'getTareo':
        case 'getAsistencia':
        case 'getReporte': {
            const type = action === 'getTareo' ? 'tareos' : (action === 'getAsistencia' ? 'asistencia' : 'reportes');
            const tipo = String(payload.tipo || '').toLowerCase();
            if (type === 'reportes' && !['ajuste', 'proyeccion', 'kg_final'].includes(tipo)) {
                throw new Error('Tipo de reporte inválido. Tipos permitidos: ajuste, proyeccion, kg_final');
            }
            const ownerId = demoOwnerId(payload.usuarioId);
            return {
                ok: true,
                data: demoGetRecord(type, String(payload.fecha || hoyLima()), ownerId, tipo)
            };
        }
        case 'guardarTareo':
        case 'saveTareo':
            return demoSaveRecord('tareos', payload);
        case 'guardarAsistencia':
        case 'saveAsistencia':
            return demoSaveRecord('asistencia', payload);
        case 'guardarReporte':
        case 'saveReporte':
            return demoSaveRecord('reportes', payload, String(payload.tipo || '').toLowerCase());
        case 'listarConsolidado':
        case 'listarReportes':
            return demoRecords(action, payload);
        case 'listarUsuarios':
        case 'getUsuarios':
        case 'getUsers': {
            if (current.rol !== 'admin') throw new Error('Acceso denegado: requiere rol administrador');
            const users = _demoDb.users.map(demoSafeUser);
            return { ok: true, users, usuarios: users, data: users };
        }
        case 'crearUsuario':
        case 'createUsuario':
        case 'guardarUsuario': {
            if (current.rol !== 'admin') throw new Error('Acceso denegado: requiere rol administrador');
            const user = {
                id: `demo-${Date.now()}`,
                pin: String(payload.pin || '').trim(),
                nombre: String(payload.nombre || '').trim(),
                rol: String(payload.rol || 'supervisor').toLowerCase(),
                zona: Array.isArray(payload.zonas) ? payload.zonas.join(', ') : String(payload.zona || ''),
                zonas: Array.isArray(payload.zonas) ? payload.zonas : undefined,
                fundo: Array.isArray(payload.fundos) ? payload.fundos.join(', ') : String(payload.fundo || ''),
                fundos: Array.isArray(payload.fundos) ? payload.fundos : undefined,
                activo: payload.activo !== false
            };
            if (!user.pin || !user.nombre) throw new Error('Nombre y PIN son obligatorios');
            _demoDb.users.push(user);
            saveDemoDatabase();
            return { ok: true, data: demoSafeUser(user) };
        }
        case 'actualizarUsuario':
        case 'updateUsuario': {
            if (current.rol !== 'admin') throw new Error('Acceso denegado: requiere rol administrador');
            const user = _demoDb.users.find(item => String(item.id) === String(payload.id));
            if (!user) throw new Error('No se encontró el usuario Demo');
            Object.assign(user, {
                nombre: String(payload.nombre || user.nombre).trim(),
                rol: String(payload.rol || user.rol).toLowerCase(),
                zona: Array.isArray(payload.zonas) ? payload.zonas.join(', ') : String(payload.zona || ''),
                zonas: Array.isArray(payload.zonas) ? payload.zonas : undefined,
                fundo: Array.isArray(payload.fundos) ? payload.fundos.join(', ') : String(payload.fundo || ''),
                fundos: Array.isArray(payload.fundos) ? payload.fundos : undefined,
                activo: payload.activo !== false
            });
            if (payload.pin) user.pin = String(payload.pin).trim();
            saveDemoDatabase();
            return { ok: true, data: demoSafeUser(user) };
        }
        case 'eliminarUsuario':
        case 'deleteUsuario': {
            if (current.rol !== 'admin') throw new Error('Acceso denegado: requiere rol administrador');
            const targetId = payload.id || payload.targetId;
            const index = _demoDb.users.findIndex(user => String(user.id) === String(targetId));
            if (index < 0) throw new Error('No se encontró el usuario Demo');
            _demoDb.users.splice(index, 1);
            saveDemoDatabase();
            return { ok: true };
        }
        default:
            return { ok: true };
    }
}

function hoyLima() {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
}

async function httpRequest(method, path, body = null, includeAuthorization = true) {
    const headers = { 'Content-Type': 'application/json' };
    const token = includeAuthorization ? getJwtToken() : '';
    if (token) headers['Authorization'] = 'Bearer ' + token;

    const opts = { method, headers, credentials: 'include' };
    if (body !== null) opts.body = JSON.stringify(body);

    const res = await fetch(API_BASE + path, opts);
    if (res.status === 401 || res.status === 403) {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 401) {
            setToken('');
            setStoredUser(null);
            sessionStorage.clear();
        }
        throw new Error(errData.error || 'Sesión expirada o sin permisos');
    }
    const text = await res.text();
    const data = text ? JSON.parse(text) : {};
    if (!res.ok) {
        throw new Error(data.error || 'Error en el servidor (' + res.status + ')');
    }
    return data;
}

async function cargarMaestrosCache(force = false) {
    if (!getToken()) return {};
    if (_cacheMaestros && !force) return _cacheMaestros;
    _cacheMaestros = await httpRequest('GET', '/maestros/init');
    return _cacheMaestros;
}

// Adaptador REST + JWT 100% conectado a Spring Boot + PostgreSQL (sin Google Drive ni exposición de PINs)
async function api(actionOrObj, extraPayload = {}) {
    const payload = (typeof actionOrObj === 'object' && actionOrObj !== null) ? actionOrObj : extraPayload;
    const action = (typeof actionOrObj === 'object' && actionOrObj !== null)
        ? (actionOrObj.accion || actionOrObj.action)
        : actionOrObj;

    try {
        if (_demoMode) return demoApi(action, payload);

        switch (action) {
            // 1. AUTENTICACIÓN (El PIN viaja únicamente aquí y nunca se almacena en cliente)
            case 'login':
            case 'validarPin': {
                const res = await httpRequest('POST', '/auth/login', {
                    pin: String(payload.pin || '').trim()
                }, false);
                const authenticatedUser = res.usuario || res.user;
                if (!authenticatedUser || typeof authenticatedUser !== 'object') {
                    return { ok: false, error: res.error || 'El servidor no devolvió los datos del usuario' };
                }
                if (res.token) setToken(res.token);
                else {
                    setToken('');
                    setSessionAuthentication(true);
                }
                const userClean = { ...authenticatedUser };
                delete userClean.pin;
                delete userClean.pinHash;
                setStoredUser(userClean);
                _cacheMaestros = null;
                return { ok: true, user: userClean, usuario: userClean, token: res.token };
            }

            // 2. DATOS INICIALES Y MAESTROS (GET)
            case 'getDatosIniciales':
            case 'getMaestros':
            case 'init': {
                if (!getToken()) return { ok: true };
                const m = await cargarMaestrosCache(true);
                return { ok: true, ...m };
            }

            case 'getMaestro': {
                if (!getToken()) return { ok: true, data: null };
                const nombre = String(payload.nombre || '').toLowerCase();

                if (nombre === 'almuerzos_diario') {
                    const alm = await httpRequest('GET', `/operaciones/almuerzos?fecha=${payload.fecha || hoyLima()}`);
                    return { ok: true, data: alm };
                }

                const m = await cargarMaestrosCache();
                if (nombre === 'personal') return { ok: true, data: m.personal || [] };
                if (nombre === 'labores') return { ok: true, data: m.labores || [] };
                if (nombre === 'zonas_fundos') return { ok: true, data: m.zonasFundos || [] };
                if (nombre === 'ciclos') return { ok: true, data: m.ciclos || [] };
                if (nombre === 'formatos') return { ok: true, data: m.formatos || [] };
                if (nombre === 'destinos') return { ok: true, data: m.destinos || [] };
                if (nombre.startsWith('supervisores')) return { ok: true, data: m.supervisores || [] };
                if (nombre.startsWith('fijos')) return { ok: true, data: m.personalFijo || [] };
                if (nombre === 'usuarios_acl' || nombre === 'usuarios') {
                    try {
                        const u = await httpRequest('GET', '/admin/usuarios');
                        return { ok: true, data: u };
                    } catch {
                        return { ok: true, data: [] };
                    }
                }
                return { ok: true, data: null };
            }

            // 3. GUARDAR / CARGAR MAESTROS (POST)
            case 'cargarMaestro':
            case 'saveMaestro':
            case 'guardarMaestro': {
                _cacheMaestros = null;
                const nombre = String(payload.nombre || '').toLowerCase();
                const datos = payload.data !== undefined ? payload.data : payload.datos;

                if (nombre === 'almuerzos_diario') {
                    const res = await httpRequest('POST', '/operaciones/almuerzos', {
                        fecha: payload.fecha || hoyLima(),
                        filas: Array.isArray(datos) ? datos : []
                    });
                    return { ok: true, data: res };
                }
                if (nombre === 'zonas_fundos') {
                    const lista = Array.isArray(datos)
                        ? datos
                        : Object.entries(datos || {}).flatMap(([zona, fundos]) =>
                            Array.isArray(fundos) ? fundos.map(fundo => ({ zona, fundo })) : []
                        );
                    return await httpRequest('POST', '/maestros/zonas-fundos', lista);
                }
                if (nombre === 'personal') {
                    const lista = Array.isArray(datos)
                        ? datos
                        : Object.entries(datos || {}).map(([dni, info]) => ({
                            dni,
                            nombre: info.nombre || '',
                            estado: info.estado || 'ACTIVO'
                        }));
                    return await httpRequest('POST', '/maestros/personal', lista);
                }
                if (nombre === 'labores') return await httpRequest('POST', '/maestros/labores', datos || []);
                if (nombre === 'ciclos') return await httpRequest('POST', '/maestros/ciclos', datos || []);
                if (nombre === 'formatos') return await httpRequest('POST', '/maestros/catalogos/FORMATO', datos || []);
                if (nombre === 'destinos') return await httpRequest('POST', '/maestros/catalogos/DESTINO', datos || []);
                if (nombre.startsWith('supervisores')) return await httpRequest('POST', '/maestros/mis-supervisores', datos || []);
                if (nombre.startsWith('fijos')) return await httpRequest('POST', '/maestros/mi-personal-fijo', datos || []);
                return { ok: true };
            }

            case 'crearLabor':
            case 'guardarLabor': {
                const labor = await httpRequest('POST', '/maestros/labores/registro', {
                    codigo: payload.codigo,
                    nombre: payload.nombre
                });
                return { ok: true, data: labor };
            }
            case 'actualizarLabor':
            case 'updateLabor': {
                const codigo = encodeURIComponent(payload.codigoActual || payload.codigo || '');
                const labor = await httpRequest('PUT', `/maestros/labores/registro/${codigo}`, {
                    codigo: payload.codigoNuevo || payload.codigo,
                    nombre: payload.nombre
                });
                return { ok: true, data: labor };
            }
            case 'eliminarLabor':
            case 'deleteLabor': {
                const codigo = encodeURIComponent(payload.codigo || '');
                await httpRequest('DELETE', `/maestros/labores/registro/${codigo}`);
                return { ok: true };
            }

            // 4. OPERACIONES INDIVIDUALES (GET / POST — autenticadas solo por JWT)
            case 'getTareo': {
                if (!getToken()) return { ok: true, data: { filas: [], estado: 'NUEVO' } };
                const q = `?fecha=${payload.fecha}` + (payload.usuarioId ? `&usuarioId=${payload.usuarioId}` : '');
                const reg = await httpRequest('GET', '/operaciones/tareo' + q);
                return { ok: true, data: reg };
            }
            case 'guardarTareo':
            case 'saveTareo': {
                const res = await httpRequest('POST', '/operaciones/tareo', {
                    fecha: payload.fecha,
                    usuarioId: payload.usuarioId || null,
                    filas: payload.filas || payload.datos || []
                });
                return { ok: true, data: res };
            }
            case 'eliminarTareo':
            case 'deleteTareo': {
                const q = `?fecha=${payload.fecha}` + (payload.usuarioId ? `&usuarioId=${payload.usuarioId}` : '');
                await httpRequest('DELETE', '/operaciones/tareo' + q);
                return { ok: true };
            }

            case 'getAsistencia': {
                if (!getToken()) return { ok: true, data: { filas: [], estado: 'NUEVO' } };
                const q = `?fecha=${payload.fecha}` + (payload.usuarioId ? `&usuarioId=${payload.usuarioId}` : '');
                const reg = await httpRequest('GET', '/operaciones/asistencia' + q);
                return { ok: true, data: reg };
            }
            case 'guardarAsistencia':
            case 'saveAsistencia': {
                const res = await httpRequest('POST', '/operaciones/asistencia', {
                    fecha: payload.fecha,
                    usuarioId: payload.usuarioId || null,
                    filas: payload.filas || payload.datos || []
                });
                return { ok: true, data: res };
            }
            case 'eliminarAsistencia':
            case 'deleteAsistencia': {
                const q = `?fecha=${payload.fecha}` + (payload.usuarioId ? `&usuarioId=${payload.usuarioId}` : '');
                await httpRequest('DELETE', '/operaciones/asistencia' + q);
                return { ok: true };
            }

            case 'getReporte': {
                if (!getToken()) return { ok: true, data: { filas: [], estado: 'NUEVO' } };
                const q = `?fecha=${payload.fecha}` + (payload.usuarioId ? `&usuarioId=${payload.usuarioId}` : '');
                const reg = await httpRequest('GET', `/operaciones/reportes/${payload.tipo}` + q);
                return { ok: true, data: reg };
            }
            case 'guardarReporte':
            case 'saveReporte': {
                const res = await httpRequest('POST', `/operaciones/reportes/${payload.tipo}`, {
                    fecha: payload.fecha,
                    usuarioId: payload.usuarioId || null,
                    filas: payload.filas || payload.datos || []
                });
                return { ok: true, data: res };
            }
            case 'eliminarReporte':
            case 'deleteReporte': {
                const q = `?fecha=${payload.fecha}` + (payload.usuarioId ? `&usuarioId=${payload.usuarioId}` : '');
                await httpRequest('DELETE', `/operaciones/reportes/${payload.tipo}` + q);
                return { ok: true };
            }

            // 5. CONSOLIDADOS (RANGO DE FECHAS)
            case 'listarConsolidado': {
                if (!getToken()) return { ok: true, registros: [], data: [] };
                const tipo = String(payload.tipo || '').toLowerCase();
                const q = `?desde=${payload.desde}&hasta=${payload.hasta}`;
                if (tipo === 'asistencia') {
                    const lista = await httpRequest('GET', '/operaciones/asistencia/consolidado' + q);
                    return { ok: true, registros: lista, data: lista };
                }
                if (tipo === 'tareo' || tipo === 'tareos') {
                    const lista = await httpRequest('GET', '/operaciones/tareo/consolidado' + q);
                    return { ok: true, registros: lista, data: lista };
                }
                return { ok: true, registros: [], data: [] };
            }

            case 'listarReportes': {
                if (!getToken()) return { ok: true, registros: [], data: [] };
                const tipo = String(payload.tipo || '').toLowerCase();
                const q = `?desde=${payload.desde}&hasta=${payload.hasta}`;
                const lista = await httpRequest('GET', `/operaciones/reportes/${tipo}/consolidado` + q);
                return { ok: true, registros: lista, data: lista };
            }

            // 6. ADMINISTRACIÓN DE USUARIOS (CRUD REAL EN POSTGRESQL)
            case 'listarUsuarios':
            case 'getUsuarios':
            case 'getUsers': {
                if (!getToken()) return { ok: true, users: [], usuarios: [], data: [] };
                const lista = await httpRequest('GET', '/admin/usuarios');
                return { ok: true, users: lista, usuarios: lista, data: lista };
            }
            case 'crearUsuario':
            case 'createUsuario':
            case 'guardarUsuario': {
                const body = {
                    nombre: payload.nombre,
                    rol: payload.rol || 'supervisor',
                    zona: Array.isArray(payload.zonas) ? payload.zonas.join(', ') : (payload.zona || ''),
                    fundo: Array.isArray(payload.fundos) ? payload.fundos.join(', ') : (payload.fundo || ''),
                    activo: payload.activo !== false
                };
                if (payload.pin) body.pin = String(payload.pin).trim();
                const res = payload.id
                    ? await httpRequest('PUT', `/admin/usuarios/${payload.id}`, body)
                    : await httpRequest('POST', '/admin/usuarios', body);
                return { ok: true, data: res };
            }
            case 'actualizarUsuario':
            case 'updateUsuario': {
                const body = {
                    nombre: payload.nombre,
                    rol: payload.rol || 'supervisor',
                    zona: Array.isArray(payload.zonas) ? payload.zonas.join(', ') : (payload.zona || ''),
                    fundo: Array.isArray(payload.fundos) ? payload.fundos.join(', ') : (payload.fundo || ''),
                    activo: payload.activo !== false
                };
                if (payload.pin) body.pin = String(payload.pin).trim();
                const res = await httpRequest('PUT', `/admin/usuarios/${payload.id}`, body);
                return { ok: true, data: res };
            }
            case 'eliminarUsuario':
            case 'deleteUsuario': {
                const targetId = payload.id || payload.targetId;
                if (!targetId) return { ok: false, error: 'ID de usuario requerido' };
                await httpRequest('DELETE', `/admin/usuarios/${targetId}`);
                return { ok: true };
            }

            default:
                return { ok: true };
        }
    } catch (err) {
        return { ok: false, error: err.message || 'Error de comunicación con el servidor' };
    }
}