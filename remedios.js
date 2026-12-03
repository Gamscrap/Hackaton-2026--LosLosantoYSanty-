// Remedios: stock de pastillas, tomas y aviso de cuándo volver a comprar.
// Se guardan en el localStorage del navegador.
// Lo usan paginas/pastillas.html (cargar y ver stock) y paginas/calendario.html (avisos).

const DIA_MS = 24 * 60 * 60 * 1000;
const NOMBRES_DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/* ---------- Ayudas de fechas ----------
   Cada fecha se maneja como un "número de día" (días desde 1970),
   así contar y comparar días es una simple resta. */

function aNumeroDia(año, mes, dia) { // mes 1-12
    return Math.round(Date.UTC(año, mes - 1, dia) / DIA_MS);
}

function hoyNumeroDia() {
    const h = new Date();
    return aNumeroDia(h.getFullYear(), h.getMonth() + 1, h.getDate());
}

function desdeNumeroDia(n) {
    const d = new Date(n * DIA_MS);
    return { año: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate() };
}

function diaDeSemana(n) { // 0 = domingo
    return new Date(n * DIA_MS).getUTCDay();
}

function formatearDia(n) {
    const f = desdeNumeroDia(n);
    return `${f.dia}/${f.mes}/${f.año}`;
}

/* ---------- Un remedio ---------- */

class Remedio {
    constructor(datos) {
        this.id = datos.id ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        this.nombre = datos.nombre;
        this.dosis = datos.dosis;                       // ej: 500
        this.unidad = datos.unidad ?? 'mg';             // 'g' o 'mg'
        this.pastillasPorCaja = datos.pastillasPorCaja; // ej: caja de 30
        this.stock = datos.stock;                       // pastillas que había al empezar fechaRegistro
        this.fechaRegistro = datos.fechaRegistro ?? hoyNumeroDia(); // día en que se contó el stock
        this.fechaInicio = datos.fechaInicio ?? this.fechaRegistro; // desde cuándo lo toma
        this.pastillasPorDia = datos.pastillasPorDia;   // pastillas en cada día de toma (ej: 2)
        this.diasSemana = datos.diasSemana;             // días que lo toma, 0 = domingo (ej: [1, 3, 5])
        this.diasAviso = datos.diasAviso ?? 5;          // cuántos días antes avisar para comprar
    }

    tomaEseDia(n) {
        return n >= this.fechaInicio && this.diasSemana.includes(diaDeSemana(n));
    }

    // Pastillas usadas desde fechaRegistro hasta el día n (inclusive)
    consumoHasta(n) {
        let total = 0;
        for (let d = this.fechaRegistro; d <= n; d++) {
            if (this.tomaEseDia(d)) total += this.pastillasPorDia;
        }
        return total;
    }

    // Pastillas que quedan hoy, antes de la toma de hoy
    stockHoy() {
        return Math.max(0, this.stock - this.consumoHasta(hoyNumeroDia() - 1));
    }

    // Primer día de toma en el que ya no alcanzan las pastillas (null si nunca se acaba)
    fechaAgotamiento() {
        if (this.pastillasPorDia <= 0 || this.diasSemana.length === 0) return null;

        let restante = this.stock;
        for (let d = this.fechaRegistro; d < this.fechaRegistro + 365 * 5; d++) {
            if (!this.tomaEseDia(d)) continue;
            if (restante < this.pastillasPorDia) return d;
            restante -= this.pastillasPorDia;
        }
        return null;
    }

    // Día en que conviene avisar para comprar
    fechaAviso() {
        const agotamiento = this.fechaAgotamiento();
        return agotamiento === null ? null : agotamiento - this.diasAviso;
    }

    // Texto tipo "Todos los días" o "Lun, Mié, Vie"
    textoFrecuencia() {
        if (this.diasSemana.length === 7) return 'todos los días';
        const orden = [1, 2, 3, 4, 5, 6, 0]; // lunes primero
        return orden.filter(d => this.diasSemana.includes(d)).map(d => NOMBRES_DIAS[d]).join(', ');
    }

    textoPastillas(cantidad) {
        return `${cantidad} ${cantidad === 1 ? 'pastilla' : 'pastillas'}`;
    }
}

/* ---------- Todos los remedios del usuario ---------- */

class GestorRemedios {
    constructor(usuario) {
        this.clave = `remedios_User${usuario}`;
        this.remedios = this.leer();
    }

    leer() {
        try {
            return (JSON.parse(localStorage.getItem(this.clave)) ?? []).map(datos => new Remedio(datos));
        } catch {
            return [];
        }
    }

    guardar() {
        localStorage.setItem(this.clave, JSON.stringify(this.remedios));
    }

    agregar(datos) {
        const remedio = new Remedio(datos);
        this.remedios.push(remedio);
        this.guardar();
        return remedio;
    }

    eliminar(id) {
        this.remedios = this.remedios.filter(r => r.id !== id);
        this.guardar();
    }

    // Suma una caja al stock de hoy
    registrarCompra(id, cajas = 1) {
        const remedio = this.remedios.find(r => r.id === id);
        if (!remedio) return;
        remedio.stock = remedio.stockHoy() + cajas * remedio.pastillasPorCaja;
        remedio.fechaRegistro = hoyNumeroDia();
        this.guardar();
    }

    // Lo que hay que mostrar en el calendario para un día: aviso de compra y día sin stock
    itemsDelDia(n) {
        const hoy = hoyNumeroDia();
        const items = [];

        for (const r of this.remedios) {
            const agotamiento = r.fechaAgotamiento();
            const aviso = agotamiento === null ? null : agotamiento - r.diasAviso;

            if (agotamiento !== null) {
                // El día del aviso, o hoy si el aviso ya pasó y todavía no compró
                const avisoPendienteHoy = n === hoy && aviso < hoy && hoy < agotamiento;
                if (n === aviso || avisoPendienteHoy) {
                    items.push({
                        tipo: 'comprar',
                        texto: `Comprar ${r.nombre}: las pastillas se terminan el ${formatearDia(agotamiento)}`
                    });
                }
                if (n === agotamiento || (n === hoy && hoy > agotamiento)) {
                    items.push({ tipo: 'agotado', texto: `Sin stock de ${r.nombre}: no quedan pastillas para la toma de este día` });
                }
            }
        }
        return items;
    }

    // Días de un mes (1-12) con aviso de compra y días sin stock, para marcarlos en el calendario
    diasConAviso(año, mes) {
        const comprar = new Set();
        const sinStock = new Set();
        const cantidad = new Date(año, mes, 0).getDate();
        for (let dia = 1; dia <= cantidad; dia++) {
            const items = this.itemsDelDia(aNumeroDia(año, mes, dia));
            if (items.some(i => i.tipo === 'comprar')) comprar.add(dia);
            if (items.some(i => i.tipo === 'agotado')) sinStock.add(dia);
        }
        return { comprar, sinStock };
    }
}
