import type { ReactNode } from 'react';
import { AppHeader } from './AppHeader';
import { AppFooter } from './AppFooter';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="bg-surface font-body-md text-body-md text-on-surface antialiased">
      <AppHeader />
      <main className="w-full pt-16 bg-surface min-h-[calc(100vh-4rem)]">
        <div className="flex flex-col w-full">{children}</div>
      </main>
      <AppFooter />
    </div>
  );
}
