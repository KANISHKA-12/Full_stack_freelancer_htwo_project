import { useState, useEffect } from 'react';
import { serviceApi, type Service } from '../services/serviceApi';
import PaymentModal from './PaymentModal';

export default function TallyOnAwsPricing() {
  const [plans, setPlans] = useState<any[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | null>(null);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        // Fetch services by category and type from backend only
        const fetchedServices = await serviceApi.getServicesByCategoryAndType('Cloud Services', 'Tally On AWS');
        setServices(fetchedServices);

        const transformedPlans = fetchedServices.map((service: Service) => ({
          name: service.name,
          price: service.monthlyPrice ? `₹${service.monthlyPrice}` : 'Contact Us',
          yearlyPrice: service.yearlyPrice ? `₹${service.yearlyPrice}` : null,
          period: 'month',
          description: service.description || 'Professional Tally hosting on AWS cloud infrastructure',
          features: service.features || [],
          popular: service.priority === 'HIGH',
          service: service
        }));

        setPlans(transformedPlans);
      } catch (err) {
        console.error('Error fetching pricing plans:', err);
        setError(err instanceof Error ? err.message : 'Failed to load pricing plans');
      } finally {
        setLoading(false);
      }
    };

    fetchPlans();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[750px] bg-gray-50 py-12 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading pricing plans...</p>
        </div>
      </div>
    );
  }

  if (error || plans.length === 0) {
    return (
      <div className="min-h-[750px] bg-gray-50 py-12 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">
            {error || 'No pricing plans available for Tally On AWS'}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  } 
 return (
    <div className="min-h-[750px] bg-gray-50 py-12">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Tally on AWS Pricing</h2>
          <p className="text-gray-600 text-lg">Choose the perfect plan for your business needs</p>
        </div>

        {/* Pricing Cards */}
        <div className="flex flex-wrap justify-center gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <div
              key={index}
              className={`relative w-full max-w-sm rounded-xl p-6 transition-all duration-300 hover:shadow-xl transform hover:-translate-y-1 ${
                plan.popular
                  ? 'bg-white border-2 border-blue-500 shadow-lg scale-105'
                  : 'bg-white border border-gray-200 shadow-sm'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 z-10">
                  <span className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 rounded-full font-semibold text-sm shadow-lg">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <div className="flex items-baseline justify-center gap-1 mb-3">
                  <span className="text-3xl font-bold text-gray-900">{plan.price}</span>
                  {plan.price !== 'Contact Us' && <span className="text-gray-600">/{plan.period}</span>}
                </div>
                {plan.yearlyPrice && (
                  <div className="text-center mb-2">
                    <p className="text-sm text-gray-600">
                      Yearly: <span className="font-semibold text-green-600">{plan.yearlyPrice}</span>
                      <span className="text-xs text-green-600 ml-1">(Save 17%)</span>
                    </p>
                  </div>
                )}
                <p className="text-gray-600 text-sm">{plan.description}</p>
              </div>

              <ul className="space-y-3 mb-6">
                {plan.features.map((feature: string, featureIndex: number) => (
                  <li key={featureIndex} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-green-600 text-sm">✓</span>
                    </div>
                    <span className="text-gray-700 text-sm">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                className={`w-full py-3 px-6 rounded-lg font-semibold transition-all duration-300 transform hover:scale-105 ${
                  plan.popular
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-lg'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-800 hover:shadow-md'
                }`}
                onClick={() => {
                  setSelectedService(plan.service);
                  setShowPaymentModal(true);
                }}
              >
                Get Started
              </button>
            </div>
          ))}
        </div>

        {/* Additional Info */}
        <div className="text-center mt-8">
          <p className="text-gray-600 text-sm">
            All plans include AWS infrastructure, automatic updates, and 24/7 monitoring.
            <span className="text-blue-600 font-semibold"> Annual plans save up to 20%!</span>
          </p>
        </div>
      </div>

      {/* Payment Modal */}
      {selectedService && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false);
            setSelectedService(null);
          }}
          service={selectedService}
        />
      )}
    </div>
  );
}