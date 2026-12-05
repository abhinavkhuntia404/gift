import './card.css';
import { getServerUnlockStatus } from '@/lib/christmas-unlock';
import { CARD_MARKUP } from '@/lib/card-markup';
import ChristmasCardBehavior from '@/components/ChristmasCardBehavior';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const initialUnlockStatus = getServerUnlockStatus();

  return (
    <div className="bg-surface text-on-surface font-body paper-dots min-h-[1024px] overflow-x-hidden relative">
      <div dangerouslySetInnerHTML={{ __html: CARD_MARKUP }} />
      <ChristmasCardBehavior initialUnlockStatus={initialUnlockStatus} />
    </div>
  );
}
