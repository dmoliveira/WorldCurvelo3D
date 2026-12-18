# ![Curvelo — Minas Gerais, Brasil](docs/images/curvelo.jpg)

[![Play on GitHub Pages](https://img.shields.io/badge/Play-Curvelo-eabd71?style=flat-square&labelColor=172b26&logo=github)](https://dmoliveira.github.io/WorldCurvelo3D/)
[![Pages workflow](https://img.shields.io/github/actions/workflow/status/dmoliveira/WorldCurvelo3D/pages.yml?branch=main&label=Pages&style=flat-square&labelColor=172b26)](https://github.com/dmoliveira/WorldCurvelo3D/actions/workflows/pages.yml)
[![Latest release](https://img.shields.io/github/v/release/dmoliveira/WorldCurvelo3D?style=flat-square&color=eabd71&labelColor=172b26)](https://github.com/dmoliveira/WorldCurvelo3D/releases/latest)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL_2-699981?style=flat-square&labelColor=172b26&logo=threedotjs)](https://threejs.org/)

**[Walk through Curvelo →](https://dmoliveira.github.io/WorldCurvelo3D/)** Explore the historic centre of Curvelo, Minas Gerais, in first person. Switch between the city today and an imagined day in 1963, from the same spot.

## 🧭 Take your first walk

1. Choose **Iniciar jornada** to start at the Basílica de São Geraldo. Look at the façade and press **E** to read about the procession that preceded its construction.
2. Open **Mapa da cidade** with **M**. Select **Antiga Estação Ferroviária** to travel there, or use the arrow beside a place to point your compass towards its entrance.
3. Walk through the central arch of the **Centro Cultural**. Look at the pictures on the walls, continue to the far side, then press **T** to bring back the railway platform.

**Find a familiar street.** Tap the minimap, search `Dom Pedro II` and choose **Guiar até aqui**. Both maps highlight the avenue in turquoise. The compass points to the nearest part of it when you set the destination. Drag to explore, pinch or use **+ / −** to zoom, and tap the crosshair to find yourself again.

**Go beyond the six stops.** Open **M → Outros lugares**, choose **Ginásio Coberto** and press **Visitar**. Cross Avenida Antônio Olinto and walk through the open doors onto the court. There are 12 extra destinations, including the archive, the bus terminal and three football grounds.

**Visit at local time.** Tap the clock beside **Hoje**, or choose **Configurações → Horário → Hora de Curvelo**. The sun and moon follow the current date in Curvelo. Choose a fixed hour to compare the two eras under the same light.

The interface is in Brazilian Portuguese. For English landmark notes, enable **Configurações → Textos históricos em inglês**.

## 📷 In the game

![First-person view of the Basílica de São Geraldo with the compass pointing to its doors](docs/images/basilica.jpg)

| Cine Teatro Virgínia · Hoje | Cine Teatro Virgínia · 1963 |
|---|---|
| ![Horizontal sunshades and the vertical sign from the restoration study](docs/images/virginia.jpg) | ![The 1963 interpretation of the cinema entrance](docs/images/cinema.jpg) |
| **Praça Benedito Valadares** | **After dark** |
| ![The folded concrete canopy of the Leque](docs/images/leque.jpg) | ![Illuminated jets in the fountain beside the Leque](docs/images/fonte.jpg) |
| **Praça Central do Brasil** | **Avenida Integração, 50** |
| ![The station entrance and square](docs/images/estacao.jpg) | ![The railway house and annex at Acervo Municipal Newton Corrêa](docs/images/acervo.jpg) |

<details>
<summary>More views: maps, Praça Tiradentes, the terminal and sports grounds</summary>

| Centro walking route | A closer look at the station district |
|---|---|
| ![Map of the six stops](docs/images/mapa.jpg) | ![Search result for the municipal archive](docs/images/busca.jpg) |
| **Matriz de Santo Antônio** | **Coreto da Praça Tiradentes** |
| ![The clock and twin towers of the Matriz](docs/images/matriz.jpg) | ![The separate ochre and white bandstand](docs/images/coreto.jpg) |
| **Praça de Esportes** | **Ginásio Coberto** |
| ![Map showing the covered courts and pools](docs/images/esportes.jpg) | ![Entrance to the gym from Avenida Antônio Olinto](docs/images/ginasio.jpg) |
| **Estádio Paulo Salvo Filho** | **Terminal Rodoviário** |
| ![View from the touchline](docs/images/estadio.jpg) | ![Intercity coaches outside the terminal](docs/images/terminal.jpg) |

</details>

## 🎮 Controls

| Action | Keyboard and mouse |
|---|---|
| Walk / look | **W A S D** / drag, click for mouse capture, or use arrow keys |
| Run / sprint | Hold **Shift** / **R**, **Ctrl** or double-tap and hold **Shift** |
| Jump | **Space** |
| Inspect a landmark, talk to a resident or call a dog | **E** |
| Compare today with 1963 | **T** |
| Map, street search, fast travel and compass destination | **M** or click the minimap |
| Live local time / afternoon | Click the clock |
| Pause / release mouse | **P** / **Esc** |

On a phone, move with the left stick and drag the scene to look. Tap the footprints to cycle speeds, the up arrow to jump, and the gold prompt to interact. Use **Leve** graphics on slower devices. Settings and discovered landmarks are saved in this browser.

## 🛠️ Run locally

Use Node.js 24 and npm. The game includes the prepared atlas, models, textures, fonts and music.

```sh
git clone https://github.com/dmoliveira/WorldCurvelo3D.git
cd WorldCurvelo3D
npm ci
npm run dev
```

Open the local URL printed by Vite. To check a production build at the same path prefix as Pages:

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 46039 --strictPort --base /WorldCurvelo3D/
```

In a second terminal, check traffic geometry and play through the production build. Browser screenshots go to `artifacts/`.

```sh
npx playwright install chromium --only-shell
node scripts/traffic.mjs
node scripts/capture.mjs
node scripts/play.mjs
```

With the **development** server running, `node scripts/route.mjs http://127.0.0.1:5173/` checks the walking route and all 18 arrival points in both eras. Substitute the actual Vite port. To refresh the README screenshots from the production preview, run `node scripts/gallery.mjs`.

## 🌎 How the city works

- **Map:** the 1,483.4 m Centro route links the station, Leque e Palco, Cine Teatro Virgínia, Prefeitura, Matriz de Santo Antônio and Basílica de São Geraldo. The modern atlas has 489 distinct street and square names, with two spellings of Rua Benjamin Constant merged. The compass gives a direct bearing and straight-line distance.
- **Traffic:** zoom in to see arrows on 84 one-way street sections and four roundabouts checked against OpenStreetMap. Cars follow eight continuous circuits through Centro and along Avenida Integração. Other local traffic is simulated.
- **Rust:** `scripts/atlas.rs` projects street coordinates, validates 18,704 building footprints and groups them into 128 m cells. It retains 4,486 irregular rings alongside the simplified building proxies. To rebuild the checked-in data, extract the original handoff to `.handoff/Curvelo/atlas/` and run `npm run atlas` with a recent stable Rust toolchain.
- **Three.js:** the browser builds nearby streets, buildings and foliage, and simulates walking at 60 fixed steps per second. Sun shadows, environment reflections and normal maps use WebGL 2. The illustrated menu is separate from the real-time 3D scene.
- **Sound:** [Volta à praça](public/audio/praca.mp3) is an original 80-second loop for nylon guitar, flute, bass and percussion. [Score](scripts/seresta.py) · [MIDI](scripts/seresta.mid). Street sounds are synthesized in the browser.
- **Hosting:** pushes to `main` run the [Pages workflow](.github/workflows/pages.yml). The deployed site is static; there is no application server to maintain.

## 📚 Research and releases

Both eras use the modern street plan. The 2026 municipal inventory, local photographs and the Virgínia restoration drawings informed the architecture. The 1963 scene and accessible interiors are interpretations. The city data includes © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Microsoft Global ML Building Footprints, and terrain from Mapzen and USGS.

[Sources, rights and assumptions](SOURCES.md) · [Playtest log](docs/playtest.md) · [Release notes](CHANGELOG.md) · [GitHub releases](https://github.com/dmoliveira/WorldCurvelo3D/releases)

Made by **Diego Marinho**.
