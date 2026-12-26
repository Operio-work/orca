# Avatars

ORCA includes the free Orbi avatar set. To add a set, place a directory at `~/.config/operio-orca/avatars/<id>/` (or under the configured `OPERIO_ORCA_CONFIG_DIR/avatars/<id>/`). Add `set.json` and WebP files named `<look>-<pose>-<64|128|256>.webp` and optionally `<look>-<pose>-tile-<128|256>.webp`. Set IDs and look IDs use lowercase letters, digits, `_` and `-`; IDs start with a letter. The version 1 manifest requires `id`, `version`, localized `label` values for `en`, `es`, `fr`, `pt`, and `it`, a unique `looks` array, all six poses (`idle`, `working`, `blocked`, `done`, `talking`, `unknown`), `tier` (`free` or `managed`), `license` (`brand`), and a Markdown `notice` filename. ORCA serves only files matching the declared look and supported size/pose names. Restart is not required; refresh the page after copying a set.

Example:

```json
{"id":"orbi-pro","version":1,"label":{"en":"Orbi Pro","es":"Orbi Pro","fr":"Orbi Pro","pt":"Orbi Pro","it":"Orbi Pro"},"looks":["dev"],"poses":["idle","working","blocked","done","talking","unknown"],"tier":"managed","license":"brand","notice":"LICENSE-ART.md"}
```
