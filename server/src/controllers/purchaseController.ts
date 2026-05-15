import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { ApiResponse } from '../utils/apiResponse';
import { ApiError } from '../utils/apiError';
import { asyncHandler } from '../utils/asyncHandler';

// Create a purchase (dummy payment)
export const createPurchase = asyncHandler(async (req: Request, res: Response) => {
  console.log('Purchase request received:', req.body);
  console.log('User from request:', (req as any).user);
  
  const userId = (req as any).user?.id;
  const { serviceId, serviceType, amount, paymentMethod, billingCycle } = req.body;

  if (!userId) {
    console.log('User not authenticated');
    throw new ApiError(401, 'User not authenticated');
  }

  console.log('Extracted values:', { serviceId, serviceType, amount, paymentMethod, billingCycle });

  // Validate required fields
  if (!serviceId) {
    console.log('Missing serviceId');
    throw new ApiError(400, 'Service ID is required');
  }
  
  if (!serviceType) {
    console.log('Missing serviceType');
    throw new ApiError(400, 'Service type is required');
  }
  
  if (!amount) {
    console.log('Missing amount');
    throw new ApiError(400, 'Amount is required');
  }

  // Validate amount is a valid number
  const numericAmount = parseFloat(amount);
  if (isNaN(numericAmount) || numericAmount <= 0) {
    console.log('Invalid amount:', amount);
    throw new ApiError(400, 'Amount must be a positive number');
  }

  // Map frontend service types to database enum values
  let dbServiceType: 'CLOUD' | 'SERVER';
  if (serviceType === 'VPS' || serviceType === 'DEDICATED') {
    dbServiceType = 'SERVER';
  } else if (serviceType === 'CLOUD') {
    dbServiceType = 'CLOUD';
  } else {
    dbServiceType = 'CLOUD'; // Default fallback
  }

  // Get service details to check if it's a one-time fee
  const serviceIdNum = parseInt(serviceId.toString());
  if (isNaN(serviceIdNum)) {
    console.log('Invalid serviceId format:', serviceId);
    throw new ApiError(400, 'Service ID must be a valid number');
  }
  
  console.log('Looking for service with ID:', serviceId, 'parsed as:', serviceIdNum);
  
  const service = await prisma.service.findUnique({
    where: { id: serviceIdNum },
    include: {
      categoryType: true
    }
  });

  console.log('Found service:', service);

  if (!service) {
    console.log('Service not found with ID:', serviceId);
    throw new ApiError(404, 'Service not found');
  }

  // Calculate expiration date based on billing cycle and service type
  let expiresAt: Date | null = null;
  
  // Check if it's a Tally Prime Application with one-time fee
  const isTallyPrimeOneTime = service?.categoryType?.name === 'Tally Prime Application' && 
                              service?.oneTimeFee && 
                              !service?.monthlyPrice && 
                              !service?.yearlyPrice;

  if (!isTallyPrimeOneTime) {
    // Only set expiration for subscription-based services
    expiresAt = new Date();
    console.log('Billing cycle received:', billingCycle);
    if (billingCycle === 'yearly') {
      expiresAt.setDate(expiresAt.getDate() + 365); // 365 days for yearly
      console.log('Setting yearly expiration:', expiresAt);
    } else {
      expiresAt.setDate(expiresAt.getDate() + 31); // 31 days for monthly
      console.log('Setting monthly expiration:', expiresAt);
    }
  } else {
    console.log('One-time fee service - no expiration date set');
  }

  // Create purchase record
  const purchase = await prisma.purchase.create({
    data: {
      userId,
      serviceId: serviceId.toString(),
      serviceType: dbServiceType,
      amount: numericAmount,
      paymentMethod: paymentMethod || 'dummy',
      paymentStatus: 'COMPLETED',
      transactionId: `TXN${Date.now()}${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      expiresAt: expiresAt, // Will be null for one-time fee services
      planType: isTallyPrimeOneTime ? 'MONTHLY' : (billingCycle === 'yearly' ? 'YEARLY' : 'MONTHLY')
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstname: true,
          companyName: true,
          address: true,
          gstNumber: true,
        }
      }
    }
  });

  res.status(201).json(new ApiResponse(201, purchase, 'Purchase completed successfully'));
});

// Get user purchases
export const getUserPurchases = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;

  if (!userId) {
    throw new ApiError(401, 'User not authenticated');
  }

  const purchases = await prisma.purchase.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          email: true,
          firstname: true,
        }
      }
    }
  });

  res.status(200).json(new ApiResponse(200, purchases, 'Purchases retrieved successfully'));
});

