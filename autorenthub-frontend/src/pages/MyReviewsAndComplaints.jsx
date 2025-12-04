import React, { useState, useEffect } from 'react';
import { reviewService } from '../services/reviewService';
import { complaintService } from '../services/complaintService';
import { toast } from 'react-toastify';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { 
  StarIcon, 
  PencilSquareIcon, 
  TrashIcon, 
  XMarkIcon, 
  CheckIcon, 
  ChatBubbleLeftIcon, 
  ExclamationCircleIcon,
  MagnifyingGlassIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';

const MyReviewsAndComplaints = () => {
  const [activeTab, setActiveTab] = useState('reviews');
  const [reviews, setReviews] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingReview, setEditingReview] = useState(null);
  const [editingComplaint, setEditingComplaint] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Edit form states for reviews
  const [editReviewData, setEditReviewData] = useState({
    rating: 5,
    comment: '',
    categories: {
      cleanliness: 5,
      comfort: 5,
      performance: 5,
      value: 5
    }
  });

  // Edit form states for complaints
  const [editComplaintData, setEditComplaintData] = useState({
    subject: '',
    message: ''
  });

  useEffect(() => {
    fetchData();
    setSearchQuery(''); // Clear search when switching tabs
  }, [activeTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (activeTab === 'reviews') {
        const response = await reviewService.getUserReviews();
        setReviews(response.data?.data || []);
      } else {
        const response = await complaintService.myComplaints();
        setComplaints(response.data || []);
      }
    } catch (error) {
      toast.error('Failed to load data');
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Review handlers
  const handleEditReview = (review) => {
    setEditingReview(review._id);
    setEditReviewData({
      rating: review.rating,
      comment: review.comment,
      categories: {
        cleanliness: review.categories?.cleanliness || 5,
        comfort: review.categories?.comfort || 5,
        performance: review.categories?.performance || 5,
        value: review.categories?.value || 5
      }
    });
  };

  const handleUpdateReview = async (reviewId) => {
    try {
      await reviewService.updateReview(reviewId, editReviewData);
      toast.success('Review updated successfully');
      setEditingReview(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update review');
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    try {
      await reviewService.deleteReview(reviewId);
      toast.success('Review deleted successfully');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete review');
    }
  };

  const handleCancelEditReview = () => {
    setEditingReview(null);
    setEditReviewData({
      rating: 5,
      comment: '',
      categories: {
        cleanliness: 5,
        comfort: 5,
        performance: 5,
        value: 5
      }
    });
  };

  // Complaint handlers
  const handleEditComplaint = (complaint) => {
    setEditingComplaint(complaint._id);
    setEditComplaintData({
      subject: complaint.subject,
      message: complaint.message
    });
  };

  const handleUpdateComplaint = async (complaintId) => {
    try {
      await complaintService.update(complaintId, editComplaintData);
      toast.success('Complaint updated successfully');
      setEditingComplaint(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update complaint');
    }
  };

  const handleDeleteComplaint = async (complaintId) => {
    if (!window.confirm('Are you sure you want to delete this complaint?')) return;
    try {
      await complaintService.delete(complaintId);
      toast.success('Complaint deleted successfully');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete complaint');
    }
  };

  const handleCancelEditComplaint = () => {
    setEditingComplaint(null);
    setEditComplaintData({
      subject: '',
      message: ''
    });
  };

  // Filter data based on search query
  const filteredReviews = reviews.filter((review) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      review.comment?.toLowerCase().includes(searchLower) ||
      review.vehicleId?.make?.toLowerCase().includes(searchLower) ||
      review.vehicleId?.model?.toLowerCase().includes(searchLower) ||
      review.bookingId?.bookingId?.toLowerCase().includes(searchLower)
    );
  });

  const filteredComplaints = complaints.filter((complaint) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      complaint.subject?.toLowerCase().includes(searchLower) ||
      complaint.message?.toLowerCase().includes(searchLower) ||
      complaint.booking?.bookingId?.toLowerCase().includes(searchLower) ||
      complaint.status?.toLowerCase().includes(searchLower)
    );
  });

  // Calculate statistics
  const reviewStats = {
    total: reviews.length,
    approved: reviews.filter(r => r.isApproved).length,
    pending: reviews.filter(r => !r.isApproved).length,
    avgRating: reviews.length > 0 
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : 0
  };

  const complaintStats = {
    total: complaints.length,
    open: complaints.filter(c => c.status === 'open').length,
    inProgress: complaints.filter(c => c.status === 'in_progress').length,
    resolved: complaints.filter(c => c.status === 'resolved').length,
    closed: complaints.filter(c => c.status === 'closed').length
  };

  const renderStars = (rating, onChange = null) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => {
          const Icon = star <= rating ? StarIconSolid : StarIcon;
          return (
            <Icon
              key={star}
              className={`w-5 h-5 ${
                star <= rating
                  ? 'text-yellow-400'
                  : 'text-gray-300'
              } ${onChange ? 'cursor-pointer' : ''}`}
              onClick={() => onChange && onChange(star)}
            />
          );
        })}
      </div>
    );
  };

  const renderReviewCard = (review) => {
    const isEditing = editingReview === review._id;

    return (
      <div key={review._id} className="bg-white rounded-lg shadow-md p-6 mb-4">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-lg font-semibold text-gray-900">
                {review.vehicleId?.make} {review.vehicleId?.model}
              </h3>
              {review.isApproved ? (
                <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                  Approved
                </span>
              ) : (
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                  Pending Approval
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500">
              Booking ID: {review.bookingId?.bookingId || 'N/A'}
            </p>
            <p className="text-xs text-gray-400">
              {new Date(review.reviewDate).toLocaleDateString()}
            </p>
          </div>
          {!isEditing && (
            <div className="flex gap-2">
              <button
                onClick={() => handleEditReview(review)}
                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Edit review"
              >
                <PencilSquareIcon className="w-5 h-5" />
              </button>
              <button
                onClick={() => handleDeleteReview(review._id)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete review"
              >
                <TrashIcon className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Overall Rating
              </label>
              {renderStars(editReviewData.rating, (rating) =>
                setEditReviewData({ ...editReviewData, rating })
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cleanliness
                </label>
                {renderStars(editReviewData.categories.cleanliness, (rating) =>
                  setEditReviewData({
                    ...editReviewData,
                    categories: { ...editReviewData.categories, cleanliness: rating }
                  })
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Comfort
                </label>
                {renderStars(editReviewData.categories.comfort, (rating) =>
                  setEditReviewData({
                    ...editReviewData,
                    categories: { ...editReviewData.categories, comfort: rating }
                  })
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Performance
                </label>
                {renderStars(editReviewData.categories.performance, (rating) =>
                  setEditReviewData({
                    ...editReviewData,
                    categories: { ...editReviewData.categories, performance: rating }
                  })
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Value
                </label>
                {renderStars(editReviewData.categories.value, (rating) =>
                  setEditReviewData({
                    ...editReviewData,
                    categories: { ...editReviewData.categories, value: rating }
                  })
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Comment
              </label>
              <textarea
                value={editReviewData.comment}
                onChange={(e) =>
                  setEditReviewData({ ...editReviewData, comment: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows="4"
                placeholder="Share your experience..."
                maxLength="500"
              />
              <p className="text-xs text-gray-500 mt-1">
                {editReviewData.comment.length}/500 characters
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => handleUpdateReview(review._id)}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <CheckIcon className="w-4 h-4" />
                Save Changes
              </button>
              <button
                onClick={handleCancelEditReview}
                className="flex items-center gap-2 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                <XMarkIcon className="w-4 h-4" />
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Overall:</span>
              {renderStars(review.rating)}
              <span className="text-sm text-gray-600">({review.rating}/5)</span>
            </div>

            {review.categories && (
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-gray-600">Cleanliness:</span>
                  {renderStars(review.categories.cleanliness)}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-600">Comfort:</span>
                  {renderStars(review.categories.comfort)}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-600">Performance:</span>
                  {renderStars(review.categories.performance)}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-600">Value:</span>
                  {renderStars(review.categories.value)}
                </div>
              </div>
            )}

            <div className="mt-3">
              <p className="text-gray-700">{review.comment}</p>
            </div>

            {review.adminResponse && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm font-medium text-blue-900 mb-1">Admin Response:</p>
                <p className="text-sm text-blue-800">{review.adminResponse}</p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderComplaintCard = (complaint) => {
    const isEditing = editingComplaint === complaint._id;

    return (
      <div key={complaint._id} className="bg-white rounded-lg shadow-md p-6 mb-4">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-lg font-semibold text-gray-900">
                {isEditing ? (
                  <input
                    type="text"
                    value={editComplaintData.subject}
                    onChange={(e) =>
                      setEditComplaintData({ ...editComplaintData, subject: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Subject"
                  />
                ) : (
                  complaint.subject
                )}
              </h3>
              {!isEditing && (
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    complaint.status === 'open'
                      ? 'bg-yellow-100 text-yellow-800'
                      : complaint.status === 'in_progress'
                      ? 'bg-blue-100 text-blue-800'
                      : complaint.status === 'resolved'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {complaint.status?.replace('_', ' ').toUpperCase()}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500">
              Booking ID: {complaint.booking?.bookingId || 'N/A'}
            </p>
            <p className="text-xs text-gray-400">
              {new Date(complaint.createdAt).toLocaleDateString()}
            </p>
          </div>
          {!isEditing && (
            <div className="flex gap-2">
              {complaint.status === 'open' && (
                <button
                  onClick={() => handleEditComplaint(complaint)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  title="Edit complaint"
                >
                  <PencilSquareIcon className="w-5 h-5" />
                </button>
              )}
              <button
                onClick={() => handleDeleteComplaint(complaint._id)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete complaint"
              >
                <TrashIcon className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Message
              </label>
              <textarea
                value={editComplaintData.message}
                onChange={(e) =>
                  setEditComplaintData({ ...editComplaintData, message: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows="4"
                placeholder="Describe your complaint..."
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => handleUpdateComplaint(complaint._id)}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <CheckIcon className="w-4 h-4" />
                Save Changes
              </button>
              <button
                onClick={handleCancelEditComplaint}
                className="flex items-center gap-2 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                <XMarkIcon className="w-4 h-4" />
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="mt-3">
              <p className="text-gray-700">{complaint.message}</p>
            </div>

            {complaint.adminResponse && (
              <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-start gap-2">
                  <ChatBubbleLeftIcon className="w-5 h-5 text-green-600 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-green-900 mb-1">Admin Response:</p>
                    <p className="text-sm text-green-800">{complaint.adminResponse}</p>
                    {complaint.respondedAt && (
                      <p className="text-xs text-green-600 mt-1">
                        {new Date(complaint.respondedAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            My Reviews & Complaints
          </h1>
          <p className="text-gray-600">
            Manage your reviews and complaints in one place
          </p>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-md mb-6">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('reviews')}
              className={`flex-1 px-6 py-4 text-center font-medium transition-colors ${
                activeTab === 'reviews'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <StarIcon className="w-5 h-5" />
                <span>My Reviews</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('complaints')}
              className={`flex-1 px-6 py-4 text-center font-medium transition-colors ${
                activeTab === 'complaints'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <ExclamationCircleIcon className="w-5 h-5" />
                <span>My Complaints</span>
              </div>
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        {!loading && (
          <>
            {activeTab === 'reviews' ? (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Reviews</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{reviewStats.total}</p>
                    </div>
                    <StarIconSolid className="w-10 h-10 text-blue-500" />
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Approved</p>
                      <p className="text-2xl font-bold text-green-600 mt-1">{reviewStats.approved}</p>
                    </div>
                    <CheckCircleIcon className="w-10 h-10 text-green-500" />
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Pending</p>
                      <p className="text-2xl font-bold text-yellow-600 mt-1">{reviewStats.pending}</p>
                    </div>
                    <ClockIcon className="w-10 h-10 text-yellow-500" />
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Avg Rating</p>
                      <p className="text-2xl font-bold text-yellow-600 mt-1">{reviewStats.avgRating}</p>
                    </div>
                    <StarIconSolid className="w-10 h-10 text-yellow-400" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">{complaintStats.total}</p>
                    </div>
                    <ExclamationCircleIcon className="w-10 h-10 text-blue-500" />
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Open</p>
                      <p className="text-2xl font-bold text-yellow-600 mt-1">{complaintStats.open}</p>
                    </div>
                    <ClockIcon className="w-10 h-10 text-yellow-500" />
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">In Progress</p>
                      <p className="text-2xl font-bold text-blue-600 mt-1">{complaintStats.inProgress}</p>
                    </div>
                    <ClockIcon className="w-10 h-10 text-blue-500" />
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Resolved</p>
                      <p className="text-2xl font-bold text-green-600 mt-1">{complaintStats.resolved}</p>
                    </div>
                    <CheckCircleIcon className="w-10 h-10 text-green-500" />
                  </div>
                </div>
              </div>
            )}

            {/* Search Bar */}
            <div className="bg-white rounded-lg shadow-md p-4 mb-6">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder={`Search ${activeTab === 'reviews' ? 'reviews' : 'complaints'}...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                )}
              </div>
              {searchQuery && (
                <p className="text-sm text-gray-600 mt-2">
                  Found {activeTab === 'reviews' ? filteredReviews.length : filteredComplaints.length} result(s)
                </p>
              )}
            </div>
          </>
        )}

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner />
          </div>
        ) : (
          <div>
            {activeTab === 'reviews' ? (
              filteredReviews.length > 0 ? (
                <div>
                  {filteredReviews.map((review) => renderReviewCard(review))}
                </div>
              ) : searchQuery ? (
                <div className="bg-white rounded-lg shadow-md p-12 text-center">
                  <MagnifyingGlassIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No results found
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Try adjusting your search terms
                  </p>
                  <button
                    onClick={() => setSearchQuery('')}
                    className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Clear Search
                  </button>
                </div>
              ) : reviews.length === 0 ? (
                <div className="bg-white rounded-lg shadow-md p-12 text-center">
                  <StarIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No reviews yet
                  </h3>
                  <p className="text-gray-600 mb-6">
                    You haven't written any reviews yet. Complete a booking to leave a review!
                  </p>
                  <a
                    href="/my-bookings"
                    className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    View My Bookings
                  </a>
                </div>
              ) : null
            ) : filteredComplaints.length > 0 ? (
              <div>
                {filteredComplaints.map((complaint) => renderComplaintCard(complaint))}
              </div>
            ) : searchQuery ? (
              <div className="bg-white rounded-lg shadow-md p-12 text-center">
                <MagnifyingGlassIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No results found
                </h3>
                <p className="text-gray-600 mb-6">
                  Try adjusting your search terms
                </p>
                <button
                  onClick={() => setSearchQuery('')}
                  className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Clear Search
                </button>
              </div>
            ) : complaints.length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-12 text-center">
                <ExclamationCircleIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No complaints yet
                </h3>
                <p className="text-gray-600 mb-6">
                  You haven't submitted any complaints. We hope your experience has been great!
                </p>
                <a
                  href="/my-bookings"
                  className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  View My Bookings
                </a>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyReviewsAndComplaints;
