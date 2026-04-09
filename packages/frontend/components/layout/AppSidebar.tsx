'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  Plus,
  LayoutDashboard,
  Star,
  History,
  Settings,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';

const navItems = [
  { href: '/app/circles', label: 'Discover', icon: Compass },
  { href: '/app/circles/create', label: 'Create Circle', icon: Plus },
  { href: '/app/my-circles', label: 'My Circles', icon: LayoutDashboard },
  { href: '/app/reputation', label: 'Reputation', icon: Star },
  { href: '/app/transactions', label: 'History', icon: History },
  { href: '/app/settings', label: 'Settings', icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col fixed left-0 top-0 h-full w-60 bg-surface border-r border-border z-30">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet/20 flex items-center justify-center">
              <Shield className="w-4 h-4 text-violet" />
            </div>
            <div>
              <div className="text-sm font-bold text-text-primary">kosh</div>
              <div className="text-xs text-text-muted">ZK Savings Circles</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive =
              href === '/app/circles'
                ? pathname === '/app/circles'
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-violet/10 text-violet'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-2',
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Network indicator */}
        <div className="px-5 py-4 border-t border-border">
          <NetworkBadge />
        </div>
      </aside>

      {/* Mobile bottom bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-surface border-t border-border z-30 flex">
        {navItems.slice(0, 5).map(({ href, label, icon: Icon }) => {
          const isActive =
            href === '/app/circles'
              ? pathname === '/app/circles'
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex-1 flex flex-col items-center gap-1 py-3 text-xs font-medium transition-colors',
                isActive ? 'text-violet' : 'text-text-muted hover:text-text-secondary',
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="hidden sm:block">{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

function NetworkBadge() {
  const network = process.env.NEXT_PUBLIC_NETWORK_ID ?? 'local';
  const label =
    network === 'testnet-02' ? 'Preprod Testnet' : network === 'undeployed' ? 'Local Dev' : network;
  const color = network === 'testnet-02' ? 'text-cyan' : 'text-warning';

  return (
    <div className="flex items-center gap-1.5 text-xs">
      <div className={cn('w-1.5 h-1.5 rounded-full bg-current animate-pulse', color)} />
      <span className={cn('font-medium', color)}>{label}</span>
    </div>
  );
}
