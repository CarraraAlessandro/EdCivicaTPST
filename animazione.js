function creaAnimazione(ambiente, personaggio, gocce, faccia, leggiModo) {
  const {
    menoMovimento, renderer, scena, camera, materialeMare, nuvole, attrezzatura,
    stato, punta, puntaFerma, tubi, anelli, curva, c,
    tangente, mulinello, manovella, filo, galleggiante
  } = ambiente;
  const { pesce, corpo, coda, cresta, pinneLaterali, palpebre, pupille, occhiali } = personaggio;
  // ---------- Ciclo di disegno: si ripete a ogni fotogramma ----------
  const orologio = new THREE.Clock(), verticale = new THREE.Vector3(0, 1, 0);
  const alto = new THREE.Vector3(), sotto = new THREE.Vector3(), direzione = new THREE.Vector3();
  let tempo = 0;
  function disegna() {
    const modo = leggiModo();
    const dt = Math.min(orologio.getDelta(), 0.05);
    tempo += menoMovimento ? 0 : dt;
    materialeMare.uniforms.tempo.value = tempo;
    nuvole.forEach((n, i) => { n.position.x += (menoMovimento ? 0 : dt) * (0.12 + i * 0.04); if (n.position.x > 26) n.position.x = -26; });

    if (attrezzatura.visible) {
      const piega = stato.piega + Math.sin(tempo * 1.4) * 0.015;
      punta.set(puntaFerma.x + 0.15 * piega, puntaFerma.y - 1.35 * piega, 0);
      tubi.forEach((aggiorna) => aggiorna());
      anelli.forEach((anello) => {
        curva.getPoint(anello.userData.t, c);
        curva.getTangent(anello.userData.t, tangente);
        anello.position.set(c.x - tangente.y * 0.13, c.y + tangente.x * 0.13, 0);
        anello.rotation.set(0, 0.9, 0);
      });
      curva.getPoint(0.3, c);
      curva.getTangent(0.3, tangente);
      mulinello.position.set(c.x - tangente.y * 0.42, c.y + tangente.x * 0.42, 0.05);
      manovella.rotation.z = stato.giri;

      const dondola = modo === "lenza" ? stato.oscilla * Math.sin(tempo * 7) : 0;
      const ondaY = stato.amoY === 0 ? Math.sin(tempo * 1.8) * 0.06 : 0;
      alto.copy(punta);
      sotto.set(punta.x + dondola, stato.amoY + ondaY + 0.1, 0);
      direzione.subVectors(sotto, alto);
      filo.position.copy(alto).addScaledVector(direzione, 0.5);
      filo.scale.y = direzione.length();
      filo.quaternion.setFromUnitVectors(verticale, direzione.normalize());
      galleggiante.position.set(sotto.x, sotto.y, 0);
      galleggiante.rotation.z = Math.sin(tempo * 1.5) * 0.12;

      if (modo === "lenza") {                        // appeso: muso in su, sotto al galleggiante
        const giro = Math.PI / 2 + dondola * 0.5;
        corpo.rotation.set(0, 0, giro);
        corpo.rotation.y = 0;
        const l = 1.35 * pesce.scale.x;
        pesce.position.set(sotto.x - Math.cos(giro) * l, sotto.y - 0.15 - Math.sin(giro) * l, 0);
      }
    }

    // Il pesce nuota sul posto
    const svelto = modo === "lenza" ? 16 : 3.6;
    coda.rotation.y = Math.sin(tempo * svelto) * 0.45;
    cresta.rotation.x = Math.sin(tempo * svelto * 0.5) * 0.06;
    pinneLaterali.forEach((p) => { p.rotation.y = p.userData.lato * (0.55 + Math.sin(tempo * svelto * 0.8) * 0.3); });
    corpo.position.y = modo === "libero" ? Math.sin(tempo * 1.5) * 0.1 : 0;
    pesce.rotation.y = modo === "libero" ? Math.sin(tempo * 0.7) * 0.42 : 0;
    const battito = tempo % 3.7 < 0.14 ? 1.9 : 0;    // ogni tanto sbatte le palpebre
    palpebre.forEach((p, i) => { p.rotation.z = 0.85 - Math.max(battito, i === 0 ? faccia.occhiolino * 2.1 : 0); });
    const giu = Math.max(faccia.giu, faccia.pensa);
    occhiali.position.set(giu * 0.08, giu * -0.5, 0);
    pupille.forEach((p, i) => p.position.set(0.27 - faccia.pensa * 0.05, 0.02 + faccia.pensa * 0.15, (i ? 0.04 : -0.04)));
    if (modo === "libero") pesce.rotation.z = faccia.pensa * 0.2;
    else pesce.rotation.z = 0;

    gocce.forEach((g) => {
      if (!g.visible) return;
      g.userData.v.y -= 12 * dt;
      g.position.addScaledVector(g.userData.v, dt);
      if (g.position.y < -0.1) g.visible = false;
    });
    renderer.render(scena, camera);
  }
  return disegna;
}
