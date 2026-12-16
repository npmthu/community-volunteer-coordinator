import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ApolloProvider } from '@apollo/client';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { apolloClient } from './lib/apollo-client';
import { router } from './app/router';
import { store } from './app/store';
import { AuthBootstrap } from './app/AuthBootstrap';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ApolloProvider client={apolloClient}>
        <AuthBootstrap />
        <RouterProvider router={router} />
      </ApolloProvider>
    </Provider>
  </StrictMode>,
);
