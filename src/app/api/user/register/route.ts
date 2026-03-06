import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '@/lib/db';
import type { UserInfo, UserRegisterPayload, ApiResponse } from '@/types';

// POST /api/user/register - 用户注册
export async function POST(request: NextRequest) {
  try {
    const body: UserRegisterPayload = await request.json();
    const { username, password, phone, email } = body;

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

    // 检查用户名是否已存在
    const existing = await query<UserInfo[]>(
      'SELECT id FROM user_info WHERE username = ?',
      [username],
    );
    if (existing.length > 0) {
      return NextResponse.json<ApiResponse>(
        {
          code: 409,
          message: '用户名已存在',
          data: null,
        },
        { status: 409 },
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await query(
      'INSERT INTO user_info (username, password, phone, email) VALUES (?, ?, ?, ?)',
      [username, hashedPassword, phone ?? null, email ?? null],
    );

    return NextResponse.json<ApiResponse>({
      code: 200,
      message: '注册成功',
      data: null,
    });
  } catch (error) {
    console.error('[Register Error]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}
