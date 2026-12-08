import type { PrismaClient } from '@prisma/client';

export type CurrentUser = null;

export interface GraphQLContext {
  prisma: PrismaClient;
  currentUser: CurrentUser;
}
