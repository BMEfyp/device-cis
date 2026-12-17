using UnityEngine;

namespace ObjectSeparator.Examples
{
    /// <summary>
    /// Spawns a primitive water bottle (cap + body) so you can try separation
    /// without importing a custom mesh. On play, the bottle is centered in the
    /// HoloLens 2 / main-camera view.
    /// </summary>
    public class WaterBottleDemoBuilder : MonoBehaviour
    {
        [SerializeField] private bool buildOnAwake = true;
        [Tooltip("Legacy desktop separate-only controller. Leave off when using the HoloLens hold/place interactor.")]
        [SerializeField] private bool addController = false;
        [Tooltip("Adds HololensPartInteractor for separate → hold → place (works with mouse in Editor too).")]
        [SerializeField] private bool addHololensInteractor = true;
        [Tooltip("Place the bottle in the center of the HoloLens / camera view when play starts.")]
        [SerializeField] private bool centerInHololensView = true;
        [SerializeField] private float viewDistance = 1.0f;
        [SerializeField] private Material bodyMaterial;
        [SerializeField] private Material capMaterial;
        [SerializeField] private Color bodyColor = new Color(0.25f, 0.65f, 0.95f, 0.85f);
        [SerializeField] private Color capColor = new Color(0.15f, 0.15f, 0.18f, 1f);

        private SeparableObject builtObject;

        private void Awake()
        {
            if (buildOnAwake)
            {
                Build();
            }
        }

        [ContextMenu("Build Water Bottle")]
        public SeparableObject Build()
        {
            if (builtObject != null)
            {
                return builtObject;
            }

            GameObject root = new GameObject("WaterBottle");
            root.transform.SetParent(transform, false);
            root.transform.localPosition = Vector3.zero;

            SeparableObject separable = root.AddComponent<SeparableObject>();

            GameObject body = CreateCylinder(
                "Body",
                root.transform,
                new Vector3(0f, 0.55f, 0f),
                new Vector3(0.35f, 0.55f, 0.35f),
                ResolveMaterial(bodyMaterial, bodyColor));

            SeparablePart bodyPart = body.AddComponent<SeparablePart>();
            bodyPart.Configure(
                id: "body",
                label: "Bottle Body",
                direction: Vector3.down,
                force: 1.2f,
                torque: 0.15f,
                partMass: 0.45f);
            body.AddComponent<PartInteractionBridge>();

            GameObject cap = CreateCylinder(
                "Cap",
                root.transform,
                new Vector3(0f, 1.22f, 0f),
                new Vector3(0.22f, 0.08f, 0.22f),
                ResolveMaterial(capMaterial, capColor));

            SeparablePart capPart = cap.AddComponent<SeparablePart>();
            capPart.Configure(
                id: "cap",
                label: "Bottle Cap",
                direction: Vector3.up,
                force: 2.8f,
                torque: 0.55f,
                partMass: 0.08f);
            cap.AddComponent<PartInteractionBridge>();

            // Optional neck ring for visual clarity (not a separable part).
            GameObject neck = CreateCylinder(
                "Neck",
                root.transform,
                new Vector3(0f, 1.08f, 0f),
                new Vector3(0.18f, 0.08f, 0.18f),
                ResolveMaterial(bodyMaterial, bodyColor));
            Object.Destroy(neck.GetComponent<Collider>());

            separable.RefreshParts();
            builtObject = separable;

            if (addHololensInteractor)
            {
                root.AddComponent<HololensPartInteractor>();
            }

            if (addController)
            {
                ObjectSeparatorController controller = root.AddComponent<ObjectSeparatorController>();
                controller.SetTarget(separable);
            }

            if (addHololensInteractor || addController)
            {
                ObjectSeparatorHud hud = root.AddComponent<ObjectSeparatorHud>();
                hud.SetTarget(separable);
            }

            EnsureLight();

            if (centerInHololensView)
            {
                ViewCenterPlacer placer = root.AddComponent<ViewCenterPlacer>();
                placer.Configure(viewDistance);
            }
            else
            {
                // Desktop fallback: keep bottle at origin and frame an Editor camera around it.
                EnsureGround();
                FrameCamera(root.transform);
            }

            return separable;
        }

        private static GameObject CreateCylinder(
            string name,
            Transform parent,
            Vector3 localPosition,
            Vector3 localScale,
            Material material)
        {
            GameObject go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPosition;
            go.transform.localScale = localScale;

            MeshRenderer renderer = go.GetComponent<MeshRenderer>();
            if (renderer != null && material != null)
            {
                renderer.sharedMaterial = material;
            }

            return go;
        }

        private Material ResolveMaterial(Material preferred, Color color)
        {
            if (preferred != null)
            {
                return preferred;
            }

            Shader shader = Shader.Find("Universal Render Pipeline/Lit");
            if (shader == null)
            {
                shader = Shader.Find("Standard");
            }

            if (shader == null)
            {
                shader = Shader.Find("Diffuse");
            }

            Material material = new Material(shader);
            if (material.HasProperty("_Color"))
            {
                material.color = color;
            }

            if (material.HasProperty("_BaseColor"))
            {
                material.SetColor("_BaseColor", color);
            }

            return material;
        }

        private static void EnsureGround()
        {
            if (GameObject.Find("DemoGround") != null)
            {
                return;
            }

            GameObject ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
            ground.name = "DemoGround";
            ground.transform.position = Vector3.zero;
            ground.transform.localScale = new Vector3(2f, 1f, 2f);
        }

        private static void EnsureLight()
        {
            if (FindExistingLight() != null)
            {
                return;
            }

            GameObject lightGo = new GameObject("Directional Light");
            Light light = lightGo.AddComponent<Light>();
            light.type = LightType.Directional;
            lightGo.transform.rotation = Quaternion.Euler(50f, -30f, 0f);
        }

        private static void FrameCamera(Transform focus)
        {
            Camera cam = Camera.main;
            if (cam == null)
            {
                GameObject camGo = new GameObject("Main Camera");
                cam = camGo.AddComponent<Camera>();
                cam.tag = "MainCamera";
                camGo.AddComponent<AudioListener>();
            }

            cam.transform.position = focus.position + new Vector3(1.4f, 1.2f, -1.8f);
            cam.transform.LookAt(focus.position + Vector3.up * 0.7f);
        }

        private static Light FindExistingLight()
        {
#if UNITY_2023_1_OR_NEWER
            return Object.FindFirstObjectByType<Light>();
#else
#pragma warning disable CS0618
            return Object.FindObjectOfType<Light>();
#pragma warning restore CS0618
#endif
        }
    }
}
