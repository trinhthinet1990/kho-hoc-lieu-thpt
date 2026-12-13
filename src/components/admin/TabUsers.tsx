import { useCallback, useEffect, useState } from 'react';
import { Check, Lock, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../common/StateFeedback';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchAdminProfiles,
  updateProfileAccountStatus,
} from '../../lib/adminApi';
import type { AccountStatus, Profile } from '../../types/database';

const STATUS_TABS: Array<{ value: AccountStatus; label: string }> = [
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'active', label: 'Đang hoạt động' },
  { value: 'suspended', label: 'Tạm khóa' },
];

function formatDateVi(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function TabUsers() {
  const { user: currentUser } = useAuth();
  const [statusFilter, setStatusFilter] = useState<AccountStatus>('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminProfiles(statusFilter);
      setProfiles(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải danh sách người dùng.'
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const handleChangeStatus = async (
    targetProfile: Profile,
    nextStatus: AccountStatus
  ) => {
    setUpdatingId(targetProfile.id);
    setError(null);
    try {
      await updateProfileAccountStatus(targetProfile.id, nextStatus);
      await loadProfiles();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật trạng thái tài khoản.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredProfiles = normalizedQuery
    ? profiles.filter((p) => {
        const haystack = [
          p.full_name,
          p.email ?? '',
          p.school_name ?? '',
          p.class_name ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : profiles;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc trạng thái tài khoản">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={`min-h-11 rounded-xl px-4 py-2 text-sm font-bold transition ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên, email, trường, lớp..."
              aria-label="Tìm kiếm tài khoản"
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => void loadProfiles()}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            title="Làm mới danh sách"
            aria-label="Làm mới danh sách tài khoản"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => void loadProfiles()} />}

      {loading ? (
        <LoadingState message="Đang tải danh sách tài khoản..." />
      ) : filteredProfiles.length === 0 ? (
        <EmptyState
          title="Không có tài khoản nào trong mục này"
          description={
            statusFilter === 'pending'
              ? 'Hiện chưa có học sinh hoặc giáo viên nào đang chờ duyệt.'
              : 'Không tìm thấy tài khoản khớp với điều kiện lọc hiện tại.'
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">Họ tên &amp; Email</th>
                  <th className="px-4 py-3.5">Trường / Lớp</th>
                  <th className="px-4 py-3.5">Ngày đăng ký</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProfiles.map((item) => {
                  const isSelf = item.id === currentUser?.id;
                  const isUpdating = updatingId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {item.full_name || '(Chưa khai báo tên)'}
                          </span>
                          {item.role === 'admin' && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                              Admin
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.email ?? 'Không có email'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        <p className="font-medium">
                          {item.school_name || 'Chưa khai báo trường'}
                        </p>
                        <p className="text-xs text-slate-500">
                          Lớp: {item.class_name || '—'} •{' '}
                          {item.profile_completed ? 'Đã khai báo' : 'Chưa xong hồ sơ'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatDateVi(item.created_at)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                            item.account_status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.account_status === 'pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {item.account_status === 'active'
                            ? 'Hoạt động'
                            : item.account_status === 'pending'
                            ? 'Chờ duyệt'
                            : 'Tạm khóa'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-2">
                          {item.account_status !== 'active' && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => void handleChangeStatus(item, 'active')}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Duyệt
                            </button>
                          )}

                          {item.account_status !== 'suspended' && !isSelf && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => void handleChangeStatus(item, 'suspended')}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                            >
                              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                              Tạm khóa
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
