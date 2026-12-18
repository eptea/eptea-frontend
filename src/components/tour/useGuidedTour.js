// src/components/tour/useGuidedTour.js
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TOUR_AUTO_START, TOUR_DONE_PREFIX, findTour } from './tours';

/**
 * Controla o tour da página atual:
 *  - abre sozinho na primeira visita de cada usuário a cada página (se TOUR_AUTO_START);
 *  - abre sob demanda pelo botão "Tour".
 * Concluir ou pular marca a página como vista para aquele usuário neste navegador.
 */
export function useGuidedTour(user) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const tour = useMemo(() => findTour(pathname, user?.userType), [pathname, user?.userType]);
  const tourId = tour?.id ?? null;
  const userId = user?.id ?? null;

  const storageKey = userId && tourId ? `${TOUR_DONE_PREFIX}${userId}_${tourId}` : null;
  // Chave antiga (tour único do painel): quem já viu continua como "visto".
  const legacyKey = userId && tourId === 'dashboard' ? `${TOUR_DONE_PREFIX}${userId}` : null;

  useEffect(() => {
    if (!TOUR_AUTO_START || !storageKey) return undefined;
    if (localStorage.getItem(storageKey) === '1') return undefined;
    if (legacyKey && localStorage.getItem(legacyKey) === '1') return undefined;

    // Pequena espera para a página terminar de renderizar.
    const timer = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(timer);
  }, [storageKey, legacyKey]);

  const startTour = useCallback(() => setOpen(true), []);

  const closeTour = useCallback(() => {
    if (storageKey) localStorage.setItem(storageKey, '1');
    setOpen(false);
  }, [storageKey]);

  return { tour, tourOpen: open, startTour, closeTour };
}
