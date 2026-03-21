
import React from 'react';
import { ContractData, ClientData } from '../types';
import { formatCurrency, calculateDuration } from '../utils';
import { MapPin, Calendar, Clock, Banknote, FileText, ExternalLink, Tag, Network, CheckCircle2, Receipt } from 'lucide-react';

interface SummaryCardProps {
  data: ContractData;
  client?: ClientData;
  showPriceDetail?: boolean;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({ data, client, showPriceDetail = true }) => {
  const duration = calculateDuration(data.startTime, data.endTime);
  const hourlyRate = data.hourlyRate || (duration > 0 ? Math.round(data.totalPrice / duration) : 0);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="bg-slate-800 text-white px-6 py-4">
        <h3 className="font-bold text-lg">{data.venueName}</h3>
        <p className="text-slate-300 text-sm">租借合約詳情</p>
      </div>
      <div className="p-6 space-y-4">
        <div className="flex items-start space-x-3">
          <Calendar className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <span className="block text-xs text-slate-500 uppercase tracking-wider">日期</span>
            <span className="font-medium text-slate-900">{data.date}</span>
          </div>
        </div>

        <div className="flex items-start space-x-3">
          <Clock className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <span className="block text-xs text-slate-500 uppercase tracking-wider">時間 / 時數</span>
            <span className="font-medium text-slate-900">
              {data.startTime} - {data.endTime}
            </span>
            <span className="ml-2 text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
              {duration} 小時
            </span>
          </div>
        </div>

        <div className="flex items-start space-x-3">
          <Network className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <span className="block text-xs text-slate-500 uppercase tracking-wider">網別</span>
            <span className="font-medium text-slate-900">{data.netHeight}</span>
          </div>
        </div>

        <div className="flex items-start space-x-3">
          <MapPin className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <span className="block text-xs text-slate-500 uppercase tracking-wider">地點</span>
            <a 
              href={data.location}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-600 hover:text-blue-800 hover:underline flex items-center group"
            >
              點我查看球館地點
              <ExternalLink className="w-3 h-3 ml-1 group-hover:translate-x-0.5 transition-transform" />
            </a>
          </div>
        </div>

        {data.notes && (
          <div className="flex items-start space-x-3">
            <FileText className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <span className="block text-xs text-slate-500 uppercase tracking-wider">備註 / 設施</span>
              <span className="text-slate-700 text-sm whitespace-pre-wrap">{data.notes}</span>
            </div>
          </div>
        )}

        {/* Receipt Information Display */}
        {client?.needsReceipt && (
          <div className="flex items-start space-x-3 bg-slate-50 p-2 rounded -ml-2">
            <Receipt className="w-5 h-5 text-blue-600 mt-0.5 ml-2" />
            <div>
              <span className="block text-xs text-slate-500 uppercase tracking-wider">收據資訊</span>
              <span className="font-medium text-slate-900 block">統編: {client.taxId}</span>
              <span className="font-medium text-slate-900 block">抬頭: {client.companyTitle}</span>
            </div>
          </div>
        )}

        {showPriceDetail && (
          <div className="mt-6 pt-6 border-t border-slate-100 bg-slate-50 -mx-6 px-6 pb-2">
            <div className="space-y-2 mb-4">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">費用計算</p>
              
              <div className="flex justify-between text-sm text-slate-600">
                <span>場地費率</span>
                <span>{formatCurrency(hourlyRate)} / hr</span>
              </div>
              <div className="flex justify-between text-sm text-slate-600">
                <span>租借時數</span>
                <span>x {duration} hr</span>
              </div>
              {data.discountNote && (
                <div className="flex justify-between text-sm text-blue-600 bg-blue-50 p-2 rounded">
                  <span className="flex items-center"><Tag size={14} className="mr-1"/> 優惠說明</span>
                  <span>{data.discountNote}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <div className="flex items-center space-x-2">
                <Banknote className="w-5 h-5 text-green-600" />
                <span className="font-bold text-slate-700">總報價金額</span>
              </div>
              <span className="text-2xl font-bold text-green-700">{formatCurrency(data.totalPrice)}</span>
            </div>
          </div>
        )}

        {/* Payment Report Stamp */}
        {client?.paymentAccountSuffix && (
           <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-3 flex items-start space-x-3 animate-fade-in">
             <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
             <div className="text-sm">
                <p className="font-bold text-green-800">已回報匯款資訊</p>
                <div className="text-green-700 mt-1 space-y-0.5">
                   <p>填寫日期: {client.paymentReportedDate}</p>
                   <p>帳號末五碼: {client.paymentAccountSuffix}</p>
                   <p>匯款金額: {formatCurrency(Number(client.paymentReportedAmount) || 0)}</p>
                </div>
             </div>
           </div>
        )}
      </div>
    </div>
  );
};