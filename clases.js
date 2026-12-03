class Fecha {
    constructor(dia, mes, año) {
        this.dia = dia;
        this.mes = mes;
        this.año = año;
    }
}

// Carpeta donde está este archivo (la raíz del proyecto), para encontrar los JSON
// sin importar desde qué carpeta se abra la página
const BASE_DATOS = new URL('.', document.currentScript.src);

class Evento_dia {
    // Cache compartido: el JSON de cada usuario se descarga una sola vez
    static cacheJSON = {};

    Fecha = new Fecha(0, 0, 0);
    usuario = -1;

    constructor(año, mes, dia, usuario) {
        this.Fecha = new Fecha(dia, mes, año);
        this.usuario = usuario;
    }

    setFecha(dia, mes, año) {
        this.Fecha = new Fecha(dia, mes, año);
    }

    getFecha() {
        return this.Fecha;
    }

    // Descarga el JSON del usuario la primera vez y después usa el cache
    cargarJSON() {
        if (!Evento_dia.cacheJSON[this.usuario]) {
            Evento_dia.cacheJSON[this.usuario] = fetch(new URL(`User${this.usuario}.json`, BASE_DATOS))
                .then(response => {
                    if (!response.ok) {
                        throw new Error("Error al obtener el archivo JSON");
                    }
                    return response.json();
                })
                .catch(error => {
                    // Si falla (por ej. abriendo el HTML sin servidor), seguimos solo con localStorage
                    console.error(error);
                    return { eventos: {} };
                });
        }
        return Evento_dia.cacheJSON[this.usuario];
    }

    // Eventos guardados desde el formulario (localStorage), misma estructura que el JSON
    claveStorage() {
        return `eventos_User${this.usuario}`;
    }

    leerLocal() {
        try {
            return JSON.parse(localStorage.getItem(this.claveStorage())) ?? {};
        } catch {
            return {};
        }
    }

    // Los eventos del JSON no se pueden borrar del archivo desde el navegador,
    // así que guardamos en localStorage cuáles se eliminaron para no mostrarlos
    claveOcultos() {
        return `eventos_ocultos_User${this.usuario}`;
    }

    leerOcultos() {
        try {
            return JSON.parse(localStorage.getItem(this.claveOcultos())) ?? [];
        } catch {
            return [];
        }
    }

    // Lista de eventos de un día, cada uno con su origen para poder eliminarlo
    eventosDeFecha(data, locales, ocultos, año, mes, dia) {
        const delJSON = (data.eventos?.[año]?.[mes]?.[dia] ?? [])
            .map((ev, i) => ({ ...ev, origen: 'json', indice: i, año, mes, dia }))
            .filter(ev => !ocultos.includes(`${año}-${mes}-${dia}-${ev.indice}`));
        const deLocal = (locales?.[año]?.[mes]?.[dia] ?? [])
            .map((ev, i) => ({ ...ev, origen: 'local', indice: i, año, mes, dia }));

        return [...delJSON, ...deLocal].sort((a, b) => (a.hora ?? '').localeCompare(b.hora ?? ''));
    }

    // Devuelve todos los eventos del día (JSON + localStorage), ordenados por hora
    async getEventos() {
        const { año, mes, dia } = this.Fecha;
        const data = await this.cargarJSON();
        return this.eventosDeFecha(data, this.leerLocal(), this.leerOcultos(), año, mes, dia);
    }

    // Todos los eventos de todas las fechas, en una lista (para "Próximos eventos")
    async todosLosEventos() {
        const data = await this.cargarJSON();
        const locales = this.leerLocal();
        const ocultos = this.leerOcultos();

        // Juntamos todas las fechas que aparecen en el JSON o en localStorage
        const fechas = new Set();
        for (const fuente of [data.eventos ?? {}, locales]) {
            for (const año in fuente) {
                for (const mes in fuente[año]) {
                    for (const dia in fuente[año][mes]) fechas.add(`${año}-${mes}-${dia}`);
                }
            }
        }

        return [...fechas].flatMap(f => {
            const [año, mes, dia] = f.split('-').map(Number);
            return this.eventosDeFecha(data, locales, ocultos, año, mes, dia);
        });
    }

    // Borra un evento (de localStorage) o lo oculta (si viene del JSON)
    eliminarEvento(ev) {
        if (ev.origen === 'json') {
            const ocultos = this.leerOcultos();
            ocultos.push(`${ev.año}-${ev.mes}-${ev.dia}-${ev.indice}`);
            localStorage.setItem(this.claveOcultos(), JSON.stringify(ocultos));
            return;
        }

        const todos = this.leerLocal();
        const delDia = todos[ev.año]?.[ev.mes]?.[ev.dia];
        if (!delDia) return;

        delDia.splice(ev.indice, 1);
        // Limpiamos las fechas que quedaron vacías
        if (delDia.length === 0) delete todos[ev.año][ev.mes][ev.dia];
        if (Object.keys(todos[ev.año][ev.mes]).length === 0) delete todos[ev.año][ev.mes];
        if (Object.keys(todos[ev.año]).length === 0) delete todos[ev.año];

        localStorage.setItem(this.claveStorage(), JSON.stringify(todos));
    }

    async read_evento(numEvento) {
        const eventos = await this.getEventos();
        return eventos[numEvento] ?? null;
    }

    async getCantidadEventos() {
        const eventos = await this.getEventos();
        return eventos.length;
    }

    // Días de un mes que tienen al menos un evento (para marcarlos en el calendario)
    async getDiasConEventos(año, mes) {
        const todos = await this.todosLosEventos();
        return new Set(todos.filter(ev => ev.año === año && ev.mes === mes).map(ev => ev.dia));
    }

    // Guarda un evento nuevo en localStorage para la fecha actual del objeto
    agregarEvento(datos) {
        const { año, mes, dia } = this.Fecha;
        const todos = this.leerLocal();

        todos[año] ??= {};
        todos[año][mes] ??= {};
        todos[año][mes][dia] ??= [];
        todos[año][mes][dia].push(datos);

        localStorage.setItem(this.claveStorage(), JSON.stringify(todos));
    }
}
