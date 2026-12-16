using UnityEngine;

namespace ObjectSeparator
{
    /// <summary>
    /// Lightweight on-screen help for the desktop demo.
    /// </summary>
    public class ObjectSeparatorHud : MonoBehaviour
    {
        [SerializeField] private SeparableObject target;
        [SerializeField] private bool showHud = true;

        public void SetTarget(SeparableObject nextTarget)
        {
            target = nextTarget;
        }

        private void OnGUI()
        {
            if (!showHud)
            {
                return;
            }

            const float pad = 12f;
            GUILayout.BeginArea(new Rect(pad, pad, 420f, 180f), GUI.skin.box);
            GUILayout.Label("Object Separator");
            GUILayout.Label("Click a part to detach it");
            GUILayout.Label("Space = separate all | R = reassemble");
            GUILayout.Label("C = separate cap | B = separate body");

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
