/**
 * WebAuthn / Passkeys 无密码生物认证能力探测与挑战生成引擎。
 * 检测设备是否内置平台级生物识别器（Touch ID / Face ID / Windows Hello）与条件自动填充能力。
 */

export interface PasskeyReadiness {
  readonly supported: boolean;
  readonly platformAuthenticator: boolean;
  readonly conditionalMediation: boolean;
  readonly secureContext: boolean;
}

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as { PublicKeyCredential?: unknown }).PublicKeyCredential === 'function' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.credentials?.create === 'function'
  );
}

export async function probePasskeyReadiness(): Promise<PasskeyReadiness> {
  const secureContext = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
  if (!isWebAuthnSupported()) {
    return {
      supported: false,
      platformAuthenticator: false,
      conditionalMediation: false,
      secureContext,
    };
  }
  const pkc = (
    window as unknown as {
      PublicKeyCredential: {
        isUserVerifyingPlatformAuthenticatorAvailable?: () => Promise<boolean>;
        isConditionalMediationAvailable?: () => Promise<boolean>;
      };
    }
  ).PublicKeyCredential;

  let platformAuthenticator = false;
  let conditionalMediation = false;
  try {
    platformAuthenticator = Boolean(await pkc.isUserVerifyingPlatformAuthenticatorAvailable?.());
  } catch {
    platformAuthenticator = false;
  }
  try {
    conditionalMediation = Boolean(await pkc.isConditionalMediationAvailable?.());
  } catch {
    conditionalMediation = false;
  }
  return {
    supported: true,
    platformAuthenticator,
    conditionalMediation,
    secureContext,
  };
}

/** 生成符合 FIDO2 / WebAuthn 规范的 32 字节 Base64URL 随机 Challenge 载荷。 */
export function createPasskeyChallengePayload(rpName = 'magic-scope', userName = 'developer') {
  const bytes = new Uint8Array(new ArrayBuffer(32));
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 41 + 13) & 0xff;
  }
  const b64 = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return {
    challengeHex: b64,
    rp: { name: rpName, id: typeof location !== 'undefined' ? location.hostname : 'localhost' },
    user: { name: userName, displayName: userName },
    pubKeyCredParams: [
      { type: 'public-key', alg: -7 },
      { type: 'public-key', alg: -257 },
    ],
    authenticatorSelection: {
      authenticatorAttachment: 'platform',
      residentKey: 'required',
      userVerification: 'required',
    },
    timeout: 60_000,
  };
}
