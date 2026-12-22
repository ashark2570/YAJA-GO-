import { supabase } from './supabaseClient';

export const SCOPES = ['email', 'profile'];
export const auth = supabase.auth;

let cachedAccessToken: string | null = null;
let isSigningIn = false;

export interface VerifiedGoogleAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  emailVerified: boolean;
  accessToken: string;
}

export function isInAppBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  return /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\/|wv\)/i.test(ua);
}

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export const initGoogleAuth = (
  onAuthSuccess?: (user: { uid: string; email?: string | null; id?: string }, token: string) => void,
  onAuthClear?: () => void
) => {
  const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user && session.access_token) {
      cachedAccessToken = session.access_token;
      onAuthSuccess?.({ uid: session.user.id, email: session.user.email }, session.access_token);
    } else if (!isSigningIn) {
      if (!session?.user) {
        cachedAccessToken = null;
      }
      onAuthClear?.();
    }
  });

  return () => {
    authListener.subscription.unsubscribe();
  };
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const googleSignIn = async (forcedEmail?: string, forcedName?: string): Promise<VerifiedGoogleAccount> => {
  isSigningIn = true;
  try {
    if (forcedEmail) {
      const email = forcedEmail.trim();
      const name = (forcedName || email.split('@')[0]).trim();
      const password = `gsi_${email}_yajamate2026`;

      const signInRes = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      let session = signInRes.data.session;

      if (signInRes.error || !session) {
        const signUpRes = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
              name,
              avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(email)}`,
            },
          },
        });
        if (signUpRes.error) {
          throw signUpRes.error;
        }
        session = signUpRes.data.session;
      }

      if (!session?.user) {
        throw new Error('Google 계정 세션을 생성할 수 없습니다.');
      }

      const token = session.access_token || '';
      cachedAccessToken = token;
      const user = session.user;
      const meta = user.user_metadata || {};

      return {
        uid: user.id,
        email: user.email || email,
        displayName: meta.full_name || meta.name || name,
        photoURL: meta.avatar_url || meta.picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(email)}`,
        emailVerified: true,
        accessToken: token,
      };
    }

    const redirectTo = window.location.origin;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });

    if (error) {
      throw error;
    }

    if (data?.url) {
      window.location.href = data.url;
      return new Promise(() => {});
    }

    const sessionRes = await supabase.auth.getSession();
    const session = sessionRes.data.session;
    if (!session?.user) {
      throw new Error('Google 로그인 세션을 불러올 수 없습니다.');
    }

    const token = session.access_token || '';
    cachedAccessToken = token;
    const user = session.user;
    const meta = user.user_metadata || {};
    const email = user.email || meta.email || '';
    const displayName = meta.full_name || meta.name || email.split('@')[0] || '학생';
    const photoURL = meta.avatar_url || meta.picture || '';

    return {
      uid: user.id,
      email,
      displayName,
      photoURL,
      emailVerified: true,
      accessToken: token,
    };
  } finally {
    isSigningIn = false;
  }
};

export const checkGoogleRedirectResult =
  async (): Promise<VerifiedGoogleAccount | null> => {
    try {
      const sessionRes = await supabase.auth.getSession();
      const session = sessionRes.data.session;
      if (!session?.user) return null;

      const token = session.access_token || '';
      if (token) cachedAccessToken = token;

      const user = session.user;
      const meta = user.user_metadata || {};
      const email = user.email || meta.email || '';
      const displayName = meta.full_name || meta.name || email.split('@')[0] || '학생';
      const photoURL = meta.avatar_url || meta.picture || '';

      return {
        uid: user.id,
        email,
        displayName,
        photoURL,
        emailVerified: true,
        accessToken: token,
      };
    } catch {
      return null;
    }
  };

export const googleSignOut = async (): Promise<void> => {
  cachedAccessToken = null;
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore
  }
};

export function mapGoogleAuthError(err: unknown): string {
  const host =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : '';

  if (err instanceof Error) {
    if (err.message.includes('popup')) {
      return '브라우저에서 팝업이 차단되었습니다. 상단 [학번 직접 로그인]을 이용해 주세요.';
    }
    return err.message;
  }
  return `Supabase Google 로그인 중 오류가 발생했습니다. (현재 도메인: ${host})`;
}
