import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenBackButton } from '@/components/common/ScreenBackButton';
import { PetProfileView } from '@/components/profile/PetProfileView';
import { ProfileMenuSheet } from '@/components/profile/ProfileMenuSheet';
import { AppFonts, palette, TapTarget } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';

export default function ProfileScreen() {
  const router = useRouter();
  const activePet = useAuthStore((s) => s.activePet);
  const user = useAuthStore((s) => s.user);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <ScreenBackButton />
          <Text style={styles.topTitle}>My Paw Print</Text>
        </View>
        <Pressable
          onPress={() => setMenuOpen(true)}
          hitSlop={8}
          style={[styles.menuBtn, { minHeight: TapTarget, minWidth: TapTarget }]}>
          <Ionicons name="menu" size={24} color={palette.evergreen} />
        </Pressable>
      </View>

      {!activePet?.id ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No Paw Print yet</Text>
          <Text style={styles.emptyBody}>Finish onboarding to see your profile here.</Text>
          {user ? (
            <Pressable
              onPress={() => router.push('/saved')}
              style={[styles.savedBtn, { minHeight: TapTarget }]}>
              <Ionicons name="bookmark-outline" size={18} color={palette.amber} />
              <Text style={styles.savedBtnLabel}>View Saved Barks</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <PetProfileView petId={activePet.id} />
      )}

      <ProfileMenuSheet visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FEF9F3' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: palette.cardLine,
  },
  topBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
  topTitle: { fontFamily: AppFonts.heading, fontSize: 20, color: palette.evergreen },
  menuBtn: { alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  emptyTitle: { fontFamily: AppFonts.heading, fontSize: 20, color: '#011E14' },
  emptyBody: { fontFamily: AppFonts.body, fontSize: 14, color: palette.muted, textAlign: 'center' },
  savedBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: palette.cardLine,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  savedBtnLabel: { fontFamily: AppFonts.bodySemi, fontSize: 13, color: '#163328' },
});
