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
import { startEventStatusCron } from './modules/events/events.status-sync.js';
import { errorHandler } from './middleware/error-handler.js';
import { startNotificationsCron } from './modules/notifications/notifications.cron.js';

const schemaDirectory = new URL('./graphql/schema/', import.meta.url);

const typeDefs = [
  readFileSync(fileURLToPath(new URL('health.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('events.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('volunteers.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('skills.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('shift.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('auth.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('schedules.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('schedule-planning.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('attendance.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('dashboard.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('communications.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('userprofile.graphql', schemaDirectory)), 'utf8'),
  readFileSync(fileURLToPath(new URL('notifications.graphql', schemaDirectory)), 'utf8'),
];

const apollo = new ApolloServer<GraphQLContext>({
  typeDefs,
  resolvers,
  introspection: true,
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

const allowedOrigins = new Set([
  env.FRONTEND_ORIGIN,
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
]);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (no Origin header) and configured local dev origins.
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
app.use(express.json());

app.get('/', (_request, response) => {
  response.redirect('/graphql');
});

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

const stopStatusCron =
  process.env.DISABLE_EVENT_STATUS_CRON === 'true'
    ? () => {}
    : startEventStatusCron({
        prisma,
        intervalMs: Number(process.env.EVENT_STATUS_CRON_INTERVAL_MS) || 5 * 60 * 1000,
      });

const stopNotificationsCron =
  process.env.DISABLE_NOTIFICATIONS_CRON === 'true'
    ? () => {}
    : startNotificationsCron({
        prisma,
        intervalMs: Number(process.env.NOTIFICATIONS_CRON_INTERVAL_MS) || 15 * 60 * 1000,
      });

async function shutdown(): Promise<void> {
  stopNotificationsCron();
  stopStatusCron();
  httpServer.close();
  await apollo.stop();
  await prisma.$disconnect();
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
