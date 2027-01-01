const STYLES = {
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  VALID: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REDEEMED: 'bg-caramel-300/30 text-espresso-800 border-caramel-400/50',
  EXPIRED: 'bg-rose-50 text-rose-800 border-rose-200',
  CANCELLED: 'bg-stone-100 text-stone-700 border-stone-300',
  NO_DISCOUNT: 'bg-cream-200 text-espresso-700 border-cream-300',
  PENDING_SPIN: 'bg-amber-50 text-amber-800 border-amber-200',
  SYNCED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  FAILED: 'bg-rose-50 text-rose-800 border-rose-200',
  NOT_CONFIGURED: 'bg-stone-100 text-stone-700 border-stone-300',
  SENT: 'bg-sky-50 text-sky-800 border-sky-200',
  DELIVERED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  READ: 'bg-teal-50 text-teal-800 border-teal-200',
  NO_CONSENT: 'bg-stone-100 text-stone-600 border-stone-200',
  NOT_APPLICABLE: 'bg-stone-100 text-stone-500 border-stone-200',
};

const LABELS = {
  ACTIVE: 'Active',
  VALID: 'Valid',
  REDEEMED: 'Redeemed',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
  NO_DISCOUNT: '0% (No Offer)',
  PENDING_SPIN: 'Unspun',
  SYNCED: 'Synced',
  PENDING: 'Pending',
  FAILED: 'Failed',
  NOT_CONFIGURED: 'Dev Mode (Unconfigured)',
  SENT: 'Sent',
  DELIVERED: 'Delivered',
  READ: 'Read',
  NO_CONSENT: 'No Opt-In',
  NOT_APPLICABLE: 'N/A',
};

export function StatusBadge({ status }) {
  const key = status || 'PENDING';
  const style = STYLES[key] || 'bg-cream-200 text-espresso-700 border-cream-300';
  const label = LABELS[key] || key;

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${style}`}>
      {label}
    </span>
  );
}
