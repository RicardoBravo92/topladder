'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { sendReunionInvite } from '@/lib/actions/friend.actions';
import type { Player } from './types';

interface ReunionInviteDialogProps {
  reunionId: string;
  friends: Player[];
  onOpen: () => Promise<void>;
}

export function ReunionInviteDialog({
  reunionId,
  friends,
  onOpen,
}: ReunionInviteDialogProps) {
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      void onOpen();
    }
  };

  const handleInvite = (friend: Player) => {
    startTransition(async () => {
      try {
        await sendReunionInvite(reunionId, friend._id);
        toast.success(`Invite sent to ${friend.username}!`);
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
          className='h-6 text-xs gap-1 border-primary/20 hover:bg-primary/10 cursor-pointer'
        >
          <UserPlus className='h-3 w-3' /> Invite Friends
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite Your Friends</DialogTitle>
        </DialogHeader>
        <div className='space-y-4 pt-4'>
          <div className='grid gap-3'>
            {friends.map((f) => (
              <div
                key={f._id}
                className='flex items-center justify-between p-2 rounded-lg bg-secondary/20'
              >
                <div className='flex items-center gap-2'>
                  <Avatar className='h-8 w-8'>
                    <AvatarImage src={f.photo} />
                    <AvatarFallback>{f.username[0]}</AvatarFallback>
                  </Avatar>
                  <span className='text-sm font-medium'>{f.username}</span>
                </div>
                <Button size='sm' onClick={() => handleInvite(f)}>
                  Invite to Reunion
                </Button>
              </div>
            ))}
            {friends.length === 0 && (
              <p className='text-center text-sm text-muted-foreground py-8'>
                You don&apos;t have friends yet. Add them from the reunion or
                the home page!
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
