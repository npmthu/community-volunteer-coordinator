import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: 'backend/src/graphql/schema/**/*.graphql',
  documents: 'frontend/src/**/*.graphql',
  generates: {
    'frontend/src/generated/graphql.tsx': {
      plugins: ['typescript', 'typescript-operations', 'typescript-react-apollo'],
      config: { withHooks: true, withComponent: false, withHOC: false },
    },
    'backend/src/generated/resolver-types.ts': {
      plugins: ['typescript', 'typescript-resolvers'],
      config: { contextType: '../graphql/context.js#GraphQLContext', useIndexSignature: true },
    },
  },
};

export default config;
