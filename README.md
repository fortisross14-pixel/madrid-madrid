# La Prospe through time

A phone-first map of Prosperidad and Ciudad Jardín (Madrid) from the 1900s to today. Old plans and aerial
photos sit under a semi-transparent modern map; a slider moves by decade. A private photo collection opens
with a password. It is a static site: serve this folder (`python3 -m http.server`).

- `maps/` pieces of each map, `data.js` which map belongs to which decade. "Clear" versions of 1900 and 1910
  are redrawn by `tools/redraw.py` from the colours of the original plans, so shapes are approximate.
- `photos/` encrypted files only (AES-GCM). `lock.js` opens them; `tools/lock_photos.js` creates them from an
  unlocked folder that must stay out of this public repository.

Maps and aerial photos: Instituto Geográfico Nacional / SCNE, CC BY 4.0. Addresses: Ayuntamiento de Madrid,
CC BY 4.0. Map library: Leaflet (BSD-2, see `vendor/leaflet-LICENSE`).
