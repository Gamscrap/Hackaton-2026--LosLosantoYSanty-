const calendario = document.getElementById('calendario');
const eventoDiv = document.getElementById('Evento');
const form = document.getElementById('form-evento');
const inputFecha = document.getElementById('evento-fecha');
const inputTitulo = document.getElementById('evento-titulo');
const inputHora = document.getElementById('evento-hora');
const inputTipo = document.getElementById('evento-tipo');
const inputNotas = document.getElementById('evento-notas');
const mensajeForm = document.getElementById('form-mensaje');

const USUARIO = 0;
const TIPOS = {
    pastilla: 'Pastilla',
    turno: 'Turno médico',
    vacuna: 'Vacuna',
    otro: 'Otro'
};

const hoy = new Date();
const año = hoy.getFullYear();
const mes = hoy.getMonth(); // 0-11

const tituloMes = new Intl.DateTimeFormat('es', {
    month: 'long',
    year: 'numeric'
}).format(hoy);

let evento = new Evento_dia(año, mes + 1, hoy.getDate(), USUARIO);

// Formatea un número a 2 dígitos (para el input date)
const dosDigitos = n => String(n).padStart(2, '0');

/* ---------- Calendario ---------- */

calendario.innerHTML = `<h2>${tituloMes}</h2>`;

const nombresDias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

nombresDias.forEach(nombre => {
    const encabezado = document.createElement('div');
    encabezado.textContent = nombre;
    encabezado.classList.add('nombre-dia');
    calendario.appendChild(encabezado);
});

const primerDia = new Date(año, mes, 1).getDay();
const diasDelMes = new Date(año, mes + 1, 0).getDate();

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

    celda.addEventListener('click', () => seleccionarDia(dia));

    calendario.appendChild(celda);
}

// Marca con un puntito los días que tienen eventos
async function marcarDiasConEventos() {
    const dias = await evento.getDiasConEventos(año, mes + 1);
    calendario.querySelectorAll('.dia').forEach(celda => {
        celda.classList.toggle('con-eventos', dias.has(Number(celda.dataset.dia)));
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
    inputFecha.value = `${año}-${dosDigitos(mes + 1)}-${dosDigitos(dia)}`;

    evento.setFecha(dia, mes + 1, año); // mes 1-12
    await mostrarEventos(dia, mes + 1, año);
}

async function mostrarEventos(dia, mesNum, añoNum) {
    const eventos = await evento.getEventos(); // un solo pedido (y el JSON ya está en cache)

    eventoDiv.innerHTML = '';
    const titulo = document.createElement('h3');
    titulo.textContent = `Eventos para ${dia}/${mesNum}/${añoNum}:`;
    eventoDiv.appendChild(titulo);

    if (eventos.length === 0) {
        const vacio = document.createElement('p');
        vacio.textContent = 'No hay eventos para este día.';
        eventoDiv.appendChild(vacio);
        return;
    }

    eventos.forEach((ev, i) => {
        const p = document.createElement('p');
        p.classList.add('evento-item');
        const tipo = ev.tipo ? ` [${TIPOS[ev.tipo] ?? ev.tipo}]` : '';
        p.textContent = `Evento ${i + 1}${tipo}: ${ev.titulo || 'Sin título'}, Horario: ${ev.hora || 'Sin hora'}`;
        if (ev.notas) {
            const notas = document.createElement('small');
            notas.textContent = ` — ${ev.notas}`;
            p.appendChild(notas);
        }
        eventoDiv.appendChild(p);
    });
}

/* ---------- Formulario ---------- */

form.addEventListener('submit', async e => {
    e.preventDefault();

    const titulo = inputTitulo.value.trim();
    if (!inputFecha.value || !titulo || !inputHora.value) {
        mensajeForm.textContent = 'Completá fecha, título y hora.';
        return;
    }

    const [añoEv, mesEv, diaEv] = inputFecha.value.split('-').map(Number);

    evento.setFecha(diaEv, mesEv, añoEv);
    evento.agregarEvento({
        titulo,
        hora: inputHora.value,
        tipo: inputTipo.value,
        notas: inputNotas.value.trim()
    });

    mensajeForm.textContent = `Evento guardado para el ${diaEv}/${mesEv}/${añoEv}.`;
    inputTitulo.value = '';
    inputNotas.value = '';

    await marcarDiasConEventos();

    // Si el evento es de este mes, mostramos ese día; si no, solo queda guardado
    if (añoEv === año && mesEv === mes + 1) {
        await seleccionarDia(diaEv);
    }
});

/* ---------- Inicio ---------- */

marcarDiasConEventos();
seleccionarDia(hoy.getDate());
