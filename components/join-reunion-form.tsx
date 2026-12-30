'use client';

import { useUser } from '@clerk/nextjs';
import { useState, useTransition } from 'react';
import { joinReunion } from '@/lib/actions/reunion.actions';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

export function JoinReunionForm() {
  const { user } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [code, setCode] = useState(
    () => searchParams.get('code') ?? '',
  );
  const [codeError, setCodeError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [, startTransition] = useTransition();

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!user) return;
    if (!/^[A-Z0-9]{6}$/.test(normalized)) {
      setCodeError('Code must be 6 letters or numbers');
      return;
    }
    setCodeError(null);
    setLoading(true);
    startTransition(async () => {
      try {
        const res = await joinReunion(normalized);
        router.push(`/reunion/${res._id}`);
      } catch (e) {
        console.error(e);
        toast.error('Failed to join. Check the code and try again.');
      } finally {
        setLoading(false);
      }
    });
  };

  return (
    <Card className='hover:border-primary/50 transition-all duration-300 shadow-lg bg-card/50 backdrop-blur'>
      <CardHeader>
        <CardTitle>Join a Reunion</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleJoin} className='space-y-4'>
          <div className='space-y-2'>
            <Label htmlFor='reunion-code'>Reunion Code</Label>
            <Input
              id='reunion-code'
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (codeError) setCodeError(null);
              }}
              placeholder='ABC123'
              maxLength={6}
              aria-invalid={Boolean(codeError)}
              className='bg-background/50 uppercase'
            />
            {codeError && (
              <p className='text-xs text-destructive'>{codeError}</p>
            )}
          </div>
          <Button
            type='submit'
            variant='secondary'
            disabled={loading || !code.trim()}
            className='w-full cursor-pointer'
          >
            {loading ? 'Joining...' : 'Join Reunion'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}