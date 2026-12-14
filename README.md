# Quiz PPL(A) ENAC

Free, open-source practice tool for the **PPL(A) theory exam** (EASA Part-FCL) as it is run by **ENAC** in Italy. The interface and questions are in Italian.

**Live:** [quiz-ppl-enac.vercel.app](https://quiz-ppl-enac.vercel.app)

![Home page of the quiz](docs/screenshot.png)

## Features

- **Exam simulation:** 120 questions across the 9 subjects, with the official time limit, a per-subject score and the 75% pass mark for each subject.
- **Single-subject test:** 20 questions, with the explanation shown after each answer.
- **Custom test:** you pick the subjects and how many questions you want.
- **Review mistakes:** wrong answers are saved in the browser's `localStorage` (nothing leaves the device) and can be practised again until they are right.
- Answer options are shuffled on every attempt, so you can't learn the position instead of the answer.

## Tech

A static site in plain HTML, CSS and JavaScript. It has no framework, no dependencies and no build step.

| Path | What it contains |
|---|---|
| `index.html` | The three views (home, quiz, results) |
| `app.js` | Test building, the timer, scoring and the mistakes store (~240 lines) |
| `style.css` | Layout and theme |
| `data/*.json` | The question bank, one file per subject, plus `faa.json` |
| `scripts/validate.mjs` | The question-bank checker |
| `.github/workflows/validate.yml` | Runs the checker on every push and pull request |

To run it locally, use any static server:

```bash
npx serve .
```

## Question bank

The bank has **385 questions**. Each question looks like this:

```json
{ "id": "meteorology-001", "q": "Question text", "o": ["A", "B", "C", "D"], "a": 2, "e": "Explanation" }
```

`a` is the zero-based index of the correct option. `s` (the subject) is optional: if it's missing, the subject comes from the file name.

- The questions in the per-subject files are **original**. They were written on the EASA PPL(A) syllabus and checked against the reference material. They are **not** the official questions: the ECQB database is restricted and is not included here.
- `data/faa.json` contains questions from the FAA sample tests (US government works, public domain). They are translated into Italian, and only the topics that also apply under EASA are kept.

### Validation

```bash
node scripts/validate.mjs
```

The checker fails the build when any of these is true:
- the JSON is invalid
- an id is duplicated or missing
- a subject is unknown
- a question doesn't have exactly 4 options, or has an empty or repeated option
- the answer index is out of range
- the explanation is missing
- the same question text appears twice in the bank

## Exam format

The 75% pass mark per subject comes from FCL.025 (Regulation (EU) 1178/2011). The number of questions and the time limits per subject follow the EASA AMC as published by Malta's authority (TM-CAD PEL 32). ENAC doesn't publish these figures, so they are indicative.

## License

- Code: MIT.
- Original questions: CC BY 4.0.
- FAA questions: public domain.

This project is not affiliated with ENAC, EASA or the FAA. It's meant for practice: the official regulations are what count.

Found a mistake in a question? Open an issue or a pull request.
