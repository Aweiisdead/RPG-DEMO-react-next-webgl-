// =============================================
// 精灵图集配置 — 根据 village-tileset.json 解析
// JSON 格式说明：
//   silent: 静态材质，每个精灵 [[x1,y1],[x2,y2]] 表示左上角/右下角坐标
//   animated: 动态材质，包含多帧 ( -1 ~ -N )
// =============================================

/** JSON 文件路径 */
export const TILESET_JSON_PATH = '/assets/village-tileset.json';

/** 精灵图片路径（运行时从 JSON 中读取） */
export let TILESET_PATH = '/assets/village-tileset.png';

/** 图集尺寸（运行时从 JSON 中读取） */
export let TILESET_W = 640;
export let TILESET_H = 576;

/** 源瓦片尺寸 & 渲染尺寸（运行时从 JSON 中读取） */
export let SRC_TILE = 16;
export let DST_TILE = 32;

// ── 解析后的精灵数据结构 ──────────────────────

/** 静态精灵：从图集裁切的矩形区域 */
export interface SilentSprite {
  srcX: number; // 图集源 x（px）
  srcY: number; // 图集源 y（px）
  srcW: number; // 裁切宽度（px）
  srcH: number; // 裁切高度（px）
}

/** 动画精灵：多帧，每帧都是一个裁切区域 */
export interface AnimatedSprite {
  frames: SilentSprite[]; // 按顺序排列的帧
  frameCount: number;
}

/** 全部解析完成的精灵表 */
export interface ParsedTileset {
  silent: Record<string, Record<string, SilentSprite>>; // category → name → sprite
  animated: Record<string, AnimatedSprite>; // groupName → animatedSprite
}

/** 运行时缓存 */
let _parsed: ParsedTileset | null = null;

/** 将 [[x1,y1],[x2,y2]] 转为 SilentSprite */
function coordsToSprite(
  coords: [[number, number], [number, number]],
): SilentSprite {
  const [[x1, y1], [x2, y2]] = coords;
  return {
    srcX: x1,
    srcY: y1,
    srcW: x2 - x1,
    srcH: y2 - y1,
  };
}

/** 解析 JSON 数据 */
export function parseTilesetJSON(json: any): ParsedTileset {
  // 更新全局配置
  if (json.image) TILESET_PATH = `/assets/${json.image}`;
  if (json.width) TILESET_W = json.width;
  if (json.height) TILESET_H = json.height;
  if (json.srcTileSize) SRC_TILE = json.srcTileSize;
  if (json.dstTileSize) DST_TILE = json.dstTileSize;

  const result: ParsedTileset = { silent: {}, animated: {} };

  // 解析 silent 材质
  if (json.sprites?.silent) {
    for (const [category, sprites] of Object.entries(json.sprites.silent)) {
      result.silent[category] = {};
      for (const [name, coords] of Object.entries(sprites as any)) {
        result.silent[category][name] = coordsToSprite(coords as any);
      }
    }
  }

  // 解析 animated 材质
  if (json.sprites?.animated) {
    for (const [groupName, framesObj] of Object.entries(
      json.sprites.animated,
    )) {
      const entries = Object.entries(framesObj as any);
      // 按帧号排序（wave-1, wave-2, ...）
      entries.sort((a, b) => {
        const numA = parseInt(a[0].split('-').pop() || '0');
        const numB = parseInt(b[0].split('-').pop() || '0');
        return numA - numB;
      });
      const frames = entries.map(([, coords]) => coordsToSprite(coords as any));
      result.animated[groupName] = {
        frames,
        frameCount: frames.length,
      };
    }
  }

  _parsed = result;
  return result;
}

/** 获取已解析的精灵表（需先调用 parseTilesetJSON） */
export function getParsedTileset(): ParsedTileset | null {
  return _parsed;
}

/** 获取静态精灵（按 category.name 查找） */
export function getSilentSprite(
  category: string,
  name: string,
): SilentSprite | undefined {
  return _parsed?.silent[category]?.[name];
}

/** 获取动画精灵 */
export function getAnimatedSprite(
  groupName: string,
): AnimatedSprite | undefined {
  return _parsed?.animated[groupName];
}
