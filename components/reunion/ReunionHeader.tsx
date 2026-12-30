'use client';

import { useState, useTransition, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DoorOpen, Copy, Link2, Crown, Lock, Unlock } from 'lucide-react';
import { useConfirm } from '@/hooks/use-confirm';
import { leaveReunion, setReunionActive } from '@/lib/actions/reunion.actions';
import {
  getFriends,
  getFriendshipStatuses,
  getPendingRequests,
} from '@/lib/actions/friend.actions';
import { ReunionQrDialog } from './ReunionQrDialog';
import { ReunionStatsDialog } from './ReunionStatsDialog';
import { ReunionSocialDialog } from './ReunionSocialDialog';
import { ReunionInviteDialog } from './ReunionInviteDialog';
import type { Player, FriendRequest, ReunionData } from './types';

interface ReunionHeaderProps {
  reunion: ReunionData['reunion'];
  currentUser: Player;
  bench: ReunionData['bench'];
  groups: ReunionData['groups'];
  playerIdsKey: string;
  refresh: () => void;
}

export function ReunionHeader({
  reunion,
  currentUser,
  bench,
  groups,
  playerIdsKey,
  refresh,
}: ReunionHeaderProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const confirm = useConfirm();
  const isAdmin = reunion.admin._id === currentUser._id;

  const [friends, setFriends] = useState<Player[]>([]);
  const [pendingFriendRequests, setPendingFriendRequests] = useState<
    FriendRequest[]
  >([]);
  const [friendshipStatuses, setFriendshipStatuses] = useState<
    Record<string, string>
  >({});

  const loadSocial = useCallback(async () => {
    try {
      const [f, p] = await Promise.all([getFriends(), getPendingRequests()]);
      setFriends(f as Player[]);
      setPendingFriendRequests(p as FriendRequest[]);

      const allPlayerIds = playerIdsKey ? playerIdsKey.split(',') : [];
      if (allPlayerIds.length > 0) {
        const statuses = await getFriendshipStatuses(allPlayerIds);
        setFriendshipStatuses(statuses);
      }
    } catch (error) {
      console.error('Error loading social data:', error);
    }
  }, [playerIdsKey]);

  useEffect(() => {
    void loadSocial();
  }, [currentUser._id, loadSocial]);

  const handleStatusChange = (targetId: string, status: string) => {
    setFriendshipStatuses((prev) => ({ ...prev, [targetId]: status }));
  };

  const handleLeave = async () => {
    const ok = await confirm({
      title: 'Leave Reunion',
      description:
        'Are you sure you want to leave this reunion? You will be removed from the bench and any groups.',
      confirmText: 'Leave',
      destructive: true,
    });
    if (!ok) return;
    startTransition(async () => {
      try {
        await leaveReunion(reunion._id);
        toast.success('You have left the reunion');
        router.push('/');
      } catch (error: unknown) {
        const err = error as Error;
        toast.error(err.message);
      }
    });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(reunion.code);
      toast.success('Code copied!');
    } catch {
      toast.error('Failed to copy code');
    }
  };

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}/?code=${reunion.code}`;
      await navigator.clipboard.writeText(url);
      toast.success('Invite link copied!');
    } catch {
      toast.error('Failed to copy link');
    }
  };

  const handleToggleActive = async () => {
    const nextActive = !reunion.isActive;
    const ok = await confirm({
      title: nextActive ? 'Reopen Reunion' : 'Close Reunion',
      description: nextActive
        ? 'Reopen this reunion so players can join again?'
        : 'Close this reunion? Players will not be able to join using the code.',
      confirmText: nextActive ? 'Reopen' : 'Close',
      destructive: !nextActive,
    });
    if (!ok) return;
    startTransition(async () => {
      try {
        await setReunionActive(reunion._id, nextActive);
        toast.success(nextActive ? 'Reunion reopened' : 'Reunion closed');
        refresh();
      } catch (error: unknown) {
        const err = error as Error;
        toast.error(err.message);
      }
    });
  };

  return (
    <header className='flex flex-col md:flex-row justify-between items-center md:items-start gap-4 border-b border-border/50 pb-6'>
      <div className='flex flex-col items-center md:items-start w-full md:w-auto'>
        <h1 className='text-2xl md:text-3xl font-bold bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent text-center md:text-left'>
          {reunion.name}
        </h1>
        <div className='flex flex-wrap items-center justify-center md:justify-start gap-2 mt-2'>
          <Badge variant='outline' className='text-muted-foreground font-mono'>
            Code: {reunion.code}
          </Badge>
          <Button
            size='sm'
            variant='outline'
            className='h-6 text-xs gap-1 border-primary/20 hover:bg-primary/10 cursor-pointer'
            onClick={handleCopyCode}
            title='Copy code'
          >
            <Copy className='h-3 w-3' /> Copy
          </Button>
          <Button
            size='sm'
            variant='outline'
            className='h-6 text-xs gap-1 border-primary/20 hover:bg-primary/10 cursor-pointer'
            onClick={handleCopyLink}
            title='Copy invite link'
          >
            <Link2 className='h-3 w-3' /> Link
          </Button>
          <ReunionQrDialog code={reunion.code} />
          <Badge variant='secondary'>
            {reunion.isActive ? 'Active' : 'Closed'}
          </Badge>
          {isAdmin && (
            <Badge
              variant='outline'
              className='gap-1 border-amber-500/40 text-amber-500'
            >
              <Crown className='h-3 w-3' /> Admin
            </Badge>
          )}
          <ReunionStatsDialog reunionId={reunion._id} />
          <ReunionSocialDialog
            currentUserId={currentUser._id}
            bench={bench}
            groups={groups}
            pendingFriendRequests={pendingFriendRequests}
            friendshipStatuses={friendshipStatuses}
            onStatusChange={handleStatusChange}
            onRefreshSocial={loadSocial}
          />
          <ReunionInviteDialog
            reunionId={reunion._id}
            friends={friends}
            onOpen={loadSocial}
          />
        </div>
      </div>
      <div className='flex items-center justify-center md:justify-end gap-2 w-full md:w-auto'>
        {isAdmin && (
          <Button
            variant='outline'
            size='sm'
            className='cursor-pointer gap-2'
            onClick={handleToggleActive}
          >
            {reunion.isActive ? (
              <>
                <Lock className='h-4 w-4' />
                <span className='text-xs font-medium'>Close</span>
              </>
            ) : (
              <>
                <Unlock className='h-4 w-4' />
                <span className='text-xs font-medium'>Reopen</span>
              </>
            )}
          </Button>
        )}
        <Button
          variant='ghost'
          size='sm'
          className='text-destructive hover:bg-destructive/10 cursor-pointer gap-2'
          title='Leave Reunion'
          onClick={handleLeave}
        >
          <DoorOpen className='h-4 w-4' />
          <span className='text-xs font-medium'>Leave</span>
        </Button>
      </div>
    </header>
  );
}
