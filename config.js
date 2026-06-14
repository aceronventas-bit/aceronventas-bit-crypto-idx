// ACERON Firebase Config
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyA6GC2MYgYyjSZhTnbLqeqFjoXoUXkR4bg",
  authDomain: "crypto-idx-signals.firebaseapp.com",
  databaseURL: "https://crypto-idx-signals-default-rtdb.firebaseio.com",
  projectId: "crypto-idx-signals",
  storageBucket: "crypto-idx-signals.firebasestorage.app",
  messagingSenderId: "721925730638",
  appId: "1:721925730638:web:85234f19a4741b29012e1f"
};

// Paths en Firebase
const DB = {
  clientes:    'aceron/clientes',
  proveedores: 'aceron/proveedores',
  cotizaciones:'aceron/cotizaciones',
  proyectos:   'aceron/proyectos',
  abono_tb:    'aceron/abono_tb',
  facturas_v:  'aceron/facturas_venta',
  facturas_c:  'aceron/facturas_compra',
  empleados:   'aceron/empleados',
  nominas:     'aceron/nominas',
  prestamos:   'aceron/prestamos',
  inventario:  'aceron/inventario',
  procesos:    'aceron/procesos',
  cuentas:     'aceron/cuentas',
  movimientos: 'aceron/movimientos',
  gastos:      'aceron/gastos',
  servicios:   'aceron/servicios',
  recordatorios:'aceron/recordatorios',
  notas:       'aceron/notas'
};

// Helpers
const fmt = (n) => parseFloat(n||0).toLocaleString('es-DO',{minimumFractionDigits:2});
const fmtM = (n) => '$' + fmt(n);
const today = () => new Date().toISOString().split('T')[0];
const nowId = () => Date.now().toString();
const nextNum = async (prefix, path) => {
  const snap = await firebase.database().ref(path).orderByChild('numero').limitToLast(1).once('value');
  let last = 0;
  snap.forEach(c => {
    const n = parseInt((c.val().numero||'0').replace(prefix,''));
    if (n > last) last = n;
  });
  return `${prefix}${String(last+1).padStart(4,'0')}`;
};

// Notificación toast
const toast = (msg, color='#4f6ef7') => {
  let el = document.getElementById('toast-notif');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast-notif';
    el.style.cssText = 'position:fixed;bottom:24px;right:24px;padding:12px 20px;border-radius:8px;font-size:13px;font-weight:600;z-index:9999;color:#fff;box-shadow:0 4px 20px rgba(0,0,0,.5);transition:opacity .4s;max-width:320px';
    document.body.appendChild(el);
  }
  el.style.background = color;
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(el._t);
  el._t = setTimeout(() => el.style.opacity = '0', 3500);
};

const confirm2 = (msg) => window.confirm(msg);
