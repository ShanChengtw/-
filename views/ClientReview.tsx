
import React, { useState } from 'react';
import { ContractData, ClientData } from '../types';
import { SummaryCard } from '../components/SummaryCard';
import { Input } from '../components/Input';
import { Layout } from '../components/Layout';
import { handleFirestoreError, OperationType } from '../utils';
import { CheckCircle, ShieldCheck, Receipt } from 'lucide-react';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';

interface Props {
  contract: ContractData;
}

export const ClientReview: React.FC<Props> = ({ contract }) => {
  const [clientData, setClientData] = useState<ClientData>({
    name: '',
    phone: '',
    email: '',
    agreedAt: '',
    needsReceipt: false,
    taxId: '',
    companyTitle: ''
  });

  const [errors, setErrors] = useState<Partial<ClientData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const tempErrors: Partial<ClientData> = {};
    if (!clientData.name) tempErrors.name = '請輸入姓名';
    if (!clientData.phone) tempErrors.phone = '請輸入手機號碼';
    if (!clientData.email || !clientData.email.includes('@')) tempErrors.email = '請輸入有效的 Email';
    
    if (clientData.needsReceipt) {
      if (!clientData.taxId) tempErrors.taxId = '請輸入統一編號';
      if (!clientData.companyTitle) tempErrors.companyTitle = '請輸入抬頭';
    }

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (!contract.docId) return;

    setIsSubmitting(true);
    try {
      const finalClientData = {
        ...clientData,
        agreedAt: new Date().toISOString()
      };

      const docRef = doc(db, 'contracts', contract.docId);
      await updateDoc(docRef, {
        client: finalClientData,
        status: 'confirmed'
      }).catch(err => handleFirestoreError(err, OperationType.UPDATE, `contracts/${contract.docId}`));

    } catch (error) {
      console.error('Submission error:', error);
      alert('提交失敗，請檢查網路連線或稍後再試。');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout title="確認租借資訊" subtitle="請核對下方資訊無誤後，填寫聯絡資料" icon={ShieldCheck}>
      <SummaryCard data={contract} />

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="font-semibold text-lg text-slate-800 mb-4 flex items-center">
          <span className="bg-blue-100 text-blue-600 rounded-full w-6 h-6 flex items-center justify-center text-sm mr-2">1</span>
          承租人資料
        </h3>
        
        <div className="space-y-4">
          <Input 
            label="姓名 / 單位名稱" 
            placeholder="王小明" 
            value={clientData.name}
            onChange={(e) => setClientData({...clientData, name: e.target.value})}
            error={errors.name}
          />
          
          <Input 
            label="手機號碼" 
            placeholder="0912-345-678" 
            value={clientData.phone}
            onChange={(e) => setClientData({...clientData, phone: e.target.value})}
            error={errors.phone}
          />

          <Input 
            label="Email (接收合約與通知)" 
            type="email"
            placeholder="example@gmail.com" 
            value={clientData.email}
            onChange={(e) => setClientData({...clientData, email: e.target.value})}
            error={errors.email}
          />
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="font-semibold text-lg text-slate-800 mb-4 flex items-center">
          <span className="bg-blue-100 text-blue-600 rounded-full w-6 h-6 flex items-center justify-center text-sm mr-2">2</span>
          發票/收據需求
        </h3>

        <div className="space-y-4">
          <label className="flex items-center space-x-3 cursor-pointer p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
            <input 
              type="checkbox" 
              className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
              checked={clientData.needsReceipt}
              onChange={(e) => setClientData({...clientData, needsReceipt: e.target.checked})}
            />
            <div className="flex items-center text-slate-700 font-medium">
              <Receipt className="w-5 h-5 mr-2 text-slate-500" />
              需要開立收據
            </div>
          </label>

          {clientData.needsReceipt && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-2 animate-fade-in border-l-2 border-blue-100">
               <Input 
                label="統一編號" 
                placeholder="12345678" 
                value={clientData.taxId || ''}
                onChange={(e) => setClientData({...clientData, taxId: e.target.value})}
                error={errors.taxId}
              />
              <Input 
                label="抬頭" 
                placeholder="xx股份有限公司" 
                value={clientData.companyTitle || ''}
                onChange={(e) => setClientData({...clientData, companyTitle: e.target.value})}
                error={errors.companyTitle}
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col space-y-3">
        <button 
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-6 rounded-xl shadow-md transition-transform active:scale-[0.98] flex items-center justify-center space-x-2 disabled:opacity-50"
        >
          {isSubmitting ? (
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <>
              <span>確認並簽署合約</span>
              <CheckCircle size={20} />
            </>
          )}
        </button>
        <p className="text-center text-xs text-slate-400">
          點擊上方按鈕即代表您同意本場地之租借條款
        </p>
      </div>
    </Layout>
  );
};
