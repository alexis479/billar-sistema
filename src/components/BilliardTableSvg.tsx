import React from 'react';
import { TableStatus } from '../types';

interface BilliardTableSvgProps {
  status: TableStatus;
  className?: string;
}

export const BilliardTableSvg: React.FC<BilliardTableSvgProps> = ({ status, className = '' }) => {
  const feltFill =
    status === 'disponible'
      ? '#16803c'
      : status === 'ocupada'
        ? '#0d5e7a'
        : status === 'reservada'
          ? '#735714'
          : '#3f4756';

  const feltInner =
    status === 'disponible'
      ? '#1d9b4a'
      : status === 'ocupada'
        ? '#0f7396'
        : status === 'reservada'
          ? '#8a6819'
          : '#4c5667';

  return (
    <svg
      viewBox="0 0 220 120"
      className={`w-full h-auto select-none drop-shadow-md ${className}`}
      aria-hidden="true"
    >
      {/* Marco de madera exterior */}
      <rect x="4" y="4" width="212" height="112" rx="14" fill="#5c341a" stroke="#3b200f" strokeWidth="2.5" />
      <rect x="10" y="10" width="200" height="100" rx="10" fill="#704122" />

      {/* Paño / superficie */}
      <rect x="18" y="18" width="184" height="84" rx="5" fill={feltFill} />
      <rect x="24" y="24" width="172" height="72" rx="3" fill={feltInner} />

      {/* Línea de salida y punto */}
      <line x1="64" y1="24" x2="64" y2="96" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
      <circle cx="64" cy="60" r="2.2" fill="rgba(255,255,255,0.35)" />
      <circle cx="158" cy="60" r="2.2" fill="rgba(255,255,255,0.35)" />

      {/* Buchacas (esquinas y centro) */}
      <circle cx="18" cy="18" r="8.5" fill="#0d1117" stroke="#b38748" strokeWidth="1.5" />
      <circle cx="110" cy="15" r="7" fill="#0d1117" stroke="#b38748" strokeWidth="1.5" />
      <circle cx="202" cy="18" r="8.5" fill="#0d1117" stroke="#b38748" strokeWidth="1.5" />
      <circle cx="18" cy="102" r="8.5" fill="#0d1117" stroke="#b38748" strokeWidth="1.5" />
      <circle cx="110" cy="105" r="7" fill="#0d1117" stroke="#b38748" strokeWidth="1.5" />
      <circle cx="202" cy="102" r="8.5" fill="#0d1117" stroke="#b38748" strokeWidth="1.5" />

      {/* Diamantes decorativos en bandas */}
      {[46, 78, 142, 174].map((x) => (
        <React.Fragment key={x}>
          <circle cx={x} cy="12.5" r="1.4" fill="#d9c2a3" />
          <circle cx={x} cy="107.5" r="1.4" fill="#d9c2a3" />
        </React.Fragment>
      ))}
      {[42, 78].map((y) => (
        <React.Fragment key={y}>
          <circle cx="12.5" cy={y} r="1.4" fill="#d9c2a3" />
          <circle cx="207.5" cy={y} r="1.4" fill="#d9c2a3" />
        </React.Fragment>
      ))}

      {/* Bolas ilustrativas según estado */}
      <circle cx="64" cy="60" r="4.8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.6" />
      <g transform="translate(152, 60)">
        <circle cx="0" cy="0" r="4.4" fill="#eab308" />
        <circle cx="8" cy="-4.8" r="4.4" fill="#ef4444" />
        <circle cx="8" cy="4.8" r="4.4" fill="#2563eb" />
        <circle cx="16" cy="-9.5" r="4.4" fill="#7c3aed" />
        <circle cx="16" cy="0" r="4.4" fill="#111827" />
        <circle cx="16" cy="9.5" r="4.4" fill="#f97316" />
      </g>
    </svg>
  );
};
