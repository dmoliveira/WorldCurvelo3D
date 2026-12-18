# Curvelo · sources and assumptions

The game derives from the Curvelo-MG-3D handoff (18 December 2026). Its research scans are excluded from distribution. The streets and hills represent a modern spatial snapshot; period dressings, ambient activity, storefronts, lighting and illustrated menu views are interpretations, not archival records. The map is for play, not navigation.

## Spatial data

* [Streets, names, parks and Centro route](public/city/streets.json) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). This derived database is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Extract bounds: −44.446, −18.770, −44.411, −18.735. Coordinates in centimetres, +X east, +Z south. In metres, x = (longitude + 44.43) × 105450, z = (−18.755 − latitude) × 110700. The 1,483.40 m Centro polyline joins road nodes, not building thresholds.
* [Building proxies](public/city/blocks.json): [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), Brazil quadkey 211022022, 23 February 2026, [CDLA Permissive 2.0](public/city/Microsoft-licence.txt). Source indices are retained. Machine-detected polygons become simplified oriented boxes with estimated roof heights, adjusted setbacks, and fictional façades.
* Elevation grid in `blocks.json`: [Mapzen / AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), tile S19W045. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data: U.S. National Oceanic and Atmospheric Administration. Smoothed 20 m samples, centimetres above 630 m, with levelled landmark foundations. Processing by this project does not imply endorsement.

## Architecture

* [Municipal inventory](https://curvelo.mg.gov.br/wp-content/uploads/2025/12/Listagem-de-Bens-Tombados-e-Inventariados-Atualizacao-2025.pdf): EAU 04 (station), 17, 21–23 (neighbours), 01 (Matriz), 02 (Basílica), 05 (stage), 06 (cinema) and 25 (bandstand). Dimensions and sightlines are estimates. [Railway history](https://www.estacoesferroviarias.com.br/efcb_mg_linhacentro/curvelo.htm) by Ralph Giesbrecht.
* [Curvelo Notícias, nº 17](https://archive.org/details/CurveloNotciasN.17-1963), PDF pp. 30–31: fins, windows, period vehicles and 950 + 312 reported seats. `Virginia-front.glb` and `Virginia-1963.glb` are the supplied studies. The entrance placement, foyer, seating arrangement and roof are hypotheses.
* [Plano Diretor P4](https://curvelo.mg.gov.br/wp-content/uploads/2023/04/plano-diretor-P4.pdf#page=252), figure 112, photograph by André Ferreira Correia: basilica proportions, rose window, three portals, high rear belfry and green trim. The procedural model interprets the 42 × 23 m study. Other buildings, street furniture and plantings are illustrative.

## Art, software and audio

* The three menu illustrations, sky and foliage source are text-guided Codex images created for this project. The sky and foliage were adapted to environment and cutout textures. The cobbled surface is procedural. Tile, plaster, pavement and asphalt are compressed copies of the handoff's generated material maps.
* The original piece “Volta à praça” was sequenced as [MIDI](scripts/seresta.mid), rendered with FluidSynth and FluidR3 GM (Frank Wen, MIT) and encoded for the web. Loop: 0–80 s at 96 BPM.
* [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) (MIT), [Lucide](https://lucide.dev/license) (ISC and MIT), [Manrope](https://github.com/google/fonts/tree/main/ofl/manrope) and [Cinzel](https://github.com/google/fonts/tree/main/ofl/cinzel) (SIL OFL). The GitHub mark links to the project repository.
