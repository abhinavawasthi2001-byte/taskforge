'use client';

import { useEffect } from 'react';

import { ActivityOverviewChart } from '@/components/dashboard/ActivityOverviewChart';
import { AssignedIssuesCard } from '@/components/dashboard/AssignedIssuesCard';
import { KpiCardGrid } from '@/components/dashboard/KpiCardGrid';
import { ProjectsOverviewCard } from '@/components/dashboard/ProjectsOverviewCard';
import { RecentActivityCard } from '@/components/dashboard/RecentActivityCard';
import { SprintProgressCard } from '@/components/dashboard/SprintProgressCard';
import { UpcomingDeadlinesCard } from '@/components/dashboard/UpcomingDeadlinesCard';
import { WelcomeHeader } from '@/components/dashboard/WelcomeHeader';
import { Loader } from '@/components/ui/Loader';
import { messageHelper } from '@/components/ui/messageHelper';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardSummary } from '@/hooks/useDashboardSummary';
import { useHealthCheck } from '@/hooks/useHealthCheck';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

import styles from './dashboard.module.css';

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useDashboardSummary();
  const health = useHealthCheck();

  useEffect(() => {
    if (health.isSuccess) {
      messageHelper.success(health.data.message);
    }

    if (health.isError) {
      messageHelper.error(getErrorMessage(health.error));
    }
  }, [health.isSuccess, health.isError, health.data, health.error]);

  if (isLoading || !data) {
    return <Loader fullScreen description="Loading dashboard…" />;
  }

  return (
    <div className={styles.page}>
      <WelcomeHeader name={user?.firstName ?? ''} />

      <KpiCardGrid metrics={data.kpis} />

      <div className={styles.grid}>
        <div className={styles.column}>
          <RecentActivityCard items={data.recentActivity} />
          <SprintProgressCard sprint={data.sprint} />
        </div>
        <div className={styles.column}>
          <ProjectsOverviewCard
            breakdown={data.projectStatusBreakdown}
            total={data.totalProjects}
          />
          <UpcomingDeadlinesCard deadlines={data.deadlines} />
        </div>
        <div className={styles.column}>
          <AssignedIssuesCard issues={data.assignedIssues} />
          <ActivityOverviewChart data={data.weeklyActivity} />
        </div>
      </div>
    </div>
  );
}
