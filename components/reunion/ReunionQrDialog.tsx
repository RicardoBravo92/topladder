'use client';

import { useState } from 'react';
import { QrCode } from 'lucide-react';
import QRCode from 'react-qr-code';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface ReunionQrDialogProps {
  code: string;
}

export function ReunionQrDialog({ code }: ReunionQrDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size='sm'
          variant='outline'
          className='h-6 text-xs gap-1 border-primary/20 hover:bg-primary/10 cursor-pointer'
        >
          <QrCode className='h-3 w-3' /> QR
        </Button>
      </DialogTrigger>
      <DialogContent className='max-w-xs flex flex-col items-center justify-center p-6'>
        <DialogHeader>
          <DialogTitle className='text-center mb-4'>Scan to Join</DialogTitle>
        </DialogHeader>
        <div className='bg-white p-4 rounded-xl shadow-inner border border-border'>
          <QRCode
            value={
              typeof window !== 'undefined'
                ? `${window.location.origin}/?code=${code}`
                : ''
            }
            size={200}
            style={{ height: 'auto', maxWidth: '100%', width: '100%' }}
          />
        </div>
        <p className='text-center text-sm text-muted-foreground mt-4'>
          Code: <strong className='text-primary'>{code}</strong>
        </p>
      </DialogContent>
    </Dialog>
  );
}
