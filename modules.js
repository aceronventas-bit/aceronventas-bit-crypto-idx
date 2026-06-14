// ─── CLIENTES ────────────────────────────────────────────────────────────────
function loadClientes() {
  db.ref(DB.clientes).on('value', snap => {
    const data = snap.val() || {};
    let html = '';
    Object.entries(data).forEach(([id, c]) => {
      html += `<tr>
        <td><strong>${c.nombre}</strong></td>
        <td>${c.telefono||'—'}</td><td>${c.email||'—'}</td>
        <td>${c.rnc||'—'}</td><td>${c.direccion||'—'}</td>
        <td style="display:flex;gap:4px">
          <button class="btn btn-p" style="padding:4px 8px" onclick="editCliente('${id}')">Editar</button>
          <button class="btn btn-d" style="padding:4px 8px" onclick="delCliente('${id}','${c.nombre}')">Eliminar</button>
        </td>
      </tr>`;
    });
    document.getElementById('tbl-clientes').innerHTML = html || '<tr><td class="empty" colspan="6">Sin clientes</td></tr>';
  });
}

async function saveCliente(e) {
  e.preventDefault();
  const id = document.getElementById('cli-id').value || nowId();
  const data = {
    nombre: document.getElementById('cli-nombre').value,
    telefono: document.getElementById('cli-tel').value,
    email: document.getElementById('cli-email').value,
    rnc: document.getElementById('cli-rnc').value,
    direccion: document.getElementById('cli-dir').value,
    creado: today()
  };
  await db.ref(DB.clientes + '/' + id).set(data);
  closeModal('m-cliente');
  toast('Cliente guardado', '#22c55e');
}

function editCliente(id) {
  const c = CLIENTES[id];
  if (!c) return;
  document.getElementById('cli-id').value = id;
  document.getElementById('cli-nombre').value = c.nombre || '';
  document.getElementById('cli-tel').value = c.telefono || '';
  document.getElementById('cli-email').value = c.email || '';
  document.getElementById('cli-rnc').value = c.rnc || '';
  document.getElementById('cli-dir').value = c.direccion || '';
  document.getElementById('m-cli-title').textContent = 'Editar Cliente';
  openModal('m-cliente');
}

function newCliente() {
  document.getElementById('cli-id').value = '';
  document.getElementById('form-cliente').reset();
  document.getElementById('m-cli-title').textContent = 'Nuevo Cliente';
  openModal('m-cliente');
}

async function delCliente(id, nombre) {
  if (!confirm2(`¿Eliminar cliente ${nombre}?`)) return;
  await db.ref(DB.clientes + '/' + id).remove();
  toast('Cliente eliminado');
}

// ─── PROVEEDORES ──────────────────────────────────────────────────────────────
function loadProveedores() {
  db.ref(DB.proveedores).on('value', snap => {
    const data = snap.val() || {};
    let html = '';
    Object.entries(data).forEach(([id, p]) => {
      const disp = (p.limite_credito||0) - (p.credito_usado||0);
      html += `<tr>
        <td><strong>${p.nombre}</strong></td>
        <td>${p.rnc||'—'}</td><td>${p.telefono||'—'}</td>
        <td>${p.tiene_credito ? '<span class="badge b-green">Sí</span>' : '<span class="badge b-gray">No</span>'}</td>
        <td>${p.tiene_credito ? fmtM(p.limite_credito) : '—'}</td>
        <td style="color:var(--red)">${p.tiene_credito ? fmtM(p.credito_usado) : '—'}</td>
        <td style="color:var(--green)">${p.tiene_credito ? fmtM(disp) : '—'}</td>
        <td style="display:flex;gap:4px">
          <button class="btn btn-p" style="padding:4px 8px" onclick="editProveedor('${id}')">Editar</button>
          <button class="btn btn-d" style="padding:4px 8px" onclick="delProveedor('${id}','${p.nombre}')">Eliminar</button>
        </td>
      </tr>`;
    });
    document.getElementById('tbl-proveedores').innerHTML = html || '<tr><td class="empty" colspan="8">Sin proveedores</td></tr>';
  });
}

async function saveProveedor(e) {
  e.preventDefault();
  const id = document.getElementById('prov-id').value || nowId();
  const tc = document.getElementById('prov-credito').checked;
  await db.ref(DB.proveedores + '/' + id).set({
    nombre: document.getElementById('prov-nombre').value,
    telefono: document.getElementById('prov-tel').value,
    email: document.getElementById('prov-email').value,
    rnc: document.getElementById('prov-rnc').value,
    direccion: document.getElementById('prov-dir').value,
    tiene_credito: tc,
    limite_credito: tc ? parseFloat(document.getElementById('prov-limite').value||0) : 0,
    credito_usado: parseFloat(document.getElementById('prov-usado').value||0),
    creado: today()
  });
  closeModal('m-proveedor');
  toast('Proveedor guardado', '#22c55e');
}

function editProveedor(id) {
  const p = PROVEEDORES[id];
  if (!p) return;
  document.getElementById('prov-id').value = id;
  document.getElementById('prov-nombre').value = p.nombre||'';
  document.getElementById('prov-tel').value = p.telefono||'';
  document.getElementById('prov-email').value = p.email||'';
  document.getElementById('prov-rnc').value = p.rnc||'';
  document.getElementById('prov-dir').value = p.direccion||'';
  document.getElementById('prov-credito').checked = p.tiene_credito||false;
  document.getElementById('prov-limite').value = p.limite_credito||0;
  document.getElementById('prov-usado').value = p.credito_usado||0;
  toggleProvCredito();
  openModal('m-proveedor');
}

function newProveedor() {
  document.getElementById('prov-id').value = '';
  document.getElementById('form-proveedor').reset();
  openModal('m-proveedor');
}

async function delProveedor(id, nombre) {
  if (!confirm2(`¿Eliminar proveedor ${nombre}?`)) return;
  await db.ref(DB.proveedores + '/' + id).remove();
  toast('Proveedor eliminado');
}

function toggleProvCredito() {
  const tc = document.getElementById('prov-credito').checked;
  document.getElementById('prov-credito-fields').style.display = tc ? 'block' : 'none';
}

// ─── COTIZACIONES ─────────────────────────────────────────────────────────────
let COT_ITEMS = [];

function loadCotizaciones() {
  db.ref(DB.cotizaciones).on('value', snap => {
    const data = snap.val() || {};
    let html = '';
    Object.entries(data).sort((a,b) => b[1].fecha?.localeCompare(a[1].fecha||'')||0).forEach(([id, c]) => {
      const cn = CLIENTES[c.cliente_id]?.nombre || '—';
      const badge = c.estado==='aprobada' ? 'b-green' : c.estado==='enviada' ? 'b-blue' : 'b-gray';
      html += `<tr>
        <td><strong style="color:var(--accent);cursor:pointer" onclick="verCotizacion('${id}')">${c.numero}</strong></td>
        <td>${cn}</td>
        <td>${fmtM(c.subtotal)}</td>
        <td style="color:var(--amber)">${fmtM(c.transporte)}</td>
        <td style="color:var(--amber)">${fmtM(c.instalacion)}</td>
        <td style="color:var(--accent);font-weight:700">${fmtM(c.total)}</td>
        <td style="color:var(--green)">${fmtM(c.monto_inicial)}</td>
        <td><span class="badge ${badge}">${c.estado}</span></td>
        <td>${c.fecha||'—'}</td>
        <td style="display:flex;gap:4px">
          <button class="btn btn-w" style="padding:4px 8px" onclick="verCotizacion('${id}')">Ver</button>
          ${c.estado!=='aprobada' ? `<button class="btn btn-p" style="padding:4px 8px" onclick="editCotizacion('${id}')">Editar</button>` : ''}
          <button class="btn btn-d" style="padding:4px 8px" onclick="delCotizacion('${id}','${c.numero}')">×</button>
        </td>
      </tr>`;
    });
    document.getElementById('tbl-cotizaciones').innerHTML = html || '<tr><td class="empty" colspan="10">Sin cotizaciones</td></tr>';
  });
}

function addCotItem() {
  COT_ITEMS.push({codigo:'',desc:'',cant:1,unid:'UD',p_ant:0,p_act:0});
  renderCotItems();
}

function delCotItem(i) {
  COT_ITEMS.splice(i,1);
  renderCotItems();
  calcCotTotals();
}

function renderCotItems() {
  let html = '';
  COT_ITEMS.forEach((item,i) => {
    html += `<tr>
      <td><input type="text" value="${item.codigo}" oninput="COT_ITEMS[${i}].codigo=this.value" placeholder="TB-001" style="padding:5px"></td>
      <td><input type="text" value="${item.desc}" oninput="COT_ITEMS[${i}].desc=this.value" placeholder="Descripción" required style="padding:5px"></td>
      <td><input type="number" value="${item.cant}" step="0.01" oninput="COT_ITEMS[${i}].cant=parseFloat(this.value)||1;calcCotTotals()" style="padding:5px;width:70px"></td>
      <td><input type="text" value="${item.unid}" oninput="COT_ITEMS[${i}].unid=this.value" style="padding:5px;width:50px;text-align:center"></td>
      <td><input type="number" value="${item.p_ant}" step="0.01" oninput="COT_ITEMS[${i}].p_ant=parseFloat(this.value)||0" style="padding:5px;color:var(--muted)"></td>
      <td><input type="number" value="${item.p_act}" step="0.01" oninput="COT_ITEMS[${i}].p_act=parseFloat(this.value)||0;calcCotTotals()" style="padding:5px"></td>
      <td style="color:var(--accent);font-weight:600;font-size:12px">${fmtM((item.cant||1)*(item.p_act||0))}</td>
      <td><button type="button" onclick="delCotItem(${i})" style="background:none;border:none;color:var(--red);cursor:pointer;font-size:18px">×</button></td>
    </tr>`;
  });
  document.getElementById('cot-items-body').innerHTML = html;
}

function calcCotTotals() {
  let sub = 0;
  COT_ITEMS.forEach(item => sub += (item.cant||1)*(item.p_act||0));
  const trans = parseFloat(document.getElementById('cot-transporte').value||0);
  const inst = parseFloat(document.getElementById('cot-instalacion').value||0);
  const total = sub + trans + inst;
  const pct = parseFloat(document.getElementById('cot-pct').value||50);
  const ini = total * pct / 100;
  document.getElementById('cot-sub-val').textContent = fmtM(sub);
  document.getElementById('cot-trans-val').textContent = fmtM(trans);
  document.getElementById('cot-inst-val').textContent = fmtM(inst);
  document.getElementById('cot-total-val').textContent = fmtM(total);
  document.getElementById('cot-ini-val').textContent = fmtM(ini);
  // Actualizar items visualmente
  renderCotItems();
}

function newCotizacion() {
  COT_ITEMS = [{codigo:'',desc:'',cant:1,unid:'UD',p_ant:0,p_act:0}];
  document.getElementById('cot-id').value = '';
  document.getElementById('form-cotizacion').reset();
  renderCotItems();
  calcCotTotals();
  openModal('m-cotizacion');
}

function editCotizacion(id) {
  db.ref(DB.cotizaciones + '/' + id).once('value', snap => {
    const c = snap.val();
    if (!c) return;
    document.getElementById('cot-id').value = id;
    document.getElementById('cot-cliente').value = c.cliente_id||'';
    document.getElementById('cot-codigo').value = c.codigo||'';
    document.getElementById('cot-rnc').value = c.rnc||'';
    document.getElementById('cot-fecha').value = c.fecha||today();
    document.getElementById('cot-transporte').value = c.transporte||0;
    document.getElementById('cot-instalacion').value = c.instalacion||0;
    document.getElementById('cot-pct').value = c.pct_inicial||50;
    document.getElementById('cot-condiciones').value = c.condiciones||'';
    COT_ITEMS = c.items ? Object.values(c.items) : [];
    renderCotItems();
    calcCotTotals();
    openModal('m-cotizacion');
  });
}

async function saveCotizacion(e) {
  e.preventDefault();
  const id = document.getElementById('cot-id').value;
  const cliente_id = document.getElementById('cot-cliente').value;
  const trans = parseFloat(document.getElementById('cot-transporte').value||0);
  const inst = parseFloat(document.getElementById('cot-instalacion').value||0);
  const pct = parseFloat(document.getElementById('cot-pct').value||50);
  let sub = 0;
  COT_ITEMS.forEach(item => sub += (item.cant||1)*(item.p_act||0));
  const total = sub + trans + inst;
  const monto_ini = total * pct / 100;
  const items = {};
  COT_ITEMS.forEach((item,i) => { items[i] = item; });
  const fid = id || nowId();
  const numero = id ? (await db.ref(DB.cotizaciones+'/'+id).once('value')).val()?.numero : await nextNum('COT-', DB.cotizaciones);
  await db.ref(DB.cotizaciones + '/' + fid).set({
    numero, cliente_id,
    codigo: document.getElementById('cot-codigo').value,
    rnc: document.getElementById('cot-rnc').value,
    fecha: document.getElementById('cot-fecha').value || today(),
    condiciones: document.getElementById('cot-condiciones').value,
    subtotal: sub, transporte: trans, instalacion: inst,
    total, pct_inicial: pct, monto_inicial: monto_ini,
    monto_depositado: 0,
    estado: id ? (await db.ref(DB.cotizaciones+'/'+id).once('value')).val()?.estado || 'borrador' : 'borrador',
    items
  });
  closeModal('m-cotizacion');
  toast('Cotización guardada', '#22c55e');
}

async function delCotizacion(id, num) {
  if (!confirm2(`¿Eliminar cotización ${num}?`)) return;
  await db.ref(DB.cotizaciones + '/' + id).remove();
  toast('Cotización eliminada');
}

function verCotizacion(id) {
  db.ref(DB.cotizaciones + '/' + id).once('value', snap => {
    const c = snap.val();
    if (!c) return;
    const cn = CLIENTES[c.cliente_id]?.nombre || '—';
    let itemsHtml = '';
    Object.values(c.items||{}).forEach(item => {
      itemsHtml += `<tr>
        <td>${item.codigo||'—'}</td>
        <td><strong>${item.desc}</strong></td>
        <td>${item.cant}</td><td>${item.unid}</td>
        <td style="color:var(--muted)">${fmtM(item.p_ant)}</td>
        <td>${fmtM(item.p_act)}</td>
        <td style="color:var(--accent);font-weight:600">${fmtM((item.cant||1)*(item.p_act||0))}</td>
      </tr>`;
    });
    document.getElementById('ver-cot-content').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px">
        <div><div style="font-family:'Rajdhani',sans-serif;font-size:22px;font-weight:700">${c.numero}</div>
        <div style="font-size:12px;color:var(--muted)">${cn} · ${c.fecha}</div></div>
        <div style="display:flex;gap:8px">
          ${c.estado!=='aprobada' ? `<button class="btn btn-s" onclick="aprobarCotizacion('${id}')">✓ Aprobar → OT</button>` : '<span class="badge b-green" style="padding:8px 14px">✓ Aprobada</span>'}
          <button class="btn btn-w" onclick="closeModal('m-ver-cot')">×</button>
        </div>
      </div>
      <div class="tw"><table><thead><tr><th>Código</th><th>Descripción</th><th>Cant.</th><th>Unid.</th><th>P.Ant.</th><th>P.Act.</th><th>Total</th></tr></thead>
      <tbody>${itemsHtml}</tbody></table></div>
      <div style="margin-top:12px">
        ${c.transporte > 0 ? `<div style="color:var(--amber);font-size:12px">Transporte incluido: ${fmtM(c.transporte)}</div>` : ''}
        ${c.instalacion > 0 ? `<div style="color:var(--amber);font-size:12px">Instalación incluida: ${fmtM(c.instalacion)}</div>` : ''}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;margin-top:14px;padding-top:12px;border-top:1px solid var(--border)">
        <div style="display:flex;justify-content:space-between;width:220px;font-size:13px"><span style="color:var(--muted)">Subtotal</span><strong>${fmtM(c.subtotal)}</strong></div>
        <div style="display:flex;justify-content:space-between;width:220px;font-size:18px;border-top:1px solid var(--border);padding-top:8px"><span style="color:var(--muted)">TOTAL</span><strong style="color:var(--accent)">${fmtM(c.total)}</strong></div>
        <div style="display:flex;justify-content:space-between;width:220px;font-size:12px"><span style="color:var(--muted)">Inicial (${c.pct_inicial}%)</span><strong style="color:var(--green)">${fmtM(c.monto_inicial)}</strong></div>
      </div>`;
    openModal('m-ver-cot');
  });
}

async function aprobarCotizacion(cotId) {
  const dep = parseFloat(prompt('Monto depositado por el cliente:') || 0);
  const snap = await db.ref(DB.cotizaciones + '/' + cotId).once('value');
  const cot = snap.val();
  if (!cot) return;
  // Crear OT con mismo número
  const otId = nowId();
  await db.ref(DB.proyectos + '/' + otId).set({
    numero: cot.numero,
    nombre: `OT — ${cot.numero}`,
    cliente_id: cot.cliente_id,
    cotizacion_id: cotId,
    estado: 'activo',
    monto_total: cot.total,
    abono_tb: dep,
    gastos_total: 0,
    ganancia: 0,
    fecha_inicio: today()
  });
  // Registrar depósito en ABONO TB
  if (dep > 0) {
    await db.ref(DB.abono_tb + '/' + nowId()).set({
      proyecto_id: otId,
      numero_serie: cot.numero,
      descripcion: `Depósito inicial ${cot.pct_inicial}%`,
      monto: dep, tipo: 'entrada',
      referencia: cot.numero, fecha: today()
    });
    // Actualizar cuenta ABONO TB
    const cuentaSnap = await db.ref(DB.cuentas).orderByChild('tipo').equalTo('abono').once('value');
    cuentaSnap.forEach(c => {
      db.ref(DB.cuentas + '/' + c.key + '/saldo').transaction(s => (s||0) + dep);
    });
  }
  // Marcar cotización como aprobada
  await db.ref(DB.cotizaciones + '/' + cotId).update({estado: 'aprobada', monto_depositado: dep});
  closeModal('m-ver-cot');
  toast('✓ OT creada exitosamente', '#22c55e');
  navTo('proyectos');
}

// ─── PROYECTOS / OTs ─────────────────────────────────────────────────────────
let CURRENT_OT_ID = null;

function loadProyectos() {
  db.ref(DB.proyectos).on('value', snap => {
    const data = snap.val() || {};
    let html = '';
    Object.entries(data).sort((a,b) => b[1].numero?.localeCompare(a[1].numero||'')||0).forEach(([id, p]) => {
      const cn = CLIENTES[p.cliente_id]?.nombre || '—';
      const restante = parseFloat(p.abono_tb||0);
      const badge = p.estado==='completado' ? 'b-green' : p.estado==='activo' ? 'b-blue' : 'b-gray';
      const hoy = today();
      const vencido = p.fecha_fin && p.fecha_fin <= hoy;
      html += `<tr>
        <td><strong style="color:var(--accent);cursor:pointer" onclick="verOT('${id}')">${p.numero}</strong></td>
        <td>${cn}</td>
        <td>${fmtM(p.monto_total)}</td>
        <td style="color:var(--green);font-weight:600">${fmtM(p.abono_tb)}</td>
        <td style="color:var(--red);font-weight:600">${fmtM(p.gastos_total)}</td>
        <td style="color:var(--green);font-weight:700">${fmtM(restante)}</td>
        <td><span class="badge ${badge}">${p.estado}</span></td>
        <td style="color:${vencido?'var(--red)':'var(--txt)'}">${p.fecha_fin||'—'}</td>
        <td style="display:flex;gap:4px">
          <button class="btn btn-w" style="padding:4px 8px" onclick="verOT('${id}')">Ver</button>
          <button class="btn btn-d" style="padding:4px 8px" onclick="delOT('${id}','${p.numero}')">Eliminar</button>
        </td>
      </tr>`;
    });
    document.getElementById('tbl-proyectos').innerHTML = html || '<tr><td class="empty" colspan="9">Sin órdenes de trabajo</td></tr>';
  });
}

async function saveOT(e) {
  e.preventDefault();
  const id = nowId();
  const numero = await nextNum('OT-', DB.proyectos);
  await db.ref(DB.proyectos + '/' + id).set({
    numero,
    nombre: document.getElementById('ot-nombre').value,
    cliente_id: document.getElementById('ot-cliente').value,
    estado: 'activo',
    monto_total: parseFloat(document.getElementById('ot-monto').value||0),
    abono_tb: 0, gastos_total: 0, ganancia: 0,
    descripcion: document.getElementById('ot-desc').value,
    fecha_inicio: document.getElementById('ot-finicio').value || today(),
    fecha_fin: document.getElementById('ot-ffin').value
  });
  closeModal('m-ot');
  toast('Orden de trabajo creada', '#22c55e');
}

async function delOT(id, num) {
  if (!confirm2(`¿Eliminar OT ${num}? Se borrarán todos sus datos.`)) return;
  // Borrar datos relacionados
  const paths = ['aceron/proyecto_tareas','aceron/proyecto_empleados','aceron/proyecto_materiales','aceron/proyecto_gastos'];
  for (const path of paths) {
    const snap = await db.ref(path).orderByChild('proyecto_id').equalTo(id).once('value');
    snap.forEach(c => db.ref(path + '/' + c.key).remove());
  }
  const abonoSnap = await db.ref(DB.abono_tb).orderByChild('proyecto_id').equalTo(id).once('value');
  abonoSnap.forEach(c => db.ref(DB.abono_tb + '/' + c.key).remove());
  await db.ref(DB.proyectos + '/' + id).remove();
  toast('Orden eliminada');
}

function verOT(id) {
  CURRENT_OT_ID = id;
  db.ref(DB.proyectos + '/' + id).once('value', snap => {
    const p = snap.val();
    if (!p) return;
    const cn = CLIENTES[p.cliente_id]?.nombre || '—';
    document.getElementById('ot-ver-titulo').textContent = `${p.numero} — ${p.nombre}`;
    document.getElementById('ot-ver-sub').textContent = `← Órdenes · ${cn}`;
    document.getElementById('ot-ver-estado').className = `badge ${p.estado==='completado'?'b-green':'b-blue'}`;
    document.getElementById('ot-ver-estado').textContent = p.estado;
    document.getElementById('ot-m-total').textContent = fmtM(p.monto_total);
    document.getElementById('ot-m-abono').textContent = fmtM(p.abono_tb);
    document.getElementById('ot-m-gasto').textContent = fmtM(p.gastos_total);
    document.getElementById('ot-m-restante').textContent = fmtM(p.abono_tb);
    document.getElementById('ot-m-ganancia').textContent = fmtM(p.ganancia);
    // Mostrar cotización si existe
    if (p.cotizacion_id) loadCotizacionResumen(p.cotizacion_id);
    // Cargar tabs
    loadOTTareas(id);
    loadOTAbonos(id, p);
    loadOTGastos(id);
    // Mostrar página OT
    document.querySelectorAll('.page').forEach(pg => pg.classList.remove('active'));
    document.getElementById('page-ot-ver').classList.add('active');
  });
}

function loadCotizacionResumen(cotId) {
  db.ref(DB.cotizaciones + '/' + cotId).once('value', snap => {
    const c = snap.val();
    if (!c) return;
    let html = `<div class="card-title">COTIZACIÓN ${c.numero}</div>
    <div class="tw"><table><thead><tr><th>Descripción</th><th>Cantidad</th><th>Precio Unit.</th><th>Total</th></tr></thead><tbody>`;
    Object.values(c.items||{}).forEach(item => {
      html += `<tr><td><strong>${item.desc}</strong></td><td>${item.cant}</td><td>${fmtM(item.p_act)}</td><td style="color:var(--accent)">${fmtM((item.cant||1)*(item.p_act||0))}</td></tr>`;
    });
    html += '</tbody></table></div>';
    if (c.transporte > 0) html += `<div style="color:var(--amber);font-size:12px;margin-top:8px">Transporte incluido: ${fmtM(c.transporte)}</div>`;
    if (c.instalacion > 0) html += `<div style="color:var(--amber);font-size:12px">Instalación incluida: ${fmtM(c.instalacion)}</div>`;
    document.getElementById('ot-cot-resumen').innerHTML = html;
  });
}

async function loadOTTareas(id) {
  const snap = await db.ref('aceron/proyecto_tareas').orderByChild('proyecto_id').equalTo(id).once('value');
  const tareas = snap.val() || {};
  const por_hacer = [], en_progreso = [], completada = [];
  Object.entries(tareas).forEach(([tid, t]) => {
    const card = `<div class="k-card pri-${t.prioridad||'normal'}">
      <div class="k-cn">${t.nombre}</div>
      <div style="font-size:10px;color:var(--muted)">${t.asignado_a||''}</div>
    </div>`;
    if (t.estado==='por_hacer') por_hacer.push(card);
    else if (t.estado==='en_progreso') en_progreso.push(card);
    else completada.push(card);
  });
  document.getElementById('ot-k-por-hacer').innerHTML = por_hacer.join('') || '<div style="color:var(--muted);font-size:11px;text-align:center;padding:12px">Sin tareas</div>';
  document.getElementById('ot-k-progreso').innerHTML = en_progreso.join('');
  document.getElementById('ot-k-completada').innerHTML = completada.join('');
}

async function saveTareaOT(e) {
  e.preventDefault();
  if (!CURRENT_OT_ID) return;
  await db.ref('aceron/proyecto_tareas/' + nowId()).set({
    proyecto_id: CURRENT_OT_ID,
    nombre: document.getElementById('tarea-nombre').value,
    descripcion: document.getElementById('tarea-desc').value,
    estado: document.getElementById('tarea-estado').value,
    prioridad: document.getElementById('tarea-prioridad').value,
    asignado_a: document.getElementById('tarea-asignado').value,
    fecha: today()
  });
  closeModal('m-tarea-ot');
  loadOTTareas(CURRENT_OT_ID);
  toast('Tarea agregada', '#22c55e');
}

async function loadOTEmpleados(id) {
  const snap = await db.ref('aceron/proyecto_empleados').orderByChild('proyecto_id').equalTo(id).once('value');
  const data = snap.val() || {};
  let html = '';
  Object.entries(data).forEach(([eid, ep]) => {
    html += `<tr>
      <td><strong>${ep.empleado_nombre}</strong></td>
      <td>${ep.cargo||'—'}</td><td>${ep.descripcion||'—'}</td>
      <td>${ep.cantidad}</td><td>${fmtM(ep.precio_unit)}</td>
      <td style="color:var(--red);font-weight:700">${fmtM(ep.total)}</td>
      <td>${ep.fecha_inicio||'—'}</td><td>${ep.fecha_fin||'—'}</td>
    </tr>`;
  });
  document.getElementById('ot-tbl-empleados').innerHTML = html || '<tr><td class="empty" colspan="8">Sin empleados</td></tr>';
}

async function saveEmpleadoOT(e) {
  e.preventDefault();
  if (!CURRENT_OT_ID) return;
  const cant = parseFloat(document.getElementById('emp-ot-cant').value||1);
  const precio = parseFloat(document.getElementById('emp-ot-precio').value||0);
  const total = cant * precio;
  const empId = document.getElementById('emp-ot-emp').value;
  const empNombre = EMPLEADOS_LIST[empId]?.nombre + ' ' + (EMPLEADOS_LIST[empId]?.apellido||'') || '';
  // Verificar balance
  const snap = await db.ref(DB.proyectos + '/' + CURRENT_OT_ID).once('value');
  const p = snap.val();
  if ((p?.abono_tb||0) < total) {
    toast('⚠ Balance insuficiente en ABONO TB', '#ef4444'); return;
  }
  await db.ref('aceron/proyecto_empleados/' + nowId()).set({
    proyecto_id: CURRENT_OT_ID,
    empleado_id: empId,
    empleado_nombre: empNombre.trim(),
    cargo: document.getElementById('emp-ot-cargo').value,
    descripcion: document.getElementById('emp-ot-desc').value,
    cantidad: cant, precio_unit: precio, total,
    fecha_inicio: document.getElementById('emp-ot-fi').value,
    fecha_fin: document.getElementById('emp-ot-ff').value
  });
  // Descontar de ABONO TB
  await db.ref(DB.proyectos + '/' + CURRENT_OT_ID).update({
    abono_tb: (p.abono_tb||0) - total,
    gastos_total: (p.gastos_total||0) + total
  });
  await db.ref(DB.abono_tb + '/' + nowId()).set({
    proyecto_id: CURRENT_OT_ID, numero_serie: p.numero,
    descripcion: `Pago empleado ${empNombre.trim()}`,
    monto: total, tipo: 'salida', referencia: `EMP-${CURRENT_OT_ID}`, fecha: today()
  });
  closeModal('m-emp-ot');
  loadOTEmpleados(CURRENT_OT_ID);
  verOT(CURRENT_OT_ID);
  toast('Empleado agregado', '#22c55e');
}

async function saveMaterialOT(e) {
  e.preventDefault();
  if (!CURRENT_OT_ID) return;
  const cant = parseFloat(document.getElementById('mat-ot-cant').value||1);
  const pc = parseFloat(document.getElementById('mat-ot-pc').value||0);
  const pv = parseFloat(document.getElementById('mat-ot-pv').value||0);
  const costo = cant * pc;
  const snap = await db.ref(DB.proyectos + '/' + CURRENT_OT_ID).once('value');
  const p = snap.val();
  if (costo > 0 && (p?.abono_tb||0) < costo) {
    toast('⚠ Balance insuficiente en ABONO TB', '#ef4444'); return;
  }
  await db.ref('aceron/proyecto_materiales/' + nowId()).set({
    proyecto_id: CURRENT_OT_ID,
    nombre: document.getElementById('mat-ot-nombre').value,
    cantidad: cant, precio_compra: pc, precio_venta: pv,
    unidad: document.getElementById('mat-ot-unidad').value || 'unid',
    lugar_compra: document.getElementById('mat-ot-lugar').value, fecha: today()
  });
  if (costo > 0) {
    await db.ref(DB.proyectos + '/' + CURRENT_OT_ID).update({
      abono_tb: (p.abono_tb||0) - costo,
      gastos_total: (p.gastos_total||0) + costo
    });
    await db.ref(DB.abono_tb + '/' + nowId()).set({
      proyecto_id: CURRENT_OT_ID, numero_serie: p.numero,
      descripcion: `Material: ${document.getElementById('mat-ot-nombre').value}`,
      monto: costo, tipo: 'salida', referencia: `MAT-${CURRENT_OT_ID}`, fecha: today()
    });
  }
  const m = document.getElementById('m-mat-ot');
  if (m) { m.classList.remove('open'); document.getElementById('form-mat-ot').reset(); }
  loadOTMateriales(CURRENT_OT_ID);
  verOT(CURRENT_OT_ID);
  toast('Material agregado', '#22c55e');
}

async function loadOTMateriales(id) {
  const snap = await db.ref('aceron/proyecto_materiales').orderByChild('proyecto_id').equalTo(id).once('value');
  const data = snap.val() || {};
  let html = '';
  Object.entries(data).forEach(([mid, m]) => {
    html += `<tr>
      <td><strong>${m.nombre}</strong></td>
      <td>${m.cantidad}</td><td>${m.unidad||'unid'}</td>
      <td style="color:var(--red)">${fmtM(m.precio_compra)}</td>
      <td style="color:var(--green)">${fmtM(m.precio_venta)}</td>
      <td>${m.lugar_compra||'—'}</td>
      <td style="color:var(--red);font-weight:600">${fmtM(m.cantidad*m.precio_compra)}</td>
      <td><button class="btn btn-d" style="padding:3px 7px" onclick="delMaterialOT('${mid}')">×</button></td>
    </tr>`;
  });
  document.getElementById('ot-tbl-materiales').innerHTML = html || '<tr><td class="empty" colspan="8">Sin materiales</td></tr>';
}

async function delMaterialOT(mid) {
  if (!confirm2('¿Eliminar material? Se devolverá el costo a ABONO TB.')) return;
  const snap = await db.ref('aceron/proyecto_materiales/' + mid).once('value');
  const m = snap.val();
  if (!m) return;
  const costo = (m.cantidad||0) * (m.precio_compra||0);
  if (costo > 0 && m.proyecto_id) {
    const pSnap = await db.ref(DB.proyectos + '/' + m.proyecto_id).once('value');
    const p = pSnap.val();
    await db.ref(DB.proyectos + '/' + m.proyecto_id).update({
      abono_tb: (p?.abono_tb||0) + costo,
      gastos_total: Math.max(0, (p?.gastos_total||0) - costo)
    });
  }
  await db.ref('aceron/proyecto_materiales/' + mid).remove();
  loadOTMateriales(CURRENT_OT_ID);
  verOT(CURRENT_OT_ID);
  toast('Material eliminado');
}

async function saveGastoOT(e) {
  e.preventDefault();
  if (!CURRENT_OT_ID) return;
  const monto = parseFloat(document.getElementById('gasto-ot-monto').value||0);
  const snap = await db.ref(DB.proyectos + '/' + CURRENT_OT_ID).once('value');
  const p = snap.val();
  if ((p?.abono_tb||0) < monto) {
    toast('⚠ Balance insuficiente en ABONO TB', '#ef4444'); return;
  }
  await db.ref('aceron/proyecto_gastos/' + nowId()).set({
    proyecto_id: CURRENT_OT_ID,
    descripcion: document.getElementById('gasto-ot-desc').value,
    monto, tipo: document.getElementById('gasto-ot-tipo').value,
    referencia: document.getElementById('gasto-ot-ref').value,
    fecha: document.getElementById('gasto-ot-fecha').value || today()
  });
  await db.ref(DB.proyectos + '/' + CURRENT_OT_ID).update({
    abono_tb: (p.abono_tb||0) - monto,
    gastos_total: (p.gastos_total||0) + monto
  });
  await db.ref(DB.abono_tb + '/' + nowId()).set({
    proyecto_id: CURRENT_OT_ID, numero_serie: p.numero,
    descripcion: document.getElementById('gasto-ot-desc').value,
    monto, tipo: 'salida', referencia: `GASTO-${CURRENT_OT_ID}`, fecha: today()
  });
  document.getElementById('form-gasto-ot').reset();
  loadOTGastos(CURRENT_OT_ID);
  verOT(CURRENT_OT_ID);
  toast('Gasto registrado', '#22c55e');
}

async function loadOTGastos(id) {
  const snap = await db.ref('aceron/proyecto_gastos').orderByChild('proyecto_id').equalTo(id).once('value');
  const data = snap.val() || {};
  let html = '';
  Object.entries(data).forEach(([gid, g]) => {
    html += `<tr>
      <td><strong>${g.descripcion}</strong></td>
      <td><span class="badge ${g.tipo==='interno'?'b-blue':'b-amber'}">${g.tipo}</span></td>
      <td style="color:var(--red);font-weight:600">${fmtM(g.monto)}</td>
      <td>${g.referencia||'—'}</td><td>${g.fecha||'—'}</td>
    </tr>`;
  });
  document.getElementById('ot-tbl-gastos').innerHTML = html || '<tr><td class="empty" colspan="5">Sin gastos</td></tr>';
}

async function loadOTAbonos(id, p) {
  const snap = await db.ref(DB.abono_tb).orderByChild('proyecto_id').equalTo(id).once('value');
  const data = snap.val() || {};
  let entradas = 0, salidas = 0, html = '';
  Object.entries(data).sort((a,b) => (a[1].fecha||'').localeCompare(b[1].fecha||'')).forEach(([aid, a]) => {
    if (a.tipo==='entrada') entradas += a.monto||0;
    else salidas += a.monto||0;
    html += `<tr>
      <td>${a.fecha||'—'}</td>
      <td>${a.descripcion}</td>
      <td><span class="badge ${a.tipo==='entrada'?'b-green':'b-red'}">${a.tipo.toUpperCase()}</span></td>
      <td style="color:${a.tipo==='entrada'?'var(--green)':'var(--red)'};font-weight:600">${a.tipo==='entrada'?'+':'-'}${fmtM(a.monto)}</td>
      <td style="color:var(--muted)">${a.referencia||'—'}</td>
    </tr>`;
  });
  document.getElementById('ot-tbl-abonos').innerHTML = html || '<tr><td class="empty" colspan="5">Sin movimientos</td></tr>';
  document.getElementById('ot-abono-entrada').textContent = fmtM(entradas);
  document.getElementById('ot-abono-salida').textContent = fmtM(salidas);
}

async function agregarAbonoTB(e) {
  e.preventDefault();
  if (!CURRENT_OT_ID) return;
  const monto = parseFloat(document.getElementById('abono-monto').value||0);
  if (monto <= 0) return;
  const snap = await db.ref(DB.proyectos + '/' + CURRENT_OT_ID).once('value');
  const p = snap.val();
  await db.ref(DB.abono_tb + '/' + nowId()).set({
    proyecto_id: CURRENT_OT_ID, numero_serie: p.numero,
    descripcion: document.getElementById('abono-desc').value || 'Depósito',
    monto, tipo: 'entrada', referencia: p.numero,
    fecha: document.getElementById('abono-fecha').value || today()
  });
  await db.ref(DB.proyectos + '/' + CURRENT_OT_ID).update({
    abono_tb: (p.abono_tb||0) + monto
  });
  closeModal('m-abono-tb');
  verOT(CURRENT_OT_ID);
  toast('Depósito registrado en ABONO TB', '#22c55e');
}

async function terminarOT() {
  if (!CURRENT_OT_ID) return;
  if (!confirm2('¿Marcar esta OT como terminada?')) return;
  const snap = await db.ref(DB.proyectos + '/' + CURRENT_OT_ID).once('value');
  const p = snap.val();
  const ganancia = (p?.monto_total||0) - (p?.gastos_total||0);
  await db.ref(DB.proyectos + '/' + CURRENT_OT_ID).update({ estado: 'completado', ganancia });
  // Crear factura pendiente
  const fvId = nowId();
  const numFV = await nextNum('FV-', DB.facturas_v);
  await db.ref(DB.facturas_v + '/' + fvId).set({
    numero: numFV, cliente_id: p.cliente_id,
    proyecto_id: CURRENT_OT_ID,
    subtotal: p.monto_total, itbis: 0, total: p.monto_total,
    estado: 'pendiente', fecha: today(),
    notas: `OT ${p.numero} — ${p.nombre}`
  });
  toast('✓ OT terminada — Factura creada en Facturas Venta', '#22c55e');
  navTo('facturas-venta');
}
