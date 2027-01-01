# Sofia Travel · Public transport in Sofia

[Plan a journey](https://sofia-travel.vankata034.chatgpt.site/en.html) · [Routing engine](dist/engine.js) · [Walking connections](dist/walking.js)

Choose a starting point and destination on the map, compare routes and check where vehicles are currently running. The interface is available in English and Bulgarian.

![Sofia Travel with live vehicle markers and a route planner](docs/preview.webp)

## How it works

A Web Worker processes timetable data and searches for connections while the Leaflet map stays interactive. The app combines scheduled trips, walking segments and available real-time updates from [Sofia Traffic](https://gtfs.sofiatraffic.bg/). The live view can be incomplete when a feed is unavailable.

**Try it** — Plan a trip from Central Railway Station to Serdika. Inspect the stops, then switch to the live map and filter by vehicle type.

## Run locally

Run `python -m http.server 8000 --directory dist` from the repository root and open [the English interface](http://localhost:8000/en.html). The transit feeds and map tiles require internet access.

After editing the Bulgarian source or [translation dictionary](english.json), run `node build.cjs` to regenerate the English files.

## Credits

Transit data by Sofia Traffic. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Bundled licenses for [Leaflet](dist/leaflet-license.txt) and [fflate](dist/fflate-license.txt).
