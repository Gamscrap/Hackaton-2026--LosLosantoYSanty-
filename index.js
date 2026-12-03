// Página de inicio: lista de próximos eventos (del calendario y avisos de remedios)

const USUARIO = 0;
const CANTIDAD_PROXIMOS = 6;

const listaProximos = document.getElementById('lista-proximos');

const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const TIPOS = {
    pastilla: 'Pastilla',
    turno: 'Turno médico',
    vacuna: 'Vacuna',
    otro: 'Otro'
};

// Pasa los eventos del calendario al formato de la lista
function formatearEventos(eventos) {
    return eventos.map(ev => ({
        numeroDia: aNumeroDia(ev.año, ev.mes, ev.dia),
        hora: ev.hora ?? '',
        titulo: ev.titulo || 'Sin título',
        detalle: [
            ev.tipo ? TIPOS[ev.tipo] ?? ev.tipo : '',
            ev.medicoNombre ? `${ev.medicoNombre} (${ev.medicoEspecialidad})` : ''
        ].filter(Boolean).join(' · '),
        clase: ev.tipo ? `tipo-${ev.tipo}` : 'tipo-otro'
    }));
}

// Avisos de compra y días sin stock de los remedios
function avisosRemedios(hoy) {
    const gestor = new GestorRemedios(USUARIO);
    const lista = [];

    for (const r of gestor.remedios) {
        const agotamiento = r.fechaAgotamiento();
        if (agotamiento === null) continue;
        const aviso = agotamiento - r.diasAviso;

        if (agotamiento > hoy) {
            lista.push({
                // Si el aviso ya pasó, se muestra hoy
                numeroDia: Math.max(aviso, hoy),
                hora: '',
                titulo: `Comprar ${r.nombre}`,
                detalle: `Se termina el ${formatearDia(agotamiento)}`,
                clase: 'tipo-comprar'
            });
        }
        lista.push({
            numeroDia: Math.max(agotamiento, hoy),
            hora: '',
            titulo: `Sin stock de ${r.nombre}`,
            detalle: 'No quedan pastillas',
            clase: 'tipo-sin-stock'
        });
    }
    return lista;
}

async function mostrarProximos() {
    const hoy = hoyNumeroDia();
    const evento = new Evento_dia(0, 0, 0, USUARIO);

    const todos = [
        ...formatearEventos(await evento.todosLosEventos()),
        ...avisosRemedios(hoy)
    ];

    const proximos = todos
        .filter(ev => ev.numeroDia >= hoy)
        .sort((a, b) => a.numeroDia - b.numeroDia || a.hora.localeCompare(b.hora))
        .slice(0, CANTIDAD_PROXIMOS);

    listaProximos.innerHTML = '';

    if (proximos.length === 0) {
        const vacio = document.createElement('li');
        vacio.classList.add('vacio');
        vacio.textContent = 'No tenés eventos próximos. ¡Agregá uno desde el calendario!';
        listaProximos.appendChild(vacio);
        return;
    }

    proximos.forEach(ev => {
        const f = desdeNumeroDia(ev.numeroDia);
        const nombreDia = ev.numeroDia === hoy ? 'hoy'
            : ev.numeroDia === hoy + 1 ? 'mañana'
            : DIAS_SEMANA[diaDeSemana(ev.numeroDia)];

        const item = document.createElement('li');
        item.classList.add('evento', ev.clase);

        const fecha = document.createElement('div');
        fecha.classList.add('fecha');
        const numero = document.createElement('strong');
        numero.textContent = `${f.dia}/${f.mes}`;
        const dia = document.createElement('span');
        dia.textContent = nombreDia;
        fecha.append(numero, dia);

        const info = document.createElement('div');
        info.classList.add('info');
        const titulo = document.createElement('strong');
        titulo.textContent = ev.titulo;
        const detalle = document.createElement('span');
        detalle.textContent = [ev.hora, ev.detalle].filter(Boolean).join(' · ');
        info.append(titulo, detalle);

        item.append(fecha, info);
        listaProximos.appendChild(item);
    });
}

mostrarProximos();
