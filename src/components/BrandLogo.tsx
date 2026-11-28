import { Image, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { AppFonts, palette } from '@/constants/theme';

type BrandLogoProps = {
  size?: number;
  showWordmark?: boolean;
  style?: StyleProp<ViewStyle>;
  wordmarkStyle?: StyleProp<TextStyle>;
};

/**
 * Official Furlo paw-print mark (+ optional wordmark).
 */
export function BrandLogo({ size = 32, showWordmark = true, style, wordmarkStyle }: BrandLogoProps) {
  return (
    <View style={[styles.row, style]}>
      <Image
        source={require('../../assets/images/brand-mark.png')}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        accessibilityLabel="Furlo"
      />
      {showWordmark ? (
        <Text style={[styles.wordmark, { fontSize: Math.max(18, Math.round(size * 0.72)) }, wordmarkStyle]}>
          furlo
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordmark: {
    fontFamily: AppFonts.heading,
    color: palette.evergreenSoft,
    letterSpacing: -0.3,
    textTransform: 'lowercase',
  },
});