// The note an agent shows when it hands a step to the person (pick files,
// tap something it can't): what to do, and a Done button that hands control
// back. The worker (Background/agentBridge/pageCommands.js awaitUser) shows
// it again after a navigation and asks whether Done was pressed.
import { STOP_CHIP_HOST_ID } from "./elements";

export const AWAIT_HOST_ID = "recordful-agent-await";

const STYLE = `
:host { all: initial; }
.note {
  position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
  display: flex; align-items: center; gap: 12px; padding: 10px 10px 10px 16px;
  border-radius: 16px; background: #1f1f2e; color: #fff; max-width: min(560px, calc(100vw - 32px));
  font: 500 13px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif;
  box-shadow: 0 6px 24px rgba(0,0,0,.3); pointer-events: auto;
}
.dot { width: 8px; height: 8px; border-radius: 50%; background: #4F46E5; flex: none; }
.text { display: flex; flex-direction: column; gap: 2px; }
.who { opacity: .7; font-size: 12px; }
button {
  all: unset; cursor: pointer; padding: 8px 16px; border-radius: 999px; flex: none;
  background: #fff; color: #1f1f2e; font-weight: 600;
}
button:hover { background: #e8e8f0; }
button:focus-visible { outline: 2px solid #4F46E5; outline-offset: 2px; }
`;

let host = null;
let done = false;

/** Shows the note with `prompt`; showing it again replaces it, and an earlier Done is kept. */
export const showAwait = ({ prompt, reset = false }) => {
  if (reset) done = false;
  if (done) return { shown: false, done: true };
  host?.remove();
  host = document.createElement("div");
  host.id = AWAIT_HOST_ID;
  host.style.cssText = "position:fixed!important;z-index:2147483647!important;";
  const shadow = host.attachShadow({ mode: "closed" });
  shadow.innerHTML = `<style>${STYLE}</style><div class="note" role="alertdialog" aria-live="assertive"><span class="dot"></span><span class="text"><span class="who"></span><span class="prompt"></span></span><button type="button"></button></div>`;
  shadow.querySelector(".who").textContent =
    chrome.i18n.getMessage("agentAwaitWaiting") || "The AI agent is waiting for you";
  shadow.querySelector(".prompt").textContent = String(prompt || "");
  const button = shadow.querySelector("button");
  button.textContent = chrome.i18n.getMessage("agentAwaitDone") || "Done";
  button.addEventListener("click", () => {
    done = true;
    host?.remove();
    host = null;
  });
  // Beside the agent's own chip, never under it.
  (document.getElementById(STOP_CHIP_HOST_ID)?.parentNode || document.documentElement).appendChild(host);
  return { shown: true, done: false };
};

/** Whether the person pressed Done; the note goes either way once they have. */
export const awaitDone = () => ({ done });
