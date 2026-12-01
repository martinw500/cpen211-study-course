# CPEN 211 study course

A self-paced course for UBC CPEN 211 (digital logic up to a RISC-V CPU, assembly and C). Each lesson goes one small step at a time: read an idea, then write SystemVerilog or RISC-V code in an editor on the page and press **Check**. Quizzes come between steps. An optional **Ask Claude** panel answers questions about the lesson you're on.

These are unofficial study notes written by a student, not course material from UBC. Labs and exams ban AI, so use this to learn and do graded work on your own.

The site runs on your own computer: the code checks need a simulator (Icarus Verilog for SystemVerilog, RARS for RISC-V), so it can't be a plain website.

## Windows: set up once

1. On GitHub, open **`setup-windows.bat`** in this repo and click the **Download raw file** button (the down-arrow icon at the top right of the file).
2. Double-click the downloaded file.
   - If Windows says **"Windows protected your PC"**, click **More info**, then **Run anyway**.
   - Click **Yes** on each "allow this app to make changes" prompt.
3. Wait about 10 minutes. It installs Git, Python, Java, Icarus Verilog and gcc, then downloads the course into `C:\Users\<you>\cpen211-study-course`.
   - A browser window asks you to **sign in to GitHub** (the repo is private). Sign in, then go back to the black window.
   - At the end it asks whether to install Claude Code for the Ask Claude panel. Press **Y** if you have a Claude Pro or Max plan, otherwise **N**.
4. The course opens in your browser, and a **CPEN 211 course** shortcut appears on your desktop. You can delete the downloaded `setup-windows.bat` now.

If something fails, just run `setup-windows.bat` again: it skips what's already installed.

## Windows: every day

Double-click **CPEN 211 course** on your desktop. A black window opens (that's the server) and the course opens at http://localhost:8211.

- Keep the black window open while you study. Close it when you're done.
- Each start first downloads the newest lessons, so new lessons appear on their own.

**Ask Claude panel (optional):** the first time, open a terminal in the course folder (in File Explorer, open `cpen211-study-course`, type `cmd` in the address bar, press Enter), run `claude`, log in, say yes to trusting the folder, then type `/exit`.

## Mac

1. Install the tools: `brew install icarus-verilog`, a Java runtime (for example `brew install --cask temurin`), and `xcode-select --install` for the C compiler.
2. `git clone https://github.com/martinw500/cpen211-study-course.git`
3. Double-click `start.command` in that folder (if macOS blocks it, right-click it, choose Open, then Open). Or run `python3 app/server.py` and open http://localhost:8211.
4. To get new lessons: `git pull` in that folder.

## How to use it

1. Read a step, then do its practice: write code in the editor and press **Check**, or answer the quiz. A failed check shows what it expected and what your code gave; hints unlock one at a time.
2. Press **Continue** for the next step. Stuck? Press **Ask Claude about this**.
3. Lessons marked "coming" aren't written yet. They appear after the next update.

## Problems

- **"iverilog not found", "Java not found" or "No C compiler found" on a check:** run `setup-windows.bat` again, then restart the course from the desktop shortcut.
- **The page doesn't load:** check the black window is still open. If it shows an error about port 8211, another copy is already running: close every black window and start again.
- **The course didn't update:** in the course folder run `git pull`. If git says your files changed, run `git checkout -- .` and pull again (your progress is stored in the browser, not in these files).
