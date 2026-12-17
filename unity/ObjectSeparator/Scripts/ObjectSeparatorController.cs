using UnityEngine;

namespace ObjectSeparator
{
    /// <summary>
    /// Simple input driver: click a separable object/part to detach it,
    /// or press a key to separate / reassemble the focused object.
    /// Public methods are also safe to call from UI buttons or HoloLens handlers.
    /// </summary>
    public class ObjectSeparatorController : MonoBehaviour
    {
        [Header("Target")]
        [SerializeField] private SeparableObject target;
        [SerializeField] private Camera raycastCamera;
        [SerializeField] private float maxRayDistance = 100f;
        [SerializeField] private LayerMask hitMask = ~0;

        [Header("Click behaviour")]
        [Tooltip("If true, clicking a part separates only that part. If false, separates the whole object.")]
        [SerializeField] private bool separateClickedPartOnly = true;

        [Header("Keyboard")]
        [SerializeField] private KeyCode separateKey = KeyCode.Space;
        [SerializeField] private KeyCode reassembleKey = KeyCode.R;
        [SerializeField] private KeyCode separateCapKey = KeyCode.C;
        [SerializeField] private KeyCode separateBodyKey = KeyCode.B;

        private void Awake()
        {
            if (raycastCamera == null)
            {
                raycastCamera = Camera.main;
            }
        }

        private void Update()
        {
            if (Input.GetMouseButtonDown(0))
            {
                TrySeparateFromPointer();
            }

            if (Input.GetKeyDown(separateKey) && target != null)
            {
                target.SeparateAll();
            }

            if (Input.GetKeyDown(reassembleKey) && target != null)
            {
                target.ReassembleAll();
            }

            if (Input.GetKeyDown(separateCapKey) && target != null)
            {
                target.SeparatePart("cap");
            }

            if (Input.GetKeyDown(separateBodyKey) && target != null)
            {
                target.SeparatePart("body");
            }
        }

        public void SetTarget(SeparableObject nextTarget)
        {
            target = nextTarget;
        }

        /// <summary>Hook for UI buttons or HoloLens air-tap handlers.</summary>
        public void SeparateTarget()
        {
            if (target != null)
            {
                target.SeparateAll();
            }
        }

        /// <summary>Hook for UI buttons or HoloLens air-tap handlers.</summary>
        public void ReassembleTarget()
        {
            if (target != null)
            {
                target.ReassembleAll();
            }
        }

        private void TrySeparateFromPointer()
        {
            if (raycastCamera == null)
            {
                return;
            }

            Ray ray = raycastCamera.ScreenPointToRay(Input.mousePosition);
            if (!Physics.Raycast(ray, out RaycastHit hit, maxRayDistance, hitMask, QueryTriggerInteraction.Ignore))
            {
                return;
            }

            SeparablePart part = hit.collider.GetComponentInParent<SeparablePart>();
            SeparableObject owner = hit.collider.GetComponentInParent<SeparableObject>();

            if (owner != null)
            {
                target = owner;
            }

            if (separateClickedPartOnly && part != null)
            {
                if (owner != null)
                {
                    owner.SeparatePart(part.PartId);
                }
                else
                {
                    part.Separate();
                }

                return;
            }

            if (owner != null)
            {
                owner.SeparateAll();
            }
        }
    }
}
