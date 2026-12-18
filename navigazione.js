const $ = (id) => document.getElementById(id);
const layoutCompatto = matchMedia("(max-width: 860px), (max-aspect-ratio: 1/1)");

// Se una libreria non si carica o manca WebGL, il sito funziona lo stesso senza 3D.
let scena3d = null;
try {
  if (window.THREE && window.gsap) scena3d = creaScena($("scena"));
} catch (errore) {
  console.warn("Scena 3D non disponibile:", errore);
}
if (!scena3d) {
  $("scena").hidden = true;
  document.body.classList.add("senza-3d");
  $("pesca").textContent = "Scopri la nostra idea";
  $("aiuto").hidden = true;
}

// ---------- Navigazione: la pagina mostrata dipende da ciò che segue # nell'indirizzo ----------
const pagine = ["home", "idea", "confronto", "analisi", "quiz"];
const titoli = { home: "titolo-home", idea: "titolo-idea", confronto: "titolo-confronto", analisi: "titolo-analisi", quiz: "testo-domanda" };
let attuale = null;

function mostraPagina() {
  const richiesta = location.hash.slice(1);
  const nuova = pagine.includes(richiesta) ? richiesta : "home";
  if (nuova === attuale) return;
  const primaVolta = attuale === null;
  attuale = nuova;

  pagine.forEach((id) => { $(id).hidden = id !== nuova; });
  document.querySelectorAll(".menu a").forEach((link) => {
    if (link.hash === "#" + nuova) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  $(nuova).scrollTop = 0;
  $("pesca").disabled = false;
  if (scena3d) {
    scena3d.vai(nuova);
    scena3d.smaschera(nuova === "quiz" && !$("risultato").hidden);
    scena3d.pensa(nuova === "idea");
  }
  if (nuova === "quiz" && !$("risultato").hidden) $("profilo").focus({ preventScroll: true });
  else if (!primaVolta) $(titoli[nuova]).focus({ preventScroll: true });

  if (window.gsap && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if (nuova === "idea") {                          // le bolle salgono, poi si apre la nuvola
      gsap.fromTo(".bolla", { scale: 0 }, { scale: 1, duration: 0.3, stagger: 0.15, delay: 0.6, ease: "back.out(2)", clearProps: "transform" });
      gsap.fromTo(".nuvola", { scale: 0, transformOrigin: layoutCompatto.matches ? "55% 0%" : "0% 60%" }, { scale: 1, duration: 0.6, delay: 1, ease: "back.out(1.3)", clearProps: "transform" });
    }
    if (nuova === "confronto") {
      gsap.fromTo(".anonimo", { xPercent: -115 }, { xPercent: 0, duration: 0.7, ease: "power3.out", clearProps: "transform" });
      gsap.fromTo(".cie", { xPercent: 115 }, { xPercent: 0, duration: 0.7, ease: "power3.out", clearProps: "transform" });
    }
  }
}
addEventListener("hashchange", mostraPagina);

function iniziaPesca() {
  if ($("pesca").disabled) return;
  if (!scena3d) { location.hash = "idea"; return; }
  $("pesca").disabled = true;
  scena3d.pesca(() => { location.hash = "idea"; });
}
$("pesca").addEventListener("click", iniziaPesca);
$("scena").addEventListener("click", (evento) => {
  if (scena3d && scena3d.toccaCanna(evento)) iniziaPesca();
});
