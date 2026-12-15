# La pipeline

Il file è `.github/workflows/pages.yml`. A ogni push su `main` controlla il sito e, se va tutto bene, lo pubblica.

```text
push su main -> checkout -> segnaposto? -> HTML valido? -> data e versione -> archivio -> pubblicazione
                               |               |
                               +--- errore ----+---> il sito NON viene pubblicato
```

Rispetto alla sola pubblicazione abbiamo aggiunto tre passaggi: il 2, il 3 e il 4.

## Come fa un controllo a bloccare tutto

Ogni comando, quando finisce, restituisce un **codice di uscita**: 0 vuol dire successo, un altro numero vuol dire errore. Se uno step finisce con un errore, Actions segna il job come fallito e salta gli step successivi. La pubblicazione è l'ultimo step, quindi non parte. Online resta la versione precedente.

## Passaggio 2: testo segnaposto

```bash
if grep -rnw -e "Lorem ipsum" -e "TODO" --include="*.html" .; then
  echo "Trovato testo segnaposto: correggilo prima di pubblicare"
  exit 1
fi
```

| Pezzo | Cosa fa |
| --- | --- |
| `grep` | Cerca un testo dentro i file |
| `-r` | Cerca anche nelle sottocartelle |
| `-n` | Stampa il numero di riga |
| `-w` | Cerca solo parole intere. Senza, la parola "METODO" scritta in maiuscolo farebbe scattare il controllo, perché contiene "TODO" |
| `-e "..."` | Un testo da cercare. Basta trovarne uno |
| `--include="*.html"` | Guarda solo i file HTML |
| `exit 1` | Fa fallire lo step |

`grep` restituisce 0 quando *trova* il testo. Per noi trovarlo è un problema, quindi usiamo `if` per trasformare quel successo in un errore.

**Perché l'abbiamo scelto:** pubblicare una pagina incompleta è un errore facile da fare e facile da evitare.

## Passaggio 3: validazione dell'HTML

```bash
npx --yes html-validate@9.7.2 index.html
```

| Pezzo | Cosa fa |
| --- | --- |
| `npx` | Scarica ed esegue un programma Node.js senza installarlo nel progetto |
| `--yes` | Risponde sì alla richiesta di conferma, perché sulla macchina virtuale non c'è nessuno che possa premere un tasto |
| `@9.7.2` | Blocca la versione: il controllo si comporta allo stesso modo anche tra un mese |
| `index.html` | Il file da controllare |

Se trova errori, per esempio un tag non chiuso, il programma restituisce un codice diverso da 0 e lo step fallisce.

**Perché l'abbiamo scelto:** i browser nascondono gli errori HTML cercando di correggerli da soli. Segnala anche alcuni problemi di accessibilità.

## Passaggio 4: data e versione

```bash
DATA=$(TZ=Europe/Rome date +%d-%m-%Y)
COMMIT=$(git rev-parse --short HEAD)
sed -i -e "s/__DATA__/$DATA/" -e "s/__COMMIT__/$COMMIT/" index.html
```

| Pezzo | Cosa fa |
| --- | --- |
| `$( ... )` | Esegue il comando e ne usa il risultato |
| `TZ=Europe/Rome` | Usa l'ora italiana, perché le macchine di GitHub usano l'ora UTC |
| `git rev-parse --short HEAD` | Restituisce il codice breve dell'ultimo commit |
| `sed -i` | Modifica il file direttamente |
| `s/__DATA__/$DATA/` | Sostituisce il primo testo con il secondo |

La modifica avviene solo sulla macchina virtuale: nel repository restano `__DATA__` e `__COMMIT__`. Il risultato si legge in fondo all'ultima schermata del quiz. Aprendo il file sul proprio computer si vedono ancora i segnaposto, ed è normale.

**Perché l'abbiamo scelto:** si capisce subito quale versione è online.

## Gli altri passaggi

| Passaggio | Cosa fa |
| --- | --- |
| 1. `actions/checkout` | Copia il repository sulla macchina virtuale |
| 5. `upload-pages-artifact` | Mette i file del sito in un archivio |
| 6. `deploy-pages` | Pubblica l'archivio su GitHub Pages |

## Come provare che il blocco funziona

1. Scrivere `TODO` in un paragrafo di `index.html` e fare push.
2. Nella scheda **Actions** il job diventa rosso e il log mostra la riga.
3. Togliere la parola e rifare push: il sito si pubblica.

## Come pubblicarlo

1. Creare su GitHub un repository **pubblico** e **vuoto** chiamato `identita-digitale`.
2. Nel repository aprire **Settings**, poi **Pages**, e alla voce **Source** scegliere **GitHub Actions**. Va fatto prima del push, altrimenti la pubblicazione fallisce.
3. Aprire il terminale dentro la cartella del progetto ed eseguire:

```bash
git init
git add .
git commit -m "Prima versione del sito Identità Digitale"
git branch -M main
git remote add origin https://github.com/PeritoAlborghetti/identita-digitale.git
git push -u origin main
```

4. Nella scheda **Actions** aspettare la spunta verde. Il sito è su `https://peritoalborghetti.github.io/identita-digitale/`.

Per le modifiche successive:

```bash
git add .
git commit -m "Descrizione della modifica"
git push
```

La cartella `.github` può essere nascosta nel gestore dei file. Se si caricano i file dal sito di GitHub, controllare che ci sia anche lei: senza, la pipeline non parte.

## Il file completo

```yaml
name: Controlla e pubblica su GitHub Pages

# Quando parte: a ogni push sul branch main
on:
  push:
    branches: [main]

# Cosa può fare il workflow
permissions:
  contents: read   # leggere i file del repository
  pages: write     # pubblicare su GitHub Pages
  id-token: write  # dimostrare a Pages che il deploy arriva da questo repository

jobs:
  deploy:
    runs-on: ubuntu-latest   # una macchina virtuale nuova, fornita da GitHub
    environment:             # Pages richiede di pubblicare in questo ambiente
      name: github-pages
    steps:
      # 1. Copia i file del repository sulla macchina virtuale
      - uses: actions/checkout@v4

      # 2. CONTROLLO: si ferma se nell'HTML è rimasto testo segnaposto
      - name: Cerca testo segnaposto
        run: |
          if grep -rnw -e "Lorem ipsum" -e "TODO" --include="*.html" .; then
            echo "Trovato testo segnaposto: correggilo prima di pubblicare"
            exit 1
          fi

      # 3. CONTROLLO: si ferma se l'HTML contiene errori
      - name: Valida l'HTML
        run: npx --yes html-validate@9.7.2 index.html

      # 4. MIGLIORAMENTO: scrive nel sito la data e il codice del commit
      - name: Scrivi data e versione
        run: |
          DATA=$(TZ=Europe/Rome date +%d-%m-%Y)
          COMMIT=$(git rev-parse --short HEAD)
          sed -i -e "s/__DATA__/$DATA/" -e "s/__COMMIT__/$COMMIT/" index.html

      # 5. Impacchetta la cartella del sito in un archivio per Pages
      - uses: actions/upload-pages-artifact@v3
        with:
          path: .

      # 6. Pubblica l'archivio su GitHub Pages
      - uses: actions/deploy-pages@v4
```
