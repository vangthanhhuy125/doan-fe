'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import ClpiSidebar, { checkClpiNavPermission } from './ClpiSidebar';
import ClpiHeader, { CycleOption, ClpiUserProfile } from './ClpiHeader';

export default function ClpiPortalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [cycles, setCycles] = useState<CycleOption[]>([]);
  const [selectedCycle, setSelectedCycle] = useState('');
  const [pendingReviewCount, setPendingReviewCount] = useState<number>(0);

  const [userProfile, setUserProfile] = useState<ClpiUserProfile>({
    fullName: 'Cán bộ Đoàn',
    position: 'Cán bộ Đoàn - Hội',
    avatar: '',
    clpiGroupNames: [],
  });

  const syncAccessAndPermissions = useCallback(async () => {
    const token = localStorage.getItem('token') || '';
    let userId = '';

    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const parsed = JSON.parse(userStr);
        const u = parsed.user || parsed;
        userId = String(u.user_id || u._id || u.id || '').trim();

        const posList =
          Array.isArray(u.positions) && u.positions.length > 0
            ? u.positions.join(', ')
            : u.chuc_vu || u.position || u.roleTitle || 'Cán bộ Đoàn - Hội';

        setUserProfile((prev) => ({
          ...prev,
          fullName: u.full_name || u.displayName || u.name || u.username || 'Cán bộ Đoàn',
          position: posList,
          avatar: u.image_url || u.avatar || '',
        }));
      }
    } catch {}

    const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
    if (!apiUrl) return;

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (userId) headers['x-user-id'] = userId;

    try {
      const accessRes = await fetch(`${apiUrl}/clpi/my-access`, { headers });
      if (accessRes.ok) {
        const accessData = await accessRes.json();
        const nextPerms = Array.isArray(accessData?.permissions) ? accessData.permissions : [];
        const groupNames = Array.isArray(accessData?.groupNames) ? accessData.groupNames : [];

        setPermissions(nextPerms);
        setUserProfile((prev) => ({
          ...prev,
          clpiGroupNames: groupNames,
        }));

        const routeModuleMap: { prefix: string; moduleId: string }[] = [
          { prefix: '/clpi-models/assign-tasks', moduleId: 'clpi-assign-tasks' },
          { prefix: '/clpi-models/review', moduleId: 'clpi-reviews' },
          { prefix: '/clpi-models/unit-dashboard', moduleId: 'clpi-unit-dashboard' },
          { prefix: '/clpi-models/admin-dashboard', moduleId: 'clpi-admin-dashboard' },
          { prefix: '/clpi-models/cycles', moduleId: 'clpi-cycles' },
          { prefix: '/clpi-models/indicators', moduleId: 'clpi-indicators' },
          { prefix: '/clpi-models/analytics', moduleId: 'clpi-analytics' },
          { prefix: '/clpi-models/monthly-report', moduleId: 'clpi-reports' },
          { prefix: '/clpi-models/self-assessment', moduleId: 'clpi-self-eval' },
          { prefix: '/clpi-models/tasks', moduleId: 'clpi-tasks' },
        ];

        const matchedRoute = routeModuleMap.find((m) => pathname.startsWith(m.prefix));
        if (matchedRoute && !checkClpiNavPermission(nextPerms, matchedRoute.moduleId, 'view')) {
          router.push('/clpi-models');
        }
      }
    } catch {}
  }, [pathname, router]);

  useEffect(() => {
    const initPortalData = async () => {
      await syncAccessAndPermissions();

      const token = localStorage.getItem('token') || '';
      let userId = '';
      try {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          const parsed = JSON.parse(userStr);
          const u = parsed.user || parsed;
          userId = String(u.user_id || u._id || u.id || '').trim();
        }
      } catch {}

      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      if (!apiUrl) return;

      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (userId) headers['x-user-id'] = userId;

      try {
        const [cyclesRes, queueRes] = await Promise.all([
          fetch(`${apiUrl}/clpi/cycles`, { headers }).catch(() => null),
          fetch(`${apiUrl}/clpi/review/queue`, { headers }).catch(() => null),
        ]);

        if (cyclesRes && cyclesRes.ok) {
          const data = await cyclesRes.json();
          const list: CycleOption[] = (Array.isArray(data) ? data : []).map((c: any) => ({
            id: String(c.id || c._id),
            name: String(c.name || '').replace(/^Chu kỳ CLPI\s+/i, ''),
            status: c.status || 'OPEN',
          }));
          setCycles(list);

          if (list.length > 0) {
            const savedCycleId = localStorage.getItem('clpi_selected_cycle');
            const matchedSaved = list.find((c) => c.id === savedCycleId);
            const openCycle = list.find((c) => c.status === 'OPEN') || list[0];
            const initialId = matchedSaved ? matchedSaved.id : openCycle.id;
            setSelectedCycle(initialId);
            localStorage.setItem('clpi_selected_cycle', initialId);
          }
        }

        if (queueRes && queueRes.ok) {
          const qData = await queueRes.json();
          const pending = (Array.isArray(qData) ? qData : []).filter((item: any) =>
            ['SUBMITTED', 'RESUBMITTED', 'UNDER_REVIEW'].includes(item.status)
          ).length;
          setPendingReviewCount(pending);
        }
      } catch {}
    };

    initPortalData();
    window.addEventListener('clpi_permissions_updated', syncAccessAndPermissions);
    return () => {
      window.removeEventListener('clpi_permissions_updated', syncAccessAndPermissions);
    };
  }, [syncAccessAndPermissions]);

  const handleCycleChange = (cycleId: string) => {
    setSelectedCycle(cycleId);
    localStorage.setItem('clpi_selected_cycle', cycleId);
    window.dispatchEvent(new CustomEvent('clpi-cycle-changed', { detail: cycleId }));
  };

  return (
    <div className="fixed inset-0 z-[100] flex bg-[#f8fafc] text-slate-800 font-sans overflow-hidden">
      <ClpiSidebar
        permissions={permissions}
        pendingReviewCount={pendingReviewCount}
        isOpen={isOpen}
        setIsOpen={setIsOpen}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <ClpiHeader
          userProfile={userProfile}
          cycles={cycles}
          selectedCycle={selectedCycle}
          onCycleChange={handleCycleChange}
        />

        <main className="flex-1 overflow-y-auto bg-[#f8fafc] flex flex-col justify-between [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div className="max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-7 flex-1">{children}</div>

          <footer className="bg-white border-t border-slate-200/80 px-4 sm:px-6 py-4 mt-8 shrink-0">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-2.5 text-center sm:text-left">
                <span className="w-2 h-2 rounded-full bg-[#0054a5] shrink-0 hidden sm:inline-block" />
                <p className="font-semibold text-slate-700">
                  © 2026{' '}
                  <span className="text-[#0054a5] font-bold">
                    Đoàn khoa – Liên Chi hội khoa Công nghệ Phần mềm
                  </span>
                  , Trường ĐH Công nghệ Thông tin - ĐHQG-HCM
                </p>
              </div>
              <div className="flex items-center gap-4 font-medium text-[11px] text-slate-400 shrink-0">
                <span>Hệ thống Chỉ số Năng lực Cán bộ (CLPI)</span>
                <span>•</span>
                <Link
                  href="/about"
                  className="text-[#0054a5] hover:underline font-semibold no-underline"
                >
                  Trang chủ Đoàn – Hội
                </Link>
              </div>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}