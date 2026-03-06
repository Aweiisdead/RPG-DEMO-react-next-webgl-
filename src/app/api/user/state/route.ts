import { NextRequest, NextResponse } from 'next/server';
import { authFromHeader, verifyToken } from '@/lib/auth';
import { query } from '@/lib/db';
import type { PlayerSaveData, ApiResponse, AuthToken } from '@/types';

/** 兼容两种鉴权：Authorization header（正常请求）或 ?token= 参数（sendBeacon） */
function getAuth(request: NextRequest): AuthToken | null {
  const headerAuth = authFromHeader(request.headers.get('Authorization'));
  if (headerAuth) return headerAuth;
  // sendBeacon 只能附带 Blob，header 不可见，退而使用 query 参数
  const tokenParam = request.nextUrl.searchParams.get('token');
  if (tokenParam) return verifyToken(tokenParam);
  return null;
}

/**
 * GET /api/user/state
 * 获取当前用户的存档
 */
export async function GET(request: NextRequest) {
  const auth = getAuth(request);
  if (!auth) {
    return NextResponse.json<ApiResponse>(
      { code: 401, message: 'Token 无效', data: null },
      { status: 401 },
    );
  }

  try {
    const rows = await query<PlayerSaveData[]>(
      'SELECT * FROM player_state WHERE user_id = ?',
      [auth.userId],
    );
    return NextResponse.json<ApiResponse<PlayerSaveData | null>>({
      code: 200,
      message: 'success',
      data: rows[0] ?? null,
    });
  } catch (error) {
    console.error('[/api/user/state GET]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}

/**
 * POST /api/user/state
 * 保存（UPSERT）当前用户的存档
 * Body: Partial<PlayerSaveData>（不含 user_id，从 token 中取）
 */
export async function POST(request: NextRequest) {
  const auth = getAuth(request);
  if (!auth) {
    return NextResponse.json<ApiResponse>(
      { code: 401, message: 'Token 无效', data: null },
      { status: 401 },
    );
  }

  try {
    const body: Partial<Omit<PlayerSaveData, 'user_id' | 'updated_at'>> =
      await request.json();

    const {
      pos_x = 1280,
      pos_y = 1024,
      hp = 100,
      max_hp = 100,
      mp = 50,
      max_mp = 50,
      level = 1,
      exp = 0,
      inventory_json = '[]',
      equipment_json = '{}',
    } = body;

    // UPSERT：存在则更新，不存在则插入
    await query(
      `INSERT INTO player_state
         (user_id, pos_x, pos_y, hp, max_hp, mp, max_mp, level, exp, inventory_json, equipment_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         pos_x          = VALUES(pos_x),
         pos_y          = VALUES(pos_y),
         hp             = VALUES(hp),
         max_hp         = VALUES(max_hp),
         mp             = VALUES(mp),
         max_mp         = VALUES(max_mp),
         level          = VALUES(level),
         exp            = VALUES(exp),
         inventory_json = VALUES(inventory_json),
         equipment_json = VALUES(equipment_json),
         updated_at     = CURRENT_TIMESTAMP`,
      [
        auth.userId,
        pos_x,
        pos_y,
        hp,
        max_hp,
        mp,
        max_mp,
        level,
        exp,
        inventory_json,
        equipment_json,
      ],
    );

    return NextResponse.json<ApiResponse>({
      code: 200,
      message: '存档已保存',
      data: null,
    });
  } catch (error) {
    console.error('[/api/user/state POST]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}
