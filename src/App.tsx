import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Users, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  PieChart, 
  History,
  ChevronRight,
  LogOut,
  PlusCircle,
  UserCircle
} from 'lucide-react';
import { useLedger } from '@/hooks/useLedger';
import { calculateSettlements, cn } from '@/lib/utils';
import { nanoid } from 'nanoid';

const CATEGORIES = ['餐饮', '交通', '购物', '娱乐', '住房', '医疗', '其他'];

export default function App() {
  const [activeLedgerId] = useState('default-ledger');
  const { ledger, isConnected, addTransaction, deleteTransaction, addMember } = useLedger(activeLedgerId);
  
  // User State
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string } | null>(() => {
    const saved = localStorage.getItem('coledger_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [tempName, setTempName] = useState('');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<any | null>(null);
  const [view, setView] = useState<'list' | 'settle'>('list');

  // Form State
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [note, setNote] = useState('');

  // Sync member to server if joined
  useEffect(() => {
    if (currentUser && isConnected) {
      addMember({ ...currentUser, role: 'member' });
    }
  }, [currentUser, isConnected, addMember]);

  const settlements = useMemo(() => {
    if (!ledger) return [];
    return calculateSettlements(ledger.transactions, ledger.members);
  }, [ledger]);

  const stats = useMemo(() => {
    if (!ledger) return { income: 0, expense: 0, balance: 0 };
    const income = ledger.transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const expense = ledger.transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    return { income, expense, balance: income - expense };
  }, [ledger]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempName.trim()) return;
    const newUser = { id: nanoid(), name: tempName.trim() };
    setCurrentUser(newUser);
    localStorage.setItem('coledger_user', JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('coledger_user');
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !currentUser) return;
    addTransaction({
      amount: parseFloat(amount),
      type,
      category,
      note,
      createdBy: currentUser.id
    });
    setAmount('');
    setNote('');
    setIsAddModalOpen(false);
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !editingTransaction) return;
    updateTransaction({
      ...editingTransaction,
      amount: parseFloat(amount),
      type,
      category,
      note,
    });
    setEditingTransaction(null);
    setAmount('');
    setNote('');
  };

  const openEdit = (t: any) => {
    setEditingTransaction(t);
    setAmount(t.amount.toString());
    setType(t.type);
    setCategory(t.category);
    setNote(t.note);
  };

  // Login Screen
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#F5F5F0] flex items-center justify-center p-6 font-sans">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md border border-black"
        >
          <div className="w-16 h-16 bg-black text-white rounded-2xl flex items-center justify-center mb-6 mx-auto">
            <Wallet className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-center tracking-tighter mb-2">CoLedger</h1>
          <p className="text-center text-sm opacity-50 mb-8 italic serif">多人实时协作记账，账目从未如此清晰</p>
          
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest opacity-50 block mb-2">你的昵称</label>
              <input 
                type="text" 
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                placeholder="例如：张三"
                className="w-full bg-black/5 border-none rounded-xl p-4 font-bold focus:ring-2 focus:ring-black"
                required
              />
            </div>
            <button 
              type="submit"
              className="w-full bg-black text-white py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-black/90 transition-all"
            >
              进入账本
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  if (!ledger) {
    return (
      <div className="min-h-screen bg-[#F5F5F0] flex items-center justify-center font-sans">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm font-medium italic serif">正在连接实时账本...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#141414] font-sans pb-24">
      {/* Header */}
      <header className="p-6 border-b border-[#141414] flex justify-between items-center bg-white sticky top-0 z-10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{ledger.name}</h1>
          <div className="flex items-center gap-2 mt-1">
            <div className={cn("w-2 h-2 rounded-full", isConnected ? "bg-green-500" : "bg-red-500")} />
            <span className="text-xs opacity-50 uppercase tracking-widest font-medium">
              {isConnected ? "实时同步中" : "离线模式"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex -space-x-2">
            {ledger.members.map((m, i) => (
              <div 
                key={m.id} 
                className={cn(
                  "w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-bold",
                  m.id === currentUser.id ? "bg-black text-white" : "bg-gray-200 text-gray-600"
                )}
                title={m.name}
              >
                {m.name[0]}
              </div>
            ))}
          </div>
          <button 
            onClick={() => {
              localStorage.removeItem('coledger_user');
              window.location.reload();
            }}
            className="p-2 hover:bg-black/5 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4 opacity-30" />
          </button>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-6">
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-black text-white p-6 rounded-2xl shadow-xl"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-white/10 rounded-lg">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-[10px] uppercase tracking-widest opacity-60">总支出</span>
          </div>
          <div className="text-4xl font-bold tracking-tighter">¥{totalExpense.toLocaleString()}</div>
          <div className="mt-4 text-xs opacity-60 flex items-center gap-1">
            <Users className="w-3 h-3" />
            共 {ledger.members.length} 位成员参与分摊
          </div>
        </motion.div>

        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-white border border-[#141414] p-6 rounded-2xl"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-black/5 rounded-lg">
              <PieChart className="w-5 h-5" />
            </div>
            <span className="text-[10px] uppercase tracking-widest opacity-60">结算建议</span>
          </div>
          <div className="text-4xl font-bold tracking-tighter">{settlements.length} <span className="text-lg font-medium">笔待清算</span></div>
          <button 
            onClick={() => setView('settle')}
            className="mt-4 text-xs font-bold underline flex items-center gap-1"
          >
            查看最优结算路径 <ChevronRight className="w-3 h-3" />
          </button>
        </motion.div>
      </div>

      {/* Navigation Tabs */}
      <div className="px-6 flex gap-8 border-b border-[#141414]/10 mb-6">
        <button 
          onClick={() => setView('list')}
          className={cn(
            "pb-4 text-sm font-bold tracking-tight relative transition-all",
            view === 'list' ? "text-black" : "text-black/30"
          )}
        >
          账单明细
          {view === 'list' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-1 bg-black" />}
        </button>
        <button 
          onClick={() => setView('settle')}
          className={cn(
            "pb-4 text-sm font-bold tracking-tight relative transition-all",
            view === 'settle' ? "text-black" : "text-black/30"
          )}
        >
          智能结算
          {view === 'settle' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-1 bg-black" />}
        </button>
      </div>

      {/* Content */}
      <main className="px-6">
        <AnimatePresence mode="wait">
          {view === 'list' ? (
            <motion.div 
              key="list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {ledger.transactions.length === 0 ? (
                <div className="py-20 text-center opacity-30 italic serif">
                  <History className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  还没有任何记录，点击下方按钮开始记账
                </div>
              ) : (
                ledger.transactions.slice().reverse().map(t => (
                  <div 
                    key={t.id}
                    className="bg-white border border-[#141414] p-4 rounded-xl flex items-center justify-between group hover:bg-black hover:text-white transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center",
                        t.type === 'expense' ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"
                      )}>
                        {t.type === 'expense' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="font-bold tracking-tight">{t.category}</div>
                        <div className="text-[10px] opacity-50 uppercase tracking-widest font-medium">
                          {t.note || '无备注'} • {ledger.members.find(m => m.id === t.createdBy)?.name || '未知用户'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="font-bold tracking-tighter text-lg">
                          {t.type === 'expense' ? '-' : '+'}¥{t.amount}
                        </div>
                        <div className="text-[10px] opacity-50 font-mono">
                          {new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteTransaction(t.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-2 hover:bg-white/20 rounded-lg transition-opacity"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="settle"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {settlements.length === 0 ? (
                <div className="py-20 text-center opacity-30 italic serif">
                  <Wallet className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  账目已清，无需结算
                </div>
              ) : (
                settlements.map((s, i) => (
                  <div key={i} className="bg-white border border-[#141414] p-6 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center text-xs font-bold mx-auto mb-1">
                          {s.from[0]}
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-widest">{s.from}</div>
                      </div>
                      <div className="flex flex-col items-center gap-1 px-4">
                        <div className="text-xs font-bold text-red-500">支付 ¥{s.amount}</div>
                        <div className="w-12 h-[1px] bg-black/20 relative">
                          <ChevronRight className="w-3 h-3 absolute -right-1 -top-[6px]" />
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center text-xs font-bold mx-auto mb-1">
                          {s.to[0]}
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-widest">{s.to}</div>
                      </div>
                    </div>
                    <button className="p-3 bg-black text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:scale-105 transition-transform">
                      确认收款
                    </button>
                  </div>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Action Button */}
      <motion.button 
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsAddModalOpen(true)}
        className="fixed bottom-8 right-8 w-16 h-16 bg-black text-white rounded-full shadow-2xl flex items-center justify-center z-20"
      >
        <Plus className="w-8 h-8" />
      </motion.button>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {(isAddModalOpen || editingTransaction) && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsAddModalOpen(false);
                setEditingTransaction(null);
                setAmount('');
                setNote('');
              }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="relative bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-8 shadow-2xl"
            >
              <h2 className="text-2xl font-bold tracking-tight mb-6">
                {editingTransaction ? '修改账单记录' : '新增账单记录'}
              </h2>
              <form onSubmit={editingTransaction ? handleUpdate : handleAdd} className="space-y-6">
                <div className="flex gap-2 p-1 bg-black/5 rounded-xl">
                  <button 
                    type="button"
                    onClick={() => setType('expense')}
                    className={cn(
                      "flex-1 py-3 rounded-lg text-xs font-bold uppercase tracking-widest transition-all",
                      type === 'expense' ? "bg-black text-white shadow-lg" : "text-black/40"
                    )}
                  >
                    支出
                  </button>
                  <button 
                    type="button"
                    onClick={() => setType('income')}
                    className={cn(
                      "flex-1 py-3 rounded-lg text-xs font-bold uppercase tracking-widest transition-all",
                      type === 'income' ? "bg-black text-white shadow-lg" : "text-black/40"
                    )}
                  >
                    收入
                  </button>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest opacity-50 block mb-2">金额 (CNY)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full text-5xl font-bold tracking-tighter bg-transparent border-none focus:ring-0 p-0 placeholder:opacity-10"
                    autoFocus
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-widest opacity-50 block mb-2">分类</label>
                    <select 
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-black/5 border-none rounded-xl p-4 text-sm font-bold focus:ring-2 focus:ring-black"
                    >
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-widest opacity-50 block mb-2">备注</label>
                    <input 
                      type="text" 
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="想说点什么..."
                      className="w-full bg-black/5 border-none rounded-xl p-4 text-sm font-bold focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-black text-white py-5 rounded-2xl font-bold uppercase tracking-widest hover:bg-black/90 transition-all flex items-center justify-center gap-2"
                >
                  {editingTransaction ? <ChevronRight className="w-5 h-5" /> : <PlusCircle className="w-5 h-5" />}
                  {editingTransaction ? '确认修改' : '确认添加'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
