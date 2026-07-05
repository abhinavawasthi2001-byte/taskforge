'use client';

import { AvatarUploader } from '@/components/auth/AvatarUploader';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { EditProfileForm } from '@/components/auth/EditProfileForm';
import { ProfileCard } from '@/components/auth/ProfileCard';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Loader } from '@/components/ui/Loader';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();

  if (!user) {
    return <Loader fullScreen description="Loading profile…" />;
  }

  return (
    <div>
      <PageHeader title="My Profile" subtitle="Manage your personal information and security" />

      <Tabs
        items={[
          {
            key: 'overview',
            label: 'Overview',
            children: (
              <DashboardCard>
                <ProfileCard user={user} />
              </DashboardCard>
            ),
          },
          {
            key: 'edit',
            label: 'Edit Profile',
            children: (
              <>
                <DashboardCard title="Avatar" style={{ marginBottom: 'var(--tf-space-5)' }}>
                  <AvatarUploader />
                </DashboardCard>
                <DashboardCard title="Personal information">
                  <EditProfileForm />
                </DashboardCard>
              </>
            ),
          },
          {
            key: 'password',
            label: 'Change Password',
            children: (
              <DashboardCard>
                <ChangePasswordForm />
              </DashboardCard>
            ),
          },
        ]}
      />
    </div>
  );
}
