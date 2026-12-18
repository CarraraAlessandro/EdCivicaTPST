function creaPesce({ scena, toon, pezzo }) {
  // ---------- Il pesce "Nick": personaggio originale di questo progetto ----------
  const pesce = new THREE.Group();      // posizione e grandezza
  const corpo = new THREE.Group();      // orientamento
  pesce.add(corpo);
  pesce.visible = false;
  scena.add(pesce);

  const geoCorpo = new THREE.SphereGeometry(1, 56, 40);
  const viola = new THREE.Color(0x7a5cf0), pancia = new THREE.Color(0xd8f06a), tinta = new THREE.Color();
  const colori = [], pv = geoCorpo.attributes.position;
  for (let i = 0; i < pv.count; i++) {
    const x = pv.getX(i), y = pv.getY(i), z = pv.getZ(i);
    const stretto = x < 0 ? 1 - 0.55 * Math.pow(-x, 1.6) : 1;    // si assottiglia verso la coda
    tinta.copy(viola).lerp(pancia, THREE.MathUtils.smoothstep(-y, 0.2, 0.3));
    colori.push(tinta.r, tinta.g, tinta.b);
    pv.setXYZ(i, x * 1.25, y * 1.02 * stretto, z * 0.86 * stretto);
  }
  geoCorpo.setAttribute("color", new THREE.Float32BufferAttribute(colori, 3));
  geoCorpo.computeVertexNormals();
  pezzo(geoCorpo, toon(0xffffff, { vertexColors: true }), corpo);

  // Le pinne sono forme piatte disegnate con curve e poi ispessite
  // I vertici nello stesso punto ricevono la stessa normale: così il contorno non si spezza.
  function ammorbidisci(geo) {
    const pos = geo.attributes.position, nor = geo.attributes.normal, somme = new Map();
    const chiave = (i) => [pos.getX(i), pos.getY(i), pos.getZ(i)].map((n) => Math.round(n * 1000)).join();
    for (let i = 0; i < pos.count; i++) {
      if (!somme.has(chiave(i))) somme.set(chiave(i), new THREE.Vector3());
      somme.get(chiave(i)).add(new THREE.Vector3().fromBufferAttribute(nor, i));
    }
    somme.forEach((n) => n.normalize());
    for (let i = 0; i < pos.count; i++) nor.setXYZ(i, ...somme.get(chiave(i)).toArray());
  }
  const rosa = toon(0xff5fa2);
  function pinna(disegna, spessore = 0.08) {
    const forma = new THREE.Shape();
    disegna(forma);
    const geo = new THREE.ExtrudeGeometry(forma, {
      depth: spessore, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 14
    });
    geo.translate(0, 0, -spessore / 2);
    ammorbidisci(geo);
    const gruppo = new THREE.Group();
    pezzo(geo, rosa, gruppo);
    corpo.add(gruppo);
    return gruppo;
  }
  const coda = pinna((f) => {
    f.moveTo(0.1, 0.12);
    f.bezierCurveTo(-0.3, 0.35, -0.45, 0.95, -0.95, 0.85);
    f.bezierCurveTo(-0.8, 0.45, -0.75, 0.2, -0.62, 0);
    f.bezierCurveTo(-0.75, -0.2, -0.8, -0.45, -0.95, -0.85);
    f.bezierCurveTo(-0.45, -0.95, -0.3, -0.35, 0.1, -0.12);
  });
  coda.position.set(-1.15, 0, 0);
  const cresta = pinna((f) => {
    f.moveTo(0.5, 0);
    f.quadraticCurveTo(0.45, 0.45, 0.15, 0.62);
    f.lineTo(0.1, 0.38);
    f.quadraticCurveTo(-0.05, 0.55, -0.3, 0.6);
    f.lineTo(-0.3, 0.32);
    f.quadraticCurveTo(-0.5, 0.42, -0.72, 0.36);
    f.lineTo(-0.7, -0.1);
    f.lineTo(0.5, -0.1);
  });
  cresta.position.set(-0.05, 0.92, 0);
  const pinneLaterali = [1, -1].map((lato) => {
    const p = pinna((f) => {
      f.moveTo(0.12, 0.14);
      f.bezierCurveTo(-0.2, 0.3, -0.75, 0.2, -0.8, -0.12);
      f.bezierCurveTo(-0.55, -0.1, -0.3, -0.4, 0.12, -0.16);
    }, 0.05);
    p.position.set(0, -0.2, 0.8 * lato);
    p.userData.lato = lato;
    return p;
  });

  // Occhi grandi, con pupille e palpebre
  const palpebre = [], pupille = [];
  [1, -1].forEach((lato) => {
    const occhio = new THREE.Group();
    occhio.position.set(0.72, 0.42, 0.42 * lato);
    occhio.rotation.y = -0.42 * lato;
    corpo.add(occhio);
    pezzo(new THREE.SphereGeometry(0.4, 30, 22), toon(0xffffff), occhio);
    const pupilla = pezzo(new THREE.SphereGeometry(0.22, 24, 18), new THREE.MeshBasicMaterial({ color: 0x0f2c47 }), occhio, false);
    pupilla.position.set(0.27, 0.02, -0.04 * lato);
    pupilla.scale.x = 0.75;
    pupille.push(pupilla);
    const luce = pezzo(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), pupilla, false);
    luce.position.set(0.187, 0.1, 0.05);
    const palpebra = pezzo(new THREE.SphereGeometry(0.43, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x5a3fd0), occhio, false);
    palpebra.rotation.z = 0.85;
    palpebre.push(palpebra);
  });
  // Sorriso, dentino, macchie sul dorso
  const sorriso = new THREE.TorusGeometry(0.3, 0.045, 10, 26, Math.PI);
  sorriso.rotateZ(Math.PI); sorriso.rotateY(Math.PI / 2);
  const bocca = pezzo(sorriso, new THREE.MeshBasicMaterial({ color: 0x0f2c47 }), corpo, false);
  bocca.position.set(1.185, -0.08, 0);
  const dente = pezzo(new THREE.BoxGeometry(0.06, 0.14, 0.13), toon(0xffffff), corpo, false);
  dente.position.set(1.16, -0.43, 0.08);
  [[-0.45, 0.45, 0.13], [-0.75, 0.2, 0.09], [-0.2, 0.2, 0.08]].forEach(([x, y, r]) => {
    [1, -1].forEach((lato) => {
      const macchia = pezzo(new THREE.SphereGeometry(r, 16, 12), toon(0x4c33bd), corpo, false);
      const stretto = 1 - 0.55 * Math.pow(-x / 1.25, 1.6);
      const z = 0.86 * stretto * Math.sqrt(Math.max(0, 1 - (x / 1.25) ** 2 - (y / (1.02 * stretto)) ** 2));
      macchia.position.set(x, y, z * lato);
      macchia.scale.z = 0.35;
    });
  });

  // ---------- Travestimento da agente segreto: occhiali, cravatta, cartellino ----------
  const nero = toon(0x1b2a3a);
  const occhiali = new THREE.Group();
  corpo.add(occhiali);
  [1, -1].forEach((lato) => {
    const lente = new THREE.Shape();
    lente.moveTo(-0.34, 0.2);
    lente.lineTo(0.34, 0.2);
    lente.bezierCurveTo(0.36, -0.12, 0.2, -0.29, 0, -0.29);
    lente.bezierCurveTo(-0.2, -0.29, -0.36, -0.12, -0.34, 0.2);
    const geo = new THREE.ExtrudeGeometry(lente, { depth: 0.04, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 16 });
    ammorbidisci(geo);
    const montatura = new THREE.Group();
    montatura.position.set(1.17, 0.44, 0.5 * lato);
    montatura.rotation.y = Math.PI / 2 - 0.34 * lato;
    occhiali.add(montatura);
    pezzo(geo, nero, montatura);
    const riflesso = pezzo(new THREE.PlaneGeometry(0.07, 0.3), new THREE.MeshBasicMaterial({ color: 0x8fb4cc }), montatura, false);
    riflesso.position.set(-0.13, 0, 0.076);
    riflesso.rotation.z = -0.5;
    const stanghetta = pezzo(new THREE.BoxGeometry(0.85, 0.08, 0.05), nero, occhiali);
    stanghetta.position.set(0.66, 0.56, 0.85 * lato);
    stanghetta.rotation.y = 0.12 * lato;
  });
  const ponte = pezzo(new THREE.BoxGeometry(0.07, 0.08, 0.36), nero, occhiali);
  ponte.position.set(1.29, 0.56, 0);

  const cravatta = new THREE.Group();
  cravatta.position.set(1.06, -0.6, 0);
  cravatta.rotation.set(0, Math.PI / 2, 0);
  corpo.add(cravatta);
  const formaCravatta = new THREE.Shape();
  [[-0.12, 0.08], [0.12, 0.08], [0.07, -0.08], [0.17, -0.5], [0, -0.68], [-0.17, -0.5], [-0.07, -0.08]]
    .forEach(([x, y], i) => (i ? formaCravatta.lineTo(x, y) : formaCravatta.moveTo(x, y)));
  const geoCravatta = new THREE.ExtrudeGeometry(formaCravatta, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
  ammorbidisci(geoCravatta);
  pezzo(geoCravatta, toon(0xff5d5d), cravatta);

  // Il cartellino: la scritta è disegnata su un piccolo canvas e usata come immagine
  const foglio = document.createElement("canvas");
  foglio.width = 256; foglio.height = 160;
  const penna = foglio.getContext("2d");
  penna.fillStyle = "#ffffff"; penna.fillRect(0, 0, 256, 160);
  penna.fillStyle = "#0f2c47"; penna.fillRect(0, 0, 256, 44);
  penna.font = "bold 72px Arial, sans-serif";
  penna.textAlign = "center";
  penna.fillText("@nick", 128, 122);
  const cartellino = new THREE.Group();
  cartellino.position.set(0.42, -0.5, 0.74);
  cartellino.lookAt(0.42 + 0.35, -0.5 - 0.3, 0.74 + 0.9);
  corpo.add(cartellino);
  pezzo(new THREE.BoxGeometry(0.64, 0.4, 0.04), toon(0xffffff), cartellino);
  const scritta = pezzo(new THREE.PlaneGeometry(0.64, 0.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(foglio) }), cartellino, false);
  scritta.position.z = 0.025;
  return { pesce, corpo, coda, cresta, pinneLaterali, palpebre, pupille, occhiali };
}
