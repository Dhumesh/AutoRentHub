import React, { useEffect, useState, useMemo } from 'react';
import { complaintService } from '../../services/complaintService';
import { reviewService } from '../../services/reviewService';
import LoadingSpinner from '../common/LoadingSpinner';
import { toast } from 'react-toastify';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import { Pie, Line, Doughnut } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(ArcElement, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const ComplaintsAndFeedbackManagement = () => {
  const [activeTab, setActiveTab] = useState('complaints');
  
  // Complaints state
  const [complaintsLoading, setComplaintsLoading] = useState(false);
  const [complaintStatus, setComplaintStatus] = useState('all');
  const [complaints, setComplaints] = useState([]);
  const [respondingId, setRespondingId] = useState(null);
  const [responseText, setResponseText] = useState('');
  const [responseStatus, setResponseStatus] = useState('resolved');
  const [expandedComplaintId, setExpandedComplaintId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Reviews/Feedback state
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotalPages, setReviewTotalPages] = useState(1);

  // Helper function to parse complaint message
  const parseComplaintMessage = (message) => {
    const data = {
      category: '',
      incidentDate: '',
      details: '',
      phone: '',
      preferredResolution: ''
    };

    if (!message) return data;

    // Extract category
    const categoryMatch = message.match(/Category:\s*(.+?)(?:\n|$)/);
    if (categoryMatch) data.category = categoryMatch[1].trim();

    // Extract incident date
    const dateMatch = message.match(/Incident Date:\s*(.+?)(?:\n|$)/);
    if (dateMatch) data.incidentDate = dateMatch[1].trim();

    // Extract details
    const detailsMatch = message.match(/Details:\s*\n(.+?)(?:\n\nContact Phone:|$)/s);
    if (detailsMatch) data.details = detailsMatch[1].trim();

    // Extract phone
    const phoneMatch = message.match(/Contact Phone:\s*(.+?)(?:\n|$)/);
    if (phoneMatch) data.phone = phoneMatch[1].trim();

    // Extract preferred resolution
    const resolutionMatch = message.match(/Preferred Resolution:\s*\n(.+?)$/s);
    if (resolutionMatch) data.preferredResolution = resolutionMatch[1].trim();

    return data;
  };

  // Filtered and searched complaints
  const filteredComplaints = useMemo(() => {
    let filtered = complaints;

    // Filter by status
    if (complaintStatus !== 'all') {
      filtered = filtered.filter(c => c.status === complaintStatus);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(c => {
        const parsedData = parseComplaintMessage(c.message);
        return (
          c.user?.name?.toLowerCase().includes(query) ||
          c.user?.email?.toLowerCase().includes(query) ||
          c.booking?.bookingId?.toLowerCase().includes(query) ||
          c.subject?.toLowerCase().includes(query) ||
          c.message?.toLowerCase().includes(query) ||
          parsedData.category?.toLowerCase().includes(query) ||
          parsedData.phone?.toLowerCase().includes(query)
        );
      });
    }

    return filtered;
  }, [complaints, complaintStatus, searchQuery]);

  // Analytics calculations
  const analytics = useMemo(() => {
    const totalComplaints = complaints.length;
    const resolvedComplaints = complaints.filter(c => c.status === 'resolved').length;
    const pendingComplaints = complaints.filter(c => c.status === 'open').length;
    const inProgressComplaints = complaints.filter(c => c.status === 'in_progress').length;

    // Category counts
    const categoryData = {
      'Vehicle Condition': 0,
      'Billing Issue': 0,
      'Staff Behavior': 0,
      'Late Delivery': 0,
      'Other': 0
    };

    complaints.forEach(c => {
      const parsed = parseComplaintMessage(c.message);
      const category = parsed.category || 'Other';
      if (categoryData[category] !== undefined) {
        categoryData[category]++;
      } else {
        categoryData['Other']++;
      }
    });

    // Monthly data (last 12 months)
    const monthlyData = Array(12).fill(0);
    const currentYear = new Date().getFullYear();
    
    complaints.forEach(c => {
      const date = new Date(c.createdAt);
      if (date.getFullYear() === currentYear) {
        const month = date.getMonth();
        monthlyData[month]++;
      }
    });

    return {
      totalComplaints,
      resolvedComplaints,
      pendingComplaints,
      inProgressComplaints,
      categoryData,
      monthlyData
    };
  }, [complaints]);

  // Review analytics calculations
  const reviewAnalytics = useMemo(() => {
    const totalReviews = reviews.length;
    const approvedReviews = reviews.filter(r => r.isApproved).length;
    const pendingReviews = reviews.filter(r => !r.isApproved).length;
    
    // Average rating
    const avgRating = reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : 0;

    // Rating distribution
    const ratingDistribution = {
      '5 Stars': reviews.filter(r => r.rating === 5).length,
      '4 Stars': reviews.filter(r => r.rating === 4).length,
      '3 Stars': reviews.filter(r => r.rating === 3).length,
      '2 Stars': reviews.filter(r => r.rating === 2).length,
      '1 Star': reviews.filter(r => r.rating === 1).length,
    };

    // Monthly review data (last 12 months)
    const monthlyReviewData = Array(12).fill(0);
    const currentYear = new Date().getFullYear();
    
    reviews.forEach(r => {
      const date = new Date(r.createdAt);
      if (date.getFullYear() === currentYear) {
        const month = date.getMonth();
        monthlyReviewData[month]++;
      }
    });

    // Category ratings (if available)
    const categoryRatings = {
      cleanliness: 0,
      comfort: 0,
      performance: 0,
      value: 0,
      count: 0
    };

    reviews.forEach(r => {
      if (r.categories) {
        categoryRatings.cleanliness += r.categories.cleanliness || 0;
        categoryRatings.comfort += r.categories.comfort || 0;
        categoryRatings.performance += r.categories.performance || 0;
        categoryRatings.value += r.categories.value || 0;
        categoryRatings.count++;
      }
    });

    // Calculate averages
    if (categoryRatings.count > 0) {
      categoryRatings.cleanliness = (categoryRatings.cleanliness / categoryRatings.count).toFixed(1);
      categoryRatings.comfort = (categoryRatings.comfort / categoryRatings.count).toFixed(1);
      categoryRatings.performance = (categoryRatings.performance / categoryRatings.count).toFixed(1);
      categoryRatings.value = (categoryRatings.value / categoryRatings.count).toFixed(1);
    }

    return {
      totalReviews,
      approvedReviews,
      pendingReviews,
      avgRating,
      ratingDistribution,
      monthlyReviewData,
      categoryRatings
    };
  }, [reviews]);

  // Download complaints as CSV
  const downloadComplaints = () => {
    if (complaints.length === 0) {
      toast.error('No complaints to download');
      return;
    }

    const headers = ['Date', 'Customer Name', 'Email', 'Phone', 'Booking ID', 'Category', 'Incident Date', 'Status', 'Subject', 'Details', 'Preferred Resolution', 'Admin Response'];
    
    const csvData = complaints.map(c => {
      const parsed = parseComplaintMessage(c.message);
      return [
        new Date(c.createdAt).toLocaleString(),
        c.user?.name || '',
        c.user?.email || '',
        parsed.phone || '',
        c.booking?.bookingId || '',
        parsed.category || '',
        parsed.incidentDate || '',
        c.status,
        c.subject,
        parsed.details || c.message,
        parsed.preferredResolution || '',
        c.adminResponse || ''
      ].map(field => `"${String(field).replace(/"/g, '""')}"`).join(',');
    });

    const csv = [headers.join(','), ...csvData].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `complaints_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('Complaints downloaded successfully');
  };

  // Fetch complaints
  const fetchComplaints = async () => {
    try {
      setComplaintsLoading(true);
      const res = await complaintService.all({ status: complaintStatus });
      setComplaints(res.data || []);
    } catch (e) {
      toast.error('Failed to load complaints');
    } finally {
      setComplaintsLoading(false);
    }
  };

  // Fetch reviews
  const fetchReviews = async () => {
    try {
      setReviewsLoading(true);
      const response = await reviewService.getAllReviews({ page: reviewPage, limit: 10 });
      setReviews(response.data.data || []);
      setReviewTotalPages(response.data.pagination?.totalPages || 1);
    } catch (e) {
      toast.error('Failed to load reviews');
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'complaints') {
      fetchComplaints();
    } else {
      fetchReviews();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, complaintStatus, reviewPage]);

  // Complaint handlers
  const startRespond = (c) => {
    setRespondingId(c._id);
    setResponseText(c.adminResponse || '');
    setResponseStatus(c.status === 'open' ? 'in_progress' : c.status);
  };

  const submitResponse = async (id) => {
    try {
      await complaintService.respond(id, { status: responseStatus, adminResponse: responseText });
      toast.success('Response saved successfully');
      setRespondingId(null);
      setResponseText('');
      fetchComplaints();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to save response');
    }
  };

  const deleteComplaint = async (id) => {
    if (!window.confirm('Are you sure you want to delete this complaint?')) return;
    try {
      await complaintService.adminDelete(id);
      toast.success('Complaint deleted successfully');
      fetchComplaints();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to delete complaint');
    }
  };

  // Review handlers
  const deleteReview = async (id) => {
    if (!window.confirm('Are you sure you want to delete this review/feedback?')) return;
    try {
      await reviewService.deleteReview(id);
      toast.success('Review deleted successfully');
      fetchReviews();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to delete review');
    }
  };

  const toggleReviewApproval = async (id, currentStatus) => {
    try {
      const newStatus = !currentStatus;
      await reviewService.updateReviewApproval(id, { isApproved: newStatus });
      toast.success(`Review ${newStatus ? 'approved' : 'unapproved'} successfully`);
      fetchReviews();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to update review status');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <div className="flex">
          <button
            onClick={() => setActiveTab('complaints')}
            className={`px-6 py-4 text-sm font-medium border-b-2 ${
              activeTab === 'complaints'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            📋 Complaints Management
          </button>
          <button
            onClick={() => setActiveTab('feedback')}
            className={`px-6 py-4 text-sm font-medium border-b-2 ${
              activeTab === 'feedback'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            ⭐ Reviews & Feedback
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {activeTab === 'complaints' ? (
          // Complaints Section
          <div className="w-full">
            {/* Summary Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              {/* Total Complaints */}
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm font-medium">Total Complaints</p>
                    <p className="text-3xl font-bold mt-2">{analytics.totalComplaints}</p>
                  </div>
                  <div className="bg-white bg-opacity-20 rounded-full p-3">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                      <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Resolved Complaints */}
              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm font-medium">Complaints Resolved</p>
                    <p className="text-3xl font-bold mt-2">{analytics.resolvedComplaints}</p>
                    <p className="text-green-100 text-xs mt-1">
                      {analytics.totalComplaints > 0 
                        ? `${Math.round((analytics.resolvedComplaints / analytics.totalComplaints) * 100)}% of total`
                        : '0% of total'}
                    </p>
                  </div>
                  <div className="bg-white bg-opacity-20 rounded-full p-3">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Pending Complaints */}
              <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-100 text-sm font-medium">Pending Complaints</p>
                    <p className="text-3xl font-bold mt-2">{analytics.pendingComplaints}</p>
                    <p className="text-red-100 text-xs mt-1">
                      {analytics.inProgressComplaints} in progress
                    </p>
                  </div>
                  <div className="bg-white bg-opacity-20 rounded-full p-3">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Resolution Rate */}
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100 text-sm font-medium">Resolution Rate</p>
                    <p className="text-3xl font-bold mt-2">
                      {analytics.totalComplaints > 0 
                        ? `${Math.round((analytics.resolvedComplaints / analytics.totalComplaints) * 100)}%`
                        : '0%'}
                    </p>
                    <p className="text-orange-100 text-xs mt-1">
                      Success metric
                    </p>
                  </div>
                  <div className="bg-white bg-opacity-20 rounded-full p-3">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Analytics Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 w-full">
              {/* Line Chart - Complaints per Month */}
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 h-[400px] flex flex-col">
                <h4 className="text-md font-semibold text-gray-900 mb-4">Complaints per Month (2025)</h4>
                <div className="flex-1 min-h-0">
                  <Line
                    data={{
                      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
                      datasets: [{
                        label: 'Complaints',
                        data: analytics.monthlyData,
                        borderColor: '#3B82F6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        tension: 0.4,
                        fill: true
                      }]
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { display: false }
                      },
                      scales: {
                        y: {
                          beginAtZero: true,
                          ticks: { stepSize: 1 }
                        }
                      }
                    }}
                  />
                </div>
              </div>

              {/* Pie Chart - Complaints by Category */}
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 h-[400px] flex flex-col">
                <h4 className="text-md font-semibold text-gray-900 mb-4">Complaints by Category</h4>
                <div className="flex-1 min-h-0 flex items-center justify-center">
                  <div className="w-full max-w-[280px]">
                    <Pie
                      data={{
                        labels: Object.keys(analytics.categoryData),
                        datasets: [{
                          data: Object.values(analytics.categoryData),
                          backgroundColor: [
                            '#3B82F6', // Blue
                            '#10B981', // Green
                            '#F59E0B', // Amber
                            '#EF4444', // Red
                            '#8B5CF6'  // Purple
                          ],
                          borderWidth: 2,
                          borderColor: '#fff'
                        }]
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                          legend: {
                            position: 'bottom',
                            labels: { boxWidth: 12, font: { size: 11 }, padding: 10 }
                          }
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Second Row - Status Overview */}
            <div className="grid grid-cols-1 gap-6 mb-6 w-full">
              {/* Donut Chart - Status Overview */}
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 h-[350px] flex flex-col">
                <h4 className="text-md font-semibold text-gray-900 mb-4">Complaint Status Overview</h4>
                <div className="flex-1 min-h-0 flex items-center justify-center">
                  <div className="w-full max-w-[300px]">
                    <Doughnut
                      data={{
                        labels: ['Pending', 'In Progress', 'Resolved'],
                        datasets: [{
                          data: [
                            analytics.pendingComplaints,
                            analytics.inProgressComplaints,
                            analytics.resolvedComplaints
                          ],
                          backgroundColor: ['#EF4444', '#F59E0B', '#10B981'],
                          borderWidth: 2,
                          borderColor: '#fff'
                        }]
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                          legend: {
                            position: 'right',
                            labels: { boxWidth: 15, font: { size: 12 }, padding: 15 }
                          }
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Search and Filter Bar */}
            <div className="mb-6">
              <div className="flex flex-col gap-4 w-full">
                <h3 className="text-lg font-semibold text-gray-900">Customer Complaints</h3>
                
                <div className="flex flex-col sm:flex-row gap-3 w-full">
                  {/* Search Input */}
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <svg
                        className="h-5 w-5 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <input
                      type="text"
                      placeholder="Search complaints..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    />
                  </div>

                  {/* Status Filter */}
                  <select
                    value={complaintStatus}
                    onChange={(e) => setComplaintStatus(e.target.value)}
                    className="block w-full sm:w-48 border border-gray-300 rounded-md px-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white flex-shrink-0"
                  >
                    {['all', 'open', 'in_progress', 'resolved', 'rejected'].map((s) => (
                      <option key={s} value={s}>
                        {s === 'all' ? 'All Status' : s.replace('_', ' ').toUpperCase()}
                      </option>
                    ))}
                  </select>

                  {/* Download Button */}
                  <button
                    onClick={downloadComplaints}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 transition-colors whitespace-nowrap w-full sm:w-auto flex-shrink-0"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Download CSV
                  </button>
                </div>
              </div>
            </div>

            {complaintsLoading ? (
              <div className="flex justify-center py-12">
                <LoadingSpinner />
              </div>
            ) : filteredComplaints.length === 0 ? (
              <div className="text-center text-gray-600 py-12 bg-gray-50 rounded-lg">
                <p className="text-lg">No complaints found</p>
                {searchQuery && (
                  <p className="text-sm text-gray-500 mt-2">
                    Try adjusting your search or filters
                  </p>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <div className="mb-3 text-sm text-gray-600">
                  Showing {filteredComplaints.length} of {complaints.length} complaints
                </div>
                <table className="min-w-full border border-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Date</th>
                      <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Customer</th>
                      <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Category</th>
                      <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Booking ID</th>
                      <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Complaint Summary</th>
                      <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Status</th>
                      <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredComplaints.map((c) => {
                      const parsedData = parseComplaintMessage(c.message);
                      const isExpanded = expandedComplaintId === c._id;
                      
                      return (
                        <React.Fragment key={c._id}>
                          <tr className="border-b hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-700">
                              {new Date(c.createdAt).toLocaleDateString()}
                              <div className="text-xs text-gray-500">
                                {new Date(c.createdAt).toLocaleTimeString()}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <div className="font-medium text-gray-900">{c.user?.name}</div>
                              <div className="text-gray-500 text-xs">{c.user?.email}</div>
                              {parsedData.phone && (
                                <div className="text-gray-500 text-xs mt-1">📞 {parsedData.phone}</div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                {parsedData.category || 'General'}
                              </span>
                              {parsedData.incidentDate && (
                                <div className="text-xs text-gray-500 mt-1">
                                  📅 {parsedData.incidentDate}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700">{c.booking?.bookingId || 'N/A'}</td>
                            <td className="px-4 py-3 text-sm">
                              <div className="font-medium text-gray-900 mb-1">{c.subject}</div>
                              <div className="text-gray-600 text-xs line-clamp-2">
                                {parsedData.details || c.message}
                              </div>
                              <button
                                onClick={() => setExpandedComplaintId(isExpanded ? null : c._id)}
                                className="text-blue-600 hover:text-blue-700 text-xs mt-1 font-medium"
                              >
                                {isExpanded ? '▲ Hide Details' : '▼ View Full Details'}
                              </button>
                            </td>
                        <td className="px-4 py-3 text-sm">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              c.status === 'open'
                                ? 'bg-yellow-100 text-yellow-800'
                                : c.status === 'in_progress'
                                ? 'bg-blue-100 text-blue-800'
                                : c.status === 'resolved'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {c.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {respondingId === c._id ? (
                            <div className="space-y-2 min-w-[250px]">
                              <select
                                value={responseStatus}
                                onChange={(e) => setResponseStatus(e.target.value)}
                                className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"
                              >
                                {['open', 'in_progress', 'resolved', 'rejected'].map((s) => (
                                  <option key={s} value={s}>
                                    {s.replace('_', ' ').toUpperCase()}
                                  </option>
                                ))}
                              </select>
                              <textarea
                                rows={3}
                                value={responseText}
                                onChange={(e) => setResponseText(e.target.value)}
                                className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"
                                placeholder="Write response to customer..."
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => submitResponse(c._id)}
                                  className="px-3 py-1 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => setRespondingId(null)}
                                  className="px-3 py-1 border border-gray-300 rounded-md text-sm hover:bg-gray-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <button
                                onClick={() => startRespond(c)}
                                className="px-3 py-1 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700"
                              >
                                Respond
                              </button>
                              <button
                                onClick={() => deleteComplaint(c._id)}
                                className="px-3 py-1 bg-red-600 text-white rounded-md text-sm hover:bg-red-700"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                      
                      {/* Expanded Details Row */}
                      {isExpanded && (
                        <tr className="bg-blue-50 border-b">
                          <td colSpan="7" className="px-4 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Full Complaint Details */}
                              <div className="bg-white p-4 rounded-lg shadow-sm">
                                <h4 className="font-semibold text-gray-900 mb-2 flex items-center">
                                  <svg className="w-4 h-4 mr-2 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                  </svg>
                                  Complaint Details
                                </h4>
                                <div className="text-sm text-gray-700 whitespace-pre-wrap">
                                  {parsedData.details || c.message}
                                </div>
                              </div>

                              {/* Additional Information */}
                              <div className="space-y-3">
                                {parsedData.preferredResolution && (
                                  <div className="bg-white p-4 rounded-lg shadow-sm">
                                    <h4 className="font-semibold text-gray-900 mb-2 flex items-center">
                                      <svg className="w-4 h-4 mr-2 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                      </svg>
                                      Preferred Resolution
                                    </h4>
                                    <div className="text-sm text-gray-700">
                                      {parsedData.preferredResolution}
                                    </div>
                                  </div>
                                )}

                                {c.adminResponse && (
                                  <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-blue-500">
                                    <h4 className="font-semibold text-blue-900 mb-2 flex items-center">
                                      <svg className="w-4 h-4 mr-2 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
                                        <path d="M15 7v2a4 4 0 01-4 4H9.828l-1.766 1.767c.28.149.599.233.938.233h2l3 3v-3h2a2 2 0 002-2V9a2 2 0 00-2-2h-1z" />
                                      </svg>
                                      Admin Response
                                    </h4>
                                    <div className="text-sm text-gray-700">
                                      {c.adminResponse}
                                    </div>
                                    {c.respondedAt && (
                                      <div className="text-xs text-gray-500 mt-2">
                                        Responded: {new Date(c.respondedAt).toLocaleString()}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          // Reviews/Feedback Section
          <div className="w-full">
            {/* Summary Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              {/* Total Reviews */}
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-100 text-sm font-medium">Total Reviews</p>
                    <p className="text-3xl font-bold mt-2">{reviewAnalytics.totalReviews}</p>
                  </div>
                  <div className="bg-white bg-opacity-20 rounded-full p-3">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Approved Reviews */}
              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm font-medium">Approved Reviews</p>
                    <p className="text-3xl font-bold mt-2">{reviewAnalytics.approvedReviews}</p>
                    <p className="text-green-100 text-xs mt-1">
                      {reviewAnalytics.totalReviews > 0 
                        ? `${Math.round((reviewAnalytics.approvedReviews / reviewAnalytics.totalReviews) * 100)}% of total`
                        : '0% of total'}
                    </p>
                  </div>
                  <div className="bg-white bg-opacity-20 rounded-full p-3">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Pending Reviews */}
              <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-yellow-100 text-sm font-medium">Pending Approval</p>
                    <p className="text-3xl font-bold mt-2">{reviewAnalytics.pendingReviews}</p>
                    <p className="text-yellow-100 text-xs mt-1">
                      Awaiting review
                    </p>
                  </div>
                  <div className="bg-white bg-opacity-20 rounded-full p-3">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Average Rating */}
              <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-amber-100 text-sm font-medium">Average Rating</p>
                    <p className="text-3xl font-bold mt-2">{reviewAnalytics.avgRating} ⭐</p>
                    <p className="text-amber-100 text-xs mt-1">
                      Out of 5.0
                    </p>
                  </div>
                  <div className="bg-white bg-opacity-20 rounded-full p-3">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Analytics Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 w-full">
              {/* Monthly Reviews Trend */}
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 h-[400px] flex flex-col">
                <h4 className="text-md font-semibold text-gray-900 mb-4">Reviews per Month (2025)</h4>
                <div className="flex-1 min-h-0">
                  <Line
                    data={{
                      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
                      datasets: [{
                        label: 'Reviews',
                        data: reviewAnalytics.monthlyReviewData,
                        borderColor: '#8B5CF6',
                        backgroundColor: 'rgba(139, 92, 246, 0.1)',
                        tension: 0.4,
                        fill: true
                      }]
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { display: false }
                      },
                      scales: {
                        y: {
                          beginAtZero: true,
                          ticks: { stepSize: 1 }
                        }
                      }
                    }}
                  />
                </div>
              </div>

              {/* Rating Distribution */}
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 h-[400px] flex flex-col">
                <h4 className="text-md font-semibold text-gray-900 mb-4">Rating Distribution</h4>
                <div className="flex-1 min-h-0 flex items-center justify-center">
                  <div className="w-full max-w-[280px]">
                    <Doughnut
                      data={{
                        labels: Object.keys(reviewAnalytics.ratingDistribution),
                        datasets: [{
                          data: Object.values(reviewAnalytics.ratingDistribution),
                          backgroundColor: [
                            '#10B981', // Green - 5 stars
                            '#3B82F6', // Blue - 4 stars
                            '#F59E0B', // Amber - 3 stars
                            '#EF4444', // Red - 2 stars
                            '#6B7280'  // Gray - 1 star
                          ],
                          borderWidth: 2,
                          borderColor: '#fff'
                        }]
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                          legend: {
                            position: 'bottom',
                            labels: { boxWidth: 12, font: { size: 11 }, padding: 10 }
                          }
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Second Row - Category Ratings */}
            <div className="grid grid-cols-1 gap-6 mb-6 w-full">
              {/* Category Ratings */}
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 h-[300px] flex flex-col">
                <h4 className="text-md font-semibold text-gray-900 mb-4">Average Category Ratings</h4>
                <div className="flex-1 min-h-0 overflow-auto">
                  {reviewAnalytics.categoryRatings.count > 0 ? (
                  <div className="space-y-4 max-w-2xl mx-auto">
                    {[
                      { name: 'Cleanliness', value: reviewAnalytics.categoryRatings.cleanliness, color: 'bg-blue-500' },
                      { name: 'Comfort', value: reviewAnalytics.categoryRatings.comfort, color: 'bg-green-500' },
                      { name: 'Performance', value: reviewAnalytics.categoryRatings.performance, color: 'bg-purple-500' },
                      { name: 'Value', value: reviewAnalytics.categoryRatings.value, color: 'bg-amber-500' }
                    ].map((category) => (
                      <div key={category.name}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium text-gray-700">{category.name}</span>
                          <span className="text-gray-600">{category.value}/5.0</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`${category.color} h-2 rounded-full transition-all duration-300`}
                            style={{ width: `${(category.value / 5) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                  ) : (
                    <div className="text-center text-gray-500 py-8">
                      <p className="text-sm">No category ratings available yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Customer Reviews & Feedback</h3>
            </div>

            {reviewsLoading ? (
              <div className="flex justify-center py-12">
                <LoadingSpinner />
              </div>
            ) : reviews.length === 0 ? (
              <div className="text-center text-gray-600 py-12 bg-gray-50 rounded-lg">
                <p className="text-lg">No reviews found</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full border border-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Date</th>
                        <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Customer</th>
                        <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Vehicle</th>
                        <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Rating</th>
                        <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Comment</th>
                        <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Status</th>
                        <th className="text-left text-sm font-semibold text-gray-700 px-4 py-3 border-b">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reviews.map((review) => (
                        <tr key={review._id} className="border-b hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm text-gray-700">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <div className="font-medium text-gray-900">{review.userId?.name || 'Unknown'}</div>
                            <div className="text-gray-500 text-xs">{review.userId?.email}</div>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <div className="font-medium text-gray-900">
                              {review.vehicleId?.make} {review.vehicleId?.model}
                            </div>
                            <div className="text-gray-500 text-xs">{review.vehicleId?.year}</div>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <div className="flex items-center">
                              <span className="text-yellow-500 font-semibold">{review.rating}</span>
                              <span className="text-yellow-500 ml-1">⭐</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <div className="text-gray-700 line-clamp-3 max-w-xs">
                              {review.comment || 'No comment provided'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                review.isApproved
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}
                            >
                              {review.isApproved ? 'APPROVED' : 'PENDING'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <div className="flex gap-2">
                              <button
                                onClick={() => toggleReviewApproval(review._id, review.isApproved)}
                                className={`px-3 py-1 rounded-md text-sm ${
                                  review.isApproved
                                    ? 'bg-yellow-600 text-white hover:bg-yellow-700'
                                    : 'bg-green-600 text-white hover:bg-green-700'
                                }`}
                              >
                                {review.isApproved ? 'Unapprove' : 'Approve'}
                              </button>
                              <button
                                onClick={() => deleteReview(review._id)}
                                className="px-3 py-1 bg-red-600 text-white rounded-md text-sm hover:bg-red-700"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {reviewTotalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 mt-6">
                    <button
                      onClick={() => setReviewPage((p) => Math.max(1, p - 1))}
                      disabled={reviewPage === 1}
                      className="px-4 py-2 border rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                      Previous
                    </button>
                    <span className="text-sm text-gray-600">
                      Page {reviewPage} of {reviewTotalPages}
                    </span>
                    <button
                      onClick={() => setReviewPage((p) => Math.min(reviewTotalPages, p + 1))}
                      disabled={reviewPage === reviewTotalPages}
                      className="px-4 py-2 border rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ComplaintsAndFeedbackManagement;
