import { useState } from 'react';
import { Link } from 'react-router-dom';
import {  AlertCircle, CheckCircle } from 'lucide-react';

export default function PartnerRegister() {
  const [formData, setFormData] = useState({
    companyName: '',
    companyAddress: '',
    businessType: '',
    otherBusinessType: '',
    fullName: '',
    email: '',
    phone: '',
    countryRegion: '',
    estimatedMonthlySales: '',
    hasTechnicalSupport: false,
    partnershipReason: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'email' | 'otp' | 'form'>('email');
  const [otp, setOtp] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [emailForVerification, setEmailForVerification] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    });
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!emailForVerification.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailForVerification)) {
      setError('Please enter a valid email address');
      return;
    }

    setError('');
    setIsSendingOtp(true);

    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || '';
      
      // Check if email is already registered
      const checkResponse = await fetch(`${apiBase}/api/v1/partners/check-email?email=${encodeURIComponent(emailForVerification)}`);
      if (checkResponse.ok) {
        const checkData = await checkResponse.json();
        if (checkData.exists) {
          setError('This email is already registered. Please use a different email.');
          return;
        }
      }

      // Send OTP
      const response = await fetch(`${apiBase}/api/v1/partners/send-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: emailForVerification }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to send OTP');
      }

      const responseData = await response.json();

      // Show OTP from response if email failed (for development)
      if (responseData.data?.otp) {
        alert(`OTP sent to your email. For testing: ${responseData.data.otp}`);
      }

      setStep('otp');
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP. Please try again.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtpForAccess = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!otp.trim()) {
      setError('Please enter the OTP');
      return;
    }

    setError('');
    setIsVerifyingOtp(true);

    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || '';
      
      const response = await fetch(`${apiBase}/api/v1/partners/verify-email-access`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: emailForVerification,
          otp: otp.trim()
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to verify OTP');
      }

      // Pre-fill the email in form data
      setFormData(prev => ({ ...prev, email: emailForVerification }));
      setStep('form');
      setOtp('');
    } catch (err: any) {
      setError(err.message || 'Failed to verify OTP. Please try again.');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Ensure email is verified before allowing registration
    if (!emailForVerification.trim()) {
      setError('Email verification is required. Please verify your email first.');
      setLoading(false);
      return;
    }

    try {
      const payload = {
        companyName: formData.companyName,
        companyAddress: formData.companyAddress,
        businessType: formData.businessType,
        otherBusinessType: formData.otherBusinessType || undefined,
        fullName: formData.fullName,
        email: emailForVerification, // Use verified email
        phone: formData.phone,
        countryRegion: formData.countryRegion,
        estimatedMonthlySales: formData.estimatedMonthlySales,
        partnershipReason: formData.partnershipReason || undefined,
        hasTechnicalSupport: formData.hasTechnicalSupport
      };

      console.log('Sending payload:', payload);

      const apiBase = import.meta.env.VITE_API_BASE_URL || '';
      
      const response = await fetch(`${apiBase}/api/v1/partners/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('Registration error:', data);
        throw new Error(data.message || data.error?.message || 'Failed to register partner');
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'An error occurred during registration');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToEmail = () => {
    setStep('email');
    setOtp('');
    setEmailForVerification('');
    setError('');
  };

  if (step === 'email') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-2xl bg-white text-black p-4 sm:p-6 rounded-xl shadow-lg mx-auto font-poppins">
          <h2 className="text-lg sm:text-xl font-bold mb-4 text-center">Partner Registration</h2>
          <p className="text-center text-gray-600 mb-6 text-sm">
            To prevent spam and ensure quality partnerships, we require email verification before you can submit your registration.
          </p>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          <form className="space-y-3 sm:space-y-4" onSubmit={handleSendOtp}>
            <div>
              <label className="block text-sm font-medium mb-1">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={emailForVerification}
                onChange={(e) => setEmailForVerification(e.target.value)}
                placeholder="Enter your email address"
                className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <button type="submit" disabled={isSendingOtp} className="w-full bg-blue-600 text-white py-3 px-4 h-10 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium">
              {isSendingOtp ? "Sending OTP..." : "Send OTP"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-blue-600 hover:text-blue-500">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'otp') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-2xl bg-white text-black p-4 sm:p-6 rounded-xl shadow-lg mx-auto font-poppins">
          <h2 className="text-lg sm:text-xl font-bold mb-4 text-center">Verify Your Email</h2>
          <p className="text-center text-gray-600 mb-6 text-sm">
            We've sent a 6-digit OTP to <strong>{emailForVerification}</strong>
          </p>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          <form className="space-y-3 sm:space-y-4" onSubmit={handleVerifyOtpForAccess}>
            <div>
              <label className="block text-sm font-medium mb-1">
                Enter OTP <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                className="w-full px-3 py-2 h-12 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-center text-xl tracking-widest"
                required
              />
            </div>

            <button type="submit" disabled={isVerifyingOtp || otp.length !== 6} className="w-full bg-blue-600 text-white py-3 px-4 h-10 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium">
              {isVerifyingOtp ? "Verifying..." : "Verify Email"}
            </button>

            <button type="button" onClick={handleBackToEmail} className="w-full bg-gray-100 text-gray-700 py-3 px-4 h-10 rounded-md hover:bg-gray-200 transition-colors font-medium border border-gray-300">
              Back to Email
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Ensure email verification before showing form
  if (step === 'form' && !emailForVerification.trim()) {
    setStep('email');
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-2xl bg-white text-black p-4 sm:p-6 rounded-xl shadow-lg mx-auto font-poppins">
        <h2 className="text-lg sm:text-xl font-bold mb-4 text-center">Partner Registration Form</h2>
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
            <CheckCircle className="h-5 w-5 flex-shrink-0" />
            <span className="text-sm">Partner registration submitted successfully! Your email has been verified and your application is now pending admin approval. Our team will review your application and contact you via email within 24-48 hours.</span>
          </div>
        )}

        <form className="space-y-3 sm:space-y-4" onSubmit={handleSubmit}>
          {/* Company Information */}
          <div className="bg-gray-50 p-4 sm:p-6 rounded-lg border border-gray-200">
            <h3 className="text-base sm:text-lg font-semibold mb-4 text-gray-900">Company Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Company Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Your Company Name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Business Type <span className="text-red-500">*</span>
                </label>
                <select
                  name="businessType"
                  value={formData.businessType}
                  onChange={handleChange}
                  className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  required
                >
                  <option value="">Select Business Type</option>
                  <option value="RESELLER">Reseller</option>
                  <option value="IT_CONSULTANT">IT Consultant</option>
                  <option value="HOSTING_PROVIDER">Hosting Provider</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              {formData.businessType === 'OTHER' && (
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-1">
                    Specify Other Business Type <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="otherBusinessType"
                    value={formData.otherBusinessType}
                    onChange={handleChange}
                    className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Please specify your business type"
                    required
                  />
                </div>
              )}

              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">
                  Company Address <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="companyAddress"
                  rows={3}
                  value={formData.companyAddress}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Your company address"
                  required
                />
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="bg-gray-50 p-4 sm:p-6 rounded-lg border border-gray-200">
            <h3 className="text-base sm:text-lg font-semibold mb-4 text-gray-900">Contact Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="John Doe"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Email Address <span className="text-red-500">*</span> (Verified)
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  disabled
                  className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md bg-gray-100"
                />
                <p className="text-xs text-green-600 mt-1 flex items-center">
                  <span className="mr-1">✓</span> Email verified
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="+91 98765 43210"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Country / Region <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="countryRegion"
                  value={formData.countryRegion}
                  onChange={handleChange}
                  className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="India"
                  required
                />
              </div>
            </div>
          </div>

          {/* Business Information */}
          <div className="bg-gray-50 p-4 sm:p-6 rounded-lg border border-gray-200">
            <h3 className="text-base sm:text-lg font-semibold mb-4 text-gray-900">Business Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Estimated Monthly Sales <span className="text-red-500">*</span>
                </label>
                <select
                  name="estimatedMonthlySales"
                  value={formData.estimatedMonthlySales}
                  onChange={handleChange}
                  className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  required
                >
                  <option value="">Select Range</option>
                  <option value="LESS_THAN_10">Less than 10</option>
                  <option value="BETWEEN_10_50">10–50</option>
                  <option value="BETWEEN_51_200">51–200</option>
                  <option value="MORE_THAN_200">200+</option>
                </select>
              </div>

              <div className="flex items-center space-x-3 pt-6">
                <input
                  type="checkbox"
                  name="hasTechnicalSupport"
                  checked={formData.hasTechnicalSupport}
                  onChange={handleChange}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label className="text-sm cursor-pointer">
                  Do you have a technical support team?
                </label>
              </div>
            </div>
          </div>

          {/* Partnership Reason */}
          <div className="bg-gray-50 p-4 sm:p-6 rounded-lg border border-gray-200">
            <h3 className="text-base sm:text-lg font-semibold mb-4 text-gray-900">Partnership Reason</h3>
            <div>
              <label className="block text-sm font-medium mb-1">
                Why would you like to become a partner? (Optional)
              </label>
              <textarea
                name="partnershipReason"
                rows={3}
                value={formData.partnershipReason}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Tell us about your motivation to become a partner..."
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || success}
            className="w-full bg-blue-600 text-white py-3 px-4 h-10 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {loading ? "Submitting..." : success ? "Success!" : "Submit Registration"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-blue-600 hover:text-blue-500">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

