# 🌱 Bloom: study timer & streaks

**A Pomodoro study timer with a to-do list, daily streaks, and a plant that grows as you study.**

Built for students who sit down to study and end up scrolling. Bloom turns studying into a small daily habit: pick a task, run a focus session, and watch your plant grow.

**Live demo:** https://pratikshaboro25.github.io/bloom-study-timer/

![Bloom](screenshot.png)

## Features

- ⏱️ **Pomodoro timer:** 25, 50 or 90 minute focus sessions, with 5 minute breaks and a 15 minute break after every 4th session. A chime plays when time's up, and the tab title shows the countdown.
- ✅ **Today's tasks:** add tasks, pick the one you're focusing on, and see how many sessions each one took.
- 🔥 **Streaks:** your current and best streak of days in a row, plus a 5-week calendar that gets darker the more you study.
- 🌱 **A growing plant:** earns 1 XP per focus minute and grows through 5 stages (Seed → Sprout → Sapling → First bloom → Full bloom). It wilts a little on days you haven't studied yet.
- 🔒 **Private by default:** no account and no server. Everything is saved in your browser's localStorage.

Keyboard: press **Space** to start or pause.

## Product thinking

| | |
| :-- | :-- |
| **Problem** | Students plan long study sessions, lose focus after 15 minutes, and give up on streak apps that feel like chores. |
| **Insight** | Short sessions and a visible reward (something that grows) make it easier to start, and a plant that wilts gives a gentle reason to come back tomorrow. |
| **Core loop** | Pick a task → focus → plant earns XP → streak goes up → come back tomorrow. |
| **Success metric** | Days studied per week (streak length), not minutes. A habit beats one long session. |
| **What's next** | Weekly goals, reminders, and a shared garden so friends can study together. |

## Tech

Plain **HTML, CSS and JavaScript**, with no frameworks or build step.

- The timer counts down to a target timestamp instead of counting ticks, so it stays accurate when the tab is in the background.
- The chime is made with the Web Audio API, so there are no sound files.
- The plant is an inline SVG drawn from your XP and whether you've studied today.

## Run it

Download the repo and open `index.html`. That's it.

To host it free on GitHub Pages: **Settings → Pages → Deploy from a branch → main → / (root)**.

---
Built by [Pratiksha Boro](https://github.com/Pratikshaboro25)
