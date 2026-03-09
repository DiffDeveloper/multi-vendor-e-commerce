import { ProtectedRoute } from "@/components/auth/protected-route";
import { AdminSidebar } from "@/components/layout/admin-sidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute
      requiredRoles={["ADMIN"]}
      unauthenticatedRedirectTo="/account"
      forbiddenRedirectTo="/"
    >
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row">
        <AdminSidebar />
        <main className="ops-surface flex-1 rounded-[1.8rem] p-5 md:p-7">{children}</main>
      </div>
    </ProtectedRoute>
  );
}
