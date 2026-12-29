<p align="center">
  <img src="assets/logo.svg" width="76" alt="" />
</p>

<h1 align="center">Nouba</h1>

<p align="center">
  <b>The family chore rota.</b> Whose turn is it?
  <br />
  <a href="https://dar-nouba.vercel.app"><b>Open Nouba →</b></a>
</p>

<br />

<p align="center">
  <img src="assets/screens.svg" alt="Nouba's screens dealt out like a hand of cards: the dashboard, the landing page, the 3D house, the calendar and dark mode" width="100%" />
</p>

<br />

Nouba (نوبة, *turn*, as in *noubtek*: it's your turn) keeps the household rota so nobody has to. Invite the family, decide once who does what, and it takes turns for you every week after.

## Take the tour

<p align="center">
  <img src="assets/tour-landing.gif" alt="The landing page: the logo tells its story, then comes apart into the page (its sun becomes the hero's sun, its sea spreads into the sea, the logo flies into the nav); then full-screen scenes, one per scroll, with the rota building up card by card" width="100%" />
  <br />
  <sub><b>The landing page</b> · the logo tells its story, then comes apart into a live sunset over El Marsa; one scroll per scene, and the rota builds up card by card</sub>
</p>

<br />

<p align="center">
  <img src="assets/tour-app.gif" alt="The app: signing in, ticking a chore, switching to everyone, the activity grid, the 3D house, dark mode and the calendar" width="100%" />
  <br />
  <sub><b>The app</b> · tick a chore and watch the day fill in, see everyone's week, walk the house in 3D, switch to dark</sub>
</p>

## What's inside

- **Turns.** Give a chore to a person, a room or a group. Groups can do it together or take turns.
- **Clean days.** Plan a big clean, pick who joins, and the rooms are split between them.
- **Your house in 3D.** Chores live in the rooms they belong to; click a room to see its jobs.
- **A dashboard for everyone.** What's left today, a streak, this week, a calendar and a year of activity.
- **Avatars.** Each person designs their own animated avatar.
- **Light, dark and night themes,** on desktop and phone.

<p align="center">
  <img src="assets/phones.svg" alt="Nouba on phones: the landing page, the dashboard, the 3D house and the calendar" width="100%" />
</p>

## Run it

```bash
npm install
cp .env.example .env     # add DATABASE_URL (Postgres, e.g. Neon)
npm run db:migrate
npm run dev              # app and API together on http://localhost:5173
```

There is no separate server. In development the API runs inside Vite; on Vercel it runs as a function in the same project.

## Deploy

```bash
vercel env add DATABASE_URL production
vercel deploy --prod
```

## Stack

React 19, TypeScript and Vite · three.js for the house · WebGL for the sea · Base UI · Hono on Vercel Functions · Drizzle with Neon Postgres.

Accounts use e-mail and password (scrypt hashes, `HttpOnly` session cookies), and every request is scoped to the signed-in user's household.

<br />

<p align="center"><sub>Made by hiki for the Gueracha family · Jean Bart, El Marsa, Algiers</sub></p>
