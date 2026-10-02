import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="no-print mt-auto py-4 px-6 border-t border-[#E2E8F0] bg-white text-sm text-[#475569]">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F5F3FF] text-[#7C3AED] border border-[#EDE9FE]">
            Doctor Serial Rx
          </span>
        </div>
        <div>
          Powered by{' '}
          <a
            href="https://mehediit.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#7C3AED] hover:text-[#6D28D9] font-semibold hover:underline"
          >
            Mehedi IT Solution (mehediit.com)
          </a>{' '}
          | Hotline:{' '}
          <a href="tel:01788326333" className="font-semibold text-[#0F172A] hover:text-[#7C3AED]">
            01788326333
          </a>
        </div>
      </div>
    </footer>
  );
};
