'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  ListPlus,
  CheckSquare,
  FileText,
  Award,
  ClipboardCheck,
  Users,
  Calendar,
  BarChart3,
  Layers,
  Menu,
  X,
} from 'lucide-react';

export type ClpiPermissionAction = 'view' | 'create' | 'edit' | 'delete';

export const checkClpiNavPermission = (
  userPermissions: string[] | undefined,
  moduleId: string,
  action: ClpiPermissionAction = 'view'
): boolean => {
  if (!userPermissions || !Array.isArray(userPermissions)) return false;
  if (userPermissions.includes(`${moduleId}:${action}`)) return true;
  const hasExplicit = userPermissions.some((p) => p.startsWith(`${moduleId}:`));
  if (!hasExplicit && userPermissions.includes(moduleId)) {
    return true;
  }
  return false;
};

interface ClpiNavItem {
  label: string;
  href: string;
  moduleId: string;
  icon: any;
  exact: boolean;
  badge?: string;
}

interface ClpiSidebarProps {
  permissions: string[];
  pendingReviewCount: number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export default function ClpiSidebar({
  permissions,
  pendingReviewCount,
  isOpen,
  setIsOpen,
}: ClpiSidebarProps) {
  const pathname = usePathname();

  const navigationGroups: { group: string; items: ClpiNavItem[] }[] = [
    {
      group: 'TỔNG QUAN',
      items: [
        {
          label: 'Trang chủ cán bộ',
          href: '/clpi-models',
          moduleId: 'clpi-dashboard',
          icon: Home,
          exact: true,
        },
      ],
    },
    {
      group: 'CÔNG VIỆC',
      items: [
        {
          label: 'Công việc của tôi',
          href: '/clpi-models/tasks',
          moduleId: 'clpi-tasks',
          icon: CheckSquare,
          exact: false,
        },
        {
          label: 'Báo cáo công tác tháng',
          href: '/clpi-models/monthly-report',
          moduleId: 'clpi-reports',
          icon: FileText,
          exact: false,
        },
      ],
    },
    {
      group: 'CLPI TỰ ĐÁNH GIÁ',
      items: [
        {
          label: 'Tự đánh giá CLPI',
          href: '/clpi-models/self-assessment',
          moduleId: 'clpi-self-eval',
          icon: Award,
          exact: false,
        },
        {
          label: 'Hồ sơ đánh giá đã nộp',
          href: '/clpi-models/evaluations/eval_current',
          moduleId: 'clpi-evaluations',
          icon: FileText,
          exact: true,
        },
        {
          label: 'Kết quả CLPI cá nhân',
          href: '/clpi-models/evaluations/eval_current/result',
          moduleId: 'clpi-results',
          icon: Award,
          exact: true,
        },
      ],
    },
    {
      group: 'QUẢN LÝ & KIỂM TRA',
      items: [
        {
          label: 'Quản lý & Giao việc',
          href: '/clpi-models/assign-tasks',
          moduleId: 'clpi-assign-tasks',
          icon: ListPlus,
          exact: true,
        },
        {
          label: 'Hồ sơ chờ đánh giá',
          href: '/clpi-models/review',
          moduleId: 'clpi-reviews',
          icon: ClipboardCheck,
          exact: false,
          badge: pendingReviewCount > 0 ? String(pendingReviewCount) : undefined,
        },
        {
          label: 'Đơn vị của tôi',
          href: '/clpi-models/unit-dashboard',
          moduleId: 'clpi-unit-dashboard',
          icon: Users,
          exact: false,
        },
      ],
    },
    {
      group: 'QUẢN TRỊ BTV & HỆ THỐNG',
      items: [
        {
          label: 'Bảng điều khiển BTV',
          href: '/clpi-models/admin-dashboard',
          moduleId: 'clpi-admin-dashboard',
          icon: BarChart3,
          exact: false,
        },
        {
          label: 'Chu kỳ đánh giá',
          href: '/clpi-models/cycles',
          moduleId: 'clpi-cycles',
          icon: Calendar,
          exact: false,
        },
        {
          label: 'Bộ chỉ số & Trọng số',
          href: '/clpi-models/indicators',
          moduleId: 'clpi-indicators',
          icon: Layers,
          exact: false,
        },
        {
          label: 'Báo cáo & Thống kê',
          href: '/clpi-models/analytics',
          moduleId: 'clpi-analytics',
          icon: FileText,
          exact: false,
        },
      ],
    },
  ];

  const isItemAllowed = (item: ClpiNavItem) => {
    if (item.moduleId === 'clpi-assign-tasks') {
      return (
        checkClpiNavPermission(permissions, item.moduleId, 'view') ||
        checkClpiNavPermission(permissions, item.moduleId, 'create') ||
        checkClpiNavPermission(permissions, item.moduleId, 'edit')
      );
    }
    return checkClpiNavPermission(permissions, item.moduleId, 'view');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-3.5 left-3 z-50 p-2 bg-[#0054a5] text-white rounded-xl shadow-md border-none cursor-pointer flex items-center justify-center active:scale-95"
        aria-label="Toggle Menu"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden animate-in fade-in duration-200"
        />
      )}

      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-64 bg-[#0054a5] text-white min-h-screen flex flex-col shrink-0
          transition-transform duration-300 ease-in-out shadow-xl lg:shadow-none
          overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="p-4 text-[18px] sm:text-[19px] text-center font-bold leading-snug tracking-tight">
          HỆ THỐNG ĐÁNH GIÁ <br /> NĂNG LỰC CÁN BỘ
        </div>

        <div className="text-center">
          <div className="inline-block px-6 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-full shadow-xl transition-all duration-300 ease-out hover:scale-105 hover:shadow-2xl">
            <p className="text-xs sm:text-sm font-bold text-white tracking-[0.2em] drop-shadow-md">
              SE-UIT-VNUHCM
            </p>
          </div>
        </div>

        <nav className="flex-1 mt-6 overflow-y-auto px-3 pb-6 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {navigationGroups.map((group) => {
            const visibleItems = group.items.filter(isItemAllowed);
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.group} className="mb-4">
                <p className="px-4 text-[10px] font-black uppercase text-white/50 tracking-wider mb-1.5">
                  {group.group}
                </p>
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const isActive = item.exact
                      ? pathname === item.href
                      : pathname === item.href ||
                        (item.href !== '/clpi-models' && pathname.startsWith(`${item.href}/`));
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setIsOpen(false)}
                        className={`
                          flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group no-underline
                          ${
                            isActive
                              ? 'bg-white/15 border border-white/30 shadow-lg translate-x-1'
                              : 'hover:bg-white/10 border border-transparent'
                          }
                        `}
                      >
                        <Icon
                          size={19}
                          className={`shrink-0 transition-colors ${
                            isActive ? 'text-white' : 'text-white/60 group-hover:text-white'
                          }`}
                        />
                        <span
                          className={`text-xs sm:text-sm truncate transition-all ${
                            isActive ? 'font-bold text-white' : 'text-white/80 group-hover:text-white'
                          }`}
                        >
                          {item.label}
                        </span>

                        {isActive ? (
                          <div className="ml-auto shrink-0 w-1.5 h-5 bg-white rounded-full shadow-[0_0_8px_rgba(255,255,255,0.6)]" />
                        ) : item.badge ? (
                          <span className="ml-auto shrink-0 px-2 py-0.5 bg-amber-400 text-slate-900 font-extrabold rounded-md text-[10px]">
                            {item.badge}
                          </span>
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}