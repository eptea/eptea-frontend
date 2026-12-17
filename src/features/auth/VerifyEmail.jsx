// src/features/auth/VerifyEmail.jsx
import React, { useEffect, useRef, useState } from 'react';
import { useMutation, gql } from '@apollo/client';
import { useNavigate, useSearchParams } from 'react-router-dom';

const VERIFY_EMAIL_MUTATION = gql`
  mutation VerifyEmail($token: String!) {
    verifyEmail(token: $token) {
      success
      message
    }
  }
`;

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [verifyEmail] = useMutation(VERIFY_EMAIL_MUTATION);
  const [state, setState] = useState({
    status: token ? 'loading' : 'error',
    message: token ? '' : 'Link de verificação incompleto.',
  });
  const started = useRef(false);

  useEffect(() => {
    // Evita enviar o token duas vezes (React StrictMode executa o efeito 2x em dev).
    if (!token || started.current) return;
    started.current = true;

    verifyEmail({ variables: { token } })
      .then(({ data }) => {
        const result = data?.verifyEmail;
        setState({
          status: result?.success ? 'success' : 'error',
          message: result?.message || 'Não foi possível verificar o e-mail.',
        });
      })
      .catch((err) => setState({ status: 'error', message: err.message }));
  }, [token, verifyEmail]);

  const goNext = () => {
    // Quem está logado volta ao perfil; os demais vão para o login.
    navigate(localStorage.getItem('token') ? '/profile' : '/', { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md border border-slate-200 text-center">
        <h2 className="text-2xl font-black text-slate-800 mb-4">Verificação de e-mail</h2>

        {state.status === 'loading' && (
          <p className="text-slate-500 font-bold animate-pulse">Verificando...</p>
        )}

        {state.status !== 'loading' && (
          <>
            <p
              className={`text-sm font-bold mb-6 ${
                state.status === 'success' ? 'text-emerald-600' : 'text-red-500'
              }`}
              role="status"
            >
              {state.message}
            </p>
            <button
              type="button"
              onClick={goNext}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 transition-all"
            >
              Continuar
            </button>
          </>
        )}
      </div>
    </div>
  );
}
