import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import type { EquipmentInfo, ApiResponse } from '@/types';

// GET /api/equipment - 获取所有装备
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const quality = searchParams.get('quality');

    let sql = 'SELECT * FROM equirement_info WHERE 1=1';
    const params: (string | number | null | boolean)[] = [];

    if (type) {
      sql += ' AND equirement_type = ?';
      params.push(Number(type));
    }
    if (quality) {
      sql += ' AND equirement_quality = ?';
      params.push(Number(quality));
    }

    const items = await query<EquipmentInfo[]>(sql, params);
    return NextResponse.json<ApiResponse<EquipmentInfo[]>>({
      code: 200,
      message: 'success',
      data: items,
    });
  } catch (error) {
    console.error('[Equipment GET Error]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}

// POST /api/equipment - 新增装备
export async function POST(request: NextRequest) {
  try {
    const body: Omit<EquipmentInfo, 'id'> = await request.json();
    const {
      equirement_name,
      equirement_quality,
      equirement_type,
      equirement_value,
      equirement_durability,
    } = body;

    if (!equirement_name) {
      return NextResponse.json<ApiResponse>(
        { code: 400, message: '装备名称不能为空', data: null },
        { status: 400 },
      );
    }

    await query(
      `INSERT INTO equirement_info 
        (equirement_name, equirement_quality, equirement_type, equirement_value, equirement_durability)
       VALUES (?, ?, ?, ?, ?)`,
      [
        equirement_name,
        equirement_quality,
        equirement_type,
        equirement_value,
        equirement_durability,
      ],
    );

    return NextResponse.json<ApiResponse>({
      code: 200,
      message: '装备创建成功',
      data: null,
    });
  } catch (error) {
    console.error('[Equipment POST Error]', error);
    return NextResponse.json<ApiResponse>(
      { code: 500, message: '服务器错误', data: null },
      { status: 500 },
    );
  }
}
