
export interface ContractData {
  docId?: string; // Firestore document ID
  venueName: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  totalPrice: number;
  hourlyRate?: number;
  discountNote?: string;
  notes: string;
  netHeight: string;
  adminName?: string;
  status: 'pending' | 'confirmed' | 'paid';
  createdAt?: string; // ISO string
  client?: ClientData;
}

export interface ClientData {
  name: string;
  phone: string;
  email: string;
  agreedAt: string; // ISO Date
  // Receipt Info
  needsReceipt?: boolean;
  taxId?: string;
  companyTitle?: string;
  // Payment Report Info
  paymentAccountSuffix?: string;
  paymentReportedAmount?: string;
  paymentReportedDate?: string;
}

// Combined state found in the URL during the final steps
export interface FullContractState {
  contract: ContractData;
  client?: ClientData;
  step: AppStep;
}

export enum AppStep {
  CREATE = 'create',
  REVIEW = 'review',
  PAYMENT = 'payment',
  COMPLETED = 'completed'
}

export const BANK_INFO = {
  bankName: "第一銀行",
  bankCode: "007",
  accountNumber: "29010027988",
  accountName: "VenueMatch Corp"
};