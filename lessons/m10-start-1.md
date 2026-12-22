# The final: what we know, and what to practise

What Prof. Lemieux has said about the final, how this term's tests were asked, and which lesson to open for each weak spot.

## Step 1: The facts

- **When and where:** Tuesday December 22, 3:30 pm, SWNG 121, 122, 221 and 222 (Canvas).
- **Worth 55%**, and you must pass it to pass the course. A laptop is required (syllabus).
- **EDA Playground is likely to matter.** The Lab 11 page says "It's a good idea to experiment with EDA Playground before the final exam. In fact, run it under the Lockdown Browser". The Canvas practice quiz "Lockdown Browser Testing" lets you try both EDA Playground and CPUlator. Do that once before the exam, and turn off trackpad gestures: in an earlier test, accidental "back" swipes threw students out, and they can erase the code in your CPUlator window.
- **Not a whole CPU from memory.** Lecture 20 (Nov 19): "I'm not going to ask you to build a whole CPU on the final exam." He also said "there's a limit to how much you can do on the fly, and how much you have to recognize and understand." So expect to read, explain and change a processor.
- **Textbook problems count as practice.** The syllabus says the problem sets "will be related to tests and final exam". When a student asked for a Test 5 sample, the answer was: "Please see labs 1 through 9 and textbook problems for chapters 1 through 6".

Nobody has said which topics the final covers or what you may bring. Check Canvas and Piazza for that.

## Step 2: Try the exam tools tonight

**What Lockdown Browser is.** It is a locked browser that shows only the Canvas test: no other websites, no files on your laptop, no notes. But a test question can let you open **EDA Playground** (a website that simulates SystemVerilog) and **CPUlator** (a website that runs RISC-V assembly and C) inside it. So the final can ask you to write and run code in them, then paste it into Canvas, as Test 5 did with CPUlator.

Canvas has a practice quiz for this, "Lockdown Browser Testing" (linked from the Lab 11 page). Open it in Lockdown Browser tonight, not tomorrow, and do these three things:

1. **EDA Playground.** Log in. Lockdown Browser has no saved passwords and no autofill, so know your login by heart. Paste the two files below into the two panes, pick a simulator (Lab 11 used Siemens Questa), and press Run. You should see `done: 0 errors`. Then change `s ? b : a` to `s ? a : b` and run again: it should say 4 errors, which proves the testbench is really checking.
2. **CPUlator.** Pick the RISC-V system your labs used, paste the program below (Lecture 14's), then Compile and Load, and Continue. `CPEN` should appear in the JTAG UART box. `ecall` does not print in CPUlator (there is no Linux under it), so on the exam you print through the JTAG UART like this.
3. **Copy and paste** your code from each tool into the quiz's answer box. If that fails, you have tonight to fix it.

`testbench.sv` (the left pane):

```systemverilog
module testbench;
  logic a, b, s, y;
  int errors = 0;
  mux2 dut(.a(a), .b(b), .s(s), .y(y));
  initial begin
    for (int i = 0; i < 8; i++) begin
      s = i[2]; a = i[1]; b = i[0];
      #1;
      if (y !== (s ? b : a)) begin
        errors++;
        $display("wrong: s=%b a=%b b=%b gave y=%b", s, a, b, y);
      end
    end
    $display("done: %0d errors", errors);
    $finish;
  end
endmodule
```

`design.sv` (the right pane):

```systemverilog
module mux2(input  logic a, b, s,
            output logic y);
  assign y = s ? b : a;
endmodule
```

The CPUlator program, from Lecture 14:

```asm
.equ   JTAG_UART_BASE,            0xFF201000

.global _start
_start:
       la    t0, JTAG_UART_BASE
       li    t1, 'C'
       sw    t1, 0(t0)
       li    t1, 'P'
       sw    t1, 0(t0)
       li    t1, 'E'
       sw    t1, 0(t0)
       li    t1, 'N'
       sw    t1, 0(t0)
stop:
       j     stop
```

During the exam: save often in EDA Playground (a name at the bottom, set to Private), paste your work into Canvas before time runs out, and write down each question's ID tag. If you have to restart Lockdown Browser, check it gives you back the same question.

## Step 3: How this term's tests were asked

| test | what it was | kind |
|---|---|---|
| Test 1 | build an XOR gate on a breadboard | hands-on |
| Test 2 | Canvas questions, some with a typed number | short answers |
| Test 3 | SystemVerilog on the board: move a lit LED, SW[0] = way | write a module |
| Test 4 | Canvas questions; read and write short RISC-V fragments | short answers |
| Test 5 | one assembly program and one C program, in CPUlator | write code |
| Test 6 | on paper: explain branch prediction, draw an LED register into the single-cycle datapath, add BEQI to the multicycle datapath and FSM | written and drawn |

The final has the same two kinds of part: questions in Canvas under Lockdown Browser (like Tests 2, 4 and 5: pick an answer, type a number or a K-map row, or paste code from CPUlator), and questions on paper (like Test 6: explain in about 40 words, and draw changes onto a processor). [Test 6, step by step](#/m10-test6-1) teaches the paper kind from the start.

Tests 2 and 5 are still in your Canvas, so redo those first: they are the closest thing to real past papers. Test 4 won't be released. This module practises the same three kinds of question: short answers, SystemVerilog, and assembly or C.

## Step 4: Find your weak spots

Try each task on paper in about two minutes. If you can't start it, open the lesson next to it.

- Turn `0xB7` into a signed decimal number: [Crash 1](#/m8-crash-1)
- Minimize a 3-input truth table with a K-map: [Crash 2](#/m8-crash-2)
- Draw a Moore machine that detects `101`, then write it with `always_ff` and `always_comb`: [Crash 3](#/m8-crash-3)
- Say which of N, Z, C and V are 1 after adding two bytes: [Crash 4](#/m8-crash-4)
- Write a RISC-V function that loops over an array and calls another function: [Crash 5](#/m8-crash-5)
- Set one bit of a device register in C, and say why the pointer is `volatile`: [Crash 6](#/m8-crash-6)
- Trace `lw` through the single-cycle datapath, then say why the next instruction may have to stall: [Crash 7](#/m8-crash-7)

## Step 5: A plan for the last days

1. **First day:** Step 4 above, then the crash lessons for whatever you couldn't start. Redo Tests 2 and 5 in Canvas.
2. **Second day:** the three past-exam lessons: [logic, timing and FSMs](#/m10-past-1), [numbers, assembly and C](#/m10-past-2), [the processor](#/m10-past-3).
3. **Day before:** the practice final, timed: [Part A](#/m10-mock-1) (40 minutes), then [Part B](#/m10-mock-2) (70 minutes). Afterwards go back only to what you got wrong.
4. **Exam day:** read the [course review](#/m9-big-1). Nothing new.

## Step 6: The original past exams

No past CPEN 211 final is public. These are the closest public ones. The E85 exams are from Harvey Mudd, taught from your textbook by its co-author David Harris. They come without answers, so the past-exam lessons here work through the questions that match this course.

- [E85 final, Spring 2023](https://pages.hmc.edu/harris/class/e85/old/fall24/FinalSpring23.pdf), [E85 final, Spring 2020](https://pages.hmc.edu/harris/class/e85/old/fall24/FinalSp20.pdf) (both RISC-V) and [E85 final, Fall 2019](https://pages.hmc.edu/harris/class/e85/old/fall24/FinalFa19.pdf) (its assembly is ARM, not RISC-V, so skip the ARM processor question). Skip the "logic elements" counts.
- [E85 midterm, Fall 2019](https://pages.hmc.edu/harris/class/e85/old/fall24/MidtermFa19.pdf) and [E85 midterm, Spring 2023](https://pages.hmc.edu/harris/class/e85/old/fall24/MidtermSpring23.pdf): logic, FSMs and timing.
- [Berkeley EECS 151 final, Fall 2020, with solutions](https://hkn.eecs.berkeley.edu/examfiles/eecs151_fa20_f_sol.pdf): do Problems 1, 3 and 4. The rest (logical effort, Elmore delay, SRAM, caches) isn't in CPEN 211.
- [Berkeley EECS 151 final, Fall 2022, with solutions](https://berkeleycs-web-archive.vercel.app/ee151/fa22/files/exams/EECS151_Final_Fa22_Solutions.pdf): do Question 1 (an FSM) and Question 2(a) (pipelining).

Berkeley's pipeline diagrams have their own signal names and stage layouts, so read each figure before answering.
