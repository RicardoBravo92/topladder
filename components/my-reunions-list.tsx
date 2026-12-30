import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, CalendarDays, Crown } from 'lucide-react';
import type { ReunionSummaryDto } from '@/lib/types';

interface MyReunionsListProps {
  reunions: ReunionSummaryDto[];
  currentUserId: string;
}

export function MyReunionsList({
  reunions,
  currentUserId,
}: MyReunionsListProps) {
  if (reunions.length === 0) return null;

  return (
    <Card className='bg-card/40 backdrop-blur border-primary/10 w-full'>
      <CardHeader className='pb-3'>
        <CardTitle className='flex items-center gap-2 text-lg'>
          <CalendarDays className='h-5 w-5 text-primary' /> My Reunions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
          {reunions.map((reunion) => {
            const isAdmin = reunion.admin._id === currentUserId;
            return (
              <Link
                key={reunion._id}
                href={`/reunion/${reunion._id}`}
                className='group flex flex-col justify-between gap-3 rounded-xl border border-border/50 bg-background/50 p-4 transition-colors hover:border-primary/40 hover:bg-primary/5'
              >
                <div className='flex items-start justify-between gap-2'>
                  <div className='min-w-0'>
                    <h3 className='font-semibold truncate flex items-center gap-1.5'>
                      {reunion.name}
                      {isAdmin && (
                        <Crown
                          className='h-3.5 w-3.5 shrink-0 text-amber-500'
                          aria-label='Admin'
                        />
                      )}
                    </h3>
                    <p className='text-xs text-muted-foreground mt-0.5'>
                      Code: <span className='font-mono'>{reunion.code}</span>
                    </p>
                  </div>
                  <Badge variant={reunion.isActive ? 'secondary' : 'outline'}>
                    {reunion.isActive ? 'Active' : 'Closed'}
                  </Badge>
                </div>
                <div className='flex items-center justify-between text-xs text-muted-foreground'>
                  <span className='capitalize'>
                    {reunion.gameMode}
                    {reunion.gameMode === 'group' && reunion.groupSize
                      ? ` (${reunion.groupSize}v${reunion.groupSize})`
                      : ''}
                  </span>
                  <span className='inline-flex items-center gap-1 text-primary opacity-80 group-hover:opacity-100'>
                    Open <ArrowRight className='h-3 w-3' />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
