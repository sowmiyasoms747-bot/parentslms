import { Award, Coins, Flame, Star, Users } from 'lucide-react';
import { BadgeTile } from '@/components/common/BadgeTile';
import { CertificateCard } from '@/components/common/CertificateCard';
import { KpiCard } from '@/components/common/KpiCard';
import { Notice } from '@/components/common/Notice';
import { PageHeader } from '@/components/common/PageHeader';
import { ProgressBar } from '@/components/common/Progress';
import { QueryView } from '@/components/common/QueryView';
import { EmptyState } from '@/components/common/States';
import { Card, CardHeader } from '@/components/ui/card';
import { useApi } from '@/hooks/useApi';
import { t } from '@/i18n/en';
import { useBreadcrumbs, useRouteChild } from '@/layouts/ParentContext';
import { achievementsService } from './service';

export function AchievementsPage() {
  const child = useRouteChild();
  useBreadcrumbs([
    { label: 'Home', to: '/parent' },
    { label: child.firstName, to: `/parent/c/${child.id}` },
    { label: t.nav.achievements },
  ]);
  const q = useApi(() => achievementsService.get(child.id), ['achievements', child.id]);

  return (
    <QueryView q={q}>
      {(d) => {
        const total = d.xpBreakdown.reduce((a, x) => a + x.xp, 0);
        const max = Math.max(1, ...d.xpBreakdown.map((x) => x.xp));
        const earned = d.badges.filter((b) => b.earned).length;
        return (
          <div className="space-y-6">
            <PageHeader
              title={t.nav.achievements}
              subtitle={`${child.fullName}. Earned inside ALS lessons, games and quizzes.`}
            />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <KpiCard
                label="XP"
                value={d.xp.toLocaleString('en-IN')}
                sub={`+${d.xpThisWeek} this week`}
                subTone="success"
                icon={<Star />}
              />
              <KpiCard
                label="Level"
                value={`${d.level} · ${d.levelName}`}
                sub={`${d.xpToNext} XP to level ${d.level + 1}`}
                icon={<Award />}
              />
              <KpiCard
                label="Streak"
                value={`${d.streak} days`}
                sub={`Best ${d.bestStreak} days`}
                icon={<Flame />}
              />
              <KpiCard label="Treasure coins" value={d.coins} sub={t.notices.coins} icon={<Coins />} />
            </div>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <Card>
                <CardHeader
                  title="Badges"
                  subtitle={`${earned} earned · ${d.badges.length - earned} to unlock`}
                />
                <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
                  {d.badges.map((b) => (
                    <BadgeTile key={b.id} badge={b} />
                  ))}
                </div>
              </Card>
              <div className="space-y-4">
                <Card className="p-5">
                  <h2 className="font-heading text-card font-semibold">XP this week</h2>
                  <p className="text-[12.5px] text-muted">+{total} XP in total</p>
                  <ul className="mt-4 space-y-3">
                    {d.xpBreakdown.map((x) => (
                      <li key={x.label} className="grid grid-cols-[96px_1fr_48px] items-center gap-2 text-sm">
                        <span className="text-muted">{x.label}</span>
                        <ProgressBar value={Math.round((x.xp / max) * 100)} label={`${x.label} ${x.xp} XP`} />
                        <span className="text-right font-semibold text-ink">+{x.xp}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
                <Card className="p-5">
                  <h2 className="flex items-center gap-2 font-heading text-card font-semibold">
                    <Users aria-hidden className="h-5 w-5 text-primary" /> Class standing
                  </h2>
                  <p className="mt-2 font-heading text-[20px] font-bold text-ink">{d.bandNotice}</p>
                  <p className="mt-1 text-[12.5px] text-muted">{t.notices.leaderboard}</p>
                </Card>
              </div>
            </div>
            <Card>
              <CardHeader
                title="Certificates"
                subtitle="Each certificate has a QR code and a public verify page."
              />
              {d.certificates.length === 0 ? (
                <EmptyState
                  title="No certificates yet"
                  body="Certificates appear when a course is completed."
                />
              ) : (
                <div className="grid gap-3 p-5 md:grid-cols-2">
                  {d.certificates.map((c) => (
                    <CertificateCard key={c.id} cert={c} />
                  ))}
                </div>
              )}
            </Card>
            <Notice tone="neutral">
              Rewards are shown only. Redeeming coins and avatars come in Phase 2.
            </Notice>
          </div>
        );
      }}
    </QueryView>
  );
}
