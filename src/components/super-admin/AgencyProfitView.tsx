import React, { useState, useEffect, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { DollarSign, Plus, Save, TrendingUp, MinusCircle, Trash2, Search, Calendar, Filter } from 'lucide-react';

const EXPENSES_KEY = 'sa_office_expenses';
const RATES_KEY = 'sa_usd_rates';
const INJECTIONS_KEY = 'sa_profit_injections';

interface Expense {
  id: number;
  date: string;
  description: string;
  amount: number;
}

interface Injection {
  id: number;
  date: string;
  segment: string;
  amount: number;
}

export default function AgencyProfitView() {
  const [injectionForm, setInjectionForm] = useState({
    date: '',
    segment: '',
    amount: ''
  });

  const [expenseForm, setExpenseForm] = useState({
    date: '',
    description: '',
    amount: ''
  });

  const [officeExpenses, setOfficeExpenses] = useState<Expense[]>([]);
  const [profitInjections, setProfitInjections] = useState<Injection[]>([]);

  const [usdRates, setUsdRates] = useState({
    buyRate: 130,
    chargeRate: 145
  });
  const [isEditingRates, setIsEditingRates] = useState(false);

  // ── Expense Filters ──
  const now = new Date();
  const [expMonth, setExpMonth] = useState(now.getMonth()); // 0-11
  const [expYear, setExpYear] = useState(now.getFullYear());
  const [expSearch, setExpSearch] = useState('');
  const [expDateFrom, setExpDateFrom] = useState('');
  const [expDateTo, setExpDateTo] = useState('');

  const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  // Available years from expense data
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    years.add(now.getFullYear());
    officeExpenses.forEach(e => {
      const y = new Date(e.date).getFullYear();
      if (!isNaN(y)) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [officeExpenses]);

  // Filtered expenses
  const filteredExpenses = useMemo(() => {
    return officeExpenses.filter(exp => {
      const d = new Date(exp.date);
      // Date range filter takes priority if both set
      if (expDateFrom && expDateTo) {
        const from = new Date(expDateFrom);
        const to = new Date(expDateTo);
        if (d < from || d > to) return false;
      } else {
        // Month/year filter
        if (d.getMonth() !== expMonth || d.getFullYear() !== expYear) return false;
      }
      // Search filter
      if (expSearch.trim()) {
        return exp.description.toLowerCase().includes(expSearch.trim().toLowerCase());
      }
      return true;
    });
  }, [officeExpenses, expMonth, expYear, expSearch, expDateFrom, expDateTo]);

  const filteredExpenseTotal = useMemo(() => filteredExpenses.reduce((s, e) => s + e.amount, 0), [filteredExpenses]);

  // Group filtered expenses by month for display
  const groupedExpenses = useMemo(() => {
    const groups: Record<string, Expense[]> = {};
    filteredExpenses.forEach(exp => {
      const d = new Date(exp.date);
      const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
      const label = `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
      if (!groups[label]) groups[label] = [];
      groups[label].push(exp);
    });
    return groups;
  }, [filteredExpenses]);

  const filterLabel = (expDateFrom && expDateTo)
    ? `${expDateFrom} → ${expDateTo}`
    : `${MONTH_NAMES[expMonth]} ${expYear}`;

  // Load all data from localStorage on mount
  useEffect(() => {
    const savedExpenses = localStorage.getItem(EXPENSES_KEY);
    if (savedExpenses) {
      try { setOfficeExpenses(JSON.parse(savedExpenses)); } catch {}
    }

    const savedRates = localStorage.getItem(RATES_KEY);
    if (savedRates) {
      try { setUsdRates(JSON.parse(savedRates)); } catch {}
    }

    const savedInjections = localStorage.getItem(INJECTIONS_KEY);
    if (savedInjections) {
      try { setProfitInjections(JSON.parse(savedInjections)); } catch {}
    }
  }, []);

  // Save helpers
  const saveExpenses = (exps: Expense[]) => {
    setOfficeExpenses(exps);
    localStorage.setItem(EXPENSES_KEY, JSON.stringify(exps));
  };

  const saveRates = (rates: typeof usdRates) => {
    setUsdRates(rates);
    localStorage.setItem(RATES_KEY, JSON.stringify(rates));
  };

  const saveInjections = (inj: Injection[]) => {
    setProfitInjections(inj);
    localStorage.setItem(INJECTIONS_KEY, JSON.stringify(inj));
  };

  // Profit Injection handler — ACTUALLY saves now
  const handleInject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!injectionForm.date || !injectionForm.segment || !injectionForm.amount) return;

    const newInjection: Injection = {
      id: Date.now(),
      date: injectionForm.date,
      segment: injectionForm.segment,
      amount: Number(injectionForm.amount)
    };

    saveInjections([newInjection, ...profitInjections]);
    setInjectionForm({ date: '', segment: '', amount: '' });
  };

  const handleDeleteInjection = (id: number) => {
    saveInjections(profitInjections.filter(i => i.id !== id));
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseForm.date || !expenseForm.description || !expenseForm.amount) return;
    
    const newExp: Expense = {
      id: Date.now(),
      date: expenseForm.date,
      description: expenseForm.description,
      amount: Number(expenseForm.amount)
    };
    saveExpenses([...officeExpenses, newExp]);
    setExpenseForm({ date: '', description: '', amount: '' });
  };

  const handleDeleteExpense = (id: number) => {
    saveExpenses(officeExpenses.filter(exp => exp.id !== id));
  };

  const handleSaveRates = () => {
    saveRates(usdRates);
    setIsEditingRates(false);
  };

  // ── Calculations ──
  const grossProfit = profitInjections.reduce((sum, inj) => sum + inj.amount, 0);
  const totalOfficeExpense = officeExpenses.reduce((sum, item) => sum + item.amount, 0);

  // Read employee payroll from localStorage
  const employeesRaw = localStorage.getItem('sa_employees');
  let totalPayroll = 0;
  if (employeesRaw) {
    try {
      const emps = JSON.parse(employeesRaw);
      totalPayroll = emps.reduce((sum: number, emp: any) => sum + (emp.baseSalary || 0), 0);
    } catch {}
  }

  const totalExpenses = totalOfficeExpense + totalPayroll;
  const netProfitMonthly = grossProfit - totalExpenses;

  // Build chart data from injections (group by day)
  const chartData = profitInjections.slice().reverse().reduce((acc: any[], inj) => {
    const day = inj.date.split('-').pop() || inj.date;
    const existing = acc.find(d => d.day === day);
    if (existing) {
      existing.profit += inj.amount;
    } else {
      acc.push({ day, profit: inj.amount });
    }
    return acc;
  }, []).slice(-15);

  // Today's profit
  const today = new Date().toISOString().split('T')[0];
  const todaysProfit = profitInjections
    .filter(i => i.date === today)
    .reduce((sum, i) => sum + i.amount, 0);

  return (
    <div className="space-y-6">
      
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
        <div className="bg-indigo-600 rounded-2xl shadow-sm border border-indigo-700 p-6 text-white relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-4 opacity-20">
            <DollarSign size={64} />
          </div>
          <h3 className="text-sm font-bold text-indigo-200 uppercase tracking-wider mb-2">Total Net Profit</h3>
          <p className="text-3xl font-black mb-1">৳{netProfitMonthly.toLocaleString()}</p>
          <p className="text-sm font-medium text-indigo-200">After ৳{totalExpenses.toLocaleString()} deduction</p>
        </div>

        <div className="bg-emerald-500 rounded-2xl shadow-sm border border-emerald-600 p-6 text-white relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-4 opacity-20">
            <TrendingUp size={64} />
          </div>
          <h3 className="text-sm font-bold text-emerald-100 uppercase tracking-wider mb-2">Today's Profit</h3>
          <p className="text-3xl font-black mb-1">৳{todaysProfit.toLocaleString()}</p>
          <p className="text-sm font-medium text-emerald-100">
            {profitInjections.filter(i => i.date === today).length} entries today
          </p>
        </div>
        
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Gross Profit (Before Exp)</h3>
          <p className="text-2xl font-black text-gray-900 mb-1">৳{grossProfit.toLocaleString()}</p>
          <div className="flex items-center text-sm font-medium text-green-600">
            <TrendingUp size={16} className="mr-1" /> {profitInjections.length} records
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Total Expenses</h3>
          <p className="text-2xl font-black text-red-600 mb-1">৳{totalExpenses.toLocaleString()}</p>
          <div className="text-xs text-gray-500 space-y-0.5">
            <p>Office: ৳{totalOfficeExpense.toLocaleString()}</p>
            <p>Payroll: ৳{totalPayroll.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col justify-center relative">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider">USD Rates</h3>
            <button 
              onClick={() => isEditingRates ? handleSaveRates() : setIsEditingRates(true)}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-2 py-1 rounded-md"
            >
              {isEditingRates ? 'Save' : 'Edit'}
            </button>
          </div>
          
          {isEditingRates ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Buy Rate (৳)</label>
                <input 
                  type="number" 
                  value={usdRates.buyRate}
                  onChange={e => setUsdRates({...usdRates, buyRate: Number(e.target.value)})}
                  className="w-full px-2 py-1.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:border-indigo-500 outline-none font-bold text-gray-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Charge Rate (৳)</label>
                <input 
                  type="number" 
                  value={usdRates.chargeRate}
                  onChange={e => setUsdRates({...usdRates, chargeRate: Number(e.target.value)})}
                  className="w-full px-2 py-1.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:border-indigo-500 outline-none font-bold text-indigo-600"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 text-center">
              <div>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Buy Rate</p>
                <p className="text-xl font-black text-gray-800">৳{usdRates.buyRate}</p>
              </div>
              <div className="border-l border-gray-100 pl-4">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Charge Rate</p>
                <p className="text-xl font-black text-indigo-600">৳{usdRates.chargeRate}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profit Velocity Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-extrabold text-gray-800 mb-6 flex items-center">
            Profit Velocity <span className="text-sm font-medium text-gray-400 ml-2">(Recent Entries)</span>
          </h3>
          {chartData.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-gray-400">
              <p>কোনো প্রফিট ডাটা নেই। Manual Injection থেকে যোগ করুন।</p>
            </div>
          ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} />
                <RechartsTooltip 
                  cursor={{fill: '#F3F4F6'}}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                />
                <Bar dataKey="profit" name="Gross Profit (৳)" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          )}
        </div>

        {/* Manual Injection Form */}
        <div className="bg-indigo-50 rounded-2xl border border-indigo-100 p-6">
          <h3 className="text-lg font-extrabold text-indigo-900 mb-4 flex items-center">
            <Plus className="mr-2 text-indigo-600" /> Manual Injection
          </h3>
          <form onSubmit={handleInject} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-indigo-900 mb-1">Ledger Date</label>
              <input 
                type="date"
                required
                value={injectionForm.date}
                onChange={e => setInjectionForm({...injectionForm, date: e.target.value})}
                className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-300 focus:border-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-indigo-900 mb-1">Portfolio Segment</label>
              <select 
                required
                value={injectionForm.segment}
                onChange={e => setInjectionForm({...injectionForm, segment: e.target.value})}
                className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-300 focus:border-indigo-500 outline-none appearance-none"
              >
                <option value="">Select Segment...</option>
                <option value="fb_ads">Facebook Ads</option>
                <option value="web_dev">Web Development</option>
                <option value="consultancy">Consultancy</option>
                <option value="other">Other / Adjustment</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-indigo-900 mb-1">Net Profit Amount (৳)</label>
              <input 
                type="number"
                required
                placeholder="e.g. 5000"
                value={injectionForm.amount}
                onChange={e => setInjectionForm({...injectionForm, amount: e.target.value})}
                className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-300 focus:border-indigo-500 outline-none"
              />
            </div>

            <button 
              type="submit"
              className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl transition-colors flex justify-center items-center"
            >
              <Save size={18} className="mr-2" /> Add Profit
            </button>
          </form>

          {/* Recent Injections */}
          {profitInjections.length > 0 && (
            <div className="mt-6 space-y-2">
              <h4 className="text-xs font-bold text-indigo-800 uppercase">Recent Entries</h4>
              {profitInjections.slice(0, 5).map(inj => (
                <div key={inj.id} className="flex justify-between items-center bg-white rounded-lg p-3 border border-indigo-100 text-sm">
                  <div>
                    <p className="font-bold text-gray-800">৳{inj.amount.toLocaleString()}</p>
                    <p className="text-xs text-gray-500">{inj.date} • {inj.segment}</p>
                  </div>
                  <button onClick={() => handleDeleteInjection(inj.id)} className="text-gray-400 hover:text-red-500">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ════════ Office Expenses – Month-wise Management ════════ */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h3 className="text-lg font-extrabold text-gray-800 flex items-center">
            <MinusCircle className="mr-2 text-red-500" /> Office Expenses
          </h3>
          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">All-time Total: ৳{totalOfficeExpense.toLocaleString()}</span>
        </div>

        {/* ── Filter Bar ── */}
        <div className="px-6 py-4 bg-gray-50/60 border-b border-gray-100">
          <div className="flex flex-col lg:flex-row lg:items-end gap-4">
            {/* Month */}
            <div className="flex-1 min-w-[140px]">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Month</label>
              <select
                value={expMonth}
                onChange={e => { setExpMonth(Number(e.target.value)); setExpDateFrom(''); setExpDateTo(''); }}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 outline-none appearance-none"
              >
                {MONTH_NAMES.map((m, i) => <option key={i} value={i}>{m}</option>)}
              </select>
            </div>
            {/* Year */}
            <div className="min-w-[110px]">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Year</label>
              <select
                value={expYear}
                onChange={e => { setExpYear(Number(e.target.value)); setExpDateFrom(''); setExpDateTo(''); }}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 outline-none appearance-none"
              >
                {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            {/* Date Range */}
            <div className="flex items-end gap-2 flex-1 min-w-[260px]">
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">From</label>
                <input type="date" value={expDateFrom} onChange={e => setExpDateFrom(e.target.value)} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 outline-none" />
              </div>
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">To</label>
                <input type="date" value={expDateTo} onChange={e => setExpDateTo(e.target.value)} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 outline-none" />
              </div>
              {(expDateFrom || expDateTo) && (
                <button onClick={() => { setExpDateFrom(''); setExpDateTo(''); }} className="px-3 py-2 text-xs font-bold text-gray-500 hover:text-red-500 bg-white border border-gray-200 rounded-xl transition-colors whitespace-nowrap">Clear</button>
              )}
            </div>
            {/* Search */}
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Search</label>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="e.g. internet, rent..."
                  value={expSearch}
                  onChange={e => setExpSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── Summary Card ── */}
        <div className="px-6 pt-5 pb-2">
          <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-100 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-red-400 uppercase tracking-widest mb-1">Total Expense ({filterLabel})</p>
              <p className="text-3xl font-black text-red-600">৳{filteredExpenseTotal.toLocaleString()}</p>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1"><Calendar size={14} className="text-red-400" /> {filteredExpenses.length} entries</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-gray-100">
          {/* Add Expense Form — UNCHANGED */}
          <div className="p-6 bg-gray-50/50">
            <h4 className="text-sm font-bold text-gray-700 mb-4">Add New Expense</h4>
            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Date</label>
                <input 
                  type="date"
                  required
                  value={expenseForm.date}
                  onChange={e => setExpenseForm({...expenseForm, date: e.target.value})}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-200 focus:border-red-500 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Description</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Electricity Bill"
                  value={expenseForm.description}
                  onChange={e => setExpenseForm({...expenseForm, description: e.target.value})}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-200 focus:border-red-500 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Amount (৳)</label>
                <input 
                  type="number"
                  required
                  placeholder="e.g. 1500"
                  value={expenseForm.amount}
                  onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-200 focus:border-red-500 outline-none text-sm"
                />
              </div>
              <button 
                type="submit"
                className="w-full bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 font-bold py-2.5 px-4 rounded-lg transition-colors flex justify-center items-center text-sm"
              >
                <Plus size={16} className="mr-2" /> Add Expense
              </button>
            </form>
          </div>

          {/* ── Grouped Expense List ── */}
          <div className="lg:col-span-2">
            <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
              {Object.keys(groupedExpenses).length === 0 ? (
                <div className="p-12 text-center text-gray-400 font-medium">
                  <Filter size={32} className="mx-auto mb-3 text-gray-300" />
                  No expenses found for {filterLabel}.
                </div>
              ) : (
                Object.entries(groupedExpenses).map(([monthLabel, exps]) => (
                  <div key={monthLabel}>
                    {/* Month group header */}
                    <div className="sticky top-0 z-10 bg-indigo-50/90 backdrop-blur px-5 py-2.5 border-b border-indigo-100 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-indigo-700 uppercase tracking-widest flex items-center gap-1.5"><Calendar size={13} /> {monthLabel}</span>
                      <span className="text-xs font-bold text-indigo-500">৳{exps.reduce((s, e) => s + e.amount, 0).toLocaleString()}</span>
                    </div>
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="text-[10px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100">
                          <th className="px-5 py-2.5 w-28">Date</th>
                          <th className="px-5 py-2.5">Description</th>
                          <th className="px-5 py-2.5 text-right w-28">Amount</th>
                          <th className="px-5 py-2.5 text-right w-16"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {exps.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(expense => (
                          <tr key={expense.id} className="hover:bg-gray-50/50 transition-colors group">
                            <td className="px-5 py-3 text-sm font-medium text-gray-500">{expense.date}</td>
                            <td className="px-5 py-3 text-sm font-bold text-gray-800">{expense.description}</td>
                            <td className="px-5 py-3 text-sm font-black text-red-600 text-right">৳{expense.amount.toLocaleString()}</td>
                            <td className="px-5 py-3 text-right">
                              <button 
                                onClick={() => handleDeleteExpense(expense.id)}
                                className="text-gray-300 group-hover:text-gray-400 hover:!text-red-500 transition-colors"
                                title="Delete Expense"
                              >
                                <Trash2 size={15} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
