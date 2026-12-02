const titulo = document.getElementById('Titulo');
const lista = document.getElementById('Compras');
const box = document.getElementById('Contenedor');
const buttons = document.getElementById('botones');

/*Creación de elementos (titulo):
Pd:'console.log()' es opcional.*/

//Creación de elementos (lista):
const Ariculos = [
    document.createElement('Li'),
    document.createElement('Li'),
    document.createElement('Li'),
    document.createElement('Li')
];
Ariculos[0].textContent = 'Leche';
Ariculos[1].textContent = 'queso';
Ariculos[2].textContent = 'jugo';
Ariculos[3].textContent = 'helado';

//Creación de elementos (box):
const contenido_1 = document.createElement('p');
contenido_1.textContent = 'Esta es una etiqueta dentro del div, insertada por JS';

//Experimento mio:
const boton1 = document.createElement('button');
boton1.textContent = 'Crear';
boton1.classList.add('boton');
const boton2 = document.createElement('button');
boton2.textContent = 'Crear';
boton2.classList.add('boton');

buttons.appendChild(boton1);
boton1.addEventListener('click',() =>{
    buttons.removeChild(boton1);
    buttons.appendChild(boton2);
    lista.appendChild(Ariculos[0]);
    lista.appendChild(Ariculos[1]);
    lista.appendChild(Ariculos[2]);
    lista.appendChild(Ariculos[3]);
    box.appendChild(contenido_1);
})
boton2.addEventListener('click',() =>{
    buttons.removeChild(boton2);
    buttons.appendChild(boton1);
    lista.removeChild(Ariculos[0]);
    lista.removeChild(Ariculos[1]);
    lista.removeChild(Ariculos[2]);
    lista.removeChild(Ariculos[3]);
    box.removeChild(contenido_1);
})



const calendario = document.getElementById('calendario');
const hoy = new Date();
const año = hoy.getFullYear();
const mes = hoy.getMonth();

const tituloMes = new Intl.DateTimeFormat('es', {
    month: 'long',
    year: 'numeric'
}).format(hoy);

calendario.innerHTML = `<h2>${tituloMes}</h2>`;
let fechaSeleccionada = {
    dia: null,
    mes: null,
    año: null
};
let evento = new Evento_dia(fechaSeleccionada.año, fechaSeleccionada.mes, fechaSeleccionada.dia, 0);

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
    celda.classList.add('dia');
    celda.setAttribute('aria-pressed', 'false');
    celda.setAttribute('aria-label', `${dia} de ${tituloMes}`);

    celda.addEventListener('click', async () => {
        const diaAnterior = calendario.querySelector('.dia.seleccionado');

        if (diaAnterior) {
            diaAnterior.classList.remove('seleccionado');
            diaAnterior.setAttribute('aria-pressed', 'false');
        }

        celda.classList.add('seleccionado');
        celda.setAttribute('aria-pressed', 'true');
        fechaSeleccionada = new Date(año, mes, dia);
        evento.setFecha(dia, mes + 1, año); // Ajuste del mes para que sea 1-12 en lugar de 0-11
        let cant = await evento.getCantidadEventos();
        console.log(`Cantidad de eventos para ${dia}/${mes + 1}/${año}: ${cant}`);

        const Doc_titulo_Eventos = document.getElementById('Evento');
        let contenido_eventos = [];

        Doc_titulo_Eventos.innerHTML = `<h3>Eventos para ${dia}/${mes + 1}/${año}:</h3>`;

        for (let i = 0; i < cant; i++) {
            evento.read_evento(i)
               .then(eventoData => {                
                    let Titulo = eventoData?.titulo || "No hay evento";
                    let horario = eventoData?.hora || "No hay hora";
                    console.log(`Titulo: ${Titulo}, Horario: ${horario}`);
                    const eventoInfo = document.createElement('p');
                    eventoInfo.textContent = `Evento ${i + 1}: ${Titulo}, Horario: ${horario}`;
                    Doc_titulo_Eventos.appendChild(eventoInfo);
                })
                .catch(error => console.error(error))
            ;
        }

    });

    calendario.appendChild(celda);
}



const test_text = document.getElementById('texto');
let texto = test_text.value;

test_text.addEventListener('enter', () => {
    texto = test_text.value;
    console.log(`Texto ingresado: ${texto}`);
});