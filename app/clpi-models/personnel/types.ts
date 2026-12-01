import {
  LayoutDashboard,
  Building2,
  BarChart3,
  CheckSquare,
  FileSpreadsheet,
  ClipboardCheck,
  UserCheck,
  CalendarRange,
  Users,
} from 'lucide-react';

export type ClpiRoleKey = 'MEMBER' | 'UNIT_MANAGER' | 'REVIEWER' | 'ADMIN';
export type ClpiPermissionAction = 'view' | 'create' | 'edit' | 'delete';

export interface PositionAssignmentItem {
  id: string;
  positionName: string;
  unitName: string;
  isPrimary?: boolean;
}

export interface OfficerItem {
  id: string;
  userId?: string;
  code: string;
  name: string;
  position: string;
  unit: string;
  positionAssignments?: PositionAssignmentItem[];
  role: ClpiRoleKey; // Giữ tương thích ngược nếu dữ liệu cũ chỉ có 1 role
  roles: ClpiRoleKey[]; // Danh sách nhiều vai trò CLPI của cán bộ
  avatarUrl?: string;
}

export interface ClpiRoleDefinition {
  key: ClpiRoleKey;
  name: string;
  shortName: string;
  order: number;
  description: string;
  badgeStyle: string;
  permissions: string[];
}

export const CLPI_MENU_ITEMS = [
  { id: 'clpi-dashboard', name: 'Tổng quan CLPI cá nhân', icon: LayoutDashboard },
  { id: 'clpi-unit-dashboard', name: 'Bảng điều khiển Đơn vị', icon: Building2 },
  { id: 'clpi-faculty-dashboard', name: 'Thống kê & Báo cáo toàn khoa', icon: BarChart3 },
  { id: 'clpi-tasks', name: 'Quản lý & Giao công việc', icon: CheckSquare },
  { id: 'clpi-reports', name: 'Báo cáo công tác tháng', icon: FileSpreadsheet },
  { id: 'clpi-self-eval', name: 'Tự đánh giá CLPI (WPI/LEI/CEI/SDI)', icon: ClipboardCheck },
  { id: 'clpi-reviews', name: 'Thẩm định & Phê duyệt hồ sơ', icon: UserCheck },
  { id: 'clpi-cycles', name: 'Quản lý chu kỳ & Trọng số CLPI', icon: CalendarRange },
  { id: 'clpi-personnel', name: 'Nhân sự & Phân quyền CLPI', icon: Users },
];

export const DEFAULT_CLPI_ROLES: ClpiRoleDefinition[] = [
  {
    key: 'ADMIN',
    name: 'Quản trị (BTV Đoàn khoa - TT LCH khoa)',
    shortName: 'Quản trị (BTV - TT LCH)',
    order: 1,
    description:
      'Toàn quyền thiết lập chu kỳ, trọng số CLPI, phê duyệt & công bố kết quả cuối cùng, xem thống kê toàn khoa và quản lý nhân sự.',
    badgeStyle: 'bg-purple-50 text-purple-700 border-purple-200',
    permissions: CLPI_MENU_ITEMS.flatMap((m) => [
      m.id,
      `${m.id}:view`,
      `${m.id}:create`,
      `${m.id}:edit`,
      `${m.id}:delete`,
    ]),
  },
  {
    key: 'REVIEWER',
    name: 'Người kiểm tra',
    shortName: 'Người kiểm tra',
    order: 2,
    description:
      'Thẩm định hồ sơ tự đánh giá được phân công, đối chiếu minh chứng, chấm điểm đề xuất và gửi yêu cầu bổ sung.',
    badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200',
    permissions: [
      'clpi-dashboard',
      'clpi-dashboard:view',
      'clpi-unit-dashboard',
      'clpi-unit-dashboard:view',
      'clpi-tasks',
      'clpi-tasks:view',
      'clpi-tasks:create',
      'clpi-tasks:edit',
      'clpi-reports',
      'clpi-reports:view',
      'clpi-reports:create',
      'clpi-reports:edit',
      'clpi-self-eval',
      'clpi-self-eval:view',
      'clpi-self-eval:create',
      'clpi-self-eval:edit',
      'clpi-reviews',
      'clpi-reviews:view',
      'clpi-reviews:create',
      'clpi-reviews:edit',
    ],
  },
  {
    key: 'UNIT_MANAGER',
    name: 'Trưởng đơn vị',
    shortName: 'Trưởng đơn vị',
    order: 3,
    description:
      'Giao công việc cho thành viên trong đơn vị phụ trách (Chi đoàn, CLB, Ban chuyên môn) và theo dõi Dashboard đơn vị.',
    badgeStyle: 'bg-blue-50 text-[#0054a5] border-blue-200',
    permissions: [
      'clpi-dashboard',
      'clpi-dashboard:view',
      'clpi-unit-dashboard',
      'clpi-unit-dashboard:view',
      'clpi-tasks',
      'clpi-tasks:view',
      'clpi-tasks:create',
      'clpi-tasks:edit',
      'clpi-reports',
      'clpi-reports:view',
      'clpi-reports:create',
      'clpi-reports:edit',
      'clpi-self-eval',
      'clpi-self-eval:view',
      'clpi-self-eval:create',
      'clpi-self-eval:edit',
    ],
  },
  {
    key: 'MEMBER',
    name: 'Thành viên',
    shortName: 'Thành viên',
    order: 4,
    description:
      'Thực hiện công việc được giao, cập nhật tiến độ, nộp minh chứng, nộp báo cáo tháng, tự đánh giá CLPI và xem kết quả cá nhân.',
    badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    permissions: [
      'clpi-dashboard',
      'clpi-dashboard:view',
      'clpi-tasks',
      'clpi-tasks:view',
      'clpi-tasks:edit',
      'clpi-reports',
      'clpi-reports:view',
      'clpi-reports:create',
      'clpi-reports:edit',
      'clpi-self-eval',
      'clpi-self-eval:view',
      'clpi-self-eval:create',
      'clpi-self-eval:edit',
    ],
  },
];

export const normalizeOfficerRoles = (officer: Partial<OfficerItem>): ClpiRoleKey[] => {
  const validKeys: ClpiRoleKey[] = ['MEMBER', 'UNIT_MANAGER', 'REVIEWER', 'ADMIN'];
  const mapLegacy = (r: string): ClpiRoleKey | null => {
    const upper = String(r || '').trim().toUpperCase();
    if (validKeys.includes(upper as ClpiRoleKey)) return upper as ClpiRoleKey;
    if (upper.includes('ADMIN') || upper.includes('BTV')) return 'ADMIN';
    if (upper.includes('REVIEW')) return 'REVIEWER';
    if (upper.includes('UNIT') || upper.includes('MANAGER')) return 'UNIT_MANAGER';
    if (upper.includes('OFFICER') || upper.includes('MEMBER')) return 'MEMBER';
    return null;
  };

  const result = new Set<ClpiRoleKey>();
  if (Array.isArray(officer.roles)) {
    officer.roles.forEach((r) => {
      const mapped = mapLegacy(r);
      if (mapped) result.add(mapped);
    });
  }
  if (officer.role) {
    const mapped = mapLegacy(officer.role);
    if (mapped) result.add(mapped);
  }
  if (result.size === 0) result.add('MEMBER');

  return Array.from(result).sort((a, b) => {
    const orderA = DEFAULT_CLPI_ROLES.find((r) => r.key === a)?.order ?? 99;
    const orderB = DEFAULT_CLPI_ROLES.find((r) => r.key === b)?.order ?? 99;
    return orderA - orderB;
  });
};

export const checkClpiPermission = (
  rolePermissions: string[] | undefined,
  moduleId: string,
  action: ClpiPermissionAction = 'view'
): boolean => {
  if (!rolePermissions || !Array.isArray(rolePermissions)) return false;
  if (rolePermissions.includes(`${moduleId}:${action}`)) return true;
  const hasExplicit = rolePermissions.some((p) => p.startsWith(`${moduleId}:`));
  if (!hasExplicit && rolePermissions.includes(moduleId)) {
    return true;
  }
  return false;
};