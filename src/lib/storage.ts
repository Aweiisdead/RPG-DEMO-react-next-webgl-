/**
 * 客户端 Token 存储工具
 * 统一管理 localStorage 中的认证信息，所有地方只通过这个模块读写
 */

const TOKEN_KEY = 'seer_token';
const USER_KEY = 'seer_user';

export interface StoredAuth {
  token: string;
  userId: number;
  username: string;
}

export function saveAuth(auth: StoredAuth): void {
  localStorage.setItem(TOKEN_KEY, auth.token);
  localStorage.setItem(
    USER_KEY,
    JSON.stringify({ userId: auth.userId, username: auth.username }),
  );
}

export function loadAuth(): StoredAuth | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const raw = localStorage.getItem(USER_KEY);
  if (!token || !raw) return null;
  try {
    const { userId, username } = JSON.parse(raw) as {
      userId: number;
      username: string;
    };
    return { token, userId, username };
  } catch {
    return null;
  }
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/** 带 Authorization 头的 fetch 封装 */
export async function authFetch(
  input: RequestInfo,
  token: string,
  init: RequestInit = {},
): Promise<Response> {
  return fetch(input, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {}),
    },
  });
}
