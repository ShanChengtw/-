
import React, { useState, useEffect } from 'react';
import { ContractData } from '../types';
import { Input, TextArea } from '../components/Input';
import { calculateDuration, formatCurrency, handleFirestoreError, OperationType, encodeDocId } from '../utils';
import { Layout } from '../components/Layout';
import { 
  ClipboardCheck, Link as LinkIcon, CheckCircle2, 
  ExternalLink, MapPin, Calculator, 
  PlayCircle, Network, LogIn, User, Search, 
  List, PlusCircle, Trash2, Calendar, Clock, 
  UserCircle, CreditCard, CheckCircle, ShieldCheck, Loader2,
  Edit, Save, X, AlertCircle
} from 'lucide-react';
import { auth, db } from '../firebase';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { collection, addDoc, serverTimestamp, getDocs, query, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';

const VENUES = [
  { name: 'Ace排球館', url: 'https://maps.app.goo.gl/Jzg4UWqeD2tUtwzd7' },
  { name: 'Playone排球館', url: 'https://maps.app.goo.gl/89Ebok3yFfgPhN7A8' },
  { name: 'Hibi日日排球館', url: 'https://maps.app.goo.gl/58mk5ZCPKV4kWdm79' },
  { name: '球魔方排球館', url: 'https://maps.app.goo.gl/eTS1Z5snT4CzzcR46' },
  { name: '飛翼排球館', url: 'https://maps.app.goo.gl/FcLTLx86xEcmL9DG8' },
  { name: '就醬瘋排球館', url: 'https://maps.app.goo.gl/ZJ9QcX3KXqHdhj9r7' },
];

const NET_HEIGHTS = [
  '男網 243cm',
  '女網 224cm',
  '混合網 235cm',
];

const DEFAULT_NOTES = `1.長期租借優先續租，請於結束日前一個月主動實施申請。
2.如使用場地時間，損壞館內設施致無法使用需依比例賠償。
3.館內提供球、飲水機、廁所、直播、跳箱等等訓練器材需直播請現場跟工作人員講
4.本契約須匯款且確認查帳後才成立，洽談期間會暫時關閉場次
如逾期未填寫契約或未匯款，將重新開放該場次供其他球友報名或包場。
5.球館僅供室內鞋進場，請自備排球室內鞋(Non marking)`;

type Tab = 'create' | 'list';

export const AdminDashboard: React.FC = () => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isAdminUser, setIsAdminUser] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('create');

  // --- Creation State ---
  const [formData, setFormData] = useState<ContractData>({
    venueName: VENUES[0].name,
    date: new Date().toISOString().split('T')[0],
    startTime: '18:00',
    endTime: '20:00',
    location: VENUES[0].url,
    totalPrice: 0,
    hourlyRate: 1600,
    notes: DEFAULT_NOTES,
    discountNote: '',
    netHeight: NET_HEIGHTS[0],
    status: 'pending'
  });

  const [rateType, setRateType] = useState<'hot' | 'cold'>('hot');
  const [specialPrice, setSpecialPrice] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);
  const [generatedLink, setGeneratedLink] = useState<string>('');
  const [generatedHash, setGeneratedHash] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);

  // --- List State ---
  const [contracts, setContracts] = useState<ContractData[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'paid'>('all');
  const [editingContract, setEditingContract] = useState<ContractData | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        // Simple client-side check for the primary admin email
        // In a real app, you might fetch a user profile from Firestore to check roles
        const isPrimaryAdmin = u.email === 'sandyyy870601@gmail.com';
        setIsAdminUser(isPrimaryAdmin);
      } else {
        setIsAdminUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Fetch contracts when switching to list tab
  useEffect(() => {
    if (activeTab === 'list' && user) {
      fetchContracts();
    }
  }, [activeTab, user]);

  const fetchContracts = async () => {
    setIsLoadingList(true);
    try {
      const q = query(collection(db, 'contracts'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(doc => ({
        ...doc.data(),
        docId: doc.id
      })) as ContractData[];
      setContracts(docs);
    } catch (error) {
      console.error('Fetch contracts error:', error);
      handleFirestoreError(error, OperationType.GET, 'contracts');
    } finally {
      setIsLoadingList(false);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!window.confirm('確定要刪除此合約嗎？此操作無法復原。')) return;
    
    try {
      await deleteDoc(doc(db, 'contracts', docId));
      setContracts(prev => prev.filter(c => c.docId !== docId));
    } catch (error) {
      console.error('Delete error:', error);
      handleFirestoreError(error, OperationType.DELETE, `contracts/${docId}`);
    }
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login failed:', error);
      alert('登入失敗，請稍後再試。');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleUpdateContract = async () => {
    if (!editingContract || !editingContract.docId) return;
    
    setIsUpdating(true);
    try {
      const docRef = doc(db, 'contracts', editingContract.docId);
      const { docId, ...updateData } = editingContract;
      await updateDoc(docRef, { ...updateData });
      
      setContracts(prev => prev.map(c => c.docId === docId ? editingContract : c));
      setEditingContract(null);
      alert('合約已更新');
    } catch (error) {
      console.error('Update error:', error);
      handleFirestoreError(error, OperationType.UPDATE, `contracts/${editingContract.docId}`);
    } finally {
      setIsUpdating(false);
    }
  };

  // Creation logic
  useEffect(() => {
    const hrs = calculateDuration(formData.startTime, formData.endTime);
    setDuration(hrs);

    let currentRate = 0;
    if (specialPrice && !isNaN(Number(specialPrice))) {
      currentRate = Number(specialPrice);
    } else {
      currentRate = rateType === 'hot' ? 1600 : 1000;
    }

    const total = Math.round(hrs * currentRate);

    setFormData(prev => ({
      ...prev,
      totalPrice: total,
      hourlyRate: currentRate
    }));
  }, [formData.startTime, formData.endTime, rateType, specialPrice]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleVenueChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedName = e.target.value;
    const venue = VENUES.find(v => v.name === selectedName);
    if (venue) {
      setFormData(prev => ({
        ...prev,
        venueName: venue.name,
        location: venue.url
      }));
    }
  };

  const handleNetHeightChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, netHeight: e.target.value }));
  };

  const handleGenerateLink = async () => {
    if (!user) return;
    try {
      if (!formData.venueName || !formData.location || formData.totalPrice <= 0) {
        alert('請確認時間與金額是否正確');
        return;
      }
      setIsSaving(true);
      const docRef = await addDoc(collection(db, 'contracts'), {
        ...formData,
        adminName: user.displayName || user.email,
        createdAt: serverTimestamp(),
        status: 'pending'
      }).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, 'contracts');
        return null;
      });

      if (!docRef) return;
      const hash = encodeDocId(docRef.id);
      if (!hash) throw new Error('Failed to encode contract state');

      const url = `${window.location.origin}${window.location.pathname}#${hash}`;
      setGeneratedHash(hash);
      setGeneratedLink(url);
    } catch (error) {
      console.error('Link generation error:', error);
      alert('產生連結時發生錯誤，請檢查權限或輸入內容。');
    } finally {
      setIsSaving(false);
    }
  };

  const copyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      alert('連結已複製！');
    } catch (err) {
      console.error('Copy failed', err);
    }
  };

  const filteredContracts = contracts.filter(c => {
    const query = searchQuery.toLowerCase();
    const clientName = c.client?.name?.toLowerCase() || '';
    const venue = c.venueName.toLowerCase();
    const date = c.date;
    
    const matchesSearch = clientName.includes(query) || venue.includes(query) || date.includes(query);
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  if (!user) {
    return (
      <Layout title="管理員登入" subtitle="請先登入以建立租借合約" icon={User}>
        <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 text-center space-y-6">
          <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
            <LogIn size={40} />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-800">歡迎回來</h2>
            <p className="text-slate-500">登入後即可開始建立並管理您的租借合約</p>
          </div>
          <button 
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-6 rounded-xl shadow-lg flex items-center justify-center space-x-2 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {isLoggingIn ? (
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <LogIn size={20} />
                <span>使用 Google 帳號登入</span>
              </>
            )}
          </button>
        </div>
      </Layout>
    );
  }

  if (user && isAdminUser === false) {
    return (
      <Layout title="存取被拒" subtitle="您沒有權限進入此頁面" icon={ShieldCheck}>
        <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 text-center space-y-6">
          <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
            <ShieldCheck size={40} />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-800">權限不足</h2>
            <p className="text-slate-500">此帳號 ({user.email}) 並非管理員帳號。</p>
            <p className="text-slate-400 text-sm">如果您是管理員，請切換至正確的帳號登入。</p>
          </div>
          <button 
            onClick={() => auth.signOut()}
            className="w-full bg-slate-600 hover:bg-slate-700 text-white font-bold py-3 px-6 rounded-xl transition-all"
          >
            登出並切換帳號
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="管理後台" subtitle={`管理員：${user.displayName || user.email}`} icon={ShieldCheck}>
      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-slate-100 p-1 rounded-xl mb-6">
        <button
          onClick={() => setActiveTab('create')}
          className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'create' 
              ? 'bg-white text-blue-600 shadow-sm' 
              : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200'
          }`}
        >
          <PlusCircle size={18} />
          <span>建立合約</span>
        </button>
        <button
          onClick={() => setActiveTab('list')}
          className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'list' 
              ? 'bg-white text-blue-600 shadow-sm' 
              : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200'
          }`}
        >
          <List size={18} />
          <span>合約管理</span>
        </button>
      </div>

      {activeTab === 'create' ? (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-6 animate-fade-in">
          {/* Section 1: Venue & Time */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-800 border-b pb-2">場地與時間</h2>
            <div className="w-full">
              <label className="block text-sm font-medium text-slate-700 mb-1">場館名稱</label>
              <select
                name="venueName"
                value={formData.venueName}
                onChange={handleVenueChange}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors"
              >
                {VENUES.map(v => (
                  <option key={v.name} value={v.name}>{v.name}</option>
                ))}
              </select>
            </div>
            <div className="w-full">
              <label className="block text-sm font-medium text-slate-700 mb-1">網別設定</label>
              <div className="relative">
                <Network className="absolute left-3 top-2.5 text-slate-400" size={18} />
                <select
                  name="netHeight"
                  value={formData.netHeight}
                  onChange={handleNetHeightChange}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors appearance-none"
                >
                  {NET_HEIGHTS.map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="w-full">
              <label className="block text-sm font-medium text-slate-700 mb-1">場館地址</label>
              <div className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between">
                <a 
                  href={formData.location}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center text-blue-600 hover:text-blue-800 hover:underline font-medium"
                >
                  <MapPin size={18} className="mr-2" />
                  點我查看球館地點
                  <ExternalLink size={14} className="ml-1" />
                </a>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="日期" type="date" name="date" value={formData.date} onChange={handleChange} />
              <div className="flex space-x-2">
                <Input label="開始時間" type="time" name="startTime" value={formData.startTime} onChange={handleChange} />
                <Input label="結束時間" type="time" name="endTime" value={formData.endTime} onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Section 2: Pricing Calculator */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-800 border-b pb-2 flex items-center">
              <Calculator className="w-5 h-5 mr-2 text-blue-600" />
              報價試算
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="w-full">
                <label className="block text-sm font-medium text-slate-700 mb-1">標準費率</label>
                <select
                  value={rateType}
                  onChange={(e) => {
                    setRateType(e.target.value as 'hot' | 'cold');
                    setSpecialPrice('');
                  }}
                  disabled={!!specialPrice}
                  className={`w-full px-4 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 transition-colors ${specialPrice ? 'opacity-50' : ''}`}
                >
                  <option value="hot">熱門時段 (NT$1600/hr)</option>
                  <option value="cold">冷門時段 (NT$1000/hr)</option>
                </select>
              </div>
              <div className="w-full">
                <label className="block text-sm font-medium text-slate-700 mb-1">特別報價 (Special Price)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400">NT$</span>
                  <input
                    type="number"
                    placeholder="輸入數字強制覆蓋費率"
                    value={specialPrice}
                    onChange={(e) => setSpecialPrice(e.target.value)}
                    className="w-full pl-12 pr-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
            {specialPrice && (
              <div className="w-full animate-fade-in">
                <Input label="優惠備註 (顯示於報價單)" placeholder="例如：壽星優惠、球隊互惠價..." name="discountNote" value={formData.discountNote || ''} onChange={handleChange} />
              </div>
            )}
            <div className="bg-slate-100 p-4 rounded-lg grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-xs text-slate-500 uppercase">總時數</p>
                <p className="font-bold text-slate-800 text-lg">{duration} hr</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase">目前費率</p>
                <p className="font-bold text-slate-800 text-lg">{formatCurrency(formData.hourlyRate || 0)}/hr</p>
              </div>
              <div className="col-span-2 md:col-span-2 bg-white rounded border border-slate-200 py-2">
                <p className="text-xs text-slate-500 uppercase">總報價金額</p>
                <p className="font-bold text-green-700 text-2xl">{formatCurrency(formData.totalPrice)}</p>
                <div className="text-xs text-slate-400 flex justify-center space-x-3 mt-1">
                  <span>訂金(30%): {formatCurrency(Math.round(formData.totalPrice * 0.3))}</span>
                  <span>尾款(70%): {formatCurrency(formData.totalPrice - Math.round(formData.totalPrice * 0.3))}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Notes */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-800 border-b pb-2">其他備註</h2>
            <TextArea label="場地規則與設備" name="notes" rows={6} value={formData.notes} onChange={handleChange} />
          </div>

          {/* Generate Button / Result */}
          {!generatedLink ? (
            <button 
              onClick={handleGenerateLink}
              disabled={isSaving}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition-colors flex items-center justify-center space-x-2 mt-4 shadow-md active:scale-[0.99] disabled:opacity-50"
            >
              {isSaving ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <LinkIcon size={20} />
                  <span>儲存並產生分享連結</span>
                </>
              )}
            </button>
          ) : (
            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg animate-fade-in">
              <div className="flex items-center space-x-2 text-green-800 mb-2">
                <CheckCircle2 size={20} />
                <span className="font-semibold">合約已儲存至資料庫</span>
              </div>
              <div className="flex flex-col space-y-3">
                <button 
                  onClick={() => window.location.hash = generatedHash}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 rounded-lg font-bold shadow-md flex items-center justify-center space-x-2 transition-transform active:scale-[0.98]"
                >
                  <PlayCircle size={20} />
                  <span>直接在此視窗預覽 (客戶視角)</span>
                </button>
                <div className="text-center text-xs text-slate-400 my-1">- 或 -</div>
                <div className="flex flex-col space-y-2 md:flex-row md:space-y-0 md:space-x-2">
                  <input readOnly value={generatedLink} className="flex-1 text-sm bg-white border border-green-300 rounded px-3 py-2 text-slate-600 focus:outline-none" />
                  <button onClick={() => copyLink(generatedLink)} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-medium flex items-center justify-center space-x-1 shrink-0">
                    <ClipboardCheck size={18} />
                    <span>複製</span>
                  </button>
                </div>
              </div>
              <button onClick={() => { setGeneratedLink(''); setGeneratedHash(''); }} className="mt-4 text-sm text-slate-500 hover:text-slate-700 underline block w-full text-center">修改內容並重新產生</button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-in">
          {/* Search & Filter Bar */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                placeholder="搜尋承租人、場館或日期..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-sm transition-all"
              />
            </div>
            <div className="flex bg-slate-100 p-1 rounded-xl shadow-sm border border-slate-200">
              {(['all', 'pending', 'confirmed', 'paid'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                    statusFilter === s 
                      ? 'bg-white text-blue-600 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {s === 'all' ? '全部' : s === 'pending' ? '待確認' : s === 'confirmed' ? '已確認' : '已付款'}
                </button>
              ))}
            </div>
          </div>

          {/* Contract List */}
          <div className="space-y-4">
            {isLoadingList ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400 space-y-3">
                <Loader2 className="animate-spin w-8 h-8 text-blue-500" />
                <p className="text-sm">正在載入合約列表...</p>
              </div>
            ) : filteredContracts.length > 0 ? (
              filteredContracts.map((contract) => (
                <div key={contract.docId} className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 hover:border-blue-200 transition-all group">
                  <div className="flex justify-between items-start mb-3">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          contract.status === 'paid' ? 'bg-green-100 text-green-700' :
                          contract.status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {contract.status === 'paid' ? '已付款' : contract.status === 'confirmed' ? '已確認' : '待確認'}
                        </span>
                        
                        {/* Hot/Cold Labels */}
                        {contract.hourlyRate === 1600 && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500 text-white uppercase tracking-wider">
                            熱門時段
                          </span>
                        )}
                        {contract.hourlyRate === 1000 && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500 text-white uppercase tracking-wider">
                            冷門時段
                          </span>
                        )}

                        <h3 className="font-bold text-slate-800">{contract.venueName}</h3>
                      </div>
                      <div className="flex items-center text-xs text-slate-500 space-x-3">
                        <span className="flex items-center"><Calendar size={14} className="mr-1" /> {contract.date}</span>
                        <span className="flex items-center"><Clock size={14} className="mr-1" /> {contract.startTime}-{contract.endTime}</span>
                      </div>
                    </div>
                    <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => setEditingContract(contract)}
                        className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        title="編輯合約"
                      >
                        <Edit size={18} />
                      </button>
                      <button 
                        onClick={() => copyLink(`${window.location.origin}${window.location.pathname}#${encodeDocId(contract.docId!)}`)}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="複製連結"
                      >
                        <LinkIcon size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(contract.docId!)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="刪除"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                    <div className="flex items-center space-x-2">
                      <UserCircle size={16} className="text-slate-400" />
                      <span className="text-sm font-medium text-slate-700">
                        {contract.client?.name || <span className="text-slate-300 italic">尚未填寫</span>}
                      </span>
                    </div>
                    <div className="flex items-center justify-end space-x-2">
                      <CreditCard size={16} className="text-slate-400" />
                      <span className="text-sm font-bold text-slate-900">{formatCurrency(contract.totalPrice)}</span>
                    </div>
                  </div>

                  {contract.status === 'paid' && contract.client?.paymentAccountSuffix && (
                    <div className="mt-3 bg-green-50 p-2 rounded-lg flex items-center justify-between text-[11px]">
                      <span className="text-green-700 font-medium flex items-center">
                        <CheckCircle size={14} className="mr-1" />
                        匯款回報：末五碼 {contract.client.paymentAccountSuffix}
                      </span>
                      <span className="text-green-600">{formatCurrency(Number(contract.client.paymentReportedAmount) || 0)}</span>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl py-12 text-center space-y-3">
                <div className="w-16 h-16 bg-slate-100 text-slate-300 rounded-full flex items-center justify-center mx-auto">
                  <Search size={32} />
                </div>
                <div className="space-y-1">
                  <p className="text-slate-500 font-medium">找不到符合的合約</p>
                  <p className="text-slate-400 text-xs">嘗試更換關鍵字或建立新合約</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Modal Overlay */}
      {editingContract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800 flex items-center">
                <ClipboardCheck size={18} className="mr-2 text-blue-600" />
                合約詳細內容
              </h3>
              <button 
                onClick={() => setEditingContract(null)}
                className="p-1 hover:bg-slate-200 rounded-full transition-colors"
              >
                <X size={20} className="text-slate-500" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Basic Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">場地與時間</h4>
                  <div className="space-y-3">
                    <div className="flex items-center text-sm">
                      <MapPin size={16} className="text-slate-400 mr-2" />
                      <span className="text-slate-600 mr-2">場館：</span>
                      <span className="font-semibold text-slate-800">{editingContract.venueName}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <Calendar size={16} className="text-slate-400 mr-2" />
                      <span className="text-slate-600 mr-2">日期：</span>
                      <span className="font-semibold text-slate-800">{editingContract.date}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <Clock size={16} className="text-slate-400 mr-2" />
                      <span className="text-slate-600 mr-2">時間：</span>
                      <span className="font-semibold text-slate-800">{editingContract.startTime} - {editingContract.endTime}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <Network size={16} className="text-slate-400 mr-2" />
                      <span className="text-slate-600 mr-2">網高：</span>
                      <span className="font-semibold text-slate-800">{editingContract.netHeight}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">承租人資訊</h4>
                  {editingContract.client ? (
                    <div className="space-y-3">
                      <div className="flex items-center text-sm">
                        <UserCircle size={16} className="text-slate-400 mr-2" />
                        <span className="text-slate-600 mr-2">姓名：</span>
                        <span className="font-semibold text-slate-800">{editingContract.client.name}</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <CreditCard size={16} className="text-slate-400 mr-2" />
                        <span className="text-slate-600 mr-2">電話：</span>
                        <span className="font-semibold text-slate-800">{editingContract.client.phone}</span>
                      </div>
                      {editingContract.client.paymentAccountSuffix && (
                        <div className="flex items-center text-sm">
                          <CheckCircle size={16} className="text-green-500 mr-2" />
                          <span className="text-slate-600 mr-2">匯款末五碼：</span>
                          <span className="font-bold text-green-700">{editingContract.client.paymentAccountSuffix}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 italic">客戶尚未填寫資料</p>
                  )}
                </div>
              </div>

              {/* Pricing Breakdown */}
              <div className="bg-slate-50 p-4 rounded-xl space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">費用明細</h4>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">時數 x 費率</span>
                  <span className="font-medium text-slate-800">
                    {calculateDuration(editingContract.startTime, editingContract.endTime)}hr x {formatCurrency(editingContract.hourlyRate || 0)}
                  </span>
                </div>
                {editingContract.discountNote && (
                  <div className="flex justify-between text-sm text-blue-600">
                    <span>優惠項目</span>
                    <span className="font-medium">{editingContract.discountNote}</span>
                  </div>
                )}
                <div className="border-t border-slate-200 pt-2 flex justify-between items-center">
                  <span className="font-bold text-slate-800">總計金額</span>
                  <span className="text-xl font-bold text-blue-600">{formatCurrency(editingContract.totalPrice)}</span>
                </div>
              </div>

              {/* Editable Fields */}
              <div className="space-y-4 pt-2">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">管理操作</h4>
                <div className="w-full">
                  <label className="block text-sm font-medium text-slate-700 mb-1">合約狀態</label>
                  <select
                    value={editingContract.status}
                    onChange={(e) => setEditingContract({ ...editingContract, status: e.target.value as any })}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors"
                  >
                    <option value="pending">待確認 (Pending)</option>
                    <option value="confirmed">已確認 (Confirmed)</option>
                    <option value="paid">已付款 (Paid)</option>
                  </select>
                </div>

                <TextArea 
                  label="場地規則與備註" 
                  rows={4} 
                  value={editingContract.notes} 
                  onChange={(e) => setEditingContract({ ...editingContract, notes: e.target.value })} 
                />

                <div className="bg-blue-50 p-4 rounded-xl flex items-start space-x-3">
                  <AlertCircle size={18} className="text-blue-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-blue-800">
                    修改狀態或備註後，客戶重新整理頁面即可看到最新的合約內容。
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex space-x-3">
              <button 
                onClick={() => setEditingContract(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 transition-colors"
              >
                關閉
              </button>
              <button 
                onClick={handleUpdateContract}
                disabled={isUpdating}
                className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors shadow-md flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isUpdating ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Save size={18} />
                    <span>儲存變更</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};
