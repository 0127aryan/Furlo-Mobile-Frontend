export interface User {
  id: string;
  email: string;
  is_admin: boolean;
  status: string;
  name?: string;
  role?: string;
}

export interface Pet {
  id: string;
  owner_id: string;
  username: string;
  name: string;
  profile_image_url: string;
  breed: string;
  city: string;
  personality_tags: string[];
  pet_type?: string;
  species?: string;
  gender?: string;
  date_of_birth?: string | null;
  bio?: string;
  created_at?: string;
  is_verified?: boolean;
  is_founding_pet?: boolean;
  users?: {
    id: string;
    name?: string;
    email?: string;
  };
}

export interface PetProfileStats {
  barksCount: number;
  packMembersCount: number;
  followingCount: number;
  treatsCount: number;
  isFollowing?: boolean;
  hasWagged?: boolean;
}

export interface PackMember {
  id: string;
  name: string;
  username: string;
  breed: string;
  city?: string;
  profile_image_url?: string;
}

export interface OnboardingData {
  role: 'parent' | 'lover' | null;
  email?: string;
  password?: string;
  parentName?: string;
  termsAccepted?: boolean;
  marketingOptIn?: boolean;
  petName?: string;
  petUsername?: string;
  petType?: string;
  species?: string;
  customPetType?: string;
  breed?: string;
  customBreed?: string;
  city?: string;
  gender?: 'male' | 'female' | 'unknown';
  dateOfBirth?: string;
  bio?: string;
  personalityTags?: string[];
  customPersonalityTags?: string[];
  avatarData?: string;
  packs?: string[];
}

export interface AuthContext {
  user: User | null;
  activePet: Pet | null;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
}

export interface LoginResponse extends AuthContext {
  session?: AuthSession | null;
}

export interface SignupResponse {
  message: string;
  user: unknown;
  session?: AuthSession | null;
  requiresVerification?: boolean;
}

export interface PetAuthor {
  id: string;
  name: string;
  username: string;
  breed?: string;
  city?: string;
  species?: string;
  pet_type?: string;
  profile_image_url: string;
  is_verified?: boolean;
  is_founding_pet?: boolean;
}

export interface AcceptedAnswer {
  id: string;
  content: string;
  created_at: string;
  pets?: {
    id: string;
    name: string;
    username: string;
    profile_image_url: string;
  };
}

export interface Post {
  id: string;
  caption: string;
  post_type: 'regular' | 'question' | 'advice' | 'meme';
  topic_category?: string;
  is_solved?: boolean;
  accepted_answer_id?: string | null;
  accepted_answer?: AcceptedAnswer | null;
  location_city?: string;
  like_count: number;
  comment_count: number;
  hasLiked?: boolean;
  hasSaved?: boolean;
  created_at: string;
  pets?: PetAuthor;
  communities?: {
    id: string;
    name: string;
    slug: string;
  };
  media?: {
    id: string;
    media_url: string;
    display_order: number;
  }[];
}

export type QuestionPost = Post;

export interface TrendingQuestion {
  id: string;
  caption: string;
  like_count: number;
  comment_count: number;
  created_at?: string;
}

export interface HelperPet {
  id: string;
  name: string;
  username: string;
  profile_image_url: string;
  rank: number;
  helpful_count: number;
}

export interface CommentItem {
  id: string;
  content: string;
  created_at: string;
  is_accepted_answer?: boolean;
  like_count?: number;
  pets?: {
    id: string;
    name: string;
    username: string;
    profile_image_url: string;
  };
}

export type QuestionDetail = Post;

export interface CompleteOnboardingBody {
  role?: 'parent' | 'lover';
  parentName: string;
  termsAccepted: true;
  marketingOptIn?: boolean;
  petName: string;
  petUsername?: string;
  petType?: string;
  customPetType?: string;
  breed?: string;
  customBreed?: string;
  city: string;
  gender?: 'male' | 'female' | 'unknown';
  dateOfBirth?: string;
  bio?: string;
  personalityTags?: string[];
  customPersonalityTags?: string[];
  avatarData?: string;
  packs?: string[];
}

export type CommunityStatus = 'pending' | 'approved' | 'rejected';

export interface Community {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  cover_image_url?: string | null;
  logo_image_url?: string | null;
  member_count?: number;
  category?: string | null;
  city?: string | null;
  created_by_pet_id?: string | null;
  can_edit?: boolean;
  status?: CommunityStatus | string | null;
  is_approved?: boolean;
  is_verified?: boolean;
  is_active?: boolean;
  joined?: boolean;
  is_joined?: boolean;
  trending?: boolean;
  is_featured?: boolean;
  sample_members?: {
    id: string;
    name: string;
    username?: string;
    profile_image_url?: string | null;
  }[];
  rules?: string[];
}

export interface CommunityMember {
  id: string;
  name: string;
  username: string;
  breed?: string;
  city?: string;
  profile_image_url?: string | null;
}

export interface CommunityHub {
  community: Community;
  joined: boolean;
  isJoined?: boolean;
  members: CommunityMember[];
  memberCount?: number;
  admins: CommunityMember[];
  posts?: Post[];
  announcement: { title: string; content: string } | null;
  rules: string[];
}

export type PackCategory = string;

export interface WagItem {
  id: string;
  created_at: string;
  message?: string | null;
  sender: {
    id: string;
    name: string;
    username: string;
    breed?: string;
    profile_image_url?: string | null;
  };
}

export interface CreatePostBody {
  petId: string;
  communityId?: string | null;
  caption?: string;
  postType?: 'regular' | 'question' | 'advice' | 'meme';
  topicCategory?: string;
  mediaData?: string[];
}

export type QAFilterTab = 'all' | 'unanswered' | 'solved';

export type NotificationType =
  | 'best_answer'
  | 'treat'
  | 'comment'
  | 'follow'
  | 'pack_announcement'
  | 'system';

export type NotificationCategory = 'all' | 'treats' | 'comments' | 'followers' | 'qa';

export interface NotificationActorPet {
  id: string;
  name: string;
  username: string;
  profile_image_url?: string | null;
  breed?: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  actor_pet_id?: string | null;
  type: NotificationType;
  title: string;
  body: string;
  entity_type?: 'post' | 'comment' | 'community' | 'pet' | null;
  entity_id?: string | null;
  is_read: boolean;
  metadata?: Record<string, unknown>;
  created_at: string;
  pets?: NotificationActorPet;
}

export interface NotificationSettings {
  master_push_enabled: boolean;
  qa_answers_enabled: boolean;
  qa_best_answer_enabled: boolean;
  treats_enabled: boolean;
  comments_enabled: boolean;
  followers_enabled: boolean;
  pack_announcements_enabled: boolean;
  email_digest_enabled: boolean;
  quiet_hours_enabled?: boolean;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
  timezone?: string;
}

export interface NotificationDevicePrefs {
  pushPermissionAsked: boolean;
  pushPermissionDismissed: boolean;
  playSound: boolean;
  hapticFeedback: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}
