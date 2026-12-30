'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Users, UserCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  sendFriendRequestById,
  respondToFriendRequest,
} from '@/lib/actions/friend.actions';
import type { Player, FriendRequest, ReunionData } from './types';

interface ReunionSocialDialogProps {
  currentUserId: string;
  bench: ReunionData['bench'];
  groups: ReunionData['groups'];
  pendingFriendRequests: FriendRequest[];
  friendshipStatuses: Record<string, string>;
  onStatusChange: (targetId: string, status: string) => void;
  onRefreshSocial: () => Promise<void>;
}

export function ReunionSocialDialog({
  currentUserId,
  bench,
  groups,
  pendingFriendRequests,
  friendshipStatuses,
  onStatusChange,
  onRefreshSocial,
}: ReunionSocialDialogProps) {
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();

  const otherPlayers = [
    ...bench.players,
    ...groups.flatMap((g) => g.members),
  ].filter(
    (p: Player, i: number, self: Player[]) =>
      p._id !== currentUserId && self.findIndex((s) => s._id === p._id) === i,
  );

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      void onRefreshSocial();
    }
  };

  const handleAddFriend = (targetId: string, targetName: string) => {
    startTransition(async () => {
      try {
        await sendFriendRequestById(targetId);
        toast.success(`Friend request sent to ${targetName}!`);
        onStatusChange(targetId, 'pending');
      } catch (error: unknown) {
        const err = error as Error;
        toast.error(err.message);
      }
    });
  };

  const handleRespondToFriend = (
    id: string,
    status: 'accepted' | 'rejected',
  ) => {
    startTransition(async () => {
      try {
        await respondToFriendRequest(id, status);
        toast.success(
          status === 'accepted'
            ? 'Friend request accepted!'
            : 'Friend request rejected',
        );
        await onRefreshSocial();
      } catch (error: unknown) {
        const err = error as Error;
        toast.error(err.message);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          size='sm'
          variant='outline'
          className='h-6 text-xs gap-1 border-primary/20 hover:bg-primary/10 cursor-pointer relative'
        >
          <Users className='h-3 w-3' /> Social
          {pendingFriendRequests.length > 0 && (
            <span className='absolute -top-1 -right-1 flex h-3 w-3'>
              <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75' />
              <span className='relative inline-flex rounded-full h-3 w-3 bg-destructive' />
            </span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className='max-w-md'>
        <DialogHeader>
          <DialogTitle>Social Management</DialogTitle>
        </DialogHeader>
        <div className='space-y-6 pt-4'>
          {pendingFriendRequests.length > 0 && (
            <div className='space-y-3'>
              <h4 className='text-xs font-bold text-destructive uppercase tracking-wider'>
                Friend Requests
              </h4>
              <div className='grid gap-2'>
                {pendingFriendRequests.map((r) => (
                  <div
                    key={r._id}
                    className='flex items-center justify-between p-3 rounded-xl bg-destructive/5 border border-destructive/10'
                  >
                    <div className='flex items-center gap-3'>
                      <Avatar className='h-8 w-8'>
                        <AvatarImage src={r.requester.photo} />
                        <AvatarFallback>{r.requester.username[0]}</AvatarFallback>
                      </Avatar>
                      <span className='text-sm font-medium'>
                        {r.requester.username}
                      </span>
                    </div>
                    <div className='flex gap-1'>
                      <Button
                        size='icon'
                        variant='ghost'
                        aria-label={`Accept friend request from ${r.requester.username}`}
                        className='h-8 w-8 text-green-500 hover:bg-green-500/10'
                        onClick={() => handleRespondToFriend(r._id, 'accepted')}
                      >
                        <UserCheck className='h-4 w-4' />
                      </Button>
                      <Button
                        size='icon'
                        variant='ghost'
                        aria-label={`Reject friend request from ${r.requester.username}`}
                        className='h-8 w-8 text-destructive hover:bg-destructive/10'
                        onClick={() => handleRespondToFriend(r._id, 'rejected')}
                      >
                        <UserPlus className='h-4 w-4 rotate-45' />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className='space-y-3'>
            <h4 className='text-xs font-bold text-muted-foreground uppercase tracking-wider'>
              Players in Reunion
            </h4>
            <ScrollArea className='h-[200px] rounded-lg border border-border/50 p-2'>
              <div className='grid gap-2'>
                {otherPlayers.map((p) => {
                  const status = friendshipStatuses[p._id];
                  return (
                    <div
                      key={p._id}
                      className='flex items-center justify-between p-2 rounded-lg hover:bg-secondary/10 transition-colors'
                    >
                      <div className='flex items-center gap-2'>
                        <Avatar className='h-8 w-8'>
                          <AvatarImage src={p.photo} />
                          <AvatarFallback>{p.username[0]}</AvatarFallback>
                        </Avatar>
                        <span className='text-sm font-medium'>{p.username}</span>
                      </div>
                      {status === 'accepted' ? (
                        <Badge
                          variant='secondary'
                          className='gap-1 bg-green-500/10 text-green-500 border-green-500/20'
                        >
                          <UserCheck className='h-3 w-3' /> Friends
                        </Badge>
                      ) : status === 'pending' ? (
                        <Badge variant='outline' className='animate-pulse'>
                          Pending
                        </Badge>
                      ) : (
                        <Button
                          size='sm'
                          variant='ghost'
                          className='h-8 text-primary hover:bg-primary/10'
                          onClick={() => handleAddFriend(p._id, p.username)}
                        >
                          Add Friend
                        </Button>
                      )}
                    </div>
                  );
                })}
                {otherPlayers.length === 0 && (
                  <p className='text-center text-xs text-muted-foreground py-8'>
                    No other players here yet.
                  </p>
                )}
              </div>
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
