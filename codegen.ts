import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: 'backend/src/graphql/schema/**/*.graphql',

  documents: 'frontend/src/**/*.graphql',

  generates: {
    'frontend/src/generated/graphql.tsx': {
      plugins: ['typescript-operations', 'typescript-react-apollo'],

      config: {
        withHooks: true,
        withComponent: false,
        withHOC: false,
      },
    },

    'backend/src/generated/resolver-types.ts': {
      plugins: ['typescript', 'typescript-resolvers'],

      config: {
        contextType: '../graphql/context.js#GraphQLContext',

        useIndexSignature: true,

        mappers: {
          DashboardVolunteers: '../modules/dashboard/dashboard.types.js#DashboardVolunteersParent',

          DashboardAvailabilityItem:
            '../modules/dashboard/dashboard.types.js#DashboardAvailabilityItem as DashboardAvailabilityItemModel',
          DashboardOperations: '../modules/dashboard/dashboard.types.js#DashboardOperationsParent',
          DashboardHeatmapCell:
            '../modules/dashboard/dashboard.types.js#DashboardHeatmapCell as DashboardHeatmapCellModel',
          DashboardOverview: '../modules/dashboard/dashboard.types.js#DashboardOverviewParent',

          DashboardTrendSeries:
            '../modules/dashboard/dashboard.types.js#DashboardTrendSeries as DashboardTrendSeriesModel',

          DashboardEventStatusItem:
            '../modules/dashboard/dashboard.types.js#DashboardEventStatusItem as DashboardEventStatusItemModel',

          DashboardUpcomingEvent:
            '../modules/dashboard/dashboard.types.js#DashboardUpcomingEvent as DashboardUpcomingEventModel',
        },
      },
    },
  },
};

export default config;
