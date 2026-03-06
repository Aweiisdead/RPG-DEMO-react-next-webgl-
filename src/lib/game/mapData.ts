import { TileType } from './tiles';
import { LAYER_COUNT, getTileLayer, getTileSpan } from './tileRenderer';

export const MAP_COLS = 150;
export const MAP_ROWS = 150;

// 玩家出生点（地图中心）
export const SPAWN_TILE_X = 75;
export const SPAWN_TILE_Y = 75;

// =============================================
// 多层地图：每层为一个 flat 数组，null 表示该层无内容
// layers[0] = 地面层 (GRASS, WAVE …)
// layers[1] = 叠加层 (LOTUS, 桥梁, 装饰 …)
// =============================================
function buildMap(): (TileType | null)[][] {
  const layers: (TileType | null)[][] = [];
  for (let i = 0; i < LAYER_COUNT; i++) {
    layers.push(new Array<TileType | null>(MAP_COLS * MAP_ROWS).fill(null));
  }

  // 地面层全部填充草地
  layers[0] = new Array(MAP_COLS * MAP_ROWS).fill(TileType.GRASS);

  /**
   * 放置单格瓦片——根据瓦片类型自动确定层级
   */
  const set = (x: number, y: number, t: TileType) => {
    if (x >= 0 && x < MAP_COLS && y >= 0 && y < MAP_ROWS) {
      const layer = getTileLayer(t);
      layers[layer][y * MAP_COLS + x] = t;
    }
  };

  /**
   * 放置多格模型——自动读取 tileSpan
   * 左上角 (x,y) 存放实际瓦片类型（用于渲染），
   * 其余被覆盖的格子填充 MODEL_BLOCK（不渲染、不可通行）
   */
  const setModel = (x: number, y: number, t: TileType) => {
    const [spanCols, spanRows] = getTileSpan(t);
    const layer = getTileLayer(t);
    for (let dy = 0; dy < spanRows; dy++) {
      for (let dx = 0; dx < spanCols; dx++) {
        const cx = x + dx;
        const cy = y + dy;
        if (cx < 0 || cx >= MAP_COLS || cy < 0 || cy >= MAP_ROWS) continue;
        if (dx === 0 && dy === 0) {
          // 原点格：存放实际瓦片类型
          layers[layer][cy * MAP_COLS + cx] = t;
        } else {
          // 占位格：不渲染，但阻止通行
          layers[layer][cy * MAP_COLS + cx] = TileType.MODEL_BLOCK;
        }
      }
    }
  };

  // 出生点右下方放一片 10×8 的波浪水域
  for (let y = 80; y <= 87; y++) {
    for (let x = 80; x <= 89; x++) {
      set(x, y, TileType.WAVE);
    }
  }
  // 在湖中放两个荷叶（自动放到叠加层，波浪保留在地面层，荷叶连接地面测试荷叶通行效果）
  set(82, 82, TileType['LOTUS-A']);
  set(81, 82, TileType['LOTUS-A']);
  set(80, 82, TileType['LOTUS-A']);
  set(87, 85, TileType['LOTUS-B']);
  // 放置房子（5×5 多格模型，自动占位）
  setModel(80, 75, TileType['HOUSE-FRONT']);
  setModel(80, 87, TileType['HOUSE-BACK']);
  // 放置旗帜
  setModel(82, 74, TileType.FLAG);
  // 放置喷泉
  setModel(77, 86, TileType.FOUNTAIN);
  return layers;
}

export const TOWN_MAP = buildMap();

/** 多层地图类型：layers[layerIndex][cellIndex] */
export type GameMap = (TileType | null)[][];
