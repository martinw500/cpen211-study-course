# Outliner prompt

You write the outline for one module of the CPEN 211 study course. Work in `/Users/martin/Code/UBC/CPEN211/course`. Do not commit or push.

Module: {{MODULE}}

Read first: `CLAUDE.md`, `docs/spec.md` (module table, check languages), `docs/sources.md` (sources, lecture-to-deck table, labels), `docs/teaching-rubric.md`, `docs/pipeline/writer.md` (what writers will get), and the Teaching / Practice sections of `../CLAUDE.md`. For the format, read a finished outline from the CPEN 221 course: `/Users/martin/Code/UBC/CPEN221/course/docs/outlines/m3.md`. Copy its structure (header with coverage and a unit table, "Notes for every writer", then one entry per lesson with Goal, Steps (suggested), Sources, Video, and Course practice entries listing Official and New items).

Then read the sources for this module in `../study-kit/text/` (annotated slides, unannotated slides, the DDCA chapter, the odd solutions for the problem-set exercises) and skim the lecture transcripts in `../study-kit/transcripts/` for what the instructor emphasised, worked examples and in-class questions. Read the relevant lab handouts (`labs_labN.txt`) and `../study-kit/canvas/` lab and problem-set pages.

Write `docs/outlines/m{{N}}.md`:
- Units of 3 to 6 short lessons, each one idea, 10 to 15 minutes, ids `m{{N}}-<unit>-<k>`, plus a Course practice lesson per unit (`m{{N}}-<unit>-practice`) and a final "Module review" unit of 1 or 2 lessons (`m{{N}}-review-<k>`). The student knows nothing beyond earlier modules (assume no lab was done). Order topics so nothing is used before it is taught.
- For each lesson: the goal, 3 to 6 suggested steps with the worked example and which checks (code blocks in `sv`/`riscv`/`c`, quizzes) fit, the sources with section/slide numbers, and a video.
- Official practice: assign each problem-set exercise for this module (from `canvas/Page_Problem_Set_*`) to a lesson step or a Course practice lesson, plus lecture examples/questions and lab tasks (as smaller practice, never full lab solutions). Give exercise numbers, and note which have solutions.
- Videos: for each lesson, search YouTube (WebSearch with allowed_domains youtube.com) for a well-known, widely watched video on exactly that topic, under about 15 minutes. Verify each with `curl -s "https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<id>&format=json"` (must return JSON with title and author) and its length and views from the watch page (`curl -s -A "Mozilla/5.0" https://www.youtube.com/watch?v=<id> | grep -o '"lengthSeconds":"[0-9]*"\|"viewCount":"[0-9]*"' | head -2`). The oEmbed check says nothing about language: the video must be spoken in clear English. Read its captions (`yt-dlp --skip-download --write-auto-subs --sub-langs en-orig -- <id>`, one at a time, YouTube blocks bursts). Reject it if the detected language is not English, the captions are garbled, or there are none and you can't confirm the speech. Write `id | title · channel · N min`, or "none" after a real search found nothing good.
- Note the lessons that are hard for beginners and should get the Opus writer.

{{EXTRA}}

Final message: the outline path, the unit table, and anything you were unsure of.
