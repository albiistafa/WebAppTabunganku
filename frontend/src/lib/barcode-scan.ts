import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";

let qrScanner: Html5Qrcode | null = null;
let isProcessing = false; // shared lock: camera + hardware scanner can't double-submit
const SCAN_KEYSTROKE_GAP_MS = 50; // hardware scanners "type" far faster than a human
let buffer = "";
let lastKeyTime = 0;
let onDetect: ((code: string) => void) | null = null;

async function handleCodeDetected(code: string) {
  if (isProcessing || !onDetect) return;
  isProcessing = true;
  try {
    await onDetect(code);
  } finally {
    isProcessing = false;
  }
}

function handleHardwareScannerKeydown(e: KeyboardEvent) {
  const now = performance.now();
  if (now - lastKeyTime > SCAN_KEYSTROKE_GAP_MS) buffer = "";
  lastKeyTime = now;

  if (e.key === "Enter") {
    if (buffer.length > 0) handleCodeDetected(buffer);
    buffer = "";
    return;
  }
  if (e.key.length === 1) buffer += e.key;
}

document.addEventListener("keydown", handleHardwareScannerKeydown);

// Hardware scanner listens globally regardless of camera state — register
// the handler once when the page mounts.
export function registerScanHandler(cb: (code: string) => void) {
  onDetect = cb;
}

export function unregisterScanHandler() {
  onDetect = null;
}

export async function startCameraScan() {
  // Support the printed CODE128 cards plus QR, so the camera reads the same
  // barcodes the hardware scanner does.
  qrScanner = new Html5Qrcode("camera-preview", {
    formatsToSupport: [Html5QrcodeSupportedFormats.CODE_128, Html5QrcodeSupportedFormats.QR_CODE],
    verbose: false,
  });
  await qrScanner.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: 250 },
    (decodedText) => handleCodeDetected(decodedText),
    // ponytail: no error callback — html5-qrcode fires this on every failed
    // frame decode, which is normal noise, not worth surfacing
    undefined,
  );
}

export async function stopCameraScan() {
  await qrScanner?.stop();
  qrScanner = null;
}
