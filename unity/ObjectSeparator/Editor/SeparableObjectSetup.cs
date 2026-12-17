#if UNITY_EDITOR
using UnityEditor;
using UnityEngine;

namespace ObjectSeparator.Editor
{
    /// <summary>
    /// Editor helpers to turn selected child meshes into a separable object.
    /// </summary>
    public static class SeparableObjectSetup
    {
        [MenuItem("GameObject/Object Separator/Make Separable Object", false, 10)]
        private static void MakeSeparableObject(MenuCommand command)
        {
            GameObject root = command.context as GameObject;
            if (root == null)
            {
                root = Selection.activeGameObject;
            }

            if (root == null)
            {
                EditorUtility.DisplayDialog(
                    "Object Separator",
                    "Select a parent GameObject that has child meshes (e.g. Cap and Body).",
                    "OK");
                return;
            }

            SeparableObject separable = root.GetComponent<SeparableObject>();
            if (separable == null)
            {
                separable = Undo.AddComponent<SeparableObject>(root);
            }

            int created = 0;
            foreach (Transform child in root.transform)
            {
                if (child.GetComponent<MeshFilter>() == null &&
                    child.GetComponent<Collider>() == null)
                {
                    continue;
                }

                SeparablePart part = child.GetComponent<SeparablePart>();
                if (part == null)
                {
                    part = Undo.AddComponent<SeparablePart>(child.gameObject);
                    created++;
                }

                string id = child.name.Trim().ToLowerInvariant().Replace(" ", "_");
                part.Configure(
                    id: id,
                    label: child.name,
                    direction: GuessDirection(child),
                    force: 2.5f);

                EnsureCollider(child.gameObject);

                if (child.GetComponent<PartInteractionBridge>() == null)
                {
                    Undo.AddComponent<PartInteractionBridge>(child.gameObject);
                }
            }

            if (root.GetComponent<HololensPartInteractor>() == null)
            {
                Undo.AddComponent<HololensPartInteractor>(root);
            }

            if (root.GetComponent<ViewCenterPlacer>() == null)
            {
                Undo.AddComponent<ViewCenterPlacer>(root);
            }

            separable.RefreshParts();
            EditorUtility.SetDirty(separable);

            Debug.Log(
                $"[Object Separator] Prepared '{root.name}' with {separable.Parts.Count} part(s) " +
                $"({created} new SeparablePart component(s)). Hololens hold/place + view-center placer added.",
                root);
        }

        [MenuItem("GameObject/Object Separator/Make Separable Object", true)]
        private static bool ValidateMakeSeparableObject()
        {
            return Selection.activeGameObject != null;
        }

        [MenuItem("GameObject/Object Separator/Add HoloLens Hold-Place Interactor", false, 11)]
        private static void AddHololensInteractor()
        {
            GameObject root = Selection.activeGameObject;
            if (root == null)
            {
                return;
            }

            if (root.GetComponent<HololensPartInteractor>() == null)
            {
                Undo.AddComponent<HololensPartInteractor>(root);
            }

            foreach (SeparablePart part in root.GetComponentsInChildren<SeparablePart>(true))
            {
                if (part.GetComponent<PartInteractionBridge>() == null)
                {
                    Undo.AddComponent<PartInteractionBridge>(part.gameObject);
                }
            }
        }

        [MenuItem("GameObject/Object Separator/Add HoloLens Hold-Place Interactor", true)]
        private static bool ValidateAddHololensInteractor()
        {
            return Selection.activeGameObject != null;
        }

        private static Vector3 GuessDirection(Transform child)
        {
            if (child.localPosition.y > 0.05f)
            {
                return Vector3.up;
            }

            if (child.localPosition.y < -0.05f)
            {
                return Vector3.down;
            }

            Vector3 flat = new Vector3(child.localPosition.x, 0f, child.localPosition.z);
            return flat.sqrMagnitude > 0.0001f ? flat.normalized : Vector3.up;
        }

        private static void EnsureCollider(GameObject go)
        {
            if (go.GetComponent<Collider>() != null)
            {
                return;
            }

            MeshFilter filter = go.GetComponent<MeshFilter>();
            if (filter != null && filter.sharedMesh != null)
            {
                MeshCollider meshCollider = Undo.AddComponent<MeshCollider>(go);
                meshCollider.sharedMesh = filter.sharedMesh;
                meshCollider.convex = true;
            }
            else
            {
                Undo.AddComponent<BoxCollider>(go);
            }
        }
    }
}
#endif
