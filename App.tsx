import React, { useEffect, useState } from 'react';
import { decodeDocId, handleFirestoreError, OperationType } from './utils';
import { FullContractState, AppStep, ContractData } from './types';
import { AdminDashboard } from './views/AdminDashboard';
import { ClientReview } from './views/ClientReview';
import { PaymentInstruction } from './views/PaymentInstruction';
import { Loader2, AlertCircle } from 'lucide-react';
import { db } from './firebase';
import { doc, onSnapshot } from 'firebase/firestore';

const App: React.FC = () => {
  const [state, setState] = useState<FullContractState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    const handleHashChange = async () => {
      const hash = window.location.hash;
      if (hash && hash.length > 1) {
        const docId = decodeDocId(hash);
        if (docId) {
          setLoading(true);
          setError(null);
          
          const docRef = doc(db, 'contracts', docId);
          unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
              const data = docSnap.data() as ContractData;
              // Determine step based on status
              let step = AppStep.REVIEW;
              if (data.status === 'confirmed') step = AppStep.PAYMENT;
              if (data.status === 'paid') step = AppStep.COMPLETED;

              setState({
                contract: { ...data, docId: docSnap.id },
                client: data.client,
                step
              });
            } else {
              setError('找不到該合約，請確認連結是否正確。');
              setState(null);
            }
            setLoading(false);
          }, (err) => {
            handleFirestoreError(err, OperationType.GET, `contracts/${docId}`);
            setError('讀取合約發生錯誤，請稍後再試。');
            setLoading(false);
          });
        } else {
          setState(null);
          setLoading(false);
        }
      } else {
        setState(null);
        setLoading(false);
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      if (unsubscribe) unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-400 space-y-4">
        <Loader2 className="animate-spin w-10 h-10 text-blue-500" />
        <p className="text-sm font-medium">正在讀取合約資訊...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center space-y-4">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center">
          <AlertCircle size={32} />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-slate-800">讀取失敗</h2>
          <p className="text-slate-500">{error}</p>
        </div>
        <button 
          onClick={() => window.location.hash = ''}
          className="bg-slate-800 text-white px-6 py-2 rounded-lg font-medium"
        >
          返回首頁
        </button>
      </div>
    );
  }

  if (!state) {
    return <AdminDashboard />;
  }

  switch (state.step) {
    case AppStep.REVIEW:
      return (
        <ClientReview 
          contract={state.contract} 
        />
      );

    case AppStep.PAYMENT:
    case AppStep.COMPLETED:
      return <PaymentInstruction state={state} />;

    default:
      return <AdminDashboard />;
  }
};

export default App;
