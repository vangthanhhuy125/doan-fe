'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import {
  X,
  PlusCircle,
  FileEdit,
  Eye,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Briefcase,
  Trash2,
  Plus,
  Search,
  UserCheck,
  ChevronDown,
  GraduationCap,
  Building2,
  Check,
} from 'lucide-react';
import {
  OfficerItem,
  ClpiRoleKey,
  PositionAssignmentItem,
  DEFAULT_CLPI_ROLES,
  normalizeOfficerRoles,
} from '../types';

interface Props {
  mode: 'add' | 'edit' | 'view' | 'delete';
  data: OfficerItem | null;
  nhanSuList?: any[];
  existingOfficers?: OfficerItem[];
  positionsOptions?: string[];
  unitsOptions?: string[];
  onClose: () => void;
  onSave: (payload: Omit<OfficerItem, 'id'>, id?: string) => Promise<void>;
  onConfirmDelete?: (id: string) => Promise<void>;
}

const POPULAR_INTAKES = ['2021', '2022', '2023', '2024', '2025', '2026'];

const extractIntake = (cls: string, sid: string): string => {
  const match = String(cls || '').match(/(?:19|20)\d{2}/);
  if (match) return `K${match[0]}`;
  const s = String(sid || '').trim();
  if (s.length >= 2) {
    const prefix = parseInt(s.substring(0, 2), 10);
    if (!isNaN(prefix) && prefix >= 15 && prefix <= 35) return `K20${prefix}`;
  }
  return '';
};

export default function PersonnelModal({
  mode,
  data,
  nhanSuList = [],
  existingOfficers = [],
  positionsOptions = [],
  unitsOptions = [],
  onClose,
  onSave,
  onConfirmDelete,
}: Props) {
  const isView = mode === 'view';
  const isAdd = mode === 'add';
  const isDelete = mode === 'delete';

  const [selectedUserId, setSelectedUserId] = useState(data?.userId || '');
  const [code, setCode] = useState(data?.code || '');
  const [name, setName] = useState(data?.name || '');

  // Chọn nhân sự từ danh sách gốc khi thêm mới
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchNS, setSearchNS] = useState('');
  const [filterIntake, setFilterIntake] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Danh sách nhiều vai trò CLPI (mặc định luôn có MEMBER)
  const [selectedRoles, setSelectedRoles] = useState<ClpiRoleKey[]>(() =>
    data ? normalizeOfficerRoles(data) : ['MEMBER']
  );

  // Danh sách nhiều chức vụ & đơn vị kiêm nhiệm (có thể thêm/xóa từng dòng)
  const [assignments, setAssignments] = useState<PositionAssignmentItem[]>(() => {
    if (data?.positionAssignments && data.positionAssignments.length > 0) {
      return data.positionAssignments;
    }
    if (data?.position || data?.unit) {
      return [
        {
          id: `pa_${Date.now()}`,
          positionName: data.position || '',
          unitName: data.unit || '',
          isPrimary: true,
        },
      ];
    }
    return [
      {
        id: `pa_${Date.now()}`,
        positionName: '',
        unitName: '',
        isPrimary: true,
      },
    ];
  });

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Lọc nhân sự chưa nằm trong danh sách CLPI
  const availablePersonnel = useMemo(() => {
    const existingCodes = new Set(
      existingOfficers.map((o) => String(o.code || '').trim().toLowerCase()).filter(Boolean)
    );
    const existingIds = new Set(
      existingOfficers.map((o) => String(o.userId || o.id || '').trim()).filter(Boolean)
    );

    return nhanSuList
      .filter((ns: any) => {
        const nsId = String(ns._id || ns.id || '').trim();
        const nsCode = String(ns.student_id || ns.mssv || '').trim().toLowerCase();
        if (nsId && existingIds.has(nsId)) return false;
        if (nsCode && existingCodes.has(nsCode)) return false;
        return true;
      })
      .map((ns: any) => {
        const sid = String(ns.student_id || ns.mssv || '').trim();
        const cls = String(ns.class || ns.chi_doan || '').trim();
        const fullName = String(ns.full_name || ns.name || '').trim();
        return {
          ...ns,
          sid,
          cls,
          fullName,
          intake: extractIntake(cls, sid),
        };
      });
  }, [nhanSuList, existingOfficers]);

  const availableClasses = useMemo(() => {
    return Array.from(
      new Set(
        availablePersonnel
          .filter((ns) => !filterIntake || ns.intake === filterIntake)
          .map((ns) => ns.cls)
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  }, [availablePersonnel, filterIntake]);

  const filteredPersonnel = useMemo(() => {
    const q = searchNS.toLowerCase().trim();
    return availablePersonnel.filter((ns) => {
      const matchSearch =
        !q ||
        ns.fullName.toLowerCase().includes(q) ||
        ns.sid.toLowerCase().includes(q) ||
        ns.cls.toLowerCase().includes(q);
      const matchIntake = !filterIntake || ns.intake === filterIntake;
      const matchClass = !filterClass || ns.cls === filterClass;
      return matchSearch && matchIntake && matchClass;
    });
  }, [availablePersonnel, searchNS, filterIntake, filterClass]);

  const handlePickPersonnel = (ns: any) => {
    setSelectedUserId(String(ns._id || ns.id || ''));
    setCode(ns.sid || '');
    setName(ns.fullName || '');

    const defaultPos = Array.isArray(ns.positions) && ns.positions[0] ? ns.positions[0] : ns.position || '';
    const defaultUnit = ns.cls || '';
    setAssignments([
      {
        id: `pa_${Date.now()}`,
        positionName: defaultPos,
        unitName: defaultUnit,
        isPrimary: true,
      },
    ]);
    setIsDropdownOpen(false);
  };

  const toggleRole = (roleKey: ClpiRoleKey) => {
    if (isView) return;
    setSelectedRoles((prev) => {
      const exists = prev.includes(roleKey);
      if (exists) {
        // Phải giữ ít nhất 1 vai trò
        if (prev.length === 1) return prev;
        return prev.filter((r) => r !== roleKey);
      }
      return [...prev, roleKey];
    });
  };

  const handleAddAssignment = () => {
    setAssignments((prev) => [
      ...prev,
      {
        id: `pa_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        positionName: '',
        unitName: '',
        isPrimary: prev.length === 0,
      },
    ]);
  };

  const handleUpdateAssignment = (
    idx: number,
    field: 'positionName' | 'unitName',
    value: string
  ) => {
    setAssignments((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveAssignment = (idx: number) => {
    setAssignments((prev) => prev.filter((_, i) => i !== idx));
  };

  if (isDelete) {
    return (
      <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200 text-black">
        <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-rose-100">
          <div className="p-7 text-center space-y-4">
            <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full mx-auto flex items-center justify-center shadow-inner">
              <AlertCircle size={34} />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-black text-slate-800 tracking-tight">
                Gỡ khỏi danh sách CLPI?
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed px-3">
                Bạn chắc chắn muốn xóa cán bộ{' '}
                <span className="font-bold text-rose-600">&quot;{data?.name}&quot;</span> khỏi danh
                sách đánh giá CLPI? <br />
                <span className="text-xs text-slate-400">
                  (Tài khoản đăng nhập hệ thống của cán bộ này vẫn được giữ nguyên)
                </span>
              </p>
            </div>
          </div>
          <div className="flex p-4 gap-3 bg-slate-50 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all uppercase text-xs tracking-wider border-none cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={() => data?.id && onConfirmDelete && onConfirmDelete(data.id)}
              className="flex-1 py-3 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold shadow-lg transition-all uppercase text-xs tracking-wider border-none cursor-pointer"
            >
              Xác nhận gỡ
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isView || saving) return;
    setErrorMsg('');

    if (!code.trim() || !name.trim()) {
      setErrorMsg('Vui lòng chọn hoặc nhập đầy đủ Mã cán bộ / MSSV và Họ tên.');
      return;
    }

    if (selectedRoles.length === 0) {
      setErrorMsg('Vui lòng chọn ít nhất 01 vai trò CLPI cho cán bộ.');
      return;
    }

    const cleanAssignments = assignments.filter(
      (a) => a.positionName.trim() || a.unitName.trim()
    );
    const primaryAssignment = cleanAssignments[0];

    const sortedRoles = [...selectedRoles].sort((a, b) => {
      const orderA = DEFAULT_CLPI_ROLES.find((r) => r.key === a)?.order ?? 99;
      const orderB = DEFAULT_CLPI_ROLES.find((r) => r.key === b)?.order ?? 99;
      return orderA - orderB;
    });

    setSaving(true);
    try {
      await onSave(
        {
          userId: selectedUserId || undefined,
          code: code.trim(),
          name: name.trim(),
          position: primaryAssignment?.positionName?.trim() || '',
          unit: primaryAssignment?.unitName?.trim() || '',
          positionAssignments: cleanAssignments,
          role: sortedRoles[0],
          roles: sortedRoles,
        },
        data?.id
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể lưu thông tin cán bộ.');
    } finally {
      setSaving(false);
    }
  };

  const headerBg = isView ? 'bg-[#0054a5]' : isAdd ? 'bg-[#0054a5]' : 'bg-amber-500';

  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-4xl rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden text-black flex flex-col max-h-[92vh]">
        {/* HEADER */}
        <div className={`${headerBg} px-8 py-6 text-white flex items-center justify-between shrink-0`}>
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/20 rounded-2xl">
              {isView ? <Eye size={24} /> : isAdd ? <PlusCircle size={24} /> : <FileEdit size={24} />}
            </div>
            <div>
              <h3 className="font-black uppercase tracking-wider text-base sm:text-lg">
                {isView
                  ? 'Hồ sơ nhân sự CLPI'
                  : isAdd
                  ? 'Thêm cán bộ tham gia CLPI'
                  : 'Thiết lập Vai trò & Chức vụ kiêm nhiệm'}
              </h3>
              <p className="text-xs sm:text-sm text-white/85 font-medium mt-0.5">
                Một cán bộ có thể kiêm nhiệm nhiều chức vụ và nắm giữ đồng thời nhiều vai trò CLPI
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-full text-white border-none bg-transparent cursor-pointer"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-7 sm:p-9 space-y-6 text-sm overflow-y-auto flex-1">
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 font-bold flex items-center gap-3">
              <AlertCircle size={20} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* CHỌN NHÂN SỰ TỪ DANH SÁCH GỐC KHI THÊM MỚI */}
          {isAdd && availablePersonnel.length > 0 && (
            <div
              ref={dropdownRef}
              className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 relative"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-[#0054a5]">
                  Chọn nhanh từ danh sách nhân sự Đoàn - Hội ({availablePersonnel.length} chưa thêm)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="relative">
                  <select
                    value={filterIntake}
                    onChange={(e) => {
                      setFilterIntake(e.target.value);
                      setFilterClass('');
                    }}
                    className="w-full p-2.5 pl-9 pr-7 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-[#0054a5] appearance-none cursor-pointer"
                  >
                    <option value="">-- Tất cả Khóa --</option>
                    {POPULAR_INTAKES.map((k) => (
                      <option key={k} value={`K${k}`}>
                        Khóa K{k}
                      </option>
                    ))}
                  </select>
                  <GraduationCap
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#0054a5] pointer-events-none"
                  />
                  <ChevronDown
                    size={14}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                </div>

                <div className="relative">
                  <select
                    value={filterClass}
                    onChange={(e) => setFilterClass(e.target.value)}
                    className="w-full p-2.5 pl-9 pr-7 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-[#0054a5] appearance-none cursor-pointer"
                  >
                    <option value="">-- Tất cả Chi đoàn / Lớp --</option>
                    {availableClasses.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                  <Building2
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#0054a5] pointer-events-none"
                  />
                  <ChevronDown
                    size={14}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={searchNS}
                    onChange={(e) => setSearchNS(e.target.value)}
                    placeholder="Gõ tên hoặc MSSV..."
                    className="w-full p-2.5 pl-9 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-[#0054a5]"
                  />
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>

              <div className="relative">
                <div
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="w-full p-3.5 bg-white rounded-xl border border-slate-300 hover:border-[#0054a5] flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 text-xs font-bold text-slate-700">
                    <UserCheck size={17} className="text-[#0054a5]" />
                    <span>
                      {name
                        ? `${name} (${code || 'Chưa có MSSV'})`
                        : `Bấm để chọn cán bộ (${filteredPersonnel.length} kết quả phù hợp)...`}
                    </span>
                  </div>
                  <ChevronDown
                    size={16}
                    className={`text-slate-400 transition-transform ${
                      isDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>

                {isDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-2xl border border-slate-200 z-[160] max-h-56 overflow-y-auto divide-y divide-slate-100 p-1.5">
                    {filteredPersonnel.length > 0 ? (
                      filteredPersonnel.map((ns) => (
                        <div
                          key={ns._id || ns.id}
                          onClick={() => handlePickPersonnel(ns)}
                          className="p-2.5 rounded-xl hover:bg-blue-50 cursor-pointer flex items-center justify-between"
                        >
                          <div>
                            <p className="text-xs font-extrabold text-slate-900">{ns.fullName}</p>
                            <p className="text-[11px] text-slate-500">
                              {ns.sid ? `MSSV: ${ns.sid}` : 'Chưa có MSSV'}
                              {ns.cls ? ` • ${ns.cls}` : ''}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-[#0054a5]">Chọn</span>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-center text-xs text-slate-400 italic">
                        Không tìm thấy cán bộ phù hợp.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* THÔNG TIN CƠ BẢN */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-slate-500 ml-1 block">
                Mã CB / MSSV <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                disabled={isView}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="VD: 23520001"
                className="w-full p-3.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0054a5] rounded-2xl font-mono text-sm font-bold outline-none disabled:opacity-75"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <label className="text-xs font-bold uppercase text-slate-500 ml-1 block">
                Họ và tên cán bộ <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                disabled={isView}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập họ tên đầy đủ..."
                className="w-full p-3.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0054a5] rounded-2xl text-sm font-bold outline-none disabled:opacity-75"
              />
            </div>
          </div>

          {/* KHỐI 1: CHỨC VỤ & ĐƠN VỊ KIÊM NHIỆM (THÊM / XÓA TỪNG DÒNG) */}
          <div className="space-y-3 bg-slate-50/70 p-5 rounded-2xl border border-slate-200/80">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase text-slate-700 flex items-center gap-2">
                <Briefcase size={16} className="text-[#0054a5]" />
                Chức vụ & Đơn vị kiêm nhiệm ({assignments.length})
              </label>

              {!isView && (
                <button
                  type="button"
                  onClick={handleAddAssignment}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#0054a5] rounded-xl text-xs font-bold border border-blue-200 cursor-pointer"
                >
                  <Plus size={14} /> Thêm chức vụ
                </button>
              )}
            </div>

            {assignments.length > 0 ? (
              <div className="space-y-2.5">
                {assignments.map((pa, idx) => (
                  <div
                    key={pa.id || idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-white p-3 rounded-xl border border-slate-200"
                  >
                    <div className="sm:col-span-6">
                      <input
                        list="clpi-positions-datalist"
                        disabled={isView}
                        value={pa.positionName}
                        onChange={(e) =>
                          handleUpdateAssignment(idx, 'positionName', e.target.value)
                        }
                        placeholder="Chọn hoặc nhập chức vụ..."
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0054a5] rounded-xl text-xs font-bold outline-none disabled:opacity-75"
                      />
                    </div>

                    <div className="sm:col-span-5">
                      <input
                        list="clpi-units-datalist"
                        disabled={isView}
                        value={pa.unitName}
                        onChange={(e) => handleUpdateAssignment(idx, 'unitName', e.target.value)}
                        placeholder="Chọn hoặc nhập Chi đoàn / Đơn vị..."
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0054a5] rounded-xl text-xs font-semibold outline-none disabled:opacity-75"
                      />
                    </div>

                    <div className="sm:col-span-1 flex justify-end">
                      {!isView && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAssignment(idx)}
                          title="Xóa chức vụ này (nếu cán bộ đã thôi giữ chức vụ)"
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl border-none bg-transparent cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic py-2 text-center">
                Chưa gắn chức vụ nào. Nhấn &quot;Thêm chức vụ&quot; để bổ sung.
              </p>
            )}

            <datalist id="clpi-positions-datalist">
              {positionsOptions.map((pos) => (
                <option key={pos} value={pos} />
              ))}
            </datalist>
            <datalist id="clpi-units-datalist">
              {unitsOptions.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
          </div>

          {/* KHỐI 2: PHÂN QUYỀN ĐA VAI TRÒ CLPI (CHỌN NHIỀU) */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase text-slate-700 flex items-center gap-2">
                <ShieldCheck size={17} className="text-[#0054a5]" />
                Vai trò làm việc trong hệ thống CLPI (Có thể chọn nhiều) *
              </label>
              <span className="text-xs font-bold text-[#0054a5]">
                Đã chọn {selectedRoles.length} vai trò
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {DEFAULT_CLPI_ROLES.map((item) => {
                const isChecked = selectedRoles.includes(item.key);
                return (
                  <div
                    key={item.key}
                    onClick={() => toggleRole(item.key)}
                    className={`p-4 rounded-2xl border-2 transition-all flex items-start gap-3 ${
                      isView ? 'cursor-default' : 'cursor-pointer'
                    } ${
                      isChecked
                        ? 'bg-blue-50/70 border-[#0054a5] shadow-sm'
                        : 'bg-slate-50 border-slate-200/80 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-md mt-0.5 flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-[#0054a5] text-white'
                          : 'border border-slate-300 bg-white'
                      }`}
                    >
                      {isChecked && <Check size={13} strokeWidth={3} />}
                    </div>

                    <div className="min-w-0">
                      <p
                        className={`font-black text-sm ${
                          isChecked ? 'text-[#0054a5]' : 'text-slate-800'
                        }`}
                      >
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* FOOTER */}
          <div className="pt-5 flex justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl text-xs uppercase tracking-wider border-none cursor-pointer"
            >
              {isView ? 'Đóng' : 'Hủy bỏ'}
            </button>

            {!isView && (
              <button
                type="submit"
                disabled={saving}
                className={`flex items-center gap-2 px-8 py-3.5 ${
                  isAdd ? 'bg-[#0054a5] hover:bg-blue-700' : 'bg-amber-500 hover:bg-amber-600'
                } text-white font-bold rounded-2xl text-xs uppercase tracking-wider shadow-lg border-none cursor-pointer disabled:opacity-50`}
              >
                <CheckCircle2 size={18} />
                <span>{saving ? 'Đang lưu...' : isAdd ? 'Thêm cán bộ' : 'Lưu thay đổi'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}