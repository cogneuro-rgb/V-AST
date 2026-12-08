# V-AST: Vellore Aphasia Screening Task

A bedside aphasia screening task that runs entirely in the web browser. It needs no server, no installation and no internet connection. It is meant to be administered to the patient by a healthcare professional.

## How to use

- **On a computer:** download or clone this folder and open `index.html` in Chrome, Edge or Firefox.
- **Online:** turn on GitHub Pages for this repository (Settings → Pages → Deploy from branch → `main`, `/ (root)`), then open the link it gives you.

The task has five sections:

1. Level of consciousness
2. Comprehension: point to one of four pictures (8 items)
3. Repetition: repeat the word read aloud (4 items)
4. Fluency: describe a village scene for 3 minutes, rated 1 to 4
5. Naming: name the pictured object (8 items)

At the end, the page shows the scores, a suggested impression and the decision table used to reach it. The examiner can edit the impression and must confirm it. Two files then download:

- **PDF report:** participant details, the four scores and the impression
- **CSV:** one row with `Id, Name, Age, Sex, Tested Date, Naming, Repetition, Fluency, Comprehension, Result`

Files are named `Id_Name_Age_Sex_Date`. Nothing is uploaded or stored anywhere; the files exist only where the browser saves them.

## Scoring

| Domain | Items | Score out of 4 | Intact if |
| --- | --- | --- | --- |
| Comprehension | 8 | correct ÷ 2 | 4/4 |
| Repetition | 4 | correct | 3/4 or 4/4 |
| Naming | 8 | correct ÷ 2 | 4/4 (only separates Normal from Nominal) |
| Fluency | examiner rating | 1–4 | 4 = fluent, 3 = partly fluent, 1–2 = non-fluent |

The impression comes from fluency, repetition and comprehension (plus naming for Normal vs Nominal). The full table is shown on the results screen. It is a screening impression; correlate clinically.

## Files

| Path | Contents |
| --- | --- |
| `index.html` | The task |
| `js/vast.js` | Task flow, scoring, and PDF/CSV generation |
| `js/logos.js` | Report logos, embedded so the PDF works when the page is opened from disk |
| `lib/jspdf.umd.min.js` | [jsPDF](https://github.com/parallax/jsPDF) 2.5.2 (MIT licence), used to build the PDF |
| `styles.css` | Page styles |
| `VastImg/` | Test stimuli |
| `btrain.jpg`, `cc-icon.png` | Report logos (source images) |

Christian Medical College, CoPhe Lab, Vellore. Licensed under Creative Commons.
