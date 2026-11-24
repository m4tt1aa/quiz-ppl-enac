# Quiz PPL(A) ENAC

Simulatore gratuito e open source dell'esame teorico **PPL(A)** (EASA Part-FCL) come lo svolge **ENAC** in Italia.

- **Simulazione d'esame**: 120 domande su 9 materie, con timer, risultati per materia e soglia del 75%.
- **Test per materia**: 20 domande con spiegazione dopo ogni risposta.
- **Test personalizzato**: scegli le materie e quante domande.
- **Ripassa gli errori**: le domande sbagliate restano salvate nel browser.

Sito statico: HTML, CSS e JavaScript, senza dipendenze né build. Per provarlo in locale basta un server qualsiasi:

```bash
npx serve .
```

## Le domande

Le domande sono in `data/<materia>.json`:

```json
{ "id": "meteorology-001", "q": "Testo", "o": ["A", "B", "C", "D"], "a": 2, "e": "Spiegazione" }
```

`a` è l'indice (da 0) della risposta giusta. Le opzioni vengono mescolate a ogni test.

- Le domande nei file per materia sono **originali**, scritte sul programma EASA PPL(A). **Non** sono le domande ufficiali: la banca dati ECQB è riservata e non è inclusa.
- `data/faa.json` contiene domande dei test di esempio FAA (opere del governo USA, pubblico dominio), tradotte in italiano e filtrate per gli argomenti validi anche in ambito EASA.

Hai trovato un errore? Apri una issue o una pull request.

## Formato d'esame

La soglia del 75% per materia è in FCL.025 (Reg. UE 1178/2011). Il numero di domande e i tempi per materia seguono le AMC EASA come le pubblica l'autorità di Malta (TM-CAD PEL 32). ENAC non li pubblica, quindi sono indicativi.

## Licenza

Codice: MIT. Domande originali: CC BY 4.0. Domande FAA: pubblico dominio.

Progetto non affiliato a ENAC, EASA o FAA. Serve per esercitarsi: per le regole valide fa fede la normativa ufficiale.
