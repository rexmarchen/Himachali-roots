import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import type {
  CartView,
  Category,
  CouponValidation,
  CraftEntity,
  HomeResponse,
  MakerSummary,
  OrderSummaryRow,
  ProductDetail,
  ProductListResponse,
  ProductSummary,
  RegionEntity,
  SessionUser,
  WishlistItem,
} from '@/types/api';
import { apiFetch } from '@/utils/api';

export function useHomeData() {
  return useQuery({
    queryKey: ['home'],
    queryFn: () => apiFetch<HomeResponse>('/home'),
    staleTime: 60_000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[]; subcategories: Category[] }>('/categories'),
    staleTime: 120_000,
  });
}

export interface ProductFilterParams {
  q?: string;
  category?: string;
  seller?: string;
  region?: string;
  craft?: string;
  giTagged?: boolean;
  sort?: 'relevance' | 'newest' | 'price_asc' | 'price_desc' | 'popular';
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  pageSize?: number;
}

export function useProducts(params: ProductFilterParams, enabled = true) {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.category) qs.set('category', params.category);
  if (params.seller) qs.set('seller', params.seller);
  if (params.region) qs.set('region', params.region);
  if (params.craft) qs.set('craft', params.craft);
  if (params.giTagged) qs.set('giTagged', 'true');
  if (params.sort) qs.set('sort', params.sort);
  if (params.inStock) qs.set('inStock', 'true');
  if (params.minPrice !== undefined) qs.set('minPrice', String(params.minPrice));
  if (params.maxPrice !== undefined) qs.set('maxPrice', String(params.maxPrice));
  if (params.page) qs.set('page', String(params.page));
  qs.set('pageSize', String(params.pageSize ?? 24));
  const queryStr = qs.toString();

  return useQuery({
    queryKey: ['products', queryStr],
    queryFn: () => apiFetch<ProductListResponse>(`/products?${queryStr}`),
    staleTime: 30_000,
    enabled,
  });
}

export function useProductDetail(slug: string | undefined) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => apiFetch<{ product: ProductDetail }>(`/products/${encodeURIComponent(slug!)}`),
    enabled: Boolean(slug),
    staleTime: 30_000,
  });
}

export function useMakers(params?: { q?: string; region?: string }) {
  const qs = new URLSearchParams();
  if (params?.q) qs.set('q', params.q);
  if (params?.region) qs.set('region', params.region);
  const str = qs.toString();

  return useQuery({
    queryKey: ['makers', str],
    queryFn: () => apiFetch<{ makers: MakerSummary[]; sellers: MakerSummary[] }>(`/makers${str ? `?${str}` : ''}`),
    staleTime: 60_000,
  });
}

export function useMakerDetail(slug: string | undefined) {
  return useQuery({
    queryKey: ['maker', slug],
    queryFn: () =>
      apiFetch<{ seller: MakerSummary; products: { items: ProductSummary[] } }>(
        `/makers/${encodeURIComponent(slug!)}`,
      ),
    enabled: Boolean(slug),
    staleTime: 60_000,
  });
}

export function useCart() {
  return useQuery({
    queryKey: ['cart'],
    queryFn: () => apiFetch<{ cart: CartView }>('/cart'),
    staleTime: 15_000,
  });
}

export function useAddToCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, quantity = 1 }: { productId: string; quantity?: number }) =>
      apiFetch<{ cart: CartView }>('/cart/items', {
        method: 'POST',
        body: { productId, quantity },
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
      if (process.env.EXPO_OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    },
  });
}

export function useUpdateCartQuantity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      apiFetch<{ cart: CartView }>(`/cart/items/${encodeURIComponent(productId)}`, {
        method: 'PATCH',
        body: { quantity },
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) =>
      apiFetch<{ cart: CartView }>(`/cart/items/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
    },
  });
}

export function useAuthSession() {
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => apiFetch<{ user: SessionUser | null }>('/auth/me'),
    staleTime: 30_000,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      apiFetch<{ ok?: boolean; user?: SessionUser; mfaRequired?: boolean; message?: string }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['cart'] }),
        queryClient.invalidateQueries({ queryKey: ['account'] }),
      ]);
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { fullName: string; email: string; password: string; acceptedTerms: true }) =>
      apiFetch<{ user: SessionUser }>('/auth/register', {
        method: 'POST',
        body: input,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['cart'] }),
        queryClient.invalidateQueries({ queryKey: ['account'] }),
      ]);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch('/auth/logout', { method: 'POST' }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['cart'] }),
        queryClient.invalidateQueries({ queryKey: ['account'] }),
      ]);
    },
  });
}

export function useOrders(enabled: boolean) {
  return useQuery({
    queryKey: ['account', 'orders'],
    queryFn: async () => {
      const res = await apiFetch<{
        items: {
          id: string;
          orderNumber: string;
          status: string;
          totalPaise: number;
          placedAt: string;
          paidAt: string | null;
          itemCount: number;
          title: string | null;
          imageUrl: string | null;
          sellerCount: number;
          shipmentStatus: string | null;
        }[];
      }>('/account/orders');
      return res.items as OrderSummaryRow[];
    },
    enabled,
    staleTime: 30_000,
  });
}

export function useWishlist(enabled: boolean) {
  return useQuery({
    queryKey: ['account', 'wishlist'],
    queryFn: async () => {
      const res = await apiFetch<{ items: WishlistItem[] }>('/account/wishlist');
      return res.items;
    },
    enabled,
    staleTime: 30_000,
  });
}

export function useToggleWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, saved }: { productId: string; saved: boolean }) =>
      apiFetch(`/account/wishlist/${encodeURIComponent(productId)}`, {
        method: saved ? 'DELETE' : 'POST',
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['account', 'wishlist'] });
      if (process.env.EXPO_OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    },
  });
}

export function useRegionsAndCrafts() {
  return useQuery({
    queryKey: ['regions-meta'],
    queryFn: () => apiFetch<{ himalayanRegions?: RegionEntity[]; crafts?: CraftEntity[] }>('/regions'),
    staleTime: 300_000,
  });
}

export function useValidateCoupon() {
  return useMutation({
    mutationFn: (code: string) =>
      apiFetch<CouponValidation>('/coupons/validate', {
        method: 'POST',
        body: { code },
      }),
  });
}
