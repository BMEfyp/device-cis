using System;
using UnityEngine;

namespace ObjectSeparator
{
    /// <summary>
    /// Marks a child mesh/collider as one detachable component of a parent object
    /// (e.g. bottle cap, bottle body). Supports separate → hold → place workflows
    /// for HoloLens 2 and desktop demos.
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

        [Tooltip("If true, a Rigidbody is added/enabled so the part reacts to physics when free.")]
        [SerializeField] private bool usePhysicsOnSeparate = true;

        [Tooltip("Mass assigned to the Rigidbody when physics is enabled.")]
        [SerializeField] private float mass = 0.2f;

        [Tooltip("Keep gravity off after placing so the part stays where the user put it (typical for HoloLens).")]
        [SerializeField] private bool keepPlacedKinematic = true;

        private Transform originalParent;
        private Vector3 originalLocalPosition;
        private Quaternion originalLocalRotation;
        private Vector3 originalLocalScale;
        private Rigidbody cachedBody;
        private bool isSeparated;
        private bool isHeld;
        private Transform holdAnchor;
        private Vector3 holdLocalPosition;
        private Quaternion holdLocalRotation;

        public string PartId => partId;
        public string DisplayName => string.IsNullOrWhiteSpace(displayName) ? partId : displayName;
        public bool IsSeparated => isSeparated;
        public bool IsHeld => isHeld;
        public bool IsFree => isSeparated && !isHeld;
        public Vector3 SeparationDirection => separationDirection;
        public float SeparationForce => separationForce;
        public Rigidbody Body => cachedBody;

        public event Action<SeparablePart> Separated;
        public event Action<SeparablePart> Held;
        public event Action<SeparablePart> Released;
        public event Action<SeparablePart> Placed;
        public event Action<SeparablePart> Reassembled;

        private void Awake()
        {
            CacheRestPose();
            cachedBody = GetComponent<Rigidbody>();
        }

        private void LateUpdate()
        {
            if (!isHeld || holdAnchor == null)
            {
                return;
            }

            // Follow the hand / controller / placement anchor smoothly every frame.
            transform.SetPositionAndRotation(
                holdAnchor.TransformPoint(holdLocalPosition),
                holdAnchor.rotation * holdLocalRotation);
        }

        /// <summary>
        /// Stores the assembled pose so <see cref="Reassemble"/> can restore it.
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
        /// For HoloLens grab flows, pass <paramref name="applyImpulse"/> = false.
        /// </summary>
        public void Separate(bool applyImpulse = true)
        {
            if (isHeld)
            {
                ReleaseHold(placeInWorld: false, enablePhysics: false);
            }

            if (isSeparated)
            {
                return;
            }

            CacheRestPose();
            transform.SetParent(null, true);
            isSeparated = true;

            if (!usePhysicsOnSeparate)
            {
                SetKinematic(true);
                Separated?.Invoke(this);
                return;
            }

            EnsureRigidbody();
            cachedBody.mass = mass;

            if (applyImpulse)
            {
                SetKinematic(false);
                cachedBody.useGravity = true;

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
            else
            {
                // Soft detach for grab / place — stay kinematic until held or placed.
                SetKinematic(true);
            }

            Separated?.Invoke(this);
        }

        /// <summary>
        /// Separates (if needed) and attaches the part to a hand / controller / cursor anchor
        /// so the user can hold and move a single component.
        /// </summary>
        public void Hold(Transform anchor, bool preserveWorldOffset = true)
        {
            if (anchor == null)
            {
                throw new ArgumentNullException(nameof(anchor));
            }

            if (!isSeparated)
            {
                Separate(applyImpulse: false);
            }

            holdAnchor = anchor;
            isHeld = true;

            SetKinematic(true);
            transform.SetParent(null, true);

            if (preserveWorldOffset)
            {
                holdLocalPosition = anchor.InverseTransformPoint(transform.position);
                holdLocalRotation = Quaternion.Inverse(anchor.rotation) * transform.rotation;
            }
            else
            {
                holdLocalPosition = Vector3.zero;
                holdLocalRotation = Quaternion.identity;
                transform.SetPositionAndRotation(anchor.position, anchor.rotation);
            }

            Held?.Invoke(this);
        }

        /// <summary>
        /// Stops following the hold anchor. Optionally leaves the part where it is in the world.
        /// </summary>
        public void ReleaseHold(bool placeInWorld = true, bool enablePhysics = false)
        {
            if (!isHeld)
            {
                return;
            }

            holdAnchor = null;
            isHeld = false;

            if (placeInWorld)
            {
                PlaceAt(transform.position, transform.rotation, enablePhysics);
                return;
            }

            Released?.Invoke(this);
        }

        /// <summary>
        /// Places the part at an explicit world pose (gaze hit, hand release point, etc.).
        /// </summary>
        public void PlaceAt(Vector3 worldPosition, Quaternion worldRotation, bool enablePhysics = false)
        {
            if (isHeld)
            {
                holdAnchor = null;
                isHeld = false;
            }

            if (!isSeparated)
            {
                Separate(applyImpulse: false);
            }

            transform.SetParent(null, true);
            transform.SetPositionAndRotation(worldPosition, worldRotation);

            if (enablePhysics && usePhysicsOnSeparate)
            {
                EnsureRigidbody();
                SetKinematic(false);
                cachedBody.useGravity = true;
            }
            else
            {
                SetKinematic(keepPlacedKinematic || !usePhysicsOnSeparate);
                if (cachedBody != null)
                {
                    cachedBody.useGravity = !keepPlacedKinematic;
                }
            }

            Placed?.Invoke(this);
            Released?.Invoke(this);
        }

        /// <summary>
        /// Convenience: separate (no impulse) then hold on the given anchor.
        /// </summary>
        public void SeparateAndHold(Transform anchor, bool preserveWorldOffset = true)
        {
            Separate(applyImpulse: false);
            Hold(anchor, preserveWorldOffset);
        }

        /// <summary>
        /// Snaps the part back to its cached assembled pose under the original parent.
        /// </summary>
        public void Reassemble()
        {
            if (isHeld)
            {
                ReleaseHold(placeInWorld: false, enablePhysics: false);
            }

            if (!isSeparated && transform.parent == originalParent)
            {
                return;
            }

            SetKinematic(true);
            transform.SetParent(originalParent, true);
            transform.localPosition = originalLocalPosition;
            transform.localRotation = originalLocalRotation;
            transform.localScale = originalLocalScale;
            isSeparated = false;
            Reassembled?.Invoke(this);
        }

        private void SetKinematic(bool kinematic)
        {
            EnsureRigidbody();
#pragma warning disable CS0618
            cachedBody.velocity = Vector3.zero;
            cachedBody.angularVelocity = Vector3.zero;
#pragma warning restore CS0618
            cachedBody.isKinematic = kinematic;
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
                cachedBody.mass = mass;
                cachedBody.isKinematic = true;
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
