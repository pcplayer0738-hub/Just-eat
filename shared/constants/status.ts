import type { AssignmentStatus, OrderStatus } from '../types';

export const ORDER_LABEL: Record<OrderStatus, string> = {
  placed: 'Order placed', accepted: 'Restaurant accepted', preparing: 'Preparing', ready_for_pickup: 'Ready for pickup',
  picked_up: 'Picked up', out_for_delivery: 'Out for delivery', delivered: 'Delivered', rejected: 'Rejected', cancelled: 'Cancelled',
};
/** Customer timeline, in order. */
export const ORDER_TIMELINE: OrderStatus[] = ['placed', 'accepted', 'preparing', 'ready_for_pickup', 'picked_up', 'out_for_delivery', 'delivered'];
/** What the restaurant may do next. Enforced again in SQL (update_order_status). */
export const RESTAURANT_NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  accepted: { to: 'preparing', label: 'Start preparing' },
  preparing: { to: 'ready_for_pickup', label: 'Mark ready for pickup' },
};
export const DELIVERY_LABEL: Record<AssignmentStatus, string> = {
  requested: 'Available', accepted: 'Delivery accepted', arrived_at_restaurant: 'Arrived at restaurant', picked_up: 'Picked up', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};
/** What the delivery partner may do next. Enforced again in SQL (update_delivery_status). */
export const DELIVERY_NEXT: Partial<Record<AssignmentStatus, { to: AssignmentStatus; label: string }>> = {
  accepted: { to: 'arrived_at_restaurant', label: 'Arrived at restaurant' },
  arrived_at_restaurant: { to: 'picked_up', label: 'Confirm pickup' },
  picked_up: { to: 'out_for_delivery', label: 'Start delivery' },
  out_for_delivery: { to: 'delivered', label: 'Confirm delivery' },
};
export const ACTIVE_ASSIGNMENT: AssignmentStatus[] = ['accepted', 'arrived_at_restaurant', 'picked_up', 'out_for_delivery'];
