import React, { useEffect, useRef, useState } from "react";
import {
  Html5Qrcode,
  Html5QrcodeSupportedFormats,
} from "html5-qrcode";
import "./QrScannerPage.css";

const READER_ID = "qr-code-reader";
const MEDICINE_PRICE_LIST_URL = "https://www.neohospital.com/medicine-price-list";

const getCameraErrorMessage = (error) => {
  const name = error?.name || "";
  const details = String(error?.message || error || "");

  if (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    /permission denied|not allowed/i.test(details)
  ) {
    return "Camera permission nahi mili. Browser ya site settings mein Camera ko Allow karke dobara try karein.";
  }

  if (
    name === "NotFoundError" ||
    name === "DevicesNotFoundError" ||
    /no camera|camera.*not found/i.test(details)
  ) {
    return "Is device par camera nahi mila.";
  }

  return "Camera start nahi ho paya. Camera permission check karke dobara try karein.";
};

function QrScannerPage() {
  const scannerRef = useRef(null);
  const startingRef = useRef(false);
  const scannedRef = useRef(false);
  const [status, setStatus] = useState("ready");
  const [message, setMessage] = useState("");

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current;
      if (!scanner) return;

      if (scanner.isScanning) {
        scanner
          .stop()
          .then(() => scanner.clear())
          .catch((error) => console.error("Failed to stop QR camera:", error));
      } else {
        scanner.clear();
      }
    };
  }, []);

  const startScanning = async () => {
    if (startingRef.current || scannerRef.current?.isScanning) return;

    if (!window.isSecureContext) {
      setStatus("error");
      setMessage("Camera scanning ke liye website HTTPS par kholni hogi.");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setMessage("Is browser mein camera scanning support nahi hai.");
      return;
    }

    startingRef.current = true;
    scannedRef.current = false;
    setStatus("requesting");
    setMessage("");

    const scanner = new Html5Qrcode(READER_ID, {
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      verbose: false,
    });
    scannerRef.current = scanner;

    try {
      await scanner.start(
        { facingMode: { ideal: "environment" } },
        {
          fps: 10,
          qrbox: (width, height) => {
            const size = Math.floor(Math.min(width, height) * 0.75);
            return { width: size, height: size };
          },
        },
        async () => {
          if (scannedRef.current) return;
          scannedRef.current = true;
          setStatus("redirecting");

          try {
            if (scanner.isScanning) await scanner.stop();
            scanner.clear();
          } catch (error) {
            console.error("Failed to stop QR camera after scan:", error);
          }

          window.location.assign(MEDICINE_PRICE_LIST_URL);
        },
        () => {}
      );
      setStatus("scanning");
    } catch (error) {
      try {
        if (scanner.isScanning) await scanner.stop();
        scanner.clear();
      } catch (cleanupError) {
        console.error("Failed to clean up QR camera after startup error:", cleanupError);
      }
      scannerRef.current = null;
      setStatus("error");
      setMessage(getCameraErrorMessage(error));
    } finally {
      startingRef.current = false;
    }
  };

  return (
    <main className="qr-scan-page">
      <section className="qr-scan-card" aria-labelledby="qr-scan-title">
        <p className="qr-scan-eyebrow">Neo Hospital</p>
        <h1 id="qr-scan-title">QR Code Scanner</h1>
        <p className="qr-scan-instructions">
          QR code ko camera ke saamne rakhein. Scan hote hi Medicine Price List khul jayegi.
        </p>

        <div className="qr-scan-viewfinder">
          <div id={READER_ID} className="qr-scan-reader" />
          {status === "ready" && (
            <p className="qr-scan-placeholder">Camera shuru karne ke liye button dabayein</p>
          )}
        </div>

        <div className="qr-scan-feedback" role="status" aria-live="polite">
          {status === "requesting" && "Camera permission ka intezar hai..."}
          {status === "scanning" && "QR code scan ho raha hai..."}
          {status === "redirecting" && "QR code mil gaya. Medicine Price List khol rahe hain..."}
          {status === "error" && message}
        </div>

        {status !== "scanning" && status !== "redirecting" && (
          <button
            type="button"
            className="qr-scan-button"
            onClick={startScanning}
            disabled={status === "requesting"}
          >
            {status === "requesting" ? "Camera shuru ho raha hai..." : status === "error" ? "Dobara try karein" : "Scan shuru karein"}
          </button>
        )}
      </section>
    </main>
  );
}

export default QrScannerPage;
