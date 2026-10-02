import React from 'react';
import { NavLink } from 'react-router-dom';

export const MobileBottomNav: React.FC = () => {
  const items = [
    { to: '/dashboard', label: 'Rx Desk', icon: 'edit_note' },
    { to: '/compounder', label: 'Queue', icon: 'groups' },
    { to: '/booking', label: 'Booking', icon: 'calendar_month' },
    { to: '/waiting-tv', label: 'Live TV', icon: 'tv' },
    { to: '/calibrator', label: 'Margins', icon: 'aspect_ratio' },
  ];

  return (
    <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E2E8F0] py-1.5 px-2 flex justify-around shadow-sm">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1 px-2 rounded-xl text-xs transition-colors ${
              isActive
                ? 'text-primary font-bold bg-primary/10'
                : 'text-on-surface-variant hover:text-on-surface'
            }`
          }
        >
          <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
          <span className="text-[10px] mt-0.5">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
};

