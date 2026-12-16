function creaScena(canvas) {
  const ambiente = creaAmbiente(canvas);
  const { menoMovimento, renderer, camera, attrezzatura, stato, punta, areaClic } = ambiente;
  const personaggio = creaPesce(ambiente);
  const { pesce, corpo } = personaggio;
  const { gocce, spruzzo } = creaSpruzzi(ambiente);
  // ---------- Inquadratura ----------
  let pagina = "home", modo = "nascosto";   // modo del pesce: nascosto, lenza, libero
  const meta = { x: 0, y: 0, z: 2, scala: 1 };
  let stretta = false;
  const idea = document.getElementById("idea");
  const pensiero = idea.querySelector(".pensiero");
  const ultimaBolla = idea.querySelector(".bolla-3");
  function posizioneIdea(w, h) {
    // Gli offset restano stabili anche mentre le bolle si animano.
    const bollaX = pensiero.offsetLeft + ultimaBolla.offsetLeft;
    const bollaY = pensiero.offsetTop + ultimaBolla.offsetTop;
    const diametro = Math.min(290, w * 0.35, h * 0.42,
      stretta ? Math.max(34, bollaY - 12) : bollaX * 0.7);
    const x = stretta
      ? bollaX + ultimaBolla.offsetWidth / 2
      : bollaX - diametro * 0.42;
    const y = stretta
      ? bollaY - diametro * 0.54
      : Math.min(h - diametro * 0.6 - 12, bollaY + diametro * 0.35);
    // Il diametro apparente dipende dalla distanza della camera e dall'altezza del canvas.
    const scala = diametro / h * (camera.position.z - 2) / 3.8;
    return [2 * x / w - 1, 1 - 2 * (y - idea.scrollTop) / h, scala];
  }
  function inquadra() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const aspetto = w / h;
    stretta = layoutCompatto.matches;
    renderer.setSize(w, h, false);
    camera.aspect = aspetto;
    if (stretta) {
      const distanza = Math.max(13, 6 / (2 * Math.tan(Math.PI / 9) * aspetto));
      const alto = distanza * Math.tan(Math.PI / 9);
      camera.position.set(pagina === "home" ? 2.75 : 0, alto * 0.87, distanza);
      camera.lookAt(camera.position.x, alto * 0.87, 0);
    } else {
      camera.position.set(0, 3, 11.2);
      camera.lookAt(0, 2.95, 0);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    calcolaMeta();
  }
  // Trasforma un punto dello schermo (-1..1) nel punto 3D dove va messo il pesce
  function calcolaMeta() {
    // Per ogni pagina: posizione orizzontale, verticale e grandezza (telefono, computer)
    const posizione = {
      idea: () => posizioneIdea(canvas.clientWidth, canvas.clientHeight),
      analisi: () => [0, -1.7, 0.6],                       // si tuffa sotto il bordo dello schermo
      quiz: () => stretta ? [0, 0.7, 0.58] : [-0.6, -0.05, 1.15]
    }[pagina];
    const [sx, sy, scala] = posizione ? posizione() : (stretta ? [0.04, 0.6, 0.85] : [0.015, -0.02, 0.92]);
    const raggio = new THREE.Vector3(sx, sy, 0.5).unproject(camera).sub(camera.position);
    raggio.multiplyScalar((2 - camera.position.z) / raggio.z).add(camera.position);
    Object.assign(meta, { x: raggio.x, y: raggio.y, scala });
  }

  // ---------- Comandi ----------
  const inclinazione = -0.62;
  function liberaPesce(durata) {
    modo = "libero";
    pesce.visible = true;
    gsap.killTweensOf([pesce.position, pesce.scale, corpo.rotation]);
    gsap.to(pesce.position, { x: meta.x, y: meta.y, z: meta.z, duration: durata, ease: "power2.inOut" });
    gsap.to(pesce.scale, { x: meta.scala, y: meta.scala, z: meta.scala, duration: durata, ease: "power2.inOut" });
    gsap.to(corpo.rotation, { x: 0, y: inclinazione, z: 0, duration: durata, ease: "power2.inOut" });
  }
  let sequenza = null;
  function vai(nuova) {
    if (sequenza) { sequenza.kill(); sequenza = null; }
    const prima = pagina;
    pagina = nuova;
    inquadra();
    if (nuova === "home") {
      modo = "nascosto";
      pesce.visible = false;
      gsap.killTweensOf([stato, attrezzatura.position]);
      Object.assign(stato, { piega: 0.06, amoY: 0, oscilla: 0 });
      attrezzatura.position.x = 0;
      attrezzatura.visible = true;
      return;
    }
    if (prima === "home") {
      gsap.to(attrezzatura.position, { x: 9, duration: menoMovimento ? 0 : 0.9, ease: "power2.in", onComplete: () => { attrezzatura.visible = false; } });
    }
    if (modo === "nascosto") {                       // pagina aperta senza aver pescato
      pesce.position.set(meta.x, meta.y, meta.z);
      pesce.scale.setScalar(meta.scala);
      corpo.rotation.set(0, inclinazione, 0);
    }
    liberaPesce(menoMovimento ? 0 : 0.95);
  }

  // L'animazione della pesca, passo dopo passo
  function pesca(finito) {
    if (sequenza) return;
    if (menoMovimento) { finito(); return; }
    sequenza = gsap.timeline();
    sequenza
      // 1. qualcosa abbocca: il galleggiante va sotto
      .call(() => spruzzo(punta.x, 0.3), null, 0.1)
      .to(stato, { amoY: -0.45, piega: 0.4, duration: 0.22, ease: "power2.in" }, 0.1)
      .to(stato, { amoY: -0.1, piega: 0.2, duration: 0.2 }, 0.35)
      // 2. il pesce tira: la canna si flette e il mulinello gira
      .call(() => spruzzo(punta.x, 0.45), null, 0.6)
      .to(stato, { amoY: -1.6, piega: 1, duration: 0.45, ease: "power3.out" }, 0.58)
      .to(stato, { giri: "-=26", duration: 2.2, ease: "power1.inOut" }, 0.7)
      .to(stato, { piega: 0.82, duration: 0.14, yoyo: true, repeat: 5, ease: "sine.inOut" }, 1.0)
      // 3. il pesce esce dall'acqua appeso alla lenza
      .call(() => {
        modo = "lenza";
        pesce.visible = true;
        pesce.scale.setScalar(0.72);
      }, null, 1.75)
      .call(() => spruzzo(punta.x, 1), null, 1.95)
      .to(stato, { amoY: 2.9, duration: 0.95, ease: "back.out(1.5)" }, 1.8)
      .to(stato, { piega: 0.45, duration: 0.9, ease: "elastic.out(1, 0.45)" }, 2.0)
      .to(stato, { oscilla: 0.5, duration: 0.3, yoyo: true, repeat: 3, ease: "sine.inOut" }, 2.1)
      // 4. si sgancia con una capriola e arriva nella pagina "Idea"
      .call(() => { sequenza = null; corpo.rotation.z -= Math.PI * 2; finito(); }, null, 3.35);
  }

  function reagisci(giusto) {
    if (menoMovimento || modo !== "libero") return;
    if (giusto) gsap.fromTo(corpo.rotation, { x: 0 }, { x: Math.PI * 2, duration: 0.8, ease: "back.out(1.2)", onComplete: () => { corpo.rotation.x = 0; } });
    else gsap.fromTo(corpo.rotation, { z: -0.22 }, { z: 0, duration: 0.9, ease: "elastic.out(1.6, 0.25)" });
  }

  // Fine del quiz: Nick abbassa gli occhiali e fa l'occhiolino
  const faccia = { giu: 0, occhiolino: 0, pensa: 0 };
  function smaschera(attivo) {
    gsap.killTweensOf(faccia);
    if (menoMovimento) { faccia.giu = attivo ? 1 : 0; return; }
    gsap.to(faccia, { giu: attivo ? 1 : 0, duration: 0.6, delay: attivo ? 0.9 : 0, ease: "back.out(1.4)" });
    gsap.to(faccia, { occhiolino: attivo ? 1 : 0, duration: 0.16, delay: attivo ? 1.8 : 0 });
    if (attivo) gsap.to(faccia, { occhiolino: 0, duration: 0.2, delay: 2.7 });
  }

  // Pagina "Idea": Nick abbassa gli occhiali, alza il muso e guarda la nuvoletta
  function pensa(attivo) {
    if (menoMovimento) { faccia.pensa = attivo ? 1 : 0; return; }
    gsap.to(faccia, { pensa: attivo ? 1 : 0, duration: 0.6, delay: attivo ? 0.7 : 0, ease: "power2.out" });
  }

  // ---------- Clic sulla canna ----------
  const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2();
  function toccaCanna(evento) {
    if (pagina !== "home") return false;
    const r = canvas.getBoundingClientRect();
    mouse.set(((evento.clientX - r.left) / r.width) * 2 - 1, 1 - ((evento.clientY - r.top) / r.height) * 2);
    raycaster.setFromCamera(mouse, camera);
    areaClic.geometry.computeBoundingSphere();
    return raycaster.intersectObject(areaClic, false).length > 0;
  }
  canvas.addEventListener("pointermove", (e) => canvas.classList.toggle("sulla-canna", toccaCanna(e)));
  const ridimensiona = () => {
    inquadra();
    if (modo === "libero") liberaPesce(0.2);
  };
  const misureScena = new ResizeObserver(ridimensiona);
  misureScena.observe(canvas);
  misureScena.observe(pensiero);
  idea.addEventListener("scroll", () => {
    if (pagina !== "idea" || modo !== "libero") return;
    calcolaMeta();
    gsap.killTweensOf(pesce.position);
    pesce.position.set(meta.x, meta.y, meta.z);
  }, { passive: true });
  layoutCompatto.addEventListener("change", ridimensiona);
  inquadra();
  renderer.setAnimationLoop(creaAnimazione(ambiente, personaggio, gocce, faccia, () => modo));

  return { vai, pesca, reagisci, smaschera, pensa, toccaCanna };
}
