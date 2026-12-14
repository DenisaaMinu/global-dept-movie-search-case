import "@testing-library/jest-dom/vitest";

// jsdom (the fake browser tests run in) doesn't support <dialog> yet, so we
// add a minimal version that does what browsers do: set `open`, and fire a
// "close" event when it closes. Esc and the focus trap are real-browser
// behaviour and can't be tested here.
// (Guarded, because the route handler tests run in Node, where there's no DOM.)
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
}
