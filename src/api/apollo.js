// src/api/apollo.js
import { ApolloClient, InMemoryCache } from '@apollo/client';
import { createUploadLink } from 'apollo-upload-client';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';

const GRAPHQL_URI =
  import.meta.env.VITE_GRAPHQL_URI || "https://api.eptea.com.br/graphql/";

const SESSION_ERROR_PATTERNS = [
  "autenticação necessária",
  "não autenticado",
  "error decoding signature",
  "signature has expired",
  "invalid payload",
];

const isSessionError = (message = "") =>
  SESSION_ERROR_PATTERNS.some((p) => message.toLowerCase().includes(p));

const errorLink = onError(({ graphQLErrors }) => {
  if (!graphQLErrors?.some((e) => isSessionError(e.message))) return;

  if (!localStorage.getItem('token')) return;

  localStorage.removeItem('token');
  client.clearStore().catch(() => {});

  if (window.location.pathname !== '/') {
    window.location.replace('/');
  }
});

const authLink = setContext((_, { headers }) => {
  const token = localStorage.getItem('token');

  return {
    headers: {
      ...headers,
      authorization: token ? `JWT ${token}` : "",
    },
  };
});

const uploadLink = createUploadLink({
  uri: GRAPHQL_URI,
});

export const client = new ApolloClient({
  link: errorLink.concat(authLink).concat(uploadLink),
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          me: {
            merge: false,
          },
        },
      },
    },
  }),
});