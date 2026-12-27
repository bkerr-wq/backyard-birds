# Backyard Birds Live

A pixel-art bird display for phones that listens through the microphone and names real birds with BirdNET.

Open `index.html` over HTTPS, tap LISTEN, allow the microphone and location.

## Credits

- Bird sound model: BirdNET, K. Lisa Yang Center for Conservation Bioacoustics, Cornell Lab of Ornithology. Licensed CC BY-NC-SA 4.0 (non-commercial use only). https://github.com/kahst/BirdNET-Analyzer
- Browser version of BirdNET (birdnet2.js and the converted models): https://github.com/georg95/birdnet-web
- TensorFlow.js 4.22.0 (Apache 2.0).
- Camp species list: Atlas of Living Australia occurrence records.

### Expanded recognition

BirdNET+ V3.0 Global 10K FP16 BNL by the BirdNET team; audio inference runs locally using ONNX Runtime Web 1.30.0. Predictions are not confirmed sightings. The unchanged acoustic model bytes are split into static assets and rebuilt in the browser. Its [model licence](models/birdnet-v3/MODEL_LICENSE) and [acceptable-use policy](models/birdnet-v3/ACCEPTABLE_USE.md) accompany the weights. The earlier TensorFlow model is only used for the local geographic filter. ONNX Runtime Web is [MIT licensed](models/birdnet-v3/ORT-LICENSE.txt). The app is not an official BirdNET product.

## Reference bird calls

Tap **Play call** on a bird card; use headphones outdoors. Playback pauses bird matching so the microphone does not count the speaker.

- Australian Magpie: [Magpiesong](https://commons.wikimedia.org/wiki/File:Magpiesong.ogg) by Meganesia, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The bundled 12-second AAC mono excerpt with short fades is available under that same licence.
- Laughing Kookaburra: [LaughingKookaburra](https://commons.wikimedia.org/wiki/File:LaughingKookaburra.ogg) by Kuco, released into the public domain. The bundled version is a 12-second AAC mono excerpt with short fades.
- Other cards look up matching research-grade observations with playable CC0 or CC BY recordings via iNaturalist. The player shows the recording credit and source when available. Only the species name and fixed filters are sent to iNaturalist, not microphone audio or location.

Run the regression checks with `node --test *.test.cjs`.

To move your manually marked sightings into the family trip map, open **? → How it works → Export spotted birds**, save the file, and import it from the map’s **Birds** panel. The export contains only bird names and local dates, not GPS, audio or the detection log.

### v1.5.0
Birdex keeps the scene collection and adds **All sightings** (one row per confirmed species) and **By place** (saved sighting dates and named stops). Mark a bird with **We spotted one!** and type an optional place. Old sightings without a location remain visible. Everything stays on this device; the trip export remains unchanged.

### v1.7.0
- The catalogue grows from 57 to 110 drawn birds. The additions are among the birds most recorded within 25 km of Melbourne, Sydney and Brisbane in the Atlas of Living Australia, plus the chicken.
- The new **All** tab in the Birdex shows the whole catalogue, with birds you have heard or spotted first. Tap any bird to see it larger, play its call, or mark one you saw but did not hear.
- Heard birds no longer disappear from the Birdex when the app is closed. Birds that vanished earlier come back.
- The other tabs are now Nearby, Scene, Spotted (was All sightings) and Places (was By place).
- History recorded under a generic drawing moves to the new drawing.
- The location filter now recognises birds whose scientific name has changed since the area model was made.

### v1.8.0
- The catalogue grows from 110 to 200 drawn birds, chosen mostly from those most recorded around Perth, Darwin, Cairns, Alice Springs and Hobart in the Atlas of Living Australia.
- 25 new silhouettes, including emu, cassowary, crane, goose, grebe, stilt, avocet, barn owl, budgerigar and cockatiel.
- 22 catalogued birds are missing from the area model, so with location on they still need a BirdNET score of at least 90%.

### v1.9.0
- The catalogue grows from 200 to 544 drawn birds, all of them Australian birds that the BirdNET model can name. Eight new silhouettes, including quail, godwit, nightjar and grasswren. Close relatives share a silhouette and differ by colour.
- The **All** tab has a search box for common or scientific names.
- Up to 15 birds can be on screen at once (was 7), set by `MAX_BIRDS`. Each scene needs at least that many landing spots.
- 121 catalogued birds are missing from the area model, so with location on they need a BirdNET score of at least 90%.

### v1.9.1
- **Nearby** is opt-in and shows the 50 birds most recorded within 10 km in the Atlas of Living Australia, with drawings and record counts.
- With Nearby on, the **Scene** tab lists only birds recorded in your area that suit that habitat, including migrants from any season. Species with very few records for the area are left out.
- While the app is not listening, up to 9 local birds visit the scene. They are never saved as heard. While listening, only birds the app hears will land.
- The area sent to the Atlas is rounded to 0.02 degrees (about 2 km; it was about 11 km), so the app asks for permission again. The last list is kept for offline use.

### v1.9.2
- **See a photo** on a bird card opens up to eight photos in a window inside the app, with the photographer's credit and licence. They come from research-grade iNaturalist observations under CC0, CC BY, CC BY-SA, CC BY-NC or CC BY-NC-SA. Only the bird's name is sent, and only when the button is tapped.
- The Spotted tab is gone. **All** now starts with spotted birds, then heard birds, then birds still to find.
- **Places** shows pictures instead of a list, and each card lists every place and date the bird was spotted.

### v1.9.3
- The catalogue grows from 544 to 655 drawn birds. 28 of them are not in the BirdNET model (`mute:true`). They are listed at the end of All under **Can't be heard in the app** and can be marked by eye.
- **Seasons:** Nearby also asks the Atlas for records from this month and the months either side. Birds with under 6% of their yearly records in that window do not visit the scene. Everything is still listed.
- **Migrants:** 80 birds carry a migration type (`MIGRANTS`). Cards and labels show arriving, here, leaving or away. Timings are a general guide and local Atlas records override them.
- **Save for offline** (in Nearby) keeps one photo and one call for each of the top 50 local birds, at about one iNaturalist request a second.
- **Harder-to-hear birds:** birds missing from the area model needed a 90% score. They now pass at the normal score if the Atlas records them nearby.
- Bird cards link to the Atlas species page, which lists First Nations language names, with language and source, where communities have shared them there. The app does not copy those names.

### v1.9.4
- The app opens on a pixel map of Australia, with the season, the way into each scene and up to six migrants of the season. **MAP** brings it back. The coastline is Natural Earth (public domain). No internal borders are drawn.
- **Map through the seasons** on each bird card shows Atlas of Living Australia records in one-degree squares for summer, autumn, winter and spring, on one shared colour scale.
- **First Nations names** on each bird card opens names with their language and source. They are looked up live in the Atlas when tapped and never saved, so changes made by communities there carry through. Only names the Atlas marks as traditional knowledge, with an identified language, are shown.
- Language names and codes come from AIATSIS Austlang (CC BY 4.0). The AIATSIS map of Indigenous Australia is not used here, as it needs a licence.

### v1.9.5
- The opening map shows 840 First Nations languages as points. Tap it for a closer map with names, or search all 1,209 listed languages. It works offline.
- Names, codes and points are from the [AIATSIS Austlang dataset](https://data.gov.au/data/dataset/austlang-dataset-001) (CC BY 4.0). Capitals and footnote marks were tidied and points rounded to two decimals. 369 languages have no published point, so search lists them without one.
- Points are approximate and are not boundaries. The app does not say whose Country someone is on. The AIATSIS map of Indigenous Australia is still not used, as it needs a licence.
- `maps-v194.js` stays for phones that still hold the older page.

### v1.9.6
- The app now asks the host for the current page each time, instead of accepting a browser copy up to 10 minutes old. It also checks when you return to it.
- The opening map starts clean. **Show First Nations languages** adds the points and the closer map, and the choice is remembered on the device. `maps-v195.js` stays for phones that still hold v1.9.5.
- When a new version is stored and ready, a button offers it. Nothing reloads by itself, so listening is never interrupted.

### v1.9.7
- A content security policy limits the page to its own files, iNaturalist, the Atlas of Living Australia and the font host. A new outside service must be added to the policy in `index.html`, or the browser will block it.

To add a bird: draw or reuse a 12 × 11 grid in `SPR`, add an entry to `SP` using its familiar name, add its scientific name to `SCI`, and add the BirdNET name to `AKA` if it differs. `catalogue.test.cjs` checks each of these.
