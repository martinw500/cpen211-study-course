# CPEN 211 sources (all in `../study-kit/`)

Prof. Guy Lemieux gave Martin this material with permission to use all of it for this private study guide.

- `text/`: plain-text copies (`pdftotext -layout`) of every PDF below. Grep these, not the PDFs.
- `slides/`: annotated lecture decks, `Week NN LNN ChX.pdf`. `slides-unannotated/`: the textbook PPTX decks as PDF, plus L12A/B, L14B, L16-L21 (Ch7C is L21).
- `transcripts/`: 21 auto-generated Panopto transcripts (`.txt` with timestamps, `.srt`), `INDEX.tsv`. Auto-generated, so flag unclear parts instead of guessing.
- `textbook/`: Harris & Harris, *Digital Design and Computer Architecture, RISC-V Edition* (DDCA, 2022), one PDF per chapter, and `DDCArv_solutions_odd.pdf` (solutions to odd-numbered exercises).
- `labs/`: Lab 1-8 handouts. `lab9-template/`: Lab 9 README and C files. `canvas/`: syllabus, lab and test descriptions, problem sets, module map.
- `references/`: RISC-V ISA summaries, Nios V and DE10-Lite manuals, GDB guide, SystemVerilog/Verilog references (Cummings papers on nonblocking assignments and resets).
- `CPEN211-piazza-posts-with-replies.md`, `piazza-attachments/` (Test 3 sample, Test 5 marking sheet).

## Lectures (date → deck → textbook)

Dates are from `transcripts/INDEX.tsv`. Decks follow in order, so check the opening minutes of a transcript before relying on the pairing.

| # | Date | Deck | Topic |
| --- | --- | --- | --- |
| L01 | Sep 10 | Ch1 | course intro, binary numbers |
| L02 | Sep 15 | Ch1 | number systems, logic gates, transistors |
| L03 | Sep 17 | Ch4A | SystemVerilog for combinational logic |
| L04 | Sep 22 | Ch2A | Boolean equations and algebra |
| L05 | Sep 24 | Ch2B | logic minimization, K-maps, building blocks, timing |
| L06 | Sep 29 | Ch3A | latches and flip-flops |
| L07 | Oct 1 | Ch5A + Ch4B | arithmetic circuits; SystemVerilog structure |
| L08 | Oct 6 | Ch3B | synchronous design, FSMs |
| L09 | Oct 8 | Ch3C + Ch4C | timing; sequential SystemVerilog and FSMs in HDL |
| L10 | Oct 13 | Ch5B | number formats, sequential building blocks |
| L11 | Oct 15 | Ch5C | memories and arrays |
| L12 | Oct 20 | SimpleCPU (L12A/B) | introduction to microcomputers, the stored-program model |
| L13 | Oct 22 | Ch6A | RISC-V architecture: instructions, registers, memory |
| L14 | Oct 27 | Assembly and Devices (L14A/B) | RISC-V assembly, bare-metal programming |
| L15 | Oct 29 | Ch6B | branches, loops, arrays, functions |
| L16 | Nov 3 | C, Memory and Timers | C and memory, memory-mapped devices |
| L17 | Nov 5 | Ch6C | machine language, addressing modes |
| L18 | Nov 12 | Exceptions and Timers | exceptions, interrupts, timers |
| L19 | Nov 17 | Ch7A | single-cycle processor |
| L20 | Nov 19 | Ch7B | multicycle processor |
| L21 | Nov 24 | Ch7C | pipelined processor |

## Official practice

- Problem sets: textbook exercises listed in `canvas/Page_Problem_Set_*.md` (Ch1-Ch7). Odd problems have solutions in `DDCArv_solutions_odd.pdf`. Label them `From DDCA Exercise 2.13` and so on; "Q" numbers are the chapter's interview questions (`From DDCA Question 3.1`).
- Labs 1-11: `labs/` and `canvas/Assignment_Lab_*`. Tests 1-5: the descriptions only (questions not released), plus the Test 3 sample in `piazza-attachments/`.
- Past exams: no past CPEN 211 final is public. `../study-kit/past-exams/` has public exams from Harvey Mudd E85 (textbook co-author's course, no answer keys) and Berkeley EECS 151 (with solutions); links in `lessons/m10-start-1.md`. Label them `From the E85 final, Spring 2023`. Answers on the pages were worked out here and checked by simulation.
- Lecture examples and in-class questions in the slides and transcripts: label `From Lecture 7 (Oct 1)`.
