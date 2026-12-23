# Armonia Illustrata — Handover

**Stato alla data:** 2026-12-23
**Repo:** `gigioattanasio/armonia-illustrata` (standalone, separato da CreatorOS-MISE)
**Verificato in questa sessione:** v1 e v2 servono entrambe senza errori; motore di prossimità v2 controllato a mano (vedi §5).

---

## 1. Obiettivo

Costruire uno strumento web interattivo che ricrei il sistema di composizione
visuale del libro **"Illustrated Harmony"**: accordi disposti geometricamente,
percorso disegnabile tra un accordo e l'altro, ogni mossa suggerita e
suonabile al tocco. Scopo dichiarato: dare a una bambina (figlia dell'autore
del progetto) uno strumento semplice e intuitivo per imparare a comporre
"per orecchio", scoprendo le combinazioni possibili invece di studiarle a
memoria. "Sky is the limit" — building deliberatamente aperto a crescere.

Vincolo operativo: va tenuto come progetto **separato** da CreatorOS (repo
proprio, nessuna dipendenza da DB/API di CreatorOS).

---

## 2. Com'è strutturato il repo

```
armonia-illustrata/
├── index.html, style.css, app.js   # v1 — vedi §3
├── v2/
│   ├── index.html, style.css, app.js   # v2 — vedi §6
├── serve.py       # micro-server statico condiviso (porta 8640, serve sia v1 che v2/*)
├── start.sh       # avvio manuale
├── install.sh     # installazione launchd one-shot su macOS (autostart + health check)
├── README.md      # descrive solo v1 — da aggiornare per menzionare v2 (vedi §8)
└── docs/HANDOVER.md   # questo documento
```

Un solo `serve.py` serve entrambe le versioni: v1 su `/`, v2 su `/v2/`.
Nessuna dipendenza esterna in nessuna delle due — vanilla HTML/CSS/JS + Web
Audio, zero rete, zero build step.

**Deploy sul Mac mini Intel:** `bash install.sh` genera un plist launchd
(`com.gigio.armonia-illustrata`) e lo carica; richiede Full Disk Access per
Terminal.app la prima volta (System Settings → Privacy & Security). In
alternativa, avvio manuale sempre disponibile con `bash start.sh &`.

---

## 3. v1 — cos'è, onestamente

v1 è stata la **prima versione**, scritta **prima** di vedere anche solo una
pagina del libro vero. È una mia interpretazione generica basata sulla
teoria classica dell'armonia funzionale:

- 7 accordi diatonici di una tonalità scelta (maggiore o minore), gradi
  romani (I, ii, iii, IV, V, vi, vii°)
- Forma = **funzione armonica**: cerchio = Tonica, quadrato = Sottodominante,
  triangolo = Dominante
- Tabelle di transizione **scritte a mano** (pesi 1-3, più una frase di
  spiegazione per ogni mossa) — non generate da un algoritmo
- "Accordi ospiti" opzionali: prestiti dal modo parallelo (iv, ♭III, ♭VI,
  ♭VII in maggiore; IV dorico, napoletana, Piccardia, v modale in minore)
- Settima opzionale sulla dominante (V7)

**Limite strutturale principale:** è chiusa dentro una sola tonalità per
volta (cambio tonalità = taglio netto via menu, non un percorso scoperto).
Non ha alcun meccanismo di modulazione fluida.

---

## 4. Il libro vero: come si è scoperto che v1 era un'altra cosa

Dopo aver costruito v1, l'utente ha condiviso **decine di screenshot** delle
pagine reali del libro "Illustrated Harmony" (acquistato in PDF), nell'arco
di molti turni di conversazione, con l'istruzione esplicita di non scrivere
codice finché non avesse finito. Il sistema reale si è rivelato
strutturalmente molto diverso da v1. Di seguito la sintesi di tutto quello
che è stato ricostruito dalle pagine, organizzato per concetto (non per
ordine di lettura).

### 4.1 Layout generativo: cerchio delle quinte, non una tonalità fissa

Non esiste "la tonalità corrente" — l'intero universo cromatico è sempre
visibile. I 12 fondamentali sono disposti in cerchio per quinte: **ogni nodo
successivo in senso orario è la quinta dell'accordo precedente** (C→G→D→A...),
regola generativa, non un layout disegnato a mano. Senso orario = quinte,
antiorario = quarte. Chiavi vicine sul cerchio condividono 6 note su 7
(ottime per modulazioni fluide). Il libro dimostra che **solo due** sistemi
di costruzione per intervallo fisso attraversano tutti e 12 i nodi in un
unico anello: quinte/quarte e il cromatico — ogni altro intervallo (seconde,
terze maggiori, ecc.) si frammenta in cicli più piccoli (dimostrazione
visiva diretta di MCD(intervallo, 12)).

### 4.2 Nomenclatura assoluta

Gli accordi si chiamano con il loro nome assoluto (C, Am, G7, B°...), **non**
con gradi relativi a una tonalità (niente I, V7, vi). Il grafo è sempre lo
stesso; sono i percorsi disegnati sopra a raccontare una progressione.

### 4.3 Forma e colore: qualità dell'accordo, non funzione

Tutte le forme sono **cerchi** (niente quadrati/triangoli). Il colore
codifica la **qualità**: rosa = maggiore, azzurro = minore, viola =
diminuito/dim7, giallo = settima di dominante, verde = aumentato. Per ogni
fondamentale esiste un "ramo" verticale fisso con tutte e 5 le qualità.

### 4.4 Il motore vero: prossimità per note in comune ("Magic Glue")

Questo è il cuore del sistema, e la frase chiave dell'autore: **"I'm not
interested in the concept of 'key' for now."** Dato un accordo di
riferimento, si evidenziano tutti gli altri accordi dell'universo che
condividono almeno una nota con lui, ordinati per: (1) quante note hanno in
comune (3=identico, 2=vicino, 1=meno vicino, 0=nessuna relazione diretta),
poi (2) **quale ruolo** gioca la nota condivisa nell'accordo bersaglio, con
gerarchia dichiaratamente personale dell'autore: **radice > quinta > terza
> settima** ("la quinta è la seconda nota più amichevole di una triade").

**"Magic Glue"** = una nota di melodia tenuta ferma mentre l'armonia sotto
cambia — il principio pratico che rende "vicini" due accordi: se condividono
una nota, quella nota può restare come filo melodico continuo mentre
l'accordo cambia sotto.

Il libro costruisce anche una variante continua di questo stesso principio:
una **scala di colori** (rosso=vicinissimo → bianco=zona tritono → blu
scuro=più lontano in assoluto) che mappa la distanza armonica come gradiente
invece che a livelli discreti.

### 4.5 Funzioni Tonali = lo stesso motore, con raggio d'azione ristretto

Rivelazione importante: Tonica/Sottodominante/Dominante **non sono un
sistema diverso** — sono lo stesso algoritmo di prossimità per note comuni,
applicato solo ai 7 accordi diatonici invece che ai 60 nodi totali:
- **Tonica** = condivide 2 note con l'accordo I
- **Sottodominante** = contiene la 4ª nota della scala
- **Dominante** = contiene **sia** la 4ª che la 7ª (il tritono — "la
  combinazione più carica di tensione")

Un solo primitivo computazionale (note condivise + ruolo) genera: Piramide
(60 nodi), Funzioni Tonali (7 nodi), Magic Glue, heatmap di distanza —
tutti con scope diverso, non quattro sistemi separati.

### 4.6 La Piramide

Albero/grafo (con cicli, non un vero albero) costruito solo su
maggiori/minori per semplicità: un accordo in cima, i 3 che condividono 2
note con lui, poi i 9 che condividono 2 note con quelli. Ogni nodo è anche
potenzialmente la tonica di una chiave intera con 7 accordi propri — un
accordo come Ab può essere letto come tonica di Ab maggiore, III di Fa
minore, IV di Mi♭ maggiore, VI di Do minore: **la funzione non è una
proprietà fissa del nodo**, dipende dal percorso/contesto scelto.

Ricetta di composizione dichiarata: alternare Sottodominante (tensione) →
Dominante (agita) → Tonica (rilassa) — generalizzazione di ii-V-I/IV-V-I,
"applicabile a ogni diagramma del libro".

### 4.7 Dominanti secondarie e catene

Ogni accordo diatonico può ricevere la propria "V7 di se stesso"
(dominante secondaria), generalizzato a tutto l'anello (non solo dentro una
tonalità): G→G7→C→C7→F ecc. **Avvertimento esplicito dell'autore, utile per
l'UX:** *"the longer the path, the more predictable. And the more
predictable, the more boring"* — non proporre mai come default catene
meccaniche troppo lunghe.

Regola generale di "dominantizzazione" di qualsiasi accordo:
- maggiore → aggiungi settima minore (C→C7)
- minore → alza la terza di un semitono, poi aggiungi la settima minore
  (Dm→D→D7)
- diminuito → alza la quinta di un semitono (diventa minore), poi segui gli
  stessi due passi (B°→Bm→B→B7)

Il giro **vi-ii-V-I (6-2-5-1)** è formalizzato come unità di prima classe
ripetuta su ogni chiave, con la variante jazz dove il vi e il ii diventano
le proprie dominanti (Am-Dm-G7-C → A7-D7-G7-C).

### 4.8 Simmetria dei diminuiti — il "portale" rotante

Un accordo di settima diminuita (°7) è perfettamente simmetrico: le sue 4
note sono equidistanti (terze minori). Conseguenza: **B°7 = D°7 = F°7 =
Ab°7 sono letteralmente lo stesso accordo**, solo nomi diversi. Questo
abilita un meccanismo concreto di modulazione a costo quasi zero:
Cmaj7 → B° (VII di Do) → converti in B°7 (sblocca la simmetria) →
**reinterpreta silenziosamente lo stesso suono come F°7** (zero note
cambiate, cambia solo l'etichetta) → togli la settima → F° è il VII di
Gb maggiore → risolvi a Gbmaj7. Modulato di un tritono muovendo
quasi nessuna nota fisica.

Definizioni precise (spesso confuse, qui chiarite): dim/° = solo triade;
half-dim/ø = triade + settima **minore**; dim7/°7 = triade + settima
**diminuita**. Differiscono solo nella settima, mai nella triade.

### 4.9 Simmetria degli aumentati (gemella, a gruppi di 3)

Stessa idea dei diminuiti ma per terze maggiori: C+ = E+ = G#+ sono lo
stesso accordo (3 note equidistanti, gruppi da 3 invece che da 4). Muovendo
una nota di C+ di un semitono in su si ottengono 3 accordi minori diversi
(Am, Fm, Dbm); in giù, 3 maggiori (C, Ab, E) — e questi 6 accordo si
accoppiano esattamente nelle 3 coppie relative (C↔Am, Ab↔Fm, E↔Dbm). Uso
pratico dichiarato: **G7 → G+ → C** come passaggio ornamentale prima della
risoluzione ("sounds beautiful to me").

### 4.10 Bridges — il pivot chord formalizzato

Un accordo isolato non porta abbastanza informazione per sapere in che
chiave sei (un Do da solo potrebbe essere I di Do, V di Fa, IV di Sol).
Questa ambiguità **è** lo strumento di modulazione: suoni nella chiave A,
atterri su un accordo condiviso, e semplicemente continui come se fossi
sempre stato nella chiave B. Layout alternativo proposto dall'autore (di
cui va più fiero): invece di un ramo per chiave, anelli concentrici per
**nome della nota** — tutti i "Do" di ogni chiave nell'anello interno, poi
tutti i "Re", ecc. — rende i bridge visibili a colpo d'occhio.

### 4.11 Sostituzione di tritono (ultimo capitolo teorico)

Due dominanti sono sostituti di tritono se condividono lo stesso tritono
(G7 e Db7 condividono entrambi Si e Fa). Conferma sorprendente: **Do e
Sol♭, tradizionalmente "la coppia di chiavi più lontana possibile", in
realtà non sono affatto distanti** se viste attraverso le dominanti
condivise — ogni coppia di dominanti condivide 2 note, "paradiso per la
Magic Glue". Soluzione geometrica elegante per renderli visivamente vicini:
duplicare il cerchio delle quinte e ruotarlo di 180° (il tritono è
esattamente metà cerchio, quindi ogni accordo si allinea automaticamente
col proprio sostituto).

### 4.12 Capitolo pratico "Sketching"

L'autore chiude il libro teorico (*"I think it's time to wrap up the
book… before it's too late"*) con esempi reali improvvisati, **vincolandosi
deliberatamente a usare solo due diagrammi per volta** — e trova proprio in
quel vincolo la scintilla creativa. Idea di UX direttamente riusabile:
**una modalità "vincolo creativo"** nell'app — scegli solo due
meccanismi/diagrammi e componi solo con quelli.

### 4.13 Domande che l'autore lascia esplicitamente aperte (non risolte nel libro)

Elenco tenuto per onestà — non vanno "risolte" inventando una risposta, sono
spunti di esplorazione lasciati al lettore:
- Come aggiungere diminuiti/aumentati alla catena alternata maggiore-minore
  per terze (neo-Riemanniana)?
- Come semplificare il diagramma con doppie ripetizioni di accordi di
  dominante?
- Dove si rompe la simmetria radiale quando si mettono Do e Sol♭ fianco a
  fianco invece che opposti?
- Come migliorare il layout "Bridges" quando le enarmonie lo rompono
  (Db vs C#7)?
- B o Fa: quale crea più tensione su Do?

### 4.14 Convenzioni visive (tassonomia linee/frecce)

Dal capitolo iniziale "Arrows and Colors", riusata coerentemente in tutto il
libro: linea semplice = relazione generica; freccia monodirezionale =
ordine consigliato; freccia bidirezionale = reversibile; **linea doppia** =
tonalità/accordi **paralleli** (stesso fondamentale, C═Cm); **linea
tratteggiata** = **relativi** (C⋯Am, stesse 7 note); colore = stessa
semantica, usato per ridurre l'affollamento visivo.

---

## 5. v2 — cosa è stato effettivamente implementato

**File:** `v2/index.html`, `v2/app.js`, `v2/style.css`. Fase 1 ("Nucleo")
di un percorso a fasi — vedi §7 per cosa manca.

**Universo:** 36 nodi = 12 fondamentali × 3 qualità (maggiore, minore,
settima di dominante). Diminuiti e aumentati **non ancora inclusi**.

**Layout:** generativo, non tabellato a mano — `FIFTHS_ORDER` genera
l'ordine angolare per quinte, 3 anelli concentrici (dom7 esterno, maggiore
medio, minore interno), colori pink/blue/yellow come da libro.

**Motore di suggerimento — questo è il cambio architetturale vero rispetto
a v1:** nessuna tabella di transizione scritta a mano. Per ogni coppia di
accordi, `sharedInfo()` calcola dinamicamente quante note hanno in comune e
quale ruolo (radice/quinta/terza/settima) gioca la nota condivisa
nell'accordo bersaglio — esattamente l'algoritmo del libro (§4.4), incluso
l'ordine di priorità radice > quinta > terza > settima. `tierOf()` traduce
questo in 3 livelli di evidenziazione (forte/medio/leggero) usati sia per
il bagliore visivo sia per i pesi di "Sorprendimi".

**Verificato in questa sessione** (Playwright headless, nessun errore
console): 36 nodi renderizzati; da Do maggiore risultano 5 accordi "forti"
(Am, Em, Cm — 2 note in comune ciascuno — più C7 e A7, rispettivamente 3 e
2 note in comune); hint testuali generati dinamicamente (non stringhe
scritte a mano); interruttore "mostra le note"; riproduzione del percorso
con loop; annulla/cancella; "Sorprendimi" pesato. Ho controllato i 5
accordi "forti" a mano nota per nota — combaciano esattamente con quanto
calcolato dal motore dal vivo.

**Non ancora portato da v1 a v2:** gli "accordi ospiti" (prestiti modali) di
v1 non hanno un equivalente diretto in v2 — nel sistema del libro,
l'equivalente sarebbe semplicemente aggiungere diminuiti/aumentati
all'universo (§7, Fase 2).

---

## 6. v1 vs v2: differenza nel risultato musicale finale

Sintesi di quanto discusso con l'utente (vedi conversazione per il
dettaglio):

- **Per composizioni semplici dentro una sola tonalità** (pop/folk
  diatonico, cadenze classiche), la differenza è modesta: v1 è già vera
  armonia funzionale, non regole inventate a caso.
- **La differenza diventa grande** su tutto ciò che riguarda uscire dalla
  tonalità di partenza in modo fluido: v1 non ha alcun meccanismo di
  modulazione (solo il cambio di tonalità via menu). Il sistema del libro
  (Bridges, sostituzione di tritono, portali simmetrici di diminuiti/
  aumentati, catene di dominanti) è costruito apposta per questo — gli
  esempi finali del libro (colonna sonora, gypsy jazz) sono il tipo di
  risultato che v1 non potrebbe mai produrre.
- **Anche restando in una sola tonalità**, v2 ha un vocabolario più ricco
  (settime, dominanti secondarie generalizzate) e un motore di suggerimento
  **generativo** invece che una selezione scritta a mano da me — quindi
  anche lì tende a scoprire più mosse valide di quante ne avessi
  pre-autorizzate io in v1.

---

## 7. Cosa manca per allinearsi completamente al libro (fasi future)

Dal messaggio di commit di v2 (fonte primaria per questa lista — non esiste
ancora un documento di roadmap esteso, e questo è uno dei motivi per cui
serviva questo handover):

- **Qualità diminuita e aumentata** nell'universo di accordi (60 nodi
  invece di 36), con le rispettive simmetrie (§4.8, §4.9) come meccanismi
  di "portale" navigabili nell'interfaccia
- **Funzioni Tonali** come vista/filtro esplicito (scope ristretto ai 7
  diatonici, §4.5) — probabilmente un toggle sopra lo stesso motore, non un
  sistema separato
- **Bridges** come layout alternativo (anelli per nome di nota invece che
  per chiave, §4.10)
- **Sostituzione di tritono** come relazione esplicita tra le settime di
  dominante (§4.11), incluso il trucco visivo della rotazione di 180°
- Possibile **modalità "vincolo creativo"** ispirata al capitolo
  "Sketching" (§4.12): scegliere 2 meccanismi/viste e comporre solo con
  quelli

Nessuna di queste fasi ha ancora un design scritto in dettaglio — solo
quanto riassunto in questo documento dalle pagine del libro. Prima di
implementare qualunque fase, va rifatto il passaggio "proposta di design in
chat → conferma dell'utente" che ha preceduto la Fase 1.

---

## 8. Cose da sistemare, non urgenti

- `README.md` descrive solo v1 — non menziona ancora v2 né questo documento.
- Nessun test automatizzato persistente nel repo (solo smoke test manuali
  Playwright eseguiti nelle sessioni di sviluppo, non salvati).
- Il branch `claude/illustrated-harmony-webapp-914kz0` su `CreatorOS-MISE`
  (dove viveva una versione precedente, pre-estrazione in repo separato) è
  ancora presente su GitHub — mai eliminato per un limite di permessi di
  questa sessione (push --delete rifiutato con 403). Pulizia cosmetica,
  nessun rischio: il codice vive ormai solo qui.
