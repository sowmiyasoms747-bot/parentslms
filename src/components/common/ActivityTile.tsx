import {
  Award,
  BookOpen,
  CircleUser,
  ClipboardCheck,
  FileText,
  Gamepad2,
  HelpCircle,
  Megaphone,
  PlayCircle,
  Trophy,
  Video,
} from 'lucide-react';
import { cn } from '@/utils/cn';

export type TileKind =
  | 'theory'
  | 'video'
  | 'live'
  | 'game'
  | 'badge'
  | 'quiz'
  | 'assignment'
  | 'exam'
  | 'account'
  | 'results'
  | 'announcement';

const MAP: Record<TileKind, { bg: string; fg: string; Icon: typeof BookOpen }> = {
  theory: { bg: '#E9F0FF', fg: '#1650D8', Icon: BookOpen },
  video: { bg: '#FDECEC', fg: '#C0262D', Icon: PlayCircle },
  live: { bg: '#FDECEC', fg: '#C0262D', Icon: Video },
  game: { bg: '#E5F6EE', fg: '#0F7B4F', Icon: Gamepad2 },
  badge: { bg: '#E5F6EE', fg: '#0F7B4F', Icon: Award },
  quiz: { bg: '#FFF3DC', fg: '#8A5300', Icon: HelpCircle },
  assignment: { bg: '#FFF3DC', fg: '#8A5300', Icon: FileText },
  exam: { bg: '#FFF3DC', fg: '#8A5300', Icon: ClipboardCheck },
  results: { bg: '#E5F6EE', fg: '#0F7B4F', Icon: Trophy },
  account: { bg: '#EFEAFB', fg: '#5B3DB8', Icon: CircleUser },
  announcement: { bg: '#E9F0FF', fg: '#1650D8', Icon: Megaphone },
};

export function ActivityTile({
  kind,
  size = 36,
  className,
}: {
  kind: TileKind;
  size?: number;
  className?: string;
}) {
  const { bg, fg, Icon } = MAP[kind];
  return (
    <span
      aria-hidden
      className={cn('inline-flex shrink-0 items-center justify-center rounded-[10px]', className)}
      style={{ width: size, height: size, backgroundColor: bg, color: fg }}
    >
      <Icon style={{ width: size * 0.5, height: size * 0.5 }} />
    </span>
  );
}
