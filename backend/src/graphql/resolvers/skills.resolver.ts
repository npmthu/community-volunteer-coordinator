import type { GraphQLContext } from '../context.js';

export const skillsResolvers = {
  Query: {
    skills: async (_parent: unknown, _args: unknown, ctx: GraphQLContext) => {
      const rows = await ctx.prisma.skill.findMany({
        select: {
          id: true,
          skillName: true,
        },
        orderBy: {
          skillName: 'asc',
        },
      });

      return rows.map((row) => ({
        id: row.id,
        name: row.skillName,
      }));
    },
  },
};
