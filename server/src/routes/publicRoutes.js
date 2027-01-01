import { Router } from 'express';
import {
  getHealth,
  getPublicCampaignConfig,
  verifyWhatsAppWebhook,
  handleWhatsAppWebhook,
  submitContactInquiry,
} from '../controllers/publicController.js';
import { registerLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/health', getHealth);
router.get('/campaign', getPublicCampaignConfig);
router.post('/public/contact', registerLimiter, submitContactInquiry);
router.get('/webhooks/whatsapp', verifyWhatsAppWebhook);
router.post('/webhooks/whatsapp', handleWhatsAppWebhook);

export default router;
