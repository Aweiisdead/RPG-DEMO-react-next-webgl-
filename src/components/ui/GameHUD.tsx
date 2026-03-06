'use client';

import type { PlayerState, EquipmentType } from '@/types';
import { EquipmentQuality } from '@/types';

interface GameHUDProps {
  player: PlayerState;
  onLogout: () => void;
}

const QUALITY_COLOR: Record<number, string> = {
  1: '#9d9d9d',
  2: '#1eff00',
  3: '#0070dd',
  4: '#a335ee',
  5: '#ff8000',
};

export default function GameHUD({ player, onLogout }: GameHUDProps) {
  const hpPercent = Math.round((player.hp / player.maxHp) * 100);
  const mpPercent = Math.round((player.mp / player.maxMp) * 100);
  const expPercent = Math.round((player.exp % 1000) / 10); // 每1000经验升一级

  return (
    <div className='hud-overlay'>
      {/* 角色信息 */}
      <div className='hud-player-info'>
        <div className='hud-avatar'>⚔</div>
        <div className='hud-stats'>
          <div className='hud-name'>
            {player.username}{' '}
            <span className='hud-level'>Lv.{player.level}</span>
          </div>
          <div className='hud-bar hp-bar'>
            <span>HP</span>
            <div className='bar-track'>
              <div className='bar-fill hp' style={{ width: `${hpPercent}%` }} />
            </div>
            <span>
              {player.hp}/{player.maxHp}
            </span>
          </div>
          <div className='hud-bar mp-bar'>
            <span>MP</span>
            <div className='bar-track'>
              <div className='bar-fill mp' style={{ width: `${mpPercent}%` }} />
            </div>
            <span>
              {player.mp}/{player.maxMp}
            </span>
          </div>
          <div className='hud-bar exp-bar'>
            <span>EXP</span>
            <div className='bar-track'>
              <div
                className='bar-fill exp'
                style={{ width: `${expPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 装备栏 */}
      <div className='hud-equipment'>
        {Object.entries(player.equipment).map(([slot, equip]) => (
          <div
            key={slot}
            className='equip-slot'
            title={equip?.equirement_name}
            style={{
              borderColor: equip
                ? QUALITY_COLOR[equip.equirement_quality]
                : '#444',
            }}
          >
            {equip ? '🗡' : '＋'}
          </div>
        ))}
      </div>

      {/* 背包（消耗品）快捷栏 */}
      <div className='hud-hotbar'>
        {Array.from({ length: 8 }).map((_, i) => {
          const item = player.inventory[i];
          return (
            <div key={i} className='hotbar-slot' title={item?.item_name}>
              <span className='hotbar-key'>{i + 1}</span>
              {item ? '🧪' : ''}
            </div>
          );
        })}
      </div>

      {/* 退出按钮 */}
      <button className='logout-btn' onClick={onLogout}>
        退出
      </button>
    </div>
  );
}
