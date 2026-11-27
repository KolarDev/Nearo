import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { expo } from '@better-auth/expo';
import { prisma } from './database';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}
export function createAuth() {
  const secret = required('BETTER_AUTH_SECRET');
  if (secret.length < 32)
    throw new Error('BETTER_AUTH_SECRET must be at least 32 characters');
  return betterAuth({
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    baseURL: required('BETTER_AUTH_URL'),
    basePath: '/api/v1/auth',
    secret,
    trustedOrigins: [
      'nearo://',
      'nearo://*',
      ...(process.env.NODE_ENV !== 'production'
        ? ['exp://', 'exp://**', 'http://localhost:3000']
        : []),
      ...(process.env.TRUSTED_WEB_ORIGINS?.split(',')
        .map((origin) => origin.trim())
        .filter(Boolean) ?? []),
    ],
    socialProviders: {
      google: {
        clientId: required('GOOGLE_CLIENT_ID'),
        clientSecret: required('GOOGLE_CLIENT_SECRET'),
      },
    },
    plugins: [expo()],
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await prisma.userPreference.upsert({
              where: { userId: user.id },
              create: { userId: user.id },
              update: {},
            });
            await prisma.userSubscription.upsert({
              where: { userId: user.id },
              create: { userId: user.id },
              update: {},
            });
          },
        },
      },
    },
  });
}
export type Auth = ReturnType<typeof createAuth>;
let auth: Auth | undefined;
export function getAuth(): Auth {
  return (auth ??= createAuth());
}
