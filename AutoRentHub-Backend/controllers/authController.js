const User = require('../models/User');
const { generateToken } = require('../utils/generateToken');
const { sendEmail, emailTemplates } = require('../utils/sendEmail');
const crypto = require('crypto');

// --- registerUser FUNCTION (UPDATED) ---
const registerUser = async (req, res) => {
  try {
    const { name, email, phoneNumber, password, userType } = req.body;

    const userExists = await User.findOne({ 
      $or: [{ email }, { phoneNumber }] 
    });
    
    if (userExists) {
      if (!userExists.isVerified) {
        return res.status(400).json({
          success: false,
          message: 'This email is already registered but not verified. Please check your inbox.'
        });
      }
      return res.status(400).json({
        success: false,
        message: 'User with this email or phone number already exists'
      });
    }

    const user = new User({
      name,
      email,
      phoneNumber,
      password,
      userType: userType || 'customer'
    });

    // UPDATE: Hash the verification token before saving for better security.
    const verificationToken = crypto.randomBytes(32).toString('hex');
    user.verificationToken = crypto
      .createHash('sha256')
      .update(verificationToken)
      .digest('hex');
      
    user.verificationTokenExpire = Date.now() + 3600000; // Token expires in 1 hour

    await user.save();

    // UPDATE: Use environment variable for the frontend URL for consistency.
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;

    const message = `
      <h2>Welcome to AutoRentHub!</h2>
      <p>Thank you for registering. Please click the button below to verify your email address and activate your account:</p>
      <a href="${verificationUrl}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Verify Email</a>
      <p>This link will expire in 1 hour.</p>
      <p>If you did not create this account, please ignore this email.</p>
    `;

    try {
      await sendEmail({
        email: user.email,
        subject: 'Account Verification - AutoRentHub',
        html: message
      });

      res.status(201).json({
        success: true,
        message: 'Registration successful! Please check your email for a verification link to activate your account.'
      });
    } catch (emailError) {
      console.error('Verification email failed:', emailError);
      // UPDATE: If email fails, delete the user so they can try again.
      await User.findByIdAndDelete(user._id);
      return res.status(500).json({
        success: false,
        message: 'User registration failed as the verification email could not be sent. Please try again.'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// --- loginUser FUNCTION (UNCHANGED) ---
const loginUser = async (req, res) => {
    try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    if (!user.isVerified) {
      return res.status(401).json({
        success: false,
        message: 'Your account is not verified. Please check your email for a verification link.'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account has been deactivated. Please contact support.'
      });
    }

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phoneNumber: user.phoneNumber,
          userType: user.userType,
          profile: user.profile
        },
        token: generateToken(user._id)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// --- verifyEmail FUNCTION (UPDATED) ---
const verifyEmail = async (req, res) => {
  try {
    // UPDATE: Hash the incoming token to match the hashed token in the DB.
    const verificationToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      verificationToken: verificationToken,
      verificationTokenExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification token.' });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpire = undefined;
    await user.save();

    try {
      await sendEmail({
        email: user.email,
        subject: 'Welcome to AutoRentHub!',
        html: emailTemplates.welcome(user.name)
      });
    } catch (emailError) {
      console.error('Welcome email failed to send after verification:', emailError);
    }

    res.json({
      success: true,
      message: 'Email verified successfully! You can now log in.'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// --- getUserProfile FUNCTION (UNCHANGED) ---
const getUserProfile = async (req, res) => {
    try {
    const user = await User.findById(req.user.id).select('-password');
    
    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// --- updateProfile FUNCTION (UNCHANGED) ---
const updateProfile = async (req, res) => {
    try {
    const { name, phoneNumber, profile } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        name,
        phoneNumber,
        profile: { ...req.user.profile, ...profile }
      },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// --- changePassword FUNCTION (UNCHANGED) ---
const changePassword = async (req, res) => {
    try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id).select('+password');

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// --- forgotPassword FUNCTION (UPDATED) ---
const forgotPassword = async (req, res) => {
    try {
    const { email } = req.body;
    
    const user = await User.findOne({ email });
    
    // UPDATE: To prevent email enumeration, always send a generic success message.
    if (!user) {
      return res.json({
        success: true,
        message: 'If a user with that email exists, a password reset link has been sent.'
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    user.resetPasswordExpire = Date.now() + 600000; // 10 minutes

    await user.save();

    // UPDATE: Use environment variable for the frontend URL for consistency.
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    const message = `
      <h2>Password Reset Request</h2>
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="${resetUrl}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a>
      <p>This link will expire in 10 minutes.</p>
      <p>If you didn't request this, please ignore this email.</p>
    `;

    try {
      await sendEmail({
        email: user.email,
        subject: 'Password Reset Request - AutoRentHub',
        html: message
      });

      res.json({
        success: true,
        message: 'If a user with that email exists, a password reset link has been sent.'
      });
    } catch (emailError) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();

      return res.status(500).json({
        success: false,
        message: 'Email could not be sent'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// --- resetPassword FUNCTION (UNCHANGED) ---
const resetPassword = async (req, res) => {
    try {
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.resettoken)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired token'
      });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Password reset successful'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// --- EXPORTS ---
module.exports = {
  registerUser,
  loginUser,
  verifyEmail,
  getUserProfile,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword
};