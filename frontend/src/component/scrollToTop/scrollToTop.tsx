// src/component/scrollToTop/scrollToTop.tsx
import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// Cada vez que se navega a otra página (o se cambia de categoría/búsqueda),
// lleva la ventana arriba de todo. No dibuja nada en pantalla.
export default function ScrollToTop() {
  // key cambia en cada navegación, incluso si se vuelve a clickear el mismo link
  const { key } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    // Con "atrás/adelante" del navegador (POP) no forzamos nada:
    // así se puede volver al punto donde estabas.
    if (navigationType === 'POP') return;
    window.scrollTo(0, 0);
  }, [key, navigationType]);

  return null;
}
