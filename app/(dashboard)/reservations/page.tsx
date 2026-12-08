'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  Plus,
  XCircle,
  Clock,
  Calendar,
  Package,
} from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { StatusBadge } from '@/src/components/common/StatusBadge';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { reservationsApi } from '@/src/api/reservations.api';
import {
  ReservationWithItemsDTO,
  ReservationStatus,
} from '@/src/types/reservation.types';
import { useToast } from '@/src/context/ToastContext';
import { useAuth } from '@/src/context/AuthContext';

export default function ReservationsPage() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const toast = useToast();

  const [reservations, setReservations] = useState<ReservationWithItemsDTO[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthLoading || !isAuthenticated) return;
    let isActive = true;
    reservationsApi.listReservations({
        status: (selectedStatus as ReservationStatus) || undefined,
        limit: 50,
      })
      .then((res) => {
        if (isActive) setReservations(res?.reservations ?? []);
      })
      .catch((err: unknown) => {
        if (isActive) {
          toast.error(err instanceof Error ? err.message : 'Could not load reservations.');
        }
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [isAuthenticated, isAuthLoading, selectedStatus, toast]);

  const handleCancel = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this reservation? The reserved components will be returned to stock.')) {
      return;
    }

    setCancellingId(id);
    try {
      await reservationsApi.cancelReservation(id);
      toast.success('Reservation cancelled successfully');
      setReservations((prev) => selectedStatus && selectedStatus !== 'cancelled'
        ? prev.filter((r) => r.id !== id)
        : prev.map((r) => (r.id === id ? { ...r, reservationStatus: 'cancelled' } : r))
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to cancel reservation');
    } finally {
      setCancellingId(null);
    }
  };

  const statusFilters = [
    { value: '', label: 'All Requests' },
    { value: 'pending', label: 'Pending' },
    { value: 'partially_fulfilled', label: 'Partially Fulfilled' },
    { value: 'fulfilled', label: 'Fulfilled' },
    { value: 'expired', label: 'Expired' },
    { value: 'cancelled', label: 'Cancelled' },
  ];
  const showLoading = isAuthLoading || (isAuthenticated && isLoading);

  return (
    <div className="flex flex-col gap-5 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            My Reservations
          </h1>
          <p className="text-xs text-zinc-500">
            Track hold status and pickup deadlines for hardware components
          </p>
        </div>

        <Link href="/catalog">
          <Button size="sm" variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
            New Reservation
          </Button>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {statusFilters.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              if (selectedStatus !== tab.value) {
                setIsLoading(true);
                setSelectedStatus(tab.value);
              }
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
              selectedStatus === tab.value
                ? 'bg-emerald-600 text-white font-semibold shadow-xs'
                : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      {showLoading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : reservations.length === 0 ? (
        <Card className="p-12 text-center flex flex-col items-center justify-center gap-3 border-dashed">
          <CalendarClock className="w-10 h-10 text-zinc-400 stroke-1" />
          <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            No reservations found
          </h3>
          <p className="text-xs text-zinc-500 max-w-sm">
            You don&apos;t have any reservations matching the selected filter.
          </p>
          <Link href="/catalog" className="mt-1">
            <Button size="sm" variant="outline">
              Explore Hardware Catalog
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="flex flex-col gap-3.5">
          {reservations.map((res) => (
            <Card key={res.id} className="p-5 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusBadge status={res.reservationStatus} size="sm" />
                  <span className="text-xs text-zinc-400 font-mono">
                    ID: {res.id.substring(0, 8)}...
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs text-zinc-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Requested: {new Date(res.reservationDate).toLocaleDateString()}
                  </span>
                  {res.expiresAt && (
                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      <Clock className="w-3.5 h-3.5" />
                      Expires: {new Date(res.expiresAt).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              {/* Items in this reservation */}
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                  Reserved Items
                </span>
                {res.items && res.items.length > 0 ? (
                  <div className="grid grid-cols-1 gap-2">
                    {res.items.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800 flex items-center gap-3"
                      >
                        {item.component?.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.component.imageUrl}
                            alt={item.component.name}
                            className="w-16 h-16 rounded-lg object-cover bg-white dark:bg-zinc-900 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-lg bg-white dark:bg-zinc-900 text-zinc-400 flex items-center justify-center shrink-0">
                            <Package className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm text-zinc-800 dark:text-zinc-200">
                            {item.component?.name || item.componentName || `Component #${item.componentId.substring(0, 8)}`}
                          </p>
                          {item.component?.description && (
                            <p className="mt-1 text-xs text-zinc-500 line-clamp-2">
                              {item.component.description}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-zinc-400">
                            {item.component?.inventoryType === 'sticker_based' ? 'Individually tracked' : 'Quantity tracked'}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-md bg-white dark:bg-zinc-700 font-bold text-xs shrink-0">
                          Qty: {item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-zinc-400 italic">No items were saved for this reservation.</span>
                )}
              </div>

              {/* Actions */}
              {res.reservationStatus === 'pending' && (
                <div className="pt-2 flex justify-end">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    isLoading={cancellingId === res.id}
                    onClick={() => handleCancel(res.id)}
                    leftIcon={<XCircle className="w-3.5 h-3.5" />}
                  >
                    Cancel Reservation
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

