'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Users,
  PlusCircle,
  Search,
  Filter,
  RotateCcw,
  Edit3,
  Eye,
  Trash2,
  ShieldCheck,
  UserCheck,
  Award,
} from 'lucide-react';
import {
  OfficerItem,
  ClpiRoleKey,
  DEFAULT_CLPI_ROLES,
  normalizeOfficerRoles,
} from '../types';
import PersonnelModal from './PersonnelModal';

interface Props {
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export default function PersonnelTab({ canCreate, canEdit, canDelete }: Props) {
  const [officers, setOfficers] = useState<OfficerItem[]>([]);
  const [nhanSuList, setNhanSuList] = useState<any[]>([]);
  const [positionsConfig, setPositionsConfig] = useState<string[]>([]);
  const [unitsConfig, setUnitsConfig] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterUnit, setFilterUnit] = useState('');
  const [filterRole, setFilterRole] = useState<string>('');

  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: 'add' | 'edit' | 'view' | 'delete';
    data: OfficerItem | null;
  }>({ open: false, mode: 'view', data: null });

  const getHeaders = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const [persRes, nsRes, cfgRes] = await Promise.all([
        fetch(`${apiUrl}/clpi/personnel`, { headers: getHeaders() }),
        fetch(`${apiUrl}/nhan-su`, { headers: getHeaders() }),
        fetch(`${apiUrl}/system-config`),
      ]);

      if (persRes.ok) {
        const raw = await persRes.json();
        const normalized: OfficerItem[] = (Array.isArray(raw) ? raw : []).map((item: any) => {
          const roles = normalizeOfficerRoles(item);
          return {
            ...item,
            id: String(item.id || item._id || ''),
            roles,
            role: roles[0],
            positionAssignments: Array.isArray(item.positionAssignments)
              ? item.positionAssignments
              : item.position || item.unit
              ? [
                  {
                    id: 'default_1',
                    positionName: item.position || '',
                    unitName: item.unit || '',
                    isPrimary: true,
                  },
                ]
              : [],
          };
        });
        setOfficers(normalized);
      } else {
        setOfficers([]);
      }

      if (nsRes.ok) {
        const nsData = await nsRes.json();
        setNhanSuList(Array.isArray(nsData) ? nsData : []);
      }

      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        setPositionsConfig(Array.isArray(cfg?.positions) ? cfg.positions : []);
        setUnitsConfig(Array.isArray(cfg?.classBranches) ? cfg.classBranches : []);
      }
    } catch {
      setOfficers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const unitOptions = useMemo(() => {
    const set = new Set<string>(unitsConfig);
    officers.forEach((o) => {
      if (o.unit?.trim()) set.add(o.unit.trim());
      (o.positionAssignments || []).forEach((pa) => {
        if (pa.unitName?.trim()) set.add(pa.unitName.trim());
      });
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  }, [officers, unitsConfig]);

  const stats = useMemo(() => {
    const total = officers.length;
    const admins = officers.filter((o) => o.roles.includes('ADMIN')).length;
    const managersAndReviewers = officers.filter(
      (o) => o.roles.includes('REVIEWER') || o.roles.includes('UNIT_MANAGER')
    ).length;
    const members = officers.filter((o) => o.roles.includes('MEMBER')).length;
    return { total, admins, managersAndReviewers, members };
  }, [officers]);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return officers.filter((o) => {
      const allPositionsText = (o.positionAssignments || [])
        .map((p) => `${p.positionName} ${p.unitName}`)
        .join(' ')
        .toLowerCase();

      const matchSearch =
        !q ||
        (o.name || '').toLowerCase().includes(q) ||
        (o.code || '').toLowerCase().includes(q) ||
        (o.position || '').toLowerCase().includes(q) ||
        (o.unit || '').toLowerCase().includes(q) ||
        allPositionsText.includes(q);

      const matchUnit =
        !filterUnit ||
        o.unit === filterUnit ||
        (o.positionAssignments || []).some((pa) => pa.unitName === filterUnit);

      const matchRole = !filterRole || o.roles.includes(filterRole as ClpiRoleKey);

      return matchSearch && matchUnit && matchRole;
    });
  }, [officers, searchTerm, filterUnit, filterRole]);

  const handleSaveOfficer = async (payload: Omit<OfficerItem, 'id'>, id?: string) => {
    const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
    const isEdit = Boolean(id);
    const url = isEdit ? `${apiUrl}/clpi/personnel/${id}` : `${apiUrl}/clpi/personnel`;

    const res = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể lưu thông tin cán bộ.');
    }

    setModalState({ open: false, mode: 'view', data: null });
    await fetchAllData();
  };

  const handleDeleteOfficer = async (id: string) => {
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/clpi/personnel/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      if (res.ok) {
        setModalState({ open: false, mode: 'view', data: null });
        await fetchAllData();
      } else {
        alert('Xóa nhân sự khỏi danh sách CLPI thất bại!');
      }
    } catch {
      alert('Lỗi kết nối máy chủ.');
    }
  };

  return (
    <section className="space-y-5">
      {/* 4 THẺ KPI THỐNG KÊ THEO 4 VAI TRÒ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">Tổng nhân sự CLPI</p>
            <p className="text-2xl font-black text-slate-800 mt-1">
              {String(stats.total).padStart(2, '0')}
            </p>
          </div>
          <div className="p-3 bg-slate-100 text-slate-600 rounded-xl">
            <Users size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">Quản trị (BTV - TT LCH)</p>
            <p className="text-2xl font-black text-purple-700 mt-1">
              {String(stats.admins).padStart(2, '0')}
            </p>
          </div>
          <div className="p-3 bg-purple-50 text-purple-700 rounded-xl">
            <ShieldCheck size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">
              Kiểm tra / Trưởng ĐV
            </p>
            <p className="text-2xl font-black text-amber-600 mt-1">
              {String(stats.managersAndReviewers).padStart(2, '0')}
            </p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <UserCheck size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">Thành viên đánh giá</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">
              {String(stats.members).padStart(2, '0')}
            </p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Award size={20} />
          </div>
        </div>
      </div>

      {/* BỘ LỌC & NÚT THÊM CÁN BỘ */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo họ tên, MSSV, chức vụ kiêm nhiệm, chi đoàn..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-[#0054a5]"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative sm:w-52">
            <Filter
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <select
              value={filterUnit}
              onChange={(e) => setFilterUnit(e.target.value)}
              className="w-full pl-10 pr-6 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-[#0054a5] cursor-pointer"
            >
              <option value="">Tất cả đơn vị / Chi đoàn</option>
              {unitOptions.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="sm:w-56 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-[#0054a5] cursor-pointer"
          >
            <option value="">Tất cả vai trò CLPI</option>
            {DEFAULT_CLPI_ROLES.map((r) => (
              <option key={r.key} value={r.key}>
                {r.shortName}
              </option>
            ))}
          </select>

          {(searchTerm || filterUnit || filterRole) && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setFilterUnit('');
                setFilterRole('');
              }}
              title="Đặt lại bộ lọc"
              className="p-2.5 bg-white text-rose-600 hover:bg-rose-50 rounded-xl border border-rose-200 cursor-pointer shrink-0"
            >
              <RotateCcw size={15} />
            </button>
          )}

          {canCreate && (
            <button
              type="button"
              onClick={() => setModalState({ open: true, mode: 'add', data: null })}
              className="bg-[#0054a5] hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-wider active:scale-95 border-none cursor-pointer shrink-0"
            >
              <PlusCircle size={16} /> <span>Thêm cán bộ</span>
            </button>
          )}
        </div>
      </div>

      {/* BẢNG DANH SÁCH CÁN BỘ */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[920px]">
            <thead className="bg-[#0054a5] text-white font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-4 px-4 w-12 text-center">STT</th>
                <th className="py-4 px-4 w-28">MÃ CB / MSSV</th>
                <th className="py-4 px-4">HỌ VÀ TÊN</th>
                <th className="py-4 px-4">CHỨC VỤ & ĐƠN VỊ KIÊM NHIỆM</th>
                <th className="py-4 px-4">VAI TRÒ CLPI</th>
                <th className="py-4 px-4 w-32 text-center">THAO TÁC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                [1, 2, 3, 4].map((n) => (
                  <tr key={n}>
                    <td colSpan={6} className="p-4">
                      <div className="h-10 bg-slate-100 rounded-xl animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filtered.length > 0 ? (
                filtered.map((o, idx) => {
                  const initials = (o.name || 'CB')
                    .split(' ')
                    .slice(-2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase();

                  const assignments = o.positionAssignments || [];

                  return (
                    <tr key={o.id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="py-3.5 px-4 text-center font-bold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-600">
                        {o.code || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 text-[#0054a5] font-black text-[11px] flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <span className="font-extrabold text-slate-900">{o.name}</span>
                        </div>
                      </td>

                      {/* HIỂN THỊ DANH SÁCH CHỨC VỤ KIÊM NHIỆM */}
                      <td className="py-3.5 px-4">
                        {assignments.length > 0 ? (
                          <div className="flex flex-col gap-1">
                            {assignments.map((pa, pIdx) => (
                              <div key={pa.id || pIdx} className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-800">
                                  {pa.positionName || 'Chưa rõ chức vụ'}
                                </span>
                                {pa.unitName && (
                                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                                    {pa.unitName}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* HIỂN THỊ NHIỀU VAI TRÒ CLPI */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          {o.roles.map((rKey) => {
                            const def =
                              DEFAULT_CLPI_ROLES.find((r) => r.key === rKey) ||
                              DEFAULT_CLPI_ROLES[3];
                            return (
                              <span
                                key={rKey}
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${def.badgeStyle}`}
                              >
                                {def.shortName}
                              </span>
                            );
                          })}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setModalState({ open: true, mode: 'view', data: o })}
                            title="Xem chi tiết"
                            className="p-2 text-[#0054a5] hover:bg-blue-100 rounded-xl border-none bg-transparent cursor-pointer"
                          >
                            <Eye size={15} />
                          </button>

                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => setModalState({ open: true, mode: 'edit', data: o })}
                              title="Thiết lập vai trò & chức vụ kiêm nhiệm"
                              className="p-2 text-amber-600 hover:bg-amber-100 rounded-xl border-none bg-transparent cursor-pointer"
                            >
                              <Edit3 size={15} />
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setModalState({ open: true, mode: 'delete', data: o })}
                              title="Gỡ khỏi danh sách CLPI"
                              className="p-2 text-rose-600 hover:bg-rose-100 rounded-xl border-none bg-transparent cursor-pointer"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-400 italic font-bold">
                    {officers.length === 0
                      ? 'Chưa có dữ liệu cán bộ tham gia CLPI.'
                      : 'Không tìm thấy cán bộ phù hợp với điều kiện lọc.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalState.open && (
        <PersonnelModal
          mode={modalState.mode}
          data={modalState.data}
          nhanSuList={nhanSuList}
          existingOfficers={officers}
          positionsOptions={positionsConfig}
          unitsOptions={unitsConfig}
          onClose={() => setModalState({ ...modalState, open: false })}
          onSave={handleSaveOfficer}
          onConfirmDelete={handleDeleteOfficer}
        />
      )}
    </section>
  );
}