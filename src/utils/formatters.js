/**
 * Utility functions for mapping and formatting data
 */

export const mapDBToState = (r) => ({
  id: r.id,
  hn: r.hn,
  an: r.an || '',
  fullName: r.full_name,
  age: r.age,
  room: r.room,
  stayDays: r.stay_days,
  checkDate: r.check_date,
  admitDate: r.admit_date,
  paymentType: r.payment_type,
  recordType: r.record_type,
  totalAmount: r.total_amount,
  deposit: r.deposit,
  balance: r.balance,
  notifyCount: r.notify_count,
  note: r.note,
  recordedBy: r.recorded_by,
  isAcknowledged: r.is_acknowledged || false,
  isClosed: r.is_closed || false
});

export const mapStateToDB = (formData, session) => ({
  hn: formData.hn,
  an: formData.an || '',
  full_name: formData.fullName,
  age: formData.age,
  room: formData.room,
  stay_days: formData.stayDays,
  check_date: formData.checkDate,
  admit_date: formData.admitDate || null,
  payment_type: formData.paymentType,
  record_type: formData.recordType,
  total_amount: parseFloat(formData.totalAmount) || 0,
  deposit: parseFloat(formData.deposit) || 0,
  balance: parseFloat(formData.balance) || 0,
  notify_count: formData.notifyCount,
  note: formData.note,
  recorded_by: formData.recordedBy || session?.user?.user_metadata?.display_name || session?.user?.email?.split('@')[0] || 'User',
  is_acknowledged: formData.isAcknowledged || false,
  is_closed: formData.isClosed || false
});

/**
 * Calculate stay days (จำนวนวันนอน)
 * - Calculates from admitDate up to checkDate (วันที่ Admit ถึง วันที่เช็คยอด/ลงบันทึก)
 * - If checkDate is available, calculates checkDate - admitDate.
 */
export const calculateStayDays = (admitDate, checkDate) => {
  if (!admitDate) return 0;
  const admit = new Date(admitDate);
  admit.setHours(0, 0, 0, 0);

  const endDate = checkDate ? new Date(checkDate) : new Date();
  endDate.setHours(0, 0, 0, 0);

  const diffTime = endDate - admit;
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  return diffDays >= 0 ? diffDays : 0;
};
