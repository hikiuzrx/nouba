# HQHM — Smart House Management

A web platform for managing a smart home. It shows the house as an interactive 3D model with a dashboard for every room and device.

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
npm run dev      # http://localhost:5173
npm run build
```

> On this machine the Homebrew `node` binary is broken (missing `libllhttp`). Use the nvm one:
> `export PATH=~/.nvm/versions/node/v22.22.2/bin:$PATH`

## Structure

```
src/
  data/house.ts          # rooms (floor areas in metres), floor materials, devices; route notes from the video
  state/home.tsx         # reducer store: device toggles/levels, scenes (Home/Away/Night), selection, stats
  scene/
    House3D.tsx          # canvas, Exterior / Ground / First views, dollhouse cut-away, lights, markers, labels
    HouseModel.tsx       # the architecture: walls with door/window openings, granite U-stair, facade, courtyard, furniture
    furniture.tsx        # sofas, beds, kitchens, wardrobes, bathroom fixtures, doors, windows, roll-up shutter…
    primitives.tsx       # Box (world-scaled UVs), Wall (splits around openings), CutAway
    materials.ts / textures.ts  # procedural materials: courtyard terrazzo, granite, stone cladding, slate, wave panel, woods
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
