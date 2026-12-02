# Learning how the reader reads

Goal (the owner's words): learn from the kinds of questions asked while reading, push those parts of the summary forward, and confirm it helps by watching those questions drop. Learning must be **evidence first** (what you ask) and **verified after** (whether you ask less).

## Evidence
- **Topic and chain labels.** Every answer from the assistant or a highlight chat starts with a hidden line `[[topic: T; follows: F]]`. Claude writes it as part of the answer, so it costs no extra calls. The app strips it, also while streaming, and saves `t` and `r` on the question.
  - **Topics:** why (why they set it up that way: data, training, baselines, metrics) · method · maths · figures · results · prior (earlier work) · limits · terms · meaning (big picture) · other.
  - **Follows** relates the question to the previous one in the same chat: `new` · `same` (asked again in other words) · `repair` (clarify or simplify) · `build` (go deeper). The first question in a chat is always `new`.
- **Chains** are consecutive messages joined by same, repair or build. Two questions on the same topic are still separate chains if the second is `new`. For each answer, the next question on the same paper decides its signal:
  - `new` in the same chat, or any question in another chat → **settled** (the chain's last answer answered you): +1.5
  - `build` → **landed**: +1
  - `repair` or `same` → **missed**: −2
  - nothing after it (closing the app) → **no signal**
- **Ratings:** 👍 +3, 👎 −3, with an optional reason (too long, too vague, missed my point, wrong). Copying an answer, or sharing a chat, marks answers as **kept**: +2.
- The sample paper never counts.

## Learning
- **Papers read** counts only papers read since learning began (`prefs/learn.since`, recorded the first time; or the first labelled question, if that's earlier), plus any older paper with a labelled question on it. Papers already in the notebook don't dilute the rates.
- **A topic is learned** when it has at least 5 questions, across at least 3 papers, at 0.5 or more per paper read, making up at least 15 % of labelled questions. At most 3 topics are active at once, strongest first.
- **Examples:** answers that scored 1.5 or more and weren't disliked, at most one per paper, best first. **Avoid notes** come from 👎 reasons given at least twice.

## Adapting (`learnPlan` at read time, recorded as `bd.adapt = {ts, topics, holdout}`)
- **Summary prompt:** a READER PROFILE block with each learned topic and how often it's asked, a specific instruction for it, the avoid notes, and up to 3 example answers from other papers. Claude is told to match their depth but never their facts, and to keep the JSON shape.
- **Layout:** the learned topics' sections move to right after "The question", with a note: "Arranged for how you read: … first. Why?" (which opens the Notebook panel).
- **Answers** (assistant and highlight chats) get up to 2 liked examples and the avoid notes.

## Verifying
- **Hold-out:** 1 in 5 new papers is read unchanged, with the topics it would have adapted recorded. It can be turned off in the panel.
- **Per topic:** questions per paper on adapted papers, compared with held-out papers (once there are 2 or more), otherwise with papers read before adapting began.
- **Status:**
  - Checking: fewer than 3 adapted papers.
  - **Helping:** the adapted rate is at most 75 % of the comparison rate.
  - **Not helping:** 6 or more adapted papers and the rate is still at least 90 % of the comparison. The topic is then retired automatically, and "Try again" restarts the measurement.
- **Caveat:** questions also drop as you gain expertise. That's why the comparison prefers held-out papers over "before" papers.

## Where it lives
- **Evidence** is on each paper's saved chats, so it syncs and backs up with the notebook.
- **Settings** (topics turned off, hold-out, reset time, retry times) are in `prefs/learn`, also included in Back up / Restore.
- **claude.ai artifact:** everything is under `data/users/<id>/`, which is private to each signed-in person, even from the owner. So every person gets their own profile.
- **Mac:** one notebook, so one profile for whoever signs in.

## Ideas not built yet
- Showing each question's topic label so it can be corrected.
- Time spent on an answer as a weak signal.
- Per-topic examples in answer prompts.
