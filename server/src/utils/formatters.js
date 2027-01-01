const IST_TIMEZONE = 'Asia/Kolkata';

export function formatISTDate(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function formatISTTime(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(d);
}

export function formatDisplayDate(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function formatISODateOnly(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function maskMobile(mobile) {
  if (!mobile || mobile.length < 4) return '****';
  return `******${mobile.slice(-4)}`;
}

// Neutralize CSV formula injection (Excel / Google Sheets)
export function csvEscape(value) {
  const str = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function serializePublicCustomer(doc) {
  return {
    customerId: doc.customerId,
    fullName: doc.fullName,
    mobileNumber: doc.mobileNumber,
    mobileMasked: maskMobile(doc.mobileNumber),
    dateOfBirth: formatISODateOnly(doc.dateOfBirth),
    whatsappConsent: doc.whatsappConsent,
    hasSpun: doc.hasSpun,
    spunAt: doc.spunAt,
    winningDiscount: doc.winningDiscount,
    couponCode: doc.couponCode,
    couponStatus: doc.couponStatus,
    couponExpiry: doc.couponExpiry,
    couponExpiryFormatted: formatDisplayDate(doc.couponExpiry),
    minPurchaseAmount: doc.minPurchaseSnapshot,
    redemptionRules: doc.redemptionRulesSnapshot,
    redeemedAt: doc.redeemedAt,
    whatsappStatus: doc.whatsappStatus,
    createdAt: doc.createdAt,
  };
}
