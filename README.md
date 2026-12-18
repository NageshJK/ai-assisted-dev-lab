# AI-Assisted Software Development Lab

Resources for a 2-day skill lab (18-19 December 2026) for 3rd-semester B.Tech Computer Science students.

## Layout

```
docs/
  session-plan.md           Two-day plan, timings, changes from the syllabus
  hallucination-types.md    Hallucination categories for the game
survey/
  questions.md              Class survey (Google Form) and level plan
csv-parser/
  index.html                Interactive dashboard for the class survey
day1/
  01-copy-paste-relay/      Chatbot vs in-editor assistant opening demo
    FACILITATOR.md          Facilitation notes
    project/                Starter project
    solution/               Completed solution
```

## Requirements
Python 3.9 or newer. No extra packages for the relay project.

## Class survey dashboard

The dashboard reads `csv-parser/Class survey.csv` and summarizes the eight
survey questions. Filter by section, search anonymous responses, download
summary or matching-response CSVs, and switch between light and dark themes.
From the repository root, start a local web server:

```powershell
python -m http.server 8000 --directory csv-parser
```

Then open <http://localhost:8000>. The dashboard uses the CSV in place, so it
updates when the survey export is replaced. A local server is needed because
browsers block `fetch()` requests from pages opened directly as files.
