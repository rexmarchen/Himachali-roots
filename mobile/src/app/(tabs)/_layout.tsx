import { NativeTabs } from 'expo-router/native-tabs';
import { useCart } from '@/hooks/useDearHills';
import { Palette } from '@/theme';

export default function TabsLayout() {
  const cartQuery = useCart();
  const count = cartQuery.data?.cart?.itemCount ?? 0;

  return (
    <NativeTabs
      backgroundColor={Palette.surface}
      indicatorColor="#CCFBF1"
      tintColor={Palette.forestTeal}
      iconColor={{ default: Palette.muted, selected: Palette.forestTeal }}
      labelStyle={{
        default: { color: Palette.muted },
        selected: { color: Palette.forestTeal, fontWeight: '700' },
      }}
      badgeBackgroundColor={Palette.terra}
      badgeTextColor={Palette.white}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="shop">
        <NativeTabs.Trigger.Icon sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }} md="storefront" />
        <NativeTabs.Trigger.Label>Shop</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="search">
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="bag">
        <NativeTabs.Trigger.Icon sf={{ default: 'bag', selected: 'bag.fill' }} md="shopping_bag" />
        <NativeTabs.Trigger.Label>Bag</NativeTabs.Trigger.Label>
        {count > 0 ? (
          <NativeTabs.Trigger.Badge>{count > 99 ? '99+' : String(count)}</NativeTabs.Trigger.Badge>
        ) : null}
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="account">
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md="person" />
        <NativeTabs.Trigger.Label>Account</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
