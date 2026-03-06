'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import GameHUD from '@/components/ui/GameHUD';
import type { PlayerState, PlayerSaveData } from '@/types';
import { TILE_SIZE } from '@/lib/game/tiles';
import { useAutoSave } from '@/hooks/useAutoSave';
import { SPAWN_TILE_X, SPAWN_TILE_Y } from '@/lib/game/mapData';

// WebGL画布仅在客户端渲染
const GameCanvas = dynamic(() => import('@/components/game/GameCanvas'), {
  ssr: false,
});

interface GameSceneProps {
  token: string;
  userId: number;
  username: string;
  initialSave: PlayerSaveData | null;
  onLogout: () => void;
}

/** 将数据库存档转为 PlayerState */
function saveToPlayerState(
  save: PlayerSaveData | null,
  userId: number,
  username: string,
): PlayerState {
  if (!save) {
    // 新玩家：使用地图出生点
    return {
      userId,
      username,
      hp: 100,
      maxHp: 100,
      mp: 50,
      maxMp: 50,
      level: 1,
      exp: 0,
      position: {
        x: SPAWN_TILE_X * TILE_SIZE,
        y: SPAWN_TILE_Y * TILE_SIZE,
        z: 0,
      },
      equipment: {},
      inventory: [],
    };
  }
  return {
    userId,
    username,
    hp: save.hp,
    maxHp: save.max_hp,
    mp: save.mp,
    maxMp: save.max_mp,
    level: save.level,
    exp: save.exp,
    position: { x: save.pos_x, y: save.pos_y, z: 0 },
    equipment: (() => {
      try {
        return JSON.parse(save.equipment_json);
      } catch {
        return {};
      }
    })(),
    inventory: (() => {
      try {
        return JSON.parse(save.inventory_json);
      } catch {
        return [];
      }
    })(),
  };
}

export default function GameScene({
  token,
  userId,
  username,
  initialSave,
  onLogout,
}: GameSceneProps) {
  const [player, setPlayer] = useState<PlayerState>(() =>
    saveToPlayerState(initialSave, userId, username),
  );
  const [tileCoord, setTileCoord] = useState({
    tx: SPAWN_TILE_X,
    ty: SPAWN_TILE_Y,
  });

  // 自动存档（防抖 2s，页面关闭时立即存）
  const { flushSave } = useAutoSave(player, token, {
    enabled: true,
    debounceMs: 2000,
  });

  // 玩家移动回调（频率极高，只更新 position 和坐标显示）
  const onPlayerMove = useCallback((wx: number, wy: number) => {
    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    setTileCoord({ tx, ty });
    setPlayer((prev) => ({ ...prev, position: { x: wx, y: wy, z: 0 } }));
  }, []);

  // username 变化时同步（如后端改名）
  useEffect(() => {
    setPlayer((prev) => ({ ...prev, username }));
  }, [username]);

  // 退出前立即存档
  const handleLogout = useCallback(async () => {
    await flushSave();
    onLogout();
  }, [flushSave, onLogout]);

  return (
    <div className='game-wrapper'>
      <GameCanvas onPlayerMove={onPlayerMove} initialPos={player.position} />
      <GameHUD player={player} onLogout={handleLogout} />
      {/* 瓦片坐标 */}
      <div className='tile-coord-display'>
        ({tileCoord.tx}, {tileCoord.ty})
      </div>
      {/* 操作提示 */}
      <div className='control-hint'>
        WASD / ↑↓←→ 移动 &nbsp;|&nbsp; Shift 奔跑
      </div>
    </div>
  );
}
