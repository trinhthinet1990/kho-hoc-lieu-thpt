import { useState } from 'react';
import { FolderTree, Layers, ShieldCheck, Users } from 'lucide-react';
import { TabCurriculum } from '../components/admin/TabCurriculum';
import { TabResources } from '../components/admin/TabResources';
import { TabUsers } from '../components/admin/TabUsers';

type AdminTabKey = 'users' | 'curriculum' | 'resources';

const ADMIN_TABS: Array<{
  key: AdminTabKey;
  label: string;
  description: string;
}> = [
  {
    key: 'users',
    label: '1. Duyệt tài khoản',
    description: 'Phê duyệt học sinh mới và quản lý trạng thái thành viên',
  },
  {
    key: 'curriculum',
    label: '2. Chương & Bài học',
    description: 'Quản lý khung chương trình 4 môn và sinh slug bài học',
  },
  {
    key: 'resources',
    label: '3. Học liệu số',
    description: 'Đăng tải học liệu đa định dạng, ảnh bìa và nhãn AI học sinh',
  },
];

export function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTabKey>('users');

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Quản trị Kho Học Liệu Số
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Khu vực điều hành tập trung cho Quản trị viên: duyệt tài khoản, biên tập
              chương trình và xuất bản học liệu.
            </p>
          </div>
        </div>

        <div
          className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          role="tablist"
          aria-label="Các mục quản trị"
        >
          {ADMIN_TABS.map((tab) => {
            const isSelected = activeTab === tab.key;
            const Icon =
              tab.key === 'users'
                ? Users
                : tab.key === 'curriculum'
                ? FolderTree
                : Layers;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.key)}
                className={`flex min-h-14 flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 shadow-2xs'
                    : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-2 text-sm font-extrabold">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </span>
                <span className="mt-1 text-xs text-slate-600">{tab.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        {activeTab === 'users' && <TabUsers />}
        {activeTab === 'curriculum' && <TabCurriculum />}
        {activeTab === 'resources' && <TabResources />}
      </section>
    </div>
  );
}
