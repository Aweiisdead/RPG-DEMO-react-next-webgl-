import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { signToken } from '@/lib/auth';
import type {
  UserInfo,
  PlayerSaveData,
  UserLoginPayload,
  ApiResponse,
} from '@/types';

// POST /api/user/login - 用户登录
export async function POST(request: NextRequest) {
  try {
    const body: UserLoginPayload = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json<ApiResponse>(
        {
          code: 400,
          message: '用户名和密码不能为空',
          data: null,
        },
        { status: 400 },
      );
    }

    const users = await query<UserInfo[]>(
      'SELECT id, username, password, phone, email FROM user_info WHERE username = ?',
      [username],
    );

    if (users.length === 0) {
      return NextResponse.json<ApiResponse>(
        {
          code: 401,
          message: '用户名或密码错误',
          data: null,
        },
        { status: 401 },
      );
    }

    const user = users[0];
    const isValid = await bcrypt.compare(password, user.password!);
    if (!isValid) {
      return NextResponse.json<ApiResponse>(
        {
          code: 401,
          message: '用户名或密码错误',
          data: null,
        },
        { status: 401 },
      );
    }

    const token = signToken({ userId: user.id, username: user.username });

    const { password: _pwd, ...safeUser } = user;

    // 同时返回存档数据，免去二次请求
    const saves = await query<PlayerSaveData[]>(
      'SELECT * FROM player_state WHERE user_id = ?',
      [user.id],
    );

    return NextResponse.json<ApiResponse>({
      code: 200,
      message: '登录成功',
      data: { token, user: safeUser, save: saves[0] ?? null },
    });
  } catch (error) {
    console.error('[Login Error]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}
