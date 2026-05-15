import { useState } from "react";
import SuccessPopup from "./SuccessPopup";


interface PartnerFormData {
  // Company Information
  companyName: string;
  companyAddress: string;
  gstNumber: string;
  businessType: string;
  otherBusinessType: string;

  // Contact Information
  fullName: string;
  email: string;
  phone: string;
  countryRegion: string;

  // Estimated Monthly Sales / Leads
  estimatedMonthlySales: string;

  // Technical Support
  hasTechnicalSupport: boolean;

  // Optional Reason
  partnershipReason: string;
}

const PartnerApplicationForm = () => {
  const [formData, setFormData] = useState<PartnerFormData>({
    companyName: "",
    companyAddress: "",
    gstNumber: "",
    businessType: "",
    otherBusinessType: "",
    fullName: "",
    email: "",
    phone: "",
    countryRegion: "",
    estimatedMonthlySales: "",
    hasTechnicalSupport: false,
    partnershipReason: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [step, setStep] = useState<'email' | 'otp' | 'form'>('email');
  const [otp, setOtp] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [emailForVerification, setEmailForVerification] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === "phone") {
      setFormData((prev) => ({ ...prev, phone: value.replace(/\D/g, "").slice(0, 10) })); // Only 10 digits
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const isValidPhone = () => formData.phone.length === 10;

  const handleCheckboxChange = (name: string, checked: boolean) => {
    setFormData((prev) => ({ ...prev, [name]: checked }));
  };

  const canSubmit = () => {
    return (
      formData.companyName &&
      formData.companyAddress &&
      formData.businessType &&
      formData.fullName &&
      formData.email &&
      formData.phone &&
      formData.countryRegion &&
      formData.estimatedMonthlySales
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isValidPhone()) {
      alert("Phone number must be exactly 10 digits.");
      return;
    }

    setIsSubmitting(true);

    try {
      const submissionData = {
        ...formData,
        email: emailForVerification, // Use the verified email
        estimatedMonthlySales: formData.estimatedMonthlySales.toUpperCase().replace(/ /g, '_'),
      };

      const apiBase = import.meta.env.VITE_API_BASE_URL || '';
      
      const response = await fetch(`${apiBase}/api/v1/partners/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submissionData),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to submit registration';
        try {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
          } else {
            errorMessage = `Request failed with status ${response.status}`;
          }
        } catch (parseError) {
          errorMessage = `Request failed with status ${response.status}`;
        }
        throw new Error(errorMessage);
      }

      setShowSuccessPopup(true);
      setFormData({
        companyName: "",
        companyAddress: "",
        gstNumber: "",
        businessType: "",
        otherBusinessType: "",
        fullName: "",
        email: "",
        phone: "",
        countryRegion: "",
        estimatedMonthlySales: "",
        hasTechnicalSupport: false,
        partnershipReason: "",
      });
      setStep('email');
      setEmailForVerification('');
    } catch (error) {
      console.error("Submission error:", error);
      alert(error instanceof Error ? error.message : "Failed to submit registration. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };


  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!emailForVerification.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailForVerification)) {
      alert('Please enter a valid email address');
      return;
    }

    setIsSendingOtp(true);

    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || '';
      
      // Check if email is already registered
      try {
        const checkResponse = await fetch(`${apiBase}/api/v1/partners/check-email?email=${encodeURIComponent(emailForVerification)}`);
        if (checkResponse.ok) {
          const contentType = checkResponse.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const checkData = await checkResponse.json();
            if (checkData.exists) {
              alert('This email is already registered. Please use a different email.');
              return;
            }
          }
        }
      } catch (error) {
        // If check fails, continue anyway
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
        let errorMessage = 'Failed to send OTP';
        try {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
          } else {
            errorMessage = `Request failed with status ${response.status}`;
          }
        } catch (parseError) {
          errorMessage = `Request failed with status ${response.status}`;
        }
        throw new Error(errorMessage);
      }

      const responseData = await response.json();

      // Show OTP from response if email failed (for development)
      if (responseData.data?.otp) {
        alert(`OTP sent to your email. For testing: ${responseData.data.otp}`);
      }

      setStep('otp');
    } catch (error) {
      console.error("Send OTP error:", error);
      alert(error instanceof Error ? error.message : "Failed to send OTP. Please try again.");
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtpForAccess = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!otp.trim()) {
      alert('Please enter the OTP');
      return;
    }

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
        let errorMessage = 'Failed to verify OTP';
        try {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
          } else {
            errorMessage = `Request failed with status ${response.status}`;
          }
        } catch (parseError) {
          errorMessage = `Request failed with status ${response.status}`;
        }
        throw new Error(errorMessage);
      }

      // Pre-fill the email in form data
      setFormData(prev => ({ ...prev, email: emailForVerification }));
      setStep('form');
      setOtp('');
    } catch (error) {
      console.error("OTP verification error:", error);
      alert(error instanceof Error ? error.message : "Failed to verify OTP. Please try again.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleBackToEmail = () => {
    setStep('email');
    setOtp('');
    setEmailForVerification('');
  };



  if (step === 'email') {
    return (
      <div className="w-full max-w-2xl bg-white text-black p-4 sm:p-6 rounded-xl shadow-lg mx-auto font-poppins">
        <h2 className="text-lg sm:text-xl font-bold mb-4 text-center">Partner Registration</h2>
        <p className="text-center text-gray-600 mb-6 text-sm">
          To prevent spam and ensure quality partnerships, we require email verification before you can submit your registration.
        </p>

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
      </div>
    );
  }

  if (step === 'otp') {
    return (
      <div className="w-full max-w-2xl bg-white text-black p-4 sm:p-6 rounded-xl shadow-lg mx-auto font-poppins">
        <h2 className="text-lg sm:text-xl font-bold mb-4 text-center">Verify Your Email</h2>
        <p className="text-center text-gray-600 mb-6 text-sm">
          We've sent a 6-digit OTP to <strong>{emailForVerification}</strong>
        </p>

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
    );
  }

  return (
    <>
      <div className="w-full max-w-2xl bg-white text-black p-4 sm:p-6 rounded-xl shadow-lg mx-auto font-poppins">
        <h2 className="text-lg sm:text-xl font-bold mb-4 text-center">Partner Registration Form</h2>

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
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Company Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="companyAddress"
                  value={formData.companyAddress}
                  onChange={handleChange}
                  className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  GST Number
                </label>
                <input
                  type="text"
                  name="gstNumber"
                  value={formData.gstNumber}
                  onChange={handleChange}
                  className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">
                  Business Type <span className="text-red-500">*</span>
                </label>
                <div className="space-y-3 mt-2">
                  <div className="flex items-center space-x-3">
                    <input
                      type="radio"
                      id="reseller"
                      name="businessType"
                      value="RESELLER"
                      checked={formData.businessType === "RESELLER"}
                      onChange={handleChange}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor="reseller" className="text-sm cursor-pointer">Reseller</label>
                  </div>
                  <div className="flex items-center space-x-3">
                    <input
                      type="radio"
                      id="it-consultant"
                      name="businessType"
                      value="IT_CONSULTANT"
                      checked={formData.businessType === "IT_CONSULTANT"}
                      onChange={handleChange}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor="it-consultant" className="text-sm cursor-pointer">IT Consultant</label>
                  </div>
                  <div className="flex items-center space-x-3">
                    <input
                      type="radio"
                      id="hosting-provider"
                      name="businessType"
                      value="HOSTING_PROVIDER"
                      checked={formData.businessType === "HOSTING_PROVIDER"}
                      onChange={handleChange}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor="hosting-provider" className="text-sm cursor-pointer">Hosting Provider</label>
                  </div>
                  <div className="flex items-start space-x-3">
                    <input
                      type="radio"
                      id="other"
                      name="businessType"
                      value="OTHER"
                      checked={formData.businessType === "OTHER"}
                      onChange={handleChange}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 mt-0.5"
                    />
                    <div className="flex-1">
                      <label htmlFor="other" className="text-sm cursor-pointer">Other:</label>
                      <input
                        type="text"
                        name="otherBusinessType"
                        value={formData.otherBusinessType}
                        onChange={handleChange}
                        placeholder="Specify other business type"
                        className="mt-2 w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={formData.businessType !== "OTHER"}
                      />
                    </div>
                  </div>
                </div>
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
                  placeholder="10 digits"
                  className="w-full px-3 py-2 h-9 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                {formData.phone && !isValidPhone() && (
                  <p className="text-xs text-red-500 mt-1">Must be exactly 10 digits</p>
                )}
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
                  required
                />
              </div>
            </div>
          </div>

          {/* Estimated Monthly Sales / Leads */}
          <div className="bg-gray-50 p-4 sm:p-6 rounded-lg border border-gray-200">
            <h3 className="text-base sm:text-lg font-semibold mb-4 text-gray-900">Estimated Monthly Sales / Leads</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  id="less-than-10"
                  name="estimatedMonthlySales"
                  value="LESS_THAN_10"
                  checked={formData.estimatedMonthlySales === "LESS_THAN_10"}
                  onChange={handleChange}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="less-than-10" className="text-sm cursor-pointer">{"<10"}</label>
              </div>
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  id="10-50"
                  name="estimatedMonthlySales"
                  value="BETWEEN_10_50"
                  checked={formData.estimatedMonthlySales === "BETWEEN_10_50"}
                  onChange={handleChange}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="10-50" className="text-sm cursor-pointer">10–50</label>
              </div>
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  id="51-200"
                  name="estimatedMonthlySales"
                  value="BETWEEN_51_200"
                  checked={formData.estimatedMonthlySales === "BETWEEN_51_200"}
                  onChange={handleChange}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="51-200" className="text-sm cursor-pointer">51–200</label>
              </div>
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  id="200-plus"
                  name="estimatedMonthlySales"
                  value="MORE_THAN_200"
                  checked={formData.estimatedMonthlySales === "MORE_THAN_200"}
                  onChange={handleChange}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="200-plus" className="text-sm cursor-pointer">200+</label>
              </div>
            </div>
          </div>

          {/* Technical Support */}
          <div className="bg-gray-50 p-4 sm:p-6 rounded-lg border border-gray-200">
            <h3 className="text-base sm:text-lg font-semibold mb-4 text-gray-900">Technical Support</h3>
            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="hasTechnicalSupport"
                checked={formData.hasTechnicalSupport}
                onChange={(e) => handleCheckboxChange('hasTechnicalSupport', e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="hasTechnicalSupport" className="text-sm cursor-pointer">Do you have a technical support team?</label>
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
                value={formData.partnershipReason}
                onChange={handleChange}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Tell us about your motivation to become a partner..."
              />
            </div>
          </div>

          <button type="submit" disabled={isSubmitting || !canSubmit()} className="w-full bg-blue-600 text-white py-3 px-4 h-10 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium">
            {isSubmitting ? "Submitting..." : "Submit Registration"}
          </button>
        </form>
      </div>

      <SuccessPopup
        isOpen={showSuccessPopup}
        onClose={() => setShowSuccessPopup(false)}
        title="Registration Submitted Successfully!"
        message="Thank you for verifying your email. Your partner registration is now pending admin approval. We will review your application and get back to you within 24-48 hours."
      />
    </>
  );
};

export default PartnerApplicationForm;