using System.Collections;
using UnityEngine;

namespace ObjectSeparator
{
    /// <summary>
    /// Places this object in the center of the HoloLens 2 / main-camera view when play starts.
    /// Uses the visual mesh bounds so the bottle appears centered in the frame, not only its pivot.
    /// </summary>
    public class ViewCenterPlacer : MonoBehaviour
    {
        [Header("View placement")]
        [Tooltip("Distance in front of the head / main camera.")]
        [SerializeField] private float distanceFromHead = 1.0f;

        [Tooltip("Extra up/down shift in view space. Negative lowers the object slightly.")]
        [SerializeField] private float viewVerticalOffset = 0f;

        [Tooltip("Rotate the object to face the user.")]
        [SerializeField] private bool faceUser = true;

        [Tooltip("Place automatically when the scene starts.")]
        [SerializeField] private bool placeOnStart = true;

        [Tooltip("Wait a frame so the HoloLens XR camera is ready before placing.")]
        [SerializeField] private bool waitForCamera = true;

        [SerializeField] private Camera targetCamera;

        public void Configure(float distance, float verticalOffset = 0f, bool shouldFaceUser = true)
        {
            distanceFromHead = Mathf.Max(0.2f, distance);
            viewVerticalOffset = verticalOffset;
            faceUser = shouldFaceUser;
        }

        private void Start()
        {
            if (!placeOnStart)
            {
                return;
            }

            if (waitForCamera)
            {
                StartCoroutine(PlaceWhenCameraReady());
            }
            else
            {
                PlaceAtViewCenter();
            }
        }

        /// <summary>Call anytime to re-center the object in the current HoloLens frame.</summary>
        [ContextMenu("Place At View Center")]
        public void PlaceAtViewCenter()
        {
            Camera cam = ResolveCamera();
            if (cam == null)
            {
                Debug.LogWarning("[ViewCenterPlacer] No camera found; cannot center object in view.", this);
                return;
            }

            Bounds bounds = CalculateRenderBounds();
            Vector3 worldCenterOffset = bounds.center - transform.position;

            Vector3 targetCenter =
                cam.transform.position +
                cam.transform.forward * distanceFromHead +
                cam.transform.up * viewVerticalOffset;

            // Put the visual center (not the pivot) in the middle of the frame.
            transform.position = targetCenter - worldCenterOffset;

            if (faceUser)
            {
                Vector3 toCamera = cam.transform.position - transform.position;
                toCamera.y = 0f;
                if (toCamera.sqrMagnitude > 0.0001f)
                {
                    transform.rotation = Quaternion.LookRotation(-toCamera.normalized, Vector3.up);
                }
            }

            // Parts may have cached assembled poses under the old parent position.
            SeparableObject separable = GetComponent<SeparableObject>();
            if (separable != null)
            {
                separable.RefreshParts();
            }
            else
            {
                foreach (SeparablePart part in GetComponentsInChildren<SeparablePart>(true))
                {
                    part.CacheRestPose();
                }
            }
        }

        private IEnumerator PlaceWhenCameraReady()
        {
            // HoloLens XR camera is often not fully active in Awake.
            yield return null;

            float timeout = 2f;
            float elapsed = 0f;
            while (ResolveCamera() == null && elapsed < timeout)
            {
                elapsed += Time.deltaTime;
                yield return null;
            }

            PlaceAtViewCenter();
        }

        private Camera ResolveCamera()
        {
            if (targetCamera != null)
            {
                return targetCamera;
            }

            if (Camera.main != null)
            {
                return Camera.main;
            }

#if UNITY_2023_1_OR_NEWER
            return Object.FindFirstObjectByType<Camera>();
#else
#pragma warning disable CS0618
            return Object.FindObjectOfType<Camera>();
#pragma warning restore CS0618
#endif
        }

        private Bounds CalculateRenderBounds()
        {
            Renderer[] renderers = GetComponentsInChildren<Renderer>(true);
            if (renderers == null || renderers.Length == 0)
            {
                return new Bounds(transform.position, Vector3.one * 0.2f);
            }

            Bounds bounds = renderers[0].bounds;
            for (int i = 1; i < renderers.Length; i++)
            {
                if (renderers[i] != null)
                {
                    bounds.Encapsulate(renderers[i].bounds);
                }
            }

            return bounds;
        }
    }
}
