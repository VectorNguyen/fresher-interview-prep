import type { ReactNode } from 'react';
import { AppHeader } from './AppHeader';
import { AppFooter } from './AppFooter';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="bg-canvas text-ink antialiased min-h-screen flex flex-col">
      <AppHeader />
      <main className="w-full pt-16 bg-canvas flex-1">
        <div className="flex flex-col w-full">{children}</div>
      </main>
      <AppFooter />
    </div>
  );
}
