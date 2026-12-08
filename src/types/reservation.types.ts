import { PaginationMeta } from './api.types';
export type ReservationStatus =
  | 'pending'
  | 'partially_fulfilled'
  | 'fulfilled'
  | 'expired'
  | 'cancelled';

export interface ReservationDTO {
  id: string;
  userId: string;
  reservationDate: string;
  expiresAt: string | null;
  reservationStatus: ReservationStatus;
  createdAt: string;
  updatedAt: string;
  user?: {
    name: string;
    email: string;
    department?: string | null;
  };
}

export interface ReservationItemDTO {
  id: string;
  reservationId: string;
  componentId: string;
  componentName?: string;
  quantity: number;
  component?: {
    id: string;
    name: string;
    description: string | null;
    imageUrl: string | null;
    inventoryType: 'sticker_based' | 'quantity_based';
  } | null;
}

export interface ReservationWithItemsDTO extends ReservationDTO {
  items: ReservationItemDTO[];
}

export interface CreateReservationItemPayload {
  componentId: string;
  quantity: number;
}

export interface CreateReservationPayload {
  items: CreateReservationItemPayload[];
}

export interface UpdateReservationStatusPayload {
  reservationStatus: ReservationStatus;
}

export interface PaginatedReservationsResponse {
  reservations: ReservationWithItemsDTO[];
  pagination: PaginationMeta;
}

