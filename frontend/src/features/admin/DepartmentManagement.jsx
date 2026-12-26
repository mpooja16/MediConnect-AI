import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import departmentApi from '../../api/departmentApi';

const DepartmentManagement = () => {
  const [departments, setDepartments] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const fetchDepartments = () => {
    departmentApi.list(false).then(({ data }) => setDepartments(data.data.departments));
  };

  useEffect(() => { fetchDepartments(); }, []);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setIsCreating(true);
    try {
      await departmentApi.create({ name, description });
      toast.success('Department created');
      setName('');
      setDescription('');
      fetchDepartments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create department');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeactivate = async (dept) => {
    try {
      await departmentApi.deactivate(dept._id);
      toast.success('Department deactivated');
      fetchDepartments();
    } catch (err) {
      // Surfaces Part 10's business-rule guard verbatim — e.g. "Cannot
      // deactivate a department with 3 active doctor(s) still assigned..."
      toast.error(err.response?.data?.message || 'Failed to deactivate department', { duration: 5000 });
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-neutral-900">Department Management</h1>

      <Card>
        <h2 className="font-semibold text-neutral-900 mb-3">Add New Department</h2>
        <div className="flex gap-2">
          <Input placeholder="Department name" value={name} onChange={(e) => setName(e.target.value)} className="flex-1" />
          <Input placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} className="flex-1" />
          <Button onClick={handleCreate} isLoading={isCreating} icon={Plus}>Add</Button>
        </div>
      </Card>

      <div className="grid sm:grid-cols-2 gap-4">
        {departments.map((dept) => (
          <Card key={dept._id} className="flex items-start justify-between">
            <div>
              <p className="font-medium text-neutral-900">{dept.name}</p>
              <p className="text-sm text-neutral-500 mt-1">{dept.description}</p>
              <p className="text-xs text-neutral-400 mt-2">{dept.doctorCount} active doctor(s)</p>
            </div>
            {dept.isActive && (
              <button onClick={() => handleDeactivate(dept)} className="text-neutral-400 hover:text-danger p-1">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
};

export default DepartmentManagement;