import Issue from '../models/Issue.js';

export async function generateNextTicketCode() {
  const year = new Date().getFullYear();
  const prefix = `CL-${year}-`;

  const latest = await Issue.findOne({ ticketCode: { $regex: `^${prefix}` } })
    .sort({ ticketCode: -1 })
    .select('ticketCode')
    .lean();

  let nextSeq = 1;
  if (latest?.ticketCode) {
    const parts = latest.ticketCode.split('-');
    const lastNum = Number.parseInt(parts[2], 10);
    if (Number.isFinite(lastNum)) {
      nextSeq = lastNum + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}
