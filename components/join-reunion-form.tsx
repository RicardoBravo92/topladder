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
  const [loading, setLoading] = useState(false);
  const [, startTransition] = useTransition();

  const handleJoin = () => {
    if (!user || !code) return;
    setLoading(true);
    startTransition(async () => {
      try {
        const res = await joinReunion(code.toUpperCase());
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
      <CardContent className='space-y-4'>
        <div className='space-y-2'>
          <Label>Reunion Code</Label>
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder='ABC123'
            maxLength={6}
            className='bg-background/50 uppercase'
          />
        </div>
        <Button
          variant='secondary'
          onClick={handleJoin}
          disabled={loading}
          className='w-full cursor-pointer'
        >
          {loading ? 'Joining...' : 'Join Reunion'}
        </Button>
      </CardContent>
    </Card>
  );
}