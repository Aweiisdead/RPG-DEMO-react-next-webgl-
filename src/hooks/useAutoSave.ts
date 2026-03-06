'use client';

import { useEffect, useRef, useCallback } from 'react';
import { authFetch } from '@/lib/storage';
import type { PlayerState } from '@/types';

interface UseAutoSaveOptions {
  /** 防抖延迟（毫秒），默认 2000ms */
  debounceMs?: number;
  /** 是否启用 */
  enabled?: boolean;
}

/**
 * useAutoSave — 监听 PlayerState 变化，防抖后自动写入服务器
 *
 * 策略：
 *  - 玩家移动/状态变化 → 防抖 2s → POST /api/user/state
 *  - 页面卸载 (beforeunload) → 立即同步发送（sendBeacon）
 *  - 若请求失败，静默处理（不弹错误，不影响游戏）
 */
export function useAutoSave(
  player: PlayerState,
  token: string | null,
  options: UseAutoSaveOptions = {},
) {
  const { debounceMs = 2000, enabled = true } = options;

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playerRef = useRef<PlayerState>(player);

  // 始终保持最新值（避免闭包陈旧引用）
  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  /** 实际发送存档到服务器 */
  const doSave = useCallback(async (p: PlayerState, t: string) => {
    const body = JSON.stringify({
      pos_x: p.position.x,
      pos_y: p.position.y,
      hp: p.hp,
      max_hp: p.maxHp,
      mp: p.mp,
      max_mp: p.maxMp,
      level: p.level,
      exp: p.exp,
      inventory_json: JSON.stringify(p.inventory),
      equipment_json: JSON.stringify(p.equipment),
    });

    try {
      await authFetch('/api/user/state', t, { method: 'POST', body });
    } catch {
      // 网络问题静默处理
    }
  }, []);

  /** 防抖存档（每次 player 变化时调用） */
  useEffect(() => {
    if (!enabled || !token) return;

    // 清除上一个定时器
    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      doSave(playerRef.current, token);
    }, debounceMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [player, token, enabled, debounceMs, doSave]);

  /** 页面关闭/刷新时立即存档（sendBeacon 不受页面卸载限制） */
  useEffect(() => {
    if (!enabled || !token) return;

    const handleUnload = () => {
      const p = playerRef.current;
      const body = JSON.stringify({
        pos_x: p.position.x,
        pos_y: p.position.y,
        hp: p.hp,
        max_hp: p.maxHp,
        mp: p.mp,
        max_mp: p.maxMp,
        level: p.level,
        exp: p.exp,
        inventory_json: JSON.stringify(p.inventory),
        equipment_json: JSON.stringify(p.equipment),
      });

      // sendBeacon 专为页面卸载设计，浏览器保证发送
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon(
        `/api/user/state?token=${encodeURIComponent(token)}`,
        blob,
      );
    };

    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [token, enabled]);

  /** 手动立即触发存档（如点击退出时），返回 Promise 可 await */
  const flushSave = useCallback((): Promise<void> => {
    if (!token) return Promise.resolve();
    if (timerRef.current) clearTimeout(timerRef.current);
    return doSave(playerRef.current, token);
  }, [token, doSave]);

  return { flushSave };
}
