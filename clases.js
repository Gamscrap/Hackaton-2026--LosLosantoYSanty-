class Fecha {
    constructor(dia, mes, año) {
        this.dia = dia;
        this.mes = mes;
        this.año = año;
    }
}
class Evento_dia {
    Fecha = new Fecha(0,0,0);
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

    // Método para leer los eventos de un dia desde un archivo JSON
    async read_evento(numEvento) {
        const response = await fetch(`./User${this.usuario}.json`);

        if (!response.ok) {
            throw new Error("Error al obtener el archivo JSON");
        }

        const data = await response.json();
        const eventos = data.eventos?.[this.Fecha.año]?.[this.Fecha.mes]?.[this.Fecha.dia];

        return eventos?.[numEvento] ?? null;
    }

    async getCantidadEventos() {
        const response = await fetch(`./User${this.usuario}.json`);

        if (!response.ok) {
            throw new Error("Error al obtener el archivo JSON");
        }

        const data = await response.json();
        const eventos = data.eventos?.[this.Fecha.año]?.[this.Fecha.mes]?.[this.Fecha.dia];

        return Array.isArray(eventos) ? eventos.length : 0;
    }
}