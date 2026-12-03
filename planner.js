const planner = document.getElementById('planner');
const dias = [
    { nombre: 'Lunes', numero: 1 },
    { nombre: 'Martes', numero: 2 },
    { nombre: 'Miércoles', numero: 3 },
    { nombre: 'Jueves', numero: 4 },
    { nombre: 'Viernes', numero: 5 },
    { nombre: 'Sábado', numero: 6 },
    { nombre: 'Domingo', numero: 0 }
];
const USUARIO = 0;
const gestorRemedios = new GestorRemedios(USUARIO);
const clavePlanner = `planner_User${USUARIO}`;
const formularioHorario = document.getElementById('form-horario');
const inputHorario = document.getElementById('nuevo-horario');
const mensajeHorario = document.getElementById('mensaje-horario');
const formularioToma = document.getElementById('form-toma');
const camposToma = document.getElementById('campos-toma');
const sinRemedios = document.getElementById('sin-remedios');
const selectorHorarioToma = document.getElementById('horario-toma');
const listaPastillasToma = document.getElementById('lista-pastillas-toma');
const botonAgregarFila = document.getElementById('agregar-fila-pastilla');
const mensajeToma = document.getElementById('mensaje-toma');
const tituloFormToma = document.getElementById('titulo-form-toma');
const botonGuardarToma = document.getElementById('guardar-toma');
const botonCancelarEdicion = document.getElementById('cancelar-edicion');
const botonMarcarTodos = document.getElementById('marcar-todos-dias');
const checksDias = [...formularioToma.querySelectorAll('input[name="dia-toma"]')];
const celdasPlanner = new Map();

// id de la toma que se está editando (null = se está agregando una nueva)
let tomaEditandoId = null;

const estadoInicial = cargarPlanner();
let horarios = estadoInicial.horarios;
let tomas = estadoInicial.tomas;

const tabla = document.createElement('table');
tabla.className = 'tabla-planner';
tabla.setAttribute('aria-label', 'Planner semanal de remedios');

const encabezado = document.createElement('thead');
const filaDias = document.createElement('tr');
const encabezadoHorario = document.createElement('th');
encabezadoHorario.scope = 'col';
encabezadoHorario.textContent = 'Horario';
filaDias.appendChild(encabezadoHorario);

dias.forEach(dia => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = dia.nombre;
    filaDias.appendChild(th);
});

const encabezadoAcciones = document.createElement('th');
encabezadoAcciones.scope = 'col';
encabezadoAcciones.textContent = 'Acciones';
filaDias.appendChild(encabezadoAcciones);

encabezado.appendChild(filaDias);
tabla.appendChild(encabezado);

const cuerpo = document.createElement('tbody');
tabla.appendChild(cuerpo);

function cargarPlanner() {
    try {
        const guardado = localStorage.getItem(clavePlanner);
        if (!guardado) {
            return { horarios: ['08:00', '09:00', '10:00', '11:00'], tomas: [] };
        }

        const estado = JSON.parse(guardado);
        if (!Array.isArray(estado.horarios) || !Array.isArray(estado.tomas)) {
            throw new Error('El formato guardado del planner no es válido.');
        }
        return estado;
    } catch (error) {
        console.error('No se pudo cargar el planner guardado:', error);
        mensajeToma.textContent = 'No se pudieron cargar los horarios guardados.';
        return { horarios: ['08:00', '09:00', '10:00', '11:00'], tomas: [] };
    }
}

function guardarPlanner(horariosNuevos, tomasNuevas, mensajeError) {
    try {
        localStorage.setItem(clavePlanner, JSON.stringify({
            horarios: horariosNuevos,
            tomas: tomasNuevas
        }));
    } catch (error) {
        console.error('No se pudo guardar el planner:', error);
        mensajeError.textContent = 'No se pudieron guardar los cambios. Revisá el almacenamiento del navegador.';
        return false;
    }

    horarios = horariosNuevos;
    tomas = tomasNuevas;
    return true;
}

function claveCelda(dia, horario) {
    return `${dia}-${horario}`;
}

function actualizarSelectorHorarios() {
    const seleccionAnterior = selectorHorarioToma.value;
    selectorHorarioToma.replaceChildren();

    horarios.forEach(horario => {
        const opcion = document.createElement('option');
        opcion.value = horario;
        opcion.textContent = horario;
        selectorHorarioToma.appendChild(opcion);
    });

    if (horarios.includes(seleccionAnterior)) {
        selectorHorarioToma.value = seleccionAnterior;
    }
}

function dibujarHorarios() {
    // Vuelve a crear las filas desde la lista actual para reflejar cambios sin duplicarlas.
    cuerpo.replaceChildren();
    celdasPlanner.clear();

    horarios.forEach(horario => {
        // Cada horario tiene una fila; las celdas de los días muestran las tomas de ese momento.
        const fila = document.createElement('tr');
        const encabezadoHora = document.createElement('th');
        encabezadoHora.scope = 'row';
        encabezadoHora.textContent = horario;
        fila.appendChild(encabezadoHora);

        dias.forEach(dia => {
            const celda = document.createElement('td');
            celda.setAttribute('aria-label', `${dia.nombre}, ${horario}`);
            celdasPlanner.set(claveCelda(dia.numero, horario), celda);
            fila.appendChild(celda);
        });

        const celdaAcciones = document.createElement('td');
        const botonQuitar = document.createElement('button');
        botonQuitar.type = 'button';
        botonQuitar.textContent = 'Quitar';
        botonQuitar.setAttribute('aria-label', `Quitar horario ${horario}`);
        botonQuitar.disabled = horarios.length === 1;
        botonQuitar.addEventListener('click', () => quitarHorario(horario));
        celdaAcciones.appendChild(botonQuitar);
        fila.appendChild(celdaAcciones);

        cuerpo.appendChild(fila);
    });

    actualizarSelectorHorarios();
    dibujarTomas();
}

function dibujarTomas() {
    celdasPlanner.forEach(celda => celda.replaceChildren());

    tomas.forEach(toma => {
        const celda = celdasPlanner.get(claveCelda(toma.dia, toma.horario));
        if (!celda) {
            return;
        }

        const remedio = gestorRemedios.remedios.find(item => item.id === toma.remedioId);
        const nombre = remedio ? remedio.nombre : toma.remedioNombre;
        const dosis = remedio ? `${remedio.dosis} ${remedio.unidad}` : `${toma.remedioDosis} ${toma.remedioUnidad}`;
        const pastilla = document.createElement('div');
        pastilla.className = 'planner-pastilla';

        const texto = document.createElement('span');
        texto.textContent = `${nombre} (${dosis}) × ${toma.cantidad}`;
        pastilla.appendChild(texto);

        const botonEditar = document.createElement('button');
        botonEditar.type = 'button';
        botonEditar.textContent = 'Editar';
        botonEditar.setAttribute('aria-label', `Editar ${nombre} del planner`);
        botonEditar.addEventListener('click', () => editarToma(toma.id));

        const botonQuitar = document.createElement('button');
        botonQuitar.type = 'button';
        botonQuitar.textContent = 'Quitar';
        botonQuitar.setAttribute('aria-label', `Quitar ${nombre} del planner`);
        botonQuitar.addEventListener('click', () => quitarToma(toma.id));

        // Editar y Quitar juntos en la misma línea
        const botones = document.createElement('div');
        botones.className = 'botones-pastilla';
        botones.append(botonEditar, botonQuitar);
        pastilla.appendChild(botones);

        celda.appendChild(pastilla);
    });
}

function quitarHorario(horario) {
    // Conserva al menos un horario y evita ocultar tomas que ya están asignadas.
    if (horarios.length <= 1) {
        return;
    }
    if (tomas.some(toma => toma.horario === horario)) {
        mensajeHorario.textContent = 'Quitá primero las pastillas asignadas a ese horario.';
        return;
    }

    const horariosNuevos = horarios.filter(item => item !== horario);
    if (guardarPlanner(horariosNuevos, tomas, mensajeHorario)) {
        dibujarHorarios();
        mensajeHorario.textContent = `Se quitó el horario ${horario}.`;
    }
}

function quitarToma(id) {
    const tomasNuevas = tomas.filter(toma => toma.id !== id);
    if (guardarPlanner(horarios, tomasNuevas, mensajeToma)) {
        if (tomaEditandoId === id) {
            salirModoEdicion();
        }
        dibujarHorarios();
        mensajeToma.textContent = 'Se quitó la pastilla del planner.';
    }
}

function crearFilaPastilla(remedioId = '', cantidad = 1) {
    const fila = document.createElement('div');
    fila.className = 'fila-pastilla';

    const etiquetaRemedio = document.createElement('label');
    etiquetaRemedio.textContent = 'Pastilla';
    const selectorRemedio = document.createElement('select');
    selectorRemedio.className = 'selector-remedio';
    selectorRemedio.required = true;

    const opcionInicial = document.createElement('option');
    opcionInicial.value = '';
    opcionInicial.textContent = 'Elegí un remedio';
    selectorRemedio.appendChild(opcionInicial);

    gestorRemedios.remedios.forEach(remedio => {
        const opcion = document.createElement('option');
        opcion.value = remedio.id;
        opcion.textContent = `${remedio.nombre} (${remedio.dosis} ${remedio.unidad})`;
        selectorRemedio.appendChild(opcion);
    });
    selectorRemedio.value = remedioId;
    etiquetaRemedio.appendChild(selectorRemedio);

    const etiquetaCantidad = document.createElement('label');
    etiquetaCantidad.textContent = 'Cantidad';
    const inputCantidad = document.createElement('input');
    inputCantidad.className = 'cantidad-pastillas';
    inputCantidad.type = 'number';
    inputCantidad.min = '1';
    inputCantidad.step = '1';
    inputCantidad.value = String(cantidad);
    inputCantidad.required = true;
    etiquetaCantidad.appendChild(inputCantidad);

    const botonQuitar = document.createElement('button');
    botonQuitar.type = 'button';
    botonQuitar.textContent = 'Quitar';
    botonQuitar.addEventListener('click', () => {
        fila.remove();
        actualizarBotonesFilas();
    });

    fila.append(etiquetaRemedio, etiquetaCantidad, botonQuitar);
    listaPastillasToma.appendChild(fila);
    actualizarBotonesFilas();
}

function actualizarBotonesFilas() {
    const filas = listaPastillasToma.querySelectorAll('.fila-pastilla');
    filas.forEach(fila => {
        fila.querySelector('button').disabled = filas.length === 1;
    });
}

function agregarPastillasAlPlanner(event) {
    event.preventDefault();

    const diasSeleccionados = [...formularioToma.querySelectorAll('input[name="dia-toma"]:checked')]
        .map(input => Number(input.value));
    if (diasSeleccionados.length === 0) {
        mensajeToma.textContent = 'Elegí al menos un día de la semana.';
        return;
    }

    const selecciones = [...listaPastillasToma.querySelectorAll('.fila-pastilla')].map(fila => ({
        remedio: gestorRemedios.remedios.find(item => item.id === fila.querySelector('.selector-remedio').value),
        cantidad: Number(fila.querySelector('.cantidad-pastillas').value)
    }));

    if (selecciones.some(item => !item.remedio || !Number.isInteger(item.cantidad) || item.cantidad < 1)) {
        mensajeToma.textContent = 'Elegí un remedio e indicá una cantidad válida para cada pastilla.';
        return;
    }

    const horario = selectorHorarioToma.value;
    // Al editar, la toma original se reemplaza por lo que quedó en el formulario
    const tomasNuevas = tomas
        .filter(toma => toma.id !== tomaEditandoId)
        .map(toma => ({ ...toma }));

    diasSeleccionados.forEach(dia => {
        selecciones.forEach(({ remedio, cantidad }) => {
            const existente = tomasNuevas.find(toma =>
                toma.dia === dia && toma.horario === horario && toma.remedioId === remedio.id
            );

            if (existente) {
                existente.cantidad += cantidad;
            } else {
                tomasNuevas.push({
                    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
                    dia,
                    horario,
                    remedioId: remedio.id,
                    remedioNombre: remedio.nombre,
                    remedioDosis: remedio.dosis,
                    remedioUnidad: remedio.unidad,
                    cantidad
                });
            }
        });
    });

    if (guardarPlanner(horarios, tomasNuevas, mensajeToma)) {
        const estabaEditando = tomaEditandoId !== null;
        dibujarHorarios();
        salirModoEdicion();
        mensajeToma.textContent = estabaEditando
            ? 'Se guardaron los cambios.'
            : 'Las pastillas se agregaron al planner semanal.';
    }
}

/* ---------- Editar una toma ya cargada ---------- */

function editarToma(id) {
    const toma = tomas.find(item => item.id === id);
    if (!toma) {
        return;
    }

    tomaEditandoId = id;

    // Cargamos los datos de la toma en el formulario
    formularioToma.reset();
    selectorHorarioToma.value = toma.horario;
    checksDias.forEach(check => {
        check.checked = Number(check.value) === toma.dia;
    });
    actualizarBotonMarcarTodos();

    listaPastillasToma.replaceChildren();
    crearFilaPastilla(toma.remedioId, toma.cantidad);

    tituloFormToma.textContent = 'Editar pastilla del planner';
    botonGuardarToma.textContent = 'Guardar cambios';
    botonCancelarEdicion.hidden = false;
    mensajeToma.textContent = gestorRemedios.remedios.some(r => r.id === toma.remedioId)
        ? ''
        : 'Ese remedio ya no está cargado: elegí otro.';

    formularioToma.scrollIntoView({ behavior: 'smooth', block: 'center' });
    selectorHorarioToma.focus({ preventScroll: true });
}

function salirModoEdicion() {
    tomaEditandoId = null;
    formularioToma.reset();
    actualizarBotonMarcarTodos();
    listaPastillasToma.replaceChildren();
    if (gestorRemedios.remedios.length > 0) {
        crearFilaPastilla();
    }

    tituloFormToma.textContent = 'Agregar pastilla(s) al planner';
    botonGuardarToma.textContent = 'Guardar en el planner';
    botonCancelarEdicion.hidden = true;
}

/* ---------- Botón "Marcar todos" los días ---------- */

function actualizarBotonMarcarTodos() {
    const todosMarcados = checksDias.every(check => check.checked);
    botonMarcarTodos.textContent = todosMarcados ? 'Desmarcar todos' : 'Marcar todos';
}

botonMarcarTodos.addEventListener('click', () => {
    const marcar = !checksDias.every(check => check.checked);
    checksDias.forEach(check => {
        check.checked = marcar;
    });
    actualizarBotonMarcarTodos();
});

checksDias.forEach(check => check.addEventListener('change', actualizarBotonMarcarTodos));

botonCancelarEdicion.addEventListener('click', () => {
    salirModoEdicion();
    mensajeToma.textContent = 'Edición cancelada.';
});

formularioHorario.addEventListener('submit', event => {
    event.preventDefault();

    const horario = inputHorario.value;
    if (horarios.includes(horario)) {
        mensajeHorario.textContent = `El horario ${horario} ya está en la tabla.`;
        return;
    }

    const horariosNuevos = [...horarios, horario].sort();
    if (guardarPlanner(horariosNuevos, tomas, mensajeHorario)) {
        dibujarHorarios();
        mensajeHorario.textContent = `Se agregó el horario ${horario}.`;
        formularioHorario.reset();
        inputHorario.focus();
    }
});

botonAgregarFila.addEventListener('click', crearFilaPastilla);
formularioToma.addEventListener('submit', agregarPastillasAlPlanner);

if (gestorRemedios.remedios.length === 0) {
    camposToma.disabled = true;
    sinRemedios.hidden = false;
} else {
    crearFilaPastilla();
}

planner.appendChild(tabla);
dibujarHorarios();