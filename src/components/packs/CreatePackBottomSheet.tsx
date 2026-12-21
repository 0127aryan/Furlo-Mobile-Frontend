import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { createCommunity, updateCommunity } from '@/api/communities';
import { AppFonts, palette, TapTarget } from '@/constants/theme';
import { compressImage } from '@/lib/compressImage';
import { extraPackRules, MAX_EXTRA_PACK_RULES, MAX_PACK_RULE_LENGTH, DEFAULT_PACK_RULES } from '@/lib/communityStatus';
import { packProfilePicUrl } from '@/lib/packImages';
import { useAuthStore } from '@/store/useAuthStore';
import type { Community } from '@/types/api';

const CATEGORY_OPTIONS = [
  'Dog Breeds',
  'Local Meetups',
  'Nutrition & Diet',
  'Puppy Training',
  'Senior Dogs',
  'Special Care',
  'General Play',
  'Other',
];

type Props = {
  visible: boolean;
  onClose: () => void;
  onCreated: (community: Community) => void;
  pack?: {
    id: string;
    name: string;
    description?: string | null;
    category?: string | null;
    city?: string | null;
    cover_image_url?: string | null;
    logo_image_url?: string | null;
    rules?: string[] | null;
  } | null;
};

export function CreatePackBottomSheet({ visible, onClose, onCreated, pack }: Props) {
  const activePet = useAuthStore((s) => s.activePet);
  const isEdit = Boolean(pack?.id);
  const [coverData, setCoverData] = useState<string | null>(null);
  const [logoData, setLogoData] = useState<string | null>(null);
  const [coverChanged, setCoverChanged] = useState(false);
  const [logoChanged, setLogoChanged] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORY_OPTIONS[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [city, setCity] = useState('');
  const [description, setDescription] = useState('');
  const [extraRules, setExtraRules] = useState<string[]>([]);
  const [ruleDraft, setRuleDraft] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (pack) {
      const known = CATEGORY_OPTIONS.includes(pack.category || '');
      setCoverData(pack.cover_image_url || null);
      setLogoData(packProfilePicUrl(pack));
      setCoverChanged(false);
      setLogoChanged(false);
      setName(pack.name || '');
      setCategory(known ? pack.category || CATEGORY_OPTIONS[0] : pack.category ? 'Other' : CATEGORY_OPTIONS[0]);
      setCustomCategory(known ? '' : pack.category || '');
      setCity(pack.city || '');
      setDescription(pack.description || '');
      setExtraRules(extraPackRules(pack.rules));
      setRuleDraft('');
      return;
    }
    setCoverData(null);
    setLogoData(null);
    setCoverChanged(false);
    setLogoChanged(false);
    setName('');
    setCategory(CATEGORY_OPTIONS[0]);
    setCustomCategory('');
    setCity('');
    setDescription('');
    setExtraRules([]);
    setRuleDraft('');
  }, [visible, pack]);

  function addExtraRule() {
    const next = extraPackRules([...extraRules, ruleDraft]);
    if (next.length === extraRules.length) {
      if (ruleDraft.trim()) Alert.alert('Rules', 'That rule is already listed.');
      return;
    }
    if (extraRules.length >= MAX_EXTRA_PACK_RULES) {
      Alert.alert('Rules', `A pack can have at most ${MAX_EXTRA_PACK_RULES} extra rules.`);
      return;
    }
    setExtraRules(next);
    setRuleDraft('');
  }

  async function pickImage(kind: 'cover' | 'logo') {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    if (result.canceled || !result.assets[0]?.uri) return;
    try {
      const compressed = await compressImage(result.assets[0].uri, kind === 'logo' ? 800 : 1400, 0.8);
      if (kind === 'logo') {
        setLogoData(compressed);
        setLogoChanged(true);
      } else {
        setCoverData(compressed);
        setCoverChanged(true);
      }
    } catch {
      Alert.alert('Photo', 'Could not process that image.');
    }
  }

  async function submit() {
    if (!isEdit && !activePet?.id) {
      Alert.alert('Pack', 'Finish setting up a Paw Print before creating a pack.');
      return;
    }
    if (name.trim().length < 2) {
      Alert.alert('Pack', 'Give your pack a name.');
      return;
    }
    if (category === 'Other' && !customCategory.trim()) {
      Alert.alert('Category', 'Please enter your custom category name.');
      return;
    }
    setSaving(true);
    try {
      const finalCategory = category === 'Other' ? customCategory.trim() : category;
      const payload = {
        name: name.trim(),
        category: finalCategory,
        city: city.trim() || undefined,
        description: description.trim(),
        coverData: (!isEdit || coverChanged) && coverData?.startsWith('data:') ? coverData : undefined,
        logoData: (!isEdit || logoChanged) && logoData?.startsWith('data:') ? logoData : undefined,
        rules: extraPackRules(extraRules),
      };
      const data = isEdit
        ? await updateCommunity(pack!.id, payload)
        : await createCommunity({ ...payload, petId: activePet!.id });
      onClose();
      Alert.alert(
        isEdit ? 'Pack updated' : 'Pack created',
        isEdit
          ? `Pack "${data.community?.name || name.trim()}" updated.`
          : `Pack "${data.community?.name || name.trim()}" created! Submitted for Super Admin approval & verification. 🐾`,
        [{ text: 'OK', onPress: () => onCreated(data.community) }],
      );
    } catch (err) {
      Alert.alert('Pack', err instanceof Error ? err.message : 'Could not create that pack.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>{isEdit ? 'Edit Pack' : 'Create a Pack 🐾'}</Text>
          <Text style={styles.sub}>
            {isEdit ? 'Update the banner, profile pic, and pack details.' : 'Gather your people. Name it, tag it, invite the yard.'}
          </Text>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <Pressable onPress={() => pickImage('cover')} style={styles.coverBox}>
              {coverData ? (
                <Image source={{ uri: coverData }} style={styles.coverImg} contentFit="contain" />
              ) : (
                <View style={styles.coverEmpty}>
                  <Ionicons name="image-outline" size={28} color={palette.amber} />
                  <Text style={styles.coverHint}>Tap to upload a cover photo</Text>
                </View>
              )}
            </Pressable>

            <Pressable onPress={() => pickImage('logo')} style={styles.logoRow}>
              <View style={styles.logoBox}>
                {logoData ? (
                  <Image source={{ uri: logoData }} style={styles.logoImg} contentFit="cover" />
                ) : (
                  <Ionicons name="camera-outline" size={24} color={palette.amber} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.logoTitle}>Profile pic</Text>
                <Text style={styles.logoHint}>Used as the circle in My Joined Packs. A square logo works best.</Text>
              </View>
            </Pressable>

            <Text style={styles.label}>Pack name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Weekend Warriors"
              placeholderTextColor={palette.faded}
              style={styles.input}
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.chips}>
              {CATEGORY_OPTIONS.map((item) => {
                const on = category === item;
                return (
                  <Pressable
                    key={item}
                    onPress={() => setCategory(item)}
                    style={[styles.chip, on && styles.chipOn]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{item}</Text>
                  </Pressable>
                );
              })}
            </View>
            {category === 'Other' ? (
              <TextInput
                value={customCategory}
                onChangeText={setCustomCategory}
                placeholder="Type custom category (e.g. Agility, Rescue)..."
                placeholderTextColor={palette.faded}
                style={[styles.input, { marginTop: 6 }]}
              />
            ) : null}

            <Text style={styles.label}>City / location (optional)</Text>
            <TextInput
              value={city}
              onChangeText={setCity}
              placeholder="e.g. Bengaluru, KA"
              placeholderTextColor={palette.faded}
              style={styles.input}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              value={description}
              onChangeText={(text) => setDescription(text.slice(0, 300))}
              placeholder="Tell others what this pack is all about..."
              placeholderTextColor={palette.faded}
              style={[styles.input, styles.area]}
              multiline
            />
            <Text style={styles.counter}>{description.length}/300</Text>

            <Text style={styles.label}>Pack rules</Text>
            {DEFAULT_PACK_RULES.map((rule, index) => (
              <Text key={rule} style={styles.ruleLine}>
                {index + 1}. {rule}
              </Text>
            ))}
            <Text style={styles.logoHint}>These Furlo rules stay on every pack. Add extra rules for this community if you want.</Text>
            {extraRules.map((rule) => (
              <View key={rule} style={styles.extraRuleRow}>
                <Text style={styles.extraRuleText}>{rule}</Text>
                <Pressable onPress={() => setExtraRules((prev) => prev.filter((item) => item !== rule))}>
                  <Text style={styles.removeRule}>Remove</Text>
                </Pressable>
              </View>
            ))}
            <View style={styles.ruleAddRow}>
              <TextInput
                value={ruleDraft}
                onChangeText={(text) => setRuleDraft(text.slice(0, MAX_PACK_RULE_LENGTH))}
                placeholder="Add an extra pack rule"
                placeholderTextColor={palette.faded}
                style={[styles.input, { flex: 1 }]}
              />
              <Pressable onPress={addExtraRule} style={styles.addRuleBtn}>
                <Text style={styles.addRuleText}>Add</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={submit}
              disabled={saving}
              style={[styles.submit, { minHeight: TapTarget }, saving && { opacity: 0.7 }]}>
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitText}>{isEdit ? 'Save Changes' : 'Create Pack 🐾'}</Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(1,30,20,0.45)' },
  sheet: {
    backgroundColor: palette.cream,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '92%',
    paddingBottom: 24,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 99,
    backgroundColor: palette.cardLine,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  title: { fontFamily: AppFonts.heading, fontSize: 24, color: palette.evergreen, paddingHorizontal: 20 },
  sub: { fontFamily: AppFonts.body, fontSize: 14, color: palette.evergreenSoft, paddingHorizontal: 20, marginTop: 4, marginBottom: 12 },
  body: { paddingHorizontal: 20, paddingBottom: 32, gap: 8 },
  coverBox: {
    aspectRatio: 21 / 9,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: palette.amber,
    backgroundColor: '#163328',
  },
  coverImg: { width: '100%', height: '100%' },
  coverEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#fff' },
  coverHint: { fontFamily: AppFonts.bodySemi, fontSize: 13, color: palette.amber },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: palette.amber,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: { width: '100%', height: '100%' },
  logoTitle: { fontFamily: AppFonts.bodySemi, fontSize: 14, color: palette.evergreen },
  logoHint: { fontFamily: AppFonts.body, fontSize: 12, color: palette.faded, marginTop: 2, lineHeight: 16 },
  label: { fontFamily: AppFonts.bodySemi, fontSize: 12, color: palette.evergreenSoft, marginTop: 8, textTransform: 'uppercase' },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: palette.cardLine,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: AppFonts.body,
    fontSize: 15,
    color: palette.evergreen,
  },
  area: { minHeight: 96, textAlignVertical: 'top' },
  counter: { alignSelf: 'flex-end', fontFamily: AppFonts.body, fontSize: 12, color: palette.faded },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: palette.cardLine,
  },
  chipOn: { backgroundColor: palette.sage, borderColor: palette.sage },
  chipText: { fontFamily: AppFonts.bodySemi, fontSize: 13, color: palette.evergreenSoft },
  chipTextOn: { color: palette.evergreen },
  submit: {
    marginTop: 8,
    backgroundColor: palette.amber,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { fontFamily: AppFonts.headingSemi, fontSize: 16, color: '#fff' },
  ruleLine: { fontFamily: AppFonts.body, fontSize: 13, color: palette.evergreen, lineHeight: 18 },
  extraRuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: palette.cardLine,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  extraRuleText: { flex: 1, fontFamily: AppFonts.body, fontSize: 13, color: palette.evergreen },
  removeRule: { fontFamily: AppFonts.bodySemi, fontSize: 12, color: '#DC2626' },
  ruleAddRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addRuleBtn: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: palette.cardLine,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  addRuleText: { fontFamily: AppFonts.bodySemi, fontSize: 13, color: palette.evergreen },
});
