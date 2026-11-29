// Idempotent demo-only Ogbomoso data. Do not run against production accounts.
const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('better-auth/crypto');
const db = new PrismaClient();
const PASSWORD = 'NearoDemo2026!';
const people = [
  [
    'nearo-demo-ada',
    'Aanuoluwapo Adeyemi',
    'free@nearo.demo',
    'Computer Science student',
    'LAUTECH student exploring mobile development.',
    8.1515,
    4.256,
    'FREE',
  ],
  [
    'nearo-demo-tunde',
    'Oluwaseun Adebayo',
    'pro@nearo.demo',
    'Solar engineer',
    'Solar and inverter installations around Ogbomoso.',
    8.1382,
    4.2471,
    'PRO',
  ],
  [
    'nearo-demo-zainab',
    'Morenike Alao',
    'plus@nearo.demo',
    'Business owner',
    'Iya Morenike provisions and fresh food delivery.',
    8.1582,
    4.263,
    'PLUS',
  ],
  [
    'nearo-demo-chidi',
    'Abdulraheem Sanni',
    'admin@nearo.demo',
    'Transport coordinator',
    'LAUTECH and Ogbomoso town trips; ask for a safe ride.',
    8.146,
    4.2521,
    'PRO',
  ],
  [
    'demo-05',
    'Temitope Ojo',
    'temitope@nearo.demo',
    'Auto mechanic',
    'Toyota and Honda diagnostics near Takie.',
    8.1337,
    4.2401,
    'PLUS',
  ],
  [
    'demo-06',
    'Babatunde Oladipo',
    'babatunde@nearo.demo',
    'Okada rider',
    'Campus dispatch and town errands.',
    8.1534,
    4.259,
    'FREE',
  ],
  [
    'demo-07',
    'Kemi Lawal',
    'kemi@nearo.demo',
    'Electrician',
    'Prepaid meter fixes and home wiring.',
    8.164,
    4.267,
    'PRO',
  ],
  [
    'demo-08',
    'Femi Olatunji',
    'femi@nearo.demo',
    'Hostel agent',
    'Student lodges around Under-G and Stadium Road.',
    8.14,
    4.2601,
    'FREE',
  ],
  [
    'demo-09',
    'Ibrahim Salami',
    'ibrahim@nearo.demo',
    'Phone repairer',
    'Screen and board repairs at Takie.',
    8.161,
    4.272,
    'PLUS',
  ],
  [
    'demo-10',
    'Sade Akande',
    'sade@nearo.demo',
    'UI designer',
    'Open to campus product collaborations.',
    8.1501,
    4.251,
    'FREE',
  ],
  [
    'demo-11',
    'Ridwan Akinola',
    'ridwan@nearo.demo',
    'Inter-city driver',
    'Ogbomoso, Ilorin and Ibadan shuttle.',
    8.1432,
    4.244,
    'PRO',
  ],
  [
    'demo-12',
    'Bisi Adekunle',
    'bisi@nearo.demo',
    'Food vendor',
    'Local meals and fresh produce around Sabo.',
    8.165,
    4.2408,
    'PLUS',
  ],
  [
    'demo-13',
    'Chukwudi Eze',
    'chukwudi@nearo.demo',
    'Backend developer',
    'Hackathons, APIs and study groups.',
    8.1524,
    4.2572,
    'PRO',
  ],
  [
    'demo-14',
    'Mariam Yusuf',
    'mariam@nearo.demo',
    'Nursing student',
    'LAUTECH student and peer mentor.',
    8.1551,
    4.253,
    'FREE',
  ],
  [
    'demo-15',
    'Kunle Ajayi',
    'kunle@nearo.demo',
    'Generator technician',
    'Generator servicing and power backup.',
    8.136,
    4.269,
    'PLUS',
  ],
  [
    'demo-16',
    'Grace Olaniyan',
    'grace@nearo.demo',
    'Lodge manager',
    'Verified student accommodation near Adenike.',
    8.157,
    4.246,
    'PRO',
  ],
  [
    'demo-17',
    'Seyi Afolabi',
    'seyi@nearo.demo',
    'Dispatch rider',
    'Fast deliveries between campus and town.',
    8.149,
    4.2641,
    'FREE',
  ],
  [
    'demo-18',
    'Aisha Bello',
    'aisha@nearo.demo',
    'NYSC mentor',
    'Final year projects, internships and service year.',
    8.159,
    4.258,
    'PLUS',
  ],
  [
    'demo-19',
    'Taiwo Oyeniyi',
    'taiwo@nearo.demo',
    'Auto electrician',
    'Vehicle wiring, batteries and roadside help.',
    8.1337,
    4.272,
    'PRO',
  ],
  [
    'demo-20',
    'Peter Ekanem',
    'peter@nearo.demo',
    'Laptop technician',
    'Laptop servicing and accessories.',
    8.162,
    4.25,
    'FREE',
  ],
  [
    'demo-21',
    'Yetunde Bamidele',
    'yetunde@nearo.demo',
    'Provision vendor',
    'Groceries and student-friendly bundles.',
    8.1451,
    4.27,
    'PLUS',
  ],
  [
    'demo-22',
    'Musa Ibrahim',
    'musa@nearo.demo',
    'Civil engineering student',
    'Study groups and site experience.',
    8.148,
    4.242,
    'FREE',
  ],
  [
    'demo-23',
    'Funmi Ogundele',
    'funmi@nearo.demo',
    'Solar installer',
    'Home solar assessment and battery care.',
    8.154,
    4.248,
    'PRO',
  ],
  [
    'demo-24',
    'Emmanuel Nwosu',
    'emmanuel@nearo.demo',
    'Okada rider',
    'Safe campus rides and express deliveries.',
    8.141,
    4.266,
    'FREE',
  ],
].map(([id, name, email, profession, bio, latitude, longitude, tier], i) => ({
  id,
  name,
  email,
  profession,
  bio,
  latitude,
  longitude,
  tier,
  calls: i % 3 !== 0,
  messages: i % 4 !== 0,
}));
const networkRows = [
  [
    'nearo-demo-builders',
    'LAUTECH Computer Science & Tech Builders',
    'Technology',
    'Hackathons, software gigs and study groups.',
    8.1515,
    4.256,
    true,
    [0, 9, 12, 13, 17, 21],
  ],
  [
    'nearo-demo-mechanics',
    'Under-G & Stadium Bike Riders (Okada Dispatch)',
    'Transport',
    'Campus and town dispatch riders.',
    8.146,
    4.2521,
    true,
    [3, 5, 16, 23],
  ],
  [
    'takie-mechanics',
    'Takie & Aroje Auto Mechanics Guild',
    'Automotive',
    'Toyota, Honda, diagnostics and roadside rescue.',
    8.1337,
    4.2401,
    true,
    [4, 18, 1],
  ],
  [
    'solar-engineers',
    'Ogbomoso Solar & Inverter Engineers',
    'Energy',
    'Installations, battery maintenance and off-grid power.',
    8.1382,
    4.2471,
    true,
    [1, 14, 22],
  ],
  [
    'electricians',
    'Adenike & General Certified Electricians',
    'Services',
    'House wiring, prepaid meters and emergency faults.',
    8.164,
    4.267,
    true,
    [6, 22, 14],
  ],
  [
    'drivers-union',
    'Ogbomoso Inter-City & Town Drivers Union',
    'Transport',
    'Ibadan and Ilorin shuttles and town charter.',
    8.1432,
    4.244,
    false,
    [3, 10, 23],
  ],
  [
    'hostel-finders',
    'LAUTECH Off-Campus Lodge & Hostel Finders',
    'Housing',
    'Under-G, Nurudeen and Stadium verified agents.',
    8.14,
    4.2601,
    false,
    [7, 15, 0],
  ],
  [
    'food-vendors',
    'Sabo & Takie Fresh Food & Provision Vendors',
    'Food',
    'Local foodstuffs, buka spots and quick delivery.',
    8.165,
    4.2408,
    true,
    [2, 11, 20],
  ],
  [
    'gadget-repair',
    'Ogbomoso Phone, Laptop & Gadget Repair Pros',
    'Technology',
    'Screen replacement, board repair and accessories.',
    8.161,
    4.272,
    true,
    [8, 19, 12],
  ],
  [
    'career-circle',
    'LAUTECH Final Year & NYSC Career Circle',
    'Education',
    'Project defense, internships and engineering careers.',
    8.159,
    4.258,
    false,
    [17, 13, 21, 0],
  ],
].map(
  (
    [id, name, category, description, latitude, longitude, isPublic, members],
    i,
  ) => ({
    id,
    name,
    category,
    description,
    latitude,
    longitude,
    isPublic,
    owner:
      i === 0
        ? 0
        : i === 1
          ? 3
          : i === 2
            ? 4
            : i === 3
              ? 1
              : i === 7
                ? 2
                : members[0],
    members,
  }),
);
async function main() {
  const hash = await hashPassword(PASSWORD);
  await db.message.updateMany({
    where: {
      id: {
        in: [
          'nearo-demo-message-nearo-demo-tunde-0',
          'nearo-demo-message-nearo-demo-tunde-1',
        ],
      },
    },
    data: {
      content:
        'We are both around Ogbomoso today. Let me know if you need a hand.',
    },
  });
  for (const [i, p] of people.entries()) {
    await db.user.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        name: p.name,
        email: p.email,
        emailVerified: true,
        bio: p.bio,
        profession: p.profession,
        interests: [p.profession],
      },
      update: {
        name: p.name,
        email: p.email,
        emailVerified: true,
        bio: p.bio,
        profession: p.profession,
        interests: [p.profession],
      },
    });
    await db.account.upsert({
      where: { id: `nearo-demo-account-${p.id}` },
      create: {
        id: `nearo-demo-account-${p.id}`,
        accountId: p.id,
        providerId: 'credential',
        userId: p.id,
        password: hash,
      },
      update: { accountId: p.id, password: hash },
    });
    const periodEnd =
      p.tier === 'FREE' ? null : new Date(Date.now() + 30 * 86400000);
    await db.userSubscription.upsert({
      where: { userId: p.id },
      create: {
        userId: p.id,
        tier: p.tier,
        status: 'ACTIVE',
        isMock: false,
        isTest: false,
        currentPeriodStart: new Date(),
        currentPeriodEnd: periodEnd,
      },
      update: {
        tier: p.tier,
        status: 'ACTIVE',
        isMock: false,
        isTest: false,
        currentPeriodStart: new Date(),
        currentPeriodEnd: periodEnd,
      },
    });
    const allowCalls = p.calls;
    await db.userPreference.upsert({
      where: { userId: p.id },
      create: {
        userId: p.id,
        discoverableGlobally: true,
        shareLocationGlobally: true,
        allowDirectMessages: p.messages,
        allowCalls,
        phoneNumber: allowCalls ? '+2348012345678' : null,
      },
      update: {
        discoverableGlobally: true,
        shareLocationGlobally: true,
        allowDirectMessages: p.messages,
        allowCalls,
        phoneNumber: allowCalls ? '+2348012345678' : null,
      },
    });
    await db.locationUpdate.upsert({
      where: { userId: p.id },
      create: {
        userId: p.id,
        latitude: p.latitude,
        longitude: p.longitude,
        recordedAt: new Date(),
      },
      update: {
        latitude: p.latitude,
        longitude: p.longitude,
        recordedAt: new Date(),
        accuracy: 15,
      },
    });
    await db.$executeRaw`UPDATE "LocationUpdate" SET "point"=ST_SetSRID(ST_MakePoint(${p.longitude},${p.latitude}),4326)::geography WHERE "userId"=${p.id}`;
  }
  for (const n of networkRows) {
    await db.network.upsert({
      where: { id: n.id },
      create: {
        id: n.id,
        name: n.name,
        category: n.category,
        description: n.description,
        ownerId: people[n.owner].id,
        isPublic: n.isPublic,
        latitude: n.latitude,
        longitude: n.longitude,
        coverageRadiusKm: 3,
      },
      update: {
        name: n.name,
        category: n.category,
        description: n.description,
        ownerId: people[n.owner].id,
        isPublic: n.isPublic,
        latitude: n.latitude,
        longitude: n.longitude,
        coverageRadiusKm: 3,
      },
    });
    const removedDemoIds = people
      .filter((p) => !n.members.includes(people.indexOf(p)))
      .map((p) => p.id);
    if (removedDemoIds.length) {
      await db.networkMembership.deleteMany({
        where: { networkId: n.id, userId: { in: removedDemoIds } },
      });
      await db.networkLocationPreference.deleteMany({
        where: { networkId: n.id, userId: { in: removedDemoIds } },
      });
    }
    for (const [j, idx] of n.members.entries()) {
      const pending = [1, 4].includes(j) && n.id === 'nearo-demo-builders';
      const userId = people[idx].id;
      const role = idx === n.owner ? 'ADMIN' : 'MEMBER';
      const status =
        idx === n.owner ? 'APPROVED' : pending ? 'PENDING' : 'APPROVED';
      await db.networkMembership.upsert({
        where: { networkId_userId: { networkId: n.id, userId } },
        create: { networkId: n.id, userId, role, status },
        update: { role, status },
      });
      if (status === 'APPROVED')
        await db.networkLocationPreference.upsert({
          where: { networkId_userId: { networkId: n.id, userId } },
          create: { networkId: n.id, userId, shareLocation: true },
          update: { shareLocation: true },
        });
      else
        await db.networkLocationPreference.deleteMany({
          where: { networkId: n.id, userId },
        });
    }
  }
  const threadPairs = [
    [0, 1],
    [0, 12],
    [3, 5],
    [4, 18],
    [1, 22],
    [2, 20],
    [7, 15],
    [17, 13],
    [8, 19],
    [10, 3],
    [11, 2],
  ];
  for (const [thread, [a, b]] of threadPairs.entries()) {
    const [participantOneId, participantTwoId] = [
      people[a].id,
      people[b].id,
    ].sort((x, y) => Buffer.compare(Buffer.from(x), Buffer.from(y)));
    const c = await db.conversation.upsert({
      where: {
        participantOneId_participantTwoId: {
          participantOneId,
          participantTwoId,
        },
      },
      create: { participantOneId, participantTwoId },
      update: {},
    });
    for (let j = 0; j < 2; j++) {
      const id = `ogb-demo-msg-${thread}-${j}`;
      await db.message.upsert({
        where: { id },
        create: {
          id,
          conversationId: c.id,
          senderId: people[j === 0 ? a : b].id,
          content:
            j === 0
              ? 'Hello, are you available around Ogbomoso today?'
              : 'Yes, I am nearby and can help. ',
        },
        update: {
          content:
            j === 0
              ? 'Hello, are you available around Ogbomoso today?'
              : 'Yes, I am nearby and can help.',
        },
      });
    }
    await db.conversation.update({
      where: { id: c.id },
      data: { updatedAt: new Date() },
    });
  }
  console.log(
    `Seeded 24 Ogbomoso users, 10 public/private networks and location/message demos. Demo password: ${PASSWORD}; logins free@nearo.demo, pro@nearo.demo, plus@nearo.demo, admin@nearo.demo.`,
  );
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
