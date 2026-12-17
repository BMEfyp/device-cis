using UnityEngine;
using UnityEngine.Events;

namespace ObjectSeparator
{
    /// <summary>
    /// Thin bridge so MRTK / XR / UI events can drive separate → hold → place
    /// without depending on a specific MRTK package version.
    ///
    /// Wire MRTK Interactable OnClick, ObjectManipulator events, or XR select
    /// to these methods from the Inspector.
    /// </summary>
    public class PartInteractionBridge : MonoBehaviour
    {
        [SerializeField] private HololensPartInteractor interactor;
        [SerializeField] private SeparablePart boundPart;

        [Header("Events")]
        public UnityEvent onSeparated;
        public UnityEvent onHeld;
        public UnityEvent onPlaced;
        public UnityEvent onReassembled;

        private void Awake()
        {
            if (interactor == null)
            {
                interactor = FindHololensInteractor();
            }

            if (boundPart == null)
            {
                boundPart = GetComponent<SeparablePart>();
            }
        }

        private void OnEnable()
        {
            if (boundPart == null)
            {
                return;
            }

            boundPart.Separated += HandleSeparated;
            boundPart.Held += HandleHeld;
            boundPart.Placed += HandlePlaced;
            boundPart.Reassembled += HandleReassembled;
        }

        private void OnDisable()
        {
            if (boundPart == null)
            {
                return;
            }

            boundPart.Separated -= HandleSeparated;
            boundPart.Held -= HandleHeld;
            boundPart.Placed -= HandlePlaced;
            boundPart.Reassembled -= HandleReassembled;
        }

        /// <summary>MRTK / UI hook: separate this part only (no hold).</summary>
        public void SeparateThisPart()
        {
            if (boundPart != null && !boundPart.IsSeparated)
            {
                boundPart.Separate(applyImpulse: false);
            }
        }

        /// <summary>MRTK / UI hook: separate (if needed) and start holding this part.</summary>
        public void HoldThisPart()
        {
            if (boundPart == null)
            {
                return;
            }

            if (interactor != null)
            {
                interactor.BeginHold(boundPart);
            }
            else
            {
                boundPart.Separate(applyImpulse: false);
            }
        }

        /// <summary>MRTK / UI hook: place whatever the interactor is currently holding.</summary>
        public void PlaceHeldPart()
        {
            if (interactor != null)
            {
                interactor.PlaceHeldPart();
            }
            else if (boundPart != null && boundPart.IsHeld)
            {
                boundPart.ReleaseHold(placeInWorld: true, enablePhysics: false);
            }
        }

        /// <summary>Air-tap / select toggle used by HololensPartInteractor.</summary>
        public void SelectPressed()
        {
            interactor?.SelectPressed();
        }

        public void ReassembleThisPart()
        {
            boundPart?.Reassemble();
        }

        private void HandleSeparated(SeparablePart _) => onSeparated?.Invoke();
        private void HandleHeld(SeparablePart _) => onHeld?.Invoke();
        private void HandlePlaced(SeparablePart _) => onPlaced?.Invoke();
        private void HandleReassembled(SeparablePart _) => onReassembled?.Invoke();

        private static HololensPartInteractor FindHololensInteractor()
        {
#if UNITY_2023_1_OR_NEWER
            return Object.FindFirstObjectByType<HololensPartInteractor>();
#else
#pragma warning disable CS0618
            return Object.FindObjectOfType<HololensPartInteractor>();
#pragma warning restore CS0618
#endif
        }
    }
}
