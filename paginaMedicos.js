// Página de médicos: formulario para cargarlos y lista de los ya cargados

const gestorMedicos = new GestorMedicos(0);

const formMedico = document.getElementById('form-medico');
const inputNombreMedico = document.getElementById('medico-nombre');
const inputEspecialidad = document.getElementById('medico-especialidad');
const mensajeMedico = document.getElementById('medico-mensaje');
const listaMedicos = document.getElementById('lista-medicos');

formMedico.addEventListener('submit', e => {
    e.preventDefault();

    const nombre = inputNombreMedico.value.trim();
    const especialidad = inputEspecialidad.value.trim();

    if (!nombre || !especialidad) {
        mensajeMedico.textContent = 'Completá el nombre completo y la especialidad.';
        return;
    }

    gestorMedicos.agregar({ nombre, especialidad });

    mensajeMedico.textContent = `${nombre} guardado.`;
    formMedico.reset();
    inputNombreMedico.focus();
    mostrarMedicos();
});

function mostrarMedicos() {
    listaMedicos.innerHTML = '';

    if (gestorMedicos.medicos.length === 0) {
        const vacio = document.createElement('p');
        vacio.classList.add('vacio');
        vacio.textContent = 'Todavía no cargaste médicos.';
        listaMedicos.appendChild(vacio);
        return;
    }

    gestorMedicos.medicos.forEach(medico => {
        const tarjeta = document.createElement('div');
        tarjeta.classList.add('medico');

        const datos = document.createElement('div');
        const nombre = document.createElement('h4');
        nombre.textContent = medico.nombre;
        const especialidad = document.createElement('p');
        especialidad.textContent = medico.especialidad;
        datos.append(nombre, especialidad);

        const btnEliminar = document.createElement('button');
        btnEliminar.type = 'button';
        btnEliminar.classList.add('btn-eliminar');
        btnEliminar.textContent = '✕';
        btnEliminar.title = 'Eliminar médico';
        btnEliminar.setAttribute('aria-label', `Eliminar a ${medico.nombre}`);
        btnEliminar.addEventListener('click', () => {
            if (!confirm(`¿Eliminar a ${medico.nombre}?`)) return;
            gestorMedicos.eliminar(medico.id);
            mensajeMedico.textContent = `${medico.nombre} eliminado.`;
            mostrarMedicos();
        });

        tarjeta.append(datos, btnEliminar);
        listaMedicos.appendChild(tarjeta);
    });
}

mostrarMedicos();
