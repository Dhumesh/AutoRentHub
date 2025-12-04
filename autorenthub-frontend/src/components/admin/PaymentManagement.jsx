import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import paymentService from '../../services/paymentService';
import LoadingSpinner from '../common/LoadingSpinner';
import Pagination from '../common/Pagination';
import ConfirmationModal from '../common/ConfirmationModal';
import { CSVLink } from 'react-csv';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

// Register Chart.js components so they can be used
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const PaymentManagement = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    status: 'all',
    search: ''
  });
  const [searchTerm, setSearchTerm] = useState('');
  
  // State for Refund Modal
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [paymentToRefund, setPaymentToRefund] = useState(null);
  const [refundReason, setRefundReason] = useState('');
  const [isRefunding, setIsRefunding] = useState(false);

  // State for CSV Download Modal
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [csvData, setCsvData] = useState([]);
  const csvLinkRef = useRef(null);
  
  // State for Chart Data
  const [chartData, setChartData] = useState(null);

  useEffect(() => {
    fetchPageData();
  }, [filters]);
  
  // Debounce effect for the search input
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: searchTerm, page: 1 }));
    }, 500); // Wait 500ms after user stops typing
    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

  const fetchPageData = async () => {
    try {
      setLoading(true);
      // Fetch table data and chart data at the same time
      const [listResponse, chartResponse] = await Promise.all([
        paymentService.getAllPayments(filters),
        paymentService.getPaymentSummary()
      ]);

      // Set table data
      setPayments(listResponse.data);
      setPagination(listResponse.pagination);
      prepareCsvData(listResponse.data);
      
      // Process and set chart data
      if (chartResponse.success) {
        const labels = chartResponse.data.map(d => new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        const revenueData = chartResponse.data.map(d => d.revenue);
        const refundData = chartResponse.data.map(d => d.refunds);

        setChartData({
          labels,
          datasets: [
            {
              label: 'Revenue',
              data: revenueData,
              borderColor: 'rgb(59, 130, 246)',
              backgroundColor: 'rgba(59, 130, 246, 0.5)',
              tension: 0.3,
            },
            {
              label: 'Refunds',
              data: refundData,
              borderColor: 'rgb(239, 68, 68)',
              backgroundColor: 'rgba(239, 68, 68, 0.5)',
              tension: 0.3,
            },
          ],
        });
      }
    } catch (error) {
      toast.error('Failed to fetch payment data.');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (status) => {
    setFilters({ ...filters, status, page: 1 });
  };

  const handlePageChange = (page) => {
    setFilters({ ...filters, page });
  };

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
  };

  const handleRefundClick = (payment) => {
    setPaymentToRefund(payment);
    setIsRefundModalOpen(true);
  };

  const confirmAndProcessRefund = async () => {
    if (!paymentToRefund) return;
    setIsRefunding(true);
    try {
      await paymentService.processRefund(paymentToRefund._id, { reason: refundReason });
      toast.success('Refund processed successfully!');
      fetchPageData(); // Refetch all data to update chart and table
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to process refund.');
    } finally {
      setIsRefunding(false);
      setIsRefundModalOpen(false);
      setPaymentToRefund(null);
      setRefundReason('');
    }
  };

  const prepareCsvData = (paymentsData) => {
    const dataForCsv = paymentsData.map(p => ({
      'Payment ID': p.paymentId,
      'Booking ID': p.bookingId?.bookingId,
      'Amount': p.amount.toFixed(2),
      'Status': p.paymentStatus,
      'Date': new Date(p.createdAt).toLocaleDateString(),
      'User Name': p.userId?.name,
      'User Email': p.userId?.email,
      'Refund Amount': p.refundAmount ? p.refundAmount.toFixed(2) : '',
      'Refund Reason': p.refundReason || '',
      'Refund Date': p.refundDate ? new Date(p.refundDate).toLocaleDateString() : ''
    }));
    setCsvData(dataForCsv);
  };

  const csvHeaders = [
    { label: "Payment ID", key: "Payment ID" },
    { label: "Booking ID", key: "Booking ID" },
    { label: "Amount ($)", key: "Amount" },
    { label: "Status", key: "Status" },
    { label: "Date", key: "Date" },
    { label: "User Name", key: "User Name" },
    { label: "User Email", key: "User Email" },
    { label: "Refund Amount ($)", key: "Refund Amount" },
    { label: "Refund Reason", key: "Refund Reason" },
    { label: "Refund Date", key: "Refund Date" },
  ];

  const handleConfirmDownload = () => {
    setIsCsvModalOpen(false);
    setTimeout(() => {
      if (csvLinkRef.current) {
        csvLinkRef.current.link.click();
      }
    }, 100);
  };

  // Chart options with resizing fix
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false, // Allows chart to fit a container with a set height
    plugins: {
      legend: { position: 'top' },
      title: { display: true, text: 'Daily Payments & Refunds (Last 30 Days)', font: { size: 16 } },
    },
    scales: { y: { beginAtZero: true, ticks: { callback: (value) => `$${value}` } } }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-4">Payments & Refunds Management</h2>
      
      {/* Chart Section */}
      <div className="mb-8 p-4 border rounded-lg bg-gray-50/70">
        {loading && !chartData ? <LoadingSpinner /> : chartData && (
          // Container with a fixed height to make the chart smaller
          <div className="relative h-80">
            <Line options={chartOptions} data={chartData} />
          </div>
        )}
      </div>

      {/* Header, Search, and CSV Section */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
        <div className="flex flex-wrap gap-2">
          {['all', 'pending', 'completed', 'refunded', 'failed'].map((status) => (
            <button
              key={status}
              onClick={() => handleFilterChange(status)}
              className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
                filters.status === status
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          {/* Styled Search Bar */}
          <div className="relative flex-grow md:flex-grow-0 md:w-80 flex items-center">
            <input
              type="text"
              placeholder="Search Payment or Booking ID..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Download CSV Button */}
          <button
            onClick={() => setIsCsvModalOpen(true)}
            className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-semibold hover:bg-green-700 whitespace-nowrap transition-colors"
            disabled={loading || csvData.length === 0}
          >
            Download CSV
          </button>
        </div>
      </div>

      {/* Payments Table */}
      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Booking ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
                <tr><td colSpan="6"><LoadingSpinner/></td></tr>
            ) : payments.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-10 text-gray-500">No payments found matching your criteria.</td></tr>
            ) : (
              payments.map((payment) => (
                  <tr key={payment._id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{payment.paymentId}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{payment.bookingId?.bookingId || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">${payment.amount.toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        payment.paymentStatus === 'completed' ? 'bg-green-100 text-green-800' :
                        payment.paymentStatus === 'refunded' ? 'bg-yellow-100 text-yellow-800' :
                        payment.paymentStatus === 'pending' ? 'bg-blue-100 text-blue-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {payment.paymentStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(payment.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {payment.paymentStatus === 'completed' && (
                        <button onClick={() => handleRefundClick(payment)} className="text-red-600 hover:text-red-800 transition-colors">
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && !loading && (
        <div className="mt-6">
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={handlePageChange}
            totalItems={pagination.totalDocs}
            itemsPerPage={filters.limit}
          />
        </div>
      )}

      {/* Refund Confirmation Modal */}
      {paymentToRefund && (
         <ConfirmationModal
            isOpen={isRefundModalOpen}
            onClose={() => setIsRefundModalOpen(false)}
            onConfirm={confirmAndProcessRefund}
            title="Confirm Refund"
            confirmText="Process Refund"
            isLoading={isRefunding}
          >
            <div className="text-left space-y-4 my-4">
              <p>Are you sure you want to process a full refund for this payment?</p>
              <div className="bg-gray-100 p-3 rounded-md text-sm">
                 <strong>Payment ID:</strong> {paymentToRefund.paymentId}<br/>
                 <strong>Booking ID:</strong> {paymentToRefund.bookingId?.bookingId}<br/>
                 <strong>Amount to Refund:</strong> ${paymentToRefund.amount.toFixed(2)}
              </div>
              <div>
                <label htmlFor="refundReason" className="block text-sm font-medium text-gray-700">Reason (Optional)</label>
                <input 
                  type="text" 
                  id="refundReason"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="mt-1 w-full border border-gray-300 p-2 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., Customer request"
                />
              </div>
            </div>
         </ConfirmationModal>
      )}

      {/* CSV Download Confirmation Modal */}
      <ConfirmationModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        onConfirm={handleConfirmDownload}
        title="Confirm CSV Download"
        message={`This will download a CSV file containing the ${csvData.length} payments currently displayed. Proceed?`}
        confirmText="Yes, Download CSV"
        cancelText="Cancel"
      />

      {/* Hidden CSVLink */}
      <div style={{ display: 'none' }}>
        <CSVLink
          ref={csvLinkRef}
          data={csvData}
          headers={csvHeaders}
          filename={`payments-report-${new Date().toISOString().split('T')[0]}.csv`}
          target="_blank"
        />
      </div>
    </div>
  );
};

export default PaymentManagement;