'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { getReunionStats } from '@/lib/actions/game.actions';
import type { ReunionStatsDto } from '@/lib/types';

interface ReunionStatsDialogProps {
  reunionId: string;
}

export function ReunionStatsDialog({ reunionId }: ReunionStatsDialogProps) {
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState<ReunionStatsDto | null>(null);
  const [loading, setLoading] = useState(false);

  const handleOpenChange = async (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) return;
    setLoading(true);
    try {
      const result = await getReunionStats(reunionId);
      setStats(result);
    } catch {
      toast.error('Failed to load match history');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          size='sm'
          variant='outline'
          className='h-6 text-xs gap-1 border-primary/20 hover:bg-primary/10 cursor-pointer'
        >
          <Trophy className='h-3 w-3' /> Stats
        </Button>
      </DialogTrigger>
      <DialogContent className='max-w-md'>
        <DialogHeader>
          <DialogTitle>Leaderboard & History</DialogTitle>
        </DialogHeader>
        {loading ? (
          <p className='text-sm text-muted-foreground text-center py-6'>
            Loading stats...
          </p>
        ) : (
          <div className='space-y-6 pt-2'>
            <div className='space-y-2'>
              <h4 className='text-xs font-bold text-muted-foreground uppercase tracking-wider'>
                Leaderboard
              </h4>
              {stats && stats.leaderboard.length > 0 ? (
                <div className='space-y-1.5'>
                  {stats.leaderboard.map((entry, idx) => (
                    <div
                      key={entry.groupId}
                      className='flex items-center justify-between p-2 rounded-lg bg-secondary/20'
                    >
                      <div className='flex items-center gap-2'>
                        <span className='text-xs font-bold text-primary w-5'>
                          #{idx + 1}
                        </span>
                        <span className='text-sm font-medium'>{entry.name}</span>
                      </div>
                      <span className='text-xs text-muted-foreground font-mono'>
                        {entry.wins}W - {entry.losses}L
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className='text-xs text-muted-foreground py-2'>
                  No finished matches yet.
                </p>
              )}
            </div>
            <div className='space-y-2'>
              <h4 className='text-xs font-bold text-muted-foreground uppercase tracking-wider'>
                Recent Matches
              </h4>
              <ScrollArea className='h-[180px] rounded-lg border border-border/50 p-2'>
                {stats && stats.history.length > 0 ? (
                  <div className='space-y-2'>
                    {stats.history.map((m) => (
                      <div
                        key={m._id}
                        className='p-2 rounded-lg bg-card border border-border/40 text-xs flex items-center justify-between gap-2'
                      >
                        <span className='truncate'>
                          {m.groupAName} vs {m.groupBName}
                        </span>
                        {m.winnerName && (
                          <Badge variant='secondary' className='shrink-0'>
                            {m.winnerName}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className='text-xs text-muted-foreground text-center py-6'>
                    No match history yet.
                  </p>
                )}
              </ScrollArea>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
