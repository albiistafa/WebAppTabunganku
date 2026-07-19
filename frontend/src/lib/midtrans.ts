// Midtrans Snap (sandbox by default). The transaction TOKEN must be minted
// server-side with the secret Server Key — never here. This module only loads
// Snap.js and opens the popup for a token the backend returns.
//
// Enable by setting in .env:
//   VITE_MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxx
//   VITE_MIDTRANS_SNAP_URL=https://app.sandbox.midtrans.com/snap/snap.js  (default)
// Leave the client key blank to use the simulated payment page (no backend).

const CLIENT_KEY = import.meta.env.VITE_MIDTRANS_CLIENT_KEY as string | undefined;
const SNAP_URL = (import.meta.env.VITE_MIDTRANS_SNAP_URL as string | undefined) ?? "https://app.sandbox.midtrans.com/snap/snap.js";

export interface SnapResult {
  order_id: string;
  transaction_status: string;
  payment_type?: string;
  [k: string]: unknown;
}
export interface SnapCallbacks {
  onSuccess?: (r: SnapResult) => void;
  onPending?: (r: SnapResult) => void;
  onError?: (r: SnapResult) => void;
  onClose?: () => void;
}

declare global {
  interface Window {
    snap?: { pay: (token: string, cb: SnapCallbacks) => void };
  }
}

export const midtransEnabled = () => !!CLIENT_KEY;

let loader: Promise<void> | null = null;
function loadSnap(): Promise<void> {
  if (window.snap) return Promise.resolve();
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SNAP_URL;
    s.setAttribute("data-client-key", CLIENT_KEY ?? "");
    s.onload = () => resolve();
    s.onerror = () => {
      loader = null; // allow retry on a later attempt
      reject(new Error("Gagal memuat Midtrans Snap."));
    };
    document.head.appendChild(s);
  });
  return loader;
}

let popupOpen = false; // Snap rejects snap.pay() while a popup is already in view

export async function paySnap(token: string, cb: SnapCallbacks) {
  if (popupOpen) return; // ignore re-entry while a popup is open
  popupOpen = true;
  try {
    await loadSnap();
  } catch (e) {
    popupOpen = false;
    throw e;
  }
  // clear the guard whenever the popup closes (any terminal callback fires)
  const done =
    (fn?: (r: SnapResult) => void) =>
    (r?: SnapResult) => {
      popupOpen = false;
      fn?.(r as SnapResult);
    };
  window.snap!.pay(token, {
    onSuccess: done(cb.onSuccess),
    onPending: done(cb.onPending),
    onError: done(cb.onError),
    onClose: done(cb.onClose),
  });
}
