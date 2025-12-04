import React, { useState, useEffect, useRef } from 'react'; // ✅ 1. IMPORT useRef
import { adminService } from '../../services/adminService';
import LoadingSpinner from '../common/LoadingSpinner';
import Pagination from '../common/Pagination';
import ConfirmationModal from '../common/ConfirmationModal'; // ✅ 2. IMPORT ConfirmationModal
import { toast } from 'react-toastify';
import { CSVLink } from 'react-csv'; // ✅ 3. IMPORT CSVLink

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    userType: 'all',
    isActive: undefined,
    search: ''
  });

  // ✅ 4. ADD STATE FOR MODALS & CSV
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false); // Keep existing delete modal state if needed
  const [userToDelete, setUserToDelete] = useState(null); // Keep existing delete state
  const [isDeleting, setIsDeleting] = useState(false); // Keep existing delete state
  const [csvData, setCsvData] = useState([]);
  const csvLinkRef = useRef(null); // Ref for hidden CSVLink

  useEffect(() => {
    fetchUsers();
  }, [filters]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await adminService.getAllUsers(filters);
      setUsers(response.data);
      setPagination(response.pagination);
      prepareCsvData(response.data); // Prepare CSV data on fetch
    } catch (error) {
      toast.error('Failed to fetch users');
      console.error('Fetch users error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (userId, isActive) => {
    try {
      await adminService.updateUserStatus(userId, isActive);
      toast.success(`User ${isActive ? 'activated' : 'deactivated'} successfully`);
      fetchUsers();
    } catch (error) {
      toast.error('Failed to update user status');
      console.error('Status update error:', error);
    }
  };

  // Original handleDeleteUser using window.confirm (kept as per request)
  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await adminService.deleteUser(userId);
        toast.success('User deleted successfully');
        fetchUsers();
      } catch (error) {
        toast.error('Failed to delete user');
        console.error('Delete user error:', error);
      }
    }
  };

  const handleFilterChange = (key, value) => {
    // Basic debounce for search to avoid excessive API calls
    if (key === 'search') {
      const timer = setTimeout(() => {
        setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
      }, 500); // 500ms delay
      // Clear previous timer if user types again quickly
      return () => clearTimeout(timer);
    } else {
      setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
    }
  };

  // ✅ 5. FUNCTIONS TO PREPARE AND DOWNLOAD CSV
  const prepareCsvData = (usersData) => {
    const dataForCsv = usersData.map(u => ({
      'User ID': u._id,
      'Name': u.name,
      'Email': u.email,
      'Phone Number': u.phoneNumber,
      'User Type': u.userType,
      'Status': u.isActive ? 'Active' : 'Inactive',
      'Registered Date': new Date(u.registrationDate).toLocaleDateString(),
    }));
    setCsvData(dataForCsv);
  };

  const csvHeaders = [
    { label: "User ID", key: "User ID" },
    { label: "Name", key: "Name" },
    { label: "Email", key: "Email" },
    { label: "Phone Number", key: "Phone Number" },
    { label: "User Type", key: "User Type" },
    { label: "Status", key: "Status" },
    { label: "Registered Date", key: "Registered Date" },
  ];

  const handleConfirmDownload = () => {
    setIsCsvModalOpen(false);
    setTimeout(() => {
      if (csvLinkRef.current) {
        csvLinkRef.current.link.click();
      }
    }, 100);
  };


  if (loading && users.length === 0) return <LoadingSpinner />;

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      {/* Header with Download Button */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div>
            <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
            <p className="text-gray-600 text-sm mt-1">Manage all system users</p>
        </div>
        {/* ✅ 6. ADD DOWNLOAD CSV BUTTON */}
        <button
          onClick={() => setIsCsvModalOpen(true)} // Opens the confirmation modal
          className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-semibold hover:bg-green-700 whitespace-nowrap transition-colors disabled:opacity-50"
          disabled={loading || csvData.length === 0} // Disable if loading or no data
        >
          Download CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              type="text"
              // Use defaultValue if you want the filter state to drive it after debounce
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Search by name, email..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">User Type</label>
            <select
              value={filters.userType}
              onChange={(e) => handleFilterChange('userType', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              <option value="customer">Customer</option>
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={filters.isActive === undefined ? '' : String(filters.isActive)}
              onChange={(e) => handleFilterChange('isActive', e.target.value === '' ? undefined : e.target.value === 'true')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Items per page</label>
            <select
              value={filters.limit}
              onChange={(e) => handleFilterChange('limit', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden border border-gray-200 rounded-lg">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
               <tr>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Registered</th>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
               </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading && users.length === 0 ? (
                <tr><td colSpan="6"><LoadingSpinner/></td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-10 text-gray-500">No users found matching criteria.</td></tr>
              ) : (
                users.map((user) => (
                  <tr key={user._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-gray-600 font-medium text-lg">
                            {user.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{user.name}</div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.phoneNumber}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.userType === 'admin' ? 'bg-red-100 text-red-800' :
                        user.userType === 'staff' ? 'bg-blue-100 text-blue-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {user.userType}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(user.registrationDate).toLocaleDateString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleStatusUpdate(user._id, !user.isActive)}
                          className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                            user.isActive
                              ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                              : 'bg-green-100 text-green-700 hover:bg-green-200'
                          }`}
                        >
                          {user.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        {user.userType !== 'admin' && ( // Prevent deleting admin users
                          <button
                            // Still uses window.confirm as requested
                            onClick={() => handleDeleteUser(user._id)} 
                            className="px-3 py-1 bg-red-100 text-red-700 rounded text-xs font-medium hover:bg-red-200 transition-colors"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {pagination && pagination.totalPages > 1 && !loading && (
          <div className="p-4 border-t border-gray-200">
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(page) => handleFilterChange('page', page)}
              totalItems={pagination.totalDocs}
              itemsPerPage={filters.limit}
            />
          </div>
        )}
      </div>

      {/* ✅ 7. ADD CSV DOWNLOAD MODAL */}
      <ConfirmationModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        onConfirm={handleConfirmDownload}
        title="Confirm CSV Download"
        message={`Download a CSV report of the ${csvData.length} users currently displayed?`}
        confirmText="Yes, Download CSV"
        cancelText="Cancel"
      />

      {/* ✅ 8. ADD HIDDEN CSVLink */}
      <div style={{ display: 'none' }}>
        <CSVLink
          ref={csvLinkRef}
          data={csvData}
          headers={csvHeaders}
          filename={`users-report-${new Date().toISOString().split('T')[0]}.csv`}
          target="_blank"
        />
      </div>

      {/* Optional: Add Delete Confirmation Modal if you want to switch from window.confirm */}
      {/* {userToDelete && (
        <ConfirmationModal
            isOpen={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
            onConfirm={confirmAndDeleteUser}
            title="Confirm User Deletion"
            message={`Are you sure you want to permanently delete the user "${userToDelete.name}"? This action cannot be undone.`}
            confirmText="Yes, Delete User"
            isLoading={isDeleting}
            confirmButtonClass="bg-red-600 hover:bg-red-700" 
        />
      )} 
      */}
    </div>
  );
};

export default UserManagement;