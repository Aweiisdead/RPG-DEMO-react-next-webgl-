import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import type { ConsumableInfo, ApiResponse } from '@/types';

// GET /api/consumable - 获取消耗品列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const quality = searchParams.get('quality');

    let sql = 'SELECT * FROM consumable_info WHERE 1=1';
    const params: (string | number | null | boolean)[] = [];

    if (type) {
      sql += ' AND item_type = ?';
      params.push(Number(type));
    }
    if (quality) {
      sql += ' AND item_quality = ?';
      params.push(Number(quality));
    }

    const items = await query<ConsumableInfo[]>(sql, params);
    return NextResponse.json<ApiResponse<ConsumableInfo[]>>({
      code: 200,
      message: 'success',
      data: items,
    });
  } catch (error) {
    console.error('[Consumable GET Error]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}

// POST /api/consumable - 新增消耗品
export async function POST(request: NextRequest) {
  try {
    const body: Omit<ConsumableInfo, 'id'> = await request.json();
    const { item_name, item_quality, item_type } = body;

    if (!item_name) {
      return NextResponse.json<ApiResponse>(
        { code: 400, message: '道具名称不能为空', data: null },
        { status: 400 },
      );
    }

    await query(
      'INSERT INTO consumable_info (item_name, item_quality, item_type) VALUES (?, ?, ?)',
      [item_name, item_quality, item_type],
    );
    return NextResponse.json<ApiResponse>({
      code: 200,
      message: '道具创建成功',
      data: null,
    });
  } catch (error) {
    console.error('[Consumable POST Error]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}
