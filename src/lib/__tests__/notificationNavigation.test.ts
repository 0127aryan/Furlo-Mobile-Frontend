import {
  parseNotificationData,
  buildNotificationPath,
  navigateFromNotification,
} from '../notificationNavigation';

describe('parseNotificationData', () => {
  it('returns {} for undefined', () => {
    expect(parseNotificationData(undefined)).toEqual({});
  });

  it('returns all fields undefined for {}', () => {
    const result = parseNotificationData({});
    expect(result.entityType).toBeUndefined();
    expect(result.entityId).toBeUndefined();
    expect(result.linkUrl).toBeUndefined();
    expect(result.actorPetId).toBeUndefined();
    expect(result.type).toBeUndefined();
    expect(result.notificationId).toBeUndefined();
  });

  it('parses entityType and entityId correctly', () => {
    const result = parseNotificationData({ entityType: 'post', entityId: 'abc123' });
    expect(result.entityType).toBe('post');
    expect(result.entityId).toBe('abc123');
  });

  it('strips blank fields (whitespace-only → undefined)', () => {
    const result = parseNotificationData({ entityType: '  ', entityId: '' });
    expect(result.entityType).toBeUndefined();
    expect(result.entityId).toBeUndefined();
  });

  it('returns linkUrl undefined for non-string value 42', () => {
    const result = parseNotificationData({ linkUrl: 42 });
    expect(result.linkUrl).toBeUndefined();
  });
});

describe('buildNotificationPath', () => {
  it('returns linkUrl when it starts with /', () => {
    expect(buildNotificationPath({ linkUrl: '/feed' })).toBe('/feed');
  });

  it('ignores non-/ prefixed linkUrl (external URL)', () => {
    expect(buildNotificationPath({ linkUrl: 'https://external.com' })).toBe('/(tabs)/notifications');
  });

  it('builds /qa/:entityId for entityType=post', () => {
    expect(buildNotificationPath({ entityType: 'post', entityId: 'abc' })).toBe('/qa/abc');
  });

  it('builds /pet/:entityId for entityType=pet', () => {
    expect(buildNotificationPath({ entityType: 'pet', entityId: 'xyz' })).toBe('/pet/xyz');
  });

  it('builds /pet/:actorPetId when only actorPetId provided', () => {
    expect(buildNotificationPath({ actorPetId: 'fluffy' })).toBe('/pet/fluffy');
  });

  it('returns default notifications path for empty data', () => {
    expect(buildNotificationPath({})).toBe('/(tabs)/notifications');
  });
});

describe('navigateFromNotification', () => {
  it('calls router.push with the correct path', () => {
    const mockRouter = { push: jest.fn() };
    navigateFromNotification({ entityType: 'post', entityId: 'abc' }, mockRouter as any);
    expect(mockRouter.push).toHaveBeenCalledWith('/qa/abc');
  });

  it('calls router.push with notifications fallback for empty data', () => {
    const mockRouter = { push: jest.fn() };
    navigateFromNotification({}, mockRouter as any);
    expect(mockRouter.push).toHaveBeenCalledWith('/(tabs)/notifications');
  });
});
