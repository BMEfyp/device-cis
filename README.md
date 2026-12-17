# 裝置維修 CIS (device maintenance)

MVP slice: biomedical equipment registry + QR/barcode lookup for Hololens FYP.

## Local

```bash
env -u DATABASE_URL npm run dev
```

Uses PGlite in `.pglite/` when `DATABASE_URL` is unset.

## Try scan → device

- Web: `/scan?code=CIS-QR-INF-1001`
- Path: `/devices/by-code/CIS-QR-INF-1001`
- API: `GET /api/devices/by-code/CIS-QR-INF-1001`

Sample payloads: `CIS-QR-INF-1001`, `CIS-QR-MON-2042`, `CIS-QR-VENT-3017`.

## Unity object separator

Drop-in Unity scripts that detach an object into components (e.g. water bottle → cap + body). See [`unity/ObjectSeparator/README.md`](unity/ObjectSeparator/README.md).

## Out of scope (this slice)

Manuals / PM / passes UI (beyond current ops UI), full HoloLens app shell, HL7 FHIR patient resources, remote assist.
