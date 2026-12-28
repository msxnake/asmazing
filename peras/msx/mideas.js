// Arranque del destino web de Mideas 2 (Sketch 11 §3.2, reglas 6 a 11; ADR-130).
// Carga mideas.wasm y game.json, pasa el teclado al motor y copia el framebuffer al <canvas>.
// Sin frameworks ni wasm-bindgen: solo las funciones exportadas por el módulo.
(async () => {
  const pantalla = document.getElementById("pantalla");
  const ctx = pantalla.getContext("2d");
  const estado = document.getElementById("estado");
  const errorBox = document.getElementById("error");

  // Textos de la página (Sketch 11 §3.2.1, ADR-1067): español para quien lo entiende e inglés para el resto.
  const ES = /^(es|ca|gl|eu)\b/i.test(navigator.language || "");
  const di = (es, en) => (ES ? es : en);
  document.documentElement.lang = ES ? "es" : "en";
  const avisoSonido = document.getElementById("sonido");
  // Con el dedo, los textos hablan de tocar, no de teclas (Sketch 11 §3.13).
  const TACTIL = matchMedia("(pointer: coarse)").matches;
  avisoSonido.textContent = TACTIL
    ? di("Toca la pantalla para oír el sonido.", "Tap the screen to turn the sound on.")
    : di("Pulsa una tecla o haz clic para oír el sonido.", "Press a key or click to turn the sound on.");
  // Con ?estado en la dirección, la línea de estado entera del motor (§3.8), para quien hace el juego.
  const conEstado = new URLSearchParams(location.search).has("estado");
  const estadoLlano = (t) => {
    if (conEstado) return t;
    if (t.startsWith("Fin:")) return di("Fin. Recarga la página para volver a jugar.", "The end. Reload the page to play again.");
    if (t.startsWith("Pausada:")) return di("El juego se ha parado. Recarga la página.", "The game has stopped. Reload the page.");
    if (t.includes("pulsa una tecla")) return TACTIL ? di("Toca la pantalla.", "Tap the screen.") : di("Pulsa una tecla.", "Press a key.");
    return "";
  };

  const mostrarError = (texto) => {
    errorBox.textContent = texto;
    errorBox.hidden = false;
  };

  if (typeof WebAssembly === "undefined") {
    mostrarError("Este navegador no soporta WebAssembly.");
    return;
  }

  let w;
  try {
    const respuesta = await fetch("mideas.wasm", { cache: "no-cache" }) // Sketch 11 §3.2 (ADR-144): revalidar, nunca la copia vieja;
    const bytes = await respuesta.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes, {});
    w = instance.exports;
  } catch (e) {
    mostrarError("No se pudo cargar mideas.wasm (¿se sirve por HTTP?): " + e);
    return;
  }

  // Lee un texto UTF-8 de la memoria del módulo. Se llama cada vez: la memoria puede crecer.
  const texto = (ptr, len) =>
    new TextDecoder().decode(new Uint8Array(w.memory.buffer, ptr, len));

  let datos;
  try {
    const respuesta = await fetch("game.json", { cache: "no-cache" }) // Sketch 11 §3.2 (ADR-144);
    if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);
    datos = new TextEncoder().encode(await respuesta.text());
  } catch (e) {
    mostrarError("No se pudo cargar game.json: " + e);
    return;
  }

  const ptr = w.mideas_alloc(datos.length);
  new Uint8Array(w.memory.buffer, ptr, datos.length).set(datos);
  const codigo = w.mideas_cargar(ptr, datos.length);
  w.mideas_libera(ptr, datos.length);
  if (codigo !== 0) {
    mostrarError(texto(w.mideas_error_ptr(), w.mideas_error_len()));
    return;
  }

  const ancho = w.mideas_ancho();
  const alto = w.mideas_alto();
  pantalla.width = ancho;
  pantalla.height = alto;
  document.documentElement.style.setProperty("--forma", ancho / alto);
  const hz = w.mideas_hz();
  const paso = 1000 / hz;
  const MAX_TICKS_POR_CUADRO = 8; // ADR-78: el tiempo sobrante se tira.

  // Versión Enhanced (Sketch 11 §3.12, ADR-994): solo si el proyecto la trae. Si falla, queda la normal.
  let mejorada = null;
  if (window.MideasMejorada) {
    const boton = document.getElementById("version");
    const rotulo = () => {
      boton.textContent = di("Versión: ", "Version: ") + (mejorada.encendida ? "ENHANCED" : "NORMAL")
        + (mejorada.tecla === "F2" && !TACTIL ? di(" (F2 cambia)", " (F2 to change)") : "");
    };
    try {
      mejorada = await window.MideasMejorada(pantalla, hz);
      const cambia = () => { mejorada.cambia(); rotulo(); };
      boton.addEventListener("click", () => { cambia(); boton.blur(); });
      window.addEventListener("keydown", (e) => {
        if (e.code !== "F2" || mejorada.tecla !== "F2" || e.repeat) return;
        e.preventDefault();
        cambia();
      });
      boton.hidden = false;
      rotulo();
    } catch (e) {
      mejorada = null;
      console.warn("Mideas: sin versión Enhanced:", e);
    }
  }
  const vista = () => {
    const n = w.mideas_vista(); // primero la llamada: la memoria puede crecer
    return JSON.parse(texto(w.mideas_vista_ptr(), n));
  };

  // Teclas de cada dispositivo (00_FUNDAMENTAL_TYPES §5 y §5.1, Sketch 11 §3.10, ADR-227), en orden
  // de bit: UP, DOWN, LEFT, RIGHT, JUMP, ATTACK, ACTION, PAUSE. Se comparan sin mayúsculas.
  const DISPOSITIVOS = {
    KEYBOARD_ARROWS: ["arrowup", "arrowdown", "arrowleft", "arrowright", "z", "x", "c", "enter"],
    KEYBOARD_WASD: ["w", "s", "a", "d", "f", "g", "h", "q"],
    // ADR-883: O P Q A en las direcciones; el resto como las flechas.
    KEYBOARD_OPQA: ["q", "a", "o", "p", "z", "x", "c", "enter"],
  };
  // El orden de los bits de mideas_mandos (Sketch 11 §3.10, ADR-883).
  const CODIGOS = ["KEYBOARD_ARROWS", "KEYBOARD_WASD", "KEYBOARD_OPQA"];
  // Dispositivos de cada jugador: los de game.json (el input_map web ya resuelto por la CLI) o, sin
  // él, la asignación por defecto de 00 §5.1.
  let mandos = { player_1: ["KEYBOARD_ARROWS"], player_2: ["KEYBOARD_WASD"] };
  let jugadores = 1;
  // Sketch 01 §3.1.1 (ADR-974): ESC también es PAUSE del jugador 1.
  let escPausa = false;
  // Y F2 (ADR-1065), salvo si cambia de versión (Sketch 11 §3.12).
  let f2Pausa = false;
  // Los botones de pointer_input (Sketch 11 §3.13, ADR-1068); null si el juego no lo trae.
  let puntero = null;
  try {
    const leido = JSON.parse(new TextDecoder().decode(datos));
    if (leido.input_map) mandos = leido.input_map;
    if (leido.jugadores) jugadores = leido.jugadores;
    puntero = leido.puntero || null;
    escPausa = leido.esc_is_pause === true;
    f2Pausa = leido.f2_is_pause === true && !(mejorada && mejorada.tecla === "F2");
  } catch (e) {
    // game.json ya se validó al cargar; si no trae input_map, se queda la asignación por defecto.
  }
  // La ayuda dice las teclas y la letra de cada botón (Sketch 11 §3.2.1); con varios jugadores, las de
  // cada uno (Sketch 11 §3.10).
  const pausaCon = di("pausa", "pause");
  const enter = [escPausa ? "Enter / ESC" : "Enter", f2Pausa ? " / F2" : ""].join("");
  // ESPACIO es la A en el MSX: aquí también, además de la Z.
  const espacio = di(" o espacio", " or space");
  const NOMBRES = {
    KEYBOARD_ARROWS: `${di("Flechas", "Arrow keys")} · Z${espacio}: A · X: B · C: C · ${enter}: ${pausaCon}`,
    KEYBOARD_WASD: `W S A D · F: A · G: B · H: C · Q: ${pausaCon}`,
    KEYBOARD_OPQA: `O P Q A · Z${espacio}: A · X: B · C: C · ${enter}: ${pausaCon}`,
  };
  if (jugadores === 1) {
    const lista = mandos.player_1 || [];
    document.getElementById("teclas").textContent = lista.map((d) => NOMBRES[d] || d).join(" — ");
  } else {
    const lineas = [];
    for (let j = 1; j <= jugadores; j++) {
      const lista = (mandos["player_" + j] || []).map((d) => NOMBRES[d] || d);
      lineas.push(di("Jugador ", "Player ") + j + ": " + (lista.length ? lista.join(" + ") : di("sin teclas", "no keys")));
    }
    document.getElementById("teclas").textContent = lineas.join(" — ");
  }
  if (puntero) {
    const gestos = di("Toca para usar, arrastra para mover", "Tap to use, drag to move");
    const teclas = document.getElementById("teclas");
    teclas.textContent = TACTIL ? gestos : `${di("Ratón", "Mouse")}: ${gestos.toLowerCase()} — ${teclas.textContent}`;
  } else if (TACTIL) {
    document.getElementById("teclas").textContent = "";
  }
  // El ratón y el dedo sobre el juego (Sketch 11 §3.13): en píxeles del framebuffer.
  let dedoJuego = null;
  const alJuego = (que) => (e) => {
    if (e.target.tagName !== "CANVAS" && dedoJuego === null) return;
    if (que === 0) {
      if (dedoJuego !== null || e.button !== 0) return;
      dedoJuego = e.pointerId;
      lienzo = e.target;
      e.preventDefault();
    } else if (dedoJuego === null ? que === 2 : e.pointerId !== dedoJuego) {
      return;
    }
    const r = (dedoJuego === null ? e.target : lienzo).getBoundingClientRect();
    const [x, y] = [((e.clientX - r.left) * ancho) / r.width, ((e.clientY - r.top) * alto) / r.height];
    w.mideas_puntero(que, Math.floor(x), Math.floor(y));
    if (que === 2) dedoJuego = null;
  };
  let lienzo = pantalla;
  window.addEventListener("pointerdown", alJuego(0));
  window.addEventListener("pointermove", alJuego(1));
  window.addEventListener("pointerup", alJuego(2));
  window.addEventListener("pointercancel", alJuego(2));

  // Los botones de la página: los de pointer_input o, en una pantalla táctil, una cruceta y A, B, C y pausa.
  // Cada dedo pulsa el botón que tiene debajo, y puede pasar de uno a otro.
  const cruz = document.getElementById("cruz");
  const mandoBotones = document.getElementById("botones");
  const dedos = new Map();
  const ponBoton = (caja, mascara, label, clase) => {
    const b = document.createElement("button");
    b.type = "button";
    b.tabIndex = -1;
    b.className = clase;
    b.dataset.mascara = mascara;
    b.textContent = label;
    caja.append(b);
  };
  const enseñaMando = () => {
    if (mandoBotones.childElementCount) return;
    if (puntero) {
      for (const b of puntero) ponBoton(mandoBotones, b.mascara, b.label, "ancho");
    } else {
      [["▲", 1, "arriba"], ["◀", 4, "izquierda"], ["▶", 8, "derecha"], ["▼", 2, "abajo"]].forEach(([l, m, c]) => ponBoton(cruz, m, l, c));
      [["A", 16], ["B", 32], ["C", 64], ["II", 128]].forEach(([l, m]) => ponBoton(mandoBotones, m, l, "redondo"));
      cruz.hidden = false;
    }
    mandoBotones.hidden = false;
    document.body.classList.add("con-mando");
  };
  if (puntero ? puntero.length > 0 : TACTIL) enseñaMando();
  if (!puntero) {
    window.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") enseñaMando(); });
  }
  const alMando = (e) => {
    const b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-mascara]");
    dedos.set(e.pointerId, b || null);
    marca();
  };
  const marca = () => {
    const bajos = new Set(dedos.values());
    for (const b of document.querySelectorAll("[data-mascara]")) b.classList.toggle("bajo", bajos.has(b));
  };
  window.addEventListener("pointerdown", (e) => {
    if (!e.target.closest?.("#cruz, #botones")) return;
    e.preventDefault();
    if (e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
    alMando(e);
  });
  window.addEventListener("pointermove", (e) => { if (dedos.has(e.pointerId)) alMando(e); });
  for (const t of ["pointerup", "pointercancel"]) {
    window.addEventListener(t, (e) => { if (dedos.delete(e.pointerId)) marca(); });
  }
  window.addEventListener("contextmenu", (e) => { if (e.target.closest?.("canvas, #cruz, #botones")) e.preventDefault(); });
  // Un toque más corto que un cuadro también cuenta.
  let tocados = 0;
  window.addEventListener("pointerdown", (e) => { tocados |= Number(e.target.dataset?.mascara || 0); });
  const tactiles = () => {
    let m = tocados;
    tocados = 0;
    for (const b of dedos.values()) if (b) m |= Number(b.dataset.mascara);
    return m;
  };
  // Las listas de dispositivos de los 4 jugadores ahora mismo: las del jugador 1 pueden haber cambiado en
  // un menú (Sketch 05 §3.4.2, ADR-883), y en un menú son todas las que puede llegar a usar.
  const listas = () => {
    const defecto = (mandos.player_1 || []).reduce((m, d) => m | (1 << CODIGOS.indexOf(d)), 0);
    const activos = w.mideas_mandos(defecto);
    return [
      CODIGOS.filter((_, i) => activos & (1 << i)),
      mandos.player_2 || [],
      mandos.player_3 || [],
      mandos.player_4 || [],
    ];
  };
  const usa = (lista, tecla) => lista.some((d) => (DISPOSITIVOS[d] || []).includes(tecla));
  const pulsadas = new Set();
  const nuevas = new Set(); // Pulsadas desde el último tick: un toque más corto que un cuadro también cuenta.
  // Las teclas que se pueden elegir en un menú (00 §5.1.1, ADR-892): KeyboardEvent.code, por número.
  const TECLAS = "KeyA KeyB KeyC KeyD KeyE KeyF KeyG KeyH KeyI KeyJ KeyK KeyL KeyM KeyN KeyO KeyP KeyQ KeyR KeyS KeyT KeyU KeyV KeyW KeyX KeyY KeyZ Digit0 Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Space ArrowLeft ArrowRight ArrowUp ArrowDown Enter ShiftLeft ControlLeft Tab Backspace F1 Escape".split(" ");
  const abajo = [0, 0];
  const teclado = (pulsada) => (e) => {
    const n = TECLAS.indexOf(e.code);
    if (n >= 0) {
      if (pulsada) abajo[n >> 5] |= 1 << (n & 31);
      else abajo[n >> 5] &= ~(1 << (n & 31));
      if (w.mideas_usa_tecla(n)) e.preventDefault();
    }
    const tecla = e.key === " " ? "z" : e.key.toLowerCase();
    const pausa = (escPausa && tecla === "escape") || (f2Pausa && tecla === "f2");
    if (!pausa && !usa(CODIGOS, tecla)) return;
    if (pulsada) {
      pulsadas.add(tecla);
      if (!e.repeat) nuevas.add(tecla);
    } else pulsadas.delete(tecla);
    // La página solo se queda con las teclas que hoy juegan.
    if (pausa || listas().some((l) => usa(l, tecla))) e.preventDefault();
  };
  // Los 4 bytes juntos para mideas_paso: el jugador 1 en el byte bajo.
  const abajoAhora = (tecla) => pulsadas.has(tecla) || nuevas.has(tecla);
  const botones = () => {
    const total = listas().reduce((total, lista, jugador) => {
      let byte = 0;
      for (const d of lista) {
        (DISPOSITIVOS[d] || []).forEach((tecla, bit) => {
          if (abajoAhora(tecla)) byte |= 1 << bit;
        });
      }
      if (jugador === 0 && (abajoAhora("escape") || abajoAhora("f2"))) byte |= 0x80;
      if (jugador === 0) byte |= tactiles();
      return total | (byte << (8 * jugador));
    }, 0) >>> 0;
    nuevas.clear();
    return total;
  };
  window.addEventListener("keydown", teclado(true));
  window.addEventListener("keyup", teclado(false));
  window.addEventListener("blur", () => { pulsadas.clear(); nuevas.clear(); abajo.fill(0); dedos.clear(); marca(); });

  // Sonido (Sketch 11 §3.4, ADR-138). El navegador solo deja empezar el audio tras un gesto del
  // usuario: el primer clic o tecla crea el AudioContext. Hasta entonces el juego corre en silencio.
  // El módulo genera las muestras i16 de cada tick (`mideas-psg`); la página las copia y las envía
  // al AudioWorklet con postMessage (sin SharedArrayBuffer, así no hacen falta cabeceras COOP/COEP).
  // El worklet vive en un Blob URL para que el bundle siga teniendo cuatro archivos (§3.2, regla 3).
  const CODIGO_WORKLET = `
    class MideasSalida extends AudioWorkletProcessor {
      constructor() {
        super();
        this.cola = [];
        this.leidos = 0;
        this.sinLeer = 0;
        this.maximo = sampleRate; // un segundo de tope: si se acumula más, se tira lo viejo
        this.port.onmessage = (e) => {
          const trozo = new Float32Array(e.data.length);
          for (let i = 0; i < trozo.length; i++) trozo[i] = e.data[i] / 32768;
          this.cola.push(trozo);
          this.sinLeer += trozo.length;
          while (this.sinLeer > this.maximo && this.cola.length > 1) {
            const viejo = this.cola.shift();
            this.sinLeer -= viejo.length - this.leidos;
            this.leidos = 0;
          }
        };
      }
      process(entradas, salidas) {
        const canal = salidas[0][0];
        for (let i = 0; i < canal.length; i++) {
          let muestra = 0;
          if (this.cola.length > 0) {
            const primero = this.cola[0];
            if (this.leidos < primero.length) {
              muestra = primero[this.leidos++];
              this.sinLeer--;
            } else {
              this.cola.shift();
              this.leidos = 0;
              i--;
              continue;
            }
          }
          canal[i] = muestra;
        }
        return true;
      }
    }
    registerProcessor("mideas-salida", MideasSalida);
  `;
  let nodoAudio = null;
  let contexto = null;
  const activarAudio = async () => {
    if (typeof AudioContext === "undefined") return;
    if (contexto) {
      // Un dedo solo deja sonar al levantarse (Sketch 11 §3.13): el contexto del primer toque nace parado.
      if (contexto.state === "suspended") contexto.resume();
      return;
    }
    try {
      contexto = new AudioContext();
      const url = URL.createObjectURL(new Blob([CODIGO_WORKLET], { type: "text/javascript" }));
      await contexto.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
      nodoAudio = new AudioWorkletNode(contexto, "mideas-salida", {
        numberOfInputs: 0,
        outputChannelCount: [1],
      });
      nodoAudio.connect(contexto.destination);
      await contexto.resume();
      w.mideas_audio_iniciar(contexto.sampleRate);
      avisoSonido.hidden = true;
    } catch (e) {
      // Sin audio (p. ej. sin AudioWorklet), el juego sigue en silencio.
      nodoAudio = null;
      console.warn("Mideas: sin sonido:", e);
    }
  };
  for (const t of ["pointerdown", "pointerup", "keydown"]) window.addEventListener(t, activarAudio);

  let acumulado = 0;
  let ultimo = performance.now();
  let pausada = false;

  const cuadro = (ahora) => {
    acumulado += Math.min(ahora - ultimo, 250);
    ultimo = ahora;
    if (!pausada) {
      let ticks = 0;
      while (acumulado >= paso && ticks < MAX_TICKS_POR_CUADRO) {
        acumulado -= paso;
        ticks += 1;
        w.mideas_teclado(abajo[0] >>> 0, abajo[1] >>> 0);
        if (w.mideas_paso(botones()) !== 0) {
          pausada = true;
          if (mejorada) mejorada.tick(vista());
          break;
        }
        if (mejorada) mejorada.tick(vista());
      }
      if (ticks === MAX_TICKS_POR_CUADRO) acumulado = 0;
    }
    w.mideas_pinta();
    const pixeles = new Uint8ClampedArray(
      w.memory.buffer,
      w.mideas_framebuffer(),
      ancho * alto * 4,
    );
    ctx.putImageData(new ImageData(pixeles, ancho, alto), 0, 0);
    if (mejorada) mejorada.pinta(pausada ? 1 : acumulado / paso);
    estado.textContent = estadoLlano(texto(w.mideas_estado_ptr(), w.mideas_estado_len()));
    // Las muestras que generaron los ticks de este cuadro, al AudioWorklet (ADR-138).
    if (nodoAudio) {
      const n = w.mideas_audio_pendientes();
      if (n > 0) {
        // Primero la llamada: puede crecer la memoria, y entonces `memory.buffer` cambia.
        const ptr = w.mideas_audio_muestras(n);
        const trozo = new Int16Array(w.memory.buffer, ptr, n).slice();
        nodoAudio.port.postMessage(trozo, [trozo.buffer]);
      }
    }
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
})();
