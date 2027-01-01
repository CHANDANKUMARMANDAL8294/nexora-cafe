import rateLimit from 'express-rate-limit';

const jsonMessage = (message) => ({ success: false, message });

export const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: jsonMessage('Too many requests from this device. Please wait a moment and try again.'),
});

export const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: jsonMessage('Too many registration attempts. Please try again in a few minutes.'),
});

export const recoverLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: jsonMessage('Too many lookup attempts. Please try again later.'),
});

export const spinLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: jsonMessage('Too many spin requests. Please wait a moment.'),
});

export const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: jsonMessage('Too many login attempts. Please wait 15 minutes before trying again.'),
});

export const couponVerifyLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 80,
  standardHeaders: true,
  legacyHeaders: false,
  message: jsonMessage('Too many coupon verification requests. Please slow down.'),
});
