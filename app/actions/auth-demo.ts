'use server';

import * as v from 'valibot';
import { prisma } from '@/lib/prisma';
import {
  clearDemoSessionCookie,
  setDemoSessionCookie,
  type DemoSessionPayload,
} from '@/lib/auth/demo-session';
import { isCommentsDatabaseConfigured } from '@/lib/comments/db';
import { revalidatePath } from 'next/cache';

const PostPathSchema = v.pipe(v.string(), v.regex(/^\/posts\/[a-z0-9-]+$/));

const NameSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1, 'Enter a display name'),
  v.maxLength(50, 'Name is too long')
);

export async function signInDemo(formData: FormData): Promise<void> {
  if (!isCommentsDatabaseConfigured()) {
    return;
  }
  const raw = formData.get('name');
  const parsed = v.safeParse(NameSchema, raw);
  if (!parsed.success) {
    return;
  }
  const name = parsed.output;
  const user = await prisma.user.create({
    data: { name },
  });
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
  const payload: DemoSessionPayload = { userId: user.id, name: user.name, exp };
  await setDemoSessionCookie(payload);
  revalidatePath('/');
  const pathRaw = formData.get('currentPath');
  const pathParsed = v.safeParse(PostPathSchema, pathRaw);
  if (pathParsed.success) {
    revalidatePath(pathParsed.output);
  }
}

export async function signOutDemo(formData: FormData): Promise<void> {
  await clearDemoSessionCookie();
  revalidatePath('/');
  const pathRaw = formData.get('currentPath');
  const pathParsed = v.safeParse(PostPathSchema, pathRaw);
  if (pathParsed.success) {
    revalidatePath(pathParsed.output);
  }
}
