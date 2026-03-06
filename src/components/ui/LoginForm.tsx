'use client';

import { useState } from 'react';
import type {
  UserLoginPayload,
  UserRegisterPayload,
  PlayerSaveData,
  ApiResponse,
} from '@/types';

interface LoginFormProps {
  onSuccess: (
    token: string,
    userId: number,
    username: string,
    save: PlayerSaveData | null,
  ) => void;
}

export default function LoginForm({ onSuccess }: LoginFormProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({
    username: '',
    password: '',
    phone: '',
    email: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const payload: UserLoginPayload = {
          username: form.username,
          password: form.password,
        };
        const res = await fetch('/api/user/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data: ApiResponse<{
          token: string;
          user: { id: number; username: string };
          save: PlayerSaveData | null;
        }> = await res.json();
        if (data.code === 200 && data.data) {
          onSuccess(
            data.data.token,
            data.data.user.id,
            data.data.user.username,
            data.data.save,
          );
        } else {
          setError(data.message);
        }
      } else {
        const payload: UserRegisterPayload = {
          username: form.username,
          password: form.password,
          phone: form.phone || undefined,
          email: form.email || undefined,
        };
        const res = await fetch('/api/user/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data: ApiResponse = await res.json();
        if (data.code === 200) {
          setMode('login');
          setError('注册成功，请登录');
        } else {
          setError(data.message);
        }
      }
    } catch {
      setError('网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='login-container'>
      <div className='login-box'>
        <h1 className='game-title'>⚔ SEER RPG</h1>
        <div className='tab-switcher'>
          <button
            className={mode === 'login' ? 'active' : ''}
            onClick={() => setMode('login')}
          >
            登录
          </button>
          <button
            className={mode === 'register' ? 'active' : ''}
            onClick={() => setMode('register')}
          >
            注册
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className='form-group'>
            <label>用户名</label>
            <input
              name='username'
              value={form.username}
              onChange={handleChange}
              required
              placeholder='请输入用户名'
            />
          </div>
          <div className='form-group'>
            <label>密码</label>
            <input
              type='password'
              name='password'
              value={form.password}
              onChange={handleChange}
              required
              placeholder='请输入密码'
            />
          </div>
          {mode === 'register' && (
            <>
              <div className='form-group'>
                <label>手机号（可选）</label>
                <input
                  name='phone'
                  value={form.phone}
                  onChange={handleChange}
                  placeholder='请输入手机号'
                />
              </div>
              <div className='form-group'>
                <label>邮箱（可选）</label>
                <input
                  type='email'
                  name='email'
                  value={form.email}
                  onChange={handleChange}
                  placeholder='请输入邮箱'
                />
              </div>
            </>
          )}
          {error && <p className='error-msg'>{error}</p>}
          <button type='submit' className='submit-btn' disabled={loading}>
            {loading ? '处理中...' : mode === 'login' ? '进入游戏' : '注册账号'}
          </button>
        </form>
      </div>
    </div>
  );
}
