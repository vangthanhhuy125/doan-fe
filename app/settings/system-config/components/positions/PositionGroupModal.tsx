'use client';

import { useState, useMemo } from 'react';
import { X, CheckCircle2, AlertCircle, Search, ArrowUpDown, FolderKanban } from 'lucide-react';
import { PositionItem, PositionGroupItem } from './types';

interface Props {
  editingGroup: PositionGroupItem | null;
  allPositions: PositionItem[];
  defaultOrder: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export default function PositionGroupModal({
  editingGroup,
  allPositions,
  defaultOrder,
  onClose,
  onSaved,
}: Props) {
  const [name, setName] = useState(editingGroup?.name || '');
  const [order, setOrder] = useState<number>(editingGroup?.order || defaultOrder);
  const [searchPos, setSearchPos] = useState('');

  const [selectedMap, setSelectedMap] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    (editingGroup?.items || []).forEach((it) => {
      initial[it.positionId] = it.order;
    });
    return initial;
  });

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const getHeaders = () => {
    const token = localStorage.getItem('token') || '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const togglePosition = (posId: string) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[posId] !== undefined) {
        delete next[posId];
      } else {
        const maxOrder = Object.values(next).reduce((m, v) => Math.max(m, v), 0);
        next[posId] = maxOrder + 1;
      }
      return next;
    });
  };

  const changePositionOrder = (posId: string, newOrder: number) => {
    setSelectedMap((prev) => ({
      ...prev,
      [posId]: Math.max(1, newOrder || 1),
    }));
  };

  const filteredPositions = useMemo(() => {
    const q = searchPos.toLowerCase().trim();
    const list = q
      ? allPositions.filter((p) => p.name.toLowerCase().includes(q))
      : [...allPositions];

    return list.sort((a, b) => {
      const aSelected = selectedMap[a.id] !== undefined;
      const bSelected = selectedMap[b.id] !== undefined;
      if (aSelected && bSelected) return selectedMap[a.id] - selectedMap[b.id];
      if (aSelected) return -1;
      if (bSelected) return 1;
      return (a.order ?? 999) - (b.order ?? 999);
    });
  }, [allPositions, searchPos, selectedMap]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (saving) return;
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Vui lòng nhập tên nhóm chức danh.');
      return;
    }

    const items = Object.entries(selectedMap)
      .map(([positionId, posOrder]) => ({
        positionId,
        order: Number(posOrder) || 1,
      }))
      .sort((a, b) => a.order - b.order);

    setSaving(true);
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const isEdit = Boolean(editingGroup);
      const url = isEdit
        ? `${apiUrl}/system-config/position-groups/${editingGroup!.id}`
        : `${apiUrl}/system-config/position-groups`;

      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          name: name.trim(),
          order: Math.max(1, Number(order) || 1),
          items,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Không thể lưu nhóm chức danh.');
      }

      await onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lỗi kết nối máy chủ.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200 text-slate-800">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        <div
          className={`${
            editingGroup ? 'bg-amber-500' : 'bg-[#0054a5]'
          } px-6 py-4 text-white flex items-center justify-between shrink-0`}
        >
          <div className="flex items-center gap-2.5">
            <FolderKanban size={20} />
            <div>
              <h3 className="font-black text-sm uppercase tracking-wider">
                {editingGroup ? 'Cập nhật Nhóm chức danh' : 'Thêm Nhóm chức danh mới'}
              </h3>
              <p className="text-[11px] text-white/85 font-medium">
                Số thứ tự càng nhỏ thì cấp độ nhóm và chức danh càng lớn (1 là cao nhất)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-white/20 rounded-full text-white border-none bg-transparent cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 font-bold flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
            <div className="sm:col-span-3 space-y-1">
              <label className="font-bold text-slate-600 uppercase text-[11px]">
                Tên nhóm chức danh *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder="VD: Ban Thường vụ Đoàn khoa"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:border-[#0054a5] focus:bg-white"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-600 uppercase text-[11px]">
                Thứ tự nhóm *
              </label>
              <input
                type="number"
                min={1}
                required
                value={order}
                onChange={(e) => setOrder(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full p-2.5 text-center bg-slate-50 border border-slate-200 rounded-xl font-black text-[#0054a5] outline-none focus:border-[#0054a5] focus:bg-white"
              />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="font-bold text-slate-600 uppercase text-[11px] flex items-center gap-1.5">
                <ArrowUpDown size={13} className="text-[#0054a5]" />
                Chọn chức danh thuộc nhóm & Thứ tự xếp hạng ({Object.keys(selectedMap).length} đã chọn)
              </label>

              <div className="relative w-full sm:w-56">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchPos}
                  onChange={(e) => setSearchPos(e.target.value)}
                  placeholder="Lọc tên chức danh..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none focus:border-[#0054a5]"
                />
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-100 bg-slate-50/40">
              {filteredPositions.length > 0 ? (
                filteredPositions.map((pos) => {
                  const isChecked = selectedMap[pos.id] !== undefined;
                  return (
                    <div
                      key={pos.id}
                      onClick={() => togglePosition(pos.id)}
                      className={`px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isChecked ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="w-4 h-4 accent-[#0054a5] cursor-pointer shrink-0"
                        />
                        <span
                          className={`truncate ${
                            isChecked ? 'font-extrabold text-[#0054a5]' : 'font-semibold text-slate-700'
                          }`}
                        >
                          {pos.name}
                        </span>
                      </div>

                      {isChecked && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1.5 shrink-0"
                        >
                          <span className="text-[10px] font-bold text-slate-400 uppercase">
                            Thứ tự:
                          </span>
                          <input
                            type="number"
                            min={1}
                            value={selectedMap[pos.id]}
                            onChange={(e) =>
                              changePositionOrder(pos.id, parseInt(e.target.value, 10))
                            }
                            className="w-16 p-1 text-center bg-white border border-blue-300 rounded-lg font-black text-[#0054a5] outline-none focus:border-[#0054a5]"
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center text-slate-400 italic">
                  Không có chức danh nào phù hợp. Vui lòng tạo chức danh ở tab &quot;Kho chức danh gốc&quot; trước.
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl border-none cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit()}
              className={`flex items-center gap-1.5 px-5 py-2.5 ${
                editingGroup ? 'bg-amber-500 hover:bg-amber-600' : 'bg-[#0054a5] hover:bg-blue-700'
              } text-white font-bold rounded-xl border-none cursor-pointer disabled:opacity-50`}
            >
              <CheckCircle2 size={15} /> {saving ? 'Đang lưu...' : 'Lưu nhóm chức danh'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}