import { readFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { buildSchema, graphql } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import type { GraphQLContext } from '../context.js';
import { authResolver } from './auth.resolver.js';

const authSchema = readFileSync(new URL('../schema/auth.graphql', import.meta.url), 'utf8');
const schema = buildSchema(`
  type Query { _placeholder: Boolean }
  ${authSchema}
`);

describe('auth resolver & register hardening', () => {
  it('does not allow passing role on the register GraphQL mutation', async () => {
    const result = await graphql({
      schema,
      source: `mutation { register(email: "a@b.com", password: "password123", fullName: "A", role: COORDINATOR) { id } }`,
    });
    expect(result.errors?.some((e) => e.message.includes('Unknown argument "role"'))).toBe(true);
  });

  it('forces VOLUNTEER role on register and rejects duplicate or invalid inputs', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 1,
      email: 'new@example.com',
      fullName: 'New Volunteer',
      role: 'VOLUNTEER',
    });
    const findUnique = vi.fn().mockResolvedValue(null);
    const context = {
      prisma: { user: { findUnique, create } },
    } as unknown as GraphQLContext;

    const registerMutation = authResolver.Mutation!.register as (
      parent: object,
      args: { email: string; password: string; fullName: string },
      context: GraphQLContext,
      info: object,
    ) => Promise<{ role: string }>;

    const user = await registerMutation(
      {},
      { email: ' New@Example.com ', password: 'secret123', fullName: '  New Volunteer  ' },
      context,
      {},
    );

    expect(user.role).toBe('VOLUNTEER');
    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'new@example.com',
        fullName: 'New Volunteer',
        role: 'VOLUNTEER',
      }),
    });

    await expect(
      registerMutation(
        {},
        { email: 'bad-email', password: 'secret123', fullName: 'Test' },
        context,
        {},
      ),
    ).rejects.toMatchObject({ extensions: { code: 'BAD_USER_INPUT' } });

    const duplicateContext = {
      prisma: { user: { findUnique: vi.fn().mockResolvedValue({ id: 2 }), create } },
    } as unknown as GraphQLContext;
    await expect(
      registerMutation(
        {},
        { email: 'new@example.com', password: 'secret123', fullName: 'Test' },
        duplicateContext,
        {},
      ),
    ).rejects.toMatchObject({ extensions: { code: 'CONFLICT' } });
  });

  it('authenticates valid credentials and rejects invalid credentials with UNAUTHENTICATED', async () => {
    const passwordHash = await bcrypt.hash('secret123', 4);
    const context = {
      prisma: {
        user: {
          findUnique: vi.fn().mockResolvedValue({
            id: 7,
            email: 'v@example.com',
            password: passwordHash,
            role: 'VOLUNTEER',
          }),
        },
      },
    } as unknown as GraphQLContext;

    const loginMutation = authResolver.Mutation!.login as (
      parent: object,
      args: { email: string; password: string },
      context: GraphQLContext,
      info: object,
    ) => Promise<{ token: string }>;

    const payload = await loginMutation(
      {},
      { email: ' V@Example.com ', password: 'secret123' },
      context,
      {},
    );
    expect(typeof payload.token).toBe('string');

    await expect(
      loginMutation({}, { email: 'v@example.com', password: 'wrong' }, context, {}),
    ).rejects.toMatchObject({ extensions: { code: 'UNAUTHENTICATED' } });
  });

  it('preserves phone number formatting when updating a profile', async () => {
    const phone = ' +1 (415) 555-2671 ';
    const user = { id: 7, email: 'v@example.com', fullName: 'Volunteer', role: 'VOLUNTEER' };
    const update = vi.fn().mockResolvedValue({ ...user, phone });
    const findUnique = vi.fn().mockResolvedValueOnce(user).mockResolvedValueOnce(null);
    const context = {
      prisma: { user: { findUnique, update } },
      currentUser: { userId: 7 },
    } as unknown as GraphQLContext;
    const updateMutation = authResolver.Mutation!.updateMyProfile as (
      parent: object,
      args: { fullName: string; email: string; phone: string },
      context: GraphQLContext,
      info: object,
    ) => Promise<{ phone: string }>;

    await updateMutation({}, { fullName: 'Volunteer', email: 'v@example.com', phone }, context, {});
    expect(update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { fullName: 'Volunteer', email: 'v@example.com', phone, avatarUrl: null },
    });
  });

  it('deletes only the authenticated user and blocks unauthenticated or cascading deletes', async () => {
    const transaction = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: 7 }),
        delete: vi.fn().mockResolvedValue({ id: 7 }),
      },
      event: { count: vi.fn().mockResolvedValue(0) },
      schedule: { count: vi.fn().mockResolvedValue(0) },
      volunteerSkill: { count: vi.fn().mockResolvedValue(0) },
    };
    const prisma = {
      $transaction: vi.fn(async (callback: (tx: typeof transaction) => Promise<void>) =>
        callback(transaction),
      ),
    };
    const context = {
      prisma,
      currentUser: { userId: 7 },
    } as unknown as GraphQLContext;
    const deleteMutation = authResolver.Mutation!.deleteMyAccount as (
      parent: object,
      args: Record<string, never>,
      context: GraphQLContext,
      info: object,
    ) => Promise<boolean>;

    await expect(
      deleteMutation({}, {}, { ...context, currentUser: null }, {}),
    ).rejects.toMatchObject({
      extensions: { code: 'UNAUTHENTICATED' },
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();

    transaction.schedule.count.mockResolvedValue(1);
    await expect(deleteMutation({}, {}, context, {})).rejects.toMatchObject({
      extensions: { code: 'CONFLICT' },
    });
    expect(transaction.user.delete).not.toHaveBeenCalled();

    transaction.schedule.count.mockResolvedValue(0);
    await expect(deleteMutation({}, {}, context, {})).resolves.toBe(true);
    expect(transaction.user.delete).toHaveBeenCalledWith({ where: { id: 7 } });
  });
});
