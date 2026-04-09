'use client';

import * as Toast from '@radix-ui/react-toast';
import { CheckCircle, XCircle, X } from 'lucide-react';
import { create } from 'zustand';

interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface ToastStore {
  toasts: ToastItem[];
  add: (toast: Omit<ToastItem, 'id'>) => void;
  remove: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  add: (toast) =>
    set((s) => ({
      toasts: [...s.toasts, { id: crypto.randomUUID(), ...toast }].slice(-5),
    })),
  remove: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

// Convenience helpers
export const toast = {
  success: (title: string, description?: string) =>
    useToastStore.getState().add({ type: 'success', title, description }),
  error: (title: string, description?: string) =>
    useToastStore.getState().add({ type: 'error', title, description }),
  info: (title: string, description?: string) =>
    useToastStore.getState().add({ type: 'info', title, description }),
};

export function Toaster() {
  const { toasts, remove } = useToastStore();

  return (
    <Toast.Provider swipeDirection="right" duration={5000}>
      {toasts.map((t) => (
        <Toast.Root
          key={t.id}
          onOpenChange={(open) => {
            if (!open) remove(t.id);
          }}
          className={`
            card flex items-start gap-3 p-4 w-80
            border animate-slide-up
            data-[state=closed]:animate-none
            ${t.type === 'error' ? 'border-error/30' : t.type === 'success' ? 'border-success/30' : 'border-border'}
          `}
        >
          <div className="mt-0.5 shrink-0">
            {t.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-success" />
            ) : t.type === 'error' ? (
              <XCircle className="w-5 h-5 text-error" />
            ) : (
              <div className="w-5 h-5 rounded-full bg-violet/30" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <Toast.Title className="text-sm font-semibold text-text-primary">
              {t.title}
            </Toast.Title>
            {t.description && (
              <Toast.Description className="mt-0.5 text-xs text-text-secondary">
                {t.description}
              </Toast.Description>
            )}
          </div>
          <Toast.Close asChild>
            <button className="btn-ghost p-1 h-auto">
              <X className="w-4 h-4" />
            </button>
          </Toast.Close>
        </Toast.Root>
      ))}
      <Toast.Viewport className="fixed bottom-4 right-4 flex flex-col gap-2 z-50 max-w-sm w-full" />
    </Toast.Provider>
  );
}
