import React from 'react';
import { Header } from '../components/common/Header';

export const UserLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans">
      <Header />
      <div className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
        <main className="w-full min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
};
