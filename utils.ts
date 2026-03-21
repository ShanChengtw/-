
import { ContractData, FullContractState, ClientData } from './types';
import { auth } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email || undefined,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Encodes the contract state into a URL-safe Base64 string.
 * In a production app, we might use LZ-String for better compression.
 */
export const encodeState = (state: Partial<FullContractState>): string => {
  try {
    const json = JSON.stringify(state);
    return btoa(encodeURIComponent(json));
  } catch (e) {
    console.error("Failed to encode state", e);
    return "";
  }
};

/**
 * Decodes the state from the URL hash string.
 */
export const decodeState = (hash: string): Partial<FullContractState> | null => {
  try {
    const cleanHash = hash.replace('#', '');
    if (!cleanHash) return null;
    const json = decodeURIComponent(atob(cleanHash));
    return JSON.parse(json);
  } catch (e) {
    console.error("Failed to decode state", e);
    return null;
  }
};

export const formatCurrency = (amount: number): string => {
  return `NT$ ${amount.toLocaleString('zh-TW')}`;
};

export const calculateDeposit = (total: number): number => {
  return Math.round(total * 0.3);
};

/**
 * Calculates the duration in hours between two HH:MM strings.
 */
export const calculateDuration = (startTime: string, endTime: string): number => {
  if (!startTime || !endTime) return 0;
  
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  
  const startTotalMinutes = startH * 60 + startM;
  const endTotalMinutes = endH * 60 + endM;
  
  let diffMinutes = endTotalMinutes - startTotalMinutes;
  if (diffMinutes < 0) diffMinutes += 24 * 60; // Handle cross-midnight if needed, though usually same day
  
  return parseFloat((diffMinutes / 60).toFixed(1));
};

export const generateGoogleCalendarLink = (contract: ContractData, client?: ClientData): string => {
  // Format: YYYYMMDDTHHmmssZ
  const formatDate = (dateStr: string, timeStr: string) => {
    const d = new Date(`${dateStr}T${timeStr}`);
    return d.toISOString().replace(/-|:|\.\d\d\d/g, "");
  };

  const start = formatDate(contract.date, contract.startTime);
  const end = formatDate(contract.date, contract.endTime);
  
  // Logic for Title: 待查帳-包場客戶姓名+網別+尾款金額
  let title = `[租借] ${contract.venueName}`;
  let description = `場地租借: ${contract.venueName}\n網別: ${contract.netHeight}\n備註: ${contract.notes}`;

  if (client && client.paymentReportedAmount) {
    const reportedAmount = parseInt(client.paymentReportedAmount) || 0;
    // Assuming balance is Total - Reported (or typically Total - Deposit, but request said "Tail Amount")
    // Let's assume the title should reflect the remaining amount the client *needs to pay* or *has paid*?
    // Request says: "待查帳-包場客戶姓名+網別+尾款金額"
    // Usually "Wait for check" means checking the transfer. 
    // If they transferred the deposit, the "Tail Amount" (Balance) is Total - Deposit.
    
    // However, if the client enters the amount they transferred, that's usually the Deposit.
    // Let's interpret "尾款金額" as the REMAINING balance to be collected onsite.
    const balance = contract.totalPrice - reportedAmount; 
    
    title = `待查帳-${client.name}+${contract.netHeight}+尾款${balance}`;
    
    description += `\n\n--- 匯款回報 ---\n匯款日期: ${client.paymentReportedDate}\n末五碼: ${client.paymentAccountSuffix}\n匯款金額: ${client.paymentReportedAmount}\n承租人電話: ${client.phone}`;
  }

  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.append("action", "TEMPLATE");
  url.searchParams.append("text", title);
  url.searchParams.append("dates", `${start}/${end}`);
  url.searchParams.append("details", description);
  url.searchParams.append("location", contract.location);

  return url.toString();
};

export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error('Failed to copy: ', err);
    return false;
  }
};

/**
 * Encodes the contract state into a URL-safe Base64 string.
 * Used for fallback or sharing the docId.
 */
export const encodeDocId = (docId: string): string => {
  try {
    return btoa(encodeURIComponent(JSON.stringify({ docId })));
  } catch (e) {
    console.error("Failed to encode docId", e);
    return "";
  }
};

/**
 * Decodes the docId from the URL hash string.
 */
export const decodeDocId = (hash: string): string | null => {
  try {
    const cleanHash = hash.replace('#', '');
    if (!cleanHash) return null;
    const json = decodeURIComponent(atob(cleanHash));
    const data = JSON.parse(json);
    return data.docId || null;
  } catch (e) {
    console.error("Failed to decode docId", e);
    return null;
  }
};
