// Médicos del usuario: se guardan en el localStorage del navegador.
// Lo usan paginas/medicos.html (cargar y ver médicos) y paginas/calendario.html (elegir médico en un turno).

class Medico {
    constructor(datos) {
        this.id = datos.id ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        this.nombre = datos.nombre;             // nombre completo
        this.especialidad = datos.especialidad; // ej: Cardiología
    }

    // Texto tipo "Ana Pérez (Cardiología)"
    texto() {
        return `${this.nombre} (${this.especialidad})`;
    }
}

class GestorMedicos {
    constructor(usuario) {
        this.clave = `medicos_User${usuario}`;
        this.medicos = this.leer();
    }

    leer() {
        try {
            return (JSON.parse(localStorage.getItem(this.clave)) ?? []).map(datos => new Medico(datos));
        } catch {
            return [];
        }
    }

    guardar() {
        localStorage.setItem(this.clave, JSON.stringify(this.medicos));
    }

    agregar(datos) {
        const medico = new Medico(datos);
        this.medicos.push(medico);
        // Ordenados alfabéticamente por nombre
        this.medicos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
        this.guardar();
        return medico;
    }

    eliminar(id) {
        this.medicos = this.medicos.filter(m => m.id !== id);
        this.guardar();
    }

    buscar(id) {
        return this.medicos.find(m => m.id === id) ?? null;
    }
}
