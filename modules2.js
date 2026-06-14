// ─── FACTURAS VENTA ──────────────────────────────────────────────────────────
function loadFacturasVenta() {
  db.ref(DB.facturas_v).on('value', snap => {
    const data = snap.val() || {};
    let pendHtml = '', todasHtml = '';
    Object.entries(data).sort((a,b)=>b[1].fecha?.localeCompare(a[1].fecha||'')||0).forEach(([id, f]) => {
      const cn = CLIENTES[f.cliente_id]?.nombre || '—';
      const badge = f.estado==='cobrada' ? 'b-green' : 'b-amber';
      const row = `<tr>
        <td><strong>${f.numero}</strong></td>
        <td>${cn}</td>
        <td style="color:var(--muted);font-size:11px">${f.notas||'—'}</td>
        <td style="color:var(--accent);font-weight:700">${fmtM(f.total)}</td>
        <td><span class="badge ${badge}">${f.estado}</span></td>
        <td>${f.fecha||'—'}</td>
        <td style="display:flex;gap:4px">
          ${f.estado==='pendiente' ? `<button class="btn btn-s" style="padding:4px 8px" onclick="cobrarFactura('${id}',${f.total},'${f.numero}')">✓ Cobrar</button>` : ''}
          <button class="btn btn-d" style="padding:4px 8px" onclick="delFacturaV('${id}','${f.numero}')">×</button>
        </td>
      </tr>`;
      todasHtml += row;
      if (f.estado === 'pendiente') pendHtml += row;
    });
    document.getElementById('tbl-fv-pend').innerHTML = pendHtml || '<tr><td class="empty" colspan="7">Sin facturas pendientes</td></tr>';
    document.getElementById('tbl-fv-todas').innerHTML = todasHtml || '<tr><td class="empty" colspan="7">Sin facturas</td></tr>';
    document.getElementById('fv-pend-count').textContent = Object.values(data).filter(f=>f.estado==='pendiente').length;
  });
}

async function saveFacturaV(e) {
  e.preventDefault();
  const id = nowId();
  const num = await nextNum('FV-', DB.facturas_v);
  const sub = parseFloat(document.getElementById('fv-sub').value||0);
  const itbis = sub * parseFloat(document.getElementById('fv-itbis').value||0) / 100;
  await db.ref(DB.facturas_v + '/' + id).set({
    numero: num,
    cliente_id: document.getElementById('fv-cliente').value,
    subtotal: sub, itbis, total: sub + itbis,
    estado: 'pendiente',
    fecha: document.getElementById('fv-fecha').value || today(),
    fecha_vencimiento: document.getElementById('fv-vence').value,
    notas: document.getElementById('fv-notas').value
  });
  closeModal('m-fv');
  toast('Factura creada', '#22c55e');
}

async function cobrarFactura(id, total, num) {
  const cuentaId = await seleccionarCuenta(`Cobrar factura ${num} — ${fmtM(total)}`);
  if (!cuentaId) return;
  await db.ref(DB.facturas_v + '/' + id).update({estado: 'cobrada'});
  await registrarMovCuenta(cuentaId, 'entrada', `Cobro ${num}`, total, num);
  toast('✓ Factura cobrada', '#22c55e');
}

async function delFacturaV(id, num) {
  if (!confirm2(`¿Eliminar factura ${num}?`)) return;
  await db.ref(DB.facturas_v + '/' + id).remove();
  toast('Factura eliminada');
}

// ─── FACTURAS COMPRA ─────────────────────────────────────────────────────────
function loadFacturasCompra() {
  db.ref(DB.facturas_c).on('value', snap => {
    const data = snap.val() || {};
    let html = '';
    Object.entries(data).sort((a,b)=>b[1].fecha?.localeCompare(a[1].fecha||'')||0).forEach(([id, f]) => {
      const pn = PROVEEDORES[f.proveedor_id]?.nombre || '—';
      html += `<tr>
        <td><strong>${f.numero}</strong></td>
        <td>${pn}</td>
        <td>${f.descripcion||'—'}</td>
        <td>${f.cantidad}</td>
        <td>${fmtM(f.precio_unitario)}</td>
        <td style="color:var(--accent);font-weight:700">${fmtM(f.total)}</td>
        <td>${f.es_credito ? '<span class="badge b-amber">Crédito</span>' : '<span class="badge b-gray">Contado</span>'}</td>
        <td><span class="badge ${f.estado==='pagada'?'b-green':'b-amber'}">${f.estado}</span></td>
        <td>${f.fecha_vencimiento||'—'}</td>
        <td style="display:flex;gap:4px">
          ${f.estado==='pendiente' ? `<button class="btn btn-s" style="padding:4px 8px" onclick="pagarFacturaC('${id}',${f.total},'${f.numero}')">Pagar</button>` : ''}
          <button class="btn btn-d" style="padding:4px 8px" onclick="delFacturaC('${id}','${f.numero}')">×</button>
        </td>
      </tr>`;
    });
    document.getElementById('tbl-fc').innerHTML = html || '<tr><td class="empty" colspan="10">Sin facturas de compra</td></tr>';
  });
}

async function saveFacturaC(e) {
  e.preventDefault();
  const id = nowId();
  const num = await nextNum('FC-', DB.facturas_c);
  const cant = parseFloat(document.getElementById('fc-cant').value||1);
  const pu = parseFloat(document.getElementById('fc-precio').value||0);
  const sub = cant * pu;
  const itbis = sub * parseFloat(document.getElementById('fc-itbis').value||18) / 100;
  await db.ref(DB.facturas_c + '/' + id).set({
    numero: num,
    proveedor_id: document.getElementById('fc-prov').value,
    descripcion: document.getElementById('fc-desc').value,
    cantidad: cant, precio_unitario: pu,
    unidad: document.getElementById('fc-unidad').value || 'unid',
    subtotal: sub, itbis, total: sub + itbis,
    estado: 'pendiente',
    es_credito: document.getElementById('fc-credito').checked,
    fecha: document.getElementById('fc-fecha').value || today(),
    fecha_vencimiento: document.getElementById('fc-vence').value,
    notas: document.getElementById('fc-notas').value
  });
  closeModal('m-fc');
  toast('Factura de compra creada', '#22c55e');
}

async function pagarFacturaC(id, total, num) {
  const cuentaId = await seleccionarCuenta(`Pagar factura ${num} — ${fmtM(total)}`);
  if (!cuentaId) return;
  await db.ref(DB.facturas_c + '/' + id).update({estado: 'pagada'});
  await registrarMovCuenta(cuentaId, 'salida', `Pago ${num}`, total, num);
  toast('✓ Factura pagada', '#22c55e');
}

async function delFacturaC(id, num) {
  if (!confirm2(`¿Eliminar factura ${num}?`)) return;
  await db.ref(DB.facturas_c + '/' + id).remove();
  toast('Factura eliminada');
}

// ─── EMPLEADOS ────────────────────────────────────────────────────────────────
function loadEmpleados() {
  db.ref(DB.empleados).on('value', snap => {
    const data = snap.val() || {};
    let html = '';
    Object.entries(data).forEach(([id, e]) => {
      html += `<tr>
        <td><strong>${e.nombre} ${e.apellido||''}</strong></td>
        <td>${e.cargo||'—'}</td><td>${e.departamento||'—'}</td>
        <td>${e.telefono||'—'}</td><td>${e.cedula||'—'}</td>
        <td style="color:var(--green)">${fmtM(e.salario)}</td>
        <td><span class="badge ${e.estado==='activo'?'b-green':'b-gray'}">${e.estado||'activo'}</span></td>
        <td style="display:flex;gap:4px">
          <button class="btn btn-p" style="padding:4px 8px" onclick="editEmpleado('${id}')">Editar</button>
          <button class="btn btn-d" style="padding:4px 8px" onclick="delEmpleado('${id}','${e.nombre}')">×</button>
        </td>
      </tr>`;
    });
    document.getElementById('tbl-empleados').innerHTML = html || '<tr><td class="empty" colspan="8">Sin empleados</td></tr>';
    // Actualizar selects en modales OT
    const sel = document.getElementById('emp-ot-emp');
    if (sel) {
      sel.innerHTML = '<option value="">Seleccionar</option>';
      Object.entries(data).filter(([,e])=>e.estado==='activo').forEach(([id,e]) => {
        sel.innerHTML += `<option value="${id}">${e.nombre} ${e.apellido||''}</option>`;
      });
    }
  });
}

async function saveEmpleado(e) {
  e.preventDefault();
  const id = document.getElementById('emp-id').value || nowId();
  await db.ref(DB.empleados + '/' + id).set({
    nombre: document.getElementById('emp-nombre').value,
    apellido: document.getElementById('emp-apellido').value,
    cedula: document.getElementById('emp-cedula').value,
    email: document.getElementById('emp-email').value,
    telefono: document.getElementById('emp-tel').value,
    cargo: document.getElementById('emp-cargo').value,
    departamento: document.getElementById('emp-depto').value,
    tipo: document.getElementById('emp-tipo').value,
    salario: parseFloat(document.getElementById('emp-salario').value||0),
    fecha_ingreso: document.getElementById('emp-ingreso').value,
    estado: document.getElementById('emp-estado').value || 'activo'
  });
  closeModal('m-empleado');
  toast('Empleado guardado', '#22c55e');
}

function editEmpleado(id) {
  const e = EMPLEADOS_LIST[id]; if (!e) return;
  document.getElementById('emp-id').value = id;
  ['nombre','apellido','cedula','email','tel','cargo','depto','tipo','salario','ingreso','estado'].forEach(f => {
    const el = document.getElementById('emp-'+f);
    if (el) el.value = e[f==='tel'?'telefono':f==='depto'?'departamento':f==='ingreso'?'fecha_ingreso':f] || '';
  });
  openModal('m-empleado');
}

async function delEmpleado(id, nombre) {
  if (!confirm2(`¿Eliminar empleado ${nombre}?`)) return;
  await db.ref(DB.empleados + '/' + id).remove();
  toast('Empleado eliminado');
}

// ─── NÓMINAS ─────────────────────────────────────────────────────────────────
function loadNominas() {
  db.ref(DB.nominas).on('value', snap => {
    const data = snap.val() || {};
    let html = '';
    Object.entries(data).forEach(([id, n]) => {
      const en = EMPLEADOS_LIST[n.empleado_id];
      html += `<tr>
        <td><strong>${en?.nombre||'—'} ${en?.apellido||''}</strong></td>
        <td>${n.mes}/${n.anio}</td>
        <td>${fmtM(n.salario_base)}</td>
        <td style="color:var(--red)">-${fmtM(n.sfs)}</td>
        <td style="color:var(--red)">-${fmtM(n.afp)}</td>
        <td style="color:var(--green);font-weight:700">${fmtM(n.total_pagar)}</td>
        <td><span class="badge ${n.estado==='pagada'?'b-green':'b-gray'}">${n.estado}</span></td>
      </tr>`;
    });
    document.getElementById('tbl-nominas').innerHTML = html || '<tr><td class="empty" colspan="7">Sin nóminas</td></tr>';
    // Llenar select empleados
    const sel = document.getElementById('nom-emp');
    if (sel) {
      sel.innerHTML = '<option value="">Seleccionar</option>';
      Object.entries(EMPLEADOS_LIST).filter(([,e])=>e.estado==='activo').forEach(([id,e]) => {
        sel.innerHTML += `<option value="${id}" data-sal="${e.salario||0}">${e.nombre} ${e.apellido||''}</option>`;
      });
    }
  });
}

function calcNomina() {
  const sal = parseFloat(document.getElementById('nom-sal').value||0);
  const bon = parseFloat(document.getElementById('nom-bon').value||0);
  const desc = parseFloat(document.getElementById('nom-desc').value||0);
  const sfs = sal*0.0304, afp = sal*0.0287;
  const isr = sal > 34685 ? Math.max(0,(sal-34685)*0.15) : 0;
  const total = sal + bon - desc - sfs - afp - isr;
  document.getElementById('nom-sfs').textContent = '-'+fmtM(sfs);
  document.getElementById('nom-afp').textContent = '-'+fmtM(afp);
  document.getElementById('nom-isr').textContent = '-'+fmtM(isr);
  document.getElementById('nom-total').textContent = fmtM(total);
}

async function saveNomina(e) {
  e.preventDefault();
  const sal = parseFloat(document.getElementById('nom-sal').value||0);
  const bon = parseFloat(document.getElementById('nom-bon').value||0);
  const desc = parseFloat(document.getElementById('nom-desc').value||0);
  const sfs = sal*0.0304, afp = sal*0.0287;
  const isr = sal > 34685 ? Math.max(0,(sal-34685)*0.15) : 0;
  const total = sal + bon - desc - sfs - afp - isr;
  await db.ref(DB.nominas + '/' + nowId()).set({
    empleado_id: document.getElementById('nom-emp').value,
    mes: parseInt(document.getElementById('nom-mes').value),
    anio: parseInt(document.getElementById('nom-anio').value),
    salario_base: sal, bonificaciones: bon, descuentos: desc,
    sfs: Math.round(sfs*100)/100, afp: Math.round(afp*100)/100,
    isr: Math.round(isr*100)/100, total_pagar: Math.round(total*100)/100,
    estado: document.getElementById('nom-estado').value, fecha: today()
  });
  closeModal('m-nomina');
  toast('Nómina guardada', '#22c55e');
}

// ─── PRÉSTAMOS ────────────────────────────────────────────────────────────────
function loadPrestamos() {
  db.ref(DB.prestamos).on('value', snap => {
    const data = snap.val() || {};
    let html = '';
    Object.entries(data).forEach(([id, p]) => {
      const en = EMPLEADOS_LIST[p.empleado_id];
      html += `<tr>
        <td><strong>${en?.nombre||'—'} ${en?.apellido||''}</strong></td>
        <td>${fmtM(p.monto)}</td><td>${p.cuotas}</td>
        <td style="color:var(--amber)">${fmtM(p.cuota_mensual)}</td>
        <td style="color:var(--green)">${fmtM(p.pagado)}</td>
        <td style="color:var(--red);font-weight:700">${fmtM(p.saldo)}</td>
        <td><span class="badge ${p.estado==='pagado'?'b-green':'b-amber'}">${p.estado}</span></td>
        <td>${p.fecha||'—'}</td>
        <td>${p.estado==='activo' ? `<button class="btn btn-s" style="padding:4px 8px" onclick="pagarCuota('${id}',${p.cuota_mensual})">Pagar Cuota</button>` : ''}</td>
      </tr>`;
    });
    document.getElementById('tbl-prestamos').innerHTML = html || '<tr><td class="empty" colspan="9">Sin préstamos</td></tr>';
    const sel = document.getElementById('prest-emp');
    if (sel) {
      sel.innerHTML = '<option value="">Seleccionar</option>';
      Object.entries(EMPLEADOS_LIST).filter(([,e])=>e.estado==='activo').forEach(([id,e]) => {
        sel.innerHTML += `<option value="${id}">${e.nombre} ${e.apellido||''}</option>`;
      });
    }
  });
}

async function savePrestamo(e) {
  e.preventDefault();
  const monto = parseFloat(document.getElementById('prest-monto').value||0);
  const cuotas = parseInt(document.getElementById('prest-cuotas').value||1);
  await db.ref(DB.prestamos + '/' + nowId()).set({
    empleado_id: document.getElementById('prest-emp').value,
    monto, cuotas, cuota_mensual: Math.round(monto/cuotas*100)/100,
    pagado: 0, saldo: monto, estado: 'activo',
    descripcion: document.getElementById('prest-desc').value,
    fecha: today()
  });
  closeModal('m-prestamo');
  toast('Préstamo registrado', '#22c55e');
}

async function pagarCuota(id, cuota) {
  const snap = await db.ref(DB.prestamos + '/' + id).once('value');
  const p = snap.val(); if (!p) return;
  const nuevo_pagado = (p.pagado||0) + cuota;
  const nuevo_saldo = Math.max(0, p.monto - nuevo_pagado);
  await db.ref(DB.prestamos + '/' + id).update({
    pagado: nuevo_pagado, saldo: nuevo_saldo,
    estado: nuevo_saldo <= 0 ? 'pagado' : 'activo'
  });
  toast('Cuota pagada', '#22c55e');
}

// ─── INVENTARIO ───────────────────────────────────────────────────────────────
function loadInventario() {
  db.ref(DB.inventario).on('value', snap => {
    const data = snap.val() || {};
    let matHtml = '', termHtml = '';
    Object.entries(data).forEach(([id, p]) => {
      const row = `<tr>
        <td><strong>${p.nombre}</strong></td>
        <td><span class="badge ${p.stock>5?'b-green':p.stock>0?'b-amber':'b-red'}">${p.stock}</span></td>
        <td>${p.unidad||'unid'}</td>
        <td style="color:var(--red)">${fmtM(p.precio_costo)}</td>
        <td style="color:var(--green)">${fmtM(p.precio_venta)}</td>
        <td style="display:flex;gap:4px">
          <button class="btn btn-p" style="padding:4px 8px" onclick="editProducto('${id}')">Editar</button>
          <button class="btn btn-d" style="padding:4px 8px" onclick="delProducto('${id}','${p.nombre}')">×</button>
        </td>
      </tr>`;
      if (p.es_terminado) termHtml += row;
      else matHtml += row;
    });
    document.getElementById('tbl-materiales').innerHTML = matHtml || '<tr><td class="empty" colspan="6">Sin materiales</td></tr>';
    document.getElementById('tbl-terminados').innerHTML = termHtml || '<tr><td class="empty" colspan="6">Sin productos</td></tr>';
  });
}

async function saveProducto(e) {
  e.preventDefault();
  const id = document.getElementById('prod-id').value || nowId();
  await db.ref(DB.inventario + '/' + id).set({
    nombre: document.getElementById('prod-nombre').value,
    descripcion: document.getElementById('prod-desc').value,
    precio_venta: parseFloat(document.getElementById('prod-pv').value||0),
    precio_costo: parseFloat(document.getElementById('prod-pc').value||0),
    stock: parseFloat(document.getElementById('prod-stock').value||0),
    unidad: document.getElementById('prod-unidad').value || 'unid',
    es_terminado: document.getElementById('prod-terminado').checked
  });
  closeModal('m-producto');
  toast('Producto guardado', '#22c55e');
}

function editProducto(id) {
  const p = PRODUCTOS_LIST[id]; if (!p) return;
  document.getElementById('prod-id').value = id;
  document.getElementById('prod-nombre').value = p.nombre||'';
  document.getElementById('prod-desc').value = p.descripcion||'';
  document.getElementById('prod-pv').value = p.precio_venta||0;
  document.getElementById('prod-pc').value = p.precio_costo||0;
  document.getElementById('prod-stock').value = p.stock||0;
  document.getElementById('prod-unidad').value = p.unidad||'unid';
  document.getElementById('prod-terminado').checked = p.es_terminado||false;
  openModal('m-producto');
}

async function delProducto(id, nombre) {
  if (!confirm2(`¿Eliminar ${nombre}?`)) return;
  await db.ref(DB.inventario + '/' + id).remove();
  toast('Producto eliminado');
}

// ─── PROCESOS ─────────────────────────────────────────────────────────────────
function loadProcesos() {
  db.ref(DB.procesos).on('value', snap => {
    const data = snap.val() || {};
    let html = '', diario=0, mensual=0, anual=0;
    const hoy = today();
    const mesActual = hoy.substring(0,7);
    const anioActual = hoy.substring(0,4);
    Object.entries(data).sort((a,b)=>b[1].fecha?.localeCompare(a[1].fecha||'')||0).forEach(([id, p]) => {
      if (p.fecha === hoy) diario += p.a_pagar||0;
      if ((p.fecha||'').startsWith(mesActual)) mensual += p.a_pagar||0;
      if ((p.fecha||'').startsWith(anioActual)) anual += p.a_pagar||0;
      html += `<tr>
        <td><strong>${p.cliente_nombre}</strong></td>
        <td>${p.fecha||'—'}</td>
        <td>${p.corte||0}</td><td>${p.dobles||0}</td><td>${p.cnc||0}</td>
        <td>${fmtM(p.precio)}</td>
        <td style="color:var(--green);font-weight:600">${fmtM(p.a_pagar)}</td>
        <td style="color:var(--amber)">${fmtM(p.abonado)}</td>
        <td style="color:var(--red);font-weight:700">${fmtM(p.deuda)}</td>
        <td><span class="badge ${p.estado==='pagado'?'b-green':'b-amber'}">${p.estado}</span></td>
        <td style="display:flex;gap:4px">
          ${p.estado!=='pagado' ? `
            <button class="btn btn-amber" style="padding:4px 7px" onclick="abonarProceso('${id}',${p.deuda})">Abonar</button>
            <button class="btn btn-s" style="padding:4px 7px" onclick="pagarProceso('${id}')">Pagar</button>
          ` : ''}
          <button class="btn btn-d" style="padding:4px 7px" onclick="delProceso('${id}')">×</button>
        </td>
      </tr>`;
    });
    document.getElementById('tbl-procesos').innerHTML = html || '<tr><td class="empty" colspan="11">Sin registros</td></tr>';
    document.getElementById('proc-diario').textContent = fmtM(diario);
    document.getElementById('proc-mensual').textContent = fmtM(mensual);
    document.getElementById('proc-anual').textContent = fmtM(anual);
  });
}

function calcProceso() {
  const p = parseFloat(document.getElementById('proc-precio').value||0);
  const c = parseFloat(document.getElementById('proc-corte').value||0);
  const d = parseFloat(document.getElementById('proc-dobles').value||0);
  const n = parseFloat(document.getElementById('proc-cnc').value||0);
  document.getElementById('proc-total').textContent = fmtM((c+d+n)*p);
}

async function saveProceso(e) {
  e.preventDefault();
  const precio = parseFloat(document.getElementById('proc-precio').value||0);
  const corte = parseFloat(document.getElementById('proc-corte').value||0);
  const dobles = parseFloat(document.getElementById('proc-dobles').value||0);
  const cnc = parseFloat(document.getElementById('proc-cnc').value||0);
  const a_pagar = (corte+dobles+cnc)*precio;
  const id = nowId();
  await db.ref(DB.procesos + '/' + id).set({
    cliente_nombre: document.getElementById('proc-cliente').value,
    fecha: document.getElementById('proc-fecha').value || today(),
    precio, corte, dobles, cnc,
    total: corte+dobles+cnc, a_pagar, abonado: 0, deuda: a_pagar,
    estado: 'pendiente'
  });
  document.getElementById('form-proceso').reset();
  document.getElementById('proc-fecha').value = today();
  toast('Proceso registrado', '#22c55e');
}

async function abonarProceso(id, deuda) {
  const monto = parseFloat(prompt(`Monto a abonar (deuda: ${fmtM(deuda)}):`)||0);
  if (!monto) return;
  const snap = await db.ref(DB.procesos + '/' + id).once('value');
  const p = snap.val(); if (!p) return;
  const nuevo_abonado = (p.abonado||0) + monto;
  const nuevo_deuda = Math.max(0, p.a_pagar - nuevo_abonado);
  await db.ref(DB.procesos + '/' + id).update({
    abonado: nuevo_abonado, deuda: nuevo_deuda,
    estado: nuevo_deuda <= 0 ? 'pagado' : 'pendiente'
  });
  toast('Abono registrado', '#22c55e');
}

async function pagarProceso(id) {
  const snap = await db.ref(DB.procesos + '/' + id).once('value');
  const p = snap.val(); if (!p) return;
  await db.ref(DB.procesos + '/' + id).update({
    abonado: p.a_pagar, deuda: 0, estado: 'pagado'
  });
  toast('Proceso pagado', '#22c55e');
}

async function delProceso(id) {
  if (!confirm2('¿Eliminar este proceso?')) return;
  await db.ref(DB.procesos + '/' + id).remove();
  toast('Proceso eliminado');
}

// ─── CUENTAS / TESORERÍA ──────────────────────────────────────────────────────
function loadCuentas() {
  db.ref(DB.cuentas).on('value', snap => {
    const data = snap.val() || {};
    let html = '', saldo_total = 0;
    Object.entries(data).forEach(([id, c]) => {
      saldo_total += parseFloat(c.saldo||0);
      html += `<div class="metric" style="border-color:${c.tipo==='abono'?'var(--accent)':c.tipo==='caja'?'var(--amber)':'var(--border)'}">
        <div class="metric-lbl">${c.nombre}</div>
        <div class="metric-val" style="color:var(--green)">${fmtM(c.saldo)}</div>
        <div style="font-size:10px;color:var(--muted);margin-top:4px">${c.tipo} ${c.banco||''}</div>
        <div style="margin-top:10px;display:flex;gap:6px">
          <button class="btn btn-s" style="padding:3px 8px;font-size:11px" onclick="movCuenta('${id}','${c.nombre}','entrada')">+ Entrada</button>
          <button class="btn btn-d" style="padding:3px 8px;font-size:11px" onclick="movCuenta('${id}','${c.nombre}','salida')">- Salida</button>
        </div>
      </div>`;
    });
    document.getElementById('cuentas-grid').innerHTML = html;
    document.getElementById('saldo-total').textContent = fmtM(saldo_total);
  });
  loadMovimientos();
}

async function saveCuenta(e) {
  e.preventDefault();
  const id = nowId();
  await db.ref(DB.cuentas + '/' + id).set({
    nombre: document.getElementById('cta-nombre').value,
    tipo: document.getElementById('cta-tipo').value,
    banco: document.getElementById('cta-banco').value,
    numero_cuenta: document.getElementById('cta-numero').value,
    saldo: parseFloat(document.getElementById('cta-saldo').value||0)
  });
  closeModal('m-cuenta');
  toast('Cuenta creada', '#22c55e');
}

async function movCuenta(cuentaId, nombre, tipo) {
  const monto = parseFloat(prompt(`${tipo==='entrada'?'Entrada':'Salida'} en ${nombre}:`)||0);
  if (!monto) return;
  const desc = prompt('Descripción:') || '';
  await registrarMovCuenta(cuentaId, tipo, desc, monto, '');
  toast(`${tipo==='entrada'?'Entrada':'Salida'} registrada`, tipo==='entrada'?'#22c55e':'#ef4444');
}

async function registrarMovCuenta(cuentaId, tipo, desc, monto, ref) {
  const snap = await db.ref(DB.cuentas + '/' + cuentaId).once('value');
  const c = snap.val(); if (!c) return;
  const ant = c.saldo || 0;
  const nuevo = tipo === 'entrada' ? ant + monto : ant - monto;
  await db.ref(DB.cuentas + '/' + cuentaId + '/saldo').set(nuevo);
  await db.ref(DB.movimientos + '/' + nowId()).set({
    cuenta_id: cuentaId, cuenta_nombre: c.nombre,
    tipo, descripcion: desc, monto,
    saldo_anterior: ant, saldo_despues: nuevo,
    referencia: ref, fecha: today()
  });
}

async function seleccionarCuenta(titulo) {
  const cuentas = Object.entries(CUENTAS_LIST);
  if (!cuentas.length) { toast('No hay cuentas configuradas', '#ef4444'); return null; }
  const opts = cuentas.map(([id,c],i) => `${i+1}. ${c.nombre} (${fmtM(c.saldo)})`).join('\n');
  const sel = prompt(`${titulo}\n\nSelecciona cuenta:\n${opts}\n\nEscribe el número:`);
  const idx = parseInt(sel||0) - 1;
  return cuentas[idx] ? cuentas[idx][0] : null;
}

function loadMovimientos() {
  db.ref(DB.movimientos).orderByChild('fecha').limitToLast(50).on('value', snap => {
    const data = snap.val() || {};
    let html = '';
    Object.values(data).reverse().forEach(m => {
      html += `<tr>
        <td>${m.fecha||'—'}</td>
        <td>${m.cuenta_nombre||'—'}</td>
        <td><span class="badge ${m.tipo==='entrada'?'b-green':'b-red'}">${m.tipo}</span></td>
        <td>${m.descripcion||'—'}</td>
        <td style="color:${m.tipo==='entrada'?'var(--green)':'var(--red)'};font-weight:600">${m.tipo==='entrada'?'+':'-'}${fmtM(m.monto)}</td>
        <td>${fmtM(m.saldo_despues)}</td>
      </tr>`;
    });
    document.getElementById('tbl-movimientos').innerHTML = html || '<tr><td class="empty" colspan="6">Sin movimientos</td></tr>';
  });
}

// ─── CONTABILIDAD ─────────────────────────────────────────────────────────────
function loadContabilidad() {
  db.ref(DB.gastos).on('value', snap => {
    const data = snap.val() || {};
    let ing=0, gas=0, html='';
    Object.entries(data).sort((a,b)=>b[1].fecha?.localeCompare(a[1].fecha||'')||0).forEach(([id, m]) => {
      if (m.tipo==='ingreso') ing += m.monto||0;
      else gas += m.monto||0;
      html += `<tr>
        <td><span class="badge ${m.tipo==='ingreso'?'b-green':'b-red'}">${m.tipo}</span></td>
        <td>${m.descripcion||'—'}</td><td>${m.categoria||'—'}</td>
        <td style="color:${m.tipo==='ingreso'?'var(--green)':'var(--red)'};font-weight:600">${fmtM(m.monto)}</td>
        <td>${m.fecha||'—'}</td>
        <td><button class="btn btn-d" style="padding:3px 7px" onclick="delGasto('${id}')">×</button></td>
      </tr>`;
    });
    document.getElementById('tbl-contabilidad').innerHTML = html || '<tr><td class="empty" colspan="6">Sin movimientos</td></tr>';
    document.getElementById('cont-ingresos').textContent = fmtM(ing);
    document.getElementById('cont-gastos').textContent = fmtM(gas);
    document.getElementById('cont-ganancia').textContent = fmtM(ing-gas);
  });
}

async function saveGasto(e) {
  e.preventDefault();
  const id = nowId();
  const monto = parseFloat(document.getElementById('gasto-monto').value||0);
  const tipo = document.getElementById('gasto-tipo').value;
  await db.ref(DB.gastos + '/' + id).set({
    tipo, monto,
    descripcion: document.getElementById('gasto-desc').value,
    categoria: document.getElementById('gasto-cat').value,
    fecha: document.getElementById('gasto-fecha').value || today()
  });
  closeModal('m-gasto');
  toast('Movimiento guardado', '#22c55e');
}

async function delGasto(id) {
  if (!confirm2('¿Eliminar este movimiento?')) return;
  await db.ref(DB.gastos + '/' + id).remove();
  toast('Eliminado');
}

// ─── DGII ─────────────────────────────────────────────────────────────────────
async function loadDGII() {
  const [fv, fc] = await Promise.all([
    db.ref(DB.facturas_v).once('value'),
    db.ref(DB.facturas_c).once('value')
  ]);
  let itbis_v=0, total_v=0, itbis_c=0, total_c=0;
  Object.values(fv.val()||{}).filter(f=>f.estado==='cobrada').forEach(f => { itbis_v += f.itbis||0; total_v += f.total||0; });
  Object.values(fc.val()||{}).filter(f=>f.estado==='pagada').forEach(f => { itbis_c += f.itbis||0; total_c += f.total||0; });
  const neto = itbis_v - itbis_c;
  document.getElementById('dgii-iv').textContent = fmtM(itbis_v);
  document.getElementById('dgii-ic').textContent = fmtM(itbis_c);
  document.getElementById('dgii-neto').textContent = fmtM(Math.abs(neto));
  document.getElementById('dgii-neto-label').textContent = neto > 0 ? 'DEBE PAGAR A LA DGII' : 'A FAVOR';
  document.getElementById('dgii-neto-box').style.background = neto > 0 ? 'rgba(239,68,68,.1)' : 'rgba(34,197,94,.1)';
  document.getElementById('dgii-tv').textContent = fmtM(total_v);
  document.getElementById('dgii-tc').textContent = fmtM(total_c);
}

// ─── ANALÍTICA ────────────────────────────────────────────────────────────────
async function loadAnalitica() {
  const [fv, fc, proy] = await Promise.all([
    db.ref(DB.facturas_v).once('value'),
    db.ref(DB.facturas_c).once('value'),
    db.ref(DB.proyectos).once('value')
  ]);
  let ing=0, gas=0, gan_proy=0;
  const mes_v={}, mes_g={};
  Object.values(fv.val()||{}).filter(f=>f.estado==='cobrada').forEach(f => {
    ing += f.total||0;
    const m = (f.fecha||'').substring(0,7);
    if (m) mes_v[m] = (mes_v[m]||0) + (f.total||0);
  });
  Object.values(fc.val()||{}).filter(f=>f.estado==='pagada').forEach(f => {
    gas += f.total||0;
    const m = (f.fecha||'').substring(0,7);
    if (m) mes_g[m] = (mes_g[m]||0) + (f.total||0);
  });
  Object.values(proy.val()||{}).forEach(p => gan_proy += p.ganancia||0);
  document.getElementById('ana-ing').textContent = fmtM(ing);
  document.getElementById('ana-gas').textContent = fmtM(gas);
  document.getElementById('ana-gan').textContent = fmtM(ing-gas);
  document.getElementById('ana-proy').textContent = fmtM(gan_proy);
  // Barras
  renderBarras('ana-bar-v', mes_v, '#4f6ef7');
  renderBarras('ana-bar-g', mes_g, '#ef4444');
}

function renderBarras(elId, data, color) {
  const el = document.getElementById(elId); if (!el) return;
  const entries = Object.entries(data).sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);
  if (!entries.length) { el.innerHTML = '<div style="color:var(--muted);text-align:center;padding:20px;font-size:12px">Sin datos</div>'; return; }
  const max = Math.max(...entries.map(e=>e[1]));
  el.innerHTML = `<div style="display:flex;align-items:flex-end;gap:6px;height:120px;padding-top:20px">
    ${entries.map(([m,v]) => `
      <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px">
        <div style="font-size:8px;color:var(--muted);writing-mode:vertical-rl">${fmtM(v)}</div>
        <div style="width:100%;border-radius:3px 3px 0 0;background:${color};height:${max>0?(v/max*80):4}px"></div>
        <div style="font-size:9px;color:var(--muted)">${m.substring(5)}</div>
      </div>
    `).join('')}
  </div>`;
}

// ─── SERVICIOS ────────────────────────────────────────────────────────────────
function loadServicios() {
  db.ref(DB.servicios).on('value', snap => {
    const data = snap.val() || {};
    let html = '';
    Object.entries(data).forEach(([id, s]) => {
      html += `<tr>
        <td><strong>${s.nombre}</strong></td>
        <td>${s.descripcion||'—'}</td>
        <td style="color:var(--accent)">${fmtM(s.precio)}</td>
        <td>${s.itbis_pct||18}%</td>
        <td style="display:flex;gap:4px">
          <button class="btn btn-d" style="padding:4px 8px" onclick="delServicio('${id}','${s.nombre}')">×</button>
        </td>
      </tr>`;
    });
    document.getElementById('tbl-servicios').innerHTML = html || '<tr><td class="empty" colspan="5">Sin servicios</td></tr>';
  });
}

async function saveServicio(e) {
  e.preventDefault();
  await db.ref(DB.servicios + '/' + nowId()).set({
    nombre: document.getElementById('serv-nombre').value,
    descripcion: document.getElementById('serv-desc').value,
    precio: parseFloat(document.getElementById('serv-precio').value||0),
    itbis_pct: parseFloat(document.getElementById('serv-itbis').value||18)
  });
  closeModal('m-servicio');
  toast('Servicio guardado', '#22c55e');
}

async function delServicio(id, nombre) {
  if (!confirm2(`¿Eliminar servicio ${nombre}?`)) return;
  await db.ref(DB.servicios + '/' + id).remove();
  toast('Servicio eliminado');
}
