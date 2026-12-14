import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import cors from 'cors';
import express from 'express';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { createContext, type GraphQLContext } from './graphql/context.js';
import { resolvers } from './graphql/resolvers/index.js';
import { prisma } from './lib/prisma.js';
import { errorHandler } from './middleware/error-handler.js';

const schemaDirectory = new URL('./graphql/schema/', import.meta.url);

const typeDefs = [
  readFileSync(fileURLToPath(new URL('health.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('events.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('volunteers.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('shift.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('auth.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('schedules.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('attendance.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('dashboard.graphql', schemaDirectory)), 'utf8'),
];

const apollo = new ApolloServer<GraphQLContext>({
  typeDefs,
  resolvers,
  formatError(formattedError) {
    return {
      ...formattedError,
      extensions: {
        ...formattedError.extensions,
        code: formattedError.extensions?.code ?? 'INTERNAL_SERVER_ERROR',
      },
    };
  },
});

const app = express();

await apollo.start();

app.use(cors({ origin: env.FRONTEND_ORIGIN }));
app.use(express.json());

app.get('/health', (_request, response) => response.json({ status: 'ok' }));

app.post('/upload', (_request, response) =>
  response.status(501).json({ error: 'Upload is not implemented yet.' }),
);

app.use(
  '/graphql',
  expressMiddleware(apollo, {
    context: async ({ req }) => createContext({ req }),
  }),
);

app.use(errorHandler);

const httpServer = app.listen(env.BACKEND_PORT, () => {
  console.log(`Backend listening at http://localhost:${env.BACKEND_PORT}`);
});

async function shutdown(): Promise<void> {
  httpServer.close();
  await apollo.stop();
  await prisma.$disconnect();
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
