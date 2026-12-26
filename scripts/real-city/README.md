# Baking a real city

Real map data to `assets/real-city/westminster/` for `real-city.html`.

1. `pip install pyarrow shapely numpy mapbox_earcut pillow`
2. In an empty folder, `python fetch-map.py <west,south,east,north> <theme/type>` for `buildings/building`, `buildings/building_part`, `transportation/segment`, `base/water`, `base/land`, `base/land_use`, `base/infrastructure` with `-0.1290,51.4975,-0.1130,51.5045`, and in its subfolder `wide/` for building, segment, water and land_use with `-0.1480,51.4880,-0.0980,51.5160` (Overture Maps, public bucket)
3. `python facades.py` draws the facade sheets; `python bake.py` writes `out/`
4. Copy `out/*` to `assets/real-city/westminster/`, then `node scripts/stamp-real-city.cjs` and `node tests/real-city.test.cjs`

The street camera's position and lens (`eye` in `assets/real-city/cities.mjs`) were solved from landmarks in its picture: the palace's towers and turrets, the kerbs of the crossing, the length and height of a bus. Metres; x east, y up, z south of 51.5009, -0.11762.

Map data: OpenStreetMap contributors (ODbL), Microsoft, through Overture Maps. Any page that shows it must say so.
