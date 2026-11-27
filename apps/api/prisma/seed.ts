// Demo-only records have reserved IDs. Do not run this seed against real user data.
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
const { hashPassword } = require('better-auth/crypto');
const DEMO_PASSWORD = 'NearoDemo!2026';
async function main() {
  const latitude = Number(process.env.SEED_BASE_LAT ?? 6.5095);
  const longitude = Number(process.env.SEED_BASE_LNG ?? 3.3711);
  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  )
    throw new Error('Invalid seed coordinates');
  const people = [
    {
      id: 'nearo-demo-ada',
      name: 'Ada Okoro',
      profession: 'Mechanic',
      bio: 'Vehicle maintenance in Yaba.',
      lat: 0.003,
      lng: 0.002,
      calls: true,
      messages: true,
      email: 'free@nearo.demo',
      tier: 'FREE',
    },
    {
      id: 'nearo-demo-tunde',
      name: 'Tunde Bello',
      profession: 'Auto electrician',
      bio: 'Electrical diagnostics and repairs.',
      lat: -0.003,
      lng: 0.004,
      calls: false,
      messages: true,
      email: 'pro@nearo.demo',
      tier: 'PRO',
    },
    {
      id: 'nearo-demo-zainab',
      name: 'Zainab Musa',
      profession: 'Software developer',
      bio: 'Building local technology.',
      lat: 0.004,
      lng: -0.003,
      calls: true,
      messages: false,
      email: 'plus@nearo.demo',
      tier: 'PLUS',
    },
    {
      id: 'nearo-demo-chidi',
      name: 'Chidi Nwosu',
      profession: 'Product designer',
      bio: 'Designing useful digital services.',
      lat: -0.004,
      lng: -0.002,
      calls: false,
      messages: false,
      email: 'guest@nearo.demo',
      tier: 'FREE',
    },
  ];
  for (const person of people) {
    const passwordHash = await hashPassword(DEMO_PASSWORD);
    await db.user.upsert({
      where: { email: person.email },
      create: {
        id: person.id,
        name: person.name,
        email: person.email,
        emailVerified: true,
        bio: person.bio,
        profession: person.profession,
        interests: [person.profession],
      },
      update: {
        name: person.name,
        emailVerified: true,
        bio: person.bio,
        profession: person.profession,
      },
    });
    const demoUser = await db.user.findUniqueOrThrow({
      where: { email: person.email },
      select: { id: true },
    });
    await db.account.upsert({
      where: { id: `nearo-demo-account-${person.id}` },
      create: {
        id: `nearo-demo-account-${person.id}`,
        accountId: demoUser.id,
        providerId: 'credential',
        userId: demoUser.id,
        password: passwordHash,
      },
      update: { password: passwordHash },
    });
    await db.userSubscription.upsert({
      where: { userId: demoUser.id },
      create: {
        userId: demoUser.id,
        tier: person.tier,
        status: 'ACTIVE',
        currentPeriodStart: new Date(),
        currentPeriodEnd:
          person.tier === 'FREE' ? null : new Date(Date.now() + 30 * 86400000),
      },
      update: {
        tier: person.tier,
        status: 'ACTIVE',
        isMock: false,
        isTest: false,
        currentPeriodStart: new Date(),
        currentPeriodEnd:
          person.tier === 'FREE' ? null : new Date(Date.now() + 30 * 86400000),
      },
    });
    await db.userPreference.upsert({
      where: { userId: person.id },
      create: {
        userId: person.id,
        discoverableGlobally: true,
        shareLocationGlobally: true,
        allowDirectMessages: person.messages,
        allowCalls: person.calls,
        phoneNumber: person.calls ? '+2348012345678' : null,
      },
      update: {
        discoverableGlobally: true,
        shareLocationGlobally: true,
        allowDirectMessages: person.messages,
        allowCalls: person.calls,
        phoneNumber: person.calls ? '+2348012345678' : null,
      },
    });
    const lat = latitude + person.lat,
      lng = longitude + person.lng;
    await db.locationUpdate.upsert({
      where: { userId: person.id },
      create: {
        userId: person.id,
        latitude: lat,
        longitude: lng,
        recordedAt: new Date(),
      },
      update: { latitude: lat, longitude: lng, recordedAt: new Date() },
    });
    await db.$executeRaw`UPDATE "LocationUpdate" SET "point" = ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography WHERE "userId" = ${person.id}`;
  }
  const networks = [
    {
      id: 'nearo-demo-mechanics',
      name: 'Yaba Auto Mechanics',
      category: 'Automotive',
      description: 'Local vehicle repair professionals.',
      ownerId: people[0].id,
      members: [people[0].id, people[1].id],
    },
    {
      id: 'nearo-demo-builders',
      name: 'Lagos Tech Builders',
      category: 'Technology',
      description: 'People building technology in Lagos.',
      ownerId: people[2].id,
      members: [people[2].id, people[3].id],
    },
  ];
  for (const network of networks) {
    const { members, ...data } = network;
    await db.network.upsert({
      where: { id: data.id },
      create: { ...data, latitude, longitude },
      update: {
        name: data.name,
        description: data.description,
        category: data.category,
      },
    });
    for (const userId of members) {
      await db.networkMembership.upsert({
        where: { networkId_userId: { networkId: data.id, userId } },
        create: {
          networkId: data.id,
          userId,
          role: userId === data.ownerId ? 'ADMIN' : 'MEMBER',
          status: 'APPROVED',
        },
        update: {
          role: userId === data.ownerId ? 'ADMIN' : 'MEMBER',
          status: 'APPROVED',
        },
      });
      await db.networkLocationPreference.upsert({
        where: { networkId_userId: { networkId: data.id, userId } },
        create: { networkId: data.id, userId, shareLocation: true },
        update: { shareLocation: true },
      });
    }
  }
  // Seed demo-to-demo messages; optionally target a specific existing account in a demo database.
  const inboxUserId = process.env.SEED_INBOX_USER_ID || people[1].id;
  if (
    !(await db.user.findUnique({
      where: { id: inboxUserId },
      select: { id: true },
    }))
  )
    throw new Error('SEED_INBOX_USER_ID does not identify an existing user');
  if (inboxUserId === people[0].id)
    throw new Error('SEED_INBOX_USER_ID must differ from the demo sender');
  const [participantOneId, participantTwoId] = [people[0].id, inboxUserId].sort(
    (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)),
  );
  const conversation = await db.conversation.upsert({
    where: {
      participantOneId_participantTwoId: { participantOneId, participantTwoId },
    },
    create: { participantOneId, participantTwoId },
    update: {},
  });
  for (const [index, content] of [
    'Hello! Are you available in Yaba today?',
    'I can help with vehicle repairs this afternoon.',
  ].entries()) {
    const id = `nearo-demo-message-${inboxUserId}-${index}`;
    await db.message.upsert({
      where: { id },
      create: {
        id,
        conversationId: conversation.id,
        senderId: people[0].id,
        content,
      },
      update: {},
    });
  }
  await db.conversation.update({
    where: { id: conversation.id },
    data: { updatedAt: new Date() },
  });
  console.log(
    `Seeded demo logins (password: ${DEMO_PASSWORD}): free@nearo.demo, pro@nearo.demo, plus@nearo.demo. Also seeded four demo people and two networks; locations expire after 60 minutes.`,
  );
}
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
