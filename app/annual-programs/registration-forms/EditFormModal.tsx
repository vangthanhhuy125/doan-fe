'use client';

import { useState, useEffect } from 'react';
import { X, Edit3, UserCheck, Loader2, GraduationCap, Plus, Sparkles } from 'lucide-react';
import { RegistrationForm, ProgramConfig } from './types';

interface Props {
  form: RegistrationForm;
  onClose: () => void;
  onSave: (updated: RegistrationForm) => void | Promise<void>;
}

const DEFAULT_DEPARTMENTS = [
  'Ban Nội dung',
  'Ban Truyền thông',
  'Ban Hậu cần',
  'Ban Đối ngoại',
];

const DEFAULT_COMMON_LEADERSHIP_OPTIONS = [
  'Trưởng Ban Tổ chức',
  'Phó Trưởng Ban Tổ chức',
  'Support BOD',
];

const DEPT_ROLE_TEMPLATES: {
  key: 'head' | 'deputy' | 'support';
  label: string;
  build: (dept: string) => string;
}[] = [
  { key: 'head', label: 'Trưởng ban', build: (dept) => `Trưởng ${dept}` },
  { key: 'deputy', label: 'Phó ban', build: (dept) => `Phó Trưởng ${dept}` },
  { key: 'support', label: 'Support', build: (dept) => `Support ${dept}` },
];

const POPULAR_INTAKES = ['2021', '2022', '2023', '2024', '2025', '2026'];

const BADGE_COLOR_PALETTES = [
  'bg-rose-50 text-rose-700 border-rose-200',
  'bg-cyan-50 text-cyan-700 border-cyan-200',
  'bg-indigo-50 text-indigo-700 border-indigo-200',
  'bg-pink-50 text-pink-700 border-pink-200',
  'bg-teal-50 text-teal-700 border-teal-200',
  'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
  'bg-orange-50 text-orange-700 border-orange-200',
  'bg-violet-50 text-violet-700 border-violet-200',
  'bg-sky-50 text-sky-700 border-sky-200',
  'bg-red-50 text-red-700 border-red-200',
  'bg-lime-50 text-lime-700 border-lime-200',
];

const normalizeText = (str: string) => str.trim().replace(/\s+/g, ' ').toLowerCase();

const stripDeptPrefix = (dept: string) => dept.replace(/^Ban\s+/i, '').trim();

const normalizeDeptName = (raw: string): string => {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  if (/^(ban|tiểu\s+ban|tổ|đội|nhóm|clb)\s+/i.test(trimmed)) {
    return trimmed;
  }
  return `Ban ${trimmed}`;
};

const getDeptBadgeStyle = (dept: string) => {
  const clean = stripDeptPrefix(dept).toLowerCase();
  if (clean === 'nội dung') return 'bg-blue-50 text-blue-700 border-blue-200';
  if (clean === 'truyền thông') return 'bg-purple-50 text-purple-700 border-purple-200';
  if (clean === 'hậu cần') return 'bg-amber-50 text-amber-700 border-amber-200';
  if (clean === 'đối ngoại') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (clean === 'tổ chức') return 'bg-slate-100 text-slate-700 border-slate-300';

  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  return BADGE_COLOR_PALETTES[Math.abs(hash) % BADGE_COLOR_PALETTES.length];
};

const getRoleKindAndDept = (
  option: string,
  departments: string[]
): { roleKey: 'head' | 'deputy' | 'support' | null; dept: string | null } => {
  const opt = option.trim().replace(/\s+/g, ' ');
  let roleKey: 'head' | 'deputy' | 'support' | null = null;
  let rest = '';

  if (/^phó\s+trưởng\s+/i.test(opt)) {
    roleKey = 'deputy';
    rest = opt.replace(/^phó\s+trưởng\s+/i, '').trim();
  } else if (/^phó\s+/i.test(opt)) {
    roleKey = 'deputy';
    rest = opt.replace(/^phó\s+/i, '').trim();
  } else if (/^trưởng\s+/i.test(opt)) {
    roleKey = 'head';
    rest = opt.replace(/^trưởng\s+/i, '').trim();
  } else if (/^(support|hỗ\s+trợ)\s+/i.test(opt)) {
    roleKey = 'support';
    rest = opt.replace(/^(support|hỗ\s+trợ)\s+/i, '').trim();
  }

  if (!roleKey) return { roleKey: null, dept: null };

  const restClean = stripDeptPrefix(rest).toLowerCase();
  const matchedDept = departments.find(
    (d) =>
      normalizeText(d) === rest.toLowerCase() ||
      stripDeptPrefix(d).toLowerCase() === restClean
  );

  return { roleKey, dept: matchedDept || null };
};

const buildInitialLeadershipOptions = (departments: string[]) => {
  const opts: string[] = [];
  departments.forEach((dept) => {
    DEPT_ROLE_TEMPLATES.forEach((tpl) => {
      const title = tpl.build(dept);
      if (!opts.some((o) => normalizeText(o) === normalizeText(title))) {
        opts.push(title);
      }
    });
  });
  DEFAULT_COMMON_LEADERSHIP_OPTIONS.forEach((common) => {
    if (!opts.some((o) => normalizeText(o) === normalizeText(common))) {
      opts.push(common);
    }
  });
  return opts;
};

const mapFormPrograms = (rawPrograms: ProgramConfig[] = []): ProgramConfig[] =>
  rawPrograms.map((p) => ({
    ...p,
    description: p.description || '',
    departments: Array.isArray(p.departments) ? [...p.departments] : [],
    target_intakes: Array.isArray(p.target_intakes) ? [...p.target_intakes] : [],
    enable_leadership_survey: p.enable_leadership_survey ?? false,
    leadership_title:
      p.leadership_title || 'Đăng ký nguyện vọng ứng cử vị trí Trưởng / Phó Ban / Support:',
    leadership_options: Array.isArray(p.leadership_options) ? [...p.leadership_options] : [],
  }));

export default function EditFormModal({ form, onClose, onSave }: Props) {
  const [title, setTitle] = useState(form.title);
  const [description, setDescription] = useState(form.description);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customDeptInputs, setCustomDeptInputs] = useState<Record<string, string>>({});
  const [customRoleInputs, setCustomRoleInputs] = useState<Record<string, string>>({});
  const [programs, setPrograms] = useState<ProgramConfig[]>(() =>
    mapFormPrograms(form.programs || [])
  );

  useEffect(() => {
    if (form) {
      setTitle(form.title || '');
      setDescription(form.description || '');
      setPrograms(mapFormPrograms(form.programs || []));
    }
  }, [form]);

  const handleToggleIntake = (pIdx: number, intake: string) => {
    setPrograms((prev) =>
      prev.map((item, idx) => {
        if (idx !== pIdx) return item;
        const current = item.target_intakes || [];
        const updated = current.includes(intake)
          ? current.filter((i) => i !== intake)
          : [...current, intake];
        return { ...item, target_intakes: updated };
      })
    );
  };

  const handleResetIntakes = (pIdx: number) => {
    setPrograms((prev) =>
      prev.map((item, idx) => (idx !== pIdx ? item : { ...item, target_intakes: [] }))
    );
  };

  const handleConfigChange = (idx: number, field: string, value: any) => {
    setPrograms((prev) =>
      prev.map((item, pIdx) => (pIdx === idx ? { ...item, [field]: value } : item))
    );
  };

  const handleToggleSurveyEnabled = (pIdx: number, checked: boolean) => {
    setPrograms((prev) =>
      prev.map((item, idx) => {
        if (idx !== pIdx) return item;
        if (checked && (!item.leadership_options || item.leadership_options.length === 0)) {
          return {
            ...item,
            enable_leadership_survey: true,
            leadership_options: buildInitialLeadershipOptions(item.departments),
          };
        }
        return { ...item, enable_leadership_survey: checked };
      })
    );
  };

  const isDeptSelected = (selectedDepts: string[], targetDept: string) => {
    const targetClean = stripDeptPrefix(targetDept).toLowerCase();
    return selectedDepts.some((d) => stripDeptPrefix(d).toLowerCase() === targetClean);
  };

  const handleTogglePresetDept = (pIdx: number, presetDept: string) => {
    setPrograms((prev) =>
      prev.map((config, idx) => {
        if (idx !== pIdx) return config;
        const targetClean = stripDeptPrefix(presetDept).toLowerCase();
        const existingDept = config.departments.find(
          (d) => stripDeptPrefix(d).toLowerCase() === targetClean
        );

        if (existingDept) {
          return {
            ...config,
            departments: config.departments.filter((d) => d !== existingDept),
            leadership_options: (config.leadership_options || []).filter(
              (opt) => getRoleKindAndDept(opt, config.departments).dept !== existingDept
            ),
          };
        }

        const newDepts = [...config.departments, presetDept];
        const newOpts = [...(config.leadership_options || [])];
        DEPT_ROLE_TEMPLATES.forEach((tpl) => {
          const roleTitle = tpl.build(presetDept);
          if (!newOpts.some((o) => normalizeText(o) === normalizeText(roleTitle))) {
            newOpts.push(roleTitle);
          }
        });
        return { ...config, departments: newDepts, leadership_options: newOpts };
      })
    );
  };

  const handleAddCustomDept = (pIdx: number) => {
    const key = String(pIdx);
    const formatted = normalizeDeptName(customDeptInputs[key] || '');
    if (!formatted) return;

    setPrograms((prev) =>
      prev.map((config, idx) => {
        if (idx !== pIdx) return config;
        const targetClean = stripDeptPrefix(formatted).toLowerCase();
        if (config.departments.some((d) => stripDeptPrefix(d).toLowerCase() === targetClean)) {
          return config;
        }

        const newDepts = [...config.departments, formatted];
        const newOpts = [...(config.leadership_options || [])];
        DEPT_ROLE_TEMPLATES.forEach((tpl) => {
          const roleTitle = tpl.build(formatted);
          if (!newOpts.some((o) => normalizeText(o) === normalizeText(roleTitle))) {
            newOpts.push(roleTitle);
          }
        });
        return { ...config, departments: newDepts, leadership_options: newOpts };
      })
    );
    setCustomDeptInputs((prev) => ({ ...prev, [key]: '' }));
  };

  const handleRemoveDept = (pIdx: number, deptName: string) => {
    setPrograms((prev) =>
      prev.map((config, idx) => {
        if (idx !== pIdx) return config;
        return {
          ...config,
          departments: config.departments.filter((d) => d !== deptName),
          leadership_options: (config.leadership_options || []).filter(
            (opt) => getRoleKindAndDept(opt, config.departments).dept !== deptName
          ),
        };
      })
    );
  };

  const isDeptRoleChecked = (
    config: ProgramConfig,
    dept: string,
    roleKey: 'head' | 'deputy' | 'support'
  ) =>
    (config.leadership_options || []).some((opt) => {
      const info = getRoleKindAndDept(opt, config.departments);
      return info.dept === dept && info.roleKey === roleKey;
    });

  const handleToggleDeptRole = (
    pIdx: number,
    dept: string,
    roleKey: 'head' | 'deputy' | 'support'
  ) => {
    const tpl = DEPT_ROLE_TEMPLATES.find((t) => t.key === roleKey);
    if (!tpl) return;

    setPrograms((prev) =>
      prev.map((config, idx) => {
        if (idx !== pIdx) return config;
        const currentOpts = config.leadership_options || [];
        const hasRole = currentOpts.some((opt) => {
          const info = getRoleKindAndDept(opt, config.departments);
          return info.dept === dept && info.roleKey === roleKey;
        });

        if (hasRole) {
          return {
            ...config,
            leadership_options: currentOpts.filter((opt) => {
              const info = getRoleKindAndDept(opt, config.departments);
              return !(info.dept === dept && info.roleKey === roleKey);
            }),
          };
        }

        return { ...config, leadership_options: [...currentOpts, tpl.build(dept)] };
      })
    );
  };

  const handleToggleAllRolesForDept = (pIdx: number, dept: string) => {
    setPrograms((prev) =>
      prev.map((config, idx) => {
        if (idx !== pIdx) return config;
        const currentOpts = config.leadership_options || [];
        const allSelected = DEPT_ROLE_TEMPLATES.every((tpl) =>
          currentOpts.some((opt) => {
            const info = getRoleKindAndDept(opt, config.departments);
            return info.dept === dept && info.roleKey === tpl.key;
          })
        );
        const withoutThisDept = currentOpts.filter(
          (opt) => getRoleKindAndDept(opt, config.departments).dept !== dept
        );

        if (allSelected) {
          return { ...config, leadership_options: withoutThisDept };
        }
        const added = DEPT_ROLE_TEMPLATES.map((tpl) => tpl.build(dept));
        return { ...config, leadership_options: [...withoutThisDept, ...added] };
      })
    );
  };

  const handleToggleCommonOption = (pIdx: number, optionName: string) => {
    const targetNorm = normalizeText(optionName);
    setPrograms((prev) =>
      prev.map((config, idx) => {
        if (idx !== pIdx) return config;
        const currentOpts = config.leadership_options || [];
        const exists = currentOpts.some((o) => normalizeText(o) === targetNorm);
        return {
          ...config,
          leadership_options: exists
            ? currentOpts.filter((o) => normalizeText(o) !== targetNorm)
            : [...currentOpts, optionName],
        };
      })
    );
  };

  const handleAddCustomRole = (pIdx: number) => {
    const key = String(pIdx);
    const trimmed = (customRoleInputs[key] || '').trim().replace(/\s+/g, ' ');
    if (!trimmed) return;

    setPrograms((prev) =>
      prev.map((config, idx) => {
        if (idx !== pIdx) return config;
        const currentOpts = config.leadership_options || [];
        if (currentOpts.some((o) => normalizeText(o) === normalizeText(trimmed))) {
          return config;
        }
        return { ...config, leadership_options: [...currentOpts, trimmed] };
      })
    );
    setCustomRoleInputs((prev) => ({ ...prev, [key]: '' }));
  };

  const handleRemoveLeadershipOption = (pIdx: number, optionName: string) => {
    setPrograms((prev) =>
      prev.map((config, idx) =>
        idx !== pIdx
          ? config
          : {
              ...config,
              leadership_options: (config.leadership_options || []).filter(
                (o) => o !== optionName
              ),
            }
      )
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      let currentUserId = '';
      if (typeof window !== 'undefined') {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          try {
            const user = JSON.parse(userStr);
            currentUserId = user._id || user.user_id || user.id || '';
          } catch (err) {
            console.error(err);
          }
        }
      }

      const updatedForm: RegistrationForm = {
        ...form,
        title,
        description,
        created_by: (form as any).created_by || currentUserId,
        programs,
      } as any;

      await onSave(updatedForm);
      onClose();
    } catch (error) {
      console.error(error);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in zoom-in duration-200 text-black">
      <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden border border-white/20 max-h-[90vh] flex flex-col">
        <div className="bg-amber-500 p-5 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2">
            <Edit3 size={20} />
            <h3 className="font-bold uppercase tracking-widest text-sm">
              Chỉnh sửa phiếu đăng ký
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 hover:bg-white/10 rounded-full text-white border-none bg-transparent cursor-pointer disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-6 flex-1 text-left">
          <div className="space-y-4 bg-amber-50/50 p-4 rounded-2xl border border-amber-100">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-amber-600 ml-1">
                Tiêu đề phiếu
              </label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full p-3 bg-white rounded-xl border border-slate-200 font-bold text-sm outline-none focus:border-amber-500 transition-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-amber-600 ml-1">
                Mô tả phiếu
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 bg-white rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-amber-500 resize-none transition-all"
              />
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-bold text-amber-600 uppercase text-xs tracking-wider">
              Các chương trình & Phân bổ khóa ({programs.length})
            </h4>

            {programs.map((config, idx) => {
              const key = String(idx);
              const customDepts = config.departments.filter(
                (d) =>
                  !DEFAULT_DEPARTMENTS.some(
                    (def) => stripDeptPrefix(def).toLowerCase() === stripDeptPrefix(d).toLowerCase()
                  )
              );

              const commonSelectedOptions = (config.leadership_options || []).filter(
                (opt) => getRoleKindAndDept(opt, config.departments).dept === null
              );
              const presetCommonAvailable = DEFAULT_COMMON_LEADERSHIP_OPTIONS.filter(
                (preset) => getRoleKindAndDept(preset, config.departments).dept === null
              );
              const customCommonOptions = commonSelectedOptions.filter(
                (opt) =>
                  !presetCommonAvailable.some(
                    (p) => normalizeText(p) === normalizeText(opt)
                  )
              );

              return (
                <div
                  key={config.program_id || idx}
                  className="p-5 bg-white rounded-2xl border border-amber-100 space-y-4 shadow-sm"
                >
                  <span className="font-black text-slate-800 text-sm block border-b border-amber-100 pb-2">
                    {idx + 1}. {config.program_name}
                  </span>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-amber-600 ml-1">
                      Mô tả chương trình
                    </label>
                    <input
                      type="text"
                      value={config.description}
                      onChange={(e) => handleConfigChange(idx, 'description', e.target.value)}
                      className="w-full p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-amber-500 transition-all"
                    />
                  </div>

                  <div className="space-y-2 pt-2 border-t border-amber-100">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold uppercase text-amber-700 flex items-center gap-1.5">
                        <GraduationCap size={14} /> Khóa phân bổ cho chương trình này
                      </label>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {!config.target_intakes || config.target_intakes.length === 0
                          ? 'Mọi khóa đều được đăng ký'
                          : `Giới hạn: ${config.target_intakes.length} khóa`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleResetIntakes(idx)}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                          !config.target_intakes || config.target_intakes.length === 0
                            ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        Tất cả các khóa
                      </button>

                      {POPULAR_INTAKES.map((intake) => {
                        const isChecked = config.target_intakes?.includes(intake);
                        return (
                          <button
                            key={intake}
                            type="button"
                            onClick={() => handleToggleIntake(idx, intake)}
                            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                              isChecked
                                ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {isChecked ? `✓ K${intake}` : `K${intake}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-amber-100">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <label className="text-[10px] font-bold uppercase text-amber-600 ml-1">
                        Danh sách Ban tuyển chọn (chọn nhanh 4 ban mặc định hoặc nhập thêm)
                      </label>
                      <span className="text-[11px] font-bold text-amber-700">
                        Đã chọn: {config.departments.length} ban
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {DEFAULT_DEPARTMENTS.map((preset) => {
                        const active = isDeptSelected(config.departments, preset);
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => handleTogglePresetDept(idx, preset)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              active
                                ? getDeptBadgeStyle(preset)
                                : 'bg-white text-slate-400 border-dashed border-slate-300 hover:border-slate-400 hover:text-slate-600'
                            }`}
                          >
                            <span>{active ? '✓' : '+'}</span>
                            <span>{preset}</span>
                          </button>
                        );
                      })}

                      {customDepts.map((dept) => (
                        <span
                          key={dept}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${getDeptBadgeStyle(
                            dept
                          )}`}
                        >
                          <span>✓ {dept}</span>
                          <X
                            size={12}
                            className="cursor-pointer hover:text-red-500 ml-0.5"
                            onClick={() => handleRemoveDept(idx, dept)}
                          />
                        </span>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customDeptInputs[key] || ''}
                        onChange={(e) =>
                          setCustomDeptInputs((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        placeholder="Thêm ban khác (VD: Kỹ thuật, Văn nghệ, Tài trợ...) rồi Enter"
                        className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none focus:border-amber-500 focus:bg-white transition-all"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomDept(idx);
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCustomDept(idx)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold border-none cursor-pointer shrink-0"
                      >
                        <Plus size={14} /> Thêm ban
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-amber-50/60 rounded-2xl border border-amber-200 space-y-4">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={config.enable_leadership_survey || false}
                        onChange={(e) => handleToggleSurveyEnabled(idx, e.target.checked)}
                        className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                      />
                      <span className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
                        <UserCheck size={15} /> Khảo sát nguyện vọng ứng cử (Trưởng ban / Phó ban / Support & chức danh khác)
                      </span>
                    </label>

                    {config.enable_leadership_survey && (
                      <div className="space-y-4 pl-4 border-l-2 border-amber-400">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-amber-700">
                            Tiêu đề nội dung ứng cử
                          </label>
                          <input
                            type="text"
                            value={config.leadership_title || ''}
                            onChange={(e) =>
                              handleConfigChange(idx, 'leadership_title', e.target.value)
                            }
                            placeholder="VD: Đăng ký nguyện vọng ứng cử vị trí Trưởng / Phó Ban / Support:"
                            className="w-full p-2.5 bg-white rounded-xl border border-amber-200 text-xs font-bold outline-none focus:border-amber-500"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] font-bold uppercase text-amber-700 block">
                            Vị trí trong từng Ban đã chọn
                          </label>

                          {config.departments.length === 0 ? (
                            <p className="text-xs text-slate-400 italic bg-white p-3 rounded-xl border border-dashed border-amber-200">
                              Hãy chọn hoặc thêm ít nhất 1 Ban ở trên để cấu hình 3 vị trí Trưởng ban, Phó ban, Support.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {config.departments.map((dept) => {
                                const allChecked = DEPT_ROLE_TEMPLATES.every((tpl) =>
                                  isDeptRoleChecked(config, dept, tpl.key)
                                );
                                return (
                                  <div
                                    key={dept}
                                    className="bg-white p-3 rounded-xl border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${getDeptBadgeStyle(
                                          dept
                                        )}`}
                                      >
                                        {dept}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleAllRolesForDept(idx, dept)}
                                        className="text-[10px] font-bold text-slate-400 hover:text-amber-700 bg-transparent border-none cursor-pointer underline"
                                      >
                                        {allChecked ? 'Bỏ cả 3' : 'Chọn cả 3'}
                                      </button>
                                    </div>

                                    <div className="grid grid-cols-3 gap-2">
                                      {DEPT_ROLE_TEMPLATES.map((tpl) => {
                                        const checked = isDeptRoleChecked(config, dept, tpl.key);
                                        return (
                                          <label
                                            key={tpl.key}
                                            className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer select-none transition-all ${
                                              checked
                                                ? 'bg-amber-50 border-amber-500 text-amber-800'
                                                : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                                            }`}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={checked}
                                              onChange={() =>
                                                handleToggleDeptRole(idx, dept, tpl.key)
                                              }
                                              className="w-3.5 h-3.5 accent-amber-600 rounded cursor-pointer"
                                            />
                                            <span className="whitespace-nowrap">{tpl.label}</span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2.5 pt-2 border-t border-amber-200/80">
                          <label className="text-[10px] font-bold uppercase text-amber-800 flex items-center gap-1">
                            <Sparkles size={12} /> Chức danh chung / Khác (áp dụng cho mọi Ban)
                          </label>

                          <div className="flex flex-wrap gap-2">
                            {presetCommonAvailable.map((preset) => {
                              const active = commonSelectedOptions.some(
                                (o) => normalizeText(o) === normalizeText(preset)
                              );
                              return (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => handleToggleCommonOption(idx, preset)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                    active
                                      ? 'bg-amber-100 text-amber-900 border-amber-500'
                                      : 'bg-white text-slate-400 border-dashed border-slate-300 hover:text-slate-600 hover:border-slate-400'
                                  }`}
                                >
                                  <span>{active ? '✓' : '+'}</span>
                                  <span>{preset}</span>
                                </button>
                              );
                            })}

                            {customCommonOptions.map((opt) => (
                              <span
                                key={opt}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border bg-amber-100 text-amber-900 border-amber-400"
                              >
                                <span>✓ {opt}</span>
                                <X
                                  size={12}
                                  className="cursor-pointer hover:text-red-500 ml-0.5"
                                  onClick={() => handleRemoveLeadershipOption(idx, opt)}
                                />
                              </span>
                            ))}
                          </div>

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={customRoleInputs[key] || ''}
                              onChange={(e) =>
                                setCustomRoleInputs((prev) => ({
                                  ...prev,
                                  [key]: e.target.value,
                                }))
                              }
                              placeholder="Thêm chức danh khác (VD: Mentor, Cố vấn, MC...) rồi Enter"
                              className="flex-1 p-2.5 bg-white border border-amber-200 rounded-xl text-xs font-medium outline-none focus:border-amber-500"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddCustomRole(idx);
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleAddCustomRole(idx)}
                              className="inline-flex items-center gap-1 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold border-none cursor-pointer shrink-0"
                            >
                              <Plus size={14} /> Thêm
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl font-bold text-gray-400 hover:bg-gray-100 text-xs uppercase border-none bg-transparent cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center justify-center gap-2 px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs uppercase shadow-lg shadow-amber-100 border-none cursor-pointer transition-all active:scale-95 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Đang cập nhật...</span>
                </>
              ) : (
                <span>Cập nhật phiếu</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
