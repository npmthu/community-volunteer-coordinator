import type { PrismaClient } from '@prisma/client';
import type { Request } from 'express';
import { prisma } from '../lib/prisma.js'; // import đúng instance prisma
import { getUserFromToken, AuthUser } from '../middleware/auth.js';

export type CurrentUser = AuthUser | null;

export interface GraphQLContext {
  prisma: PrismaClient;
  currentUser: CurrentUser;
  req: Request;
}

export const createContext = ({ req }: { req: Request }): GraphQLContext => {
  const currentUser = getUserFromToken(req);

  return {
    prisma,
    currentUser,
    req,
  };
};
