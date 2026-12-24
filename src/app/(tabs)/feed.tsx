import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getCommunities } from '@/api/auth';
import { getFeed, getTrendingHashtags, type FeedPage } from '@/api/posts';
import { FeedListSkeleton } from '@/components/skeletons';
import { CreatePostForm } from '@/components/feed/CreatePostForm';
import { PostCard } from '@/components/feed/PostCard';
import { ReportPostModal } from '@/components/feed/ReportPostModal';
import { AskQuestionBottomSheet } from '@/components/qa/AskQuestionBottomSheet';
import { AppFonts, palette, TapTarget } from '@/constants/theme';
import { usePostVerb } from '@/hooks/usePostVerb';
import { useUnreadNotificationCount } from '@/hooks/useUnreadNotificationCount';
import { captionHasHashtag, normalizeHashtagSlug } from '@/lib/hashtags';
import { appendUniqueById, dedupeById, PAGE_SIZE, prependUniqueById } from '@/lib/pagination';
import { feedCacheKey, hashtagsCacheKey, readQueryCache } from '@/lib/queryCache';
import { applyPetBadgeToPosts, subscribePetBadges } from '@/lib/subscribePetBadges';
import { applyFeedCounts, applyPostRowCounts, subscribeYardFeed } from '@/lib/subscribeYardFeed';
import { useAuthStore } from '@/store/useAuthStore';
import type { Community, Post } from '@/types/api';

type TrendingHashtag = {
  name: string;
  usage_count: number;
};

export default function FeedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ hashtag?: string | string[] }>();
  const rawHashtagParam = Array.isArray(params.hashtag) ? params.hashtag[0] : params.hashtag;
  const routeHashtagSlug = normalizeHashtagSlug(rawHashtagParam);

  const activePet = useAuthStore((s) => s.activePet);
  const user = useAuthStore((s) => s.user);
  const cachedFeed = readQueryCache<FeedPage>(feedCacheKey(activePet?.id, routeHashtagSlug));
  const cachedHashtags = readQueryCache<TrendingHashtag[]>(hashtagsCacheKey());
  const [posts, setPosts] = useState<Post[]>(cachedFeed?.posts ?? []);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [trendingHashtags, setTrendingHashtags] = useState<TrendingHashtag[]>(cachedHashtags ?? []);
  const [activeHashtag, setActiveHashtag] = useState<string | null>(routeHashtagSlug);
  const [loading, setLoading] = useState(!(cachedFeed?.posts?.length));
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const pageRef = useRef(1);
  const loadingRef = useRef(true);
  const loadingMoreRef = useRef(false);
  const hasMoreRef = useRef(true);
  const requestSeqRef = useRef(0);
  const communitiesLoadedRef = useRef(false);

  const petName = activePet?.name || user?.name || 'companion';
  const { verb, verbLower } = usePostVerb(activePet);
  const petIdRef = useRef(activePet?.id);
  petIdRef.current = activePet?.id;
  const activeHashtagRef = useRef<string | null>(activeHashtag);
  activeHashtagRef.current = activeHashtag;
  const { count: unreadCount } = useUnreadNotificationCount();

  useEffect(() => {
    setActiveHashtag(routeHashtagSlug);
  }, [routeHashtagSlug]);

  const selectHashtag = useCallback(
    (nextSlug: string | null) => {
      const normalized = normalizeHashtagSlug(nextSlug);
      setActiveHashtag(normalized);
      router.setParams({ hashtag: normalized ?? '' });
    },
    [router],
  );

  const applyHashtags = useCallback((tags: TrendingHashtag[]) => {
    const seen = new Set<string>();
    const unique = tags.filter((tag) => {
      const slug = normalizeHashtagSlug(tag?.name);
      if (!slug || seen.has(slug)) return false;
      seen.add(slug);
      return true;
    });
    setTrendingHashtags(unique);
  }, []);

  const loadTrendingHashtags = useCallback(async () => {
    try {
      const tags = await getTrendingHashtags();
      if (Array.isArray(tags)) applyHashtags(tags);
    } catch {
      // Keep existing strip on transient network error
    }
  }, [applyHashtags]);

  const loadFeed = useCallback(
    async (reset = false) => {
      if (!reset && (loadingRef.current || loadingMoreRef.current || !hasMoreRef.current)) return;
      const seq = reset ? ++requestSeqRef.current : requestSeqRef.current;
      if (reset) {
        loadingRef.current = true;
        loadingMoreRef.current = false;
        const cached = readQueryCache<FeedPage>(feedCacheKey(activePet?.id, activeHashtag));
        if (cached?.posts?.length) {
          setPosts(dedupeById(cached.posts));
          setHasMore(cached.hasMore);
          hasMoreRef.current = cached.hasMore;
          pageRef.current = cached.page || 1;
          setLoading(false);
        } else {
          setLoading(true);
        }
      } else {
        loadingMoreRef.current = true;
        setLoadingMore(true);
      }
      const nextPage = reset ? 1 : pageRef.current + 1;
      try {
        const data = await getFeed(activePet?.id, undefined, {
          page: nextPage,
          limit: PAGE_SIZE,
          hashtag: activeHashtag ?? undefined,
        });
        if (seq !== requestSeqRef.current) return;
        setPosts((prev) => (reset ? dedupeById(data.posts) : appendUniqueById(prev, data.posts)));
        pageRef.current = nextPage;
        hasMoreRef.current = data.hasMore;
        setHasMore(data.hasMore);
      } catch {
        if (seq === requestSeqRef.current && reset) {
          setPosts((prev) => (prev.length > 0 ? prev : []));
        }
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
    [activePet?.id, activeHashtag],
  );

  useEffect(() => {
    void loadTrendingHashtags();
  }, [loadTrendingHashtags]);

  useEffect(() => {
    if (!createOpen || communitiesLoadedRef.current) return;
    communitiesLoadedRef.current = true;
    getCommunities()
      .then((list) => setCommunities(dedupeById(list)))
      .catch(() => {
        communitiesLoadedRef.current = false;
        setCommunities([]);
      });
  }, [createOpen]);

  useEffect(() => {
    void loadFeed(true);
  }, [loadFeed]);

  useEffect(() => {
    const unsubFeed = subscribeYardFeed({
      onPost: (post) => {
        if (
          activeHashtagRef.current &&
          !captionHasHashtag(post.caption, activeHashtagRef.current)
        ) {
          return;
        }
        setPosts((prev) => prependUniqueById(prev, post));
      },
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

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([loadFeed(true), loadTrendingHashtags()]);
    setRefreshing(false);
  }

  function handleCreatedPost(post: Post) {
    void loadTrendingHashtags();
    if (!activeHashtagRef.current || captionHasHashtag(post.caption, activeHashtagRef.current)) {
      setPosts((prev) => prependUniqueById(prev, post));
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={posts}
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
            void loadFeed(false);
          }
        }}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <Ionicons name="paw" size={22} color={palette.amber} />
                <Text style={styles.brand}>furlo</Text>
              </View>
              <View style={styles.headerActions}>
                <Pressable onPress={() => router.push('/(tabs)/notifications')} style={styles.notifBtn}>
                  <View>
                    <Ionicons name="notifications-outline" size={16} color={palette.evergreenSoft} />
                    {unreadCount > 0 ? (
                      <View style={styles.notifBadge}>
                        <Text style={styles.notifBadgeText}>
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.notifBtnLabel}>Alerts</Text>
                </Pressable>
                <Pressable onPress={() => setCreateOpen(true)} style={styles.headerCta}>
                  <Text style={styles.headerCtaLabel}>+ Post {verb}</Text>
                </Pressable>
              </View>
            </View>

            <Pressable style={styles.composer} onPress={() => setCreateOpen(true)}>
              <View style={styles.composerRow}>
                {activePet?.profile_image_url ? (
                  <Image source={{ uri: activePet.profile_image_url }} style={styles.composerAvatar} />
                ) : (
                  <View style={styles.composerAvatarEmpty}>
                    <Ionicons name="paw" size={16} color={palette.amber} />
                  </View>
                )}
                <View style={styles.fakeInput}>
                  <Text style={styles.placeholder}>What's {petName} up to today?</Text>
                </View>
              </View>
              <View style={styles.composerActions}>
                <View style={styles.quick}>
                  <Ionicons name="image-outline" size={18} color={palette.amber} />
                  <Text style={styles.quickLabel}>Photo</Text>
                </View>
                <Pressable style={styles.quick} onPress={() => setAskOpen(true)}>
                  <Ionicons name="help-circle-outline" size={18} color={palette.forest} />
                  <Text style={styles.quickLabel}>Question</Text>
                </Pressable>
                <View style={styles.quick}>
                  <Ionicons name="bulb-outline" size={18} color={palette.brown} />
                  <Text style={styles.quickLabel}>Tip</Text>
                </View>
                <View style={styles.postBark}>
                  <Text style={styles.postBarkLabel}>Post {verb}</Text>
                </View>
              </View>
            </Pressable>

            {trendingHashtags.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.trendingStrip}>
                <View style={styles.trendingLabelWrap}>
                  <Ionicons name="flame" size={14} color={palette.amber} />
                  <Text style={styles.trendingLabel}>TRENDING</Text>
                </View>
                {trendingHashtags.slice(0, 5).map((tag) => {
                  const slug = normalizeHashtagSlug(tag.name);
                  if (!slug) return null;
                  const isActive = activeHashtag === slug;
                  const displayTag = tag.name.startsWith('#') ? tag.name : `#${tag.name}`;
                  return (
                    <Pressable
                      key={slug}
                      onPress={() => selectHashtag(isActive ? null : slug)}
                      style={[styles.tagChip, isActive && styles.tagChipActive]}>
                      <Text style={[styles.tagChipText, isActive && styles.tagChipTextActive]}>
                        {displayTag}
                      </Text>
                      {tag.usage_count > 0 ? (
                        <View style={[styles.tagCountPill, isActive && styles.tagCountPillActive]}>
                          <Text
                            style={[styles.tagCountText, isActive && styles.tagCountTextActive]}>
                            {tag.usage_count}
                          </Text>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            {activeHashtag ? (
              <View style={styles.activeFilterBanner}>
                <View style={styles.activeFilterLeft}>
                  <Ionicons name="pricetag-outline" size={15} color={palette.amber} />
                  <Text style={styles.activeFilterText} numberOfLines={1}>
                    Showing posts tagged{' '}
                    <Text style={styles.activeFilterTag}>#{activeHashtag}</Text>
                  </Text>
                </View>
                <Pressable
                  onPress={() => selectHashtag(null)}
                  hitSlop={8}
                  style={styles.clearFilterBtn}>
                  <Text style={styles.clearFilterLabel}>Clear</Text>
                  <Ionicons name="close" size={14} color={palette.muted} />
                </Pressable>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item: post }) => (
          <PostCard
            post={post}
            onReport={setReportingPostId}
            onPatch={patchPost}
            onPressHashtag={(slug) => selectHashtag(slug)}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <FeedListSkeleton />
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name={activeHashtag ? 'pricetag-outline' : 'paw'}
                  size={32}
                  color={palette.amber}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {activeHashtag
                  ? `No posts with #${activeHashtag} yet`
                  : 'The Yard is quiet right now 🐾'}
              </Text>
              <Text style={styles.emptyBody}>
                {activeHashtag
                  ? `Be the first pet to share a ${verbLower} using #${activeHashtag}, or clear the filter to browse all posts.`
                  : `Be the first pet in your pack to post a ${verbLower}, ask a question, or share a photo!`}
              </Text>
              {activeHashtag ? (
                <View style={styles.emptyActionsRow}>
                  <Pressable
                    onPress={() => selectHashtag(null)}
                    style={StyleSheet.flatten([styles.emptySecondaryCta, { minHeight: TapTarget }])}>
                    <Text style={styles.emptySecondaryLabel}>View All Posts</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setCreateOpen(true)}
                    style={StyleSheet.flatten([styles.emptyCta, { marginTop: 0, minHeight: TapTarget }])}>
                    <Text style={styles.emptyCtaLabel}>+ Post with #{activeHashtag}</Text>
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={() => setCreateOpen(true)}
                  style={StyleSheet.flatten([styles.emptyCta, { minHeight: TapTarget }])}>
                  <Text style={styles.emptyCtaLabel}>+ Post First {verb}</Text>
                </Pressable>
              )}
            </View>
          )
        }
        ListFooterComponent={
          loadingMore || hasMore ? (
            <View style={styles.footer}>
              {loadingMore ? <ActivityIndicator color={palette.amber} /> : null}
            </View>
          ) : null
        }
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
      />

      <Modal visible={createOpen} animationType="slide" onRequestClose={() => setCreateOpen(false)}>
        <SafeAreaView style={styles.safe}>
          <CreatePostForm
            communities={communities}
            onCancel={() => setCreateOpen(false)}
            onSuccess={(post) => {
              handleCreatedPost(post);
              setCreateOpen(false);
            }}
          />
        </SafeAreaView>
      </Modal>

      <ReportPostModal
        postId={reportingPostId}
        visible={!!reportingPostId}
        onClose={() => setReportingPostId(null)}
      />

      <AskQuestionBottomSheet
        visible={askOpen}
        onClose={() => setAskOpen(false)}
        onSuccess={(post) => {
          handleCreatedPost(post);
          setAskOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FDF8F2' },
  scroll: { padding: 16, paddingBottom: 32 },
  headerBlock: { gap: 14, marginBottom: 16 },
  footer: { paddingVertical: 16, alignItems: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brand: { fontFamily: AppFonts.heading, fontSize: 20, color: '#163328' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  notifBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EDE8E1',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  notifBtnLabel: { fontFamily: AppFonts.bodySemi, fontSize: 12, color: palette.evergreenSoft },
  notifBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FEF9F3',
  },
  notifBadgeText: { fontFamily: AppFonts.bodySemi, fontSize: 9, color: '#fff' },
  headerCta: {
    backgroundColor: palette.amber,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  headerCtaLabel: { fontFamily: AppFonts.bodySemi, fontSize: 12, color: '#fff' },
  composer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDE8E1',
    padding: 16,
    gap: 12,
  },
  composerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  composerAvatar: { width: 40, height: 40, borderRadius: 20 },
  composerAvatarEmpty: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.tabTrack,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ede8e1',
  },
  fakeInput: {
    flex: 1,
    backgroundColor: '#FDF8F2',
    borderWidth: 1,
    borderColor: '#ede8e1',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  placeholder: { fontFamily: AppFonts.body, fontSize: 14, color: palette.faded },
  composerActions: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  quick: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  quickLabel: { fontFamily: AppFonts.bodyMedium, fontSize: 13, color: palette.muted },
  postBark: {
    marginLeft: 'auto',
    backgroundColor: palette.amber,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
  },
  postBarkLabel: { fontFamily: AppFonts.headingSemi, fontSize: 13, color: '#fff' },
  trendingStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  trendingLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingRight: 4,
  },
  trendingLabel: {
    fontFamily: AppFonts.headingSemi,
    fontSize: 11,
    color: palette.forest,
    letterSpacing: 0.6,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EDE8E1',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tagChipActive: {
    backgroundColor: palette.amber,
    borderColor: palette.amber,
  },
  tagChipText: {
    fontFamily: AppFonts.bodySemi,
    fontSize: 12,
    color: palette.amber,
  },
  tagChipTextActive: {
    color: '#fff',
  },
  tagCountPill: {
    backgroundColor: '#F8F3ED',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  tagCountPillActive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  tagCountText: {
    fontFamily: AppFonts.bodySemi,
    fontSize: 10,
    color: palette.faded,
  },
  tagCountTextActive: {
    color: '#fff',
  },
  activeFilterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#FEF9F3',
    borderWidth: 1,
    borderColor: '#F2DEC9',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  activeFilterLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activeFilterText: {
    flex: 1,
    fontFamily: AppFonts.body,
    fontSize: 13,
    color: '#163328',
  },
  activeFilterTag: {
    fontFamily: AppFonts.bodySemi,
    color: palette.amber,
  },
  clearFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EDE8E1',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  clearFilterLabel: {
    fontFamily: AppFonts.bodySemi,
    fontSize: 12,
    color: palette.muted,
  },
  loading: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  loadingText: { fontFamily: AppFonts.body, fontSize: 14, color: palette.faded },
  empty: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDE8E1',
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.tabTrack,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: { fontFamily: AppFonts.heading, fontSize: 18, color: '#163328', textAlign: 'center' },
  emptyBody: {
    fontFamily: AppFonts.body,
    fontSize: 14,
    color: palette.muted,
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
  },
  emptySecondaryCta: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EDE8E1',
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySecondaryLabel: {
    fontFamily: AppFonts.headingSemi,
    fontSize: 13,
    color: '#163328',
  },
  emptyCta: {
    marginTop: 8,
    backgroundColor: palette.amber,
    paddingHorizontal: 20,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCtaLabel: { fontFamily: AppFonts.headingSemi, fontSize: 14, color: '#fff' },
  list: { gap: 16 },
});
