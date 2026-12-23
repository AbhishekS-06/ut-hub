# UT Deadline Hub

One place for all of my school work at UT Austin: assignments, exams, Texas Convergent meetings and work shifts.

**Status:** the Canvas sync runs online every 30 minutes and sign-in and the Today list are built, items can be ticked done, and there is a month calendar. iPhone home screen setup is next.

**Main rule:** set it up once, then it runs in the background. It must not depend on my laptop being on or on being logged in to Canvas.

## How it works
    Canvas calendar feed --(checked about every 30 min)--+
    Syllabus upload -------------------------------------+--> server + private database --> iPhone, laptop, PC
    Quick add and "done" taps ---------------------------+

- **Server, database and website:** Cloudflare free plan (Workers and D1).
- **App:** a website added to the iPhone home screen. No App Store or sideloading.
- **Stored online:** class, title, dates, Canvas link, done or not. No UT password, no grades.

## What I have to do
- **Once:** create a Cloudflare account, add the feed link, sign in on each device.
- **Each semester:** upload each syllabus and confirm the dates it finds.
- **When a date is only said in class:** add it, prompted by a "date missing" reminder when the syllabus mentions the exam.

## Roadmap
1. **First version:** Canvas sync, Today list, calendar, syllabus upload, "date missing" reminders, quick add
2. **Next:** iPhone widget, notifications, time estimates, "I have 45 minutes", heavy-day flags
3. **Later:** announcements, UT final exam times, work shifts, Convergent meetings, optional browser extension

The extension is only ever a bonus. Everything else must work without it.

## Rules for combining sources
- No source is required for every class. Use what exists and show what is missing.
- Homework: the current Canvas date beats an older syllabus.
- Exams: a stated start time beats a Canvas "due" time. A Canvas due time alone is shown as "time not confirmed".
- Still unclear: show the earlier date and flag the conflict.
- A changed date shows both old and new.
- A sync never undoes a manual "done" and never silently deletes an item. A failed sync keeps the last good data.
- Always show when the last successful sync was.
- Office hours stay out of the to-do list.

## What a test on four Fall 2026 classes showed
- 56 of 59 graded items had a date the feed would carry. The other 3 were all of one class's exams.
- Extensions: all 3 found in announcements matched the final Canvas date.
- Some Canvas exam times are the **end** of the exam, not the start.
- One class added quizzes and midterms to Canvas only 12 to 25 hours ahead.
- Syllabi do not always give exam dates, but often say how many exams to expect.
- The feed only went back about 30 days, so the app must save its own history.

## Checked on the live sync (2026-12-22)
- Two measured syncs used 1 to 3 ms of Cloudflare's free 10 ms limit.
- Canvas refuses requests that do not send a User-Agent.

## Not tested yet
- How quickly a changed date appears in the feed.
- Whether announcement feeds work without a login.

## Options ruled out
- **Canvas API token:** UT blocks these for students.
- **UT login stored on a server:** unsafe.
- **Gradescope:** no official student API, and scraping may break its terms.

## Ground rules
- Free services only.
- The feed link and course data are private and never go in this repo.
- Check UT's rules before sharing with other students.
