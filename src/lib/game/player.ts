import { TILE_SIZE, TILE_WALKABLE } from './tiles';
import type { GameMap } from './mapData';
import { MAP_COLS, MAP_ROWS } from './mapData';

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface PlayerCharacter {
  // 世界坐标（像素，以角色中心为原点）
  x: number;
  y: number;
  speed: number; // 像素/秒
  runSpeed: number;
  direction: Direction;
  moving: boolean;
  // 走路动画
  animFrame: number; // 0-3
  animTimer: number;
  animInterval: number; // 帧间隔(秒)
}

export const PLAYER_W = 20;
export const PLAYER_H = 28;

const BASE_SPEED = 120;
const RUN_SPEED = 210;

export function createPlayer(tileX: number, tileY: number): PlayerCharacter {
  return {
    x: tileX * TILE_SIZE + TILE_SIZE / 2,
    y: tileY * TILE_SIZE + TILE_SIZE / 2,
    speed: BASE_SPEED,
    runSpeed: RUN_SPEED,
    direction: 'down',
    moving: false,
    animFrame: 0,
    animTimer: 0,
    animInterval: 0.14,
  };
}

/** 判断某世界坐标是否可通行（多层地图：最上层非空瓦片决定通行性） */
function isWalkable(map: GameMap, wx: number, wy: number): boolean {
  const tx = Math.floor(wx / TILE_SIZE);
  const ty = Math.floor(wy / TILE_SIZE);
  if (tx < 0 || tx >= MAP_COLS || ty < 0 || ty >= MAP_ROWS) return false;
  const idx = ty * MAP_COLS + tx;
  // 从最上层往下查找第一个非空瓦片
  for (let layer = map.length - 1; layer >= 0; layer--) {
    const tile = map[layer][idx];
    if (tile !== null) return TILE_WALKABLE[tile] ?? false;
  }
  return false; // 所有层都为空 → 不可通行
}

/** 用角色碰撞盒检测（中心点为 px,py） */
function canMove(map: GameMap, px: number, py: number): boolean {
  const hw = PLAYER_W / 2 - 2;
  const hf = PLAYER_H / 2 - 2; // 脚部碰撞盒（下半部分）
  return (
    isWalkable(map, px - hw, py + hf * 0.3) &&
    isWalkable(map, px + hw, py + hf * 0.3) &&
    isWalkable(map, px - hw, py + hf) &&
    isWalkable(map, px + hw, py + hf)
  );
}

export function updatePlayer(
  player: PlayerCharacter,
  map: GameMap,
  axis: { x: number; y: number },
  isRunning: boolean,
  delta: number,
): void {
  const spd = isRunning ? player.runSpeed : player.speed;
  const dx = axis.x * spd * delta;
  const dy = axis.y * spd * delta;

  player.moving = axis.x !== 0 || axis.y !== 0;

  if (player.moving) {
    // 方向
    if (Math.abs(axis.y) >= Math.abs(axis.x)) {
      player.direction = axis.y < 0 ? 'up' : 'down';
    } else {
      player.direction = axis.x < 0 ? 'left' : 'right';
    }

    // 分轴碰撞
    const nx = player.x + dx;
    const ny = player.y + dy;

    if (canMove(map, nx, player.y)) player.x = nx;
    if (canMove(map, player.x, ny)) player.y = ny;

    // 走路动画
    player.animTimer += delta;
    if (player.animTimer >= player.animInterval) {
      player.animTimer = 0;
      player.animFrame = (player.animFrame + 1) % 4;
    }
  } else {
    player.animFrame = 0;
    player.animTimer = 0;
  }
}
