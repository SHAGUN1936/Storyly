"use client";

import { useEffect } from "react";

/**
 * Makes the phone's (or browser's) Back button close an open dialog instead of leaving the page. The dialog adds one
 * history entry while it is open; pressing Back pops it and closes the dialog, and closing another way (the X, Escape)
 * quietly removes that entry again, so nothing is left behind in the history.
 */
export function useCloseOnBack(onClose: () => void) {
  useEffect(() => {
    const id = Math.random();
    let closedByBack = false;
    window.history.pushState({ ...window.history.state, storylyDialog: id }, "");
    const onPop = () => {
      closedByBack = true;
      onClose();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      // Closed by the X or Escape: take back the entry we added, without leaving the page.
      if (!closedByBack && window.history.state?.storylyDialog === id) {
        // Swallow the popstate our own back() fires, so a React StrictMode remount (dev) or a
        // quick reopen doesn't mistake it for the user pressing Back and close the new dialog.
        const skip = (e: PopStateEvent) => {
          e.stopImmediatePropagation();
          window.removeEventListener("popstate", skip, true);
        };
        window.addEventListener("popstate", skip, true);
        window.history.back();
      }
    };
  }, [onClose]);
}
