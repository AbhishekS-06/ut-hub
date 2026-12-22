# UT Deadline Hub

One place for all of my school work at UT Austin: assignments, exams, Texas Convergent meetings and work shifts.

**Status:** planning. No working code yet.

**Main rule:** set it up once, then it runs in the background. It must not depend on my laptop being on or on being logged in to Canvas.

## Goal
- One "Today" list and calendar on iPhone and laptop, sorted by what to do first, with time estimates.
- "I have 45 minutes" picks something that fits.
- Updates itself when a date changes, and flags the change and heavy days.
- Quick add for things announced in class; syllabus import for exam dates.

## How it will work
    Canvas calendar feed -> online server, on a schedule -> web app on iPhone + laptop

- **Server and database:** Cloudflare free plan (Workers and D1).
- **App:** a website added to the iPhone home screen. No App Store or sideloading.
- **Office hours** are kept out of the to-do list.
- **Finished work:** tap it done, or it leaves the list after the due date.
- **Failed sync:** keeps the last good data and shows when it last updated.

## Roadmap
1. Automatic Canvas sync, Today list and calendar
2. iPhone widget, notifications, time estimates and "I have 45 minutes"
3. Syllabus import, work shifts, Convergent meetings and quick add

## What the Canvas feed gives us (checked 2026-12-22)
- Includes assignments, exams and course events, with an ID for each.
- The sample only went back about 30 days, so the app needs to save its own history.
- Some assignments have a date but no time.
- No submission status. Undated work and dates found only in a syllabus or file need another source.
- Not checked yet: how quickly a changed date appears, and whether each sync fits Cloudflare's free limit of 10 ms of processing time.

## Options ruled out
- **Browser extension:** needs the laptop open and a Canvas login.
- **Canvas API token:** UT blocks these for students.
- **UT login stored on a server:** unsafe.
- **Gradescope:** no official student API, and scraping may break its terms.

## Ground rules
- Free services only.
- The feed link and course data are private and never go in this repo.
- Check UT's rules before sharing with other students.
