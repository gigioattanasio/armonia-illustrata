# 🎨🎵 Armonia Illustrata — webapp interattiva

Webapp per comporre musica "seguendo le forme": ogni accordo è una forma
geometrica colorata, la mappa suggerisce gli accordi successivi e disegna il
percorso della progressione. Ogni tocco suona l'accordo, così si verifica
tutto **a orecchio**.

> Nota: il sistema di forme (cerchio = Tonica, quadrato = Sottodominante,
> triangolo = Dominante) è un'interpretazione basata sulla teoria classica
> dell'armonia funzionale, non una copia verificata di un testo specifico —
> vedi "Note di progetto" più sotto.

## Installazione su Mac (autostart)

```bash
git clone https://github.com/gigioattanasio/armonia-illustrata.git
cd armonia-illustrata
bash install.sh
```

Lo script genera il plist launchd (`com.gigio.armonia-illustrata`) con il
percorso reale del checkout — funziona identico su qualunque Mac — lo carica
(avvio al login + riavvio automatico se crasha) e verifica
`http://localhost:8640/health`. Alla fine stampa anche l'indirizzo LAN
(es. `http://192.168.0.x:8640`) per usare l'app da iPad/telefono di casa.

> Se il Mac blocca launchd nella cartella del repo, serve la Full Disk Access
> una tantum: **System Settings → Privacy & Security → Full Disk Access →
> aggiungi Terminal.app**, poi ricarica il servizio (comando stampato dallo
> script). Nel frattempo l'avvio manuale funziona sempre:
> `bash start.sh &`

Per aggiornare dopo modifiche future:

```bash
git pull
curl http://localhost:8640/health   # niente restart: file statici + no-cache
```

Comandi utili:

```bash
curl http://localhost:8640/health                                       # verifica
launchctl unload ~/Library/LaunchAgents/com.gigio.armonia-illustrata.plist  # stop
tail -f logs/armonia-illustrata.stderr.log                              # log
```

## Uso senza installazione

Nessuna dipendenza: doppio click su `index.html` (funziona da `file://`),
oppure `bash start.sh` → http://localhost:8640.

Funziona su desktop, tablet e telefono (touch OK). L'audio parte al primo tocco
(i browser richiedono un gesto dell'utente per attivare il suono).

## Le forme

| Forma | Funzione | Significato |
|-------|----------|-------------|
| 🔵 Cerchio | **Tonica** (I, iii, vi) | Casa, riposo |
| 🟩 Quadrato | **Sottodominante** (IV, ii) | Partenza, movimento |
| 🔺 Triangolo | **Dominante** (V, vii°) | Tensione, vuole tornare a casa |

Il flusso naturale della musica: **Sottodominante → Dominante → Tonica**
(movimento → tensione → riposo).

## Cosa fa

- **Mappa interattiva** dei 7 gradi della tonalità, divisa nelle tre zone
  funzionali. Le forme grandi sono i gradi principali (I, IV, V).
- **Suggerimenti animati**: dopo ogni accordo, le forme che "brillano" sono le
  mosse consigliate (pulsazione forte = mossa forte). Le frecce tratteggiate
  mostrano le direzioni più naturali. Tutte le forme restano comunque
  toccabili in ogni momento: i suggerimenti sono consigli, non vincoli.
- **Ogni tocco suona l'accordo** (Web Audio, synth caldo con basso).
- **Il percorso viene disegnato** sulla mappa con frecce numerate.
- **▶ Ascolta**: riproduce tutta la progressione al tempo scelto, con
  evidenziazione passo-passo (e 🔁 ripetizione in loop).
- **🎲 Sorprendimi**: sceglie la prossima mossa con probabilità pesate — utile
  per il classico "vediamo cosa metto dopo".
- **🧭 Accordi ospiti**: interruttore che rivela una fila di accordi presi in
  prestito da fuori scala (iv, ♭III, ♭VI, ♭VII in maggiore; IV dorico, ♭II
  napoletana, terza di Piccardia, v modale in minore), con suggerimenti e
  spiegazioni proprie.
- **Spiegazioni semplici**: ogni mossa mostra un suggerimento in italiano
  (cadenza d'inganno, ii→V, cadenza plagale…) e le note dell'accordo.
- **12 tonalità × modo maggiore/minore**, settima opzionale sulla Dominante (V7).

## Struttura

```
armonia-illustrata/
├── index.html   # layout + controlli
├── style.css    # stile (forme, animazioni, tema)
├── app.js       # teoria armonica, mappa SVG, suggerimenti, audio
├── serve.py     # micro-server statico con /health e no-cache (porta 8640)
├── start.sh     # avvio manuale
├── install.sh   # installazione launchd one-shot (genera plist + health check)
└── README.md
```

Tutto vanilla JS/CSS/SVG, zero dipendenze esterne, zero rete, zero database.

## Note di progetto

Il sistema di forme/colori qui implementato **non è stato verificato contro
alcun testo specifico** — è un'interpretazione originale basata sulla teoria
classica dell'armonia funzionale (tonica/sottodominante/dominante). Se hai
un riferimento visivo specifico da far combaciare (link, scan, foto di
pagine), condividilo e si può adattare mappa, forme e regole di transizione
per farle corrispondere punto per punto.

## Idee future (sky is the limit ✨)

- Salvataggio/condivisione dei percorsi (URL o localStorage)
- Trasformazione libera della qualità di un accordo (rendere minore un
  grado normalmente maggiore, e viceversa)
- Esporta MIDI della progressione
- Modalità gioco: "indovina la prossima mossa"
- Melodia automatica sopra gli accordi
