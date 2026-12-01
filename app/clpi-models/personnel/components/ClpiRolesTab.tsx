'use client';

import { useState, useEffect } from 'react';
import { Users, Sliders, ShieldCheck } from 'lucide-react';
import {
  ClpiRoleDefinition,
  CLPI_MENU_ITEMS,
  DEFAULT_CLPI_ROLES,
  normalizeOfficerRoles,
} from '../types';
import ClpiRolePermissionsModal from './ClpiRolePermissionsModal';

interface Props {
  canEdit: boolean;
}

export default function ClpiRolesTab({ canEdit }: Props) {
  const [roles, setRoles] = useState<ClpiRoleDefinition[]>(DEFAULT_CLPI_ROLES);
  const [officers, setOfficers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [permissionModal, setPermissionModal] = useState<{
    open: boolean;
    role: ClpiRoleDefinition | null;
  }>({ open: false, role: null });

  const getHeaders = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const [rolesRes, persRes] = await Promise.all([
        fetch(`${apiUrl}/clpi/role-permissions`, { headers: getHeaders() }),
        fetch(`${apiUrl}/clpi/personnel`, { headers: getHeaders() }),
      ]);

      if (rolesRes.ok) {
        const list = await rolesRes.json();
        if (Array.isArray(list) && list.length > 0) {
          const merged = DEFAULT_CLPI_ROLES.map((def) => {
            const found = list.find((item: any) => item.key === def.key);
            return found
              ? {
                  ...def,
                  permissions: Array.isArray(found.permissions)
                    ? found.permissions
                    : def.permissions,
                }
              : def;
          });
          setRoles(merged);
        }
      }

      if (persRes.ok) {
        const persData = await persRes.json();
        setOfficers(Array.isArray(persData) ? persData : []);
      }
    } catch {
      setRoles(DEFAULT_CLPI_ROLES);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getMemberCount = (roleKey: string) => {
    return officers.filter((o) => normalizeOfficerRoles(o).includes(roleKey as any)).length;
  };

  const handleSavePermissions = async (roleKey: string, permissions: string[]) => {
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/clpi/role-permissions/${roleKey}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ key: roleKey, permissions }),
      });

      if (res.ok) {
        await fetchData();
      } else {
        // Cập nhật state cục bộ nếu endpoint backend chưa bật
        setRoles((prev) =>
          prev.map((r) => (r.key === roleKey ? { ...r, permissions } : r))
        );
      }
    } catch {
      setRoles((prev) =>
        prev.map((r) => (r.key === roleKey ? { ...r, permissions } : r))
      );
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200 text-black">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-black uppercase text-gray-400 tracking-wider">
          4 Vai trò chuẩn trong phân hệ CLPI ({roles.length})
        </h3>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs font-bold text-gray-400 italic">
          Đang tải cấu hình phân quyền CLPI...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roles.map((role) => {
            const rawPerms = role.permissions || [];
            const activeModulesCount = CLPI_MENU_ITEMS.filter(
              (item) => rawPerms.includes(item.id) || rawPerms.includes(`${item.id}:view`)
            ).length;

            return (
              <div
                key={role.key}
                className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-4 hover:border-[#0054a5]/40 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-blue-100 text-[#0054a5] text-xs font-black flex items-center justify-center shrink-0">
                          {role.order}
                        </span>
                        <h4 className="font-black text-slate-900 text-base">{role.name}</h4>
                      </div>
                      <span className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-[#0054a5] bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
                        <Users size={13} /> {getMemberCount(role.key)} nhân sự đang giữ vai trò này
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-gray-600 font-medium leading-relaxed">
                    {role.description}
                  </p>

                  <div className="text-xs text-gray-500 font-semibold flex items-center justify-between bg-gray-50 p-3 rounded-xl">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck size={15} className="text-[#0054a5]" /> Quyền truy cập phân hệ:
                    </span>
                    <span className="text-[#0054a5] font-bold bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-100">
                      {activeModulesCount} / {CLPI_MENU_ITEMS.length} chức năng
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                  <span className="text-gray-400 font-semibold">
                    {canEdit ? 'Cấu hình ma trận quyền hạn' : 'Chế độ chỉ xem'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPermissionModal({ open: true, role })}
                    className="text-[#0054a5] font-bold hover:underline border-none bg-transparent cursor-pointer flex items-center gap-1.5"
                  >
                    <Sliders size={14} /> {canEdit ? 'Cấu hình quyền →' : 'Xem chi tiết quyền →'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {permissionModal.open && permissionModal.role && (
        <ClpiRolePermissionsModal
          role={permissionModal.role}
          readOnly={!canEdit}
          onClose={() => setPermissionModal({ open: false, role: null })}
          onSavePermissions={handleSavePermissions}
        />
      )}
    </div>
  );
}