<p align="center">
  <img src="assets/logo.svg" width="72" alt="" />
</p>

<h1 align="center">Nouba</h1>

<p align="center">
  The family chore rota. Whose turn is it?
  <br />
  <a href="https://hqhm.vercel.app"><b>hqhm.vercel.app</b></a>
</p>

<br />

<p align="center">
  <img src="assets/landing-light.png" alt="Nouba landing page: who's doing the dishes tonight, with this week's rota" width="100%" />
</p>

<br />

Nouba (نوبة, *turn*) keeps the household rota so nobody has to. Invite the family, decide who does what once, and it takes turns for you every week after.

- **Turns.** Give a chore to a person, a room or a group. Groups can do it together or take turns.
- **Clean days.** Plan a big clean, pick who joins, and the rooms are split between them.
- **Your house in 3D.** Chores live in the rooms they belong to; click a room to see its jobs.
- **A dashboard for everyone.** What's left today, a streak, this week, a calendar and a year of activity.
- **Avatars.** Each person designs their own animated avatar.
- **Light, dark and night themes,** on desktop and phone.

<br />

<table>
  <tr>
    <td width="50%"><img src="assets/dashboard-light.png" alt="Personal dashboard" /></td>
    <td width="50%"><img src="assets/house-light.png" alt="3D house with chores by room" /></td>
  </tr>
  <tr>
    <td><img src="assets/dashboard-dark.png" alt="Dashboard in dark mode" /></td>
    <td><img src="assets/mobile.png" alt="Nouba on a phone" /></td>
  </tr>
</table>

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

React 19, TypeScript and Vite · three.js for the house · Base UI · Hono on Vercel Functions · Drizzle with Neon Postgres.

Accounts use e-mail and password (scrypt hashes, `HttpOnly` session cookies), and every request is scoped to the signed-in user's household.

<br />

<p align="center"><sub>Made by hiki for the Gueracha family · Jean Bart, El Marsa, Algiers</sub></p>
