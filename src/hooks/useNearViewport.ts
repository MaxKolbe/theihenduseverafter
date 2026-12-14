import { useEffect, useRef, useState } from "react";

/**
 * Becomes true (once) when the element comes within `rootMargin` of the viewport.
 * Used to defer loading work (GuestDrop, the wishes list) until a section approaches.
 */
export function useNearViewport<T extends Element>(rootMargin = "800px 0px") {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setNear(true);
        }
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [near, rootMargin]);

  return [ref, near] as const;
}
