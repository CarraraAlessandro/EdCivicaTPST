function creaSpruzzi({ scena, toon }) {
  // ---------- Spruzzi e cerchi nell'acqua ----------
  const gocce = Array.from({ length: 34 }, () => {
    const goccia = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), toon(0xe4fbff));
    goccia.visible = false;
    goccia.userData.v = new THREE.Vector3();
    scena.add(goccia);
    return goccia;
  });
  const cerchi = [0, 1, 2].map(() => {
    const cerchio = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 44),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
    );
    cerchio.rotation.x = -Math.PI / 2;
    scena.add(cerchio);
    return cerchio;
  });
  function spruzzo(x, forza) {
    gocce.forEach((g, i) => {
      if (i / gocce.length > forza) return;
      const a = Math.random() * Math.PI * 2, r = 0.6 + Math.random() * 1.7;
      g.position.set(x, 0.05, 0);
      g.userData.v.set(Math.cos(a) * r, 2.5 + Math.random() * 4 * forza, Math.sin(a) * r);
      g.scale.setScalar(0.6 + Math.random() * 1.2);
      g.visible = true;
    });
    cerchi.forEach((cerchio, i) => {
      cerchio.position.set(x, 0.17, 0);
      gsap.fromTo(cerchio.scale, { x: 0.2, y: 0.2 }, { x: 1.6 + i * 0.7, y: 1.6 + i * 0.7, duration: 1.3, delay: i * 0.16, ease: "power2.out" });
      gsap.fromTo(cerchio.material, { opacity: 0.9 }, { opacity: 0, duration: 1.3, delay: i * 0.16 });
    });
  }
  return { gocce, spruzzo };
}
