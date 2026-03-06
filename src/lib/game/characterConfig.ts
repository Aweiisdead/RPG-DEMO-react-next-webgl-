// =============================================
// 角色精灵图集配置 — 根据 character.json 解析
// 与 tilesetConfig 独立，避免共享全局状态
// =============================================

import type { Direction } from './player';

/** JSON 路径 */
export const CHARACTER_JSON_PATH = '/assets/character.json';

/** 精灵图路径（运行时从 JSON 更新） */
export let CHARACTER_IMG_PATH = '/assets/character.png';

/** 图集尺寸（运行时从 JSON 更新） */
export let CHAR_TEX_W = 272;
export let CHAR_TEX_H = 256;

/** 源 / 目标瓦片尺寸 */
export let CHAR_SRC_TILE = 16;
export let CHAR_DST_TILE = 32;

// ── 帧数据结构 ──────────────────────────────

export interface CharFrame {
  srcX: number;
  srcY: number;
  srcW: number;
  srcH: number;
}

export interface CharAnim {
  frames: CharFrame[];
  frameCount: number;
}

/** direction → 动画 */
let _anims: Record<string, CharAnim> | null = null;

// ── 解析 JSON ───────────────────────────────

function coordsToFrame(
  coords: [[number, number], [number, number]],
): CharFrame {
  const [[x1, y1], [x2, y2]] = coords;
  return { srcX: x1, srcY: y1, srcW: x2 - x1, srcH: y2 - y1 };
}

export function parseCharacterJSON(json: any): void {
  if (json.image) CHARACTER_IMG_PATH = `/assets/${json.image}`;
  if (json.width) CHAR_TEX_W = json.width;
  if (json.height) CHAR_TEX_H = json.height;
  if (json.srcTileSize) CHAR_SRC_TILE = json.srcTileSize;
  if (json.dstTileSize) CHAR_DST_TILE = json.dstTileSize;

  _anims = {};

  const animated = json.sprites?.animated;
  if (!animated) return;

  for (const [groupName, framesObj] of Object.entries(animated)) {
    const entries = Object.entries(framesObj as any);
    // 按帧号排序
    entries.sort((a, b) => {
      const numA = parseInt(a[0].split('-').pop() || '0');
      const numB = parseInt(b[0].split('-').pop() || '0');
      return numA - numB;
    });
    const frames = entries.map(([, coords]) => coordsToFrame(coords as any));
    _anims[groupName] = { frames, frameCount: frames.length };
  }
}

// ── 查询 API ────────────────────────────────

const DIRECTION_TO_GROUP: Record<Direction, string> = {
  down: 'walk-down',
  up: 'walk-up',
  left: 'walk-left',
  right: 'walk-right',
};

/**
 * 获取指定方向、指定帧序号的精灵裁切区域
 * @returns 帧数据，若未加载返回 null
 */
export function getCharFrame(
  direction: Direction,
  frameIndex: number,
): CharFrame | null {
  if (!_anims) return null;
  const group = DIRECTION_TO_GROUP[direction];
  const anim = _anims[group];
  if (!anim || anim.frameCount === 0) return null;
  return anim.frames[frameIndex % anim.frameCount];
}
