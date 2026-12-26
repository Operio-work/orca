# Avatars

ORCA includes the free Orbi avatar set. To add a set, place a directory at `~/.config/operio-orca/avatars/<id>/` (or under the configured `OPERIO_ORCA_CONFIG_DIR/avatars/<id>/`). Add `set.json` and WebP files named `<look>-<pose>-<64|128|256>.webp` and optionally `<look>-<pose>-tile-<128|256>.webp`. Set IDs and look IDs use lowercase letters, digits, `_` and `-`; IDs start with a letter. The version 1 manifest requires `id`, `version`, localized `label` values for `en`, `es`, `fr`, `pt`, and `it`, a unique `looks` array, all six poses (`idle`, `working`, `blocked`, `done`, `talking`, `unknown`), `tier` (`free` or `managed`), `license` (`brand`), and a Markdown `notice` filename. ORCA serves only files matching the declared look and supported size/pose names. Restart is not required; refresh the page after copying a set.

Example:

```json
{"id":"orbi-pro","version":1,"label":{"en":"Orbi Pro","es":"Orbi Pro","fr":"Orbi Pro","pt":"Orbi Pro","it":"Orbi Pro"},"looks":["dev"],"poses":["idle","working","blocked","done","talking","unknown"],"tier":"managed","license":"brand","notice":"LICENSE-ART.md"}
```

## Installing an extra set

An avatar set can be installed from a JSON bundle on standard input:

```sh
operio-orca avatars add < avatar-set.json
operio-orca avatars list
operio-orca avatars remove orbi-pro
```

The bundle has a `set` manifest and a `files` object. Each value is a base64 string. External set IDs must match `[a-z][a-z0-9-]{1,31}`. Avatar filenames must follow the names in the manifest, for example `dev-idle-128.webp` or `dev-idle-tile-128.webp`. Include the file named by `set.notice`, which is `LICENSE-ART.md` for a brand set. Each WebP may be at most 512 KB; a bundle may contain at most 1,000 files and 16 MB total, and the notice may be at most 32 KB.

```json
{
  "set": {
    "id": "orbi-pro", "version": 1,
    "label": { "en": "Orbi Pro", "es": "Orbi Pro", "fr": "Orbi Pro", "pt": "Orbi Pro", "it": "Orbi Pro" },
    "looks": ["dev"],
    "poses": ["idle", "working", "blocked", "done", "talking", "unknown"],
    "tier": "managed", "license": "brand", "notice": "LICENSE-ART.md"
  },
  "files": {
    "dev-idle-128.webp": "<base64 WebP bytes>",
    "LICENSE-ART.md": "<base64 UTF-8 text>"
  }
}
```

ORCA checks paths, declared looks and poses, WebP signatures, and size limits before installing. It writes into a temporary directory before replacing the installed set. The running server discovers installed or removed sets on its next avatar-set request; no restart is needed. A saved Admin selection takes priority. Without one, ORCA prefers a `managed` tier set, then the built-in `orbi` set.
