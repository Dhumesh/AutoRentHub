import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import DateTimePicker from './DateTimePicker';
import { bookingService } from '../../services/bookingService';
import Button from '../common/Button';
import { useStripe, useElements, CardElement } from '@stripe/react-stripe-js';

const UpdateBookingForm = ({ booking }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const stripe = useStripe();
  const elements = useElements();

  const [startDate, setStartDate] = useState(new Date(booking.startDate));
  const [endDate, setEndDate] = useState(new Date(booking.endDate));
  const [newTotalAmount, setNewTotalAmount] = useState(booking.totalAmount);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors }
  } = useForm({
    defaultValues: {
      pickupLocation: booking.pickupLocation,
      returnLocation: booking.returnLocation,
      notes: booking.notes || '',
      rentalType: booking.rentalType
    }
  });
  
  const locationOptions = [
    'Main Branch',
    'Katunayake Airport'
  ];

  useEffect(() => {
    if (startDate && endDate && booking.vehicleId) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = end.getTime() - start.getTime();

      if (diffTime > 0) {
        const duration = booking.rentalType === 'daily'
          ? Math.ceil(diffTime / (1000 * 60 * 60 * 24))
          : Math.ceil(diffTime / (1000 * 60 * 60));
        
        const rate = booking.rentalType === 'daily' 
          ? booking.vehicleId.pricePerDay 
          : booking.vehicleId.pricePerHour;
          
        setNewTotalAmount(duration * rate);
      } else {
        setNewTotalAmount(0);
      }
    }
    setValue('startDate', startDate, { shouldValidate: true });
    setValue('endDate', endDate, { shouldValidate: true });
  }, [startDate, endDate, booking, setValue]);

  const onSubmit = async (data) => {
    if (!startDate || !endDate) {
      toast.error('Please select valid pickup and return dates.');
      return;
    }
    setLoading(true);
    const difference = newTotalAmount - booking.totalAmount;
    
    const updateData = {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      pickupLocation: data.pickupLocation,
      returnLocation: data.returnLocation,
      notes: data.notes
    };

    try {
      if (difference > 0) {
        if (!stripe || !elements) {
          toast.error("Payment system is not ready.");
          setLoading(false);
          return;
        }
        const cardElement = elements.getElement(CardElement);
        const { error, paymentMethod } = await stripe.createPaymentMethod({
          type: 'card',
          card: cardElement,
        });
        if (error) {
          toast.error(error.message);
          setLoading(false);
          return;
        }
        const response = await bookingService.updateAndPay({ 
          ...updateData,
          bookingId: booking._id,
          paymentMethodId: paymentMethod.id
        });
        toast.success(response.message);
      } else {
        const response = await bookingService.updateBooking(booking._id, updateData);
        toast.info(response.message);
      }
      navigate('/my-bookings');
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to update booking';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const difference = newTotalAmount - booking.totalAmount;

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
      <h2 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-8">
        Update Your Booking
      </h2>
      
      <div className="mb-8 p-6 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border border-gray-200">
        <h3 className="font-bold text-xl text-gray-900 mb-2">
          {booking.vehicleId.brand} {booking.vehicleId.model} ({booking.vehicleId.year})
        </h3>
        <p className="text-gray-600 mb-3">
          Booking ID: <span className="font-medium text-gray-800">{booking.bookingId}</span>
        </p>
        <div className="flex items-center gap-4">
          <p className="text-xl font-bold text-gray-700">
            Original Total: ${booking.totalAmount.toFixed(2)}
          </p>
          <span className="text-gray-400">•</span>
          <span className={`px-3 py-1 text-sm font-semibold rounded-full capitalize ${
            booking.rentalType === 'daily' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
          }`}>
            {booking.rentalType}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <DateTimePicker
              label="Pickup Date & Time"
              selected={startDate}
              onChange={setStartDate}
              minDate={new Date()}
              showTimeSelect={true}
              placeholderText="Select new pickup date"
              error={errors.startDate?.message} 
            />
            <input type="hidden" {...register('startDate', { required: 'Pickup date is required' })} />
          </div>
          <div>
            <DateTimePicker
              label="Return Date & Time"
              selected={endDate}
              onChange={setEndDate}
              minDate={startDate || new Date()}
              showTimeSelect={true}
              placeholderText="Select new return date"
              error={errors.endDate?.message}
            />
            <input 
              type="hidden"
              {...register('endDate', {
                required: 'Return date is required',
                validate: value => !startDate || new Date(value) > new Date(startDate) || 'Return date must be after pickup'
              })}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">📍 Pickup Location</label>
            <select
              {...register('pickupLocation', { required: 'Pickup location is required' })}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 font-medium"
            >
              <option value="" disabled>Select a location</option>
              {locationOptions.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
            {errors.pickupLocation && <p className="mt-2 text-sm text-red-600">{errors.pickupLocation.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">📍 Return Location</label>
            <select
              {...register('returnLocation', { required: 'Return location is required' })}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 font-medium"
            >
              <option value="" disabled>Select a location</option>
              {locationOptions.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
            {errors.returnLocation && <p className="mt-2 text-sm text-red-600">{errors.returnLocation.message}</p>}
          </div>
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">📝 Additional Notes (Optional)</label>
          <textarea
            {...register('notes')}
            rows={4}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 font-medium resize-none"
            placeholder="Any special requirements..."
          />
        </div>
        <div className={`p-6 rounded-2xl border-2 ${difference !== 0 ? (difference > 0 ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50') : 'border-gray-200 bg-gray-50'}`}>
          <div className="flex justify-between items-center text-lg font-bold text-gray-700">
            <span>New Total:</span>
            <span className="text-2xl">${newTotalAmount.toFixed(2)}</span>
          </div>
          {difference !== 0 && (
            <div className={`flex justify-between items-center mt-4 pt-4 border-t-2 border-dashed ${
                difference > 0 ? 'border-red-300' : 'border-green-300'
            }`}>
              <span className="font-bold text-lg">
                {difference > 0 ? 'Additional Payment:' : 'Refund Due:'}
              </span>
              <span className={`font-bold text-2xl ${
                difference > 0 ? 'text-red-600' : 'text-green-600'
              }`}>
                ${Math.abs(difference).toFixed(2)}
              </span>
            </div>
          )}
          {difference > 0 && (
            <div className="mt-6 pt-4 border-t border-gray-300">
              <label className="block text-sm font-bold text-gray-700 mb-2">Enter Card Details to Pay</label>
              <div className="p-3 border border-gray-300 rounded-md bg-white">
                <CardElement options={{ style: { base: { fontSize: '16px' } } }}/>
              </div>
            </div>
          )}
        </div>
        <div className="flex gap-4 pt-4">
          <Button type="submit" className="flex-1" loading={loading} disabled={loading}>
            {difference > 0 ? `Pay & Update ($${difference.toFixed(2)})` : 'Confirm Update'}
          </Button>
          <Button type="button" variant="secondary" onClick={() => navigate('/my-bookings')} className="flex-1">
            Go Back
          </Button>
        </div>
      </form>
    </div>
  );
};

// ✅ MAKE SURE THIS LINE IS AT THE VERY END OF THE FILE
export default UpdateBookingForm;