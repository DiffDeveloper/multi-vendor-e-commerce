import { ProfileSettingsContent } from "@/features/auth/profile-settings-content";

export default function VendorAccountPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Vendor Account</h1>
      <p className="text-sm text-muted-foreground">
        Manage your profile without leaving Diff Vendor Console.
      </p>
      <ProfileSettingsContent
        dashboardHref="/vendor/dashboard"
        dashboardLabel="Back to Vendor Dashboard"
      />
    </div>
  );
}
