// Página de remedios: formulario para cargarlos y lista con el stock

const gestor = new GestorRemedios(0);

const formRemedio = document.getElementById('form-remedios');
const listaRemedios = document.getElementById('lista-remedios');
const mensajeRemedio = document.getElementById('remedio-mensaje');
const checkTodos = document.getElementById('remedio-todos-los-dias');
const checksDias = [...document.querySelectorAll('input[name="dia-semana"]')];

/* ---------- "Todos los días" marca o desmarca todos ---------- */

checkTodos.addEventListener('change', () => {
    checksDias.forEach(c => c.checked = checkTodos.checked);
});

checksDias.forEach(c => c.addEventListener('change', () => {
    checkTodos.checked = checksDias.every(ch => ch.checked);
}));

/* ---------- Guardar un remedio ---------- */

formRemedio.addEventListener('submit', e => {
    e.preventDefault();

    const nombre = document.getElementById('remedio-nombre').value.trim();
    const dosis = Number(document.getElementById('remedio-dosis').value);
    const unidad = document.getElementById('remedio-unidad').value;
    const pastillasPorCaja = Number(document.getElementById('remedio-caja').value);
    const stockTexto = document.getElementById('remedio-stock').value;
    const pastillasPorDia = Number(document.getElementById('remedio-por-dia').value);
    const diasAviso = Number(document.getElementById('remedio-aviso').value || 5);
    const diasSemana = checksDias.filter(c => c.checked).map(c => Number(c.value));

    if (!nombre || dosis <= 0 || pastillasPorCaja <= 0 || pastillasPorDia <= 0) {
        mensajeRemedio.textContent = 'Completá nombre, dosis, pastillas por caja y pastillas por día.';
        return;
    }
    if (diasSemana.length === 0) {
        mensajeRemedio.textContent = 'Elegí al menos un día de la semana.';
        return;
    }

    gestor.agregar({
        nombre,
        dosis,
        unidad,
        pastillasPorCaja,
        // Si no dice cuántas tiene, suponemos una caja nueva
        stock: stockTexto === '' ? pastillasPorCaja : Number(stockTexto),
        pastillasPorDia,
        diasSemana,
        diasAviso
    });

    mensajeRemedio.textContent = `${nombre} guardado.`;
    formRemedio.reset();
    checkTodos.checked = true;
    checksDias.forEach(c => c.checked = true);
    mostrarRemedios();
});

/* ---------- Lista de remedios con stock ---------- */

function mostrarRemedios() {
    listaRemedios.innerHTML = '';

    if (gestor.remedios.length === 0) {
        const vacio = document.createElement('p');
        vacio.textContent = 'Todavía no cargaste remedios.';
        listaRemedios.appendChild(vacio);
        return;
    }

    const hoy = hoyNumeroDia();

    gestor.remedios.forEach(r => {
        const tarjeta = document.createElement('div');
        tarjeta.classList.add('remedio');

        const agotamiento = r.fechaAgotamiento();
        const aviso = r.fechaAviso();
        if (aviso !== null && hoy >= aviso) tarjeta.classList.add('urgente');

        const titulo = document.createElement('h4');
        titulo.textContent = `${r.nombre} (${r.dosis} ${r.unidad})`;

        const stock = document.createElement('p');
        stock.textContent = `Stock: ${r.textoPastillas(r.stockHoy())} (caja de ${r.pastillasPorCaja})`;

        const toma = document.createElement('p');
        toma.textContent = `Toma: ${r.textoPastillas(r.pastillasPorDia)}, ${r.textoFrecuencia()}`;

        const estado = document.createElement('p');
        estado.classList.add('estado');
        if (agotamiento === null) {
            estado.textContent = 'No se acaba en los próximos años.';
        } else if (hoy >= agotamiento) {
            estado.textContent = `¡Te quedaste sin pastillas! (desde el ${formatearDia(agotamiento)})`;
        } else if (hoy >= aviso) {
            estado.textContent = `¡Hay que comprar! Se terminan el ${formatearDia(agotamiento)}.`;
        } else {
            estado.textContent = `Se terminan el ${formatearDia(agotamiento)}. Te avisamos el ${formatearDia(aviso)}.`;
        }

        const botones = document.createElement('div');
        botones.classList.add('botones-remedio');

        const btnCompra = document.createElement('button');
        btnCompra.type = 'button';
        btnCompra.textContent = 'Compré una caja';
        btnCompra.addEventListener('click', () => {
            gestor.registrarCompra(r.id);
            mostrarRemedios();
        });

        const btnEliminar = document.createElement('button');
        btnEliminar.type = 'button';
        btnEliminar.textContent = 'Eliminar';
        btnEliminar.classList.add('secundario');
        btnEliminar.addEventListener('click', () => {
            gestor.eliminar(r.id);
            mostrarRemedios();
        });

        botones.append(btnCompra, btnEliminar);
        tarjeta.append(titulo, stock, toma, estado, botones);
        listaRemedios.appendChild(tarjeta);
    });
}

mostrarRemedios();
