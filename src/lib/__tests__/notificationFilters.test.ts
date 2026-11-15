import { normalizeNotificationType, notificationMatchesFilter } from '../notificationFilters';

const makeNotif = (type: string, metadata?: Record<string, unknown>) => ({
  id: 'n1',
  type,
  metadata,
  actor_pet_name: '',
  actor_pet_avatar: null,
  entity_id: null,
  entity_type: null,
  created_at: '',
  is_read: false,
});

describe('normalizeNotificationType', () => {
  it('maps "like" → "treat"', () => {
    expect(normalizeNotificationType(makeNotif('like') as any).type).toBe('treat');
  });

  it('maps "comment_reply" → "comment"', () => {
    expect(normalizeNotificationType(makeNotif('comment_reply') as any).type).toBe('comment');
  });

  it('maps "community_announcement" → "pack_announcement"', () => {
    expect(normalizeNotificationType(makeNotif('community_announcement') as any).type).toBe('pack_announcement');
  });

  it('leaves "treat" unchanged', () => {
    expect(normalizeNotificationType(makeNotif('treat') as any).type).toBe('treat');
  });

  it('leaves "follow" unchanged', () => {
    expect(normalizeNotificationType(makeNotif('follow') as any).type).toBe('follow');
  });

  it('metadata.notificationType overrides item type', () => {
    const notif = makeNotif('like', { notificationType: 'custom_type' });
    expect(normalizeNotificationType(notif as any).type).toBe('custom_type');
  });
});

describe('notificationMatchesFilter', () => {
  it('treat matches filter "all"', () => {
    expect(notificationMatchesFilter(makeNotif('treat') as any, 'all')).toBe(true);
  });

  it('treat matches filter "treats"', () => {
    expect(notificationMatchesFilter(makeNotif('treat') as any, 'treats')).toBe(true);
  });

  it('follow does NOT match filter "treats"', () => {
    expect(notificationMatchesFilter(makeNotif('follow') as any, 'treats')).toBe(false);
  });

  it('comment matches filter "comments"', () => {
    expect(notificationMatchesFilter(makeNotif('comment') as any, 'comments')).toBe(true);
  });

  it('treat does NOT match filter "comments"', () => {
    expect(notificationMatchesFilter(makeNotif('treat') as any, 'comments')).toBe(false);
  });

  it('follow matches filter "followers"', () => {
    expect(notificationMatchesFilter(makeNotif('follow') as any, 'followers')).toBe(true);
  });

  it('treat does NOT match filter "followers"', () => {
    expect(notificationMatchesFilter(makeNotif('treat') as any, 'followers')).toBe(false);
  });

  it('best_answer matches filter "qa"', () => {
    expect(notificationMatchesFilter(makeNotif('best_answer') as any, 'qa')).toBe(true);
  });

  it('treat does NOT match filter "qa"', () => {
    expect(notificationMatchesFilter(makeNotif('treat') as any, 'qa')).toBe(false);
  });
});
