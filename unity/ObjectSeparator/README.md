# Object Separator (Unity)

Detach an object into its components at runtime — for example a water bottle into **cap** and **body**. Designed as a drop-in toolkit for Unity / HoloLens demos.

## Install

1. Copy the `ObjectSeparator` folder into your Unity project under `Assets/`  
   (e.g. `Assets/ObjectSeparator/`).
2. Open any scene (or create an empty one).

## Quick demo (no custom mesh)

1. Create an empty GameObject.
2. Add `WaterBottleDemoBuilder`.
3. Press **Play**.

You get a primitive bottle (cap + body). Controls:

| Input | Action |
| --- | --- |
| Left click / tap a part | Separate that part |
| `Space` | Separate all parts |
| `R` | Reassemble |
| `C` | Separate cap only |
| `B` | Separate body only |

## Use your own model (recommended)

Model the object as a **parent** with **child meshes** for each component:

```text
WaterBottle          ← add SeparableObject
├── Body             ← add SeparablePart (id: body)
└── Cap              ← add SeparablePart (id: cap)
```

### Editor shortcut

1. Select the parent (`WaterBottle`).
2. Menu: **GameObject → Object Separator → Make Separable Object**.

That adds `SeparableObject` on the parent, `SeparablePart` on each mesh child, and convex colliders if missing.

### Inspector tips

On each `SeparablePart`:

- **Part Id** — stable key used in code (`"cap"`, `"body"`).
- **Separation Direction** — local push direction when detaching.
- **Separation Force** — impulse strength.
- Cyan gizmo arrow shows the detach direction when the part is selected.

Optionally add `ObjectSeparatorController` (and `ObjectSeparatorHud`) to the parent or to a manager object, then assign the `SeparableObject` as **Target**.

## Code API

```csharp
using ObjectSeparator;

SeparableObject bottle = FindObjectOfType<SeparableObject>();

bottle.SeparateAll();           // detach every part with physics impulse
bottle.SeparatePart("cap");     // detach one part by id
bottle.ReassembleAll();         // snap everything back
bottle.ReassemblePart("cap");

bottle.PartSeparated += (obj, part) =>
{
    Debug.Log($"{part.DisplayName} left {obj.ObjectName}");
};
```

For HoloLens / XR, skip the mouse controller and call `SeparatePart` / `SeparateAll` from your existing air-tap or XR Interaction select handlers.

## Files

| Path | Role |
| --- | --- |
| `Scripts/SeparablePart.cs` | One detachable component |
| `Scripts/SeparableObject.cs` | Parent that owns the parts |
| `Scripts/ObjectSeparatorController.cs` | Click / keyboard demo input |
| `Scripts/ObjectSeparatorHud.cs` | On-screen help |
| `Examples/WaterBottleDemoBuilder.cs` | Builds a primitive bottle at runtime |
| `Editor/SeparableObjectSetup.cs` | Menu item to auto-wire a hierarchy |
