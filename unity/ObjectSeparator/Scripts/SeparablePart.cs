using UnityEngine;

namespace ObjectSeparator
{
    /// <summary>
    /// Marks a child mesh/collider as one detachable component of a parent object
    /// (e.g. bottle cap, bottle body, hinge, battery cover).
    /// </summary>
    [DisallowMultipleComponent]
    public class SeparablePart : MonoBehaviour
    {
        [Tooltip("Stable id used by code and UI, e.g. \"cap\" or \"body\".")]
        [SerializeField] private string partId = "part";

        [Tooltip("Human-readable label shown in UI.")]
        [SerializeField] private string displayName = "Part";

        [Tooltip("Local-space direction used when this part is pushed away on separate.")]
        [SerializeField] private Vector3 separationDirection = Vector3.up;

        [Tooltip("Impulse strength applied along separationDirection when detaching.")]
        [SerializeField] private float separationForce = 2.5f;

        [Tooltip("Optional torque impulse for a more natural detach.")]
        [SerializeField] private float separationTorque = 0.35f;

        [Tooltip("If true, a Rigidbody is added/enabled so the part reacts to physics.")]
        [SerializeField] private bool usePhysicsOnSeparate = true;

        [Tooltip("Mass assigned to the Rigidbody when physics is enabled.")]
        [SerializeField] private float mass = 0.2f;

        private Transform originalParent;
        private Vector3 originalLocalPosition;
        private Quaternion originalLocalRotation;
        private Vector3 originalLocalScale;
        private Rigidbody cachedBody;
        private bool isSeparated;

        public string PartId => partId;
        public string DisplayName => string.IsNullOrWhiteSpace(displayName) ? partId : displayName;
        public bool IsSeparated => isSeparated;
        public Vector3 SeparationDirection => separationDirection;
        public float SeparationForce => separationForce;

        private void Awake()
        {
            CacheRestPose();
            cachedBody = GetComponent<Rigidbody>();
        }

        /// <summary>
        /// Stores the assembled pose so <see cref="Reassemble"/> can restore it.
        /// Call again after you rearrange parts in the editor or at runtime.
        /// </summary>
        public void CacheRestPose()
        {
            originalParent = transform.parent;
            originalLocalPosition = transform.localPosition;
            originalLocalRotation = transform.localRotation;
            originalLocalScale = transform.localScale;
        }

        public void Configure(
            string id,
            string label,
            Vector3 direction,
            float force,
            float torque = 0.35f,
            float partMass = 0.2f,
            bool physics = true)
        {
            partId = id;
            displayName = label;
            separationDirection = direction.sqrMagnitude > 0.0001f ? direction.normalized : Vector3.up;
            separationForce = force;
            separationTorque = torque;
            mass = partMass;
            usePhysicsOnSeparate = physics;
        }

        /// <summary>
        /// Detaches this part from its parent and optionally applies a physics impulse.
        /// </summary>
        public void Separate(bool applyImpulse = true)
        {
            if (isSeparated)
            {
                return;
            }

            CacheRestPose();
            transform.SetParent(null, true);
            isSeparated = true;

            if (!usePhysicsOnSeparate)
            {
                return;
            }

            EnsureRigidbody();
            cachedBody.isKinematic = false;
            cachedBody.useGravity = true;
            cachedBody.mass = mass;

            if (!applyImpulse)
            {
                return;
            }

            Vector3 worldDir = transform.TransformDirection(separationDirection.normalized);
            cachedBody.AddForce(worldDir * separationForce, ForceMode.Impulse);

            if (separationTorque > 0f)
            {
                Vector3 torqueAxis = Vector3.Cross(worldDir, Vector3.right);
                if (torqueAxis.sqrMagnitude < 0.0001f)
                {
                    torqueAxis = Vector3.Cross(worldDir, Vector3.forward);
                }

                cachedBody.AddTorque(torqueAxis.normalized * separationTorque, ForceMode.Impulse);
            }
        }

        /// <summary>
        /// Snaps the part back to its cached assembled pose under the original parent.
        /// </summary>
        public void Reassemble()
        {
            if (!isSeparated && transform.parent == originalParent)
            {
                return;
            }

            if (cachedBody != null)
            {
                // velocity / angularVelocity remain the portable API across Unity 2021–6.
#pragma warning disable CS0618
                cachedBody.velocity = Vector3.zero;
                cachedBody.angularVelocity = Vector3.zero;
#pragma warning restore CS0618
                cachedBody.isKinematic = true;
            }

            transform.SetParent(originalParent, true);
            transform.localPosition = originalLocalPosition;
            transform.localRotation = originalLocalRotation;
            transform.localScale = originalLocalScale;
            isSeparated = false;
        }

        private void EnsureRigidbody()
        {
            if (cachedBody == null)
            {
                cachedBody = GetComponent<Rigidbody>();
            }

            if (cachedBody == null)
            {
                cachedBody = gameObject.AddComponent<Rigidbody>();
            }
        }

#if UNITY_EDITOR
        private void OnValidate()
        {
            if (string.IsNullOrWhiteSpace(partId))
            {
                partId = gameObject.name.ToLowerInvariant().Replace(" ", "_");
            }

            if (string.IsNullOrWhiteSpace(displayName))
            {
                displayName = gameObject.name;
            }
        }

        private void OnDrawGizmosSelected()
        {
            Gizmos.color = Color.cyan;
            Vector3 origin = transform.position;
            Vector3 dir = transform.TransformDirection(
                separationDirection.sqrMagnitude > 0.0001f ? separationDirection.normalized : Vector3.up);
            Gizmos.DrawRay(origin, dir * 0.25f);
            Gizmos.DrawWireSphere(origin + dir * 0.25f, 0.02f);
        }
#endif
    }
}
