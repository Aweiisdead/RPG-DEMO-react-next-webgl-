import { TileType } from './tiles';

export const MAP_COLS = 80;
export const MAP_ROWS = 60;

// 玩家出生点（中心广场附近）
export const SPAWN_TILE_X = 16;
export const SPAWN_TILE_Y = 16;

// =============================================
// 新手村地图（精灵图版）
// 村庄主体 x=0-35, y=0-35；旷野 x=36-79
// =============================================
function buildTownMap(): TileType[] {
  const map = new Array<TileType>(MAP_COLS * MAP_ROWS).fill(TileType.GRASS);

  const set = (x: number, y: number, t: TileType) => {
    if (x >= 0 && x < MAP_COLS && y >= 0 && y < MAP_ROWS)
      map[y * MAP_COLS + x] = t;
  };

  const fill = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    t: TileType,
  ) => {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(x, y, t);
  };

  // ═══════════════════════════════
  // 1. 底色：村庄浅草 + 旷野深草
  // ═══════════════════════════════
  fill(0, 0, 35, 35, TileType.GRASS_LIGHT);
  fill(36, 0, 79, 59, TileType.GRASS_DARK);
  fill(0, 36, 35, 59, TileType.GRASS_DARK);

  // ═══════════════════════════════
  // 2. 中心石板广场（喷泉 & 集市区域）
  //    喷泉 VILLAGE_OBJECT: tileX=14,Y=13
  //    集市 VILLAGE_OBJECT: tileX=22,Y=13
  // ═══════════════════════════════
  fill(10, 11, 30, 21, TileType.STONE_FLOOR);

  // ═══════════════════════════════
  // 3. 主干道
  //    E-W: y=14-16, x=0-35
  //    N-S: x=13-15, y=0-35
  // ═══════════════════════════════
  fill(0, 14, 35, 16, TileType.STONE_FLOOR);
  fill(13, 0, 15, 35, TileType.STONE_FLOOR);
  // 路边沙地过渡
  for (let x = 0; x <= 35; x++) {
    if (map[13 * MAP_COLS + x] === TileType.GRASS_LIGHT)
      set(x, 13, TileType.SAND);
    if (map[17 * MAP_COLS + x] === TileType.GRASS_LIGHT)
      set(x, 17, TileType.SAND);
  }
  // 出村泥土路
  fill(13, 35, 15, 59, TileType.DIRT_PATH); // 南出村
  fill(13, 0, 15, 0, TileType.DIRT_PATH); // 北出村
  fill(35, 14, 42, 16, TileType.DIRT_PATH); // 东出村

  // ═══════════════════════════════
  // 4. 四座木屋地基（与 VILLAGE_OBJECTS 精确对齐）
  //    House: 7×6 tiles
  // ═══════════════════════════════
  fill(5, 6, 11, 11, TileType.WOOD_FLOOR); // NW
  fill(18, 6, 24, 11, TileType.WOOD_FLOOR); // NE
  fill(5, 20, 11, 25, TileType.WOOD_FLOOR); // SW
  fill(18, 20, 24, 25, TileType.WOOD_FLOOR); // SE

  // ═══════════════════════════════
  // 5. 石塔/粮仓基座 (tileX=1,Y=14 → 4×7)
  // ═══════════════════════════════
  fill(1, 14, 4, 20, TileType.STONE_WALL);

  // ═══════════════════════════════
  // 6. 村庄南门 (tileX=12,Y=28 → 8×5)
  // ═══════════════════════════════
  fill(12, 28, 19, 32, TileType.STONE_FLOOR);
  fill(12, 28, 13, 32, TileType.STONE_WALL); // 左柱
  fill(18, 28, 19, 32, TileType.STONE_WALL); // 右柱
  fill(14, 28, 17, 32, TileType.DOOR); // 门洞（可通行）

  // ═══════════════════════════════
  // 7. 东侧河流 (x=37-42)
  // ═══════════════════════════════
  fill(36, 0, 36, 59, TileType.SAND);
  fill(37, 0, 38, 59, TileType.SHALLOW_WATER);
  fill(39, 0, 42, 59, TileType.DEEP_WATER);
  const lilies: [number, number][] = [
    [40, 5],
    [41, 12],
    [39, 19],
    [40, 28],
    [41, 35],
    [40, 44],
  ];
  for (const [lx, ly] of lilies) set(lx, ly, TileType.WATER_LILY);
  // 木桥（主干道过河）
  fill(37, 14, 42, 16, TileType.BRIDGE);

  // ═══════════════════════════════
  // 8. 大树阴影地基（VILLAGE_OBJECTS 树：(2,2)(24,2)(2,26)(24,26)）
  // ═══════════════════════════════
  for (const [tx, ty] of [
    [2, 2],
    [24, 2],
    [2, 26],
    [24, 26],
  ] as [number, number][]) {
    fill(tx, ty, tx + 3, ty + 4, TileType.GRASS_DARK);
  }

  // ═══════════════════════════════
  // 9. 北侧密林边界 (y=0-3)
  // ═══════════════════════════════
  fill(0, 0, 35, 3, TileType.GRASS_DARK);
  for (const [tx, ty] of [
    [0, 0],
    [3, 0],
    [7, 0],
    [11, 0],
    [19, 0],
    [23, 0],
    [27, 0],
    [31, 0],
    [1, 2],
    [5, 2],
    [9, 2],
    [17, 2],
    [21, 2],
    [25, 2],
    [29, 2],
    [33, 2],
  ] as [number, number][])
    set(tx, ty, TileType.TREE);

  // 旷野树木（x=43+）
  fill(43, 0, 79, 59, TileType.GRASS_DARK);
  for (const [tx, ty] of [
    [45, 2],
    [50, 5],
    [55, 3],
    [60, 1],
    [65, 3],
    [70, 2],
    [75, 4],
    [47, 10],
    [52, 8],
    [58, 11],
    [63, 9],
    [68, 7],
    [73, 10],
    [78, 8],
    [44, 20],
    [49, 18],
    [54, 22],
    [59, 20],
    [64, 18],
    [69, 22],
    [74, 20],
    [46, 30],
    [51, 28],
    [56, 32],
    [61, 30],
    [66, 28],
    [71, 32],
    [76, 30],
    [45, 40],
    [50, 42],
    [55, 40],
    [60, 44],
    [65, 42],
    [70, 40],
    [75, 44],
    [47, 50],
    [52, 52],
    [57, 50],
    [62, 54],
    [67, 52],
    [72, 50],
    [77, 52],
  ] as [number, number][])
    set(tx, ty, TileType.TREE);

  // ═══════════════════════════════
  // 10. 花圃（广场四侧、路边）
  // ═══════════════════════════════
  for (const [fx, fy] of [
    [9, 12],
    [9, 15],
    [9, 18],
    [9, 21],
    [11, 10],
    [15, 10],
    [19, 10],
    [23, 10],
    [27, 10],
    [11, 22],
    [15, 22],
    [19, 22],
    [23, 22],
    [27, 22],
  ] as [number, number][])
    set(fx, fy, TileType.FLOWER_RED);

  for (const [fx, fy] of [
    [31, 12],
    [31, 15],
    [31, 18],
    [31, 21],
    [4, 14],
    [4, 16],
    [5, 15],
    [12, 5],
    [16, 5],
    [12, 27],
    [16, 27],
  ] as [number, number][])
    set(fx, fy, TileType.FLOWER_YELLOW);

  // ═══════════════════════════════
  // 11. 围栏
  //     北 y=5, 南 y=33, 西 x=0, 东 x=35
  // ═══════════════════════════════
  for (let x = 0; x <= 12; x++) set(x, 5, TileType.FENCE_H);
  for (let x = 16; x <= 35; x++) set(x, 5, TileType.FENCE_H);
  for (let x = 0; x <= 11; x++) set(x, 33, TileType.FENCE_H);
  for (let x = 20; x <= 35; x++) set(x, 33, TileType.FENCE_H);
  for (let y = 5; y <= 33; y++) set(0, y, TileType.FENCE_V);
  for (let y = 5; y <= 33; y++) set(35, y, TileType.FENCE_V);

  // ═══════════════════════════════
  // 12. 告示牌 & 宝箱
  // ═══════════════════════════════
  set(14, 4, TileType.SIGN); // 村口
  set(14, 27, TileType.SIGN); // 南门内侧
  set(9, 15, TileType.SIGN); // 广场西侧指路牌
  set(8, 15, TileType.CHEST); // 迎新礼品箱

  // ═══════════════════════════════
  // 13. 散落岩石
  // ═══════════════════════════════
  for (const [rx, ry] of [
    [7, 4],
    [8, 5],
    [33, 8],
    [34, 10],
    [7, 27],
    [8, 28],
    [33, 22],
    [34, 24],
    [44, 5],
    [48, 15],
    [53, 25],
    [46, 38],
    [58, 48],
  ] as [number, number][])
    set(rx, ry, TileType.ROCK);

  return map;
}

export const TOWN_MAP = buildTownMap();
export type GameMap = TileType[];
