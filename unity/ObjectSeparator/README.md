# Object Separator (Unity / HoloLens 2)

Detach an object into components, **hold one part**, and **place it** where you want — for example a water bottle into **cap** and **body**.

## Install

1. Copy the `ObjectSeparator` folder into your Unity project under `Assets/`  
   (e.g. `Assets/ObjectSeparator/`).
2. Open any scene (or create an empty one).

## HoloLens 2 workflow

```text
Look / point at a part  →  air-tap (or click) to separate & hold
Move your head / hand   →  part follows
Look at a surface       →  air-tap again to place it there
```

### Quick demo (Editor or device)

1. Create an empty GameObject.
2. Add `WaterBottleDemoBuilder`.
3. Press **Play** — the bottle starts **centered in the HoloLens 2 view** (about 1 m in front of your head).

`ViewCenterPlacer` does this for any object: add it to your model root, or use the editor menu which adds it automatically.

| Input | Action |
| --- | --- |
| Click / air-tap a part | Separate that part and **hold** it |
| Click / air-tap again | **Place** it on the surface under the ray (or at the hold pose) |
| `F` | Drop the held part right where it is |
| `R` | Reassemble the focused object |
| `Space` / `C` / `B` | Legacy separate-all / cap / body (desktop controller) |

On device, wire your MRTK / XR **select** (air-tap / pinch) to `HololensPartInteractor.SelectPressed()`.

### Recommended scene setup for HoloLens 2

```text
WaterBottle                 ← SeparableObject + HololensPartInteractor
├── Body                    ← SeparablePart + PartInteractionBridge (+ collider)
└── Cap                     ← SeparablePart + PartInteractionBridge (+ collider)
```

Editor shortcut:

1. Select the parent model.
2. **GameObject → Object Separator → Make Separable Object**
3. (Optional) **GameObject → Object Separator → Add HoloLens Hold-Place Interactor**

### Wire MRTK / XR input

`PartInteractionBridge` exposes Inspector-callable methods — no MRTK package reference required:

| Method | Use |
| --- | --- |
| `HoldThisPart()` | OnClick / SelectEntered on that part |
| `PlaceHeldPart()` | Second select / release |
| `SelectPressed()` | Global air-tap toggle (hold ↔ place) |
| `SeparateThisPart()` | Detach only, no hold |
| `ReassembleThisPart()` | Snap this part back |

**MRTK3 example:** on each part’s Interactable / select event, call `PartInteractionBridge.HoldThisPart()`. On a global “confirm” or second select, call `HololensPartInteractor.PlaceHeldPart()`.

Or drive everything from one place:

```csharp
hololensPartInteractor.SelectPressed(); // toggle hold / place
```

Set `HololensPartInteractor.rayOrigin` to:

- **Main Camera** for head gaze, or
- your **hand ray** transform for far pointer interaction.

## Use your own model

Parent child meshes for each component, then run the editor menu above.

On each `SeparablePart`:

- **Part Id** — `"cap"`, `"body"`, …
- **Separation Direction** — local push direction (desktop impulse mode)
- **Keep Placed Kinematic** — leave on for HoloLens so placed parts stay put

## Code API

```csharp
using ObjectSeparator;

SeparableObject bottle = FindObjectOfType<SeparableObject>();
Transform handOrGazeAnchor = /* your hold anchor */;

// Separate one part and hold it
bottle.HoldPart("cap", handOrGazeAnchor);

// Place it somewhere in the room
bottle.PlacePart("cap", hitPoint, hitRotation);

// Or drive a single part directly
SeparablePart cap = /* ... */;
cap.SeparateAndHold(handOrGazeAnchor);
cap.PlaceAt(worldPos, worldRot);
cap.Reassemble();
```

## Files

| Path | Role |
| --- | --- |
| `Scripts/SeparablePart.cs` | Detach / hold / place / reassemble one component |
| `Scripts/SeparableObject.cs` | Parent API for all parts |
| `Scripts/HololensPartInteractor.cs` | Gaze/ray hold → place loop (HoloLens + Editor) |
| `Scripts/PartInteractionBridge.cs` | MRTK/UI event hooks |
| `Scripts/ViewCenterPlacer.cs` | Places object in center of HoloLens view on start |
| `Scripts/ObjectSeparatorController.cs` | Desktop click / keyboard helpers |
| `Scripts/ObjectSeparatorHud.cs` | On-screen help |
| `Examples/WaterBottleDemoBuilder.cs` | Primitive bottle demo |
| `Editor/SeparableObjectSetup.cs` | Menu items to auto-wire a hierarchy |
