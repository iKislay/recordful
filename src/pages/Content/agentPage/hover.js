// Hover, as a person's mouse gives it. Synthetic mouse events run a page's
// hover handlers, but the browser never applies CSS :hover for them, so
// controls a page shows on hover (a heart on a photo, a row's actions) stay
// invisible. This applies the page's own :hover rules to the hovered element
// and its ancestors, inline, until the cursor leaves for something outside
// them, so the video shows the hover as it would look.

// What is applied now, to undo: each element's previous value of each property.
let applied = [];
// The hovered element: actions inside it keep the hover.
let root = null;

/** Puts back everything the last hover changed. */
export const clearHover = () => {
  for (const { el, prop, value, priority } of applied) {
    if (value) el.style.setProperty(prop, value, priority);
    else el.style.removeProperty(prop);
  }
  applied = [];
  root = null;
};

/** Whether `el` is inside what is hovered now, so acting on it keeps the hover. */
export const holdsHover = (el) => Boolean(root && el && (root === el || root.contains(el)));

// A selector list split at top-level commas.
const splitList = (text) => {
  const out = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (ch === "," && depth === 0) {
      out.push(text.slice(from, i).trim());
      from = i + 1;
    }
  }
  out.push(text.slice(from).trim());
  return out;
};

/**
 * One selector with a top-level :hover split where its compound ends:
 * `head` is the part that must be hovered (without :hover), `full` the whole
 * selector without it. Null when :hover only appears inside parentheses.
 */
export const splitAtHover = (selector) => {
  let depth = 0;
  let at = -1;
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (depth === 0 && selector.startsWith(":hover", i) && !/[\w-]/.test(selector[i + 6] || "")) {
      at = i;
      break;
    }
  }
  if (at < 0) return null;
  let end = at + 6;
  depth = 0;
  while (end < selector.length) {
    const ch = selector[end];
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (depth === 0 && /[\s>+~]/.test(ch)) break;
    end++;
  }
  const head = (selector.slice(0, at) + selector.slice(at + 6, end)).trim() || "*";
  const full = (selector.slice(0, at) + selector.slice(at + 6)).trim() || "*";
  return { head, full, tail: selector.slice(end).trim() };
};

// Every style rule with :hover in the page's stylesheets that it can read,
// through @media (when it matches), @supports, @layer and nesting.
function* hoverRules(rules) {
  for (const rule of rules) {
    if (rule.media && !window.matchMedia(rule.media.mediaText).matches) continue;
    if (rule.selectorText?.includes(":hover")) yield rule;
    if (rule.cssRules) yield* hoverRules(rule.cssRules);
  }
}

const sheets = () =>
  [...document.styleSheets, ...(document.adoptedStyleSheets || [])].flatMap((sheet) => {
    try {
      return [sheet.cssRules];
    } catch {
      // A stylesheet from another origin can't be read.
      return [];
    }
  });

const apply = (el, style) => {
  for (let i = 0; i < style.length; i++) {
    const prop = style[i];
    applied.push({ el, prop, value: el.style.getPropertyValue(prop), priority: el.style.getPropertyPriority(prop) });
    el.style.setProperty(prop, style.getPropertyValue(prop), "important");
  }
};

/**
 * Hovers `target`: the page's :hover rules for it and its ancestors are
 * applied until the cursor leaves. Returns how many elements changed.
 */
export const revealHover = (target) => {
  clearHover();
  root = target;
  const chain = [];
  for (let node = target; node && node.nodeType === Node.ELEMENT_NODE; node = node.parentElement) chain.push(node);
  const touched = new Set();
  for (const rules of sheets()) {
    for (const rule of hoverRules(rules)) {
      for (const selector of splitList(rule.selectorText)) {
        const parts = splitAtHover(selector);
        if (!parts) continue;
        try {
          const hovered = chain.filter((el) => el.matches(parts.head));
          if (!hovered.length) continue;
          // What the rule styles: the hovered element itself, or what its
          // selector reaches inside it.
          const styled = parts.tail
            ? [...document.querySelectorAll(parts.full)].filter((el) => hovered.some((h) => h !== el && h.contains(el)))
            : hovered;
          for (const el of styled) {
            apply(el, rule.style);
            touched.add(el);
          }
        } catch {
          // A selector this browser can't match: skip it.
        }
      }
    }
  }
  return touched.size;
};
