import { NextRequest, NextResponse } from 'next/server';
import { authFromHeader } from '@/lib/auth';
import { query } from '@/lib/db';
import type {
  UserInfo,
  PlayerSaveData,
  MeResponse,
  ApiResponse,
} from '@/types';

/**
 * GET /api/user/me
 * 用途：刷新页面时用已保存的 token 自动恢复会话
 * Authorization: Bearer <token>
 */
export async function GET(request: NextRequest) {
  const auth = authFromHeader(request.headers.get('Authorization'));
  if (!auth) {
    return NextResponse.json<ApiResponse>(
      { code: 401, message: 'Token 无效或已过期', data: null },
      { status: 401 },
    );
  }

  try {
    // 查用户信息
    const users = await query<UserInfo[]>(
      'SELECT id, username, phone, email FROM user_info WHERE id = ?',
      [auth.userId],
    );
    if (users.length === 0) {
      return NextResponse.json<ApiResponse>(
        { code: 404, message: '用户不存在', data: null },
        { status: 404 },
      );
    }

    // 查存档
    const saves = await query<PlayerSaveData[]>(
      'SELECT * FROM player_state WHERE user_id = ?',
      [auth.userId],
    );

    return NextResponse.json<ApiResponse<MeResponse>>({
      code: 200,
      message: 'success',
      data: {
        user: users[0],
        save: saves.length > 0 ? saves[0] : null,
      },
    });
  } catch (error) {
    console.error('[/api/user/me GET]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}
