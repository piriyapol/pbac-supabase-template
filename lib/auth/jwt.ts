import { SignJWT, jwtVerify, type JWTPayload } from 'jose';

// In production, ALWAYS load this from environment variables
const JWT_SECRET_KEY = process.env.JWT_SECRET || 'your-super-secret-fallback-key-change-me-in-production';
const encodedKey = new TextEncoder().encode(JWT_SECRET_KEY);

/**
 * Signs a payload and returns a JWT token.
 * Uses 'jose' for Edge-compatibility in Next.js middleware.
 */
export async function signToken(payload: JWTPayload, expiresIn: string = '24h'): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(encodedKey);
}

/**
 * Verifies a JWT token and returns its payload if valid.
 */
export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, encodedKey, {
      algorithms: ['HS256'],
    });
    return payload;
  } catch (error) {
    // Token is invalid or expired
    return null;
  }
}
