import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { ApiResponse } from '../utils/apiResponse';
import { ApiError } from '../utils/apiError';
import { asyncHandler } from '../utils/asyncHandler';
import { createPartnerSchema } from '../validation/partnerValidation';
import { sendEmail } from '../utils/nodemailer';

// Temporary in-memory storage for OTPs and verified emails
// In production, consider using Redis or a proper cache
interface OTPData {
  otp: string;
  expires: Date;
}

interface VerifiedEmailData {
  verified: boolean;
  timestamp: Date;
}

const otpStore: Map<string, OTPData> = new Map();
const verifiedEmails: Map<string, VerifiedEmailData> = new Map();

// Partner Registration - Complete registration (email already verified)
export const registerPartner = asyncHandler(async (req: Request, res: Response) => {
  console.log('Register partner request body:', JSON.stringify(req.body, null, 2));

  // Validate the data
  const result = createPartnerSchema.safeParse(req.body);
  if (!result.success) {
    console.error('Validation error:', JSON.stringify(result.error.format(), null, 2));
    const errorMessages = result.error.issues.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
    throw new ApiError(400, 'Validation error: ' + errorMessages);
  }

  const validatedData = result.data;
  console.log('Validation successful, data:', validatedData);

  // Check if email was verified through OTP process
  const emailVerification = verifiedEmails.get(validatedData.email);

  if (!emailVerification || !emailVerification.verified) {
    throw new ApiError(400, 'Email verification required. Please verify your email first.');
  }

  // Check if email still doesn't exist in User table (double check)
  const existingUser = await prisma.user.findUnique({
    where: { email: validatedData.email }
  });

  if (existingUser) {
    throw new ApiError(400, 'This email is already registered. Please use a different email.');
  }

  // Check if partner registration already exists
  const existingPartner = await prisma.partnerRegistrationForm.findUnique({
    where: { email: validatedData.email }
  });

  if (existingPartner && existingPartner.status === 'approved') {
    throw new ApiError(400, 'A registration request with this email is already approved');
  }

  console.log('=== REGISTER PARTNER DEBUG ===');
  console.log('Email:', validatedData.email);
  console.log('Email verified:', emailVerification.verified);
  console.log('Existing partner:', existingPartner ? 'Found' : 'Not found');

  // Create new partner registration (first time saving to database)
  const partner = await prisma.partnerRegistrationForm.upsert({
    where: { email: validatedData.email },
    update: {
      companyName: validatedData.companyName,
      companyAddress: validatedData.companyAddress,
      gstNumber: validatedData.gstNumber,
      businessType: validatedData.businessType,
      otherBusinessType: validatedData.otherBusinessType,
      fullName: validatedData.fullName,
      phone: validatedData.phone,
      countryRegion: validatedData.countryRegion,
      estimatedMonthlySales: validatedData.estimatedMonthlySales,
      partnershipReason: validatedData.partnershipReason,
      hasTechnicalSupport: validatedData.hasTechnicalSupport,
      status: 'pending' // Status for admin review
    },
    create: {
      companyName: validatedData.companyName,
      companyAddress: validatedData.companyAddress,
      gstNumber: validatedData.gstNumber,
      businessType: validatedData.businessType,
      otherBusinessType: validatedData.otherBusinessType,
      fullName: validatedData.fullName,
      email: validatedData.email,
      phone: validatedData.phone,
      countryRegion: validatedData.countryRegion,
      estimatedMonthlySales: validatedData.estimatedMonthlySales,
      partnershipReason: validatedData.partnershipReason,
      hasTechnicalSupport: validatedData.hasTechnicalSupport,
      status: 'pending'
    }
  });

  // Clear the verified email from memory after successful registration
  verifiedEmails.delete(validatedData.email);

  res.status(201).json(
    new ApiResponse(201, partner, 'Partner registration submitted successfully. Our team will review your application.')
  );
});

// Verify Partner Registration OTP
export const verifyPartnerOTP = asyncHandler(async (req: Request, res: Response) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    throw new ApiError(400, 'Email and OTP are required');
  }

  const partner = await prisma.partnerRegistrationForm.findFirst({
    where: {
      email,
      otp: otp,
      otpExpires: {
        gt: new Date()
      }
    }
  });

  if (!partner) {
    throw new ApiError(400, 'Invalid or expired OTP');
  }

  console.log('=== PARTNER OTP VERIFIED ===');
  console.log('Email:', email);
  console.log('OTP:', otp);

  // Clear OTP and mark as verified (status remains pending for admin review)
  await prisma.partnerRegistrationForm.update({
    where: { id: partner.id },
    data: {
      otp: null,
      otpExpires: null,
      status: 'verified' // New status to indicate email is verified but pending admin approval
    }
  });

  res.json({
    success: true,
    statusCode: 200,
    data: {
      email,
      message: 'Email verified successfully. Your partner registration is now pending admin approval.'
    },
    message: 'Partner registration email verified successfully'
  });
});

// Check if email is already registered
export const checkEmailExists = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.query;

  if (!email || typeof email !== 'string') {
    throw new ApiError(400, 'Email is required');
  }

  // Only check if email exists in User table
  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  res.json({
    success: true,
    exists: !!existingUser,
    message: existingUser ? 'Email is already registered' : 'Email is available'
  });
});

// Send OTP for email verification (before form access)
export const sendEmailVerificationOTP = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  if (!email) {
    throw new ApiError(400, 'Email is required');
  }

  // Only check if email exists in User table
  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    throw new ApiError(400, 'This email is already registered. Please use a different email.');
  }

  // Generate 6-digit OTP
  const resetOTP = Math.floor(100000 + Math.random() * 900000).toString();
  const resetOTPExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  console.log('=== EMAIL VERIFICATION OTP GENERATED ===');
  console.log('Email:', email);
  console.log('OTP:', resetOTP);
  console.log('Expires at:', resetOTPExpiry);

  // Store OTP temporarily in memory
  otpStore.set(email, {
    otp: resetOTP,
    expires: resetOTPExpiry
  });

  // Send email using the utility function
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 30px;">
        <h1 style="color: white; margin: 0; font-size: 24px;">H2 Technologies</h1>
        <p style="color: white; margin: 10px 0 0 0; opacity: 0.9;">Email Verification</p>
      </div>
      <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; margin-bottom: 20px;">
        <h2 style="color: #333; margin: 0 0 20px 0; text-align: center;">Your Verification Code</h2>
        <div style="text-align: center; margin: 30px 0;">
          <div style="display: inline-block; background: #fff; border: 2px solid #667eea; border-radius: 8px; padding: 20px; font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 4px;">
            ${resetOTP}
          </div>
        </div>
        <p style="color: #666; margin: 20px 0; text-align: center; line-height: 1.6;">
          Use this OTP to verify your email address for partner registration. This code will expire in 10 minutes.
        </p>
        <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 15px; margin: 20px 0;">
          <p style="color: #856404; margin: 0; font-size: 14px;">
            <strong>Security Note:</strong> This verification is required to access the partner registration form.
          </p>
        </div>
      </div>
      <div style="text-align: center; color: #999; font-size: 12px;">
        <p>This is an automated message from H2 Technologies. Please do not reply to this email.</p>
      </div>
    </div>
  `;

  try {
    await sendEmail(email, 'Email Verification - H2 Technologies', html);
    console.log('✅ Email verification OTP sent successfully to:', email);

    res.json({
      success: true,
      statusCode: 200,
      data: {
        email,
        message: 'OTP sent successfully. Please check your email (including spam folder) to verify your email.'
      },
      message: 'OTP sent to your email'
    });
  } catch (error: any) {
    console.error('❌ Failed to send email verification OTP:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      command: error.command
    });

    // Still return success but with a warning
    res.json({
      success: true,
      statusCode: 200,
      data: {
        email,
        otp: resetOTP, // Include OTP in response for development/testing
        message: 'OTP generated but email sending failed. Please contact support or check server logs.'
      },
      message: `OTP: ${resetOTP} (Email sending failed - check console)`
    });
  }
});

// Verify OTP for email access (allows form access)
export const verifyEmailAccess = asyncHandler(async (req: Request, res: Response) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    throw new ApiError(400, 'Email and OTP are required');
  }

  // Check OTP from in-memory store
  const storedOtpData = otpStore.get(email);

  if (!storedOtpData || storedOtpData.otp !== otp || new Date() > storedOtpData.expires) {
    throw new ApiError(400, 'Invalid or expired OTP');
  }

  console.log('=== EMAIL ACCESS VERIFIED ===');
  console.log('Email:', email);
  console.log('OTP:', otp);

  // Clear OTP from memory
  otpStore.delete(email);

  // Store verified email temporarily for form submission
  verifiedEmails.set(email, {
    verified: true,
    timestamp: new Date()
  });

  res.json({
    success: true,
    statusCode: 200,
    data: {
      email,
      message: 'Email verified successfully. You can now access the partner registration form.'
    },
    message: 'Email access verified successfully'
  });
});

// Get approved partners for public display
export const getApprovedPartners = asyncHandler(async (req: Request, res: Response) => {
  const partners = await prisma.partnerRegistrationForm.findMany({
    where: {
      status: 'approved'
    },
    select: {
      id: true,
      companyName: true,
      status: true,
      createdAt: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });

  res.status(200).json(new ApiResponse(200, partners, 'Approved partners retrieved successfully'));
});
