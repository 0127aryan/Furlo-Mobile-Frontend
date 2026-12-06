import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getSavedPosts } from '@/api/posts';
import { ScreenBackButton } from '@/components/common/ScreenBackButton';
import { PostCard } from '@/components/feed/PostCard';
import { ReportPostModal } from '@/components/feed/ReportPostModal';
import { FeedListSkeleton } from '@/components/skeletons';
import { AppFonts, palette, TapTarget } from '@/constants/theme';
import { appendUniqueById, dedupeById, PAGE_SIZE, prependUniqueById } from '@/lib/pagination';
import { applyPetBadgeToPosts, subscribePetBadges } from '@/lib/subscribePetBadges';
import { applyFeedCounts, applyPostRowCounts, subscribeYardFeed } from '@/lib/subscribeYardFeed';
import { useAuthStore } from '@/store/useAuthStore';
import type { Post } from '@/types/api';

export default function SavedBarksScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const activePet = useAuthStore((s) => s.activePet);

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);

  const pageRef = useRef(1);
  const loadingRef = useRef(true);
  const loadingMoreRef = useRef(false);
  const hasMoreRef = useRef(false);
  const requestSeqRef = useRef(0);
  const petIdRef = useRef(activePet?.id);
  petIdRef.current = activePet?.id;

  const loadSaved = useCallback(
    async (reset = false) => {
      if (!reset && (loadingRef.current || loadingMoreRef.current || !hasMoreRef.current)) return;
      const seq = reset ? ++requestSeqRef.current : requestSeqRef.current;
      if (reset) {
        loadingRef.current = true;
        loadingMoreRef.current = false;
        setLoading(true);
      } else {
        loadingMoreRef.current = true;
        setLoadingMore(true);
      }
      const nextPage = reset ? 1 : pageRef.current + 1;
      try {
        const data = await getSavedPosts(activePet?.id, { page: nextPage, limit: PAGE_SIZE });
        if (seq !== requestSeqRef.current) return;
        setPosts((prev) => (reset ? dedupeById(data.posts) : appendUniqueById(prev, data.posts)));
        pageRef.current = nextPage;
        hasMoreRef.current = data.hasMore;
        setHasMore(data.hasMore);
      } catch {
        if (seq === requestSeqRef.current && reset) setPosts([]);
      } finally {
        if (seq === requestSeqRef.current) {
          if (reset) {
            loadingRef.current = false;
            setLoading(false);
          }
          loadingMoreRef.current = false;
          setLoadingMore(false);
        }
      }
    },
    [activePet?.id],
  );

  useEffect(() => {
    if (!user?.id) return;
    void loadSaved(true);
  }, [loadSaved, user?.id]);

  useEffect(() => {
    const unsubFeed = subscribeYardFeed({
      onCounts: (payload) => {
        setPosts((prev) => applyFeedCounts(prev, payload, petIdRef.current));
      },
      onPostRow: (row) => {
        setPosts((prev) => applyPostRowCounts(prev, row));
      },
      onRemove: (postId) => {
        setPosts((prev) => prev.filter((item) => item.id !== postId));
      },
    });
    const unsubBadges = subscribePetBadges((payload) => {
      setPosts((prev) => applyPetBadgeToPosts(prev, payload));
    });
    return () => {
      unsubFeed();
      unsubBadges();
    };
  }, []);

  const patchPost = useCallback(
    (
      postId: string,
      patch: Partial<Pick<Post, 'like_count' | 'comment_count' | 'hasLiked' | 'hasSaved'>>,
    ) => {
      setPosts((prev) => prev.map((post) => (post.id === postId ? { ...post, ...patch } : post)));
    },
    [],
  );

  const handleSavedChange = useCallback((postId: string, saved: boolean, snapshot: Post) => {
    if (!saved) {
      setPosts((prev) => prev.filter((item) => item.id !== postId));
    } else {
      setPosts((prev) => prependUniqueById(prev, snapshot));
    }
  }, []);

  async function onRefresh() {
    setRefreshing(true);
    await loadSaved(true);
    setRefreshing(false);
  }

  if (isHydrated && !user) {
    return <Redirect href="/join" />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <ScreenBackButton fallbackHref="/(tabs)/profile" />
        <Text style={styles.topTitle}>Saved Barks</Text>
      </View>

      <FlatList
        data={loading ? [] : posts}
        keyExtractor={(post) => post.id}
        contentContainerStyle={styles.scroll}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={7}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.amber} />
        }
        onEndReached={() => {
          if (!loading && posts.length > 0) {
            void loadSaved(false);
          }
        }}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View style={styles.banner}>
            <View style={styles.bannerIcon}>
              <Ionicons name="bookmark" size={20} color={palette.amber} />
            </View>
            <View style={styles.bannerTextWrap}>
              <Text style={styles.bannerTitle}>Saved Barks</Text>
              <Text style={styles.bannerSub}>
                Only you can see the barks, tips, and Q&A questions you have saved.
              </Text>
            </View>
          </View>
        }
        renderItem={({ item: post }) => (
          <PostCard
            post={post}
            onReport={setReportingPostId}
            onPatch={patchPost}
            onSavedChange={handleSavedChange}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <FeedListSkeleton />
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="bookmark-outline" size={32} color={palette.amber} />
              </View>
              <Text style={styles.emptyTitle}>No saved barks yet</Text>
              <Text style={styles.emptyBody}>
                Tap the bookmark icon next to the menu on any bark or Q&A question to save it here
                for later.
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/feed')}
                style={[styles.cta, { minHeight: TapTarget }]}>
                <Text style={styles.ctaLabel}>Explore The Yard</Text>
              </Pressable>
            </View>
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator color={palette.amber} />
            </View>
          ) : !hasMore && posts.length > 0 ? null : null
        }
      />

      <ReportPostModal
        postId={reportingPostId}
        visible={!!reportingPostId}
        onClose={() => setReportingPostId(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FDF8F2' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: palette.cardLine,
  },
  topTitle: { fontFamily: AppFonts.heading, fontSize: 20, color: palette.evergreen },
  scroll: { padding: 16, gap: 16, paddingBottom: 40 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDE8E1',
    padding: 16,
  },
  bannerIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F8F3ED',
    borderWidth: 1,
    borderColor: '#EDE8E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextWrap: { flex: 1, gap: 2 },
  bannerTitle: { fontFamily: AppFonts.heading, fontSize: 17, color: '#163328' },
  bannerSub: { fontFamily: AppFonts.body, fontSize: 12, color: palette.faded, lineHeight: 18 },
  empty: {
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EDE8E1',
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F8F3ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontFamily: AppFonts.heading, fontSize: 18, color: '#163328', textAlign: 'center' },
  emptyBody: {
    fontFamily: AppFonts.body,
    fontSize: 14,
    color: palette.muted,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
  },
  cta: {
    marginTop: 6,
    backgroundColor: palette.amber,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctaLabel: { fontFamily: AppFonts.heading, fontSize: 14, color: '#fff' },
  footerLoader: { paddingVertical: 16, alignItems: 'center' },
});
