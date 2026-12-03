import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ProductSummary } from '@shared/types';
import { api, errorMessage } from './api';
import { useAuth } from './session';
import { useToast } from './toast';

const GUEST_WISHLIST_KEY = 'dear-hills-guest-wishlist-v1';

export interface WishlistPreviewItem {
  productId: string;
  slug: string;
  name: string;
  pricePaise: number;
  imageUrl: string | null;
  imageAlt: string | null;
  sellerName: string;
  stock: number;
  available: boolean;
  variantId?: string | null;
  variantLabel?: string | null;
}

function readGuestWishlist(): WishlistPreviewItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GUEST_WISHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is WishlistPreviewItem =>
        Boolean(item && typeof item.productId === 'string' && typeof item.slug === 'string' && typeof item.name === 'string'),
    );
  } catch {
    return [];
  }
}

function writeGuestWishlist(items: WishlistPreviewItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(GUEST_WISHLIST_KEY);
    } else {
      window.localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(items.slice(0, 40)));
    }
  } catch {
    /* Storage can be disabled in private browsing contexts */
  }
}

function toPreviewItem(item: ProductSummary | WishlistPreviewItem): WishlistPreviewItem {
  if ('productId' in item) return item;
  return {
    productId: item.id,
    slug: item.slug,
    name: item.name,
    pricePaise: item.pricePaise,
    imageUrl: item.imageUrl,
    imageAlt: item.imageAlt,
    sellerName: item.sellerName,
    stock: item.stock,
    available: item.stock > 0,
  };
}

interface WishlistContextValue {
  count: number;
  isSaved: (productId: string) => boolean;
  guestItems: WishlistPreviewItem[];
  toggle: (item: ProductSummary | WishlistPreviewItem) => void;
  removeGuestItem: (productId: string) => void;
  isPending: (productId: string) => boolean;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [guestItems, setGuestItems] = useState<WishlistPreviewItem[]>(readGuestWishlist);
  const syncedUserRef = useRef<string | null>(null);

  const serverWishlist = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => api<{ items: WishlistPreviewItem[] }>('/account/wishlist'),
    enabled: Boolean(user),
    staleTime: 30_000,
    retry: false,
  });

  // Sync guest wishlist entries cleanly to the authenticated account upon sign-in.
  useEffect(() => {
    const userId = user?.id;
    if (!userId) {
      syncedUserRef.current = null;
      return;
    }
    const pending = readGuestWishlist();
    if (pending.length === 0 || syncedUserRef.current === userId) return;
    syncedUserRef.current = userId;

    void (async () => {
      const results = await Promise.allSettled(
        pending.map((item) =>
          api(`/account/wishlist/${encodeURIComponent(item.productId)}`, { method: 'POST' }),
        ),
      );
      const anySucceeded = results.some((r) => r.status === 'fulfilled');
      if (anySucceeded) {
        writeGuestWishlist([]);
        setGuestItems([]);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
          queryClient.invalidateQueries({ queryKey: ['account'] }),
        ]);
      }
    })();
  }, [user?.id, queryClient]);

  const serverItems = serverWishlist.data?.items;
  const savedSet = useMemo(() => {
    if (user && serverItems) {
      return new Set(serverItems.map((item) => item.productId));
    }
    return new Set(guestItems.map((item) => item.productId));
  }, [user, serverItems, guestItems]);

  const serverMutation = useMutation({
    mutationFn: async ({ preview, currentlySaved }: { preview: WishlistPreviewItem; currentlySaved: boolean }) => {
      await api(`/account/wishlist/${encodeURIComponent(preview.productId)}`, {
        method: currentlySaved ? 'DELETE' : 'POST',
        ...(!currentlySaved && preview.variantId
          ? { body: { variantId: preview.variantId, variantLabel: preview.variantLabel ?? undefined } }
          : {}),
      });
    },
    onMutate: async ({ preview, currentlySaved }) => {
      await queryClient.cancelQueries({ queryKey: ['wishlist'] });
      const previous = queryClient.getQueryData<{ items: WishlistPreviewItem[] }>(['wishlist']);
      const prevItems = previous?.items ?? [];
      const nextItems = currentlySaved
        ? prevItems.filter((item) => item.productId !== preview.productId)
        : prevItems.some((item) => item.productId === preview.productId)
          ? prevItems
          : [preview, ...prevItems];
      queryClient.setQueryData(['wishlist'], { items: nextItems });
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['wishlist'], context.previous);
      }
      toast.push(errorMessage(error), 'error');
    },
    onSuccess: async (_data, { preview, currentlySaved }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
        queryClient.invalidateQueries({ queryKey: ['account'] }),
      ]);
      toast.push(currentlySaved ? `Removed ${preview.name} from wishlist.` : `Saved ${preview.name} to your wishlist.`);
    },
  });

  const toggle = useCallback(
    (item: ProductSummary | WishlistPreviewItem) => {
      const preview = toPreviewItem(item);
      const currentlySaved = savedSet.has(preview.productId);

      if (user) {
        serverMutation.mutate({ preview, currentlySaved });
        return;
      }

      setGuestItems((prev) => {
        const next = currentlySaved
          ? prev.filter((entry) => entry.productId !== preview.productId)
          : [preview, ...prev.filter((entry) => entry.productId !== preview.productId)];
        writeGuestWishlist(next);
        return next;
      });
      toast.push(
        currentlySaved
          ? `Removed ${preview.name} from wishlist.`
          : `Saved ${preview.name} to wishlist. Sign in anytime to sync across devices.`,
      );
    },
    [savedSet, user, serverMutation, toast],
  );

  const removeGuestItem = useCallback(
    (productId: string) => {
      setGuestItems((prev) => {
        const next = prev.filter((entry) => entry.productId !== productId);
        writeGuestWishlist(next);
        return next;
      });
      toast.push('Removed from wishlist.', 'info');
    },
    [toast],
  );

  const value = useMemo<WishlistContextValue>(
    () => ({
      count: savedSet.size,
      isSaved: (productId: string) => savedSet.has(productId),
      guestItems,
      toggle,
      removeGuestItem,
      isPending: (productId: string) =>
        serverMutation.isPending && serverMutation.variables?.preview.productId === productId,
    }),
    [savedSet, guestItems, toggle, removeGuestItem, serverMutation.isPending, serverMutation.variables],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
