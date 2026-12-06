import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect, usePathname, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { followPet, getCommunities, getFollowingPets, getPackMembers, getPetProfile } from '@/api/auth';
import { getFeed, getSavedPosts } from '@/api/posts';
import { CreatePostForm } from '@/components/feed/CreatePostForm';
import { PostCard } from '@/components/feed/PostCard';
import { ReportPostModal } from '@/components/feed/ReportPostModal';
import { ListRowsSkeleton, ProfileSkeleton } from '@/components/skeletons';
import { EditPetProfileModal } from '@/components/profile/EditPetProfileModal';
import { PackMembersModal } from '@/components/profile/PackMembersModal';
import { PetStatusBadges } from '@/components/profile/PetStatusBadges';
import { SendWagButton } from '@/components/social/SendWagButton';
import { AppFonts, palette, TapTarget } from '@/constants/theme';
import { startFollowRealtime } from '@/lib/subscribeFollowEvents';
import {
  applyPetBadgeToPet,
  applyPetBadgeToPosts,
  subscribePetBadges,
} from '@/lib/subscribePetBadges';
import { applyFeedCounts, applyPostRowCounts, subscribeYardFeed } from '@/lib/subscribeYardFeed';
import { appendUniqueById, dedupeById, PAGE_SIZE, prependUniqueById } from '@/lib/pagination';
import { formatPetDateOfBirth } from '@/lib/formatPetDateOfBirth';
import { getPetSpecies, getPostVerb, getPostVerbPlural } from '@/lib/petVerbMap';
import { useAuthStore } from '@/store/useAuthStore';
import { usePetSocialStore } from '@/store/usePetSocialStore';
import type { Community, PackMember, Pet, PetProfileStats, Post } from '@/types/api';

type TabId = 'barks' | 'treats' | 'saved' | 'info';

type Props = {
  petId: string;
};

export function PetProfileView({ petId }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const activePet = useAuthStore((s) => s.activePet);
  const user = useAuthStore((s) => s.user);
  const lastFollowEvent = usePetSocialStore((s) => s.lastEvent);
  const setSocialCounts = usePetSocialStore((s) => s.setCounts);
  const applyFollow = usePetSocialStore((s) => s.applyFollow);
  const markWagged = usePetSocialStore((s) => s.markWagged);
  const [pet, setPet] = useState<Pet | null>(null);
  const liveCounts = usePetSocialStore((s) => s.counts[pet?.id || ''] ?? s.counts[petId]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [stats, setStats] = useState<PetProfileStats>({
    barksCount: 0,
    packMembersCount: 0,
    followingCount: 0,
    treatsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>('barks');
  const [editOpen, setEditOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [listKind, setListKind] = useState<'pack' | 'following' | null>(null);
  const [listMembers, setListMembers] = useState<PackMember[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [hasWagged, setHasWagged] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  const pageRef = useRef(1);
  const loadingMoreRef = useRef(false);
  const hasMoreRef = useRef(true);

  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [savedLoading, setSavedLoading] = useState(false);
  const [savedLoadingMore, setSavedLoadingMore] = useState(false);
  const [hasMoreSavedPosts, setHasMoreSavedPosts] = useState(false);
  const savedPageRef = useRef(1);
  const savedLoadingMoreRef = useRef(false);
  const savedHasMoreRef = useRef(false);
  const savedLoadedRef = useRef(false);
  const didInitialLoadRef = useRef(false);
  const communitiesLoadedRef = useRef(false);

  const isOwner = Boolean(
    (activePet?.id && pet?.id && activePet.id === pet.id) ||
      (user?.id && pet?.owner_id && user.id === pet.owner_id) ||
      (user?.id && pet?.users?.id && user.id === pet.users.id)
  );
  const petIdRef = useRef(activePet?.id);
  petIdRef.current = activePet?.id;
  void router;
  void pathname;

  const load = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(petId);
      const parallelFeedPromise = isUuid
        ? getFeed(activePet?.id, undefined, {
            authorPetId: petId,
            page: 1,
            limit: PAGE_SIZE,
          }).catch(() => null)
        : Promise.resolve(null);

      const [data, preloadedFeed] = await Promise.all([
        getPetProfile(petId, activePet?.id),
        parallelFeedPromise,
      ]);
      setPet(data.pet);
      const feed =
        preloadedFeed ??
        (await getFeed(activePet?.id, undefined, {
          authorPetId: data.pet.id,
          page: 1,
          limit: PAGE_SIZE,
        }).catch(() => ({
          posts: data.posts || [],
          hasMore: false,
          totalCount: data.posts?.length || 0,
        })));
      const uniquePosts = dedupeById(feed.posts);
      setPosts(uniquePosts);
      pageRef.current = 1;
      hasMoreRef.current = feed.hasMore;
      setHasMorePosts(feed.hasMore);
      const nextStats = {
        barksCount: data.stats?.barksCount ?? feed.totalCount ?? uniquePosts.length,
        packMembersCount: data.stats?.packMembersCount ?? 0,
        followingCount: data.stats?.followingCount ?? 0,
        treatsCount: data.stats?.treatsCount ?? 0,
        isFollowing: data.stats?.isFollowing,
      };
      setStats(nextStats);
      if (data.pet?.id) {
        setSocialCounts(data.pet.id, {
          packMembersCount: nextStats.packMembersCount,
          followingCount: nextStats.followingCount,
        });
      }
      if (data.stats?.isFollowing !== undefined) {
        setFollowing(Boolean(data.stats.isFollowing));
      }
      if (data.stats?.hasWagged && data.pet?.id) {
        setHasWagged(true);
        markWagged(data.pet.id);
      } else {
        setHasWagged(false);
      }
    } catch {
      if (!silent) {
        setPet(null);
        setError('Failed to load pet profile');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [petId, activePet?.id, setSocialCounts, markWagged]);

  const loadMorePosts = useCallback(async () => {
    if (!pet?.id || loadingMoreRef.current || !hasMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const nextPage = pageRef.current + 1;
    try {
      const feed = await getFeed(activePet?.id, undefined, {
        authorPetId: pet.id,
        page: nextPage,
        limit: PAGE_SIZE,
      });
      setPosts((prev) => appendUniqueById(prev, feed.posts));
      pageRef.current = nextPage;
      hasMoreRef.current = feed.hasMore;
      setHasMorePosts(feed.hasMore);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [activePet?.id, pet?.id]);

  const loadSaved = useCallback(
    async (silent = false) => {
      if (!silent) setSavedLoading(true);
      try {
        const saved = await getSavedPosts(activePet?.id, { page: 1, limit: PAGE_SIZE });
        setSavedPosts(dedupeById(saved.posts));
        savedPageRef.current = 1;
        savedHasMoreRef.current = saved.hasMore;
        setHasMoreSavedPosts(saved.hasMore);
        savedLoadedRef.current = true;
      } catch {
        if (!silent) setSavedPosts([]);
      } finally {
        if (!silent) setSavedLoading(false);
      }
    },
    [activePet?.id],
  );

  const loadMoreSavedPosts = useCallback(async () => {
    if (savedLoadingMoreRef.current || !savedHasMoreRef.current) return;
    savedLoadingMoreRef.current = true;
    setSavedLoadingMore(true);
    const nextPage = savedPageRef.current + 1;
    try {
      const saved = await getSavedPosts(activePet?.id, { page: nextPage, limit: PAGE_SIZE });
      setSavedPosts((prev) => appendUniqueById(prev, saved.posts));
      savedPageRef.current = nextPage;
      savedHasMoreRef.current = saved.hasMore;
      setHasMoreSavedPosts(saved.hasMore);
    } finally {
      savedLoadingMoreRef.current = false;
      setSavedLoadingMore(false);
    }
  }, [activePet?.id]);

  useEffect(() => {
    savedLoadedRef.current = false;
  }, [petId, activePet?.id]);

  useEffect(() => {
    if (!isOwner && tab === 'saved') {
      setTab('barks');
      return;
    }
    if (isOwner && tab === 'saved' && !savedLoadedRef.current) {
      void loadSaved(false);
    }
  }, [isOwner, tab, loadSaved]);

  useEffect(() => {
    didInitialLoadRef.current = true;
    startFollowRealtime();
    void load();
  }, [load]);

  useEffect(() => {
    const unsubFeed = subscribeYardFeed({
      onCounts: (payload) => {
        setPosts((prev) => applyFeedCounts(prev, payload, petIdRef.current));
        setSavedPosts((prev) => applyFeedCounts(prev, payload, petIdRef.current));
      },
      onPostRow: (row) => {
        setPosts((prev) => applyPostRowCounts(prev, row));
        setSavedPosts((prev) => applyPostRowCounts(prev, row));
      },
      onRemove: (postId) => {
        setPosts((prev) => prev.filter((item) => item.id !== postId));
        setSavedPosts((prev) => prev.filter((item) => item.id !== postId));
      },
    });
    const unsubBadges = subscribePetBadges((payload) => {
      setPet((prev) => applyPetBadgeToPet(prev, payload));
      setPosts((prev) => applyPetBadgeToPosts(prev, payload));
      setSavedPosts((prev) => applyPetBadgeToPosts(prev, payload));
    });
    return () => {
      unsubFeed();
      unsubBadges();
    };
  }, []);

  useEffect(() => {
    if (!isOwner || !createOpen || communitiesLoadedRef.current) return;
    communitiesLoadedRef.current = true;
    getCommunities()
      .then((list) => setCommunities(dedupeById(list)))
      .catch(() => {
        communitiesLoadedRef.current = false;
        setCommunities([]);
      });
  }, [isOwner, createOpen]);

  useFocusEffect(
    useCallback(() => {
      startFollowRealtime();
      if (didInitialLoadRef.current) {
        didInitialLoadRef.current = false;
        return;
      }
      void load(true);
      if (isOwner && savedLoadedRef.current) {
        void loadSaved(true);
      }
    }, [load, isOwner, loadSaved])
  );

  useEffect(() => {
    if (!pet?.id || !activePet?.id || isOwner) {
      setFollowing(false);
      return;
    }
    if (stats.isFollowing !== undefined) return;
    getPackMembers(pet.id)
      .then((data) => {
        setFollowing(data.members.some((member) => member.id === activePet.id));
      })
      .catch(() => {});
  }, [pet?.id, activePet?.id, isOwner, stats.isFollowing]);

  useEffect(() => {
    if (!lastFollowEvent || !pet?.id || !activePet?.id) return;
    if (lastFollowEvent.targetPetId === pet.id && lastFollowEvent.followerPetId === activePet.id) {
      setFollowing(lastFollowEvent.following);
    }
  }, [lastFollowEvent, pet?.id, activePet?.id]);

  async function handleFollow() {
    if (!pet?.id || actionBusy) return;
    if (!activePet?.id) {
      Alert.alert('Follow', 'Please log in with a pet profile to follow.');
      return;
    }

    const prevFollowing = following;
    const prevCount = liveCounts?.packMembersCount ?? stats.packMembersCount;
    setFollowing(!prevFollowing);
    setStats((prev) => ({
      ...prev,
      packMembersCount: prevFollowing ? Math.max(0, prevCount - 1) : prevCount + 1,
    }));
    setActionBusy(true);
    try {
      const data = await followPet(pet.id, activePet.id);
      setFollowing(data.following);
      applyFollow({
        targetPetId: data.targetPetId,
        followerPetId: data.followerPetId,
        following: data.following,
        packMembersCount: data.packMembersCount,
        followingCount: data.followingCount,
      });
      setStats((prev) => ({
        ...prev,
        packMembersCount:
          data.targetPetId === pet.id ? data.packMembersCount : prev.packMembersCount,
        followingCount:
          data.followerPetId === pet.id ? data.followingCount : prev.followingCount,
      }));
    } catch (err) {
      setFollowing(prevFollowing);
      setStats((prev) => ({ ...prev, packMembersCount: prevCount }));
      Alert.alert('Follow', err instanceof Error ? err.message : 'Could not update follow.');
    } finally {
      setActionBusy(false);
    }
  }

  async function openMemberList(kind: 'pack' | 'following') {
    if (!pet?.id) return;
    setListKind(kind);
    setListLoading(true);
    setListMembers([]);
    try {
      const data = kind === 'pack' ? await getPackMembers(pet.id) : await getFollowingPets(pet.id);
      setListMembers(data.members);
      if (kind === 'pack') {
        setStats((prev) => ({ ...prev, packMembersCount: data.count }));
        setSocialCounts(pet.id, { packMembersCount: data.count });
        if (activePet?.id && !isOwner) {
          setFollowing(data.members.some((member) => member.id === activePet.id));
        }
      } else {
        setStats((prev) => ({ ...prev, followingCount: data.count }));
        setSocialCounts(pet.id, { followingCount: data.count });
      }
    } catch {
      setListMembers([]);
    } finally {
      setListLoading(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.skeletonWrap}>
        <ProfileSkeleton />
      </View>
    );
  }

  if (error || !pet) {
    return (
      <View style={styles.centered}>
        <Ionicons name="paw" size={40} color={palette.brown} />
        <Text style={styles.errorTitle}>{error || 'Pet not found'}</Text>
      </View>
    );
  }

  const avatar = pet.profile_image_url || '';
  const tags = Array.from(new Set(pet.personality_tags || []));
  const packMembersCount = liveCounts?.packMembersCount ?? stats.packMembersCount;
  const followingCount = liveCounts?.followingCount ?? stats.followingCount;
  return (
    <>
      <ScrollView
        contentContainerStyle={styles.scroll}
        onScroll={(event) => {
          if (tab !== 'barks' && tab !== 'saved') return;
          const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
          if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 160) {
            if (tab === 'barks') void loadMorePosts();
            else if (tab === 'saved') void loadMoreSavedPosts();
          }
        }}
        scrollEventThrottle={200}>
        <View style={styles.cover} />

        <View style={styles.identity}>
          <View style={styles.avatarRow}>
            <View>
              {avatar ? (
                <Image source={{ uri: avatar }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarEmpty}>
                  <Ionicons name="paw" size={40} color={palette.amber} />
                </View>
              )}
              <View style={styles.verified}>
                <Ionicons name="checkmark" size={14} color="#163328" />
              </View>
            </View>

            {isOwner ? (
              <Pressable onPress={() => setEditOpen(true)} style={styles.editBtn}>
                <Ionicons name="create-outline" size={16} color="#011E14" />
                <Text style={styles.editLabel}>Edit Profile</Text>
              </Pressable>
            ) : null}
          </View>

          {!isOwner ? (
            <View style={styles.actions}>
              <Pressable
                onPress={handleFollow}
                disabled={actionBusy}
                style={[styles.followBtn, following && styles.followingBtn, { minHeight: TapTarget }]}>
                <Ionicons
                  name={following ? 'checkmark' : 'person-add-outline'}
                  size={16}
                  color={following ? '#163328' : '#fff'}
                />
                <Text style={[styles.followLabel, following && styles.followingLabel]}>
                  {following ? 'Following' : 'Follow'}
                </Text>
              </Pressable>
              <SendWagButton
                targetPetId={pet.id}
                targetPetName={pet.name}
                initialWagged={hasWagged}
              />
            </View>
          ) : null}

          {isOwner ? (
            <View style={styles.postBtnRow}>
              <Pressable onPress={() => setCreateOpen(true)} style={styles.postBtn}>
                <Ionicons name="add-circle-outline" size={16} color="#fff" />
                <Text style={styles.postLabel}>Post {getPostVerb(getPetSpecies(pet))}</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.nameRow}>
            <Text style={styles.name}>{pet.name}</Text>
            <View style={styles.breedChip}>
              <Text style={styles.breedChipLabel}>{pet.breed || 'Companion'}</Text>
            </View>
          </View>
          <PetStatusBadges isVerified={pet.is_verified} isFoundingPet={pet.is_founding_pet} />
          <View style={styles.metaRow}>
            {pet.username ? <Text style={styles.meta}>@{pet.username}</Text> : null}
            {pet.city ? (
              <Text style={styles.meta}>
                {pet.username ? ' • ' : ''}
                {pet.city}
              </Text>
            ) : null}
          </View>

          {pet.bio ? <Text style={styles.bio}>{pet.bio}</Text> : null}

          {tags.length > 0 ? (
            <View style={styles.tags}>
              {tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagLabel}>#{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.stats}>
            <Stat value={stats.barksCount} label={`${getPostVerbPlural(getPetSpecies(pet), 2)}`} />
            <View style={styles.statDivider} />
            <Stat
              value={packMembersCount}
              label="Pack Members"
              accent="#163328"
              onPress={() => openMemberList('pack')}
            />
            <View style={styles.statDivider} />
            <Stat
              value={followingCount}
              label="Following"
              onPress={() => openMemberList('following')}
            />
            <View style={styles.statDivider} />
            <Stat value={stats.treatsCount} label="Treats" accent={palette.amber} />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {(isOwner
              ? (['barks', 'treats', 'saved', 'info'] as TabId[])
              : (['barks', 'treats', 'info'] as TabId[])
            ).map((id) => (
              <Pressable key={id} onPress={() => setTab(id)} style={styles.tab}>
                <View style={styles.tabRow}>
                  {id === 'saved' ? (
                    <Ionicons
                      name={tab === 'saved' ? 'bookmark' : 'bookmark-outline'}
                      size={14}
                      color={tab === 'saved' ? '#011E14' : '#727974'}
                    />
                  ) : null}
                  <Text style={[styles.tabLabel, tab === id && styles.tabLabelActive]}>
                    {id === 'barks'
                      ? `${getPostVerbPlural(getPetSpecies(pet), 2)} (${posts.length})`
                      : id === 'treats'
                        ? 'Treats Received'
                        : id === 'saved'
                          ? 'Saved'
                          : 'Paw Print Info'}
                  </Text>
                </View>
                {tab === id ? <View style={styles.tabUnderline} /> : null}
              </Pressable>
            ))}
          </ScrollView>

          {tab === 'info' ? (
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Companion Overview</Text>
              <View style={styles.infoGrid}>
                <InfoCell label="Breed" value={pet.breed || '—'} />
                <InfoCell label="City" value={pet.city || '—'} />
                <InfoCell label="Gender" value={pet.gender || 'Unknown'} />
                <InfoCell
                  label="Date of Birth"
                  value={pet.date_of_birth ? formatPetDateOfBirth(pet.date_of_birth) : '—'}
                />
                {pet.users?.name ? <InfoCell label="Pet Parent" value={pet.users.name} /> : null}
              </View>
            </View>
          ) : tab === 'treats' ? (
            <View style={styles.emptyCard}>
              <Ionicons name="paw" size={32} color={palette.amber} />
              <Text style={styles.emptyTitle}>
                {pet.name} has received {stats.treatsCount} treats!
              </Text>
              <Text style={styles.emptyBody}>
                Keep {getPostVerb(getPetSpecies(pet)).toLowerCase()}ing to collect more treats from the pack.
              </Text>
            </View>
          ) : tab === 'saved' && isOwner ? (
            savedLoading ? (
              <View style={styles.emptyCard}>
                <ListRowsSkeleton count={3} />
              </View>
            ) : savedPosts.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="bookmark-outline" size={32} color={palette.amber} />
                <Text style={styles.emptyTitle}>No saved barks yet</Text>
                <Text style={styles.emptyBody}>
                  Tap the bookmark icon next to the menu on any bark or Q&A question to save it
                  privately here.
                </Text>
              </View>
            ) : (
              <View style={styles.list}>
                {savedPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onReport={setReportingPostId}
                    onPatch={(id, patch) => {
                      setSavedPosts((prev) =>
                        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
                      );
                      setPosts((prev) =>
                        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
                      );
                    }}
                    onSavedChange={(id, saved, snapshot) => {
                      if (!saved) {
                        setSavedPosts((prev) => prev.filter((item) => item.id !== id));
                      } else {
                        setSavedPosts((prev) => prependUniqueById(prev, snapshot));
                      }
                    }}
                  />
                ))}
                {hasMoreSavedPosts ? (
                  <Pressable
                    onPress={() => void loadMoreSavedPosts()}
                    style={{ alignItems: 'center', paddingVertical: 16 }}>
                    {savedLoadingMore ? (
                      <ActivityIndicator color={palette.amber} />
                    ) : (
                      <Text style={styles.emptyBody}>Load more</Text>
                    )}
                  </Pressable>
                ) : null}
              </View>
            )
          ) : posts.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyBody}>
                {pet.name} has not posted any {getPostVerbPlural(getPetSpecies(pet), 2).toLowerCase()} yet 🐾
              </Text>
            </View>
          ) : (
            <View style={styles.list}>
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onReport={setReportingPostId}
                  onPatch={(id, patch) => {
                    setPosts((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
                  }}
                  onSavedChange={(id, saved, snapshot) => {
                    if (!saved) {
                      setSavedPosts((prev) => prev.filter((item) => item.id !== id));
                    } else if (savedLoadedRef.current) {
                      setSavedPosts((prev) => prependUniqueById(prev, snapshot));
                    }
                  }}
                />
              ))}
              {hasMorePosts ? (
                <Pressable onPress={() => void loadMorePosts()} style={{ alignItems: 'center', paddingVertical: 16 }}>
                  {loadingMore ? (
                    <ActivityIndicator color={palette.amber} />
                  ) : (
                    <Text style={styles.emptyBody}>Load more</Text>
                  )}
                </Pressable>
              ) : null}
            </View>
          )}

        </View>
      </ScrollView>

      <ReportPostModal
        postId={reportingPostId}
        visible={!!reportingPostId}
        onClose={() => setReportingPostId(null)}
      />

      <Modal visible={createOpen} animationType="slide" onRequestClose={() => setCreateOpen(false)}>
        <SafeAreaView style={styles.createSafe}>
          <CreatePostForm
            communities={communities}
            onCancel={() => setCreateOpen(false)}
            onSuccess={(post) => {
              setPosts((prev) => {
                const next = prependUniqueById(prev, post);
                if (next.length > prev.length) {
                  setStats((s) => ({ ...s, barksCount: s.barksCount + 1 }));
                }
                return next;
              });
              setCreateOpen(false);
            }}
          />
        </SafeAreaView>
      </Modal>

      <EditPetProfileModal
        visible={editOpen}
        pet={pet}
        onClose={() => setEditOpen(false)}
        onSuccess={(updated) => setPet((prev) => (prev ? { ...prev, ...updated } : updated))}
      />

      <PackMembersModal
        visible={listKind !== null}
        title={
          listKind === 'following'
            ? `${pet.name}'s Following (${followingCount}) 🐾`
            : `${pet.name}'s Pack Members (${packMembersCount}) 🐾`
        }
        emptyText={
          listKind === 'following'
            ? `${pet.name} is not following any pets yet 🐾`
            : 'No pack members yet. Be the first to join the pack! 🐾'
        }
        loadingText={listKind === 'following' ? 'Loading following list...' : 'Loading pack members...'}
        loading={listLoading}
        members={listMembers}
        onClose={() => setListKind(null)}
      />
    </>
  );
}

function Stat({
  value,
  label,
  accent,
  onPress,
}: {
  value: number;
  label: string;
  accent?: string;
  onPress?: () => void;
}) {
  const content = (
    <>
      <Text style={[styles.statValue, accent ? { color: accent } : null]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </>
  );
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.stat, pressed && styles.statPressed]}>
        {content}
      </Pressable>
    );
  }
  return <View style={styles.stat}>{content}</View>;
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoCell}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  skeletonWrap: { flex: 1, padding: 16 },
  loadingText: { fontFamily: AppFonts.body, fontSize: 14, color: '#727974' },
  errorTitle: { fontFamily: AppFonts.heading, fontSize: 18, color: '#011E14', textAlign: 'center' },
  scroll: { paddingBottom: 40 },
  cover: {
    height: 168,
    backgroundColor: '#163328',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  identity: { paddingHorizontal: 16, marginTop: -48 },
  avatarRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 8 },
  avatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 4,
    borderColor: '#FEF9F3',
    backgroundColor: '#fff',
  },
  avatarEmpty: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 4,
    borderColor: '#FEF9F3',
    backgroundColor: palette.tabTrack,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verified: {
    position: 'absolute',
    right: 4,
    bottom: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#C9EAD9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 2,
    borderColor: '#011E14',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 8,
  },
  editLabel: { fontFamily: AppFonts.bodySemi, fontSize: 13, color: '#011E14' },
  postBtnRow: { alignItems: 'flex-end', marginBottom: 12 },
  postBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: palette.amber,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: TapTarget,
  },
  postLabel: { fontFamily: AppFonts.bodySemi, fontSize: 13, color: '#fff' },
  createSafe: { flex: 1, backgroundColor: palette.cream },
  actions: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  followBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#163328',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  followingBtn: { backgroundColor: '#C9EAD9' },
  followLabel: { fontFamily: AppFonts.bodySemi, fontSize: 13, color: '#fff' },
  followingLabel: { color: '#163328' },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 },
  name: { fontFamily: AppFonts.heading, fontSize: 28, color: '#011E14' },
  breedChip: { backgroundColor: '#C9EAD9', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  breedChipLabel: { fontFamily: AppFonts.bodySemi, fontSize: 11, color: '#163328', textTransform: 'uppercase' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  meta: { fontFamily: AppFonts.bodyMedium, fontSize: 14, color: '#424844' },
  bio: { fontFamily: AppFonts.body, fontSize: 15, lineHeight: 22, color: '#1D1B18', marginBottom: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  tag: {
    backgroundColor: '#FFDBC7',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#EDE8E1',
  },
  tagLabel: { fontFamily: AppFonts.bodySemi, fontSize: 13, color: palette.amber },
  stats: {
    backgroundColor: '#F8F3ED',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDE8E1',
    paddingVertical: 16,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 4, borderRadius: 12 },
  statPressed: { backgroundColor: '#f2eae0' },
  statValue: { fontFamily: AppFonts.heading, fontSize: 20, color: '#011E14' },
  statLabel: {
    fontFamily: AppFonts.bodySemi,
    fontSize: 10,
    color: '#727974',
    textTransform: 'uppercase',
    marginTop: 2,
    textAlign: 'center',
  },
  statDivider: { width: 1, height: 28, backgroundColor: '#EDE8E1' },
  tabs: { gap: 20, paddingBottom: 4, marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#EDE8E1' },
  tab: { paddingBottom: 10 },
  tabRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tabLabel: { fontFamily: AppFonts.bodySemi, fontSize: 14, color: '#727974' },
  tabLabelActive: { color: '#011E14' },
  tabUnderline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: palette.amber, borderTopLeftRadius: 99, borderTopRightRadius: 99 },
  infoCard: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#EDE8E1', padding: 16, gap: 12 },
  infoTitle: { fontFamily: AppFonts.heading, fontSize: 16, color: '#011E14' },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  infoCell: { width: '45%', gap: 2 },
  infoLabel: { fontFamily: AppFonts.body, fontSize: 12, color: '#727974' },
  infoValue: { fontFamily: AppFonts.bodySemi, fontSize: 14, color: '#011E14', textTransform: 'capitalize' },
  emptyCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDE8E1',
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontFamily: AppFonts.bodySemi, fontSize: 16, color: '#011E14', textAlign: 'center' },
  emptyBody: { fontFamily: AppFonts.body, fontSize: 14, color: '#727974', textAlign: 'center' },
  list: { gap: 16 },
});
