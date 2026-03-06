'use client';

import { useState, useCallback, useEffect } from 'react';
import LoginForm from '@/components/ui/LoginForm';
import GameScene from './game/page';
import { saveAuth, loadAuth, clearAuth, authFetch } from '@/lib/storage';
import type { MeResponse, ApiResponse, PlayerSaveData } from '@/types';

type SessionState =
  | { status: 'loading' }
  | { status: 'unauthenticated' }
  | {
      status: 'authenticated';
      token: string;
      userId: number;
      username: string;
      save: PlayerSaveData | null;
    };

export default function HomePage() {
  const [session, setSession] = useState<SessionState>({ status: 'loading' });

  // ── 启动时检查本地 Token，尝试自动恢复会话 ──
  useEffect(() => {
    const stored = loadAuth();
    if (!stored) {
      setSession({ status: 'unauthenticated' });
      return;
    }

    // 用 token 请求 /api/user/me 验证是否仍有效
    authFetch('/api/user/me', stored.token)
      .then((r) => r.json() as Promise<ApiResponse<MeResponse>>)
      .then((res) => {
        if (res.code === 200 && res.data) {
          setSession({
            status: 'authenticated',
            token: stored.token,
            userId: res.data.user.id,
            username: res.data.user.username,
            save: res.data.save,
          });
        } else {
          // Token 失效，清除
          clearAuth();
          setSession({ status: 'unauthenticated' });
        }
      })
      .catch(() => {
        // 网络错误：仍信任本地 token，进入游戏（离线模式）
        setSession({
          status: 'authenticated',
          token: stored.token,
          userId: stored.userId,
          username: stored.username,
          save: null,
        });
      });
  }, []);

  // ── 登录成功回调 ──
  const handleLoginSuccess = useCallback(
    (
      token: string,
      userId: number,
      username: string,
      save: PlayerSaveData | null,
    ) => {
      saveAuth({ token, userId, username });
      setSession({ status: 'authenticated', token, userId, username, save });
    },
    [],
  );

  // ── 退出登录 ──
  const handleLogout = useCallback(() => {
    clearAuth();
    setSession({ status: 'unauthenticated' });
  }, []);

  // ── 渲染 ──
  if (session.status === 'loading') {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0a0a0f',
          color: '#c8a855',
          fontSize: '1rem',
          letterSpacing: '2px',
        }}
      >
        SEER RPG 载入中...
      </div>
    );
  }

  if (session.status === 'unauthenticated') {
    return <LoginForm onSuccess={handleLoginSuccess} />;
  }

  return (
    <GameScene
      token={session.token}
      userId={session.userId}
      username={session.username}
      initialSave={session.save}
      onLogout={handleLogout}
    />
  );
}
