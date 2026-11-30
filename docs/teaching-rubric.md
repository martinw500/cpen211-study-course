# Teaching rubric

Every lesson is scored 1 to 5 on each of the nine criteria. A lesson ships only when every criterion is 4 or higher. The reader is a beginner who has done only the earlier lessons and wants to learn by writing code, CodeHS / Khan Academy style.

Scale: 5 = excellent, 4 = good enough to ship, 2 = clearly weak, 1 = broken. A 3 means "needs fixing"; fix it before shipping.

## 1. One idea per lesson

- 5: The lesson is nameable in one short phrase ("starting a thread"). Every step serves it. Nothing else is taught.
- 4: One main idea; at most one small side idea that the main one needs.
- 2: Two or three ideas packed in. The title needs "and".

## 2. Steps are small, nothing used before it is taught

- 5: Each step adds one small piece, 100 to 250 words of prose before its practice. Every term, method or syntax element appears only after it was explained here or in an earlier lesson (check the outline's order).
- 4: Steps are short. Any earlier-lesson idea used is recalled in a sentence.
- 2: Steps run long, or a step uses a word, API or concept nobody taught yet.

## 3. A worked example comes before each practice item

- 5: Before every check the student has seen a small example of the same shape, with the key line pointed out. The practice is a small variation, not a leap.
- 4: Every check has a matching example, though a few leaps are slightly big.
- 2: Practice asks for something the examples never showed.

## 4. Practice follows each step; coding is at least half the checks

- 5: Every step has at least 2 checks, mostly code written on the page. Lesson has at least 2 code blocks, at least 1 quiz, and code is at least half of all checks. The last step is a "Put it together" coding task.
- 4: Every step has practice, most steps have 2 or more checks; coding is at least half.
- 2: Steps with no practice, or mostly quizzes.

## 5. Plain language for a beginner

- 5: Short sentences, everyday words, each term defined the first time it appears. Analogies only where they are accurate.
- 4: Readable cold. A few terms could be defined a little earlier.
- 2: Jargon, long sentences, or textbook phrasing.

## 6. Feedback: every wrong path gets a useful hint or reason

- 5: Code blocks have hints ordered from nudge to near-answer, and check messages that say what was expected. Each plausible wrong quiz option has a `::` reason. Typed answers have `hint:` lines. Explanations teach, not just state the answer.
- 4: Most wrong paths covered; hints are specific.
- 2: Generic hints ("try again"), missing `::` reasons, explanations that only repeat the answer.

## 7. Checks test understanding, not trivia or tricks

- 5: Each check tests the idea just taught, in a way that fails if the student misunderstood. No gotcha wording, no memorised minutiae, no questions answerable by guessing from the options.
- 4: Checks fit the taught idea; one may lean toward recall.
- 2: Trivia, tricks, or checks that pass without understanding.

## 8. Correct, and consistent with how CPEN 211 teaches it

- 5: Every claim and code example is right, uses the course's terms and conventions, and matches the course material in `../study-kit/`. Official questions are labelled (`From DDCA Exercise 2.13`, `From Lab 6`, `From Lecture 7 (Oct 1)`) and explained.
- 4: Correct; small naming differences from the course.
- 2: A wrong or misleading statement, or contradicts the course.

## 9. Length: about 10 to 15 minutes, no wall of text

- 5: Roughly 10 to 15 minutes of work. No stretch of prose longer than a short paragraph without code or a check.
- 4: Within 8 to 18 minutes; slightly heavy in one spot.
- 2: Under 5 or over 25 minutes, or long blocks of prose.

## Not scored here (the validator checks these)

Block syntax, solutions pass, starters fail (unless `starter: passes`), every quiz has an explanation, videos embed. Run `python3 tools/validate.py <ids>`.
