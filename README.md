# UT Deadline Hub

One place for all of my school work at UT Austin: assignments, exams, Texas Convergent meetings and work shifts.

**Status:** planning. No working code yet.

## Goal
- One "Today" list on iPhone and laptop, sorted by what to do first, with time estimates.
- "I have 45 minutes" picks something that fits.
- Updates itself when a date changes, and flags the change and heavy days.
- Checks items off when submitted.
- Quick add for things announced in class; syllabus import for exam dates.

## Where the data comes from (researched 2026-12)
- UT blocks student Canvas API tokens.
- Canvas calendar feed (private .ics link): dated assignments and events only. No submission status or files.
- Browser extension reading Canvas with the existing login: should give undated assignments, submission status and files. Access confirmed 2026-12-22: `/api/v1/planner/items` returns JSON when logged in. Which fields it includes is not checked yet.
- Gradescope has no official student API. Unofficial scraping is fragile and may break its terms.

## Roadmap
1. Browser extension with Canvas sync
2. Syllabus import

## Ground rules
- Free services only.
- The calendar feed link and any course data are private and stay in gitignored local files.
- Check UT's rules before sharing the extension with other students.
