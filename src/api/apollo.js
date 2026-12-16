// src/api/apollo.js
import { ApolloClient, InMemoryCache } from '@apollo/client';
import { createUploadLink } from 'apollo-upload-client';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';

const GRAPHQL_URI =
  import.meta.env.VITE_GRAPHQL_URI || "https://api.eptea.com.br/graphql/";

// Mensagens devolvidas pelo backend quando o token é inválido/expirado
// ou quando o usuário deixou de ser autenticado (ex.: conta desativada).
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

  // Só reage se havia uma sessão salva, evitando laços na tela de login.
  if (!localStorage.getItem('token')) return;

  localStorage.removeItem('token');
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
    }
  }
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
            merge: true
          }
        }
      }
    }
  })
});
