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
  data/house.ts          # floors, rooms (footprints in metres) and devices — single source of truth
  state/home.tsx         # reducer store: device toggles/levels, scenes (Home/Away/Night), selection, stats
  scene/House3D.tsx      # R3F scene: cut-away rooms, stairs, device markers, click-to-select
  components/
    Dashboard.tsx        # side panel: scenes, Overview (KPIs, power meter, rooms) and Room tabs, floor switcher
    DeviceRow.tsx        # per-device card: Base UI Switch + Slider
```

## Editing the house

Room sizes in `src/data/house.ts` are **estimates** taken from the video. Replace `x / z / w / d` (metres) with real measurements and the 3D model updates automatically. To add a device, add an entry to the room's `devices` array.

## Next steps

- Connect real devices (MQTT / Home Assistant / Zigbee2MQTT) in place of the in-memory reducer
- Add per-room energy history charts
- Add authentication and multiple users
- Replace the box model with a scanned or glTF mesh of the house
