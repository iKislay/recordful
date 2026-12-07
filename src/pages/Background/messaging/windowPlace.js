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
