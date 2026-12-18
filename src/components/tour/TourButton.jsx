// src/components/tour/TourButton.jsx
import React from 'react';
import { useAuth } from '../../context/AuthContext';
import GuidedTour from './GuidedTour';
import { useGuidedTour } from './useGuidedTour';

/**
 * Botão "Tour" do canto superior direito + o próprio tour da página atual.
 * Só aparece quando existe um tour para esta página e para o papel do usuário.
 *
 * `floating`: para páginas sem barra superior, fixa o botão no canto da tela.
 */
export default function TourButton({ floating = false }) {
  const { user } = useAuth();
  const { tour, tourOpen, startTour, closeTour } = useGuidedTour(user);

  if (!tour) return null;

  return (
    <>
      <button
        type="button"
        data-tour="tour-button"
        onClick={startTour}
        aria-label="Iniciar o tour guiado desta página"
        title="Tour guiado desta página"
        className={`flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-black hover:bg-blue-100 transition-colors ${
          floating ? 'fixed top-4 right-4 z-40 shadow-lg border border-blue-100' : ''
        }`}
      >
        <span aria-hidden="true">🧭</span>
        <span className="hidden sm:inline">Tour</span>
      </button>

      <GuidedTour open={tourOpen} tour={tour} user={user} onClose={closeTour} />
    </>
  );
}
