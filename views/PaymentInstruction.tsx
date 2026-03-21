
import React, { useState } from 'react';
import { FullContractState, BANK_INFO } from '../types';
import { calculateDeposit, formatCurrency, copyToClipboard, generateGoogleCalendarLink, handleFirestoreError, OperationType } from '../utils';
import { Layout } from '../components/Layout';
import { SummaryCard } from '../components/SummaryCard';
import { Copy, CalendarPlus, Check, Banknote, Send, CheckCheck, Printer, ArrowDown, MessageCircle, Share2, AlertCircle } from 'lucide-react';
import { Input } from '../components/Input';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';

interface Props {
  state: FullContractState;
}

export const PaymentInstruction: React.FC<Props> = ({ state }) => {
  const [copied, setCopied] = useState(false);
  const [reportLast5, setReportLast5] = useState('');
  const [reportAmount, setReportAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { contract, client } = state;
  const deposit = calculateDeposit(contract.totalPrice);

  const handleCopy = async () => {
    const success = await copyToClipboard(BANK_INFO.accountNumber);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleReportUpdate = async () => {
    if (!reportLast5 || !reportAmount) {
      alert("請填寫末五碼與金額");
      return;
    }
    if (!contract.docId) return;

    setIsSubmitting(true);
    try {
      const updatedClient = {
        ...client!,
        paymentAccountSuffix: reportLast5,
        paymentReportedAmount: reportAmount,
        paymentReportedDate: new Date().toISOString().split('T')[0]
      };

      const docRef = doc(db, 'contracts', contract.docId);
      await updateDoc(docRef, {
        client: updatedClient,
        status: 'paid'
      }).catch(err => handleFirestoreError(err, OperationType.UPDATE, `contracts/${contract.docId}`));

      // Smooth scroll to bottom
      setTimeout(() => {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      }, 100);
    } catch (error) {
      console.error('Report error:', error);
      alert('回報失敗，請稍後再試。');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSubmitted = contract.status === 'paid';
  const displayedClient = client;

  const handleCompleteReservation = () => {
    if (!displayedClient) return;

    const adminCalendarLink = generateGoogleCalendarLink(contract, displayedClient);

    let receiptInfo = "";
    if (displayedClient.needsReceipt) {
      receiptInfo = `\n\n--- 發票/收據需求 ---\n需開立收據: 是\n統一編號: ${displayedClient.taxId}\n抬頭: ${displayedClient.companyTitle}`;
    }

    const subject = `系統預約包場匯款通知_${displayedClient.name}_${contract.date}`;
    const body = `
系統預約通知：

承租人: ${displayedClient.name}
電話: ${displayedClient.phone}
租借日期: ${contract.date} (${contract.startTime}-${contract.endTime})
場館: ${contract.venueName}
網別: ${contract.netHeight}
${receiptInfo}

--- 匯款回報 ---
匯款日期: ${displayedClient.paymentReportedDate}
帳號末五碼: ${displayedClient.paymentAccountSuffix}
匯款金額: ${formatCurrency(Number(displayedClient.paymentReportedAmount) || 0)}

--- 管理員操作 ---
點擊下方連結將此預約加入您的 Google 行事曆(包含匯款註記)：
${adminCalendarLink}
    `.trim();

    return { subject, body };
  };

  const sendEmail = () => {
    const { subject, body } = handleCompleteReservation() || { subject: '', body: '' };
    if (!subject) return;
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const sendLine = () => {
    const { body } = handleCompleteReservation() || { body: '' };
    if (!body) return;
    const lineUrl = `https://line.me/R/msg/text/?${encodeURIComponent(body)}`;
    window.open(lineUrl, '_blank');
  };

  const copyReport = async () => {
    const { body } = handleCompleteReservation() || { body: '' };
    if (!body) return;
    const success = await copyToClipboard(body);
    if (success) {
      alert("回報資訊已複製！您可以貼上至 LINE 或其他通訊軟體傳送給管理員。");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Client's calendar link (simple version)
  const clientGoogleCalLink = generateGoogleCalendarLink(contract);

  return (
    <Layout title={isSubmitted ? "預約完成" : "合約已成立！請繳付訂金"} subtitle={isSubmitted ? "您的匯款資訊已更新於合約" : "請依照下方資訊完成匯款以保留場地"} icon={isSubmitted ? CheckCheck : Banknote}>
      
      {/* 1. Deposit Alert (Only show if not submitted to keep view clean, or keep it?) Let's keep it but simplified if submitted */}
      {!isSubmitted && (
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-lg print:border-none print:bg-white print:p-0">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-blue-700 font-medium print:text-black">應付訂金 (30%)</p>
              <p className="text-3xl font-bold text-blue-800 print:text-black">{formatCurrency(deposit)}</p>
            </div>
            <div className="text-right">
               <p className="text-xs text-slate-500">總金額</p>
               <p className="text-sm text-slate-600 font-medium line-through decoration-slate-400">{formatCurrency(contract.totalPrice)}</p>
            </div>
          </div>
        </div>
      )}

      {/* 2. Bank Info Card */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden print:border print:mb-4">
        <div className="p-6 space-y-5">
            <h3 className="font-semibold text-slate-800 flex items-center">
                <span className="w-2 h-2 bg-blue-500 rounded-full mr-2 print:hidden"></span>
                匯款資訊
            </h3>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                    <span className="block text-slate-500 mb-1">銀行代碼</span>
                    <span className="font-medium text-slate-900">{BANK_INFO.bankName} ({BANK_INFO.bankCode})</span>
                </div>
                <div>
                    <span className="block text-slate-500 mb-1">戶名</span>
                    <span className="font-medium text-slate-900">{BANK_INFO.accountName}</span>
                </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 flex items-center justify-between print:bg-white print:border-black">
                <div>
                    <span className="block text-xs text-slate-500 mb-1">匯款帳號</span>
                    <span className="font-mono text-lg font-bold text-slate-800 tracking-wider">
                        {BANK_INFO.accountNumber}
                    </span>
                </div>
                <button 
                    onClick={handleCopy}
                    className={`p-2 rounded-lg transition-all print:hidden ${
                        copied ? 'bg-green-100 text-green-700' : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                >
                    {copied ? <Check size={20} /> : <Copy size={20} />}
                </button>
            </div>
        </div>
      </div>

      {/* 3. Input Reporting Section (Hidden after submission) */}
      {!isSubmitted && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4 animate-fade-in">
           <h3 className="font-semibold text-slate-800 border-b pb-2">回報匯款資訊</h3>
           <p className="text-sm text-slate-500">請完成匯款後，輸入下方資訊以更新契約狀態。</p>
           
           <div className="grid grid-cols-2 gap-4">
             <Input 
                label="帳號末五碼" 
                placeholder="12345" 
                value={reportLast5} 
                onChange={e => setReportLast5(e.target.value)} 
             />
             <Input 
                label="匯款金額" 
                type="number"
                placeholder={deposit.toString()}
                value={reportAmount} 
                onChange={e => setReportAmount(e.target.value)} 
             />
           </div>
           
           <button 
              onClick={handleReportUpdate}
              disabled={isSubmitting}
              className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3 px-6 rounded-xl shadow-md flex items-center justify-center space-x-2 transition-colors mt-2 disabled:opacity-50"
           >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <ArrowDown size={18} />
                  <span>更新契約並預覽</span>
                </>
              )}
           </button>
        </div>
      )}

      {/* 4. Updated Contract Preview (Always Visible, updates after submission) */}
      <div className={isSubmitted ? "animate-fade-in" : ""}>
         <SummaryCard data={contract} client={displayedClient} />
      </div>

      {/* 5. Final Actions (Only visible after submission) */}
      {isSubmitted && (
        <div className="space-y-6 pt-2 animate-fade-in">
           <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-green-100 text-green-600 rounded-full mb-2">
                <CheckCheck size={28} />
              </div>
              <h3 className="text-xl font-bold text-slate-800">匯款資訊已回報</h3>
              <p className="text-slate-600 text-sm">
                確認收到您的匯款後即為包場完成。<br/>
                <span className="font-bold text-blue-600">請務必點擊下方按鈕</span>，將資訊傳送給管理員。
              </p>
           </div>

            <div className="grid grid-cols-1 gap-3">
                <button 
                    onClick={sendLine}
                    className="w-full bg-[#00B900] hover:bg-[#00a000] text-white font-bold py-4 px-6 rounded-xl shadow-lg flex items-center justify-center space-x-3 transition-transform active:scale-[0.98] ring-4 ring-[#00B900]/20"
                >
                    <MessageCircle size={24} />
                    <span className="text-lg">透過 LINE 傳送回報 (推薦)</span>
                </button>

                <div className="grid grid-cols-2 gap-3">
                    <button 
                        onClick={sendEmail}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl shadow-md flex items-center justify-center space-x-2 transition-colors"
                    >
                        <Send size={18} />
                        <span>Email 回報</span>
                    </button>
                    <button 
                        onClick={copyReport}
                        className="bg-slate-700 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl shadow-md flex items-center justify-center space-x-2 transition-colors"
                    >
                        <Share2 size={18} />
                        <span>複製文字</span>
                    </button>
                </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start space-x-3">
              <AlertCircle size={18} className="text-amber-500 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-800">
                <b>小提醒：</b>如果您無法使用 LINE 或 Email，也可以將此頁面<b>截圖</b>傳送給管理員，或點擊「複製文字」手動貼上。
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 print:hidden">
                <a 
                    href={clientGoogleCalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold py-3 px-4 rounded-xl flex items-center justify-center space-x-2 transition-colors"
                >
                    <CalendarPlus size={18} />
                    <span>加入行事曆</span>
                </a>
                <button
                    onClick={handlePrint}
                    className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold py-3 px-4 rounded-xl flex items-center justify-center space-x-2 transition-colors"
                >
                    <Printer size={18} />
                    <span>列印契約書</span>
                </button>
            </div>
        </div>
      )}

    </Layout>
  );
};