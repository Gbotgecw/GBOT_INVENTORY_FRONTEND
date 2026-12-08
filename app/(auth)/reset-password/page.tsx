'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, CheckCircle2 } from 'lucide-react';
import { Input } from '@/src/components/ui/Input';
import { Button } from '@/src/components/ui/Button';
import { authApi } from '@/src/api/auth.api';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/context/ToastContext';
import { ApiError } from '@/src/types/api.types';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { clearLocalSession } = useAuth();
  const toast = useToast();

  const [accessToken, setAccessToken] = useState('');
  const [refreshToken, setRefreshToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecoveryLinkValid, setIsRecoveryLinkValid] = useState(false);

  useEffect(() => {
    // Supabase returns the recovery session in the URL fragment after the
    // email link is verified. Keep it in memory and never persist it locally.
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const type = searchParams.get('type') || hashParams.get('type');
    const nextAccessToken = searchParams.get('access_token') || hashParams.get('access_token');
    const nextRefreshToken = searchParams.get('refresh_token') || hashParams.get('refresh_token');

    const frame = window.requestAnimationFrame(() => {
      if (type !== 'recovery' || !nextAccessToken || !nextRefreshToken) {
        setAccessToken('');
        setRefreshToken('');
        setIsRecoveryLinkValid(false);
        return;
      }

      setAccessToken(nextAccessToken);
      setRefreshToken(nextRefreshToken);
      setIsRecoveryLinkValid(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isRecoveryLinkValid || !accessToken || !refreshToken) {
      toast.error('This password reset link is invalid or expired. Please request a new one.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      await authApi.resetPassword({ accessToken, refreshToken, newPassword });
      window.history.replaceState(null, '', window.location.pathname);
      clearLocalSession();
      toast.success('Password updated successfully! Please sign in with your new password.');
      router.push('/login');
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message || 'Failed to reset password');
      } else {
        toast.error('An unexpected error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1 text-center">
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Set New Password</h2>
        <p className="text-xs text-zinc-500">Create a secure password for your college account</p>
      </div>

      {isRecoveryLinkValid ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="New Password"
            type="password"
            placeholder="Min 6 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            leftIcon={<Lock className="w-4 h-4" />}
            autoComplete="new-password"
            autoFocus
          />

          <Input
            label="Confirm New Password"
            type="password"
            placeholder="Repeat new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            leftIcon={<Lock className="w-4 h-4" />}
            autoComplete="new-password"
          />

          <Button type="submit" variant="primary" isLoading={isLoading} className="w-full mt-1">
            <CheckCircle2 className="w-4 h-4" />
            <span>Update Password</span>
          </Button>

          <div className="pt-2 text-center text-xs text-zinc-500">
            <Link href="/login" className="font-semibold text-emerald-600 hover:underline">
              Back to Sign In
            </Link>
          </div>
        </form>
      ) : (
        <div className="flex flex-col items-center text-center gap-3 py-2">
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            This reset link is missing, invalid, or expired. Request a new link to continue.
          </p>
          <Link href="/forgot-password" className="text-xs font-semibold text-emerald-600 hover:underline">
            Request a new reset link
          </Link>
        </div>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-zinc-400">Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}

