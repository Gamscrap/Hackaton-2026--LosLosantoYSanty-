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

    // Devuelve todos los eventos del día (JSON + localStorage), ordenados por hora
    async getEventos() {
        const { año, mes, dia } = this.Fecha;
        const data = await this.cargarJSON();
        const delJSON = data.eventos?.[año]?.[mes]?.[dia] ?? [];
        const locales = this.leerLocal()?.[año]?.[mes]?.[dia] ?? [];

        return [...delJSON, ...locales].sort((a, b) => (a.hora ?? '').localeCompare(b.hora ?? ''));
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
        const data = await this.cargarJSON();
        const delJSON = Object.keys(data.eventos?.[año]?.[mes] ?? {});
        const locales = Object.keys(this.leerLocal()?.[año]?.[mes] ?? {});
        return new Set([...delJSON, ...locales].map(Number));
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
