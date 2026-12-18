// src/components/tour/useGuidedTour.js
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { TOUR_DONE_PREFIX, TOUR_REQUEST_KEY, TOUR_ROLES } from './tourSteps';

/**
 * Controla quando o tour aparece:
 *  - automaticamente na primeira visita de cada usuário ao painel;
 *  - sob demanda, pelo item "Tour guiado" do menu (de qualquer página).
 * Concluir ou pular marca o tour como visto para aquele usuário neste navegador.
 */
export function useGuidedTour(user) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const canTour = TOUR_ROLES.includes(user?.userType);
  const storageKey = user?.id ? `${TOUR_DONE_PREFIX}${user.id}` : null;

  useEffect(() => {
    if (!canTour || !storageKey || pathname !== '/dashboard') return undefined;

    const requested = sessionStorage.getItem(TOUR_REQUEST_KEY) === '1';
    const alreadySeen = localStorage.getItem(storageKey) === '1';
    if (!requested && alreadySeen) return undefined;

    // Pequena espera para o painel terminar de renderizar. O pedido só é
    // consumido ao abrir, para sobreviver ao efeito duplo do StrictMode.
    const timer = setTimeout(() => {
      sessionStorage.removeItem(TOUR_REQUEST_KEY);
      setOpen(true);
    }, 500);
    return () => clearTimeout(timer);
  }, [canTour, storageKey, pathname]);

  const startTour = useCallback(() => {
    if (pathname === '/dashboard') {
      setOpen(true);
    } else {
      sessionStorage.setItem(TOUR_REQUEST_KEY, '1');
      navigate('/dashboard');
    }
  }, [pathname, navigate]);

  const closeTour = useCallback(() => {
    if (storageKey) localStorage.setItem(storageKey, '1');
    setOpen(false);
  }, [storageKey]);

  return { canTour, tourOpen: open, startTour, closeTour };
}
