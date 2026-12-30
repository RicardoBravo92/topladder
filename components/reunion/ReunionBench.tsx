'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Users, UserMinus, UserPlus, Crown, Check } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useConfirm } from '@/hooks/use-confirm';
import { kickPlayer } from '@/lib/actions/reunion.actions';
import { createGroup } from '@/lib/actions/game.actions';
import type { Player, ReunionData } from './types';

interface ReunionBenchProps {
  reunion: ReunionData['reunion'];
  bench: ReunionData['bench'];
  currentUser: Player;
  isAdmin: boolean;
  refresh: () => void;
}

export function ReunionBench({
  reunion,
  bench,
  currentUser,
  isAdmin,
  refresh,
}: ReunionBenchProps) {
  const [isPending, startTransition] = useTransition();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const confirm = useConfirm();

  const isGroupMode = reunion.gameMode === 'group';
  const requiredGroupSize = reunion.groupSize ?? 2;

  const togglePlayer = (playerId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(playerId)) {
        return prev.filter((id) => id !== playerId);
      }
      if (prev.length >= requiredGroupSize) {
        return prev;
      }
      return [...prev, playerId];
    });
  };

  const handleKick = async (targetUserId: string, targetName: string) => {
    const ok = await confirm({
      title: 'Kick Player',
      description: `Are you sure you want to kick ${targetName}?`,
      confirmText: 'Kick',
      destructive: true,
    });
    if (!ok) return;
    startTransition(async () => {
      try {
        await kickPlayer(reunion._id, targetUserId);
        toast.success(`${targetName} has been kicked`);
        refresh();
      } catch (error: unknown) {
        const err = error as Error;
        toast.error(err.message);
      }
    });
  };

  const handleCreateGroup = () => {
    if (selectedIds.length !== requiredGroupSize) return;
    startTransition(async () => {
      try {
        await createGroup(reunion._id, selectedIds);
        setCreateGroupOpen(false);
        setSelectedIds([]);
        toast.success('Group created and queued!');
        refresh();
      } catch (error: unknown) {
        const err = error as Error;
        toast.error(err.message);
      }
    });
  };

  const handleGoToQueue = () => {
    const queueSection = document.getElementById('queue-section');
    if (queueSection) {
      queueSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    startTransition(async () => {
      try {
        await createGroup(reunion._id, [currentUser._id]);
        toast.success('You are now in the queue!');
        refresh();
      } catch (error: unknown) {
        const err = error as Error;
        toast.error(err.message);
      }
    });
  };

  return (
    <section className='md:col-span-3 flex flex-col gap-4'>
      <Card className='flex-1 bg-card/40 backdrop-blur border-primary/10 overflow-hidden flex flex-col'>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='flex items-center gap-2 text-lg'>
            <Users className='h-5 w-5 text-primary' /> Bench
          </CardTitle>
          <Badge>{bench.players.length}</Badge>
        </CardHeader>
        <CardContent className='flex-1 p-0'>
          <ScrollArea className='h-[300px] md:h-full px-4'>
            <div className='space-y-3 py-2'>
              {bench.players.map((p: Player) => (
                <div
                  key={p._id}
                  className='flex items-center justify-between p-2 rounded-lg hover:bg-secondary/20 transition-colors group'
                >
                  <div className='flex items-center gap-3'>
                    <Avatar className='h-8 w-8'>
                      <AvatarImage src={p.photo} />
                      <AvatarFallback>{p.username[0]}</AvatarFallback>
                    </Avatar>
                    <span className='text-sm font-medium flex items-center gap-1.5'>
                      {p.username}
                      {p._id === reunion.admin._id && (
                        <Crown
                          className='h-3.5 w-3.5 text-amber-500'
                          aria-label='Admin'
                        />
                      )}
                    </span>
                  </div>
                  {isAdmin && p._id !== currentUser._id && (
                    <Button
                      size='icon'
                      variant='ghost'
                      aria-label={`Kick ${p.username}`}
                      className='h-7 w-7 text-destructive md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 transition-opacity cursor-pointer'
                      onClick={() => handleKick(p._id, p.username)}
                      disabled={isPending}
                    >
                      <UserMinus className='h-4 w-4' />
                    </Button>
                  )}
                </div>
              ))}
              {bench.players.length === 0 && (
                <p className='text-center text-muted-foreground text-sm py-4'>
                  Bench is empty
                </p>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {isGroupMode ? (
        <Dialog
          open={createGroupOpen}
          onOpenChange={(open) => {
            setCreateGroupOpen(open);
            if (!open) setSelectedIds([]);
          }}
        >
          <DialogTrigger asChild>
            <Button
              className='w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg shadow-primary/20 cursor-pointer'
              disabled={isPending}
            >
              <UserPlus className='mr-2 h-4 w-4' /> Form Group ({requiredGroupSize})
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                Create New Group ({selectedIds.length}/{requiredGroupSize})
              </DialogTitle>
            </DialogHeader>
            <div className='space-y-4 pt-4'>
              <p className='text-xs text-muted-foreground'>
                Select exactly {requiredGroupSize} players from the bench (including yourself).
              </p>
              <ScrollArea className='h-[240px] rounded-lg border border-border/50 p-2'>
                <div className='space-y-2'>
                  {bench.players.map((p: Player) => {
                    const isSelected = selectedIds.includes(p._id);
                    const disabled = !isSelected && selectedIds.length >= requiredGroupSize;
                    return (
                      <button
                        key={p._id}
                        type='button'
                        aria-pressed={isSelected}
                        onClick={() => togglePlayer(p._id)}
                        disabled={disabled}
                        className={`w-full flex items-center justify-between p-2 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          isSelected
                            ? 'border-primary bg-primary/10'
                            : 'border-border/50 hover:bg-secondary/20'
                        }`}
                      >
                        <div className='flex items-center gap-2'>
                          <Avatar className='h-8 w-8'>
                            <AvatarImage src={p.photo} />
                            <AvatarFallback>{p.username[0]}</AvatarFallback>
                          </Avatar>
                          <span className='text-sm font-medium'>{p.username}</span>
                        </div>
                        {isSelected && <Check className='h-4 w-4 text-primary' />}
                      </button>
                    );
                  })}
                  {bench.players.length === 0 && (
                    <p className='text-center text-xs text-muted-foreground py-6'>
                      No players on the bench.
                    </p>
                  )}
                </div>
              </ScrollArea>
              <Button
                onClick={handleCreateGroup}
                disabled={selectedIds.length !== requiredGroupSize || isPending}
                className='w-full cursor-pointer'
              >
                Create & Queue
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : bench.players.some((p: Player) => p._id === currentUser._id) ? (
        <Button
          onClick={handleGoToQueue}
          disabled={isPending}
          className='w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg shadow-primary/20 cursor-pointer'
        >
          Go to Queue
        </Button>
      ) : null}
    </section>
  );
}
