# Assets and configuration still needed

| What | Where | Notes |
| --- | --- | --- |
| Selected Work video (about 10 s) | `public/videos/selected-work.mp4` | See `docs/HERO-VIDEO.md` for the ffmpeg command |
| Video poster (first frame) | `public/videos/selected-work-poster.jpg` | Shown while loading, with reduced motion, or if the video is missing |
| Owner portrait | `public/images/owner-portrait.jpg` | 3:4 portrait works best. Until it exists the About page shows a placeholder |
| Exact map pin | env var `MAP_EMBED_URL` | In Google Maps: Share, Embed a map, copy only the `src` of the iframe. Without it the map is searched from the studio address saved in admin Settings |
| Studio address | admin Settings, contact section | The map and About/Contact pages use it |
| Client email on bookings | automatic | Email is now required on the booking form, so every client gets a confirmation |

Services do not have a photo field in the database yet, so the services page shows a plum placeholder with the first letter of each service. Adding real service photos needs a new image column and an upload field in admin Services.
