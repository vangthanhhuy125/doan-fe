'use client';

import { useState, useMemo } from 'react';
import {
  PlusCircle,
  Pencil,
  Trash2,
  FolderKanban,
  Award,
  Search,
  Check,
  X,
} from 'lucide-react';
import { PositionItem, PositionGroupItem } from './types';
import PositionGroupModal from './PositionGroupModal';

interface Props {
  positions: PositionItem[];
  positionGroups: PositionGroupItem[];
  onRefresh: () => Promise<void>;
}

export default function PositionGroupsSection({
  positions,
  positionGroups,
  onRefresh,
}: Props) {
  const [subTab, setSubTab] = useState<'groups' | 'master'>('groups');
  const [searchTerm, setSearchTerm] = useState('');

  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<PositionGroupItem | null>(null);

  const [newPosName, setNewPosName] = useState('');
  const [newPosOrder, setNewPosOrder] = useState<number>(positions.length + 1);
  const [addingPos, setAddingPos] = useState(false);

  const [editingPosId, setEditingPosId] = useState<string | null>(null);
  const [editPosName, setEditPosName] = useState('');
  const [editPosOrder, setEditPosOrder] = useState<number>(1);

  const getHeaders = () => {
    const token = localStorage.getItem('token') || '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const sortedGroups = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    const list = [...positionGroups].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    if (!q) return list;
    return list.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.items.some((it) => it.positionName.toLowerCase().includes(q))
    );
  }, [positionGroups, searchTerm]);

  const sortedPositions = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    const list = [...positions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    if (!q) return list;
    return list.filter((p) => p.name.toLowerCase().includes(q));
  }, [positions, searchTerm]);

  const handleDeleteGroup = async (group: PositionGroupItem) => {
    if (!confirm(`Xóa nhóm chức danh "${group.name}"? (Các chức danh gốc bên trong vẫn được giữ lại)`)) {
      return;
    }
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/system-config/position-groups/${group.id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      if (res.ok) {
        await onRefresh();
      }
    } catch {}
  };

  const handleCreatePosition = async () => {
    if (!newPosName.trim() || addingPos) return;
    setAddingPos(true);
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/system-config`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          type: 'positions',
          name: newPosName.trim(),
          order: Math.max(1, Number(newPosOrder) || 1),
        }),
      });
      if (res.ok) {
        setNewPosName('');
        setNewPosOrder(positions.length + 2);
        await onRefresh();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.message || 'Không thể thêm chức danh.');
      }
    } finally {
      setAddingPos(false);
    }
  };

  const handleSaveEditPosition = async (id: string) => {
    if (!editPosName.trim()) return;
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/system-config/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({
          name: editPosName.trim(),
          order: Math.max(1, Number(editPosOrder) || 1),
        }),
      });
      if (res.ok) {
        setEditingPosId(null);
        await onRefresh();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.message || 'Không thể cập nhật chức danh.');
      }
    } catch {}
  };

  const handleDeletePosition = async (pos: PositionItem) => {
    if (
      !confirm(
        `Xóa chức danh "${pos.name}"? Thao tác này cũng sẽ gỡ chức danh khỏi các nhóm liên quan và hồ sơ cán bộ.`
      )
    ) {
      return;
    }
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/system-config/${encodeURIComponent(pos.id)}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      if (res.ok) {
        await onRefresh();
      }
    } catch {}
  };

  return (
    <div className="space-y-5 text-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="inline-flex p-1 bg-slate-100 rounded-2xl border border-slate-200/80 self-start">
          <button
            type="button"
            onClick={() => setSubTab('groups')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border-none cursor-pointer ${
              subTab === 'groups'
                ? 'bg-[#0054a5] text-white shadow-xs'
                : 'bg-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FolderKanban size={15} /> Nhóm chức danh ({positionGroups.length})
          </button>

          <button
            type="button"
            onClick={() => setSubTab('master')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border-none cursor-pointer ${
              subTab === 'master'
                ? 'bg-[#0054a5] text-white shadow-xs'
                : 'bg-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award size={15} /> Kho chức danh gốc ({positions.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-60">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                subTab === 'groups' ? 'Tìm nhóm hoặc chức danh...' : 'Tìm tên chức danh...'
              }
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none focus:border-[#0054a5]"
            />
          </div>

          {subTab === 'groups' && (
            <button
              type="button"
              onClick={() => {
                setEditingGroup(null);
                setIsGroupModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#0054a5] hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider border-none cursor-pointer shadow-sm shrink-0"
            >
              <PlusCircle size={15} /> Thêm nhóm
            </button>
          )}
        </div>
      </div>

      {subTab === 'groups' ? (
        <div className="space-y-4">
          {sortedGroups.length > 0 ? (
            sortedGroups.map((group) => (
              <div
                key={group.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="px-2.5 py-1 rounded-lg bg-[#0054a5] text-white font-black text-xs shrink-0">
                      Cấp #{group.order}
                    </span>
                    <h4 className="font-extrabold text-sm text-slate-900 truncate">{group.name}</h4>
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
                      title="Sửa nhóm chức danh"
                      className="p-2 text-slate-500 hover:text-[#0054a5] hover:bg-blue-50 rounded-xl border-none bg-transparent cursor-pointer"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGroup(group)}
                      title="Xóa nhóm chức danh"
                      className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl border-none bg-transparent cursor-pointer"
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
                        className="px-5 py-2.5 flex items-center justify-between text-xs hover:bg-blue-50/20"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#0054a5] border border-blue-200 font-black flex items-center justify-center text-[11px]">
                            {item.order}
                          </span>
                          <span className="font-bold text-slate-800">{item.positionName}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-400">
                          Thứ tự trong nhóm: #{item.order}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-slate-400 italic">
                    Nhóm này chưa gắn chức danh nào. Nhấn biểu tượng bút chì để thêm chức danh.
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="py-12 text-center bg-slate-50/60 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400 font-semibold">
              Chưa có nhóm chức danh nào. Nhấn &quot;Thêm nhóm&quot; để phân tầng chức danh theo đơn vị/ban chấp hành.
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newPosName}
              onChange={(e) => setNewPosName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreatePosition();
                }
              }}
              placeholder="Nhập tên chức danh mới (VD: Bí thư Đoàn khoa)..."
              className="flex-1 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-[#0054a5]"
            />
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">
                Thứ tự gốc:
              </span>
              <input
                type="number"
                min={1}
                value={newPosOrder}
                onChange={(e) => setNewPosOrder(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-20 p-2 text-center bg-white border border-slate-200 rounded-xl text-xs font-black text-[#0054a5] outline-none focus:border-[#0054a5]"
              />
              <button
                type="button"
                onClick={handleCreatePosition}
                disabled={addingPos || !newPosName.trim()}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#0054a5] hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase border-none cursor-pointer disabled:opacity-40 shrink-0"
              >
                <PlusCircle size={14} /> Thêm
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] text-slate-400 font-bold uppercase">
                <tr>
                  <th className="py-3.5 px-4 w-24 text-center">THỨ TỰ</th>
                  <th className="py-3.5 px-4">TÊN CHỨC DANH</th>
                  <th className="py-3.5 px-4">THUỘC CÁC NHÓM</th>
                  <th className="py-3.5 px-4 w-28 text-right">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {sortedPositions.map((pos) => {
                  const isEditing = editingPosId === pos.id;
                  return (
                    <tr key={pos.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 text-center">
                        {isEditing ? (
                          <input
                            type="number"
                            min={1}
                            value={editPosOrder}
                            onChange={(e) =>
                              setEditPosOrder(Math.max(1, parseInt(e.target.value, 10) || 1))
                            }
                            className="w-16 p-1 text-center bg-white border border-blue-300 rounded-lg font-black text-[#0054a5]"
                          />
                        ) : (
                          <span className="font-mono font-black text-slate-500">{pos.order}</span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-extrabold text-slate-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editPosName}
                            onChange={(e) => setEditPosName(e.target.value)}
                            className="w-full p-1.5 bg-white border border-blue-300 rounded-lg font-bold outline-none"
                          />
                        ) : (
                          pos.name
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {pos.groups && pos.groups.length > 0 ? (
                            pos.groups.map((g) => (
                              <span
                                key={g.groupId}
                                className="px-2 py-0.5 rounded-md bg-blue-50 text-[#0054a5] border border-blue-200 text-[10px] font-bold"
                              >
                                {g.groupName} (#{g.orderInGroup})
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Chưa gắn nhóm</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleSaveEditPosition(pos.id)}
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg border-none bg-transparent cursor-pointer"
                            >
                              <Check size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPosId(null)}
                              className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg border-none bg-transparent cursor-pointer"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPosId(pos.id);
                                setEditPosName(pos.name);
                                setEditPosOrder(pos.order || 1);
                              }}
                              className="p-1.5 text-slate-500 hover:text-[#0054a5] hover:bg-blue-50 rounded-lg border-none bg-transparent cursor-pointer"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePosition(pos)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg border-none bg-transparent cursor-pointer"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isGroupModalOpen && (
        <PositionGroupModal
          editingGroup={editingGroup}
          allPositions={positions}
          defaultOrder={positionGroups.length + 1}
          onClose={() => setIsGroupModalOpen(false)}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
}
