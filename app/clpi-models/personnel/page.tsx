'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, ShieldCheck, ShieldAlert, ArrowLeft } from 'lucide-react';
import { useClpiPermissions } from '@/hooks/useClpiPermissions';
import PersonnelTab from './components/PersonnelTab';
import ClpiRolesTab from './components/ClpiRolesTab';

export default function ClpiPersonnelPage() {
  const router = useRouter();
  const { loading, canView, canCreate, canEdit, canDelete } =
    useClpiPermissions('clpi-personnel');

  const [activeTab, setActiveTab] = useState<'personnel' | 'roles'>('personnel');

  if (loading) {
    return (
      <div className="space-y-6 p-2 animate-pulse">
        <div className="h-12 w-80 bg-slate-200 rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-slate-100 rounded-2xl" />
          ))}
        </div>
        <div className="h-96 bg-slate-100 rounded-3xl" />
      </div>
    );
  }

  // Chặn truy cập trực tiếp bằng URL nếu không có quyền xem
  if (!canView) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 text-black">
        <div className="max-w-md w-full bg-white rounded-3xl border border-rose-100 shadow-xl p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center shadow-inner">
            <ShieldAlert size={34} />
          </div>
          <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">
            Không có quyền truy cập
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            Vai trò làm việc hiện tại của bạn không được cấp quyền truy cập phân hệ{' '}
            <span className="font-bold text-slate-700">Nhân sự & Phân quyền CLPI</span>.
          </p>
          <button
            type="button"
            onClick={() => router.push('/clpi-models')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#0054a5] hover:bg-blue-700 text-white font-bold rounded-2xl text-xs uppercase tracking-wider border-none cursor-pointer shadow-md"
          >
            <ArrowLeft size={16} /> Quay lại trang chủ CLPI
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300 text-black">
      {/* HEADER */}
      <div className="flex items-center gap-3 border-b-2 border-[#0054a5] pb-3.5">
        <div className="p-2.5 bg-[#0054a5] rounded-2xl text-white shadow-md shadow-blue-500/20">
          <Users size={24} />
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-black uppercase text-[#0054a5] tracking-tight">
            Nhân sự & Phân quyền CLPI
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-0.5">
            Quản lý cán bộ tham gia đánh giá, chức vụ kiêm nhiệm và ma trận phân quyền 4 vai trò CLPI
          </p>
        </div>
      </div>

      {/* TABS NAVIGATION GIỐNG BÊN CHÍNH */}
      <div className="flex items-center gap-6 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setActiveTab('personnel')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm transition-all border-b-2 cursor-pointer bg-transparent ${
            activeTab === 'personnel'
              ? 'border-[#0054a5] text-[#0054a5]'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          <Users size={18} />
          <span>Nhân sự tham gia CLPI</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          className={`flex items-center gap-2 pb-3 font-bold text-sm transition-all border-b-2 cursor-pointer bg-transparent ${
            activeTab === 'roles'
              ? 'border-[#0054a5] text-[#0054a5]'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          <ShieldCheck size={18} />
          <span>Vai trò & Phân quyền CLPI</span>
        </button>
      </div>

      {activeTab === 'personnel' ? (
        <PersonnelTab
          canCreate={canCreate}
          canEdit={canEdit}
          canDelete={canDelete}
        />
      ) : (
        <ClpiRolesTab canEdit={canEdit} />
      )}
    </div>
  );
}