import { ProfileSettingsContent } from "@/features/auth/profile-settings-content";

export default function AdminAccountPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Admin Account</h1>
      <p className="text-sm text-muted-foreground">
        Manage your profile while staying inside Diff Ops.
      </p>
      <ProfileSettingsContent
        dashboardHref="/admin/dashboard"
        dashboardLabel="Back to Admin Dashboard"
      />
    </div>
  );
}
