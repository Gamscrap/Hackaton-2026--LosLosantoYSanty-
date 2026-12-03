// Música de fondo para todas las páginas.
// Alcanza con agregar <script src=".../musica.js"></script> al final del <body>:
// este archivo crea el audio y el botón para mutear/desmutear.

// ---------- Configuración ----------
const CANCION = '031. Waterfall (UNDERTALE Soundtrack) - Toby Fox.mp3'; // archivo dentro de la carpeta musica/
const VOLUMEN = 0.3; // de 0.0 a 1.0
const DURACION_FUNDIDO = 1500; // milisegundos que tarda en subir el volumen al cambiar de página

(function () {
    // Carpeta "musica" al lado de este archivo, sin importar desde qué página se cargue
    const base = new URL('.', document.currentScript.src);
    const ruta = new URL('musica/' + encodeURIComponent(CANCION), base);

    const audio = new Audio(ruta);
    audio.loop = true;
    audio.volume = 0; // arranca en silencio y sube con el fundido

    // Recordamos entre páginas si estaba muteada y por dónde iba la canción
    const CLAVE_MUTE = 'musica_muteada';
    const CLAVE_TIEMPO = 'musica_tiempo';

    audio.muted = localStorage.getItem(CLAVE_MUTE) === 'true';

    const tiempoGuardado = Number(sessionStorage.getItem(CLAVE_TIEMPO));
    if (tiempoGuardado) {
        audio.addEventListener('loadedmetadata', () => {
            audio.currentTime = tiempoGuardado % audio.duration;
        }, { once: true });
    }

    window.addEventListener('pagehide', () => {
        sessionStorage.setItem(CLAVE_TIEMPO, audio.currentTime);
    });

    // ---------- Fundido de entrada ----------
    // Cuando la música empieza a sonar, el volumen sube de 0 a VOLUMEN de a poco,
    // así el corte al cambiar de página se siente como una transición.
    function fundidoEntrada() {
        let inicio = null;
        function paso(ahora) {
            if (inicio === null) inicio = ahora; // contamos desde el primer cuadro
            const progreso = Math.min(Math.max((ahora - inicio) / DURACION_FUNDIDO, 0), 1);
            audio.volume = VOLUMEN * progreso;
            if (progreso < 1) requestAnimationFrame(paso);
        }
        requestAnimationFrame(paso);
    }

    audio.addEventListener('playing', fundidoEntrada, { once: true });

    // ---------- Reproducir ----------
    // Los navegadores no dejan reproducir sonido hasta que la persona toca la página,
    // así que si falla, arrancamos con el primer clic o tecla.
    function reproducir() {
        audio.play().catch(() => {
            const arrancar = () => {
                audio.play().catch(() => {});
                document.removeEventListener('click', arrancar);
                document.removeEventListener('keydown', arrancar);
            };
            document.addEventListener('click', arrancar);
            document.addEventListener('keydown', arrancar);
        });
    }

    // ---------- Botón ----------
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.id = 'btn-musica';

    function actualizarBoton() {
        boton.textContent = audio.muted ? '🔇' : '🔊';
        boton.setAttribute('aria-label', audio.muted ? 'Activar música' : 'Silenciar música');
        boton.title = audio.muted ? 'Activar música' : 'Silenciar música';
    }

    boton.addEventListener('click', () => {
        audio.muted = !audio.muted;
        localStorage.setItem(CLAVE_MUTE, audio.muted);
        if (audio.paused) audio.play().catch(() => {});
        actualizarBoton();
    });

    // Estilos del botón (acá para que funcione igual en todas las páginas)
    const estilo = document.createElement('style');
    estilo.textContent = `
        #btn-musica {
            position: fixed;
            right: 20px;
            bottom: 20px;
            z-index: 1000;
            width: 52px;
            height: 52px;
            border: 0;
            border-radius: 50%;
            background: white;
            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2);
            font-size: 24px;
            cursor: pointer;
            transition: transform 0.2s;
        }
        #btn-musica:hover {
            transform: scale(1.1);
        }
        #btn-musica:focus-visible {
            outline: 3px solid #1976d2;
            outline-offset: 3px;
        }
    `;

    document.head.appendChild(estilo);
    document.body.appendChild(boton);
    actualizarBoton();
    reproducir();
})();