(() => {
  "use strict";

  const chapters = [
    {
      kicker: "UN DESEO SENCILLO",
      question: "Bere, imagina que Manuel y tú pudieran estar juntos ahora mismo. ¿Qué elegirías?",
      caption: "un ratito contigo",
      choices: ["Abrazarnos hasta olvidarnos del tiempo", "Salir a descubrir algún lugar bonito"],
      messages: [
        "Creo que podría quedarme abrazándote muchísimo tiempo. De esos abrazos donde no hace falta hablar, porque simplemente se siente bonito estar juntos.",
        "No me importa tanto el destino, me emociona imaginar todos esos lugares que todavía nos faltan por conocer, siempre que pueda compartirlos contigo."
      ],
      art: "puppy"
    },
    {
      kicker: "UNA TARDE SOLAMENTE PARA NOSOTROS",
      question: "¿Qué tarde te gustaría vivir conmigo?",
      caption: "sin mirar el reloj",
      choices: ["Una tarde de películas y muchos besitos", "Una tarde de risas, comida y aventuras"],
      messages: [
        "Una tarde tranquila, cerquita de ti, con una película de fondo y muchos besitos suena como un plan que podría repetir mil veces.",
        "Me encanta imaginar una tarde llena de risas, algo rico para compartir y alguna aventura que termine siendo una anécdota nuestra."
      ],
      shared: "No sé qué terminaríamos haciendo, pero tengo algo claro: contigo hasta los planes más sencillos podrían convertirse en mis recuerdos favoritos.",
      art: "picnic"
    },
    {
      kicker: "UN REGALO HECHO DE CARIÑO",
      question: "Si pudiera regalarte algo que no cabe en una cajita, ¿qué elegirías?",
      caption: "un regalo para el corazón",
      choices: ["Un abrazo que dure para siempre", "Un millón de razones para sonreír"],
      messages: [
        "Te regalaría un abrazo de esos que te hacen sentir acompañada, querida y en casa. Uno que pudieras guardar para los días en que más lo necesites.",
        "Te daría un millón de razones para sonreír, aunque sospecho que al final terminaría intentando ser una de ellas todos los días."
      ],
      art: "gift"
    }
  ];

  const secretMessages = [
    "Manuel está sonriendo porque estás leyendo esto.",
    "Ojalá pudiera darte este besito en persona.",
    "Por cierto, tus cachetitos son demasiado adorables.",
    "No tienes idea de lo bonita que te ves cuando sonríes.",
    "Te escogería incluso en los días en los que no todo sea tan sencillo."
  ];
  const steps = ["story", "favorites", "map", "letter", "future", "finale"];
  const stateKey = "nuestro-pequeno-universo-v1";
  let state = readState();
  let toastTimer;
  let audioContext;
  let musicTimer;
  let musicOn = false;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const intro = $("#intro");
  const experience = $("#experience");
  const chapterCard = $("#chapter-card");
  const choices = $("#choices");
  const choiceReveal = $("#choice-reveal");
  const choiceMessage = $("#choice-message");
  const endingCopy = $("#ending-copy");
  const toast = $("#toast");

  function readState() {
    try {
      const saved = sessionStorage.getItem(stateKey);
      if (!saved) return { started: false, chapter: 0, page: "story", finished: false, discovered: [] };
      const parsed = JSON.parse(saved);
      return {
        started: parsed.started === true,
        chapter: Math.max(0, Math.min(3, Number(parsed.chapter) || 0)),
        page: steps.includes(parsed.page) ? parsed.page : "story",
        finished: parsed.finished === true,
        discovered: Array.isArray(parsed.discovered) ? parsed.discovered.filter(Number.isInteger) : []
      };
    } catch (error) {
      console.warn("No se pudo recuperar el progreso de la sesión.", error);
      return { started: false, chapter: 0, page: "story", finished: false, discovered: [] };
    }
  }

  function saveState() {
    try {
      sessionStorage.setItem(stateKey, JSON.stringify(state));
    } catch (error) {
      console.warn("No se pudo guardar el progreso de la sesión.", error);
    }
  }

  function beginExperience() {
    state.started = true;
    state.page = "story";
    saveState();
    intro.classList.remove("active");
    intro.setAttribute("aria-hidden", "true");
    window.setTimeout(() => {
      intro.hidden = true;
      experience.hidden = false;
        document.body.classList.add("experience-open");
      experience.classList.add("experience-enter");
      renderChapter();
      showPage(state.page, false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 450);
  }

  function renderChapter() {
    const index = Math.min(state.chapter, chapters.length - 1);
    const chapter = chapters[index];
    $("#chapter-number").textContent = String(index + 1).padStart(2, "0");
    $("#card-kicker").textContent = chapter.kicker;
    $("#question").textContent = chapter.question;
    $("#art-caption").textContent = chapter.caption;
    chapterCard.classList.toggle("gift-chapter", chapter.art === "gift");
    $("#story-art").classList.toggle("picnic-art", chapter.art === "picnic");
    $("#story-art").classList.toggle("gift-art", chapter.art === "gift");
    const scene = $(".scene-illustration.scene-" + chapter.art);
    if (scene) scene.setAttribute("aria-hidden", "false");
    $$(".scene-illustration").forEach(illustration => {
      if (illustration !== scene) illustration.setAttribute("aria-hidden", "true");
    });
    choices.replaceChildren(...chapter.choices.map((label, choiceIndex) => {
      const button = document.createElement("button");
      button.className = "choice-button";
      button.type = "button";
      button.dataset.choice = String(choiceIndex);
      button.innerHTML = `<span class="choice-letter">${choiceIndex === 0 ? "A" : "B"}</span><span></span><span class="choice-arrow" aria-hidden="true">↗</span>`;
      button.querySelector("span:nth-child(2)").textContent = label;
      return button;
    }));
    choiceReveal.hidden = true;
    choices.hidden = false;
    choiceMessage.textContent = "";
    $("#next-chapter").textContent = index === chapters.length - 1 ? "Seguir descubriendo nuestro universo →" : "Continuar la historia →";
    $("#story-title").innerHTML = index === 0 ? "Pequeños momentos,<br><em>un universo entero</em>" : index === 1 ? "Una tarde <em>solo nuestra</em>" : "Un regalo <em>hecho de cariño</em>";
  }

  function selectChoice(index) {
    const chapter = chapters[state.chapter];
    if (!chapter || !chapter.messages[index]) return;
    choices.hidden = true;
    choiceReveal.hidden = false;
    choiceMessage.textContent = chapter.shared ? `${chapter.messages[index]} ${chapter.shared}` : chapter.messages[index];
    playNote(587.33, .12);
    choiceReveal.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function continueChapter() {
    state.chapter = Math.min(state.chapter + 1, chapters.length);
    saveState();
    if (state.chapter < chapters.length) {
      renderChapter();
      $("#chapter-number").textContent = String(state.chapter + 1).padStart(2, "0");
      $("#story-title").innerHTML = state.chapter === 1 ? "Una tarde <em>solo nuestra</em>" : "Un regalo <em>hecho de cariño</em>";
      $("#story").scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      showPage("favorites");
    }
    updateProgress();
  }

  function showPage(id, updateHash = true) {
    if (!steps.includes(id)) return;
    state.page = id;
    $$(".screen", experience).forEach(section => section.classList.toggle("active", section.id === id));
    $$(".nav-link").forEach(button => {
      const current = button.dataset.go === id;
      button.classList.toggle("current", current);
      button.classList.toggle("completed", steps.indexOf(button.dataset.go) < steps.indexOf(id));
      if (current) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    $("#chapter-nav").hidden = id === "finale";
    updateProgress();
    saveState();
    if (id === "letter") requestAnimationFrame(() => $("#letter-paper").classList.add("visible"));
    if (updateHash) history.replaceState(null, "", `#${id}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateProgress() {
    const pageIndex = steps.indexOf(state.page);
    const progress = state.finished ? 100 : Math.min(100, Math.round((Math.max(0, pageIndex) + (state.chapter > 0 ? 1 : 0)) / 8 * 100));
    $("#progress-bar").style.width = `${Math.max(progress, 12.5)}%`;
    $("#progress-label").textContent = state.finished ? "COMPLETO" : `${String(Math.min(8, Math.max(1, state.chapter + 1 + pageIndex))).padStart(2, "0")} / 08`;
  }

  function revealEnding() {
    endingCopy.hidden = false;
    $("#reveal-ending").hidden = true;
    state.finished = true;
    saveState();
    updateProgress();
    $("#replay-button").hidden = false;
    playNote(659.25, .18);
    window.setTimeout(() => playNote(783.99, .22), 180);
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 4200);
    playNote(523.25, .1);
  }

  function openMemory(title, note) {
    $("#dialog-title").textContent = title;
    $("#dialog-copy").textContent = note;
    $("#memory-dialog").showModal();
    playNote(587.33, .13);
  }

  function resetExperience() {
    sessionStorage.removeItem(stateKey);
    state = { started: false, chapter: 0, page: "story", finished: false, discovered: [] };
    location.hash = "";
    location.reload();
  }

  function playNote(frequency, duration = .12) {
    try {
      if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === "suspended") audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.028, audioContext.currentTime + .025);
      gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration + .03);
    } catch (error) {
      console.warn("El audio no está disponible en este navegador.", error);
    }
  }

  function toggleMusic() {
    musicOn = !musicOn;
    $("#sound-toggle").setAttribute("aria-pressed", String(musicOn));
    $("#sound-toggle").setAttribute("aria-label", musicOn ? "Desactivar música suave" : "Activar música suave");
    $(".sound-label").textContent = musicOn ? "Música: encendida" : "Música: apagada";
    if (musicOn) {
      if (!audioContext) {
        try { audioContext = new (window.AudioContext || window.webkitAudioContext)(); }
        catch (error) { musicOn = false; console.warn("El audio no está disponible en este navegador.", error); return; }
      }
      if (audioContext.state === "suspended") audioContext.resume();
      const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 783.99, 698.46];
      let noteIndex = 0;
      const playMelody = () => {
        if (!musicOn) return;
        playNote(melody[noteIndex % melody.length], .55);
        noteIndex += 1;
      };
      playMelody();
      musicTimer = window.setInterval(playMelody, 760);
    } else {
      window.clearInterval(musicTimer);
    }
  }

  $("#begin-button").addEventListener("click", beginExperience);
  $("#choices").addEventListener("click", event => {
    const button = event.target.closest("[data-choice]");
    if (button) selectChoice(Number(button.dataset.choice));
  });
  $("#next-chapter").addEventListener("click", continueChapter);
  $("#chapter-nav").addEventListener("click", event => {
    const button = event.target.closest("[data-go]");
    if (button) showPage(button.dataset.go);
  });
  experience.addEventListener("click", event => {
    const next = event.target.closest("[data-next]");
    if (next) showPage(next.dataset.next);
  });
  $("#favorite-grid").addEventListener("click", event => {
    const card = event.target.closest(".favorite-card");
    if (card) openMemory(card.dataset.title, card.dataset.note);
  });
  $(".map-illustration").addEventListener("click", event => {
    const pin = event.target.closest(".map-pin");
    if (!pin) return;
    $$(".map-pin").forEach(item => item.classList.toggle("selected", item === pin));
    $("#map-note-title").textContent = pin.getAttribute("aria-label").replace("Nota: ", "");
    $("#map-note-copy").textContent = pin.dataset.note;
    $("#map-note").classList.remove("note-pop");
    void $("#map-note").offsetWidth;
    $("#map-note").classList.add("note-pop");
    playNote(587.33, .12);
  });
  $$(".secret-heart").forEach((heart, index) => {
    heart.addEventListener("click", () => {
      if (!state.discovered.includes(index)) state.discovered.push(index);
      saveState();
      showToast(heart.dataset.secret || secretMessages[index % secretMessages.length]);
    });
    heart.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); heart.click(); }
    });
  });
  $("#reveal-ending").addEventListener("click", revealEnding);
  $("#replay-button").addEventListener("click", resetExperience);
  $("#restart-button").addEventListener("click", resetExperience);
  $("#sound-toggle").addEventListener("click", toggleMusic);
  $("#dialog-close").addEventListener("click", () => $("#memory-dialog").close());
  $("#memory-dialog").addEventListener("click", event => {
    if (event.target === $("#memory-dialog")) $("#memory-dialog").close();
  });
  $("#memory-dialog").addEventListener("close", () => playNote(523.25, .1));

  if (state.started) {
    intro.hidden = true;
    intro.setAttribute("aria-hidden", "true");
    experience.hidden = false;
    document.body.classList.add("experience-open");
    renderChapter();
    if (state.chapter >= chapters.length && state.page === "story") state.page = "favorites";
    if (state.finished) {
      endingCopy.hidden = false;
      $("#reveal-ending").hidden = true;
      $("#replay-button").hidden = false;
    }
    showPage(state.page, false);
  } else if (location.hash && steps.includes(location.hash.slice(1))) {
    history.replaceState(null, "", location.pathname);
  }

  if (state.discovered.length >= secretMessages.length) {
    showToast("Encontraste todos los mensajitos secretos. Manuel te manda un abrazo enorme. ♡");
  }
})();
