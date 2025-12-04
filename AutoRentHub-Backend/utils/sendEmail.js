// utils/sendEmail.js
const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false, // Use true for 465, false for other ports like 587 (STARTTLS)
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Send email function
const sendEmail = async (options) => {
  const transporter = createTransporter();

  const mailOptions = {
    from: `${process.env.FROM_NAME || 'Auto Rent Hub'} <${process.env.EMAIL_USER}>`,
    to: options.email,
    subject: options.subject,
    html: options.html || options.message 
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.response);
  } catch (error) {
    console.error('Email sending failed:', error.message);
    throw new Error('Email could not be sent');
  }
};

// Email templates
const emailTemplates = {
  // Existing template
  welcome: (name) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Welcome to Auto Rent Hub!</h2>
      <p>Dear ${name},</p>
      <p>Thank you for registering. We're excited to have you as part of our community!</p>
      <p>You can now browse and book our wide range of vehicles for your travel needs.</p>
      <p>Best regards,<br>Auto Rent Hub Team</p>
    </div>
  `,
  
  // Existing template
  bookingConfirmation: (booking, user, vehicle) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #4CAF50;">Booking Confirmed!</h2>
      <p>Dear ${user.name},</p>
      <p>Your booking has been confirmed. Here are the details:</p>
      <div style="background: #f9f9f9; padding: 20px; margin: 20px 0;">
        <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
        <p><strong>Vehicle:</strong> ${vehicle.brand} ${vehicle.model}</p>
        <p><strong>Pickup Date:</strong> ${new Date(booking.startDate).toLocaleDateString()}</p>
        <p><strong>Return Date:</strong> ${new Date(booking.endDate).toLocaleDateString()}</p>
        <p><strong>Pickup Location:</strong> ${booking.pickupLocation}</p>
        <p><strong>Total Amount:</strong> $${booking.totalAmount}</p>
      </div>
      <p>Please arrive 15 minutes early for pickup.</p>
      <p>Best regards,<br>Auto Rent Hub Team</p>
    </div>
  `,
  
  // Existing template
  paymentConfirmation: (payment, booking) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #4CAF50;">Payment Received!</h2>
      <p>Your payment has been successfully processed.</p>
      <div style="background: #f9f9f9; padding: 20px; margin: 20px 0;">
        <p><strong>Payment ID:</strong> ${payment.paymentId}</p>
        <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
        <p><strong>Amount:</strong> $${payment.amount}</p>
        <p><strong>Payment Method:</strong> ${payment.paymentMethod}</p>
      </div>
      <p>Best regards,<br>Auto Rent Hub Team</p>
    </div>
  `,

  // Existing template
  paymentOtp: (otp) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; text-align: center;">
      <h2 style="color: #333;">Your One-Time Password</h2>
      <p>Please use the following code to complete your payment. This code is valid for 10 minutes.</p>
      <div style="background: #f0f0f0; padding: 15px 25px; margin: 20px 0; border-radius: 8px; font-size: 24px; letter-spacing: 5px; font-weight: bold;">
        ${otp}
      </div>
      <p style="color: #888; font-size: 12px;">If you did not request this, please ignore this email.</p>
    </div>
  `,

  // Existing template
  refundConfirmation: (payment, user) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Refund Processed</h2>
      <p>Dear ${user.name},</p>
      <p>We've processed a refund for your booking. Here are the details:</p>
      <div style="background: #f9f9f9; padding: 20px; margin: 20px 0;">
        <p><strong>Booking ID:</strong> ${payment.bookingId?.bookingId}</p>
        <p><strong>Payment ID:</strong> ${payment.paymentId}</p>
        <p><strong>Amount Refunded:</strong> $${payment.refundAmount.toFixed(2)}</p>
        <p><strong>Reason:</strong> ${payment.refundReason || 'As requested'}</p>
      </div>
      <p>Please note it may take 5-10 business days for the refund to appear on your statement.</p>
      <p>Best regards,<br>Auto Rent Hub Team</p>
    </div>
  `,

  // ✅ NEW TEMPLATE FOR ADMIN NOTIFICATION ON CANCELLATION REQUEST
  adminCancellationRequest: (booking, user) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; padding: 20px;">
      <h2 style="color: #f0ad4e;">User Cancellation Request (Action Required)</h2>
      <p>A user has requested to cancel a paid booking. Please review and process the refund via the admin panel.</p>
      
      <h3 style="border-bottom: 1px solid #eee; padding-bottom: 5px;">Booking Details</h3>
      <ul>
        <li><strong>Booking ID:</strong> ${booking.bookingId}</li>
        <li><strong>Vehicle:</strong> ${booking.vehicleId?.brand} ${booking.vehicleId?.model}</li>
        <li><strong>Dates:</strong> ${new Date(booking.startDate).toLocaleDateString()} to ${new Date(booking.endDate).toLocaleDateString()}</li>
        <li><strong>Amount Paid:</strong> $${booking.totalAmount.toFixed(2)}</li>
      </ul>

      <h3 style="border-bottom: 1px solid #eee; padding-bottom: 5px;">User Details</h3>
      <ul>
        <li><strong>User Name:</strong> ${user.name}</li>
        <li><strong>User Email:</strong> ${user.email}</li>
      </ul>
      
      <p style="font-weight: bold;">Action Required: Please log in to the admin dashboard to process the refund for this booking.</p>
    </div>
  `,
  // ✅ ADD THIS NEW TEMPLATE
  bookingUpdateWithRefund: (booking, refundAmount) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #4CAF50;">Your Booking Has Been Updated</h2>
      <p>Dear ${booking.userId.name},</p>
      <p>Your booking has been successfully updated, and a partial refund has been processed.</p>
      <div style="background: #f9f9f9; padding: 20px; margin: 20px 0;">
        <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
        <p><strong>New Dates:</strong> ${new Date(booking.startDate).toLocaleDateString()} to ${new Date(booking.endDate).toLocaleDateString()}</p>
        <p><strong>New Total Amount:</strong> $${booking.totalAmount.toFixed(2)}</p>
        <p><strong>Amount Refunded:</strong> $${refundAmount.toFixed(2)}</p>
      </div>
      <p>Please note it may take 5-10 business days for the refund to appear on your statement.</p>
      <p>Best regards,<br>Auto Rent Hub Team</p>
    </div>
  `
};

module.exports = {
  sendEmail,
  emailTemplates
};