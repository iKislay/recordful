// Placing a page's points on a recorded screen or window when the numbers the
// page reads can't be trusted. Brave's fingerprinting protection reports a
// made-up window.screenX/outerWidth/outerHeight and event screenX/screenY, so
// on a 125% display every click landed about a quarter too far right and down.

/**
 * Whether the numbers the page read are real: its corner, found from the
 * event's screen place, lies inside the window it is in, and the window is as
 * tall as the browser says (`realHeight`). Brave's window is only as tall as
 * the page, which is what gives it away on a 100% display. A maximized window
 * on Windows reads 16 shorter than its bounds, hence the room.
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
  realHeight,
}) => {
  const inside = (at, from, room) => at >= from - 8 && at <= from + room + 8;
  return (
    Math.abs(realHeight - outerHeight) <= 20 &&
    inside(pageLeft, windowLeft, outerWidth - width * zoom) &&
    inside(pageTop, windowTop, outerHeight - height * zoom)
  );
};

/**
 * The page's corner on the screen from the window's real bounds: the page sits
 * on the window's bottom edge, the toolbar above it, inside the resize border
 * Windows draws invisibly (up to 8, none on a Mac).
 * shortcut: vertical tabs on the left or docked devtools shift these points;
 * only used in Brave, where nothing better is known.
 */
export const pageFromWindow = (bounds, { width, height, zoom }) => {
  const border = Math.max(0, Math.min(8, (bounds.width - width * zoom) / 2));
  return {
    pageLeft: bounds.left + border,
    pageTop: bounds.top + bounds.height - border - height * zoom,
  };
};

// How far two shapes may differ as a share of the larger and still be the same
// surface. Aspect ratios are rounded from whole pixels (3840x2160 is not
// exactly 16:9), so an exact match misses the very case this is for.
const SHAPE_TOLERANCE = 0.02;
const sameShape = (a, b) =>
  Number.isFinite(a) &&
  Number.isFinite(b) &&
  Math.abs(a - b) <= SHAPE_TOLERANCE * Math.max(Math.abs(a), Math.abs(b));

/**
 * What a recording labelled a window actually captured, from the recorded
 * frame's shape: a whole screen placed by the window's bounds sends every click
 * outwards from the window's corner.
 *
 * A frame shaped like the monitor is the monitor when the window does not fill
 * it (a floating window of some other shape was not what got captured) or when
 * it does (a maximized window is the monitor for placement). A frame shaped
 * like the window is the window, including the hard case of a floating window
 * that happens to match the monitor's shape: it does not fill the monitor, so
 * it stays a window. A frame shaped like neither keeps the label.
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
