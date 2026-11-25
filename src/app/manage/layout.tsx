import { ManageSidebar } from "@/components/manage/manage-sidebar";
import { ManageTopbar } from "@/components/manage/manage-topbar";

export default function ManageLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-full flex-1 bg-[var(--background)]">
      <ManageSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <ManageTopbar />
        <div className="min-h-0 flex-1 overflow-y-auto pb-24">{children}</div>
      </div>
    </div>
  );
}
