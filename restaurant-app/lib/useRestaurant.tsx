import { createContext, useContext } from 'react';
import type { Restaurant } from '@justeat/shared';

export const RestaurantContext = createContext<Restaurant | null>(null);
/** The signed-in owner's approved restaurant. Only used inside the approved (tabs) area. */
export const useRestaurant = () => { const r = useContext(RestaurantContext); if (!r) throw new Error('No restaurant in context'); return r; };
