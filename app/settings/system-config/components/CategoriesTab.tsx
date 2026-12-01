'use client';

import { useState, useMemo } from "react";
import {
  Plus,
  Trash2,
  Search,
  Edit3,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Calendar,
  GraduationCap,
  BookOpen,
  Users,
  FileText,
  Award,
  FolderKanban,
  PlusCircle,
  Pencil,
} from "lucide-react";
import PositionGroupModal from "./positions/PositionGroupModal";
import { PositionGroupItem, PositionItem } from "./positions/types";

type CategoryKey =
  | 'years'
  | 'academicYears'
  | 'semesters'
  | 'classBranches'
  | 'documents'
  | 'positionGroups'
  | 'positions';

interface CategoriesTabProps {
  years: string[];
  setYears: (val: string[]) => void;
  academicYears: string[];
  setAcademicYears: (val: string[]) => void;
  semesters: string[];
  setSemesters: (val: string[]) => void;
  classBranches: string[];
  setClassBranches: (val: string[]) => void;
  documents: string[];
  setDocuments: (val: string[]) => void;
  positions: any[];
  setPositions: (val: any[]) => void;
  positionGroups?: PositionGroupItem[];
  onRefresh?: () => Promise<void> | void;
}

const ITEMS_PER_PAGE = 10;

export default function CategoriesTab({
  years,
  setYears,
  academicYears,
  setAcademicYears,
  semesters,
  setSemesters,
  classBranches,
  setClassBranches,
  documents,
  setDocuments,
  positions,
  setPositions,
  positionGroups = [],
  onRefresh,
}: CategoriesTabProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryKey>('years');
  const [newItemValue, setNewItemValue] = useState("");
  const [newItemOrder, setNewItemOrder] = useState<number>(1);
  const [searchCategoryTerm, setSearchCategoryTerm] = useState("");
  const [categoryPage, setCategoryPage] = useState(1);
  const [editingRow, setEditingRow] = useState<{ index: number; value: string; order: number } | null>(null);

  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<PositionGroupItem | null>(null);

  const getHeaders = () => {
    const token = localStorage.getItem('token') || '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const normalizedPositions: PositionItem[] = useMemo(() => {
    const rawList = Array.isArray(positions) ? positions : [];
    const groupsList = Array.isArray(positionGroups) ? positionGroups : [];

    return rawList
      .map((p: any, idx: number) => {
        const posName = typeof p === 'string' ? p : String(p?.name || '');
        const belongsTo = groupsList
          .filter(
            (g) =>
              Array.isArray(g.items) &&
              g.items.some((it) => it.positionName === posName || it.positionId === posName)
          )
          .map((g) => {
            const matched = g.items.find(
              (it) => it.positionName === posName || it.positionId === posName
            );
            return {
              groupId: g.id,
              groupName: g.name,
              groupOrder: Number(g.order ?? 999),
              orderInGroup: Number(matched?.order ?? 999),
            };
          });

        return {
          id: posName || `pos_${idx}`,
          name: posName,
          order: typeof p === 'object' && p?.order !== undefined ? Number(p.order) : idx + 1,
          groups: belongsTo,
        };
      })
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  }, [positions, positionGroups]);

  const sortedGroups = useMemo(() => {
    const q = searchCategoryTerm.toLowerCase().trim();
    const list = [...(Array.isArray(positionGroups) ? positionGroups : [])].sort(
      (a, b) => (a.order ?? 999) - (b.order ?? 999)
    );
    if (!q) return list;
    return list.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.items.some((it) => it.positionName.toLowerCase().includes(q))
    );
  }, [positionGroups, searchCategoryTerm]);

  const categoryConfigs: {
    key: CategoryKey;
    label: string;
    colHeader: string;
    placeholder: string;
    inputType?: 'text' | 'number';
    icon: any;
    count: number;
    items: any[];
    setter?: (val: any[]) => void;
  }[] = [
    {
      key: 'years',
      label: 'Danh mục Năm',
      colHeader: 'Năm hành chính',
      placeholder: 'Nhập năm mới (VD: 2027)...',
      inputType: 'number',
      icon: Calendar,
      count: years.length,
      items: years,
      setter: setYears,
    },
    {
      key: 'academicYears',
      label: 'Danh mục Năm học',
      colHeader: 'Niên khóa / Năm học',
      placeholder: 'Nhập năm học mới (VD: 2026-2027)...',
      icon: GraduationCap,
      count: academicYears.length,
      items: academicYears,
      setter: setAcademicYears,
    },
    {
      key: 'semesters',
      label: 'Danh mục Học kỳ',
      colHeader: 'Tên học kỳ',
      placeholder: 'Nhập học kỳ mới (VD: Học kỳ 1)...',
      icon: BookOpen,
      count: semesters.length,
      items: semesters,
      setter: setSemesters,
    },
    {
      key: 'classBranches',
      label: 'Chi đoàn trực thuộc',
      colHeader: 'Tên Chi đoàn / Đơn vị',
      placeholder: 'Nhập tên Chi đoàn (VD: KTPM2026.1)...',
      icon: Users,
      count: classBranches.length,
      items: classBranches,
      setter: setClassBranches,
    },
    {
      key: 'documents',
      label: 'Loại tài liệu',
      colHeader: 'Tên nhóm tài liệu / Văn bản',
      placeholder: 'Nhập loại tài liệu (VD: Kế hoạch, Báo cáo)...',
      icon: FileText,
      count: documents.length,
      items: documents,
      setter: setDocuments,
    },
    {
      key: 'positionGroups',
      label: 'Danh mục Nhóm chức danh',
      colHeader: 'Nhóm chức danh & Phân tầng thứ bậc',
      placeholder: '',
      icon: FolderKanban,
      count: positionGroups.length,
      items: positionGroups,
    },
    {
      key: 'positions',
      label: 'Danh mục Chức danh',
      colHeader: 'Tên chức danh / Chức vụ cán bộ',
      placeholder: 'Nhập chức danh (VD: Bí thư Đoàn khoa)...',
      icon: Award,
      count: positions.length,
      items: positions,
      setter: setPositions,
    },
  ];

  const currentCat = categoryConfigs.find((c) => c.key === activeCategory) || categoryConfigs[0];

  const handleSelectCategory = (key: CategoryKey) => {
    setActiveCategory(key);
    setNewItemValue("");
    setNewItemOrder(key === 'positions' ? normalizedPositions.length + 1 : 1);
    setSearchCategoryTerm("");
    setCategoryPage(1);
    setEditingRow(null);
  };

  const handleAddTableRow = () => {
    if (!currentCat.setter) return;
    const trimmed = newItemValue.trim();
    if (!trimmed) return;

    const exists = currentCat.items.some(
      (it) =>
        String(typeof it === 'string' ? it : it?.name || '')
          .trim()
          .toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      alert(`Giá trị "${trimmed}" đã tồn tại trong ${currentCat.label}!`);
      return;
    }

    const nextList = [...currentCat.items, trimmed];
    currentCat.setter(nextList);
    setNewItemValue("");
    setNewItemOrder(nextList.length + 1);
    setSearchCategoryTerm("");
    setCategoryPage(Math.ceil(nextList.length / ITEMS_PER_PAGE) || 1);
  };

  const handleSaveEditRow = () => {
    if (!editingRow || !currentCat.setter) return;
    const trimmed = editingRow.value.trim();
    if (!trimmed) {
      alert("Giá trị danh mục không được để trống!");
      return;
    }

    const updated = [...currentCat.items];
    const target = updated[editingRow.index];
    updated[editingRow.index] =
      typeof target === 'object' && target !== null
        ? { ...target, name: trimmed, order: Math.max(1, Number(editingRow.order) || 1) }
        : trimmed;
    currentCat.setter(updated);
    setEditingRow(null);
  };

  const handleDeleteTableRow = (globalIndex: number) => {
    if (!currentCat.setter) return;
    const nextList = currentCat.items.filter((_, i) => i !== globalIndex);
    currentCat.setter(nextList);
    if (editingRow?.index === globalIndex) setEditingRow(null);
    const maxPage = Math.ceil(nextList.length / ITEMS_PER_PAGE) || 1;
    if (categoryPage > maxPage) setCategoryPage(maxPage);
  };

  const handleDeleteGroup = async (group: PositionGroupItem) => {
    if (!confirm(`Xóa nhóm chức danh "${group.name}"? (Các chức danh gốc vẫn được giữ lại)`)) {
      return;
    }
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/system-config/position-groups/${group.id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      if (res.ok && onRefresh) {
        await onRefresh();
      }
    } catch {}
  };

  const indexedCategoryRows = currentCat.items
    .map((val, globalIndex) => ({
      val: typeof val === 'object' && val !== null ? String(val.name || '') : String(val ?? ''),
      order:
        typeof val === 'object' && val !== null && val.order !== undefined
          ? Number(val.order)
          : globalIndex + 1,
      globalIndex,
    }))
    .filter(
      (row) =>
        !searchCategoryTerm.trim() ||
        row.val.toLowerCase().includes(searchCategoryTerm.toLowerCase().trim())
    );

  const totalPages = Math.ceil(indexedCategoryRows.length / ITEMS_PER_PAGE);
  const paginatedRows = indexedCategoryRows.slice(
    (categoryPage - 1) * ITEMS_PER_PAGE,
    categoryPage * ITEMS_PER_PAGE
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-200">
      <div className="lg:col-span-4 space-y-2">
        <p className="text-[11px] font-black uppercase text-slate-400 tracking-wider px-1 mb-2">
          Nhóm danh mục hệ thống ({categoryConfigs.length})
        </p>
        <div className="space-y-1.5">
          {categoryConfigs.map((cat, idx) => {
            const Icon = cat.icon;
            const isSelected = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleSelectCategory(cat.key)}
                className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-200/70'
                    : 'bg-slate-50/70 text-slate-700 border-slate-200/70 hover:bg-purple-50/50 hover:border-purple-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-xl shrink-0 ${
                      isSelected
                        ? 'bg-white/15 text-white'
                        : 'bg-white text-purple-600 border border-slate-200/70'
                    }`}
                  >
                    <Icon size={16} />
                  </div>
                  <p className="text-xs font-extrabold truncate">
                    {idx + 1}. {cat.label}
                  </p>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-black shrink-0 ${
                    isSelected
                      ? 'bg-white text-purple-700'
                      : 'bg-purple-100/80 text-purple-700'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-8 bg-slate-50/50 p-5 rounded-2xl border border-slate-200/80 flex flex-col justify-between space-y-4">
        {activeCategory === 'positionGroups' ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
              <div>
                <h3 className="text-sm font-black uppercase text-purple-700 tracking-wide">
                  Danh mục Nhóm chức danh ({sortedGroups.length})
                </h3>
                <p className="text-[11px] text-slate-400 font-medium">
                  Thứ tự nhóm càng nhỏ thì cấp nhóm càng lớn; 1 chức danh có thể thuộc nhiều nhóm
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-48">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={searchCategoryTerm}
                    onChange={(e) => setSearchCategoryTerm(e.target.value)}
                    placeholder="Tìm nhóm/chức danh..."
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-purple-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingGroup(null);
                    setIsGroupModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider border-none cursor-pointer shrink-0"
                >
                  <PlusCircle size={14} /> Thêm nhóm
                </button>
              </div>
            </div>

            {sortedGroups.length > 0 ? (
              <div className="space-y-3">
                {sortedGroups.map((group) => (
                  <div
                    key={group.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden"
                  >
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-2.5 py-0.5 rounded-lg bg-purple-600 text-white font-black text-xs shrink-0">
                          Thứ tự nhóm: {group.order}
                        </span>
                        <h4 className="font-extrabold text-sm text-slate-900 truncate">
                          {group.name}
                        </h4>
                        <span className="text-[11px] font-bold text-slate-400 shrink-0">
                          ({group.items.length} chức danh)
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGroup(group);
                            setIsGroupModalOpen(true);
                          }}
                          title="Chỉnh sửa nhóm"
                          className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg border-none bg-transparent cursor-pointer"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGroup(group)}
                          title="Xóa nhóm"
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg border-none bg-transparent cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {group.items.length > 0 ? (
                      <div className="divide-y divide-slate-100">
                        {group.items.map((item) => (
                          <div
                            key={item.positionId}
                            className="px-4 py-2 flex items-center justify-between text-xs hover:bg-purple-50/20"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="w-6 h-6 rounded-md bg-purple-50 text-purple-700 border border-purple-200 font-black flex items-center justify-center text-[11px]">
                                {item.order}
                              </span>
                              <span className="font-bold text-slate-800">{item.positionName}</span>
                            </div>
                            <span className="text-[11px] font-semibold text-slate-400">
                              Thứ tự chức danh: {item.order}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-5 text-center text-xs text-slate-400 italic">
                        Chưa có chức danh nào trong nhóm này.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400 font-medium">
                Chưa có nhóm chức danh nào. Nhấn &quot;Thêm nhóm&quot; để tạo nhóm mới.
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                <div>
                  <h3 className="text-sm font-black uppercase text-purple-700 tracking-wide">
                    {currentCat.label} ({currentCat.count})
                  </h3>
                  <p className="text-[11px] text-slate-400 font-medium">
                    {activeCategory === 'positions'
                      ? 'Thứ tự càng nhỏ thì chức danh càng lớn; có thể xem các nhóm chứa chức danh tương ứng'
                      : 'Thêm mới, chỉnh sửa trực tiếp hoặc xóa các giá trị dùng chung trong hệ thống'}
                  </p>
                </div>

                {currentCat.items.length > 5 && (
                  <div className="relative w-full sm:w-52">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={searchCategoryTerm}
                      onChange={(e) => {
                        setSearchCategoryTerm(e.target.value);
                        setCategoryPage(1);
                      }}
                      placeholder="Lọc nhanh..."
                      className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-purple-500"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-purple-200/80 shadow-2xs">
                <input
                  type={currentCat.inputType || 'text'}
                  value={newItemValue}
                  onChange={(e) => setNewItemValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTableRow();
                    }
                  }}
                  placeholder={currentCat.placeholder}
                  className="flex-1 px-3 py-1.5 bg-transparent text-xs font-bold text-slate-800 outline-none"
                />
                {activeCategory === 'positions' && (
                  <div className="flex items-center gap-1.5 pr-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Thứ tự:</span>
                    <input
                      type="number"
                      min={1}
                      value={newItemOrder}
                      onChange={(e) =>
                        setNewItemOrder(Math.max(1, parseInt(e.target.value, 10) || 1))
                      }
                      className="w-16 p-1.5 text-center bg-slate-50 border border-slate-200 rounded-lg text-xs font-black text-purple-700 outline-none"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleAddTableRow}
                  disabled={!newItemValue.trim()}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-none cursor-pointer transition-all active:scale-95 disabled:opacity-40 shrink-0"
                >
                  <Plus size={14} /> Thêm vào bảng
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100/90 text-slate-500 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4 w-20 text-center">
                        {activeCategory === 'positions' ? 'THỨ TỰ' : 'STT'}
                      </th>
                      <th className="py-3 px-4">{currentCat.colHeader}</th>
                      {activeCategory === 'positions' && (
                        <th className="py-3 px-4">NHÓM CHỨC DANH</th>
                      )}
                      <th className="py-3 px-4 w-32 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedRows.length > 0 ? (
                      paginatedRows.map(({ val, order, globalIndex }) => {
                        const isEditing = editingRow?.index === globalIndex;
                        const matchedPos =
                          activeCategory === 'positions'
                            ? normalizedPositions.find((p) => p.name === val)
                            : undefined;

                        return (
                          <tr
                            key={globalIndex}
                            onDoubleClick={() =>
                              setEditingRow({ index: globalIndex, value: String(val), order })
                            }
                            className="hover:bg-purple-50/30 transition-colors group"
                          >
                            <td className="py-3 px-4 text-center font-bold text-slate-400">
                              {isEditing && activeCategory === 'positions' ? (
                                <input
                                  type="number"
                                  min={1}
                                  value={editingRow?.order ?? 1}
                                  onChange={(e) =>
                                    setEditingRow({
                                      index: globalIndex,
                                      value: editingRow?.value ?? '',
                                      order: Math.max(1, parseInt(e.target.value, 10) || 1),
                                    })
                                  }
                                  className="w-14 p-1 text-center bg-purple-50 border border-purple-400 rounded-lg text-xs font-black text-purple-700"
                                />
                              ) : (
                                globalIndex + 1
                              )}
                            </td>

                            <td className="py-2.5 px-4">
                              {isEditing ? (
                                <input
                                  autoFocus
                                  type={currentCat.inputType || 'text'}
                                  value={editingRow?.value ?? ''}
                                  onChange={(e) =>
                                    setEditingRow({
                                      index: globalIndex,
                                      value: e.target.value,
                                      order: editingRow?.order ?? 1,
                                    })
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveEditRow();
                                    } else if (e.key === 'Escape') {
                                      setEditingRow(null);
                                    }
                                  }}
                                  className="w-full px-3 py-1.5 bg-purple-50/40 border border-purple-400 rounded-lg text-xs font-bold text-slate-900 outline-none"
                                />
                              ) : (
                                <span className="font-bold text-slate-800 block py-1">
                                  {val || (
                                    <span className="text-slate-400 italic">(Chưa nhập giá trị)</span>
                                  )}
                                </span>
                              )}
                            </td>

                            {activeCategory === 'positions' && (
                              <td className="py-2.5 px-4">
                                <div className="flex flex-wrap gap-1">
                                  {matchedPos?.groups && matchedPos.groups.length > 0 ? (
                                    matchedPos.groups.map((g) => (
                                      <span
                                        key={g.groupId}
                                        className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold"
                                      >
                                        {g.groupName} (#{g.orderInGroup})
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-[11px] text-slate-400 italic">
                                      Chưa thuộc nhóm
                                    </span>
                                  )}
                                </div>
                              </td>
                            )}

                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                              {isEditing ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={handleSaveEditRow}
                                    title="Lưu thay đổi"
                                    className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg border-none cursor-pointer transition-colors"
                                  >
                                    <Check size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingRow(null)}
                                    title="Hủy sửa"
                                    className="p-1.5 bg-slate-100 text-slate-500 hover:bg-slate-200 rounded-lg border-none cursor-pointer transition-colors"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingRow({
                                        index: globalIndex,
                                        value: String(val),
                                        order,
                                      })
                                    }
                                    title="Chỉnh sửa"
                                    className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg border-none bg-transparent cursor-pointer transition-colors"
                                  >
                                    <Edit3 size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTableRow(globalIndex)}
                                    title="Xóa dòng này"
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg border-none bg-transparent cursor-pointer transition-colors"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={activeCategory === 'positions' ? 4 : 3}
                          className="py-10 text-center text-slate-400 italic font-medium"
                        >
                          {currentCat.items.length === 0
                            ? `Chưa có dữ liệu trong ${currentCat.label}. Hãy nhập ở ô phía trên để thêm.`
                            : 'Không tìm thấy dòng dữ liệu nào phù hợp.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-3">
                <span className="text-[11px] font-semibold text-slate-400">
                  Hiển thị {(categoryPage - 1) * ITEMS_PER_PAGE + 1}–
                  {Math.min(categoryPage * ITEMS_PER_PAGE, indexedCategoryRows.length)} /{' '}
                  {indexedCategoryRows.length} mục
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={categoryPage === 1}
                    onClick={() => setCategoryPage(categoryPage - 1)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-purple-50 text-slate-600 disabled:opacity-40 transition-colors cursor-pointer bg-white"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="text-xs font-bold text-slate-600">
                    Trang {categoryPage}/{totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={categoryPage === totalPages}
                    onClick={() => setCategoryPage(categoryPage + 1)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-purple-50 text-slate-600 disabled:opacity-40 transition-colors cursor-pointer bg-white"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {isGroupModalOpen && (
        <PositionGroupModal
          editingGroup={editingGroup}
          allPositions={normalizedPositions}
          defaultOrder={positionGroups.length + 1}
          onClose={() => setIsGroupModalOpen(false)}
          onSaved={async () => {
            if (onRefresh) await onRefresh();
          }}
        />
      )}
    </div>
  );
}