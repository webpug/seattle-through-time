# Seattle Through Time

Watch Seattle, King County and Bainbridge Island grow, building by building, from the Denny Party's landing in 1851 to today.
A Seattle counterpart to Theo Jaffee's [Bay Area Through Time](https://bay.theojaffee.net/), written from scratch.

- Drag the timeline or press play; **Story** runs a guided tour of 45 stops. Five of them play a short animation: the Exact landing the Denny Party, the sounding of Elliott Bay, the Battle of Seattle, the 1888 Port Blakely mill fire and the 30 March 1942 removal at Eagledale.
- 775,029 buildings, each drawn in the year the King County or Kitsap County assessor says it was built.
- Streets, freeways, railways, Link light rail, streetcars and the Monorail appear as they open.
- Place names change with the years (Duwamps → Seattle, Slaughter → Auburn, Gilman → Issaquah).
- Keyboard: space = play/pause, ←/→ = one year (or previous/next stop in the story), Esc = close.
- The URL hash holds the view: `#year=1962.5&c=-122.345,47.615&z=14.6&p=60&b=-30`.

## Run

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/ (relative paths, host anywhere)
```

The processed data is committed in `public/data/` (about 36 MB), so the pipeline is only needed to refresh it.

## Data pipeline

```sh
uv venv .venv && VIRTUAL_ENV=.venv uv pip install duckdb shapely numpy scipy pandas requests pyshp pillow
.venv/bin/python pipeline/01_download.py assessor   # King County Assessor extracts
.venv/bin/python pipeline/01_download.py parcels    # 637k parcel polygons (ArcGIS REST)
.venv/bin/python pipeline/01_download.py overture   # Overture buildings, roads, water, land use
.venv/bin/python pipeline/02_buildings.py           # footprints x year built -> public/data/b/
.venv/bin/python pipeline/03_base.py                # water, parks, forest, cities, dated roads
.venv/bin/python pipeline/04_transit.py             # transit lines + low-zoom building dots
.venv/bin/python pipeline/05_scene.py               # lost-building reconstruction + ship/rail/freeway routes
.venv/bin/python pipeline/06_shoreline.py           # historic shoreline patches (1902 NOAA survey + street-traced estimates)
.venv/bin/python pipeline/07_backdrop.py            # elevation grid for the mountain backdrop + the county outline the clouds follow
```

`04_transit.py` reads two Overpass API responses (`raw/transit_osm.json`, `raw/transit_nodes.json`); the queries are in `pipeline/overpass.txt`.

## Sources and caveats

| Layer | Source |
| --- | --- |
| Building footprints, heights | [Overture Maps](https://overturemaps.org) release 2026-10-21.0 (OpenStreetMap, Microsoft, Esri) |
| Year built | [King County Department of Assessments](https://info.kingcounty.gov/assessor/DataDownload/default.aspx) residential, commercial, apartment and condo extracts, joined through King County GIS parcel polygons |
| Year built, Bainbridge Island | [Kitsap County Assessor](https://www.kitsap.gov/assessor) tax parcel polygons and building table (ArcGIS services), for buildings inside the city limits |
| Streets, railways, water, parks | OpenStreetMap via Overture |
| Transit routes | OpenStreetMap; opening dates from Sound Transit and the City of Seattle |
| Terrain shading | Mapzen terrain tiles on AWS Open Data (loaded at run time) |
| Population | U.S. Census; 2026 from the Washington Office of Financial Management |

- **Only surviving buildings are shown.** Anything demolished is absent, so earlier years look emptier than they were, most of all downtown.
- The assessor records everything built in or before 1900 as "1900". Those ~3,300 buildings are spread over 1888–1900 by distance from the nineteenth-century town centres. That is an estimate.
- About 4.5% of buildings have no assessor record and take the year of the nearest dated building.
- Street years are inferred from the buildings alongside them; freeways use their opening years.
- The pre-1900 tide-flat outline south of King Street is hand-drawn and approximate.
- History text in `src/content.js` is hand-written; each entry links to a source.

Data © OpenStreetMap contributors (ODbL), Overture Maps Foundation (CDLA-Permissive 2.0 / ODbL), King County, Kitsap County.

## What is real and what is illustration

Surviving buildings are real footprints with assessor dates. Everything else in the animated layer (`src/scene.js`, `public/data/scene.json`) is illustrative:

- **Shoreline.** Lake Washington before 1916 is surveyed (1902 U.S. Coast & Geodetic Survey T-sheets via NOAA's Shoreline Data Rescue project WC48C01). Elliott Bay, the tide flats, Smith Cove and Lake Union are traced along streets that follow the old beach and bluff lines, and fill is dated outward from the old shore between each project's first and last year. The Duwamish meanders are a sketch; Green Lake is a uniform band. See `06_shoreline.py`.
- **Denny Hill.** Drawn as the earth the five regrades removed (1898–99, 1903–06, 1906–08, 1908–11, 1929–30), standing on today's ground at 1.6× its true height. The surface is an estimate, not a survey: a smooth shape fitted to the recorded cuts (107 ft at 4th & Blanchard, 89 ft east of 5th, 17 ft on 1st Avenue, about 60 ft at Denny Park) and scaled to each regrade's reported volume (`src/regrade-field.js`; the two big regrades come out 5% and 17% over). Start and finish dates are recorded; the route each cut took across its blocks, the spite mounds, the giants, the conveyor and the scows are illustrative. Lost buildings on the hill go when the cut reaches them, and surviving buildings dated before their lot was cut are held back until it was.
- **The backdrop.** Past King County and Bainbridge Island the map ends in cloud. The mountains are real elevation data (Mapzen/AWS terrain tiles) but everything outside the mapped rectangle is pulled in to about a third of its true distance and relief is exaggerated 1.4-1.9x. Inside the county, relief is height above the valley floors and is flattened wherever there are buildings.
- **The Great Fire** (`src/fire.js`) is played hour by hour: the timeline slows so that 2:30 pm on 6 June to dawn on 7 June 1889 takes about 45 seconds. Recorded: the origin, the times of the main fixes (four blocks by 4 pm, Occidental Hotel about 6:20, across Yesler Way minutes later, out about 3 am), what was saved, and the outline of the burnt district. Interpolated: when the front reached each lot between those fixes. The lots themselves are the illustrative ones below.
- **Lost buildings** (the pre-1889 wooden town, early villages, Hooverville) are plausible lots laid along today's streets by `05_scene.py`. They appear as census population grows and vanish in the 1889 fire, the regrades, or when the building standing there today was built. They are not surveyed footprints.
- **Bainbridge Island** (`src/bainbridge.js`). The Port Blakely and Port Madison mills, the Hall Brothers yards, the creosote works, the Eagledale dock, Fort Ward's batteries and Station S antennas, the Battle Point towers, the Rich Passage submarine net and the Agate Pass Bridge are hand-placed at their recorded dates with illustrative shapes. The company towns, Yama and Nagaya are generated lots like the other lost buildings. The population readout still counts King County only.
- **Story animations** (`src/vignettes.js`). The events, dates, ships and head counts are from the record; routes, the position of each figure and shot, and the fathom marks in the sounding scene are invented.
- **Hip roofs and colours** on small buildings are generated from each footprint's bounding box and era.
- **Ships, trains, aircraft and traffic** are period-typical models on fixed routes, sped up and enlarged when zoomed out.
- **Landmarks** (Yesler's mill, Territorial University, Denny Hotel, Kingdome, Viaduct, Space Needle, Great Wheel, runways) are hand-placed.

## Suggestions

The **Suggest** button lets a visitor pin a spot and ask for an addition or a correction. Requests are inserted into `seattle_requests` in the the-blacks-ai Supabase project (`supabase/requests.sql`): the public key can insert and nothing else, and at most 150 rows are accepted in any 24 hours. Read them in the Supabase table editor.
