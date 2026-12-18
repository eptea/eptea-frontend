// src/components/tour/GuidedTour.jsx
import React, { useEffect, useReducer, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getAvailableSteps } from './tours';

const GAP = 14; // distância entre o alvo e o balão
const MARGIN = 16; // margem mínima das bordas da tela
const HIGHLIGHT_PADDING = 8;
const POPOVER_WIDTH = 360;
const ESTIMATED_HEIGHT = 230; // só para escolher o lado com mais espaço
const MOBILE_BREAKPOINT = 640;

function pickPlacement(preferred, rect, vw, vh) {
  const space = {
    bottom: vh - rect.bottom,
    top: rect.top,
    right: vw - rect.right,
    left: rect.left,
  };
  const needs = {
    bottom: ESTIMATED_HEIGHT + GAP,
    top: ESTIMATED_HEIGHT + GAP,
    right: POPOVER_WIDTH + GAP + MARGIN,
    left: POPOVER_WIDTH + GAP + MARGIN,
  };
  const order = [preferred, 'bottom', 'top', 'right', 'left'].filter(Boolean);
  const fits = order.find((p) => space[p] >= needs[p]);
  if (fits) return fits;
  return Object.keys(space).sort((a, b) => space[b] - space[a])[0];
}

// Calcula o estilo do balão usando `top`/`bottom` conforme o lado, de modo que
// não seja preciso medir a altura real do balão.
function popoverStyle(rect, placement, vw, vh) {
  const width = Math.min(POPOVER_WIDTH, vw - MARGIN * 2);
  const clampLeft = (left) => Math.max(MARGIN, Math.min(left, vw - width - MARGIN));
  const base = { width, maxHeight: vh - MARGIN * 2, overflowY: 'auto' };

  if (placement === 'bottom') {
    const top = rect.bottom + GAP;
    return { ...base, left: clampLeft(rect.left), top, maxHeight: vh - top - MARGIN };
  }
  if (placement === 'top') {
    const bottom = vh - rect.top + GAP;
    return { ...base, left: clampLeft(rect.left), bottom, maxHeight: vh - bottom - MARGIN };
  }
  const top = Math.max(MARGIN, Math.min(rect.top, vh - MARGIN - 160));
  const common = { ...base, top, maxHeight: vh - top - MARGIN };
  if (placement === 'right') return { ...common, left: clampLeft(rect.right + GAP) };
  return { ...common, left: clampLeft(rect.left - GAP - width) };
}

function TourRun({ tour, user, onClose }) {
  const [steps] = useState(() => getAvailableSteps(tour, user?.userType));
  const [index, setIndex] = useState(0);
  const [, forceRender] = useReducer((n) => n + 1, 0);
  const dialogRef = useRef(null);

  const step = steps[index];
  const isFirst = index === 0;
  const isLast = index === steps.length - 1;
  const isMobile = window.innerWidth < MOBILE_BREAKPOINT;

  // O retângulo do alvo é lido a cada renderização; rolagem e redimensionamento
  // apenas pedem uma nova renderização.
  const targetEl = step?.target ? document.querySelector(step.target) : null;
  const rawRect = targetEl ? targetEl.getBoundingClientRect() : null;
  // Alvos muito altos (listas longas): destaca só o começo, para o balão não cobrir tudo.
  const maxHighlight = window.innerHeight * 0.4;
  const rect =
    rawRect && rawRect.height > window.innerHeight * 0.6
      ? {
          top: rawRect.top,
          left: rawRect.left,
          right: rawRect.right,
          width: rawRect.width,
          height: maxHighlight,
          bottom: rawRect.top + maxHighlight,
        }
      : rawRect;

  // Leva o alvo para a área visível ao trocar de passo.
  useEffect(() => {
    if (!step?.target) return;
    const el = document.querySelector(step.target);
    if (!el) return;
    const tall = el.getBoundingClientRect().height > window.innerHeight * 0.55;
    el.scrollIntoView({ block: tall || window.innerWidth < MOBILE_BREAKPOINT ? 'start' : 'center' });
    forceRender();
  }, [step]);

  useEffect(() => {
    window.addEventListener('resize', forceRender);
    window.addEventListener('scroll', forceRender, true);
    return () => {
      window.removeEventListener('resize', forceRender);
      window.removeEventListener('scroll', forceRender, true);
    };
  }, []);

  // Foco no balão a cada passo; ao fechar, devolve o foco a quem o tinha.
  useEffect(() => {
    dialogRef.current?.focus();
  }, [index]);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    return () => previouslyFocused?.focus?.();
  }, []);

  const goNext = () => (isLast ? onClose() : setIndex((i) => i + 1));
  const goBack = () => setIndex((i) => Math.max(0, i - 1));

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goBack();
    } else if (e.key === 'Tab') {
      // Mantém o foco dentro do balão.
      const focusables = dialogRef.current?.querySelectorAll('button:not([disabled])');
      if (!focusables?.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  if (!step) return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let positionStyle;
  let centered = false;
  if (!rect) {
    centered = true;
  } else if (isMobile) {
    positionStyle = { left: MARGIN, right: MARGIN, bottom: MARGIN, maxHeight: vh * 0.5, overflowY: 'auto' };
  } else {
    positionStyle = popoverStyle(rect, pickPlacement(step.placement, rect, vw, vh), vw, vh);
  }

  const titleId = `tour-title-${step.id}`;
  const descId = `tour-desc-${step.id}`;

  const dialog = (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      style={centered ? { width: Math.min(POPOVER_WIDTH + 40, vw - MARGIN * 2) } : { position: 'fixed', ...positionStyle }}
      className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 outline-none z-[102]"
    >
      <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">
        Passo {index + 1} de {steps.length}
      </p>
      <div className="h-1 w-full bg-slate-100 rounded-full mb-4 overflow-hidden" aria-hidden="true">
        <div
          className="h-full bg-blue-600 rounded-full transition-all motion-reduce:transition-none"
          style={{ width: `${((index + 1) / steps.length) * 100}%` }}
        />
      </div>

      <h2 id={titleId} className="text-lg font-black text-slate-800 mb-2">
        {step.title}
      </h2>
      <p id={descId} className="text-sm text-slate-600 font-medium leading-relaxed">
        {step.content}
      </p>

      <div className="flex items-center justify-between gap-2 mt-6">
        {!isLast ? (
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-bold text-slate-400 hover:text-slate-600 underline underline-offset-2 px-1 py-2"
          >
            Pular tour
          </button>
        ) : (
          <span />
        )}

        <div className="flex gap-2">
          {!isFirst && (
            <button
              type="button"
              onClick={goBack}
              className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-black hover:bg-slate-200 transition-colors"
            >
              Voltar
            </button>
          )}
          <button
            type="button"
            onClick={goNext}
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-black hover:bg-blue-700 transition-colors"
          >
            {isLast ? 'Concluir' : isFirst ? 'Começar' : 'Próximo'}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Bloqueia cliques na página enquanto o tour está aberto */}
      <div className="absolute inset-0" aria-hidden="true" />

      {rect ? (
        <div
          aria-hidden="true"
          className="fixed rounded-2xl pointer-events-none transition-all duration-200 motion-reduce:transition-none"
          style={{
            top: rect.top - HIGHLIGHT_PADDING,
            left: rect.left - HIGHLIGHT_PADDING,
            width: rect.width + HIGHLIGHT_PADDING * 2,
            height: rect.height + HIGHLIGHT_PADDING * 2,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.65)',
            outline: '2px solid #3b82f6',
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-slate-900/65" aria-hidden="true" />
      )}

      {centered ? (
        <div className="absolute inset-0 flex items-center justify-center p-4">{dialog}</div>
      ) : (
        dialog
      )}
    </div>
  );
}

export default function GuidedTour({ open, tour, user, onClose }) {
  if (!open || !tour) return null;
  // Montar de novo a cada abertura reinicia o passo e recalcula os alvos.
  return createPortal(<TourRun tour={tour} user={user} onClose={onClose} />, document.body);
}
