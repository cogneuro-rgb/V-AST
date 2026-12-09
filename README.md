<p align="center"><img src="cophe-logo.jpg" alt="CoPhE Lab logo" width="120" /></p>

# V-AST: Vellore Aphasia Screening Task

## ▶ Run it online: **https://cogneuro-rgb.github.io/V-AST/**

Open the link in Chrome, Edge or Firefox and the task starts straight away. There is nothing to download, fork or install.

A bedside aphasia screening task that runs entirely in the web browser. It is meant to be administered to the patient by a healthcare professional. 📘 Full instructions: [V-AST User Manual (PDF)](V-AST_User_Manual.pdf)

## How to use

- **Online (quickest):** open **https://cogneuro-rgb.github.io/V-AST/**. You need an internet connection only to load the page.
- **Offline:** click **Code → Download ZIP** on this page, unzip it and open `index.html`. It then works with no internet connection, which helps where the connection is unreliable.

Tip: bookmark the link, or on a tablet use the browser's **Add to Home screen** option, so V-AST opens like an app.

The task has five sections:

1. Level of consciousness
2. Comprehension: point to one of four pictures (8 items)
3. Repetition: repeat the word read aloud (4 items)
4. Fluency: describe a village scene for 3 minutes, rated 1 to 4
5. Naming: name the pictured object (8 items)

At the end, the page shows the scores, a suggested impression and the decision table used to reach it. The examiner can edit the impression and must confirm it. Two files then download:

- **PDF report:** participant details, the four scores and the impression
- **CSV:** one row with `Id, Name, Age, Sex, Tested Date, Naming, Repetition, Fluency, Comprehension, Result`

Files are named `Id_Name_Age_Sex_Date`.

**Privacy:** this works the same online and offline. Patient details and results never leave the device: nothing is uploaded or stored anywhere, and the files exist only where the browser saves them.

## Scoring

| Domain | Items | Score out of 4 | Intact if |
| --- | --- | --- | --- |
| Comprehension | 8 | correct ÷ 2 | 4/4 |
| Repetition | 4 | correct | 3/4 or 4/4 |
| Naming | 8 | correct ÷ 2 | 4/4 (only separates Normal from Nominal) |
| Fluency | examiner rating | 1–4 | 4 = fluent, 3 = partly fluent, 1–2 = non-fluent |

The impression comes from fluency, repetition and comprehension, with naming used only to separate Normal from Nominal. The full table is shown on the results screen and in the [user manual](V-AST_User_Manual.pdf). It is a screening impression; correlate clinically.

## Files

| Path | Contents |
| --- | --- |
| `index.html` | The task |
| `js/vast.js` | Task flow, scoring, and PDF/CSV generation |
| `js/logos.js` | Report logos, embedded so the PDF also works when the page is opened from disk |
| `lib/jspdf.umd.min.js` | [jsPDF](https://github.com/parallax/jsPDF) 2.5.2 (MIT licence), used to build the PDF |
| `styles.css` | Page styles |
| `VastImg/` | Test stimuli |
| `cophe-logo.jpg`, `cc-icon.png` | Logos used in the report and this README |
| `V-AST_User_Manual.pdf` | User manual: administration, scoring, interpretation and adapting to new languages |

Changes committed to the `main` branch appear at the online link within a few minutes.

Christian Medical College, CoPhE Lab, Vellore. Licensed under Creative Commons.
