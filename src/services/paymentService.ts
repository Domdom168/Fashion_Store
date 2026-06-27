import api from './api';

export interface QRResponse {
  qrString: string;
  billNumber: string;
}

export const generateQR = async (orderId: number): Promise<QRResponse> => {
  const response = await api.post('/payment/generate-qr', { orderId });
  return response.data;
};