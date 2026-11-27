const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const database = require('../dist/database');
const { NetworksService } = require('../dist/networks/networks.service');
const {
  DiscoveryController,
} = require('../dist/discovery/discovery.controller');
const {
  LocationsController,
} = require('../dist/locations/locations.controller');
const { ForbiddenException } = require('@nestjs/common');
const original = database.prisma;
afterEach(() => {
  database.prisma = original;
});
function setup() {
  const networks = new Map();
  const members = new Map();
  const shares = new Map();
  const people = new Map();
  const key = (id, userId) => `${id}:${userId}`;
  const tx = {
    $queryRaw: async () => [],
    userSubscription: { findUnique: async () => null },
    network: {
      count: async ({ where }) =>
        [...networks.values()].filter(
          (n) => n.ownerId === where.ownerId && n.isPublic,
        ).length,
      create: async ({ data }) => {
        const value = { id: 'n1', isPublic: true, ...data };
        networks.set(value.id, value);
        return value;
      },
      findFirst: async ({ where }) => {
        const n = networks.get(where.id);
        return n && n.isPublic ? n : null;
      },
    },
    networkMembership: {
      create: async ({ data }) => {
        members.set(key(data.networkId, data.userId), data);
        return data;
      },
      findUnique: async ({ where }) =>
        members.get(
          key(where.networkId_userId.networkId, where.networkId_userId.userId),
        ) ?? null,
      upsert: async ({ where, create, update }) => {
        const k = key(
          where.networkId_userId.networkId,
          where.networkId_userId.userId,
        );
        const result = members.has(k)
          ? { ...members.get(k), ...update }
          : create;
        members.set(k, result);
        return result;
      },
      update: async ({ where, data }) => {
        const k = key(
          where.networkId_userId.networkId,
          where.networkId_userId.userId,
        );
        const result = { ...members.get(k), ...data };
        members.set(k, result);
        return result;
      },
      deleteMany: async ({ where }) => {
        members.delete(key(where.networkId, where.userId));
      },
      findMany: async ({ where }) => {
        assert.equal(where.status, 'APPROVED');
        assert.equal(where.user.preference.is.shareLocationGlobally, true);
        assert.equal(
          where.user.networkLocationPreferences.some.shareLocation,
          true,
        );
        assert.equal(
          where.user.networkLocationPreferences.some.networkId,
          where.networkId,
        );
        assert.ok(where.user.location.is.recordedAt.gte instanceof Date);
        return [...members.values()]
          .filter((member) => {
            const person = people.get(member.userId);
            const share = shares.get(key(where.networkId, member.userId));
            return (
              member.networkId === where.networkId &&
              member.status === 'APPROVED' &&
              member.userId !== where.userId.not &&
              person?.preference?.shareLocationGlobally &&
              share?.shareLocation &&
              person.location &&
              person.location.recordedAt >=
                where.user.location.is.recordedAt.gte
            );
          })
          .map((member) => ({ user: people.get(member.userId) }));
      },
    },
    networkLocationPreference: {
      create: async ({ data }) => {
        const value = { shareLocation: false, ...data };
        shares.set(key(data.networkId, data.userId), value);
        return value;
      },
      deleteMany: async ({ where }) =>
        shares.delete(key(where.networkId, where.userId)),
      upsert: async ({ where, create, update }) => {
        const k = key(
          where.networkId_userId.networkId,
          where.networkId_userId.userId,
        );
        const result = shares.has(k)
          ? { ...shares.get(k), ...update }
          : { shareLocation: false, ...create };
        shares.set(k, result);
        return result;
      },
    },
  };
  database.prisma = { ...tx, $transaction: async (fn) => fn(tx) };
  const service = new NetworksService();
  const addPerson = (id, global = true) =>
    people.set(id, {
      id,
      name: id,
      bio: null,
      image: null,
      profession: null,
      interests: [],
      preference: {
        shareLocationGlobally: global,
        allowDirectMessages: false,
        allowCalls: false,
        phoneNumber: '+2348012345678',
      },
      location: { latitude: 6.5, longitude: 3.3, recordedAt: new Date() },
    });
  return { service, networks, members, shares, people, addPerson };
}

test('network creation makes creator approved admin with location sharing off', async () => {
  const f = setup();
  await f.service.create('owner', {
    name: 'Mechanics',
    description: 'Repairs',
    category: 'Autos',
  });
  assert.equal(f.members.get('n1:owner').role, 'ADMIN');
  assert.equal(f.members.get('n1:owner').status, 'APPROVED');
  assert.equal(f.shares.get('n1:owner').shareLocation, false);
});

test('public map allows nonmembers while only approved opted-in fresh members appear', async () => {
  const f = setup();
  await f.service.create('owner', {
    name: 'Mechanics',
    description: '',
    category: 'Autos',
  });
  for (const id of [
    'owner',
    'approved',
    'pending',
    'off',
    'stale',
    'unrelated',
  ])
    f.addPerson(id);
  for (const [id, status] of [
    ['approved', 'APPROVED'],
    ['pending', 'PENDING'],
    ['off', 'APPROVED'],
    ['stale', 'APPROVED'],
  ])
    f.members.set(`n1:${id}`, { networkId: 'n1', userId: id, status });
  for (const id of ['approved', 'pending', 'stale'])
    f.shares.set(`n1:${id}`, { shareLocation: true });
  f.people.get('stale').location.recordedAt = new Date(
    Date.now() - 61 * 60 * 1000,
  );
  const result = await f.service.locations('n1', 'visitor');
  assert.deepEqual(
    result.map((p) => p.id),
    ['approved'],
  );
  assert.equal(Object.hasOwn(result[0], 'phoneNumber'), false);
});

test('join remains pending until approved and network location sharing is enabled', async () => {
  const f = setup();
  await f.service.create('owner', {
    name: 'Mechanics',
    description: '',
    category: 'Autos',
  });
  f.addPerson('applicant');
  assert.equal((await f.service.join('n1', 'applicant')).status, 'PENDING');
  assert.equal((await f.service.locations('n1', 'visitor')).length, 0);
  await f.service.decide('n1', 'owner', 'applicant', 'APPROVED');
  assert.equal(f.shares.get('n1:applicant').shareLocation, false);
  assert.equal((await f.service.locations('n1', 'visitor')).length, 0);
  await f.service.setLocation('n1', 'applicant', true);
  assert.equal((await f.service.locations('n1', 'visitor'))[0].id, 'applicant');
  f.people.get('applicant').preference.shareLocationGlobally = false;
  assert.equal((await f.service.locations('n1', 'visitor')).length, 0);
});

test('global discovery query enforces both global opt-ins and freshness and removes forbidden phone', async () => {
  let query;
  database.prisma = {
    $queryRaw: async (strings) => {
      query = strings.join('?');
      return [
        {
          id: 'person',
          name: 'Person',
          phoneNumber: '+2348012345678',
          allowCalls: false,
          allowDirectMessages: false,
        },
      ];
    },
  };
  const result = await new DiscoveryController({}).nearby(
    { userId: 'viewer' },
    { lat: 6.5, lng: 3.3, radiusMeters: 10000, limit: 50 },
  );
  assert.match(query, /"shareLocationGlobally" = true/);
  assert.match(query, /"discoverableGlobally" = true/);
  assert.match(query, /INTERVAL '60 minutes'/);
  assert.match(query, /ST_DWithin/);
  assert.equal(Object.hasOwn(result[0], 'phoneNumber'), false);
});

test('location upload is refused when global sharing is disabled', async () => {
  let writes = 0;
  database.prisma = {
    $transaction: async (fn) =>
      fn({
        $queryRaw: async () => [],
        userPreference: {
          findUnique: async () => ({ shareLocationGlobally: false }),
        },
        locationUpdate: {
          upsert: async () => {
            writes++;
          },
        },
        $executeRaw: async () => {
          writes++;
        },
      }),
  };
  await assert.rejects(
    new LocationsController().update(
      { userId: 'u1' },
      { latitude: 6.5, longitude: 3.3 },
    ),
    ForbiddenException,
  );
  assert.equal(writes, 0);
});

test('pending members cannot share and only approved admins can approve requests', async () => {
  const f = setup();
  await f.service.create('owner', {
    name: 'Mechanics',
    description: '',
    category: 'Autos',
  });
  await f.service.join('n1', 'applicant');
  await assert.rejects(
    f.service.setLocation('n1', 'applicant', true),
    ForbiddenException,
  );
  await assert.rejects(
    f.service.decide('n1', 'applicant', 'applicant', 'APPROVED'),
    ForbiddenException,
  );
});
