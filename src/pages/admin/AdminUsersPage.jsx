import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import {
  fetchAllUsers,
  updateUserRole,
  updateUserStatus,
} from '../../services/admin/adminService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DataTable } from '../../components/common/DataTable';
import { Badge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/EmptyState';
import { formatDate } from '../../utils/formatters';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await fetchAllUsers();
      setUsers(data);
    } catch (err) {
      toast.error('Failed to load users', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await updateUserRole(userId, newRole);
      toast.success('Role updated');
      load();
    } catch (err) {
      toast.error('Failed to update role', err.message);
    }
  };

  const handleStatusChange = async (userId, newStatus) => {
    try {
      await updateUserStatus(userId, newStatus);
      toast.success('Account status updated');
      load();
    } catch (err) {
      toast.error('Failed to update status', err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading user directory..." />;

  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        u.full_name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const columns = [
    {
      key: 'full_name',
      header: 'User',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-medium text-navy-900">{row.full_name || 'Unnamed'}</p>
          <p className="text-xs text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      render: (row) => (
        <select
          value={row.role}
          disabled={row.id === currentUser.id}
          onChange={(e) => handleRoleChange(row.id, e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 disabled:opacity-50"
          aria-label={`Role for ${row.email}`}
        >
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
          <option value="admin">Admin</option>
        </select>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2">
          <Badge tone={row.status === 'active' ? 'green' : 'red'}>{row.status}</Badge>
          {row.id !== currentUser.id && (
            <button
              type="button"
              onClick={() =>
                handleStatusChange(row.id, row.status === 'active' ? 'suspended' : 'active')
              }
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              {row.status === 'active' ? 'Suspend' : 'Activate'}
            </button>
          )}
        </div>
      ),
    },
    {
      key: 'created_at',
      header: 'Joined',
      sortable: true,
      render: (row) => <span className="text-xs text-slate-500">{formatDate(row.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">User &amp; Role Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Promote teachers, manage student accounts, and enforce role-based access control.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="all">All Roles</option>
          <option value="student">Students</option>
          <option value="teacher">Teachers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <DataTable columns={columns} data={filtered} pageSize={12} />
    </div>
  );
}
