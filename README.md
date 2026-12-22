# La Prospe through time

A phone-first map of Prosperidad and Ciudad Jardín (Madrid) from the 1900s to today. Old plans and aerial
photos can be seen as scanned, redrawn with readable names, or both, with today's map on top. Tapping a spot
shows what each map names there. A private photo collection opens with a password. It is a static site: serve
this folder (`python3 -m http.server`). It speaks Spanish and English (`lang.js`).

- `maps/` pieces of each map; `data.js` says which map belongs to which decade.
- `history/YEAR.json` streets, places and shapes read by eye from each plan, lined up with today's streets by
  their crossings (`tools/build_history.py`, `tools/straight.py`). The 1900 plan is the least exact, about 8 m
  off at a typical crossing. Numbered buildings on the 1900 and 1910 plans are named from their printed keys;
  the 1900 key is in the "Guía de Madrid y pueblos colindantes" (CSIC, Simurg). Doubtful readings are marked.
- `history/now.json` today's names (`tools/build_now.py`) and `history/buildings.json` standing buildings with
  their year of construction in the cadastre (`tools/build_buildings.py`). Demolished buildings are not in it.
- `history/stories.json` short histories of places in Spanish and English, each with its sources (the ⓘ on the map).
- `photos/` encrypted files only (AES-GCM). `lock.js` opens them; `tools/lock_photos.js` creates them from an
  unlocked folder that must stay out of this public repository.

Maps and aerial photos: Instituto Geográfico Nacional / SCNE, CC BY 4.0. Addresses and places: Ayuntamiento de
Madrid, CC BY 4.0. Buildings: Dirección General del Catastro. Map library: Leaflet (BSD-2, see
`vendor/leaflet-LICENSE`).
