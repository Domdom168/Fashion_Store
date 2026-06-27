import React, { useState, useEffect } from "react";
import { QRCodeCanvas } from "qrcode.react";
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

  useEffect(() => {
    const loadQR = async () => {
      try {
        const data = await generateQR(orderId);
        setQrString(data.qrString);
        setBillNumber(data.billNumber);
      } catch (err) {
        console.error("QR generation failed:", err);
        setError("Failed to generate QR code. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    loadQR();
  }, [orderId]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white p-8 rounded-xl max-w-md w-full text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Generating QR code...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white p-8 rounded-xl max-w-md w-full text-center">
          <p className="text-red-600">{error}</p>
          <button
            onClick={onClose}
            className="mt-4 px-4 py-2 bg-gray-200 rounded"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-8 rounded-xl max-w-md w-full shadow-lg">
        <h2 className="text-2xl font-bold text-center mb-2">Pay with Bakong</h2>
        <p className="text-gray-600 text-center mb-6">
          Scan the QR code with your Bakong app
        </p>

        <div className="flex justify-center mb-4">
          <QRCodeCanvas value={qrString} size={220} level="H" />
        </div>

        <div className="text-center text-sm text-gray-500 space-y-1">
          <p>
            Amount:{" "}
            <span className="font-semibold text-gray-800">
              ${amount.toFixed(2)}
            </span>
          </p>
          <p>
            Reference:{" "}
            <span className="font-mono text-gray-800">{billNumber}</span>
          </p>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={onPaymentSuccess}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-lg font-medium transition"
          >
            I have paid
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-lg font-medium transition"
          >
            Cancel
          </button>
        </div>
        <p className="text-xs text-gray-400 text-center mt-4">
          After scanning and paying, click "I have paid" to confirm.
        </p>
      </div>
    </div>
  );
};

export default PaymentQRModal;
