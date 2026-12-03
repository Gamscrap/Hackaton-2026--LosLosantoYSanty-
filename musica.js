<script>
  const audio = document.getElementById("musica-fondo");
  const btnMusica = document.getElementById("btn-musica");

  // Volumen moderado para música de fondo (de 0.0 a 1.0)
  audio.volume = 0.3;

  btnMusica.addEventListener("click", () => {
    if (audio.paused) {
      audio.play();
      btnMusica.textContent = "🔊 Pausar música";
    } else {
      audio.pause();
      btnMusica.textContent = "🔇 Activar música";
    }
  });
</script>