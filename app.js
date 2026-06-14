// ─── ESTADO GLOBAL ───────────────────────────────────────────────────────────
let DB_REF = null;
let CLIENTES = {};
let PROVEEDORES = {};
let EMPLEADOS_LIST = {};
let PRODUCTOS_LIST = {};
let CUENTAS_LIST = {};

// ─── INIT FIREBASE ────────────────────────────────────────────────────────────
firebase.initializeApp(FIREBASE_CONFIG);
const db = firebase.database();

// ─── NAVEGACIÓN ───────────────────────────────────────────────────────────────
function navTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const pg = document.getElementById('page-' + page);
  if (pg) {
    pg.classList.add('active');
    // Cargar datos del módulo
    const loaders = {
      'inicio': loadInicio,
      'clientes': loadClientes,
      'proveedores': loadProveedores,
      'cotizaciones': loadCotizaciones,
      'facturas-venta': loadFacturasVenta,
      'facturas-compra': loadFacturasCompra,
      'proyectos': loadProyectos,
      'inventario': loadInventario,
      'procesos': loadProcesos,
      'empleados': loadEmpleados,
      'nominas': loadNominas,
      'prestamos': loadPrestamos,
      'cuentas': loadCuentas,
      'contabilidad': loadContabilidad,
      'dgii': loadDGII,
      'analitica': loadAnalitica,
      'servicios': loadServicios,
    };
    if (loaders[page]) loaders[page]();
  }
  document.querySelectorAll(`[data-page="${page}"]`).forEach(n => n.classList.add('active'));
  // Mobile: cerrar sidebar
  document.querySelector('.sidebar')?.classList.remove('open');
}

// ─── MODAL HELPERS ────────────────────────────────────────────────────────────
function openModal(id) { document.getElementById(id)?.classList.add('open'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }
document.addEventListener('click', e => {
  if (e.target.classList.contains('mo')) e.target.classList.remove('open');
});

// ─── TAB HELPERS ─────────────────────────────────────────────────────────────
function switchTab(prefix, tab, el) {
  document.querySelectorAll(`[id^="${prefix}-tab-"]`).forEach(t => t.classList.remove('active'));
  document.querySelectorAll(`[data-tab-group="${prefix}"]`).forEach(t => t.classList.remove('active'));
  document.getElementById(`${prefix}-tab-${tab}`)?.classList.add('active');
  el.classList.add('active');
}

// ─── FILTRO TABLA ─────────────────────────────────────────────────────────────
function filterTbl(inputId, tblId) {
  const q = document.getElementById(inputId)?.value.toLowerCase() || '';
  document.querySelectorAll(`#${tblId} tbody tr`).forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

// ─── PRECARGAR LISTAS ─────────────────────────────────────────────────────────
async function preloadLists() {
  db.ref(DB.clientes).on('value', snap => {
    CLIENTES = snap.val() || {};
    updateClienteSelects();
  });
  db.ref(DB.empleados).on('value', snap => { EMPLEADOS_LIST = snap.val() || {}; });
  db.ref(DB.inventario).on('value', snap => { PRODUCTOS_LIST = snap.val() || {}; });
  db.ref(DB.cuentas).on('value', snap => {
    CUENTAS_LIST = snap.val() || {};
    updateCuentaSelects();
  });
  db.ref(DB.proveedores).on('value', snap => { PROVEEDORES = snap.val() || {}; });
}

function updateClienteSelects() {
  document.querySelectorAll('.sel-clientes').forEach(sel => {
    const val = sel.value;
    sel.innerHTML = '<option value="">Sin cliente</option>';
    Object.entries(CLIENTES).forEach(([id, c]) => {
      sel.innerHTML += `<option value="${id}" ${val===id?'selected':''}>${c.nombre}</option>`;
    });
  });
}

function updateCuentaSelects() {
  document.querySelectorAll('.sel-cuentas').forEach(sel => {
    const val = sel.value;
    sel.innerHTML = '<option value="">Seleccionar cuenta</option>';
    Object.entries(CUENTAS_LIST).forEach(([id, c]) => {
      sel.innerHTML += `<option value="${id}" ${val===id?'selected':''}>${c.nombre}</option>`;
    });
  });
}

// ─── INICIO ───────────────────────────────────────────────────────────────────
function loadInicio() {
  // Métricas
  db.ref(DB.proyectos).once('value', snap => {
    const ps = snap.val() || {};
    let activos = 0, depositado = 0, gastado = 0;
    Object.values(ps).forEach(p => {
      if (p.estado === 'activo') activos++;
      depositado += parseFloat(p.abono_tb || 0);
      gastado += parseFloat(p.gastos_total || 0);
    });
    document.getElementById('ini-activos').textContent = activos;
    document.getElementById('ini-depositado').textContent = fmtM(depositado);
    document.getElementById('ini-gastado').textContent = fmtM(gastado);
  });

  db.ref(DB.cuentas).once('value', snap => {
    const cs = snap.val() || {};
    let saldo = 0;
    Object.values(cs).forEach(c => saldo += parseFloat(c.saldo || 0));
    document.getElementById('ini-saldo').textContent = fmtM(saldo);
  });

  // OTs activas con fecha
  db.ref(DB.proyectos).once('value', snap => {
    const ps = snap.val() || {};
    const hoy = today();
    let html = '';
    Object.entries(ps).filter(([,p]) => p.estado === 'activo' && p.fecha_fin).forEach(([id, p]) => {
      const vencido = p.fecha_fin <= hoy;
      html += `<tr>
        <td><a onclick="navTo('proyectos')" style="color:var(--accent);cursor:pointer;font-weight:700">${p.numero}</a></td>
        <td>${p.nombre}</td>
        <td>${CLIENTES[p.cliente_id]?.nombre || '—'}</td>
        <td style="color:${vencido?'var(--red)':'var(--txt)'}">${p.fecha_fin}</td>
        <td><span class="badge ${vencido?'b-red':'b-amber'}">${vencido?'VENCIDO':'PENDIENTE'}</span></td>
      </tr>`;
    });
    document.getElementById('ini-ots').innerHTML = html || '<tr><td class="empty" colspan="5">Sin órdenes activas</td></tr>';
  });

  // Recordatorios
  db.ref(DB.recordatorios).on('value', snap => {
    const rs = snap.val() || {};
    renderRecordatorios(rs);
    renderCalendario(rs);
  });
}

function renderRecordatorios(rs) {
  let html = '';
  Object.entries(rs).sort((a,b) => (a[1].fecha||'').localeCompare(b[1].fecha||'')).forEach(([id, r]) => {
    const colores = {'azul':'#4f6ef7','naranja':'#f59e0b','morado':'#a855f7'};
    const color = colores[r.color] || '#4f6ef7';
    html += `<div style="display:flex;align-items:center;gap:10px;padding:8px;background:var(--bg);border-radius:6px;margin-bottom:6px;border-left:3px solid ${color}">
      <div style="flex:1">
        <div style="font-size:12px;font-weight:600">${r.texto}</div>
        ${r.fecha ? `<div style="font-size:10px;color:var(--muted)">${r.fecha}</div>` : ''}
      </div>
      <button onclick="delRecordatorio('${id}')" style="background:none;border:none;color:var(--red);cursor:pointer;font-size:16px">×</button>
    </div>`;
  });
  const el = document.getElementById('ini-recordatorios');
  if (el) el.innerHTML = html || '<div style="color:var(--muted);font-size:12px;text-align:center;padding:20px">Sin recordatorios</div>';
}

function renderCalendario(recordatorios) {
  const cal = document.getElementById('calendario');
  if (!cal) return;

  const now = window._calDate || new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  const dias = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];

  // Recolectar eventos
  const eventos = {};
  // Recordatorios (morado)
  Object.values(recordatorios).forEach(r => {
    if (r.fecha) {
      if (!eventos[r.fecha]) eventos[r.fecha] = [];
      eventos[r.fecha].push({texto: r.texto, color: '#a855f7'});
    }
  });

  // OTs (azul)
  Object.values(window._ots_cal || {}).forEach(p => {
    if (p.fecha_fin) {
      if (!eventos[p.fecha_fin]) eventos[p.fecha_fin] = [];
      eventos[p.fecha_fin].push({texto: `OT: ${p.numero}`, color: '#4f6ef7'});
    }
  });

  // Procesos pendientes (naranja)
  Object.values(window._proc_cal || {}).forEach(p => {
    if (p.fecha && p.estado === 'pendiente') {
      if (!eventos[p.fecha]) eventos[p.fecha] = [];
      eventos[p.fecha].push({texto: `Proceso: ${p.cliente_nombre}`, color: '#f59e0b'});
    }
  });

  // Primer día del mes
  let firstDay = new Date(year, month, 1).getDay();
  firstDay = firstDay === 0 ? 6 : firstDay - 1; // Lunes primero
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = today();

  let html = `
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
    <button onclick="calNav(-1)" class="btn btn-w" style="padding:4px 10px">◀</button>
    <span style="font-family:'Rajdhani',sans-serif;font-size:18px;font-weight:700">${monthNames[month]} ${year}</span>
    <button onclick="calNav(1)" class="btn btn-w" style="padding:4px 10px">▶</button>
  </div>
  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin-bottom:4px">
    ${dias.map(d => `<div style="text-align:center;font-size:10px;font-weight:700;color:var(--muted);padding:4px">${d}</div>`).join('')}
  </div>
  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">`;

  // Celdas vacías inicio
  for (let i = 0; i < firstDay; i++) {
    html += `<div style="min-height:70px;background:transparent"></div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isToday = dateStr === todayStr;
    const evs = eventos[dateStr] || [];
    html += `<div style="min-height:70px;background:var(--bg);border:1px solid ${isToday?'var(--accent)':'var(--border)'};border-radius:6px;padding:4px">
      <div style="font-size:11px;font-weight:700;color:${isToday?'var(--accent)':'var(--muted)'};margin-bottom:2px">${d}</div>
      ${evs.slice(0,3).map(e => `<div style="background:${e.color};color:#fff;border-radius:3px;padding:2px 4px;font-size:9px;font-weight:600;margin-bottom:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${e.texto}</div>`).join('')}
      ${evs.length > 3 ? `<div style="font-size:9px;color:var(--muted)">+${evs.length-3} más</div>` : ''}
    </div>`;
  }
  html += '</div>';
  cal.innerHTML = html;
}

function calNav(dir) {
  if (!window._calDate) window._calDate = new Date();
  window._calDate.setMonth(window._calDate.getMonth() + dir);
  db.ref(DB.recordatorios).once('value', snap => renderCalendario(snap.val() || {}));
}

async function addRecordatorio(e) {
  e.preventDefault();
  const texto = document.getElementById('rec-texto').value;
  const fecha = document.getElementById('rec-fecha').value;
  const color = document.getElementById('rec-color').value;
  if (!texto) return;
  await db.ref(DB.recordatorios + '/' + nowId()).set({texto, fecha, color, creado: today()});
  document.getElementById('rec-texto').value = '';
  toast('Recordatorio agregado', '#a855f7');
}

async function delRecordatorio(id) {
  await db.ref(DB.recordatorios + '/' + id).remove();
  toast('Recordatorio eliminado');
}

// Cargar OTs y procesos para calendario
db.ref(DB.proyectos).on('value', snap => { window._ots_cal = snap.val() || {}; });
db.ref(DB.procesos).on('value', snap => { window._proc_cal = snap.val() || {}; });
