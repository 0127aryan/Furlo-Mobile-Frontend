import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppFonts, palette, TapTarget } from '@/constants/theme';
import { hideLoggedOutPrompt, subscribeLoggedOutPrompt } from '@/lib/loggedOutPrompt';
import { useAuthStore } from '@/store/useAuthStore';

export function LoggedOutModal() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);

  useEffect(() => subscribeLoggedOutPrompt(setOpen), []);

  useEffect(() => {
    if (user) hideLoggedOutPrompt();
  }, [user]);

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => undefined}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Logged out</Text>
          <Text style={styles.body}>You are logged out. Please log in again to continue.</Text>
          <Pressable
            onPress={() => {
              hideLoggedOutPrompt();
              router.replace('/join?mode=signin');
            }}
            style={[styles.button, { minHeight: TapTarget }]}>
            <Text style={styles.buttonText}>Log in</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(1,30,20,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: palette.cream,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.cardLine,
    padding: 24,
  },
  title: {
    fontFamily: AppFonts.heading,
    fontSize: 24,
    color: palette.evergreen,
    textAlign: 'center',
  },
  body: {
    marginTop: 8,
    fontFamily: AppFonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: '#424844',
    textAlign: 'center',
  },
  button: {
    marginTop: 20,
    backgroundColor: palette.amber,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontFamily: AppFonts.headingSemi,
    fontSize: 16,
    color: '#fff',
  },
});
