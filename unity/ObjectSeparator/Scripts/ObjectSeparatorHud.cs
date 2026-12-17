using UnityEngine;

namespace ObjectSeparator
{
    /// <summary>
    /// Lightweight on-screen help for the desktop / HoloLens Editor demo.
    /// </summary>
    public class ObjectSeparatorHud : MonoBehaviour
    {
        [SerializeField] private SeparableObject target;
        [SerializeField] private HololensPartInteractor interactor;
        [SerializeField] private bool showHud = true;

        public void SetTarget(SeparableObject nextTarget)
        {
            target = nextTarget;
        }

        private void Awake()
        {
            if (interactor == null)
            {
                interactor = GetComponent<HololensPartInteractor>();
            }
        }

        private void OnGUI()
        {
            if (!showHud)
            {
                return;
            }

            const float pad = 12f;
            GUILayout.BeginArea(new Rect(pad, pad, 460f, 220f), GUI.skin.box);
            GUILayout.Label("Object Separator — HoloLens hold & place");
            GUILayout.Label("1) Point at a part  2) Click / air-tap to hold");
            GUILayout.Label("3) Look where you want it  4) Click / air-tap to place");
            GUILayout.Label("F = drop here | R = reassemble focused object");
            GUILayout.Label("Space / C / B still work via ObjectSeparatorController");

            if (interactor != null)
            {
                if (interactor.IsHolding)
                {
                    GUILayout.Label($"Holding: {interactor.HeldPart.DisplayName}");
                }
                else if (interactor.HoveredPart != null)
                {
                    GUILayout.Label($"Hover: {interactor.HoveredPart.DisplayName}");
                }
            }

            if (target != null)
            {
                string state = target.IsFullyAssembled
                    ? "assembled"
                    : target.IsFullySeparated
                        ? "fully separated"
                        : "partially separated";
                GUILayout.Label($"Target: {target.ObjectName} ({state})");
            }

            GUILayout.EndArea();
        }
    }
}
