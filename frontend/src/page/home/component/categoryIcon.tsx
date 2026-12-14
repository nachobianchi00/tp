// src/page/home/component/categoryIcon.tsx
import type { ReactNode } from 'react';
import { normalize } from '../../../util/normalize';

// Íconos de línea (24x24) dibujados con el color del texto (currentColor).
// Se elige el ícono buscando una palabra clave en el nombre de la categoría,
// así una categoría nueva cargada desde el admin igual recibe un ícono.
const ICONS: { keywords: string[]; paths: ReactNode }[] = [
  {
    keywords: ['ofert'], // etiqueta de precio
    paths: (
      <>
        <path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" />
        <circle cx="7.5" cy="7.5" r="1.5" />
      </>
    ),
  },
  {
    keywords: ['almacen'], // frasco
    paths: (
      <>
        <path d="M8 3h8v3H8z" />
        <path d="M7 6h10a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7a1 1 0 0 1 1-1z" />
        <path d="M6 11h12M6 16h12" />
      </>
    ),
  },
  {
    keywords: ['bebida', 'agua', 'gaseosa'], // botella
    paths: (
      <>
        <path d="M10 2h4v4l2 3v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9l2-3z" />
        <path d="M8 13h8" />
      </>
    ),
  },
  {
    keywords: ['lacte', 'leche', 'yogur', 'queso'], // cartón de leche
    paths: (
      <>
        <path d="M8 2h8v3l2 4v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9l2-4z" />
        <path d="M6 9h12M10 14h4" />
      </>
    ),
  },
  {
    keywords: ['fruta', 'verdura'], // manzana
    paths: (
      <>
        <path d="M12 7c-1.5-1-5-1.2-6.5 1.5S5 16 7.5 19c1.5 1.8 3 1.8 4.5 1 1.5.8 3 .8 4.5-1 2.5-3 3.5-7.8 2-10.5S13.5 6 12 7z" />
        <path d="M12 7c0-2 1-3.5 3-4" />
      </>
    ),
  },
  {
    keywords: ['carne', 'pollo', 'pescado', 'embutido'], // bife con hueso
    paths: (
      <>
        <path d="M5 9c0-3.3 3.6-6 8-6s7 2.5 7 6-2 6-5 7.5S9 21 6.5 19.5 5 12.3 5 9z" />
        <circle cx="13" cy="9" r="2" />
      </>
    ),
  },
  {
    keywords: ['limpie'], // rociador
    paths: (
      <>
        <path d="M9 8h6l1 3v9a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-9z" />
        <path d="M10 8V5h4l3 2" />
        <path d="M19 4h2M19 7h2M19 10h2" />
      </>
    ),
  },
  {
    keywords: ['panad', 'pan '], // pan de molde
    paths: (
      <>
        <path d="M4 11a4 4 0 0 1 2-7h12a4 4 0 0 1 2 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
        <path d="M9 9v6M15 9v6" />
      </>
    ),
  },
  {
    keywords: ['perfum', 'higiene'], // frasco de perfume
    paths: (
      <>
        <rect x="6" y="9" width="12" height="12" rx="2" />
        <path d="M10 9V6h4v3M9 3h6" />
      </>
    ),
  },
  {
    keywords: ['mascota'], // huella
    paths: (
      <>
        <circle cx="6" cy="10" r="1.8" />
        <circle cx="9.5" cy="5.5" r="1.8" />
        <circle cx="14.5" cy="5.5" r="1.8" />
        <circle cx="18" cy="10" r="1.8" />
        <path d="M12 11c-2.5 0-5 3.5-5 6 0 2 1.5 3 3 3 1 0 1.5-.5 2-.5s1 .5 2 .5c1.5 0 3-1 3-3 0-2.5-2.5-6-5-6z" />
      </>
    ),
  },
  {
    keywords: ['congelado', 'helado'], // copo de nieve
    paths: (
      <>
        <path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17" />
        <path d="M9 3.5l3 2 3-2M9 20.5l3-2 3 2" />
      </>
    ),
  },
];

// Si ninguna palabra coincide: bolsa de compras
const DEFAULT_ICON = (
  <>
    <path d="M5 8h14l-1 12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </>
);

export default function CategoryIcon({ name, className }: { name: string; className?: string }) {
  // se agrega un espacio al final para que "pan " también encuentre "Pan"
  const text = `${normalize(name)} `;
  const match = ICONS.find((icon) => icon.keywords.some((k) => text.includes(k)));

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {match?.paths ?? DEFAULT_ICON}
    </svg>
  );
}
