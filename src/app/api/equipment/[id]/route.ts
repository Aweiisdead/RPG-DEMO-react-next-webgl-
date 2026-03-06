import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import type { EquipmentInfo, ApiResponse } from '@/types';

// GET /api/equipment/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const items = await query<EquipmentInfo[]>(
      'SELECT * FROM equirement_info WHERE id = ?',
      [params.id],
    );
    if (items.length === 0) {
      return NextResponse.json<ApiResponse>(
        { code: 404, message: '装备不存在', data: null },
        { status: 404 },
      );
    }
    return NextResponse.json<ApiResponse<EquipmentInfo>>({
      code: 200,
      message: 'success',
      data: items[0],
    });
  } catch (error) {
    console.error('[Equipment GET by ID Error]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}

// PUT /api/equipment/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const body: Partial<Omit<EquipmentInfo, 'id'>> = await request.json();
    const fields = Object.keys(body)
      .map((k) => `${k} = ?`)
      .join(', ');
    const values = [...Object.values(body), params.id] as (
      | string
      | number
      | null
      | boolean
    )[];

    await query(`UPDATE equirement_info SET ${fields} WHERE id = ?`, values);
    return NextResponse.json<ApiResponse>({
      code: 200,
      message: '更新成功',
      data: null,
    });
  } catch (error) {
    console.error('[Equipment PUT Error]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}

// DELETE /api/equipment/[id]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    await query('DELETE FROM equirement_info WHERE id = ?', [params.id]);
    return NextResponse.json<ApiResponse>({
      code: 200,
      message: '删除成功',
      data: null,
    });
  } catch (error) {
    console.error('[Equipment DELETE Error]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}
