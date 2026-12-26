import { useEffect, useState } from 'react';
import { Search, UserX, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import adminApi from '../../api/adminApi';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchUsers = (page = 1) => {
    setIsLoading(true);
    adminApi
      .listUsers({ search: search || undefined, role: roleFilter || undefined, page, limit: 15 })
      .then(({ data }) => {
        setUsers(data.data.users);
        setMeta(data.meta);
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => { fetchUsers(1); }, [roleFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsers(1);
  };

  const toggleActive = async (user) => {
    try {
      if (user.isActive) {
        await adminApi.deactivateUser(user._id);
        toast.success(`${user.name} deactivated`);
      } else {
        await adminApi.reactivateUser(user._id);
        toast.success(`${user.name} reactivated`);
      }
      setUsers((prev) => prev.map((u) => (u._id === user._id ? { ...u, isActive: !u.isActive } : u)));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-neutral-900">User Management</h1>

      <form onSubmit={handleSearchSubmit} className="flex gap-3">
        <Input icon={Search} placeholder="Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="rounded-xl border border-neutral-300 px-4 py-2.5 text-sm">
          <option value="">All roles</option>
          <option value="patient">Patients</option>
          <option value="doctor">Doctors</option>
          <option value="admin">Admins</option>
        </select>
        <Button type="submit" variant="outline">Search</Button>
      </form>

      <Card className="p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 border-b border-neutral-100">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-neutral-500">Name</th>
              <th className="text-left px-4 py-3 font-medium text-neutral-500">Email</th>
              <th className="text-left px-4 py-3 font-medium text-neutral-500">Role</th>
              <th className="text-left px-4 py-3 font-medium text-neutral-500">Status</th>
              <th className="text-right px-4 py-3 font-medium text-neutral-500">Action</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={5} className="text-center py-8 text-neutral-400">Loading...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={5} className="text-center py-8 text-neutral-400">No users found</td></tr>
            ) : (
              users.map((u) => (
                <tr key={u._id} className="border-b border-neutral-50 last:border-0">
                  <td className="px-4 py-3 font-medium text-neutral-900">{u.name}</td>
                  <td className="px-4 py-3 text-neutral-600">{u.email}</td>
                  <td className="px-4 py-3 capitalize text-neutral-600">{u.role}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-500'}`}>
                      {u.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => toggleActive(u)}
                        className="text-xs flex items-center gap-1 ml-auto text-neutral-500 hover:text-neutral-900"
                      >
                        {u.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                        {u.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      {meta.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: meta.totalPages }, (_, i) => (
            <button
              key={i}
              onClick={() => fetchUsers(i + 1)}
              className={`w-8 h-8 rounded-lg text-sm ${meta.page === i + 1 ? 'bg-primary-600 text-white' : 'bg-neutral-100 text-neutral-600'}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserManagement;