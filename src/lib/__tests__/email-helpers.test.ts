import { getWebmailInfo } from '../email-helpers';

describe('getWebmailInfo', () => {
  // Gmail
  describe('Gmail', () => {
    it('recognizes user@gmail.com', () => {
      const r = getWebmailInfo('user@gmail.com');
      expect(r.providerName).toBe('Gmail');
      expect(r.webmailUrl).toBe('https://mail.google.com');
      expect(r.isKnownProvider).toBe(true);
    });

    it('recognizes user@googlemail.com', () => {
      const r = getWebmailInfo('user@googlemail.com');
      expect(r.providerName).toBe('Gmail');
      expect(r.isKnownProvider).toBe(true);
    });

    it('is case-insensitive on domain: USER@GMAIL.COM', () => {
      const r = getWebmailInfo('USER@GMAIL.COM');
      expect(r.providerName).toBe('Gmail');
      expect(r.isKnownProvider).toBe(true);
    });
  });

  // Outlook
  describe('Outlook', () => {
    for (const domain of ['outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'passport.com']) {
      it(`recognizes user@${domain}`, () => {
        const r = getWebmailInfo(`user@${domain}`);
        expect(r.providerName).toBe('Outlook');
        expect(r.webmailUrl).toBe('https://outlook.live.com');
        expect(r.isKnownProvider).toBe(true);
      });
    }
  });

  // Yahoo
  describe('Yahoo Mail', () => {
    for (const domain of ['yahoo.com', 'ymail.com', 'yahoo.co.uk', 'yahoo.in']) {
      it(`recognizes user@${domain}`, () => {
        const r = getWebmailInfo(`user@${domain}`);
        expect(r.providerName).toBe('Yahoo Mail');
        expect(r.webmailUrl).toBe('https://mail.yahoo.com');
        expect(r.isKnownProvider).toBe(true);
      });
    }
  });

  // iCloud
  describe('iCloud Mail', () => {
    for (const domain of ['icloud.com', 'me.com', 'mac.com']) {
      it(`recognizes user@${domain}`, () => {
        const r = getWebmailInfo(`user@${domain}`);
        expect(r.providerName).toBe('iCloud Mail');
        expect(r.isKnownProvider).toBe(true);
      });
    }
  });

  // ProtonMail
  describe('ProtonMail', () => {
    for (const domain of ['proton.me', 'protonmail.com', 'pm.me']) {
      it(`recognizes user@${domain}`, () => {
        const r = getWebmailInfo(`user@${domain}`);
        expect(r.providerName).toBe('ProtonMail');
        expect(r.webmailUrl).toBe('https://mail.proton.me');
        expect(r.isKnownProvider).toBe(true);
      });
    }
  });

  // Zoho
  describe('Zoho Mail', () => {
    for (const domain of ['zohomail.com', 'zoho.com']) {
      it(`recognizes user@${domain}`, () => {
        const r = getWebmailInfo(`user@${domain}`);
        expect(r.providerName).toBe('Zoho Mail');
        expect(r.isKnownProvider).toBe(true);
      });
    }
  });

  // Unknown domain
  describe('Unknown provider', () => {
    it('returns isKnownProvider=false for unknown domain user@company.io', () => {
      const r = getWebmailInfo('user@company.io');
      expect(r.isKnownProvider).toBe(false);
      expect(r.webmailUrl).toBe('https://mail.company.io');
    });
  });

  // Invalid/empty
  describe('Invalid emails', () => {
    it('returns Email App for notanemail (no @)', () => {
      const r = getWebmailInfo('notanemail');
      expect(r.providerName).toBe('Email App');
      expect(r.isKnownProvider).toBe(false);
    });

    it('returns Email App for empty string', () => {
      const r = getWebmailInfo('');
      expect(r.providerName).toBe('Email App');
    });

    it('returns Email App for user@ (empty domain)', () => {
      const r = getWebmailInfo('user@');
      expect(r.providerName).toBe('Email App');
    });
  });

  // mailtoUrl always equals mailto:${input}
  describe('mailtoUrl', () => {
    it('always equals mailto:${input} for gmail', () => {
      const email = 'test@gmail.com';
      expect(getWebmailInfo(email).mailtoUrl).toBe(`mailto:${email}`);
    });

    it('always equals mailto:${input} for unknown provider', () => {
      const email = 'test@company.io';
      expect(getWebmailInfo(email).mailtoUrl).toBe(`mailto:${email}`);
    });

    it('always equals mailto:${input} for no-at-sign input', () => {
      const email = 'notanemail';
      expect(getWebmailInfo(email).mailtoUrl).toBe(`mailto:${email}`);
    });
  });
});
