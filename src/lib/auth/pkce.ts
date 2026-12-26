import { createHash, randomBytes } from 'node:crypto'

/** PKCE (RFC 7636) для VK ID: verifier 43–128 символов из алфавита base64url. */
export function generateCodeVerifier(): string {
  return randomBytes(48).toString('base64url')
}

export function codeChallengeS256(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url')
}

/** Непредсказуемый state против CSRF в OAuth-колбэке. */
export function generateState(): string {
  return randomBytes(24).toString('base64url')
}
