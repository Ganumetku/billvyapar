/**
 * Computes viewport-safe fixed coordinates for a floating dropdown menu rendered via Portal,
 * automatically flipping upward when there is not enough space below the trigger button.
 *
 * @param {{ top: number, bottom: number, left: number, right: number }} rect
 * @param {number} viewportWidth
 * @param {number} viewportHeight
 * @param {number} [menuWidth=208]
 * @param {number} [estimatedHeight=260]
 * @returns {{ position: 'fixed', left: number, width: number, top?: number, bottom?: number }}
 */
export function computeFloatingMenuPosition(
  rect,
  viewportWidth = 1024,
  viewportHeight = 768,
  menuWidth = 208,
  estimatedHeight = 260
) {
  const safeWidth = Math.min(menuWidth, Math.max(160, viewportWidth - 16));
  const left = Math.min(
    Math.max(8, viewportWidth - safeWidth - 8),
    Math.max(8, (rect?.right || safeWidth) - safeWidth)
  );

  const spaceBelow = viewportHeight - (rect?.bottom || 0) - 8;
  const spaceAbove = (rect?.top || 0) - 8;

  if (spaceBelow >= estimatedHeight || spaceBelow >= spaceAbove) {
    return {
      position: 'fixed',
      left: Math.round(left),
      top: Math.round((rect?.bottom || 0) + 4),
      width: safeWidth
    };
  }

  return {
    position: 'fixed',
    left: Math.round(left),
    bottom: Math.round(viewportHeight - (rect?.top || 0) + 4),
    width: safeWidth
  };
}
