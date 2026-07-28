import * as OTPAuth from 'otpauth';
import QRCode from 'qrcode';

export interface TOTPSetupResult {
  secret: string;
  qrCodeUrl: string;
}

export async function setupTOTP(userEmail: string): Promise<TOTPSetupResult> {
  const secret = new OTPAuth.Secret({ size: 20 });
  const appName = 'PBAC Template';
  
  const totp = new OTPAuth.TOTP({
    issuer: appName,
    label: userEmail,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: secret,
  });

  const otpauth = totp.toString();
  const qrCodeUrl = await QRCode.toDataURL(otpauth);
  
  return { secret: secret.base32, qrCodeUrl };
}

export function verifyTOTP(token: string, secretBase32: string): boolean {
  const totp = new OTPAuth.TOTP({
    issuer: 'PBAC Template',
    label: 'User',
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });

  const delta = totp.validate({ token, window: 1 });
  return delta !== null;
}
