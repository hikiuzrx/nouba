# HQHM — Smart House Management

A family chore-management platform built around a 3D model of the house: invite family members by e-mail, split chores by person, group or area (room), plan group clean days, and see everything on a shared calendar. The house view also shows every room's devices.

- **3D model:** the house is modelled from the walkthrough video (`IMG_6399.MOV`). It has two floors: a ground floor with the courtyard, entrance and stairs, living room, dining/storage and guest bedroom, and a first floor with the landing, salon/library, kitchen, WC, bathroom, two bedrooms and the balcony.
- **Dashboards:** built with [Base UI](https://base-ui.com) (`@base-ui/react`): Switch, Slider, Tabs, Meter, Toggle Group.
- **Design:** Figma file [HQHM – Smart House Management](https://www.figma.com/design/sgzACVoRrU34xo8VNU5GEg). It has local tokens (`HQHM Tokens`), components (Switch, KPI Card, Device Row, Room Row, Scene Button, Icon/*) and two screens (Overview and Room detail).

## Stack

| Layer | Tech |
| --- | --- |
| App | Vite + React 19 + TypeScript |
| 3D | three.js, @react-three/fiber, @react-three/drei |
| UI primitives | @base-ui/react (unstyled, styled in `src/index.css`) |
| Icons | lucide-react |

## Run

```bash
npm install
cp .env.example .env        # then set DATABASE_URL (Neon Postgres connection string)
npm run db:migrate          # create the tables (Drizzle migrations in drizzle/)
npm run dev:api             # API on http://localhost:8787/api
npm run dev                 # app on http://localhost:5173 (proxies /api to the API)
```

> On this machine the Homebrew `node` binary is broken (missing `libllhttp`). Use the nvm one:
> `export PATH=~/.nvm/versions/node/v22.22.2/bin:$PATH`

### Deploy (Vercel)

The Vite app is served statically and `api/[[...route]].ts` runs the same Hono API as a serverless function. Set `DATABASE_URL` in the Vercel project's environment variables, then `vercel --prod`.

## Chores

| Feature | Where |
| --- | --- |
| Family members, e-mail invites (join link `?invite=…`), "viewing as" | Family page |
| Groups (e.g. Kids) — assign together or taking turns | Family page |
| Chores by person / group / area, daily · weekly · monthly · once | Chores page (click a room in 3D to filter by area) |
| Clean days: pick people + areas, areas split between them | Chores / Calendar |
| Month calendar with completion tracking | Calendar page |

Data lives in Neon Postgres (`server/db/schema.ts`). The browser applies each change immediately and sends the same action to `POST /api/actions`; `GET /api/state` loads the household.

## Structure

```
server/                  # Hono API + Drizzle schema (Neon Postgres); api/ is the Vercel entry
drizzle/                 # generated SQL migrations
src/
  data/house.ts          # rooms (floor areas in metres), floor materials, devices; route notes from the video
  state/home.tsx         # reducer store: device toggles/levels, scenes (Home/Away/Night), selection, stats
  scene/
    House3D.tsx          # canvas, Exterior / Ground / First views, dollhouse cut-away, lights, markers, labels
    HouseModel.tsx       # the architecture: walls with door/window openings, granite U-stair, facade, courtyard, furniture
    furniture.tsx        # sofas, beds, kitchens, wardrobes, bathroom fixtures, doors, windows, roll-up shutter…
    primitives.tsx       # Box (world-scaled UVs), Wall (splits around openings), CutAway
    materials.ts / textures.ts  # procedural materials: courtyard terrazzo, granite, stone cladding, slate, wave panel, woods
  chores/                # chore domain (types, recurrence, store, dialogs, Chores/Calendar/Family pages)
  components/
    Dashboard.tsx        # side panel: scenes, Overview (KPIs, power meter, rooms) and Room tabs, floor switcher
    DeviceRow.tsx        # per-device card: Base UI Switch + Slider
```

## Editing the house

The layout was read from a 1 fps pass over the walkthrough video; sizes are **estimates**. Room floor areas live in `src/data/house.ts`, walls/openings/furniture in `src/scene/HouseModel.tsx` (same metre grid — see the header of `src/data/house.ts`; the ground floor follows the owner's hand sketch). Open a view directly with `?view=0` (ground) or `?view=1` (first floor).

## Next steps

- Connect real devices (MQTT / Home Assistant / Zigbee2MQTT) in place of the in-memory reducer
- Add per-room energy history charts
- Add authentication and multiple users
- Replace the box model with a scanned or glTF mesh of the house
