using UnityEngine;

namespace ObjectSeparator
{
    /// <summary>
    /// HoloLens 2 style interaction loop:
    /// gaze / ray select a part → separate &amp; hold it → move → place at a desired location.
    ///
    /// Works in the Unity Editor with mouse, and on device when driven by air-tap / pinch
    /// through <see cref="SelectPressed"/> or by wiring MRTK / XR select events to the
    /// public methods below.
    /// </summary>
    public class HololensPartInteractor : MonoBehaviour
    {
        public enum InteractionMode
        {
            /// <summary>First select holds the part; second select places it where the ray hits (or at the part's current pose).</summary>
            SeparateHoldPlace,

            /// <summary>Select only separates; use HoldPressed / PlacePressed for the rest.</summary>
            SeparateOnly
        }

        [Header("Ray source")]
        [Tooltip("Usually the Main Camera (HoloLens head gaze) or a hand-ray origin.")]
        [SerializeField] private Transform rayOrigin;

        [SerializeField] private float maxRayDistance = 8f;
        [SerializeField] private LayerMask hitMask = ~0;
        [SerializeField] private InteractionMode mode = InteractionMode.SeparateHoldPlace;

        [Header("Hold anchor")]
        [Tooltip("Empty transform the held part follows. If null, one is created in front of the ray origin.")]
        [SerializeField] private Transform holdAnchor;

        [SerializeField] private float holdDistance = 0.55f;
        [SerializeField] private bool holdPreservesWorldOffset = true;

        [Header("Placement")]
        [Tooltip("If true, place at the surface under the ray. If false, place at the part's current held pose.")]
        [SerializeField] private bool placeOnRayHit = true;

        [SerializeField] private float placeSurfaceOffset = 0.02f;
        [SerializeField] private bool enablePhysicsOnPlace = false;

        [Header("Editor / fallback input")]
        [SerializeField] private bool enableMouseFallback = true;
        [SerializeField] private KeyCode reassembleKey = KeyCode.R;
        [SerializeField] private KeyCode dropInPlaceKey = KeyCode.F;

        [Header("Feedback")]
        [SerializeField] private bool showDebugRay = true;
        [SerializeField] private LineRenderer debugLine;

        private SeparablePart heldPart;
        private SeparablePart hoveredPart;
        private GameObject placementMarker;

        public SeparablePart HeldPart => heldPart;
        public SeparablePart HoveredPart => hoveredPart;
        public bool IsHolding => heldPart != null;

        private void Awake()
        {
            if (rayOrigin == null && Camera.main != null)
            {
                rayOrigin = Camera.main.transform;
            }

            EnsureHoldAnchor();
            EnsurePlacementMarker();
            EnsureDebugLine();
        }

        private void Update()
        {
            UpdateHoverAndHoldPose();
            UpdateDebugRay();

            if (!enableMouseFallback)
            {
                return;
            }

            if (Input.GetMouseButtonDown(0))
            {
                SelectPressed();
            }

            if (Input.GetKeyDown(dropInPlaceKey))
            {
                PlaceHeldPart();
            }

            if (Input.GetKeyDown(reassembleKey) && heldPart == null)
            {
                SeparableObject owner = FindFocusedObject();
                if (owner != null)
                {
                    owner.ReassembleAll();
                }
            }
        }

        /// <summary>
        /// Call this from MRTK SelectEntered, XR select, or air-tap.
        /// </summary>
        public void SelectPressed()
        {
            if (heldPart != null)
            {
                PlaceHeldPart();
                return;
            }

            if (hoveredPart == null && !TryRaycastPart(out hoveredPart, out _))
            {
                return;
            }

            if (mode == InteractionMode.SeparateOnly)
            {
                if (!hoveredPart.IsSeparated)
                {
                    hoveredPart.Separate(applyImpulse: false);
                }

                return;
            }

            BeginHold(hoveredPart);
        }

        /// <summary>Force-hold a specific part (e.g. from a UI button or voice command).</summary>
        public void BeginHold(SeparablePart part)
        {
            if (part == null)
            {
                return;
            }

            if (heldPart != null && heldPart != part)
            {
                PlaceHeldPart();
            }

            EnsureHoldAnchor();
            UpdateHoldAnchorPose();
            part.SeparateAndHold(holdAnchor, holdPreservesWorldOffset);
            heldPart = part;
            placementMarker.SetActive(true);
        }

        /// <summary>Places the currently held part at the desired location.</summary>
        public void PlaceHeldPart()
        {
            if (heldPart == null)
            {
                return;
            }

            SeparablePart part = heldPart;
            heldPart = null;
            placementMarker.SetActive(false);

            if (placeOnRayHit && TryGetPlacementPose(out Vector3 position, out Quaternion rotation))
            {
                part.PlaceAt(position, rotation, enablePhysicsOnPlace);
            }
            else
            {
                part.ReleaseHold(placeInWorld: true, enablePhysics: enablePhysicsOnPlace);
            }
        }

        /// <summary>Drops the held part exactly where it currently is (no ray retarget).</summary>
        public void DropHeldPartHere()
        {
            if (heldPart == null)
            {
                return;
            }

            SeparablePart part = heldPart;
            heldPart = null;
            placementMarker.SetActive(false);
            part.ReleaseHold(placeInWorld: true, enablePhysics: enablePhysicsOnPlace);
        }

        public void CancelHoldAndReassemble()
        {
            if (heldPart == null)
            {
                return;
            }

            SeparablePart part = heldPart;
            heldPart = null;
            placementMarker.SetActive(false);
            part.Reassemble();
        }

        private void UpdateHoverAndHoldPose()
        {
            UpdateHoldAnchorPose();

            if (heldPart != null)
            {
                if (placeOnRayHit && TryGetPlacementPose(out Vector3 markerPos, out Quaternion markerRot))
                {
                    placementMarker.transform.SetPositionAndRotation(markerPos, markerRot);
                    placementMarker.SetActive(true);
                }

                hoveredPart = heldPart;
                return;
            }

            TryRaycastPart(out hoveredPart, out _);
        }

        private void UpdateHoldAnchorPose()
        {
            if (holdAnchor == null || rayOrigin == null)
            {
                return;
            }

            // Keep the held part a comfortable distance along the gaze / hand ray.
            holdAnchor.position = rayOrigin.position + rayOrigin.forward * holdDistance;
            holdAnchor.rotation = rayOrigin.rotation;
        }

        private bool TryRaycastPart(out SeparablePart part, out RaycastHit hit)
        {
            part = null;
            hit = default;

            if (rayOrigin == null)
            {
                return false;
            }

            Ray ray = new Ray(rayOrigin.position, rayOrigin.forward);
            if (!Physics.Raycast(ray, out hit, maxRayDistance, hitMask, QueryTriggerInteraction.Ignore))
            {
                return false;
            }

            part = hit.collider.GetComponentInParent<SeparablePart>();
            return part != null;
        }

        private bool TryGetPlacementPose(out Vector3 position, out Quaternion rotation)
        {
            position = holdAnchor != null ? holdAnchor.position : transform.position;
            rotation = holdAnchor != null ? holdAnchor.rotation : transform.rotation;

            if (rayOrigin == null)
            {
                return false;
            }

            Ray ray = new Ray(rayOrigin.position, rayOrigin.forward);
            if (!Physics.Raycast(ray, out RaycastHit hit, maxRayDistance, hitMask, QueryTriggerInteraction.Ignore))
            {
                return heldPart != null;
            }

            // Ignore hits on the part we are currently holding.
            SeparablePart hitPart = hit.collider.GetComponentInParent<SeparablePart>();
            if (hitPart != null && hitPart == heldPart)
            {
                return heldPart != null;
            }

            position = hit.point + hit.normal * placeSurfaceOffset;
            rotation = Quaternion.LookRotation(
                Vector3.ProjectOnPlane(rayOrigin.forward, hit.normal).normalized,
                hit.normal);
            return true;
        }

        private SeparableObject FindFocusedObject()
        {
            if (TryRaycastPart(out SeparablePart part, out _))
            {
                return part.GetComponentInParent<SeparableObject>();
            }

            return null;
        }

        private void EnsureHoldAnchor()
        {
            if (holdAnchor != null)
            {
                return;
            }

            GameObject anchorGo = new GameObject("PartHoldAnchor");
            anchorGo.transform.SetParent(transform, false);
            holdAnchor = anchorGo.transform;
        }

        private void EnsurePlacementMarker()
        {
            if (placementMarker != null)
            {
                return;
            }

            placementMarker = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            placementMarker.name = "PlacementMarker";
            placementMarker.transform.SetParent(transform, false);
            placementMarker.transform.localScale = Vector3.one * 0.04f;
            Collider markerCollider = placementMarker.GetComponent<Collider>();
            if (markerCollider != null)
            {
                Destroy(markerCollider);
            }

            MeshRenderer renderer = placementMarker.GetComponent<MeshRenderer>();
            if (renderer != null)
            {
                Shader shader = Shader.Find("Universal Render Pipeline/Unlit");
                if (shader == null)
                {
                    shader = Shader.Find("Unlit/Color");
                }

                if (shader == null)
                {
                    shader = Shader.Find("Standard");
                }

                Material material = new Material(shader);
                Color color = new Color(0.2f, 0.9f, 0.4f, 0.65f);
                if (material.HasProperty("_Color"))
                {
                    material.color = color;
                }

                if (material.HasProperty("_BaseColor"))
                {
                    material.SetColor("_BaseColor", color);
                }

                renderer.sharedMaterial = material;
            }

            placementMarker.SetActive(false);
        }

        private void EnsureDebugLine()
        {
            if (!showDebugRay)
            {
                return;
            }

            if (debugLine == null)
            {
                debugLine = gameObject.GetComponent<LineRenderer>();
                if (debugLine == null)
                {
                    debugLine = gameObject.AddComponent<LineRenderer>();
                }
            }

            debugLine.positionCount = 2;
            debugLine.startWidth = 0.005f;
            debugLine.endWidth = 0.001f;
            debugLine.useWorldSpace = true;

            if (debugLine.sharedMaterial == null)
            {
                Shader shader = Shader.Find("Sprites/Default");
                if (shader != null)
                {
                    debugLine.sharedMaterial = new Material(shader);
                    debugLine.startColor = new Color(1f, 1f, 1f, 0.35f);
                    debugLine.endColor = new Color(1f, 1f, 1f, 0.05f);
                }
            }
        }

        private void UpdateDebugRay()
        {
            if (!showDebugRay || debugLine == null || rayOrigin == null)
            {
                return;
            }

            Vector3 end = rayOrigin.position + rayOrigin.forward * maxRayDistance;
            if (Physics.Raycast(rayOrigin.position, rayOrigin.forward, out RaycastHit hit, maxRayDistance, hitMask))
            {
                end = hit.point;
            }

            debugLine.SetPosition(0, rayOrigin.position);
            debugLine.SetPosition(1, end);
        }
    }
}
