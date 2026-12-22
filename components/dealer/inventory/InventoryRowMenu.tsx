'use client';

import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  MoreHorizontal,
  Share2,
  Shield,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import type { DealerCarListItem } from '@/lib/dealer-utils';

interface InventoryRowMenuProps {
  car: DealerCarListItem;
  carLabel: string;
  isBusy: boolean;
  onShare: () => void;
  onToggleVisibility: () => void;
  onToggleRc: () => void;
  onMarkSold: () => void;
  onRequestDelete: () => void;
}

export function InventoryRowMenu({
  car,
  carLabel,
  isBusy,
  onShare,
  onToggleVisibility,
  onToggleRc,
  onMarkSold,
  onRequestDelete,
}: InventoryRowMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const isHidden = car.visibility === 'link_only';

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    // Move focus to first menuitem when opened cleanly
    const timer = setTimeout(() => {
      const firstItem = menuRef.current?.querySelector<HTMLButtonElement>(
        '[role="menuitem"]:not(:disabled)'
      );
      firstItem?.focus();
    }, 10);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!menuRef.current) return;
    const items = Array.from(
      menuRef.current.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]:not(:disabled)'
      )
    );
    if (items.length === 0) return;

    const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIdx + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIdx - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  return (
    <div ref={containerRef} className="relative inline-flex shrink-0">
      <button
        ref={triggerRef}
        type="button"
        disabled={isBusy}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More actions for ${carLabel}`}
        data-testid={`car-more-btn-${car.regNumber}`}
        onClick={() => setOpen((prev) => !prev)}
        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-950 transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Actions for ${carLabel}`}
          onKeyDown={handleMenuKeyDown}
          data-testid={`car-more-menu-${car.regNumber}`}
          className="absolute right-0 top-full mt-1.5 z-40 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg"
        >
          {car.status === 'draft' && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onShare();
              }}
              className="min-h-[44px] w-full px-3.5 flex items-center gap-2.5 text-left text-sm font-medium text-slate-900 hover:bg-slate-50 focus-visible:bg-slate-100 focus-visible:outline-none"
            >
              <Share2 className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
              <span>Share link</span>
            </button>
          )}

          {car.status !== 'sold' && (
            <button
              type="button"
              role="menuitem"
              disabled={isBusy}
              aria-label={`Mark sold ${carLabel}`}
              data-testid={`mark-sold-btn-${car.regNumber}`}
              onClick={() => {
                setOpen(false);
                onMarkSold();
              }}
              className="min-h-[44px] w-full px-3.5 flex items-center gap-2.5 text-left text-sm font-medium text-slate-900 hover:bg-slate-50 focus-visible:bg-slate-100 focus-visible:outline-none disabled:opacity-50"
            >
              <CheckCircle2
                className="h-4 w-4 text-slate-500 shrink-0"
                aria-hidden="true"
              />
              <span>Mark sold</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            disabled={isBusy}
            aria-label={`${isHidden ? 'Show' : 'Hide'} ${carLabel}`}
            data-testid={`toggle-visibility-btn-${car.regNumber}`}
            onClick={() => {
              setOpen(false);
              onToggleVisibility();
            }}
            className="min-h-[44px] w-full px-3.5 flex items-center gap-2.5 text-left text-sm font-medium text-slate-900 hover:bg-slate-50 focus-visible:bg-slate-100 focus-visible:outline-none disabled:opacity-50"
          >
            {isHidden ? (
              <Eye className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
            ) : (
              <EyeOff className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
            )}
            <span>{isHidden ? 'Show in browse' : 'Hide (link only)'}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            disabled={isBusy}
            data-testid={`toggle-rc-btn-${car.regNumber}`}
            aria-label={`${car.showRegNumber ? 'Hide RC plate for' : 'Show RC plate for'} ${carLabel}`}
            onClick={() => {
              setOpen(false);
              onToggleRc();
            }}
            className="min-h-[44px] w-full px-3.5 flex items-center gap-2.5 text-left text-sm font-medium text-slate-900 hover:bg-slate-50 focus-visible:bg-slate-100 focus-visible:outline-none disabled:opacity-50"
          >
            {car.showRegNumber ? (
              <ShieldOff
                className="h-4 w-4 text-slate-500 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Shield
                className="h-4 w-4 text-slate-500 shrink-0"
                aria-hidden="true"
              />
            )}
            <span>{car.showRegNumber ? 'Hide RC' : 'Show RC'}</span>
          </button>

          <div className="my-1 border-t border-slate-100" role="separator" />

          <button
            type="button"
            role="menuitem"
            disabled={isBusy}
            aria-label={`Delete ${carLabel}`}
            data-testid={`delete-car-btn-${car.regNumber}`}
            onClick={() => {
              setOpen(false);
              onRequestDelete();
            }}
            className="min-h-[44px] w-full px-3.5 flex items-center gap-2.5 text-left text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:bg-red-50 focus-visible:outline-none disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );
}
