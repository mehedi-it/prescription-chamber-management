import React from 'react';

interface SerialBadgeProps {
  serial: number;
  status?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const SerialBadge: React.FC<SerialBadgeProps> = ({ serial, status = 'Waiting', size = 'md' }) => {
  const getStatusStyles = () => {
    switch (status) {
      case 'Inside Cabin':
      case 'In Cabin':
        return 'bg-purple-700 text-white shadow-md shadow-purple-500/30 animate-pulse ring-2 ring-purple-300';
      case 'Vitals Ready':
        return 'bg-emerald-600 text-white font-bold shadow-xs';
      case 'Waiting':
        return 'bg-primary-light text-primary-dark font-bold border border-primary/20';
      case 'Completed':
      case 'Consulted':
        return 'bg-surface-container-high text-on-surface-variant line-through opacity-75';
      case 'Missed':
        return 'bg-error-container text-on-error-container';
      default:
        return 'bg-primary-light text-primary-dark font-bold';
    }
  };

  const formattedSerial = serial.toString().padStart(2, '0');

  if (size === 'sm') {
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${getStatusStyles()}`}>
        #{formattedSerial}
      </span>
    );
  }

  if (size === 'lg') {
    return (
      <div className={`inline-flex items-center justify-center px-4 py-2 rounded-2xl text-2xl font-black tracking-tight ${getStatusStyles()}`}>
        Serial #{formattedSerial}
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-xl text-xs font-bold tracking-wide ${getStatusStyles()}`}>
      Serial #{formattedSerial}
    </span>
  );
};
