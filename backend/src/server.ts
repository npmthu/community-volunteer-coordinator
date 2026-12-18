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
import { createAvatarUploadHandler } from './routes/avatar-upload.js';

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

app.use(
  '/uploads',
  express.static(env.AVATAR_STORAGE_DIR, {
    dotfiles: 'deny',
    fallthrough: false,
    index: false,
    maxAge: '1y',
    immutable: true,
  }),
);

app.post(
  '/upload',
  createAvatarUploadHandler({
    storageDir: env.AVATAR_STORAGE_DIR,
    publicApiUrl: env.PUBLIC_API_URL,
    updateUserAvatar: async (userId, avatarUrl) => {
      await prisma.user.update({ where: { id: userId }, data: { avatarUrl } });
    },
  }),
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
