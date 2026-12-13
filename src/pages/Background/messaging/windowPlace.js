// Placing a page's points on a recorded window when the browser's window
// numbers can't be trusted. Brave's fingerprinting protection reports a
// made-up window.screenX/outerWidth/outerHeight and event screenX/screenY, so
// on a 125% display every click landed about a quarter too far right.

/**
 * Whether the page's corner, found from the event's screen place, lies inside
 * the window it is in. It does in Chrome; when it doesn't, the numbers lie.
 */
export const windowNumbersAddUp = ({
  pageLeft,
  pageTop,
  windowLeft,
  windowTop,
  outerWidth,
  outerHeight,
  width,
  height,
  zoom,
}) => {
  const inside = (at, from, room) => at >= from - 8 && at <= from + room + 8;
  return (
    inside(pageLeft, windowLeft, outerWidth - width * zoom) &&
    inside(pageTop, windowTop, outerHeight - height * zoom)
  );
};

/**
 * A page point as fractions of the recorded window, from the page's own size
 * and the picture's shape only: the page spans the window's width and sits on
 * its bottom edge, the toolbar above it.
 * shortcut: a side panel or vertical tabs shift these points sideways; only
 * used when the window numbers lie (Brave), where nothing better is known.
 */
export const placeByPage = (x, y, { width, height, aspect }) => ({
  fx: x / width,
  fy: 1 - ((height - y) * aspect) / width,
});

// How far two shapes may differ as a share of the larger and still be the same
// surface. Aspect ratios are rounded from whole pixels (3840x2160 is not
// exactly 16:9), so an exact match misses the very case this is for.
const SHAPE_TOLERANCE = 0.02;
const sameShape = (a, b) =>
  Number.isFinite(a) &&
  Number.isFinite(b) &&
  Math.abs(a - b) <= SHAPE_TOLERANCE * Math.max(Math.abs(a), Math.abs(b));

/**
 * What a screen or window recording actually captured, from the recorded
 * frame's shape, when the surface label can't be trusted. An offscreen
 * getDisplayMedia grab (always, on Windows) reports the whole screen the user
 * picked as a "window", so placing by the window's bounds sends every click
 * outwards from the window's corner. This tells the two apart.
 *
 * A frame shaped like the monitor is the monitor when the window does not fill
 * it (a floating window of some other shape was not what got captured) or when
 * it does (a maximized window is the monitor for placement). A frame shaped
 * like the window is the window, including the hard case of a floating window
 * that happens to match the monitor's shape: it does not fill the monitor, so
 * it stays a window. The caller only asks when the browser's window numbers
 * add up (windowNumbersAddUp); a frame shaped like neither keeps the label.
 *
 * `frame` is the recorded picture's size (recordedStreamDimensions), `monitor`
 * the bounds of the monitor the page is on, `window` the window's outer size,
 * all in their own units: only shapes are compared across them.
 */
export const resolvePlacementSurface = ({ surface, frame, monitor, window }) => {
  if (surface !== "window") return surface;
  if (!frame || !monitor) return "window";
  const frameAspect = frame.width / frame.height;
  const monitorAspect = monitor.width / monitor.height;
  if (!sameShape(frameAspect, monitorAspect)) return "window";
  // The window fills the monitor (maximized or full screen): place on it.
  // A window whose size is not known cannot shrink the decision; the frame
  // matched the monitor, so the monitor is the safer place.
  if (!window) return "monitor";
  const fillsMonitor =
    window.width >= monitor.width * 0.95 &&
    window.height >= monitor.height * 0.9;
  if (fillsMonitor) return "monitor";
  // A floating window shaped like the monitor is the one that was recorded.
  if (sameShape(frameAspect, window.width / window.height)) return "window";
  return "monitor";
};
