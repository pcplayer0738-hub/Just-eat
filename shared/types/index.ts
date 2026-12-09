// Hand-written domain types. Regenerate exact DB types with `npm run db:types`.
export type UserRole = 'customer' | 'restaurant_owner' | 'delivery_partner' | 'admin';
export type OrderStatus = 'placed' | 'accepted' | 'preparing' | 'ready_for_pickup' | 'picked_up' | 'out_for_delivery' | 'delivered' | 'rejected' | 'cancelled';
export type AssignmentStatus = 'requested' | 'accepted' | 'arrived_at_restaurant' | 'picked_up' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PaymentMethod = 'cod' | 'online';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type Verification = 'pending' | 'approved' | 'rejected';

export interface Restaurant { id: string; owner_id: string; name: string; description: string | null; cuisine: string | null; image_url: string | null; address: string; lat: number; lng: number; is_open: boolean; verification_status: Verification; rating_avg: number; rating_count: number; min_order: number; delivery_fee: number; prep_time_min: number }
export interface FoodItem { id: string; restaurant_id: string; category_id: string | null; name: string; description: string | null; price: number; image_url: string | null; is_veg: boolean; is_available: boolean }
export interface Category { id: string; restaurant_id: string | null; name: string; icon: string | null; sort_order: number }
export interface Address { id: string; customer_id: string; label: string; line1: string; line2: string | null; city: string; pincode: string | null; lat: number; lng: number; is_default: boolean }
export interface OrderItem { id: string; order_id: string; name: string; price: number; quantity: number }
export interface Order { id: string; customer_id: string; restaurant_id: string; subtotal: number; delivery_fee: number; discount: number; total: number; status: OrderStatus; reject_reason: string | null; notes: string | null; placed_at: string; delivered_at: string | null; drop_lat: number; drop_lng: number; delivery_address: Address; order_items?: OrderItem[]; restaurants?: Pick<Restaurant, 'name' | 'image_url'>; payments?: { method: PaymentMethod; status: PaymentStatus }[] | { method: PaymentMethod; status: PaymentStatus } }
export interface Assignment { id: string; order_id: string; partner_id: string | null; status: AssignmentStatus; distance_km: number | null; partner_earning: number; requested_at: string; delivered_at: string | null }
export interface Tracking { order_status: OrderStatus; assignment_status: AssignmentStatus | null; restaurant: { name: string; lat: number; lng: number }; drop: { lat: number; lng: number }; partner: { name: string | null; phone: string | null; vehicle: string | null; vehicle_number: string | null; lat: number | null; lng: number | null } | null; eta_min: number | null }
export interface AppNotification { id: string; title: string; body: string | null; data: Record<string, unknown> | null; read_at: string | null; created_at: string }
