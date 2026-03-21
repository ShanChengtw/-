import React from 'react';
import { LucideIcon } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
  icon?: LucideIcon;
  subtitle?: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, title, icon: Icon, subtitle }) => {
  return (
    <div className="min-h-screen bg-background pb-12">
      <header className="bg-card border-b border-border sticky top-0 z-10 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center space-x-3">
          <button 
            onClick={() => window.location.hash = ''}
            className="bg-primary p-2 rounded-lg text-primary-foreground hover:opacity-90 transition-colors"
            title="回到首頁 (建立新合約)"
          >
            {Icon ? <Icon size={24} /> : <span className="font-bold text-lg">VM</span>}
          </button>
          <div>
            <h1 className="font-bold text-foreground text-lg leading-tight">{title}</h1>
            {subtitle && <p className="text-xs text-muted-foreground font-medium">{subtitle}</p>}
          </div>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {children}
      </main>
    </div>
  );
};