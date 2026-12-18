// ---------- Quiz ----------
// "giusta" è la posizione della risposta corretta (si conta da 0).
// Le ultime due domande sono opinioni: ogni risposta vale per un profilo.
const domande = [
  {
    tipo: "Come funziona",
    testo: "Con la nostra proposta, cosa vedono di te gli altri utenti?",
    risposte: ["Nome, cognome e foto della CIE", "Solo il nickname che hai scelto", "Il nickname e la tua data di nascita"],
    giusta: 1,
    perche: "In pubblico resta solo il nickname. La CIE serve una volta, al momento dell'iscrizione."
  },
  {
    tipo: "Come funziona",
    testo: "Quando si può scoprire chi c'è dietro un nickname?",
    risposte: ["Quando un altro utente lo chiede al social", "Quando un post riceve molte critiche", "Quando si indaga su un reato e lo chiede l'autorità giudiziaria"],
    giusta: 2,
    perche: "Un commento antipatico non basta. Ci vuole un'indagine, e la Polizia Postale lavora con l'autorità giudiziaria."
  },
  {
    tipo: "Un problema",
    testo: "Qual è il pericolo più grande di un archivio che collega nickname e nomi veri?",
    risposte: ["Se viene rubato, molte persone perdono la privacy insieme", "Occupa troppo spazio sui server", "Costringe tutti a cambiare nickname ogni anno"],
    giusta: 0,
    perche: "Si chiama data breach. Più dati stanno nello stesso posto, più quel posto va protetto."
  },
  {
    tipo: "Un problema",
    testo: "Chi rischia di più se l'anonimato completo sparisce?",
    risposte: ["Chi pubblica ricette di cucina", "Chi denuncia illeciti o fa attivismo in situazioni pericolose", "Chi usa i social solo per guardare video"],
    giusta: 1,
    perche: "Per queste persone essere riconosciute può voler dire ritorsioni. Una legge seria dovrebbe prevedere tutele apposta."
  },
  {
    tipo: "Un vantaggio",
    testo: "Cosa cambierebbe per i più piccoli con la verifica tramite CIE?",
    risposte: ["Potrebbero iscriversi a qualsiasi età", "Non vedrebbero più nessuna pubblicità", "L'età sarebbe controllata e non solo dichiarata"],
    giusta: 2,
    perche: "In Italia puoi dare da solo il consenso all'uso dei tuoi dati online dai 14 anni. Prima serve quello di un genitore."
  },
  {
    tipo: "Un vantaggio",
    testo: "Perché ci sarebbero meno bot e profili falsi?",
    risposte: ["Perché ogni iscrizione richiede il documento di una persona vera", "Perché i bot non sanno scegliere un nickname", "Perché i social diventerebbero a pagamento"],
    giusta: 0,
    perche: "Creare profili in serie diventa molto più difficile. Impossibile no: resta il rischio di documenti rubati o prestati."
  },
  {
    tipo: "La tua opinione, nessuna risposta è sbagliata",
    testo: "Un social ti chiede la CIE per iscriverti. Cosa fai?",
    risposte: ["Mi iscrivo: mi sento più al sicuro", "Prima leggo chi conserva i dati e per quanto tempo", "Rinuncio: non voglio collegare il mio nome al profilo"],
    profili: ["sicurezza", "equilibrio", "privacy"]
  },
  {
    tipo: "La tua opinione, nessuna risposta è sbagliata",
    testo: "Che cosa ti preoccupa di più online?",
    risposte: ["Che qualcuno sappia troppe cose di me", "Bulli e truffatori che la fanno franca", "Tutte e due le cose allo stesso modo"],
    profili: ["privacy", "sicurezza", "equilibrio"]
  }
];
const profili = {
  privacy: ["Difensore della Privacy", "Per te i dati personali vengono prima di tutto. Continua a chiedere chi li conserva e perché, e ricordati che anche le vittime di un reato online hanno bisogno di protezione."],
  sicurezza: ["Paladino della Sicurezza", "Per te chi fa del male online deve risponderne. Continua a difendere chi è in difficoltà, e ricordati che più controlli vogliono anche più garanzie."],
  equilibrio: ["Equilibrista Digitale", "Cerchi una via di mezzo tra sicurezza e privacy. È la posizione più scomoda, perché obbliga a guardare sempre tutti e due i lati."]
};
let numero = 0, esiti = [], voti = [];

function disegnaAvanzamento() {
  $("avanzamento").replaceChildren(...domande.map((_, i) => {
    const tacca = document.createElement("span");
    if (esiti[i]) tacca.className = esiti[i];
    else if (i === numero) tacca.className = "ora";
    return tacca;
  }));
}

function mostraDomanda() {
  const d = domande[numero];
  $("domanda").hidden = false;
  $("risultato").hidden = true;
  $("tipo").textContent = "Domanda " + (numero + 1) + " di " + domande.length + ". " + d.tipo;
  $("testo-domanda").textContent = d.testo;
  $("spiegazione").replaceChildren();
  $("prossima").hidden = true;
  $("prossima").textContent = numero === domande.length - 1 ? "Scopri il tuo profilo" : "Prossima domanda";
  $("risposte").replaceChildren(...d.risposte.map((testo, i) => {
    const bottone = document.createElement("button");
    bottone.type = "button";
    bottone.className = "risposta";
    const casella = document.createElement("span");
    casella.className = "casella";
    casella.setAttribute("aria-hidden", "true");
    bottone.append(casella, testo);
    bottone.addEventListener("click", () => rispondi(i));
    return bottone;
  }));
  disegnaAvanzamento();
}

function rispondi(scelta) {
  const d = domande[numero];
  const bottoni = [...$("risposte").children];
  bottoni.forEach((b) => { b.disabled = true; });
  bottoni[scelta].firstChild.textContent = "✕";      // la crocetta

  const titolo = document.createElement("strong");
  if (d.profili) {
    voti.push(d.profili[scelta]);
    esiti[numero] = "opinione";
    bottoni[scelta].classList.add("scelta");
    titolo.textContent = "Risposta registrata.";
    $("spiegazione").replaceChildren(titolo, "Conta per il tuo profilo finale, non per il punteggio.");
  } else {
    const giusto = scelta === d.giusta;
    esiti[numero] = giusto ? "giusta" : "sbagliata";
    bottoni[d.giusta].classList.add("giusta");
    if (!giusto) bottoni[scelta].classList.add("sbagliata");
    titolo.textContent = giusto ? "Giusto!" : "No, la risposta giusta è: " + d.risposte[d.giusta] + ".";
    $("spiegazione").replaceChildren(titolo, d.perche);
    if (scena3d) scena3d.reagisci(giusto);
  }
  disegnaAvanzamento();
  $("prossima").hidden = false;
  $("prossima").focus();
}

function mostraRisultato() {
  const giuste = esiti.filter((e) => e === "giusta").length;
  const totale = domande.filter((d) => !d.profili).length;
  // Se le due opinioni coincidono vince quel profilo, altrimenti sei un equilibrista.
  // Una risposta "di mezzo" non cancella però una preferenza netta.
  const nette = voti.filter((v) => v !== "equilibrio");
  const chiave = nette.length > 0 && nette.every((v) => v === nette[0]) ? nette[0] : "equilibrio";
  $("punti").textContent = "Risposte giuste: " + giuste + " su " + totale + ". Il tuo profilo è";
  $("profilo").textContent = profili[chiave][0];
  $("descrizione").textContent = profili[chiave][1];
  $("domanda").hidden = true;
  $("risultato").hidden = false;
  $("quiz").scrollTop = 0;
  $("profilo").focus({ preventScroll: true });
  if (scena3d) { scena3d.reagisci(true); scena3d.smaschera(true); }
}

$("prossima").addEventListener("click", () => {
  numero++;
  if (numero === domande.length) { mostraRisultato(); return; }
  mostraDomanda();
  $("quiz").scrollTop = 0;
  $("testo-domanda").focus({ preventScroll: true });
});
$("ricomincia").addEventListener("click", () => {
  numero = 0; esiti = []; voti = [];
  if (scena3d) scena3d.smaschera(false);
  mostraDomanda();
  $("testo-domanda").focus({ preventScroll: true });
});

mostraDomanda();
mostraPagina();
