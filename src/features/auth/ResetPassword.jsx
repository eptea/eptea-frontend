// src/features/auth/ResetPassword.jsx
import React, { useState } from 'react';
import { useMutation, gql } from '@apollo/client';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';

const RESET_PASSWORD_MUTATION = gql`
  mutation ResetPassword($uid: String!, $token: String!, $newPassword: String!) {
    resetPassword(uid: $uid, token: $token, newPassword: $newPassword) {
      success
      message
    }
  }
`;

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const uid = searchParams.get('uid') || '';
  const token = searchParams.get('token') || '';

  const [form, setForm] = useState({ password: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [resetPassword, { loading }] = useMutation(RESET_PASSWORD_MUTATION);

  const linkInvalid = !uid || !token;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password !== form.confirm) {
      Swal.fire({
        icon: 'warning',
        title: 'Senhas diferentes',
        text: 'A nova senha e a confirmação não coincidem.',
        confirmButtonColor: '#3b82f6',
      });
      return;
    }

    try {
      const { data } = await resetPassword({
        variables: { uid, token, newPassword: form.password },
      });

      if (data?.resetPassword?.success) {
        await Swal.fire({
          icon: 'success',
          title: 'Senha redefinida!',
          text: data.resetPassword.message,
          confirmButtonColor: '#2563eb',
        });
        navigate('/', { replace: true });
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Não foi possível redefinir',
          text: data?.resetPassword?.message || 'Tente novamente.',
          confirmButtonColor: '#ef4444',
        });
      }
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Falha no servidor', text: err.message });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md border border-slate-200">
        <h2 className="text-2xl font-black text-slate-800 mb-2">Redefinir senha</h2>

        {linkInvalid ? (
          <>
            <p className="text-sm text-slate-500 font-medium mb-6">
              Este link é inválido ou está incompleto. Solicite um novo na tela de login.
            </p>
            <button
              type="button"
              onClick={() => navigate('/', { replace: true })}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 transition-all"
            >
              Voltar ao login
            </button>
          </>
        ) : (
          <>
            <p className="text-sm text-slate-500 font-medium mb-6">
              Crie uma nova senha com pelo menos 8 caracteres.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 ml-2 tracking-widest">
                  Nova senha
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  autoComplete="new-password"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 ml-2 tracking-widest">
                  Confirmar nova senha
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700"
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                  autoComplete="new-password"
                  required
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-500 ml-2">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={() => setShowPassword(!showPassword)}
                />
                Mostrar senhas
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 transition-all disabled:bg-blue-300"
              >
                {loading ? 'Salvando...' : 'Salvar nova senha'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
