using System;
using System.Collections.Generic;
using UnityEngine;

namespace ObjectSeparator
{
    /// <summary>
    /// Parent controller for an object made of multiple <see cref="SeparablePart"/> pieces.
    /// Example: a water bottle with Cap + Body children.
    /// </summary>
    [DisallowMultipleComponent]
    public class SeparableObject : MonoBehaviour
    {
        [SerializeField] private string objectName = "Object";
        [SerializeField] private bool autoCollectPartsOnAwake = true;
        [SerializeField] private List<SeparablePart> parts = new List<SeparablePart>();

        public string ObjectName => string.IsNullOrWhiteSpace(objectName) ? gameObject.name : objectName;
        public IReadOnlyList<SeparablePart> Parts => parts;
        public bool IsFullyAssembled => parts.TrueForAll(part => part != null && !part.IsSeparated);
        public bool IsFullySeparated => parts.Count > 0 && parts.TrueForAll(part => part != null && part.IsSeparated);

        public event Action<SeparableObject> Separated;
        public event Action<SeparableObject> Reassembled;
        public event Action<SeparableObject, SeparablePart> PartSeparated;
        public event Action<SeparableObject, SeparablePart> PartReassembled;

        private void Awake()
        {
            if (autoCollectPartsOnAwake)
            {
                RefreshParts();
            }

            foreach (SeparablePart part in parts)
            {
                if (part != null)
                {
                    part.CacheRestPose();
                }
            }
        }

        /// <summary>
        /// Rebuilds the parts list from child <see cref="SeparablePart"/> components
        /// and caches each part's assembled pose.
        /// </summary>
        [ContextMenu("Refresh Parts")]
        public void RefreshParts()
        {
            parts.Clear();
            GetComponentsInChildren(true, parts);
            parts.RemoveAll(part => part == null);

            for (int i = 0; i < parts.Count; i++)
            {
                parts[i].CacheRestPose();
            }
        }

        public bool TryGetPart(string partId, out SeparablePart part)
        {
            for (int i = 0; i < parts.Count; i++)
            {
                SeparablePart candidate = parts[i];
                if (candidate != null &&
                    string.Equals(candidate.PartId, partId, StringComparison.OrdinalIgnoreCase))
                {
                    part = candidate;
                    return true;
                }
            }

            part = null;
            return false;
        }

        /// <summary>
        /// Separates every registered part (cap, body, etc.).
        /// </summary>
        [ContextMenu("Separate All")]
        public void SeparateAll(bool applyImpulse = true)
        {
            EnsureParts();
            for (int i = 0; i < parts.Count; i++)
            {
                SeparablePart part = parts[i];
                if (part == null || part.IsSeparated)
                {
                    continue;
                }

                part.Separate(applyImpulse);
                PartSeparated?.Invoke(this, part);
            }

            Separated?.Invoke(this);
        }

        /// <summary>
        /// Separates a single part by id, e.g. "cap".
        /// </summary>
        public bool SeparatePart(string partId, bool applyImpulse = true)
        {
            if (!TryGetPart(partId, out SeparablePart part) || part.IsSeparated)
            {
                return false;
            }

            part.Separate(applyImpulse);
            PartSeparated?.Invoke(this, part);

            if (IsFullySeparated)
            {
                Separated?.Invoke(this);
            }

            return true;
        }

        /// <summary>
        /// Puts every part back into the assembled pose.
        /// </summary>
        [ContextMenu("Reassemble All")]
        public void ReassembleAll()
        {
            EnsureParts();
            for (int i = 0; i < parts.Count; i++)
            {
                SeparablePart part = parts[i];
                if (part == null || !part.IsSeparated)
                {
                    continue;
                }

                part.Reassemble();
                PartReassembled?.Invoke(this, part);
            }

            Reassembled?.Invoke(this);
        }

        public bool ReassemblePart(string partId)
        {
            if (!TryGetPart(partId, out SeparablePart part) || !part.IsSeparated)
            {
                return false;
            }

            part.Reassemble();
            PartReassembled?.Invoke(this, part);

            if (IsFullyAssembled)
            {
                Reassembled?.Invoke(this);
            }

            return true;
        }

        private void EnsureParts()
        {
            if (parts == null || parts.Count == 0)
            {
                RefreshParts();
            }
        }

#if UNITY_EDITOR
        private void OnValidate()
        {
            if (string.IsNullOrWhiteSpace(objectName))
            {
                objectName = gameObject.name;
            }
        }
#endif
    }
}
