function creaAmbiente(canvas) {
  const menoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  scena.add(new THREE.AmbientLight(0xffffff, 0.62));
  const sole = new THREE.DirectionalLight(0xfff3d6, 0.62);
  sole.position.set(-4, 8, 7);
  scena.add(sole);

  // ---------- Materiali in stile cartone animato ----------
  // Tre soli livelli di luce: è questo che dà l'effetto "disegnato".
  const livelli = new THREE.DataTexture(new Uint8Array([130, 205, 255]), 3, 1, THREE.RedFormat);
  livelli.needsUpdate = true;
  const toon = (colore, altro) => new THREE.MeshToonMaterial({ color: colore, gradientMap: livelli, ...altro });

  // Contorno scuro: una copia dell'oggetto, un po' gonfiata e vista dall'interno.
  const materialeContorno = new THREE.MeshBasicMaterial({ color: 0x0f2c47, side: THREE.BackSide });
  materialeContorno.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      "vec3 transformed = position + normal * 0.035;"
    );
  };
  function pezzo(geometria, materiale, genitore, contorno = true) {
    const mesh = new THREE.Mesh(geometria, materiale);
    if (contorno) mesh.add(new THREE.Mesh(geometria, materialeContorno));
    genitore.add(mesh);
    return mesh;
  }

  // ---------- Mare ----------
  const materialeMare = new THREE.ShaderMaterial({
    uniforms: { tempo: { value: 0 } },
    vertexShader: `
      uniform float tempo;
      varying vec2 punto;
      void main() {
        vec3 p = position;
        punto = p.xz;
        p.y += sin(p.x * 0.7 + tempo) * 0.07 + sin(p.z * 0.9 + tempo * 1.3) * 0.06;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float tempo;
      varying vec2 punto;
      void main() {
        float lontano = smoothstep(3.0, -24.0, punto.y);
        vec3 colore = mix(vec3(0.07, 0.52, 0.61), vec3(0.45, 0.83, 0.84), lontano);
        float onda = sin(punto.x * 1.1 + sin(punto.y * 1.7 + tempo * 0.6) * 1.4)
                   + sin(punto.y * 2.6 - tempo * 0.9 + sin(punto.x * 0.8) * 1.6);
        colore = mix(colore, colore + 0.07, step(0.5, onda));
        colore = mix(colore, vec3(0.94, 1.0, 0.98), step(1.72, onda) * (1.0 - lontano * 0.8));
        gl_FragColor = vec4(colore, 1.0);
      }`
  });
  const pianoMare = new THREE.PlaneGeometry(130, 75, 130, 75);
  pianoMare.rotateX(-Math.PI / 2);
  pianoMare.translate(0, 0, -27);
  scena.add(new THREE.Mesh(pianoMare, materialeMare));

  // ---------- Nuvole ----------
  const materialeNuvola = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const nuvole = [[-15, 11.5, 1.5], [6, 12.8, 1.1], [17, 9.8, 1.7]].map(([x, y, grandezza]) => {
    const nuvola = new THREE.Group();
    [[-1.3, 0, 0.75], [-0.3, 0.35, 1.05], [0.9, 0.1, 0.85], [1.8, -0.1, 0.5]].forEach(([dx, dy, r]) => {
      const palla = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), materialeNuvola);
      palla.position.set(dx, dy, 0);
      palla.scale.y = 0.72;
      nuvola.add(palla);
    });
    nuvola.position.set(x, y, -32);
    nuvola.scale.setScalar(grandezza);
    scena.add(nuvola);
    return nuvola;
  });

  // ---------- Molo, secchio e supporto: tutto dentro "attrezzatura" ----------
  const attrezzatura = new THREE.Group();
  scena.add(attrezzatura);
  const legno = toon(0xc98b52), legnoScuro = toon(0x8f5a35);
  for (let i = 0; i < 9; i++) {
    pezzo(new THREE.BoxGeometry(0.72, 0.2, 3.4), i % 2 ? legno : toon(0xd79c62), attrezzatura)
      .position.set(4.5 + i * 0.78, 0.62, -0.2);
  }
  [[4.6, 1.2], [4.6, -1.6], [7.6, 1.2], [7.6, -1.6]].forEach(([x, z]) => {
    pezzo(new THREE.CylinderGeometry(0.17, 0.19, 2.4, 14), legnoScuro, attrezzatura).position.set(x, -0.2, z);
  });
  const secchio = pezzo(new THREE.CylinderGeometry(0.46, 0.34, 0.72, 24), toon(0x1fa9ba), attrezzatura);
  secchio.position.set(6.55, 1.1, 0.75);
  const orlo = pezzo(new THREE.TorusGeometry(0.46, 0.05, 8, 28), toon(0xeffcf8), attrezzatura, false);
  orlo.position.set(6.55, 1.46, 0.75);
  orlo.rotation.x = Math.PI / 2;
  const supporto = pezzo(new THREE.CylinderGeometry(0.11, 0.14, 0.9, 14), legnoScuro, attrezzatura);
  supporto.position.set(5.15, 1.1, 0);

  // ---------- Canna da pesca ----------
  // La canna è una curva: base fissa, punta che si abbassa quando "piega" sale.
  const stato = { piega: 0.06, giri: 0, amoY: 0, oscilla: 0 };
  const base = new THREE.Vector3(5.75, 0.95, 0);
  const puntaFerma = new THREE.Vector3(1.35, 4.9, 0);
  const punta = new THREE.Vector3();
  const curva = new THREE.QuadraticBezierCurve3(base, base.clone().lerp(puntaFerma, 0.55), punta);
  const c = new THREE.Vector3(), tangente = new THREE.Vector3();

  // Tubo che segue la curva da t0 a t1, con raggio che cambia e un eventuale scostamento.
  const tubi = [];
  function tuboSullaCurva(t0, t1, r0, r1, materiale, scosta = 0, contorno = true) {
    const passi = 26, lati = 12;
    const geo = new THREE.CylinderGeometry(1, 1, 1, lati, passi, true);
    const mesh = pezzo(geo, materiale, attrezzatura, contorno);
    mesh.frustumCulled = false;
    mesh.children.forEach((figlio) => { figlio.frustumCulled = false; });
    const aggiorna = () => {
      const pos = geo.attributes.position, nor = geo.attributes.normal;
      let k = 0;
      for (let i = 0; i <= passi; i++) {
        const f = i / passi, t = t1 + (t0 - t1) * f, r = r1 + (r0 - r1) * f;
        curva.getPoint(t, c);
        curva.getTangent(t, tangente);
        const nx = tangente.y, ny = -tangente.x;         // perpendicolare alla canna
        for (let j = 0; j <= lati; j++, k++) {
          const a = (j / lati) * Math.PI * 2, co = Math.cos(a), se = Math.sin(a);
          pos.setXYZ(k, c.x + nx * (co * r + scosta), c.y + ny * (co * r + scosta), -se * r);
          nor.setXYZ(k, nx * co, ny * co, -se);
        }
      }
      pos.needsUpdate = nor.needsUpdate = true;
    };
    tubi.push(aggiorna);
    return mesh;
  }
  const materialeLenza = new THREE.MeshBasicMaterial({ color: 0x0f2c47 });
  tuboSullaCurva(0, 0.2, 0.15, 0.13, toon(0xe0ad74));            // impugnatura in sughero
  tuboSullaCurva(0.2, 0.24, 0.12, 0.12, toon(0xffd23f));         // anello giallo
  tuboSullaCurva(0.24, 1, 0.085, 0.03, toon(0xff6b6b));          // fusto
  tuboSullaCurva(0.3, 1, 0.012, 0.012, materialeLenza, -0.13, false); // lenza lungo il fusto
  const areaClic = tuboSullaCurva(0, 1, 0.6, 0.45, materialeLenza, 0, false);
  areaClic.visible = false;                                      // invisibile, serve solo per il clic

  const anelli = [0.42, 0.56, 0.7, 0.84, 0.99].map((t) => {
    const anello = pezzo(new THREE.TorusGeometry(0.085, 0.022, 8, 18), toon(0xffd23f), attrezzatura, false);
    anello.userData.t = t;
    return anello;
  });

  // Mulinello: corpo fisso e manovella che gira
  const mulinello = new THREE.Group();
  attrezzatura.add(mulinello);
  const disco = new THREE.CylinderGeometry(0.4, 0.4, 0.34, 28); disco.rotateX(Math.PI / 2);
  pezzo(disco, toon(0x6a4ce0), mulinello);
  const bobina = new THREE.CylinderGeometry(0.27, 0.27, 0.4, 28); bobina.rotateX(Math.PI / 2);
  pezzo(bobina, toon(0xeffcf8), mulinello, false);
  const manovella = new THREE.Group();
  manovella.position.z = 0.26;
  mulinello.add(manovella);
  const braccio = pezzo(new THREE.BoxGeometry(0.62, 0.1, 0.07), toon(0xffd23f), manovella);
  braccio.position.x = 0.2;
  const pomello = new THREE.CylinderGeometry(0.1, 0.1, 0.26, 16); pomello.rotateX(Math.PI / 2);
  pezzo(pomello, toon(0xff6b6b), manovella).position.set(0.47, 0, 0.14);

  // Lenza dalla punta all'acqua e galleggiante
  const filo = pezzo(new THREE.CylinderGeometry(0.014, 0.014, 1, 6), materialeLenza, attrezzatura, false);
  const galleggiante = new THREE.Group();
  attrezzatura.add(galleggiante);
  pezzo(new THREE.SphereGeometry(0.2, 22, 16, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xff6b6b), galleggiante);
  pezzo(new THREE.SphereGeometry(0.2, 22, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon(0xffffff), galleggiante);
  pezzo(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), toon(0xffd23f), galleggiante).position.y = 0.28;
  return {
    menoMovimento, renderer, scena, camera, toon, pezzo, materialeMare,
    nuvole, attrezzatura, stato, punta, puntaFerma, tubi, anelli,
    curva, c, tangente, mulinello, manovella, filo, galleggiante,
    areaClic
  };
}
