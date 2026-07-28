import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type GenerateRegistrationOptionsOpts,
  type VerifyRegistrationResponseOpts,
  type GenerateAuthenticationOptionsOpts,
  type VerifyAuthenticationResponseOpts,
} from '@simplewebauthn/server';

const rpName = 'PBAC Template';
const rpID = process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).hostname : 'localhost';
const origin = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function createPasskeyRegistrationOptions(
  user: { id: string; email: string },
  existingCredentials: any[] = []
) {
  const options: GenerateRegistrationOptionsOpts = {
    rpName,
    rpID,
    userID: new Uint8Array(Buffer.from(user.id)),
    userName: user.email,
    attestationType: 'none',
    excludeCredentials: existingCredentials.map((cred) => ({
      id: cred.credential_id,
      type: 'public-key',
      transports: cred.transports,
    })),
    authenticatorSelection: {
      residentKey: 'required',
      userVerification: 'preferred',
    },
  };

  return await generateRegistrationOptions(options);
}

export async function verifyPasskeyRegistration(
  response: any,
  expectedChallenge: string
) {
  const opts: VerifyRegistrationResponseOpts = {
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false,
  };

  return await verifyRegistrationResponse(opts);
}

export async function createPasskeyAuthenticationOptions(
  user?: { id: string },
  existingCredentials: any[] = []
) {
  const options: GenerateAuthenticationOptionsOpts = {
    rpID,
    allowCredentials: existingCredentials.map((cred) => ({
      id: cred.credential_id,
      type: 'public-key',
      transports: cred.transports,
    })),
    userVerification: 'preferred',
  };

  return await generateAuthenticationOptions(options);
}

export async function verifyPasskeyAuthentication(
  response: any,
  expectedChallenge: string,
  credential: any
) {
  let pubKeyHex = credential.public_key;
  if (pubKeyHex.startsWith('\\x')) pubKeyHex = pubKeyHex.slice(2);
  const publicKeyBytes = Buffer.from(pubKeyHex, 'hex');

  const opts: VerifyAuthenticationResponseOpts = {
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: {
      id: credential.credential_id,
      publicKey: new Uint8Array(publicKeyBytes),
      counter: credential.counter,
      transports: credential.transports,
    },
    requireUserVerification: false,
  };

  return await verifyAuthenticationResponse(opts);
}
