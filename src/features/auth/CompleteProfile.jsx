// src/features/auth/CompleteProfile.jsx
import React, { useState } from "react";
import { useMutation, gql } from "@apollo/client";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import TourButton from '../../components/tour/TourButton';

const UPDATE_PROFILE = gql`
  mutation UpdateProfile(
    $first: String!
    $last: String!
    $email: String
    $img: Upload
  ) {
    updateProfile(
      firstName: $first
      lastName: $last
      email: $email
      profileImage: $img
    ) {
      success
      message
      user {
        firstName
        lastName
        email
        profileImage
      }
    }
  }
`;

export default function CompleteProfile() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [image, setImage] = useState(null);
  const [updateProfile, { loading }] = useMutation(UPDATE_PROFILE);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await updateProfile({
        variables: {
          first: firstName,
          last: lastName,
          email: email.trim(),
          img: image,
        },
      });

      if (data?.updateProfile?.success === false) {
        Swal.fire(
          "Atenção",
          data.updateProfile.message || "Não foi possível salvar o perfil.",
          "warning"
        );
        return;
      }

      Swal.fire({
        title: "Bem-vindo!",
        text: `Perfil de ${firstName} ${lastName} atualizado.`,
        icon: "success",
        confirmButtonColor: "#2563eb",
      });
      navigate("/dashboard");
    } catch (err) {
      Swal.fire("Erro", err.message, "error");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <TourButton floating />
      <div className="bg-white p-10 rounded-3xl shadow-xl w-full max-w-md text-center">
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Finalizar Perfil</h2>
        <p className="text-slate-500 mb-8">
          Conte-nos um pouco mais sobre você e informe seu e-mail para recuperação de conta.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 text-left">
          {/* Foto de Perfil */}
          <div data-tour="cp-photo" className="flex flex-col items-center">
            <div className="w-24 h-24 bg-slate-100 rounded-full mb-4 flex items-center justify-center overflow-hidden border-2 border-dashed border-slate-300">
              {image ? (
                <img
                  src={URL.createObjectURL(image)}
                  className="w-full h-full object-cover"
                  alt="Preview"
                />
              ) : (
                <span className="text-slate-400 text-[10px] text-center px-2">
                  Clique abaixo para foto
                </span>
              )}
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files[0])}
              className="text-xs text-slate-500 mb-4"
            />
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Nome
              </label>
              <input
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                data-tour="cp-first" placeholder="Ex: João"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Sobrenome
              </label>
              <input
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Ex: Silva"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                E-mail
              </label>
              <input
                type="email"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                data-tour="cp-email" placeholder="seu.email@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            data-tour="cp-submit" className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
          >
            {loading ? "Salvando..." : "Concluir Cadastro"}
          </button>
        </form>
      </div>
    </div>
  );
}