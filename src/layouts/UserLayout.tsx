import React from 'react';
import { Header } from '../components/common/Header';

export const UserLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans">
      <Header />
      <div className="mx-auto w-full max-w-[1340px] flex-1 px-3 py-4 pb-24 sm:px-6 sm:py-6 lg:pb-6">
        <main className="w-full min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
};
