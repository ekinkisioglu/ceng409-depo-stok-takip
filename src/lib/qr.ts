import QRCode from "qrcode";

export async function urunQrKoduUret(kod: string): Promise<string> {
  return QRCode.toDataURL(kod, { margin: 1, width: 220 });
}
