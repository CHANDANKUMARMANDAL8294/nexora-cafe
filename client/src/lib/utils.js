export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

export function formatShortDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function buildWhatsAppShareUrl(customer, cafePhone) {
  const discount = customer?.winningDiscount ?? 0;
  const code = customer?.couponCode || '';
  const expiry = customer?.couponExpiryFormatted || '';
  const text =
    discount > 0
      ? `Hello ${customer.fullName}! ☕\n\nI just won ${discount}% OFF at NEXORA CAFE! 🎉\nMy Coupon Code: ${code}\nValid until: ${expiry}\n\nYour Coffee, Your Luck, Your Reward!`
      : `I just spun the NEXORA CAFE loyalty wheel! ☕ Come visit NEXORA CAFE to try your luck!`;

  const phone = cafePhone ? String(cafePhone).replace(/\D/g, '') : '';
  return phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function getPublicRegisterUrl() {
  const envUrl = import.meta.env.VITE_PUBLIC_APP_URL;
  if (envUrl) return `${envUrl.replace(/\/+$/, '')}/register`;
  return `${window.location.origin}/register`;
}

export function validateIndianMobileClient(val) {
  const digits = String(val || '').replace(/\D/g, '');
  const normalized =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith('0')
      ? digits.slice(1)
      : digits;
  return /^[6-9]\d{9}$/.test(normalized) ? normalized : null;
}
