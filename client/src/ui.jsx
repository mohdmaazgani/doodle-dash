// red message + shake (and phone vibration) on the field that needs attention
export function nudge(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.focus();
  navigator.vibrate?.(200);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    el.animate(
      [0, -10, 10, -7, 7, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      400,
    );
}
export const Err = ({ children }) =>
  children ? (
    <span className="err" role="alert">
      {children}
    </span>
  ) : null;
