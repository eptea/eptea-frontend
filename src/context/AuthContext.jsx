// src/context/AuthContext.jsx
import { createContext, useContext, useEffect } from "react";
import { useQuery, gql } from "@apollo/client";

const AuthContext = createContext();

const GET_ME = gql`
  query Me {
    me {
      id
      username
      firstName
      lastName
      userType
      profileImage
      institution { name }
    }
  }
`;

export function AuthProvider({ children }) {
  const { data, loading, refetch, client } = useQuery(GET_ME, {
    fetchPolicy: "cache-and-network",
  });

  useEffect(() => {
    const handleStorageChange = async (event) => {
      if (event.key !== "token") return;

      // Só age se o token realmente mudou
      if (event.oldValue === event.newValue) return;

      try {
        await client.clearStore();
      } catch {
        // Ignora erros de queries canceladas durante a limpeza
      }

      if (!event.newValue) {
        // Logout feito em outra aba
        if (window.location.pathname !== "/") {
          window.location.replace("/");
        } else {
          window.location.reload();
        }
        return;
      }

      // Outra conta fez login em outra aba: recarrega para sincronizar rotas/permissões
      await refetch();
      window.location.replace("/dashboard");
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [client, refetch]);

  return (
    <AuthContext.Provider
      value={{
        user: data?.me,
        loading,
        refetchUser: refetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);