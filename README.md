# CPEN 211 study course

A self-paced course for UBC CPEN 211 (digital logic up to a RISC-V CPU, assembly and C). Each lesson goes one small step at a time: read an idea, then write SystemVerilog or RISC-V code in an editor on the page and press **Check**. Quizzes come between steps. An **Ask** panel helps with questions about the lesson you're on.

These are unofficial study notes written by a student, not course material from UBC. Labs and exams ban AI, so use this to learn and do graded work on your own.

The site runs on your own computer: the code checks need a simulator (Icarus Verilog for SystemVerilog, RARS for RISC-V), so it can't be a plain website.

## Windows: set up once

1. On GitHub, open **`setup-windows.bat`** in this repo and click the **Download raw file** button (the down-arrow icon at the top right of the file).
2. Double-click the downloaded file.
   - If Windows says **"Windows protected your PC"**, click **More info**, then **Run anyway**.
   - Click **Yes** on each "allow this app to make changes" prompt.
3. Wait about 10 minutes. It installs Git, Python, Java, Icarus Verilog and gcc, then downloads the course into `C:\Users\<you>\cpen211-study-course`.
4. The course opens in your browser, and a **CPEN 211 course** shortcut appears on your desktop. You can delete the downloaded `setup-windows.bat` now.

If something fails, just run `setup-windows.bat` again: it skips what's already installed.

Already have Git, Python 3.9+, Java (any version, 8 or newer) or gcc? The script keeps them. An Icarus Verilog older than version 13 is replaced, because the checks use SystemVerilog it doesn't support.

## Windows: every day

Double-click **CPEN 211 course** on your desktop. A black window opens (that's the server) and the course opens at http://localhost:8211.

- Keep the black window open while you study. Close it when you're done.
- Each start first downloads the newest lessons, so new lessons appear on their own.

**The Ask panel** works with any AI. If Claude Code isn't installed, its button reads **Ask an AI** and copies your question, with the lesson it's about, for you to paste into ChatGPT, Gemini, Claude.ai or any other chat. If Claude Code is installed and logged in, it reads **Ask Claude** and answers right in the panel.

To use Claude Code (needs a Claude Pro or Max plan): install it with `winget install Anthropic.ClaudeCode` (Windows) or `curl -fsSL https://claude.ai/install.sh | bash` (Mac). Then open a terminal in the course folder (on Windows: in File Explorer, open `cpen211-study-course`, type `cmd` in the address bar, press Enter), run `claude`, log in, say yes to trusting the folder, type `/exit`, and restart the course.

## Mac

1. Install the tools in Terminal:
   - `xcode-select --install` (Git, Python 3 and the C compiler; if it says they're already installed, carry on)
   - Homebrew, if `brew --version` says command not found: `/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"`, then run the two lines it prints under "Next steps"
   - `brew install icarus-verilog` (if you already have it, `brew upgrade icarus-verilog`: the checks need version 13 or newer)
   - `brew install --cask temurin` (skip this if `java -version` already shows a version)
2. `git clone https://github.com/martinw500/cpen211-study-course.git`
3. Double-click `start.command` in that folder (if macOS blocks it, right-click it, choose Open, then Open). Or run `python3 app/server.py` and open http://localhost:8211.
4. To get new lessons: `git pull` in that folder.

## How to use it

1. Read a step, then do its practice: write code in the editor and press **Check**, or answer the quiz. A failed check shows what it expected and what your code gave; hints unlock one at a time.
2. Press **Continue** for the next step. Stuck? Press **Ask Claude about this** (or **Ask AI about this**).
3. Lessons marked "coming" aren't written yet. They appear after the next update.

- **Reference** (a tab on the right edge): a cheat sheet of number facts, SystemVerilog, RISC-V instructions, C, DE10-Lite device addresses and interrupts. Type in its box to filter it, e.g. `addi` or `mcause`.
- **Layout:** **Ask Claude** and **Reference** open beside the lesson, alone or side by side, and the lesson moves over to make room. Drag a panel's left edge to make it wider or narrower (double-click the edge to reset). The **‹** button next to the course name, or the `[` key, hides the lesson list; **☰ Lessons** brings it back. Modules and units fold up on their own and stay the way you left them. `/` jumps to search, and a lesson reopens where you left it. The steps of the lesson you're on are listed under it in the sidebar; click one to jump to it. Text boxes grow as you type, and code blocks have a **Copy** button (hover over them). **History** in the Ask panel lists your past chats (kept in this browser); click one to pick it up where you left off. In a code editor, **Cmd+Enter** (Ctrl+Enter on Windows) runs Check or the quick tests, and Tab / Shift+Tab indent the lines you selected.

- `PROGRESS.md` and `../CLAUDE.md`: where the tutor writes down ideas you keep missing and how you learn. They stay on your computer (not in git). The Ask panel can change these two files and nothing else.

## Problems

- **"iverilog not found", "Java not found" or "No C compiler found" on a check:** run `setup-windows.bat` again, then restart the course from the desktop shortcut.
- **The page doesn't load:** check the black window is still open. If it shows an error about port 8211, another copy is already running: close every black window and start again.
- **The course didn't update:** in the course folder run `git pull`. If git says your files changed, run `git checkout -- .` and pull again (your progress is stored in the browser, not in these files).
