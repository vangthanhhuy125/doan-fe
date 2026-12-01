'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Bell,
  LogOut,
  ArrowUpRight,
  UserCircle,
  LayoutGrid,
  User,
  Layers,
} from 'lucide-react';

export interface CycleOption {
  id: string;
  name: string;
  status: string;
}

export interface ClpiUserProfile {
  fullName: string;
  position: string;
  avatar: string;
  clpiGroupNames?: string[];
}

const CYCLE_STATUS_LABELS: Record<string, string> = {
  OPEN: 'Đang diễn ra',
  REVIEWING: 'Đang thẩm định',
  COMPLETED: 'Đã công bố',
  LOCKED: 'Lưu trữ',
};

interface ClpiHeaderProps {
  userProfile: ClpiUserProfile;
  cycles: CycleOption[];
  selectedCycle: string;
  onCycleChange: (cycleId: string) => void;
}

export default function ClpiHeader({
  userProfile,
  cycles,
  selectedCycle,
  onCycleChange,
}: ClpiHeaderProps) {
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const clpiGroups = userProfile.clpiGroupNames || [];

  return (
    <header className="h-16 bg-white flex items-center justify-between px-4 sm:px-6 shadow-sm border-b border-slate-200/80 shrink-0 relative z-30">
      <div className="flex items-center gap-3 pl-11 lg:pl-0 min-w-0">
        <img
          src="/truong-doan-hoi-khoa.png"
          alt="Logo Đoàn - Hội Khoa CNPM"
          className="w-auto h-9 sm:h-10 object-contain shrink-0"
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/doankhoa.png';
          }}
        />
        <span className="font-semibold text-[#0054a5] hidden xl:block text-[14px] leading-tight truncate">
          Đoàn Thanh niên - Hội sinh viên trường Đại học Công nghệ Thông tin, ĐHQG-HCM <br />
          Đoàn khoa - Liên Chi hội khoa Công nghệ Phần mềm
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs">
          <span className="text-slate-400 font-medium hidden sm:inline">Chu kỳ:</span>
          <select
            value={selectedCycle}
            onChange={(e) => onCycleChange(e.target.value)}
            disabled={cycles.length === 0}
            className="bg-transparent font-bold text-slate-800 outline-none cursor-pointer border-none p-0 text-xs disabled:text-slate-400"
          >
            {cycles.length > 0 ? (
              cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({CYCLE_STATUS_LABELS[c.status] || c.status})
                </option>
              ))
            ) : (
              <option value="">Chưa có chu kỳ</option>
            )}
          </select>
        </div>

        <button
          type="button"
          className="relative p-2 text-slate-500 hover:text-[#0054a5] hover:bg-blue-50/80 rounded-xl transition-colors border-none bg-transparent cursor-pointer"
          title="Thông báo"
        >
          <Bell size={19} />
        </button>

        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
            className="flex items-center justify-center rounded-full transition-all focus:outline-none ring-2 ring-transparent hover:ring-[#0054a5]/30 p-0.5 cursor-pointer border-none bg-transparent"
            title={userProfile.fullName}
          >
            {userProfile.avatar ? (
              <img
                src={userProfile.avatar}
                alt={userProfile.fullName}
                className="w-10 h-10 rounded-full object-cover border-2 border-[#0054a5]"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#0054a5]/10 text-[#0054a5] flex items-center justify-center border-2 border-[#0054a5]">
                <User size={21} className="stroke-[2.2]" />
              </div>
            )}
          </button>

          {isUserDropdownOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-[11px] font-semibold text-gray-400">Tài khoản cán bộ</p>
                <p className="text-sm font-bold text-[#0054a5] truncate mt-0.5">
                  {userProfile.fullName}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {userProfile.position}
                </p>
              </div>

              <div className="px-4 py-2.5 border-b border-gray-100 bg-slate-50/70">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5">
                  <Layers size={12} className="text-[#0054a5]" />
                  <span>Nhóm quyền module CLPI</span>
                </div>
                {clpiGroups.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {clpiGroups.map((gName) => (
                      <span
                        key={gName}
                        className="px-2.5 py-1 bg-blue-50 text-[#0054a5] border border-blue-200 rounded-lg text-[11px] font-bold"
                      >
                        {gName}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Chưa gán nhóm quyền CLPI</p>
                )}
              </div>

              <div className="p-1.5 space-y-1">
                <Link
                  href="/profile"
                  onClick={() => setIsUserDropdownOpen(false)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 hover:text-[#0054a5] hover:bg-blue-50/80 rounded-xl transition-all no-underline"
                >
                  <UserCircle size={18} className="text-[#0054a5]" />
                  <span>Trang cá nhân</span>
                </Link>

                <Link
                  href="/about"
                  onClick={() => setIsUserDropdownOpen(false)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 hover:text-[#0054a5] hover:bg-blue-50/80 rounded-xl transition-all no-underline"
                >
                  <LayoutGrid size={18} className="text-[#0054a5]" />
                  <span>Website Đoàn – Hội</span>
                  <ArrowUpRight size={14} className="ml-auto text-slate-400" />
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    window.location.href = '/login';
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer border-none bg-transparent text-left"
                >
                  <LogOut size={18} />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}