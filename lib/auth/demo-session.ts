import { cookies } from 'next/headers';
import { createHmac, timingSafeEqual } from 'crypto';

const COOKIE_NAME = 'curious_comment_session';
const MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days

function getSecret(): string {
  return (
    process.env.COMMENTS_SESSION_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    'dev-comments-secret-change-me'
  );
}

function sign(payload: string): string {
  return createHmac('sha256', getSecret()).update(payload).digest('base64url');
}

export interface DemoSessionPayload {
  userId: string;
  name: string;
  exp: number;
}

export function serializeSession(payload: DemoSessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = sign(body);
  return `${body}.${sig}`;
}

export function parseSession(token: string): DemoSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [body, sig] = parts;
  if (!body || !sig) {
    return null;
  }
  const expected = sign(body);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return null;
    }
  } catch {
    return null;
  }
  try {
    const json = Buffer.from(body, 'base64url').toString('utf8');
    const data = JSON.parse(json) as DemoSessionPayload;
    if (
      typeof data.userId !== 'string' ||
      typeof data.name !== 'string' ||
      typeof data.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() / 1000 > data.exp) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export async function getDemoSession(): Promise<DemoSessionPayload | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE_NAME)?.value;
  if (!raw) {
    return null;
  }
  return parseSession(raw);
}

export async function setDemoSessionCookie(payload: DemoSessionPayload): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE_NAME, serializeSession(payload), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_SEC,
  });
}

export async function clearDemoSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}
