'use client';
import { useState } from 'react';
import { reportNote } from '@/app/actions';

export default function ReportButton({ itemId }: { itemId: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="link sm"
      disabled={done}
      onClick={async () => {
        setDone(true);
        await reportNote(itemId);
      }}
    >
      {done ? 'Reported, thanks' : 'Report'}
    </button>
  );
}
