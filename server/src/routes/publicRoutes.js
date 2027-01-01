import { Router } from 'express';
import {
  getHealth,
  getPublicCampaignConfig,
  verifyWhatsAppWebhook,
  handleWhatsAppWebhook,
} from '../controllers/publicController.js';

const router = Router();

router.get('/health', getHealth);
router.get('/campaign', getPublicCampaignConfig);
router.get('/webhooks/whatsapp', verifyWhatsAppWebhook);
router.post('/webhooks/whatsapp', handleWhatsAppWebhook);

export default router;
