import React from 'react';
import { Header } from '../components/common/Header';
import { Sidebar } from '../components/common/Sidebar';

export const SuperAdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100 text-slate-900 font-sans">
      {/* Fixed Header */}
      <div className="shrink-0">
        <Header />
      </div>

      {/* Main Layout */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 min-h-0 flex-col gap-6 overflow-hidden p-4 sm:p-6 lg:flex-row">
        
        {/* Fixed Sidebar */}
        <aside className="shrink-0">
          <Sidebar />
        </aside>

        {/* Only Main Content Scrolls */}
        <main className="min-w-0 min-h-0 flex-1 overflow-y-auto pr-1">
          {children}
        </main>
      </div>
    </div>
  );
};