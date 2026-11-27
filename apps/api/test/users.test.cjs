const { test, mock, afterEach } = require('node:test');
const assert = require('node:assert/strict');
require('reflect-metadata');
const { BadRequestException, NotFoundException } = require('@nestjs/common');
const database = require('../dist/database');
const originalPrisma = database.prisma;
const { Prisma } = require('@prisma/client');
const auth = require('../dist/auth');
const { UsersController } = require('../dist/users/users.controller');
const { UpdateProfileDto, UpdatePreferencesDto } = require('../dist/users/dto');
const { validate } = require('class-validator');

const defaults = () => ({
  discoverableGlobally: false,
  shareLocationGlobally: false,
  allowDirectMessages: false,
  allowCalls: false,
  phoneNumber: null,
});
const user = (id) => ({
  id,
  name: 'Original',
  email: `${id}@example.com`,
  emailVerified: true,
  image: null,
  bio: null,
  profession: null,
  interests: [],
  createdAt: new Date(),
  updatedAt: new Date(),
});
let users, preferences;
function fixture() {
  users = new Map([
    ['owner', user('owner')],
    ['viewer', user('viewer')],
  ]);
  preferences = new Map();
  mock.method(auth, 'getAuth', () => ({
    api: {
      getSession: async ({ headers }) => ({
        user: { id: headers.get('x-user-id') },
      }),
    },
  }));
  const userPreference = {
    upsert: async ({ where, create, update }) => {
      const current = preferences.get(where.userId);
      const value = current
        ? { ...current, ...update }
        : { id: `pref-${where.userId}`, ...defaults(), ...create };
      preferences.set(where.userId, value);
      return value;
    },
    findUniqueOrThrow: async ({ where }) => preferences.get(where.userId),
    update: async ({ where, data }) => {
      const updated = { ...preferences.get(where.userId), ...data };
      preferences.set(where.userId, updated);
      return updated;
    },
  };
  database.prisma = {
    userPreference,
    user: {
      findUnique: async ({ where, select }) => {
        const data = users.get(where.id);
        if (!data) return null;
        const result = {};
        for (const [key, value] of Object.entries(select)) {
          if (key === 'preference') {
            const pref = preferences.get(where.id);
            result.preference = pref
              ? Object.fromEntries(
                  Object.keys(value.select).map((field) => [
                    field,
                    pref[field],
                  ]),
                )
              : null;
          } else if (value) result[key] = data[key];
        }
        return result;
      },
      update: async ({ where, data }) => {
        const updated = { ...users.get(where.id), ...data };
        users.set(where.id, updated);
        return updated;
      },
    },
    $transaction: async (callback) =>
      callback({ userPreference, $queryRaw: async () => [] }),
  };
  return new UsersController();
}
const request = (id) => ({ headers: { 'x-user-id': id } });
afterEach(() => {
  mock.restoreAll();
  database.prisma = originalPrisma;
});

test('Better Auth user creation hook provisions restrictive preferences', async () => {
  for (const [key, value] of Object.entries({
    BETTER_AUTH_SECRET: 'test-secret-at-least-thirty-two-characters-long',
    BETTER_AUTH_URL: 'http://localhost:3001',
    GOOGLE_CLIENT_ID: 'test',
    GOOGLE_CLIENT_SECRET: 'test',
  }))
    process.env[key] = value;
  const instance = auth.createAuth();
  const calls = [];
  const subscriptionCalls = [];
  database.prisma = {
    userSubscription: {
      upsert: async (args) => {
        subscriptionCalls.push(args);
        return { tier: 'FREE', ...args.create };
      },
    },
    userPreference: {
      upsert: async (args) => {
        calls.push(args);
        return { ...defaults(), ...args.create };
      },
    },
  };
  await instance.options.databaseHooks.user.create.after({ id: 'new-user' });
  assert.deepEqual(subscriptionCalls, [
    {
      where: { userId: 'new-user' },
      create: { userId: 'new-user' },
      update: {},
    },
  ]);
  const subscriptionModel = Prisma.dmmf.datamodel.models.find(
    (item) => item.name === 'UserSubscription',
  );
  assert.equal(
    subscriptionModel.fields.find((field) => field.name === 'tier').default,
    'FREE',
  );
  assert.deepEqual(calls, [
    {
      where: { userId: 'new-user' },
      create: { userId: 'new-user' },
      update: {},
    },
  ]);
  const model = Prisma.dmmf.datamodel.models.find(
    (item) => item.name === 'UserPreference',
  );
  for (const name of [
    'discoverableGlobally',
    'shareLocationGlobally',
    'allowDirectMessages',
    'allowCalls',
  ])
    assert.equal(
      model.fields.find((field) => field.name === name).default,
      false,
    );
  assert.equal(
    model.fields.find((field) => field.name === 'phoneNumber').isRequired,
    false,
  );
});

test('self reads repair missing preferences and preserve existing settings', async () => {
  const controller = fixture();
  const profile = await controller.me(request('owner'));
  for (const [key, value] of Object.entries(defaults()))
    assert.equal(profile.preferences[key], value);
  preferences.set('owner', {
    ...profile.preferences,
    allowDirectMessages: true,
  });
  const result = await controller.getPreferences(request('owner'));
  assert.equal(result.allowDirectMessages, true);
  preferences.delete('owner');
  const repaired = await controller.getPreferences(request('owner'));
  for (const [key, value] of Object.entries(defaults()))
    assert.equal(repaired[key], value);
});

test('profile and preferences updates persist all editable fields', async () => {
  const controller = fixture();
  const profile = await controller.update(request('owner'), {
    name: 'Ada',
    bio: 'Engineer',
    profession: 'Mechanic',
    interests: ['cars', 'bikes'],
    image: 'https://example.com/photo.png',
  });
  assert.equal(profile.name, 'Ada');
  assert.equal(profile.bio, 'Engineer');
  assert.equal(profile.profession, 'Mechanic');
  assert.deepEqual(profile.interests, ['cars', 'bikes']);
  assert.equal(profile.image, 'https://example.com/photo.png');
  const prefs = await controller.updatePreferences(request('owner'), {
    discoverableGlobally: true,
    shareLocationGlobally: true,
    allowDirectMessages: true,
    allowCalls: true,
    phoneNumber: '+2348012345678',
  });
  assert.equal(prefs.discoverableGlobally, true);
  assert.equal(prefs.shareLocationGlobally, true);
  assert.equal(prefs.allowDirectMessages, true);
  assert.equal(prefs.allowCalls, true);
  assert.equal(prefs.phoneNumber, '+2348012345678');
  const cleared = await controller.updatePreferences(request('owner'), {
    allowCalls: false,
    phoneNumber: null,
  });
  assert.equal(cleared.phoneNumber, null);
  assert.equal(cleared.allowCalls, false);
});

test('calls require a valid saved or submitted phone number', async () => {
  const controller = fixture();
  await assert.rejects(
    controller.updatePreferences(request('owner'), { allowCalls: true }),
    BadRequestException,
  );
  await assert.rejects(
    controller.updatePreferences(request('owner'), {
      allowCalls: true,
      phoneNumber: 'abc',
    }),
    BadRequestException,
  );
  await controller.updatePreferences(request('owner'), {
    phoneNumber: '+2348012345678',
  });
  assert.equal(
    (await controller.updatePreferences(request('owner'), { allowCalls: true }))
      .allowCalls,
    true,
  );
  await assert.rejects(
    controller.updatePreferences(request('owner'), { phoneNumber: null }),
    BadRequestException,
  );
  assert.equal(preferences.get('owner').phoneNumber, '+2348012345678');
});

test('viewer cannot see hidden users or private fields and phone follows call permission', async () => {
  const controller = fixture();
  await controller.getPreferences(request('owner'));
  await assert.rejects(
    controller.publicProfile(request('viewer'), 'owner'),
    NotFoundException,
  );
  await controller.updatePreferences(request('owner'), {
    discoverableGlobally: true,
    allowDirectMessages: true,
    phoneNumber: '+2348012345678',
  });
  const visible = await controller.publicProfile(request('viewer'), 'owner');
  assert.equal(visible.allowDirectMessages, true);
  assert.equal(visible.allowCalls, false);
  for (const field of [
    'phoneNumber',
    'email',
    'shareLocationGlobally',
    'preferences',
  ])
    assert.equal(Object.hasOwn(visible, field), false);
  await controller.updatePreferences(request('owner'), { allowCalls: true });
  const callable = await controller.publicProfile(request('viewer'), 'owner');
  assert.equal(callable.allowCalls, true);
  assert.equal(callable.phoneNumber, '+2348012345678');
  assert.equal(Object.hasOwn(callable, 'email'), false);
  await controller.updatePreferences(request('owner'), {
    discoverableGlobally: false,
  });
  await assert.rejects(
    controller.publicProfile(request('viewer'), 'owner'),
    NotFoundException,
  );
  assert.equal(
    (await controller.publicProfile(request('owner'), 'owner')).id,
    'owner',
  );
});

test('DTO validation rejects malformed profile and permission inputs', async () => {
  const badProfile = Object.assign(new UpdateProfileDto(), {
    name: '',
    interests: ['duplicate', 'duplicate'],
    image: 'not-a-url',
  });
  const badPreferences = Object.assign(new UpdatePreferencesDto(), {
    allowCalls: 'true',
    shareLocationGlobally: null,
  });
  const errors = await validate(badProfile);
  assert.deepEqual(
    new Set(errors.map((error) => error.property)),
    new Set(['name', 'interests', 'image']),
  );
  const preferenceErrors = await validate(badPreferences);
  assert.deepEqual(
    new Set(preferenceErrors.map((error) => error.property)),
    new Set(['allowCalls', 'shareLocationGlobally']),
  );
});
