const firebaseConfig = {
    apiKey: "AIzaSyAzBO8TzuGeAV-_nsGDgIWckWhV_vkOhTY",
    authDomain: "cartelera-nube.firebaseapp.com",
    databaseURL: "https://cartelera-nube-default-rtdb.firebaseio.com",
    projectId: "cartelera-nube",
    storageBucket: "cartelera-nube.firebasestorage.app",
    messagingSenderId: "333887658907",
    appId: "1:333887658907:web:c9d3904ad02a8fd9fe1f3e"
};

if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const db = firebase.database();

const urlParams = new URLSearchParams(window.location.search);
const sedeActual = urlParams.get('sede') || 'primaria';
const dbRemota = db.ref('cartelera/' + sedeActual);

if (sedeActual === 'kheila-gan') {
    const logo2 = document.getElementById('logo-secundario');
    if (logo2) logo2.style.display = 'inline-block';
}

let dataActual = { texto: [], fotos: [], zocalo: "", eventos: [] };
let idxFoto = -1;   // empieza en -1 para que la primera llamada muestre índice 0
let idxMensaje = 0;
let intervalFoto = null;

// ── Reloj ─────────────────────────────────────────────────────────
function actualizarReloj() {
    const ahora = new Date();
    document.getElementById('reloj').innerText =
        ahora.getHours().toString().padStart(2,'0') + ":" +
        ahora.getMinutes().toString().padStart(2,'0');
    document.getElementById('fecha-greg').innerText =
        ahora.toLocaleDateString('es-AR', {weekday:'long', day:'numeric', month:'long'});
    try {
        const heb = new Intl.DateTimeFormat('es-AR-u-ca-hebrew',
            {day:'numeric', month:'long', year:'numeric'}).format(ahora);
        document.getElementById('fecha-heb').innerText = heb;
    } catch(e) {}
    verificarEventos();
}

// ── Mostrar foto según formato ────────────────────────────────────
function mostrarFoto(foto) {
    if (!foto || !foto.url) return;

    const imgNormal   = document.getElementById('foto-principal');
    const imgCompleta = document.getElementById('foto-completa-img');

    if (foto.formato === 'completa') {
        // Pantalla completa: overlay position:fixed que tapa TODO
        imgCompleta.src = foto.url;
        document.body.classList.add('modo-foto-completa');
        imgNormal.style.display = 'none';
        imgNormal.src = '';
    } else {
        // Foto normal en el panel lateral
        document.body.classList.remove('modo-foto-completa');
        imgCompleta.src = '';
        imgNormal.src = foto.url;
        imgNormal.style.display = 'block';
    }
}

// ── Rotación de fotos ─────────────────────────────────────────────
function rotarFoto() {
    const fotos = dataActual.fotos || [];
    if (fotos.length === 0) {
        document.body.classList.remove('modo-foto-completa');
        return;
    }
    idxFoto = (idxFoto + 1) % fotos.length;
    mostrarFoto(fotos[idxFoto]);
}

// ── Rotación de mensajes ──────────────────────────────────────────
function rotarMensajes() {
    const mensajes = document.querySelectorAll('.mensaje-item');
    if (mensajes.length <= 1) return;
    mensajes.forEach(m => m.classList.remove('enfocado'));
    idxMensaje = (idxMensaje + 1) % mensajes.length;
    mensajes[idxMensaje].classList.add('enfocado');
}

// ── Eventos / bloqueo ─────────────────────────────────────────────
function verificarEventos() {
    const overlay = document.getElementById('overlay-evento');
    if (!overlay) return;
    if (!dataActual.eventos || dataActual.eventos.length === 0) {
        overlay.style.display = 'none';
        return;
    }
    const ahora = new Date();
    const hActual = ahora.getHours().toString().padStart(2,'0') + ":" +
                    ahora.getMinutes().toString().padStart(2,'0');
    const diaHoy  = ahora.getDay();
    const offset  = ahora.getTimezoneOffset() * 60000;
    const fechaHoy = (new Date(ahora - offset)).toISOString().split('T')[0];

    const evento = dataActual.eventos.find(e => {
        const cumpleF = (!e.fechaInicio || fechaHoy >= e.fechaInicio) &&
                        (!e.fechaFin    || fechaHoy <= e.fechaFin);
        const cumpleD = e.dias ? e.dias.includes(diaHoy) : true;
        const cumpleH = e.inicio && e.fin
            ? (hActual >= e.inicio && hActual <= e.fin) : true;
        return cumpleF && cumpleD && cumpleH;
    });

    if (evento) {
        const contenido = document.getElementById('texto-evento-contenido');
        if (contenido) contenido.innerText = evento.msg;
        overlay.style.display = 'flex';
    } else {
        overlay.style.display = 'none';
    }
}

// ── Firebase listener ─────────────────────────────────────────────
dbRemota.on('value', snap => {
    const val = snap.val();
    if (!val) return;

    dataActual = val;

    // Zócalo
    document.getElementById('texto-zocalo').innerText = dataActual.zocalo || "";

    // Mensajes
    const c = document.getElementById('escalera-mensajes');
    c.innerHTML = '';
    const mensajes = dataActual.texto || [];
    mensajes.forEach((t, i) => {
        const div = document.createElement('div');
        div.className = 'mensaje-item' + (i === 0 ? ' enfocado' : '');
        div.innerText = (typeof t === 'object') ? t.msg : t;
        c.appendChild(div);
    });

    // Ocultar col-texto si no hay mensajes
    if (mensajes.length === 0) {
        document.body.classList.add('sin-mensajes');
    } else {
        document.body.classList.remove('sin-mensajes');
    }

    // Arrancar o reiniciar la rotación de fotos
    clearInterval(intervalFoto);
    idxFoto = -1;           // reiniciar índice para empezar desde la foto 0
    rotarFoto();            // mostrar la primera foto YA (no esperar 20s)
    intervalFoto = setInterval(rotarFoto, 20000);
});

// ── Init ──────────────────────────────────────────────────────────
setInterval(actualizarReloj, 1000);
setInterval(rotarMensajes, 6000);
actualizarReloj();
