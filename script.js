const calendario = document.getElementById('calendario');
const eventoDiv = document.getElementById('Evento');
const form = document.getElementById('form-evento');
const inputFecha = document.getElementById('evento-fecha');
const inputTitulo = document.getElementById('evento-titulo');
const inputHora = document.getElementById('evento-hora');
const inputTipo = document.getElementById('evento-tipo');
const inputNotas = document.getElementById('evento-notas');
const inputMedico = document.getElementById('evento-medico');
const campoMedico = document.getElementById('campo-medico');
const avisoSinMedicos = document.getElementById('sin-medicos');
const mensajeForm = document.getElementById('form-mensaje');

const USUARIO = 0;
const TIPOS = {
    pastilla: 'Pastilla',
    turno: 'Turno médico',
    vacuna: 'Vacuna',
    otro: 'Otro'
};

const gestorMedicos = new GestorMedicos(USUARIO);

const hoy = new Date();
let añoVista = hoy.getFullYear();
let mesVista = hoy.getMonth(); // 0-11, mes que se está mostrando

let evento = new Evento_dia(añoVista, mesVista + 1, hoy.getDate(), USUARIO);
const remedios = new GestorRemedios(USUARIO);

// Formatea un número a 2 dígitos (para el input date)
const dosDigitos = n => String(n).padStart(2, '0');

const nombresDias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/* ---------- Calendario ---------- */

function dibujarCalendario() {
    calendario.innerHTML = '';

    const tituloMes = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' })
        .format(new Date(añoVista, mesVista, 1));

    // Encabezado con flechas para cambiar de mes
    const encabezado = document.createElement('div');
    encabezado.classList.add('encabezado-mes');

    const btnAnterior = document.createElement('button');
    btnAnterior.type = 'button';
    btnAnterior.textContent = '‹';
    btnAnterior.classList.add('nav-mes');
    btnAnterior.setAttribute('aria-label', 'Mes anterior');
    btnAnterior.addEventListener('click', () => cambiarMes(-1));

    const titulo = document.createElement('h2');
    titulo.textContent = tituloMes;

    const btnSiguiente = document.createElement('button');
    btnSiguiente.type = 'button';
    btnSiguiente.textContent = '›';
    btnSiguiente.classList.add('nav-mes');
    btnSiguiente.setAttribute('aria-label', 'Mes siguiente');
    btnSiguiente.addEventListener('click', () => cambiarMes(1));

    encabezado.append(btnAnterior, titulo, btnSiguiente);
    calendario.appendChild(encabezado);

    nombresDias.forEach(nombre => {
        const nombreDia = document.createElement('div');
        nombreDia.textContent = nombre;
        nombreDia.classList.add('nombre-dia');
        calendario.appendChild(nombreDia);
    });

    const primerDia = new Date(añoVista, mesVista, 1).getDay();
    const diasDelMes = new Date(añoVista, mesVista + 1, 0).getDate();

    for (let espacio = 0; espacio < primerDia; espacio++) {
        calendario.appendChild(document.createElement('div'));
    }

    for (let dia = 1; dia <= diasDelMes; dia++) {
        const celda = document.createElement('button');
        celda.type = 'button';
        celda.textContent = dia;
        celda.dataset.dia = dia;
        celda.classList.add('dia');
        celda.setAttribute('aria-pressed', 'false');
        celda.setAttribute('aria-label', `${dia} de ${tituloMes}`);

        if (añoVista === hoy.getFullYear() && mesVista === hoy.getMonth() && dia === hoy.getDate()) {
            celda.classList.add('hoy');
        }

        celda.addEventListener('click', () => seleccionarDia(dia));
        calendario.appendChild(celda);
    }

    marcarDias();
}

function cambiarMes(cambio) {
    mesVista += cambio;
    if (mesVista < 0) { mesVista = 11; añoVista--; }
    if (mesVista > 11) { mesVista = 0; añoVista++; }

    dibujarCalendario();

    // En el mes actual se selecciona hoy; en otros meses, el día 1
    const esMesActual = añoVista === hoy.getFullYear() && mesVista === hoy.getMonth();
    seleccionarDia(esMesActual ? hoy.getDate() : 1);
}

// Puntito en los días con eventos, borde naranja en el aviso de compra y rojo el día sin stock
async function marcarDias() {
    const diasEventos = await evento.getDiasConEventos(añoVista, mesVista + 1);
    const diasAviso = remedios.diasConAviso(añoVista, mesVista + 1);

    calendario.querySelectorAll('.dia').forEach(celda => {
        const dia = Number(celda.dataset.dia);
        celda.classList.toggle('con-eventos', diasEventos.has(dia));
        celda.classList.toggle('aviso-compra', diasAviso.comprar.has(dia));
        celda.classList.toggle('sin-stock', diasAviso.sinStock.has(dia));
    });
}

async function seleccionarDia(dia) {
    const diaAnterior = calendario.querySelector('.dia.seleccionado');
    if (diaAnterior) {
        diaAnterior.classList.remove('seleccionado');
        diaAnterior.setAttribute('aria-pressed', 'false');
    }

    const celda = calendario.querySelector(`.dia[data-dia="${dia}"]`);
    celda.classList.add('seleccionado');
    celda.setAttribute('aria-pressed', 'true');

    // El formulario arranca con la fecha del día elegido
    inputFecha.value = `${añoVista}-${dosDigitos(mesVista + 1)}-${dosDigitos(dia)}`;

    evento.setFecha(dia, mesVista + 1, añoVista); // mes 1-12
    await mostrarDia(dia, mesVista + 1, añoVista);
}

async function mostrarDia(dia, mesNum, añoNum) {
    const eventos = await evento.getEventos();
    const itemsRemedios = remedios.itemsDelDia(aNumeroDia(añoNum, mesNum, dia));

    eventoDiv.innerHTML = '';
    const titulo = document.createElement('h3');
    titulo.textContent = `Eventos del ${dia}/${mesNum}/${añoNum}`;
    eventoDiv.appendChild(titulo);

    const lista = document.createElement('ul');
    lista.classList.add('lista-eventos');

    // Primero los días sin stock, después los avisos de compra
    const orden = { agotado: 0, comprar: 1 };
    itemsRemedios
        .sort((a, b) => orden[a.tipo] - orden[b.tipo])
        .forEach(item => {
            const clase = item.tipo === 'agotado' ? 'tipo-sin-stock' : 'tipo-comprar';
            const etiqueta = item.tipo === 'agotado' ? 'Sin stock' : 'Comprar';
            lista.appendChild(crearTarjeta(clase, 'Aviso', etiqueta, item.texto, ''));
        });

    eventos.forEach(ev => {
        const tipo = ev.tipo ? TIPOS[ev.tipo] ?? ev.tipo : '';
        const medico = ev.medicoNombre ? `${ev.medicoNombre} (${ev.medicoEspecialidad})` : '';
        const detalle = [tipo, medico, ev.notas].filter(Boolean).join(' · ');
        const tarjeta = crearTarjeta(
            ev.tipo ? `tipo-${ev.tipo}` : 'tipo-otro',
            ev.hora || '--:--',
            'hs',
            ev.titulo || 'Sin título',
            detalle
        );

        const btnEliminar = document.createElement('button');
        btnEliminar.type = 'button';
        btnEliminar.classList.add('btn-eliminar');
        btnEliminar.textContent = '✕';
        btnEliminar.title = 'Eliminar evento';
        btnEliminar.setAttribute('aria-label', `Eliminar ${ev.titulo || 'evento'}`);
        btnEliminar.addEventListener('click', async () => {
            if (!confirm(`¿Eliminar "${ev.titulo || 'este evento'}"?`)) return;
            evento.eliminarEvento(ev);
            await marcarDias();
            await mostrarDia(dia, mesNum, añoNum);
        });

        tarjeta.appendChild(btnEliminar);
        lista.appendChild(tarjeta);
    });

    if (lista.children.length === 0) {
        const vacio = document.createElement('p');
        vacio.classList.add('vacio');
        vacio.textContent = 'No hay eventos para este día.';
        eventoDiv.appendChild(vacio);
        return;
    }

    eventoDiv.appendChild(lista);
}

// Tarjeta con el mismo estilo que "Próximos eventos" del inicio
function crearTarjeta(clase, arriba, abajo, titulo, detalle) {
    const item = document.createElement('li');
    item.classList.add('evento', clase);

    const columna = document.createElement('div');
    columna.classList.add('fecha');
    const fuerte = document.createElement('strong');
    fuerte.textContent = arriba;
    const chico = document.createElement('span');
    chico.textContent = abajo;
    columna.append(fuerte, chico);

    const info = document.createElement('div');
    info.classList.add('info');
    const tituloEl = document.createElement('strong');
    tituloEl.textContent = titulo;
    info.appendChild(tituloEl);
    if (detalle) {
        const detalleEl = document.createElement('span');
        detalleEl.textContent = detalle;
        info.appendChild(detalleEl);
    }

    item.append(columna, info);
    return item;
}

/* ---------- Formulario de eventos ---------- */

// Opciones del selector de médicos: los cargados + "Otro"
function llenarSelectorMedicos() {
    inputMedico.innerHTML = '';

    gestorMedicos.medicos.forEach(medico => {
        const opcion = document.createElement('option');
        opcion.value = medico.id;
        opcion.textContent = medico.texto();
        inputMedico.appendChild(opcion);
    });

    const otro = document.createElement('option');
    otro.value = 'otro';
    otro.textContent = 'Otro';
    inputMedico.appendChild(otro);
}

// El campo "Médico" aparece solo si el evento es un turno médico
function actualizarCampoMedico() {
    campoMedico.hidden = inputTipo.value !== 'turno';
    avisoSinMedicos.hidden = gestorMedicos.medicos.length > 0;
}

inputTipo.addEventListener('change', actualizarCampoMedico);

form.addEventListener('submit', async e => {
    e.preventDefault();

    const titulo = inputTitulo.value.trim();
    if (!inputFecha.value || !titulo || !inputHora.value) {
        mensajeForm.textContent = 'Completá fecha, título y hora.';
        return;
    }

    const [añoEv, mesEv, diaEv] = inputFecha.value.split('-').map(Number);

    const datos = {
        titulo,
        hora: inputHora.value,
        tipo: inputTipo.value,
        notas: inputNotas.value.trim()
    };

    // Si es un turno con un médico cargado, guardamos sus datos.
    // Guardamos también nombre y especialidad para que se sigan viendo si después se borra el médico.
    if (inputTipo.value === 'turno' && inputMedico.value !== 'otro') {
        const medico = gestorMedicos.buscar(inputMedico.value);
        if (medico) {
            datos.medicoId = medico.id;
            datos.medicoNombre = medico.nombre;
            datos.medicoEspecialidad = medico.especialidad;
        }
    }

    evento.setFecha(diaEv, mesEv, añoEv);
    evento.agregarEvento(datos);

    mensajeForm.textContent = `Evento guardado para el ${diaEv}/${mesEv}/${añoEv}.`;
    inputTitulo.value = '';
    inputNotas.value = '';

    // Vamos al mes del evento y lo mostramos
    añoVista = añoEv;
    mesVista = mesEv - 1;
    dibujarCalendario();
    await seleccionarDia(diaEv);
});

/* ---------- Inicio ---------- */

llenarSelectorMedicos();
actualizarCampoMedico();

dibujarCalendario();
seleccionarDia(hoy.getDate());
