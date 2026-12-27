# Baking a real city

Real map data to `assets/real-city/<place>/` for `real-city.html`. `bake.py` has what any city needs, `places/<place>.py` what belongs to one (its box, its landmarks, its heights), `ground.py` the lie of the land.

1. `pip install pyarrow shapely numpy scipy mapbox_earcut pillow`
2. In an empty folder, `python fetch-map.py <west,south,east,north> <theme/type>` for `buildings/building`, `buildings/building_part`, `transportation/segment`, `base/water`, `base/land`, `base/land_use`, `base/infrastructure` with the place's `NEAR` box, and in its subfolder `wide/` for building, segment, water and land_use with its `WIDE` box (both stand at the top of `places/<place>.py`; Tower Bridge also takes wide building_part). Overture Maps, public bucket
3. Where the ground is not flat (Tower Bridge, the West End): `python fetch-land.py <WIDE>` in the same folder
4. `python facades.py . [place]` draws the facade sheets (a place can have its own on top); `python bake.py <place>` writes `out/`
5. Copy `out/*` and the sheets to `assets/real-city/<place>/`, then `node scripts/stamp-real-city.cjs` and `node tests/real-city.test.cjs`

After a change to `bake.py`, bake Westminster and Tower Bridge too: they should come out byte for byte the same.

`westend` is one piece of city with two doors in `cities.mjs`, Piccadilly Circus and Trafalgar Square. It borrows the skyline's clock tower from `westminster.py`.

The street cameras' positions and lenses (`eye` in `assets/real-city/cities.mjs`) were solved from landmarks in their pictures: kerbs, stop lines, towers, the length and height of vehicles. Metres; x east, y up, z south of the place's `AT`.

Map data: OpenStreetMap contributors (ODbL), Microsoft, through Overture Maps. Heights: Environment Agency LIDAR (Open Government Licence), through the public terrain tiles. Any page that shows them must say so.

## Hire-bike docks

```bash
curl -sS https://api.tfl.gov.uk/BikePoint -o /tmp/bikepoints.json
THREE_LOCAL=<three 0.187.0 package> node scripts/real-city/docks.cjs /tmp/bikepoints.json westminster,tower,piccadilly
```

Prints the `bikes` rows for `assets/real-city/cities.mjs`: for each dock in the area, the nearest strip of pavement that is free of road, walls, posts and the line people walk. Run it again after a new bake or when TfL adds a dock.
