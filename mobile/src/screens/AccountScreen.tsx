import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { LiveUpdateStatusCard } from '@/components/OtaUpdateBanner';
import { BrandAssets } from '@/utils/brandAssets';
import { LoadingState } from '@/components/ScreenStates';
import {
  useAddToCart,
  useAuthSession,
  useLogin,
  useLogout,
  useOrders,
  useRegister,
  useToggleWishlist,
  useWishlist,
} from '@/hooks/useDearHills';
import { FontFamily, Palette, Radius, Shadow, Spacing, TAB_BAR_INSET } from '@/theme';
import { errorMessage, formatINR, resolveAuthenticatedWebUrl, resolveMediaUrl } from '@/utils/api';

export function AccountScreen() {
  const sessionQuery = useAuthSession();
  const user = sessionQuery.data?.user ?? null;
  const login = useLogin();
  const register = useRegister();
  const logout = useLogout();
  const ordersQuery = useOrders(Boolean(user));
  const wishlistQuery = useWishlist(Boolean(user));
  const toggleWishlist = useToggleWishlist();
  const addToCart = useAddToCart();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setFormError(null);
    try {
      if (mode === 'login') {
        const res = await login.mutateAsync({ email: email.trim(), password });
        if (res.mfaRequired) {
          setFormError('Two-factor authentication is enabled on this account. Please sign in on dearhills.in.');
        }
      } else {
        await register.mutateAsync({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          acceptedTerms: true,
        });
      }
    } catch (error) {
      setFormError(errorMessage(error));
    }
  };

  const openPortal = async (path: string) => {
    const url = await resolveAuthenticatedWebUrl(path);
    await WebBrowser.openBrowserAsync(url);
    void sessionQuery.refetch();
  };

  const savedItems = wishlistQuery.data ?? [];

  return (
    <View style={styles.screen}>
      <BrandHeader showSearchBar={false} title="Account" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {sessionQuery.isLoading ? (
            <LoadingState label="Checking your session…" />
          ) : user ? (
            <View style={styles.authedWrap}>
              <View style={styles.profileCard}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(user.fullName || user.email).slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.profileMeta}>
                  <Text style={styles.userName}>{user.fullName || 'Dear Hills Member'}</Text>
                  <Text style={styles.userEmail}>{user.email}</Text>
                  <View style={styles.verifiedPill}>
                    <Text style={styles.verifiedText}>
                      {user.emailVerified ? '✓ Verified Account' : 'Email Pending Confirmation'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.quickGrid}>
                <Pressable
                  onPress={() => router.push('/orders')}
                  style={[styles.quickTile, { backgroundColor: Palette.successSoft, borderColor: '#BBF7D0' }]}
                >
                  <Text style={[styles.quickVal, { color: Palette.success }]}>
                    {ordersQuery.data?.length ?? 0}
                  </Text>
                  <Text style={[styles.quickLabel, { color: Palette.success }]}>My Orders</Text>
                </Pressable>

                <Pressable
                  onPress={() => void openPortal('/account/addresses')}
                  style={[styles.quickTile, { backgroundColor: Palette.amberSoft, borderColor: Palette.amberBorder }]}
                >
                  <Text style={[styles.quickVal, { color: Palette.amberText }]}>📍</Text>
                  <Text style={[styles.quickLabel, { color: Palette.amberText }]}>Addresses</Text>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/(tabs)/bag')}
                  style={[styles.quickTile, { backgroundColor: Palette.roseSoft, borderColor: '#FECDD3' }]}
                >
                  <Text style={[styles.quickVal, { color: Palette.rose }]}>{savedItems.length}</Text>
                  <Text style={[styles.quickLabel, { color: Palette.rose }]}>Wishlist</Text>
                </Pressable>

                <Pressable
                  onPress={() => void openPortal(user.roles.includes('seller') ? '/seller' : '/become-a-maker')}
                  style={[styles.quickTile, { backgroundColor: Palette.indigoSoft, borderColor: '#C7D2FE' }]}
                >
                  <Text style={[styles.quickVal, { color: Palette.indigo }]}>🏔️</Text>
                  <Text style={[styles.quickLabel, { color: Palette.indigo }]}>
                    {user.roles.includes('seller') ? 'Maker Studio' : 'Sell Craft'}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.menuCard}>
                <Pressable style={styles.menuRow} onPress={() => router.push('/orders')}>
                  <Text style={styles.menuLabel}>Orders &amp; Delivery Tracking</Text>
                  <Text style={styles.menuMeta}>
                    {ordersQuery.data ? `${ordersQuery.data.length}` : '→'}
                  </Text>
                </Pressable>
                <View style={styles.divider} />
                <Pressable style={styles.menuRow} onPress={() => void openPortal('/account/addresses')}>
                  <Text style={styles.menuLabel}>Manage Delivery Addresses</Text>
                  <SymbolView
                    name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                    size={16}
                    tintColor={Palette.muted}
                  />
                </Pressable>
                <View style={styles.divider} />
                <Pressable style={styles.menuRow} onPress={() => void openPortal('/contact')}>
                  <Text style={styles.menuLabel}>Help &amp; Customer Support</Text>
                  <SymbolView
                    name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                    size={16}
                    tintColor={Palette.muted}
                  />
                </Pressable>
              </View>

              {savedItems.length > 0 ? (
                <View style={styles.recentWrap}>
                  <Text style={styles.sectionTitle}>Saved in Wishlist ({savedItems.length})</Text>
                  {savedItems.map((item) => {
                    const img = resolveMediaUrl(item.imageUrl);
                    return (
                      <View key={item.productId} style={styles.wishlistRow}>
                        <Pressable
                          onPress={() =>
                            router.push({ pathname: '/product/[slug]', params: { slug: item.slug } })
                          }
                        >
                          <Image
                            source={img ? { uri: img } : BrandAssets.catFoods}
                            style={styles.wishlistImg}
                            contentFit="cover"
                          />
                        </Pressable>
                        <View style={styles.wishlistMeta}>
                          <Text numberOfLines={1} style={styles.wishlistSeller}>
                            {item.sellerName}
                          </Text>
                          <Text numberOfLines={1} style={styles.wishlistTitle}>
                            {item.name}
                          </Text>
                          <Text style={styles.wishlistPrice}>{formatINR(item.pricePaise)}</Text>
                        </View>
                        <View style={styles.wishlistActions}>
                          <Pressable
                            disabled={!item.available || addToCart.isPending}
                            onPress={() => addToCart.mutate({ productId: item.productId, quantity: 1 })}
                            style={styles.wishlistAddBtn}
                          >
                            <Text style={styles.wishlistAddText}>Add</Text>
                          </Pressable>
                          <Pressable
                            onPress={() =>
                              toggleWishlist.mutate({ productId: item.productId, saved: true })
                            }
                          >
                            <Text style={styles.wishlistRemoveText}>Remove</Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : null}

              {ordersQuery.data && ordersQuery.data.length > 0 ? (
                <View style={styles.recentWrap}>
                  <Text style={styles.sectionTitle}>Recent Orders</Text>
                  {ordersQuery.data.slice(0, 3).map((ord) => (
                    <Pressable
                      key={ord.id}
                      onPress={() => router.push('/orders')}
                      style={styles.orderMini}
                    >
                      <View style={styles.orderMiniTop}>
                        <Text style={styles.orderNum}>#{ord.orderNumber}</Text>
                        <Text style={styles.orderAmt}>{formatINR(ord.totalPaise)}</Text>
                      </View>
                      <Text numberOfLines={1} style={styles.orderMeta}>
                        {ord.title || `${ord.itemCount} item(s)`} · {ord.status.replace(/_/g, ' ')}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <Pressable
                onPress={() => logout.mutate()}
                disabled={logout.isPending}
                style={styles.logoutBtn}
              >
                <Text style={styles.logoutText}>
                  {logout.isPending ? 'Signing out…' : 'Sign out'}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.authCard}>
              <Text style={styles.authEyebrow}>WELCOME TO DEAR HILLS</Text>
              <Text style={styles.authTitle}>
                {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
              </Text>
              <Text style={styles.authSub}>
                Track Himalayan artisan parcels, save wishlist items and check out quickly.
              </Text>

              <View style={styles.modeSwitch}>
                <Pressable
                  onPress={() => {
                    setMode('login');
                    setFormError(null);
                  }}
                  style={[styles.modeBtn, mode === 'login' && styles.modeBtnActive]}
                >
                  <Text style={[styles.modeText, mode === 'login' && styles.modeTextActive]}>
                    Sign in
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMode('register');
                    setFormError(null);
                  }}
                  style={[styles.modeBtn, mode === 'register' && styles.modeBtnActive]}
                >
                  <Text style={[styles.modeText, mode === 'register' && styles.modeTextActive]}>
                    Create account
                  </Text>
                </Pressable>
              </View>

              {formError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              ) : null}

              {mode === 'register' ? (
                <View style={styles.field}>
                  <Text style={styles.label}>Full name</Text>
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="e.g. Aarav Thakur"
                    placeholderTextColor={Palette.muted}
                    style={styles.input}
                  />
                </View>
              ) : null}

              <View style={styles.field}>
                <Text style={styles.label}>Email address</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={Palette.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.input}
                />
              </View>

              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Password</Text>
                  <Pressable onPress={() => setShowPassword((v) => !v)}>
                    <Text style={styles.showHide}>{showPassword ? 'Hide' : 'Show'}</Text>
                  </Pressable>
                </View>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder={mode === 'register' ? 'At least 10 chars with letter & number' : 'Password'}
                  placeholderTextColor={Palette.muted}
                  secureTextEntry={!showPassword}
                  style={styles.input}
                />
              </View>

              <Pressable
                onPress={() => void handleSubmit()}
                disabled={login.isPending || register.isPending}
                style={styles.submitBtn}
              >
                {login.isPending || register.isPending ? (
                  <ActivityIndicator size="small" color={Palette.forest} />
                ) : (
                  <Text style={styles.submitText}>
                    {mode === 'login' ? 'Sign In →' : 'Create Account →'}
                  </Text>
                )}
              </Pressable>

              <Pressable onPress={() => void openPortal('/about')} style={styles.infoLink}>
                <Text style={styles.infoLinkText}>Our Story &amp; Provenance Standards →</Text>
              </Pressable>
            </View>
          )}
          <LiveUpdateStatusCard />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Palette.paper,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: TAB_BAR_INSET + Spacing.xl,
  },
  authedWrap: {
    gap: Spacing.md,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Palette.forestBrand,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    ...Shadow.elevated,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FontFamily.serifBold,
    fontSize: 24,
    color: Palette.forest,
  },
  profileMeta: {
    flex: 1,
    gap: 3,
  },
  userName: {
    fontFamily: FontFamily.serifSemi,
    fontSize: 22,
    color: Palette.white,
  },
  userEmail: {
    fontFamily: FontFamily.sans,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.8)',
  },
  verifiedPill: {
    alignSelf: 'flex-start',
    marginTop: 2,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  verifiedText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Palette.goldText,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  quickTile: {
    width: '48.5%',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  quickVal: {
    fontFamily: FontFamily.sansBold,
    fontSize: 18,
  },
  quickLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
  },
  menuCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    overflow: 'hidden',
  },
  menuRow: {
    minHeight: 50,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuLabel: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 14,
    color: Palette.forest,
  },
  menuMeta: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Palette.forestTeal,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginHorizontal: Spacing.md,
  },
  recentWrap: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 20,
    color: Palette.forest,
  },
  wishlistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    padding: Spacing.sm + 2,
    ...Shadow.card,
  },
  wishlistImg: {
    width: 60,
    height: 60,
    borderRadius: Radius.sm,
    backgroundColor: Palette.paperWarm,
  },
  wishlistMeta: {
    flex: 1,
    gap: 2,
  },
  wishlistSeller: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9.5,
    textTransform: 'uppercase',
    color: Palette.forestTeal,
  },
  wishlistTitle: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 13.5,
    color: Palette.forest,
  },
  wishlistPrice: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Palette.forest,
  },
  wishlistActions: {
    alignItems: 'center',
    gap: 6,
  },
  wishlistAddBtn: {
    backgroundColor: Palette.amber,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  wishlistAddText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11.5,
    color: Palette.forest,
  },
  wishlistRemoveText: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 11,
    color: Palette.muted,
  },
  orderMini: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    padding: Spacing.md,
    gap: 4,
  },
  orderMiniTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  orderNum: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13,
    color: Palette.forest,
  },
  orderAmt: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Palette.forestTeal,
  },
  orderMeta: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Palette.muted,
    textTransform: 'capitalize',
  },
  logoutBtn: {
    minHeight: 46,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Palette.danger,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.dangerSoft,
  },
  logoutText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Palette.danger,
  },
  authCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.sand,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadow.card,
  },
  authEyebrow: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.6,
    color: Palette.forestTeal,
  },
  authTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 25,
    color: Palette.forest,
  },
  authSub: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Palette.muted,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: Palette.paper,
    borderRadius: Radius.sm,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeBtnActive: {
    backgroundColor: Palette.forestTeal,
  },
  modeText: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 13,
    color: Palette.muted,
  },
  modeTextActive: {
    color: Palette.white,
  },
  errorBox: {
    backgroundColor: Palette.dangerSoft,
    borderRadius: Radius.sm,
    padding: Spacing.md,
  },
  errorText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 13,
    color: Palette.danger,
  },
  field: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.forest,
  },
  showHide: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Palette.forestTeal,
  },
  input: {
    minHeight: 46,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Palette.sandBorder,
    backgroundColor: Palette.surfaceMuted,
    paddingHorizontal: Spacing.md,
    fontFamily: FontFamily.sans,
    fontSize: 14.5,
    color: Palette.forest,
  },
  submitBtn: {
    minHeight: 48,
    borderRadius: Radius.sm,
    backgroundColor: Palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  submitText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14.5,
    color: Palette.forest,
  },
  infoLink: {
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  infoLinkText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.forestTeal,
  },
});
