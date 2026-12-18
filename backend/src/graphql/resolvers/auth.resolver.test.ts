import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { buildSchema, graphql } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import type { GraphQLContext } from '../context.js';
import { authResolver } from './auth.resolver.js';

const authSchema = readFileSync(new URL('../schema/auth.graphql', import.meta.url), 'utf8');
const schema = buildSchema(`
  type Query { _placeholder: Boolean }
  type VolunteerSkill { id: Int!, name: String! }
  ${authSchema}
`);

function hashToken(raw: string) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

describe('auth resolver & auth flows', () => {
  it('reads available system skills only for authenticated volunteers', async () => {
    const findMany = vi.fn().mockResolvedValue([
      { id: 4, skillName: 'First Aid' },
      { id: 3, skillName: 'Teamwork' },
    ]);
    const context = {
      prisma: {
        skill: { findMany },
      },
      currentUser: { userId: 17, role: 'VOLUNTEER', email: 'v@example.com' },
    } as unknown as GraphQLContext;
    const catalogResolver = authResolver.Query!.availableVolunteerSkills as (
      parent: object,
      args: object,
      context: GraphQLContext,
      info: object,
    ) => Promise<unknown>;
    await expect(catalogResolver({}, {}, context, {})).resolves.toEqual([
      { id: 4, name: 'First Aid' },
      { id: 3, name: 'Teamwork' },
    ]);
    expect(findMany).toHaveBeenCalledWith({
      select: { id: true, skillName: true },
      orderBy: { skillName: 'asc' },
    });

    const coordinatorContext = {
      ...context,
      currentUser: { userId: 22, role: 'COORDINATOR', email: 'c@example.com' },
    } as unknown as GraphQLContext;
    await expect(catalogResolver({}, {}, coordinatorContext, {})).resolves.toEqual([]);
    expect(findMany).toHaveBeenCalledTimes(1);
  });

  it('replaces only the authenticated volunteer system skills without editing the catalog', async () => {
    const transaction = {
      volunteerSkill: {
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
        createMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };
    const prisma = {
      skill: { findMany: vi.fn().mockResolvedValue([{ id: 3, skillName: 'Teamwork' }]) },
      $transaction: vi.fn(async (callback: (tx: typeof transaction) => Promise<void>) =>
        callback(transaction),
      ),
    };
    const context = {
      prisma,
      currentUser: { userId: 17, role: 'VOLUNTEER', email: 'v@example.com' },
    } as unknown as GraphQLContext;
    const updateResolver = authResolver.Mutation!.updateMyVolunteerSkills as (
      parent: object,
      args: { skillIds: number[] },
      context: GraphQLContext,
      info: object,
    ) => Promise<boolean>;

    await expect(updateResolver({}, { skillIds: [3] }, context, {})).resolves.toBe(true);
    expect(transaction.volunteerSkill.deleteMany).toHaveBeenCalledWith({
      where: { volunteerId: 17 },
    });
    expect(transaction.volunteerSkill.createMany).toHaveBeenCalledWith({
      data: [{ volunteerId: 17, skillId: 3 }],
    });
    expect(prisma.skill.findMany).toHaveBeenCalledWith({
      where: { id: { in: [3] } },
      select: { id: true, skillName: true },
    });
    expect(prisma.skill.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);

    await expect(
      updateResolver(
        {},
        { skillIds: [3] },
        {
          ...context,
          currentUser: { userId: 22, role: 'COORDINATOR', email: 'c@example.com' },
        } as GraphQLContext,
        {},
      ),
    ).rejects.toMatchObject({ extensions: { code: 'FORBIDDEN' } });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('returns skills only for the authenticated volunteer resolved from context', async () => {
    const findUnique = vi.fn().mockResolvedValue({
      volunteerSkills: [
        { skill: { id: 2, skillName: 'Teamwork' } },
        { skill: { id: 1, skillName: 'Communication' } },
      ],
    });
    const skillsResolver = authResolver.Query!.myVolunteerSkills as (
      parent: object,
      args: object,
      context: GraphQLContext,
      info: object,
    ) => Promise<Array<{ id: number; name: string }>>;
    const context = {
      prisma: { user: { findUnique } },
      currentUser: { userId: 7, role: 'VOLUNTEER', email: 'v@example.com' },
    } as unknown as GraphQLContext;

    await expect(skillsResolver({}, {}, context, {})).resolves.toEqual([
      { id: 1, name: 'Communication' },
      { id: 2, name: 'Teamwork' },
    ]);
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 7 },
      select: {
        volunteerSkills: { select: { skill: { select: { id: true, skillName: true } } } },
      },
    });

    findUnique.mockClear();
    await expect(
      skillsResolver({}, {}, { ...context, currentUser: null }, {}),
    ).rejects.toMatchObject({ extensions: { code: 'UNAUTHENTICATED' } });
    expect(findUnique).not.toHaveBeenCalled();

    await expect(
      skillsResolver(
        {},
        {},
        { ...context, currentUser: { userId: 7, role: 'COORDINATOR', email: 'c@example.com' } },
        {},
      ),
    ).resolves.toEqual([]);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('allows selecting a role during registration', async () => {
    const result = await graphql({
      schema,
      source: `
        mutation {
          register(
            email: "a@b.com"
            password: "password123"
            fullName: "A"
            role: COORDINATOR
          ) {
            id
            role
          }
        }
      `,
    });

    expect(
      result.errors?.some((error) => error.message.includes('Unknown argument "role"')),
    ).not.toBe(true);
  });

  it('creates a user with the selected role and validates registration', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 1,
      email: 'new@example.com',
      fullName: 'New Volunteer',
      role: 'COORDINATOR',
      isEmailVerified: false,
    });

    const findUnique = vi.fn().mockResolvedValue(null);

    const context = {
      prisma: {
        user: {
          findUnique,
          create,
        },
      },
    } as unknown as GraphQLContext;

    const registerMutation = authResolver.Mutation!.register as unknown as (
      parent: object,
      args: {
        email: string;
        password: string;
        fullName: string;
        role: 'COORDINATOR' | 'VOLUNTEER';
      },
      context: GraphQLContext,
      info: object,
    ) => Promise<{
      role: string;
      isEmailVerified: boolean;
    }>;

    const user = await registerMutation(
      {},
      {
        email: ' New@Example.com ',
        password: 'secret123',
        fullName: ' New Volunteer ',
        role: 'COORDINATOR',
      },
      context,
      {},
    );

    expect(user.role).toBe('COORDINATOR');
    expect(user.isEmailVerified).toBe(false);

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'new@example.com',
        fullName: 'New Volunteer',
        role: 'COORDINATOR',
        isEmailVerified: false,
        emailVerifyToken: expect.any(String),
        emailVerifyExpiresAt: expect.any(Date),
      }),
    });

    await expect(
      registerMutation(
        {},
        {
          email: 'bad-email',
          password: 'secret123',
          fullName: 'Test',
          role: 'VOLUNTEER',
        },
        context,
        {},
      ),
    ).rejects.toMatchObject({
      extensions: { code: 'BAD_USER_INPUT' },
    });

    const duplicateContext = {
      prisma: {
        user: {
          findUnique: vi.fn().mockResolvedValue({ id: 2 }),
          create,
        },
      },
    } as unknown as GraphQLContext;

    await expect(
      registerMutation(
        {},
        {
          email: 'new@example.com',
          password: 'secret123',
          fullName: 'Test',
          role: 'VOLUNTEER',
        },
        duplicateContext,
        {},
      ),
    ).rejects.toMatchObject({
      extensions: { code: 'CONFLICT' },
    });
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

  it('verifies email with valid token and rejects expired/invalid token', async () => {
    const rawToken = 'valid-verify-token';
    const update = vi.fn().mockResolvedValue({ id: 3, isEmailVerified: true });
    const context = {
      prisma: {
        user: {
          findUnique: vi.fn().mockResolvedValue({
            id: 3,
            emailVerifyToken: hashToken(rawToken),
            emailVerifyExpiresAt: new Date(Date.now() + 60_000),
          }),
          update,
        },
      },
    } as unknown as GraphQLContext;

    const verifyEmailMutation = authResolver.Mutation!.verifyEmail as (
      parent: object,
      args: { token: string },
      context: GraphQLContext,
      info: object,
    ) => Promise<boolean>;

    const ok = await verifyEmailMutation({}, { token: rawToken }, context, {});
    expect(ok).toBe(true);
    expect(update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: {
        isEmailVerified: true,
        emailVerifyToken: null,
        emailVerifyExpiresAt: null,
      },
    });

    const expiredContext = {
      prisma: {
        user: {
          findUnique: vi.fn().mockResolvedValue({
            id: 3,
            emailVerifyExpiresAt: new Date(Date.now() - 60_000),
          }),
          update,
        },
      },
    } as unknown as GraphQLContext;

    await expect(
      verifyEmailMutation({}, { token: rawToken }, expiredContext, {}),
    ).rejects.toMatchObject({ extensions: { code: 'BAD_USER_INPUT' } });
  });

  it('handles forgotPassword silently for unknown email and resets password with valid token', async () => {
    const update = vi.fn().mockResolvedValue({ id: 5 });
    const findUnique = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: 5,
      email: 'user@example.com',
      fullName: 'User Test',
    });

    const context = {
      prisma: { user: { findUnique, update } },
    } as unknown as GraphQLContext;

    const forgotPasswordMutation = authResolver.Mutation!.forgotPassword as (
      parent: object,
      args: { email: string },
      context: GraphQLContext,
      info: object,
    ) => Promise<boolean>;

    // Unknown email still returns true
    expect(await forgotPasswordMutation({}, { email: 'none@example.com' }, context, {})).toBe(true);
    expect(update).not.toHaveBeenCalled();

    // Existing email saves hashed reset token
    expect(await forgotPasswordMutation({}, { email: 'user@example.com' }, context, {})).toBe(true);
    expect(update).toHaveBeenCalledWith({
      where: { id: 5 },
      data: {
        resetPasswordToken: expect.any(String),
        resetPasswordExpires: expect.any(Date),
      },
    });

    // Reset password with valid token
    const rawResetToken = 'valid-reset-token';
    const resetContext = {
      prisma: {
        user: {
          findUnique: vi.fn().mockResolvedValue({
            id: 5,
            resetPasswordToken: hashToken(rawResetToken),
            resetPasswordExpires: new Date(Date.now() + 60_000),
          }),
          update,
        },
      },
    } as unknown as GraphQLContext;

    const resetPasswordMutation = authResolver.Mutation!.resetPassword as (
      parent: object,
      args: { token: string; newPassword: string },
      context: GraphQLContext,
      info: object,
    ) => Promise<boolean>;

    expect(
      await resetPasswordMutation(
        {},
        { token: rawResetToken, newPassword: 'newSecretPassword' },
        resetContext,
        {},
      ),
    ).toBe(true);
  });
});
