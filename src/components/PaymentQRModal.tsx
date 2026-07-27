import React, { useState, useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { generateQR } from "../services/paymentService";

interface PaymentQRModalProps {
  orderId: number;
  amount: number;
  onPaymentSuccess: () => void;
  onClose: () => void;
}

const PaymentQRModal: React.FC<PaymentQRModalProps> = ({
  orderId,
  amount,
  onPaymentSuccess,
  onClose,
}) => {
  const [qrString, setQrString] = useState<string>("");
  const [billNumber, setBillNumber] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const qrRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadQR = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await generateQR(orderId);

        if (!data || !data.qrString) {
          throw new Error("Invalid QR data received from server");
        }

        setQrString(data.qrString);
        setBillNumber(data.billNumber || `ORD-${orderId}`);
      } catch (err) {
        console.error("QR generation failed:", err);
        setError(
          err instanceof Error ? err.message : "Failed to generate QR code",
        );
      } finally {
        setLoading(false);
      }
    };

    loadQR();
  }, [orderId]);

  const downloadQR = () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext("2d")?.drawImage(img, 0, 0);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `payment-qr-${billNumber}.png`;
      link.click();
    };

    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      {/* Loading State */}
      {loading && (
        <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-100 border-t-blue-600"></div>
            <p className="mt-4 text-gray-600 font-medium">
              Generating QR Code...
            </p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <div className="text-red-500 text-5xl mb-4">⚠️</div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Payment Error
            </h3>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={onClose}
              className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-3 rounded-lg transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Success State - QR Code Display */}
      {!loading && !error && qrString && (
        <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-6 text-white">
            <h2 className="text-2xl font-bold text-center">Scan to Pay</h2>
            <p className="text-blue-100 text-center text-sm mt-1">
              Bakong Payment
            </p>
          </div>

          {/* Content */}
          <div className="p-8">
            {/* Amount Display */}
            <div className="text-center mb-8">
              <p className="text-gray-600 text-sm font-medium mb-2">
                Amount to Pay
              </p>
              <p className="text-4xl font-bold text-blue-600">
                ${amount.toFixed(2)}
              </p>
            </div>

            {/* QR Code Container */}
            <div className="flex justify-center mb-8">
              <div
                ref={qrRef}
                className="p-4 bg-white border-4 border-blue-500 rounded-xl shadow-md"
              >
                <QRCodeSVG
                  value={qrString}
                  size={240}
                  level="H"
                  includeMargin={true}
                  fgColor="#000000"
                  bgColor="#ffffff"
                />
              </div>
            </div>

            {/* Reference Number */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <p className="text-gray-600 text-sm font-medium mb-2">
                Reference Number
              </p>
              <p className="font-mono text-lg font-semibold text-gray-800 break-all">
                {billNumber}
              </p>
            </div>

            {/* Instructions */}
            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6 rounded">
              <p className="text-blue-900 text-sm font-medium">
                📱 Open your Bakong app and scan this QR code to complete
                payment
              </p>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <button
                onClick={downloadQR}
                className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold py-3 rounded-lg transition flex items-center justify-center gap-2"
              >
                <span>📥</span>
                <span>Download</span>
              </button>
              <button
                onClick={onPaymentSuccess}
                className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition flex items-center justify-center gap-2"
              >
                <span>✓</span>
                <span>Paid</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold py-3 rounded-lg transition"
            >
              Cancel
            </button>
          </div>

          {/* Footer Info */}
          <div className="bg-gray-50 px-6 py-4 text-center text-xs text-gray-500 border-t">
            <p>After scanning and paying, click "Paid" to confirm</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentQRModal;
