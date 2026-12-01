'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit, Trash2, Users, Sliders, ShieldCheck, Layers } from 'lucide-react';
import GroupsModal from './GroupsModal';
import GroupPermissionsModal, {
  PermissionScope,
  getMenuItemsByScope,
} from './GroupPermissionsModal';

const cleanId = (val: any): string => {
  if (!val) return '';
  if (typeof val === 'object') {
    if (val.$oid) return String(val.$oid).trim();
    if (val._id) return cleanId(val._id);
    if (val.id) return cleanId(val.id);
  }
  const str = String(val).trim();
  return str === '[object Object]' ? '' : str;
};

export default function GroupsTab() {
  const [activeSubTab, setActiveSubTab] = useState<PermissionScope>('system');
  const [systemGroups, setSystemGroups] = useState<any[]>([]);
  const [clpiGroups, setClpiGroups] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [groupModal, setGroupModal] = useState<{
    open: boolean;
    mode: 'add' | 'edit' | 'delete';
    scope: PermissionScope;
    data: any;
  }>({
    open: false,
    mode: 'add',
    scope: 'system',
    data: null,
  });

  const [permissionModal, setPermissionModal] = useState<{
    open: boolean;
    scope: PermissionScope;
    group: any;
  }>({
    open: false,
    scope: 'system',
    group: null,
  });

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : '';
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

      const [resGroups, resAccounts] = await Promise.all([
        fetch(`${apiUrl}/permissions`),
        fetch(`${apiUrl}/accounts`, { headers }),
      ]);

      if (resGroups.ok) {
        const data = await resGroups.json();
        const all = Array.isArray(data) ? data : [];

        const sysList = all.filter((g: any) => g.scope !== 'clpi');
        sysList.sort((a: any, b: any) => (a.order ?? 99) - (b.order ?? 99));
        setSystemGroups(sysList);

        const clpiList = all.filter((g: any) => g.scope === 'clpi');
        clpiList.sort((a: any, b: any) => (a.order ?? 99) - (b.order ?? 99));
        setClpiGroups(clpiList);
      } else {
        setSystemGroups([]);
        setClpiGroups([]);
      }

      if (resAccounts.ok) {
        const accData = await resAccounts.json();
        setAccounts(Array.isArray(accData) ? accData : []);
      } else {
        setAccounts([]);
      }
    } catch {
      setSystemGroups([]);
      setClpiGroups([]);
      setAccounts([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getMemberCount = (group: any, scope: PermissionScope) => {
    if (!Array.isArray(accounts) || accounts.length === 0) return 0;
    const targetGroupId = cleanId(group._id || group.id);
    const targetGroupName = (group.name || '').trim().toLowerCase();

    return accounts.filter((acc: any) => {
      if (scope === 'clpi') {
        const ids: string[] = Array.isArray(acc.clpi_group_ids)
          ? acc.clpi_group_ids.map((v: any) => cleanId(v))
          : Array.isArray(acc.clpiGroupIds)
          ? acc.clpiGroupIds.map((v: any) => cleanId(v))
          : [];
        const singleId = cleanId(acc.clpi_group_id || acc.clpiGroupId);
        if (singleId && !ids.includes(singleId)) ids.push(singleId);

        if (targetGroupId && ids.includes(targetGroupId)) {
          return true;
        }
        return false;
      }

      const accGroupId = cleanId(acc.group_id || acc.groupId || acc.permission_id || acc.group);
      if (targetGroupId && accGroupId && targetGroupId === accGroupId) {
        return true;
      }

      const accRole = (acc.role || '').trim().toLowerCase();
      if (targetGroupName.includes('quản trị') && (accRole === 'admin' || acc.username === 'admin')) {
        return true;
      }
      if (accRole && accRole === targetGroupName) {
        return true;
      }
      return false;
    }).length;
  };

  const handleDeleteGroup = async (id: string | number) => {
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/permissions/${id}`, {
        method: 'DELETE',
      });
      if (res.ok || res.status === 204) {
        fetchData();
      } else {
        alert('Xóa nhóm quyền thất bại.');
      }
    } catch {
      alert('Không thể xóa nhóm quyền.');
    }
  };

  const handleSaveGroup = async (payload: any) => {
    const scope = groupModal.scope;
    const isAdd = groupModal.mode === 'add';
    const groupId = payload._id || payload.id;
    const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
    const url = isAdd ? `${apiUrl}/permissions` : `${apiUrl}/permissions/${groupId}`;

    const res = await fetch(url, {
      method: isAdd ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: payload.name,
        description: payload.description,
        order: Number(payload.order) || 1,
        scope,
      }),
    });

    if (res.ok) {
      setGroupModal({ open: false, mode: 'add', scope, data: null });
      fetchData();
    } else {
      const err = await res.json().catch(() => ({}));
      alert(err.message || 'Lưu thông tin nhóm quyền thất bại.');
    }
  };

  const handleSavePermissions = async (groupId: string | number, permissions: string[]) => {
    const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
    const res = await fetch(`${apiUrl}/permissions/${groupId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions }),
    });

    if (res.ok) {
      fetchData();
    } else {
      alert('Lưu phân quyền thất bại.');
    }
  };

  const currentGroups = activeSubTab === 'system' ? systemGroups : clpiGroups;
  const currentMenuItems = getMenuItemsByScope(activeSubTab);

  return (
    <div className="space-y-5 animate-in fade-in duration-200 text-black">
      <div className="flex flex-wrap items-center gap-2 bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200/80 w-fit">
        <button
          type="button"
          onClick={() => setActiveSubTab('system')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border-none cursor-pointer ${
            activeSubTab === 'system'
              ? 'bg-[#0054a5] text-white shadow-xs'
              : 'bg-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldCheck size={15} />
          <span>Nhóm người dùng hệ thống</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('clpi')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border-none cursor-pointer ${
            activeSubTab === 'clpi'
              ? 'bg-[#0054a5] text-white shadow-xs'
              : 'bg-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers size={15} />
          <span>Nhóm người dùng module CLPI</span>
        </button>
      </div>

      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-black uppercase text-gray-400 tracking-wider">
          {activeSubTab === 'system'
            ? `Danh sách nhóm người dùng hệ thống (${currentGroups.length})`
            : `Danh sách nhóm người dùng module CLPI (${currentGroups.length})`}
        </h3>

        <button
          type="button"
          onClick={() =>
            setGroupModal({ open: true, mode: 'add', scope: activeSubTab, data: null })
          }
          className="flex items-center gap-2 bg-[#0054a5] hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all border-none cursor-pointer"
        >
          <Plus size={16} /> Thêm nhóm mới
        </button>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-xs font-bold text-gray-400 italic">
          Đang tải danh sách nhóm quyền...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentGroups.map((group) => {
            const rawPerms: string[] = group.permissions || [];
            const activeModulesCount = currentMenuItems.filter(
              (item) => rawPerms.includes(item.id) || rawPerms.includes(`${item.id}:view`)
            ).length;

            return (
              <div
                key={group._id || group.id}
                className="bg-white p-5 rounded-3xl border border-gray-200 shadow-sm space-y-4 hover:border-[#0054a5]/40 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-blue-100 text-[#0054a5] text-[10px] font-black flex items-center justify-center shrink-0">
                          {group.order ?? 1}
                        </span>
                        <h4 className="font-black text-slate-800 text-sm">{group.name}</h4>
                      </div>
                      <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-bold text-[#0054a5] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                        <Users size={12} /> {getMemberCount(group, activeSubTab)} thành viên
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setGroupModal({
                            open: true,
                            mode: 'edit',
                            scope: activeSubTab,
                            data: group,
                          })
                        }
                        className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg border-none bg-transparent cursor-pointer"
                        title="Chỉnh sửa nhóm"
                      >
                        <Edit size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setGroupModal({
                            open: true,
                            mode: 'delete',
                            scope: activeSubTab,
                            data: group,
                          })
                        }
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg border-none bg-transparent cursor-pointer"
                        title="Xóa nhóm"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-gray-600 font-medium leading-relaxed">
                    {group.description || 'Chưa có mô tả...'}
                  </p>

                  <div className="text-[11px] text-gray-500 font-semibold flex items-center justify-between bg-gray-50 p-2.5 rounded-xl">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck size={14} className="text-[#0054a5]" /> Quyền truy cập:
                    </span>
                    <span className="text-[#0054a5] font-bold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                      {activeModulesCount} / {currentMenuItems.length} chức năng
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-50 flex items-center justify-between text-[11px]">
                  <span className="text-gray-400 font-semibold">Phân quyền chi tiết</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPermissionModal({ open: true, scope: activeSubTab, group })
                    }
                    className="text-[#0054a5] font-bold hover:underline border-none bg-transparent cursor-pointer flex items-center gap-1"
                  >
                    <Sliders size={12} /> Cấu hình quyền →
                  </button>
                </div>
              </div>
            );
          })}

          {currentGroups.length === 0 && (
            <div className="col-span-full p-12 text-center text-xs font-bold text-gray-400 italic bg-white rounded-3xl border border-gray-100">
              Chưa có nhóm quyền nào được tạo trong cơ sở dữ liệu...
            </div>
          )}
        </div>
      )}

      {groupModal.open && (
        <GroupsModal
          mode={groupModal.mode}
          scope={groupModal.scope}
          data={groupModal.data}
          onClose={() => setGroupModal({ ...groupModal, open: false, data: null })}
          onConfirmDelete={handleDeleteGroup}
          onSave={handleSaveGroup}
        />
      )}

      {permissionModal.open && (
        <GroupPermissionsModal
          group={permissionModal.group}
          scope={permissionModal.scope}
          onClose={() => setPermissionModal({ open: false, scope: 'system', group: null })}
          onSavePermissions={handleSavePermissions}
        />
      )}
    </div>
  );
}