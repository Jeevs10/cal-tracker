import { BottomNav } from "@/components/BottomNav";
import { AchievementCelebrationProvider } from "@/components/AchievementCelebration";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AchievementCelebrationProvider>
      <div className="flex min-h-full flex-1 flex-col">
        <main className="flex-1 pb-24">{children}</main>
        <BottomNav />
      </div>
    </AchievementCelebrationProvider>
  );
}
