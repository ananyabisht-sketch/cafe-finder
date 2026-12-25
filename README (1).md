# Cafe Finder

A web app to find cafes near you or in any area, using live OpenStreetMap data.

## Features
- Search by area name or use your current location
- Choose a 1, 2 or 5 km radius
- Filter by Wi-Fi, outdoor seating and listed opening hours
- Results sorted by distance, shown on a map and in a list
- Directions in Google Maps or Apple Maps

## Built with
HTML, CSS, JavaScript, [Leaflet](https://leafletjs.com), [Overpass API](https://overpass-api.de) (cafe data), [Photon](https://photon.komoot.io) (area search) and [CARTO](https://carto.com) (map tiles)

## Run locally
```
python -m http.server 8000
```
Open `http://localhost:8000`.

## Project structure
```
index.html   page layout
style.css    styling
script.js    search, filters and map
```

## Limitations
Cafe details come from OpenStreetMap volunteers, so some cafes, hours or amenities may be missing.
