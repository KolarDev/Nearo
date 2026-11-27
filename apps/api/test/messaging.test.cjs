const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const {
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} = require('@nestjs/common');
require('reflect-metadata');
const database = require('../dist/database');
const { MessagingService } = require('../dist/messaging/messaging.service');
const { Prisma } = require('@prisma/client');
const original = database.prisma;
afterEach(() => {
  database.prisma = original;
});
function fixture() {
  const users = new Map(
    ['alice', 'bob', 'eve'].map((id) => [
      id,
      {
        id,
        name: id,
        image: null,
        profession: 'Engineer',
        preference: {
          allowDirectMessages: true,
          allowCalls: false,
          phoneNumber: '+2348012345678',
        },
      },
    ]),
  );
  const conversations = new Map();
  const messages = [];
  let nextId = 0;
  const tx = {
    $queryRaw: async () => [],
    user: { findUnique: async ({ where }) => users.get(where.id) ?? null },
    conversation: {
      upsert: async ({ where, create }) => {
        const key = `${where.participantOneId_participantTwoId.participantOneId}:${where.participantOneId_participantTwoId.participantTwoId}`;
        if (!conversations.has(key))
          conversations.set(key, {
            id: `c${++nextId}`,
            ...create,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        return conversations.get(key);
      },
      findFirst: async ({ where }) =>
        [...conversations.values()].find(
          (item) =>
            item.id === where.id &&
            (item.participantOneId === where.OR[0].participantOneId ||
              item.participantTwoId === where.OR[1].participantTwoId),
        ) ?? null,
      update: async ({ where, data }) => {
        const item = [...conversations.values()].find((c) => c.id === where.id);
        Object.assign(item, data);
        return item;
      },
      findMany: async ({ where, select }) =>
        [...conversations.values()]
          .filter(
            (item) =>
              item.participantOneId === where.OR[0].participantOneId ||
              item.participantTwoId === where.OR[1].participantTwoId,
          )
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .map((item) => {
            const ownId = select._count.select.messages.where.senderId.not;
            const entries = messages.filter(
              (m) => m.conversationId === item.id,
            );
            return {
              ...item,
              participantOne: users.get(item.participantOneId),
              participantTwo: users.get(item.participantTwoId),
              messages: entries.slice(-1).reverse(),
              _count: {
                messages: entries.filter(
                  (m) => m.senderId !== ownId && m.readAt === null,
                ).length,
              },
            };
          }),
    },
    message: {
      create: async ({ data }) => {
        const msg = {
          id: `m${++nextId}`,
          ...data,
          createdAt: new Date(),
          readAt: null,
        };
        messages.push(msg);
        return msg;
      },
      updateMany: async ({ where, data }) => {
        for (const item of messages)
          if (
            item.conversationId === where.conversationId &&
            item.senderId !== where.senderId.not &&
            item.readAt === null
          )
            item.readAt = data.readAt;
      },
      findMany: async ({ where }) =>
        messages
          .filter((m) => m.conversationId === where.conversationId)
          .slice()
          .reverse(),
    },
  };
  database.prisma = { ...tx, $transaction: async (callback) => callback(tx) };
  return { service: new MessagingService(), users, conversations, messages };
}

test('canonical conversation is created once and reused in reverse order', async () => {
  const f = fixture();
  const one = await f.service.start('bob', 'alice');
  const two = await f.service.start('alice', 'bob');
  assert.equal(one.id, two.id);
  assert.equal(one.participantOneId, 'alice');
  assert.equal(one.participantTwoId, 'bob');
  assert.equal(f.conversations.size, 1);
  assert.equal(Object.hasOwn(one.otherUser, 'phoneNumber'), false);
  await assert.rejects(f.service.start('alice', 'alice'), BadRequestException);
});

test('recipient opt-out blocks creation and blocks later sends while history remains readable', async () => {
  const f = fixture();
  f.users.get('bob').preference.allowDirectMessages = false;
  await assert.rejects(f.service.start('alice', 'bob'), ForbiddenException);
  f.users.get('bob').preference.allowDirectMessages = true;
  const conversation = await f.service.start('alice', 'bob');
  await f.service.send('alice', conversation.id, 'hello');
  f.users.get('bob').preference.allowDirectMessages = false;
  await assert.rejects(f.service.start('alice', 'bob'), ForbiddenException);
  await assert.rejects(
    f.service.send('alice', conversation.id, 'another'),
    ForbiddenException,
  );
  assert.equal((await f.service.messages('alice', conversation.id)).length, 1);
});

test('inbox returns latest message and unread count; reading marks incoming only', async () => {
  const f = fixture();
  const conversation = await f.service.start('alice', 'bob');
  await f.service.send('alice', conversation.id, '  hello Bob  ');
  await f.service.send('bob', conversation.id, 'Hi Alice');
  const inbox = await f.service.inbox('bob');
  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].otherUser.id, 'alice');
  assert.equal(inbox[0].unreadCount, 1);
  assert.equal(inbox[0].lastMessage.content, 'Hi Alice');
  const thread = await f.service.messages('bob', conversation.id);
  assert.equal(thread[0].content, 'hello Bob');
  assert.ok(thread[0].readAt instanceof Date);
  assert.equal(thread[1].readAt, null);
  assert.equal((await f.service.inbox('bob'))[0].unreadCount, 0);
});

test('nonparticipants cannot read or send and message content is validated', async () => {
  const f = fixture();
  const conversation = await f.service.start('alice', 'bob');
  await assert.rejects(
    f.service.messages('eve', conversation.id),
    NotFoundException,
  );
  await assert.rejects(
    f.service.send('eve', conversation.id, 'private'),
    NotFoundException,
  );
  await assert.rejects(
    f.service.send('alice', conversation.id, '   '),
    BadRequestException,
  );
  await assert.rejects(
    f.service.send('alice', conversation.id, 'a'.repeat(2001)),
    BadRequestException,
  );
  assert.equal(f.messages.length, 0);
});

test('a canonical unique-key race retries the transaction', async () => {
  const f = fixture();
  const run = database.prisma.$transaction;
  let attempts = 0;
  database.prisma.$transaction = async (callback) => {
    attempts++;
    if (attempts === 1)
      throw new Prisma.PrismaClientKnownRequestError('unique', {
        code: 'P2002',
        clientVersion: 'test',
      });
    return run(callback);
  };
  const result = await f.service.start('alice', 'bob');
  assert.equal(result.participantOneId, 'alice');
  assert.equal(attempts, 2);
});
