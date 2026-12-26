# Real city prototype (not linked from the site)

Real map data to 3D for the area around a street camera; Westminster Bridge first.

1. `pip install pyarrow shapely numpy mapbox_earcut`
2. `python fetch-map.py -0.1290,51.4975,-0.1130,51.5045 buildings/building`, and the same for `buildings/building_part`, `transportation/segment`, `base/water`, `base/land`, `base/land_use`, `base/infrastructure` (Overture Maps, public bucket)
3. `python bake.py` writes `city.json` and `city.bin`
4. Serve the folder with a `three` link to the three.js package and open `real.html`

The street camera, solved from landmarks (metres; x east, y up, z south of 51.5009, -0.11762): `real.html?p=-0.9,9.1,1.6&t=-98.8,0.71,20.16&fov=36.6&as=1.137&roll=2.7&h=8.9&cloud=.9`

Map data: OpenStreetMap contributors (ODbL), Microsoft, through Overture Maps. Any page that shows it must say so.
