import React, { useState } from 'react';
import { Search, Edit2, Calendar, User, CreditCard, ChevronRight, ChevronLeft, MessageSquare, Clock, Hash, Filter, RotateCcw, Bell, ChevronDown, ChevronUp, BedDouble, Plus, CheckCircle, Trash2, X } from 'lucide-react';
import { calculateStayDays } from '../utils/formatters';

const RecordList = ({ records, handleEdit, handleDelete, dueRecords, onOpenDetail, userRole, handleAdd, handleCloseHN, handleReopenHN, showClosedCases = false }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPayment, setFilterPayment] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [filterDate, setFilterDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [expandedHN, setExpandedHN] = useState(null);
  const [viewNoteModal, setViewNoteModal] = useState({ isOpen: false, note: '', recordInfo: null });

  const filteredRecords = records.filter(record => {
    if (record.isClosed && !showClosedCases) return false;

    const matchesSearch =
      record.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.hn.includes(searchTerm) ||
      (record.an && record.an.toLowerCase().includes(searchTerm.toLowerCase())) ||
      record.paymentType.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPayment = filterPayment === 'all' || record.paymentType === filterPayment;
    const matchesType = filterType === 'all' || record.recordType === filterType;
    const matchesDate = !filterDate || record.checkDate === filterDate;

    return matchesSearch && matchesPayment && matchesType && matchesDate;
  });

  // Group by Episode (AN or fallback to HN)
  const groupedByHN = filteredRecords.reduce((groups, record) => {
    const key = record.an ? record.an : record.hn;
    if (!groups[key]) {
      groups[key] = {
        key: key,
        hn: record.hn,
        an: record.an || '',
        fullName: record.fullName,
        age: record.age,
        records: []
      };
    }
    groups[key].records.push(record);
    return groups;
  }, {});

  // Sort episodes by the most recent record date
  const sortedHNs = Object.keys(groupedByHN).sort((a, b) => {
    const latestA = Math.max(...groupedByHN[a].records.map(r => new Date(r.checkDate)));
    const latestB = Math.max(...groupedByHN[b].records.map(r => new Date(r.checkDate)));
    return latestB - latestA;
  });

  const totalGroups = sortedHNs.length;
  const totalPages = itemsPerPage === 'all' ? 1 : Math.ceil(totalGroups / itemsPerPage);
  
  const pagedHNs = itemsPerPage === 'all' 
    ? sortedHNs 
    : sortedHNs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const formatDateThai = (dateString) => {
    const options = { day: 'numeric', month: 'short', year: 'numeric' };
    return new Date(dateString).toLocaleDateString('th-TH', options);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setFilterPayment('all');
    setFilterType('all');
    setFilterDate('');
    setCurrentPage(1);
  };

  const toggleHN = (hn) => {
    setExpandedHN(expandedHN === hn ? null : hn);
  };

  return (
    <div className="animate-fade-in pb-20">
      {/* Search & Filter Header */}
      <div className="bg-white/80 backdrop-blur-xl border border-slate-200 rounded-[32px] p-8 mb-10 shadow-2xl shadow-slate-200/50">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
          <div>
            <h2 className="text-2xl font-black text-slate-800 leading-tight">{showClosedCases ? 'ประวัติทั้งหมด' : 'Clinical Summary'}</h2>
            <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-widest tabular-nums">
              Total: {records.length} patients | Showing: {sortedHNs.length} groups
            </p>
          </div>
          <button
            onClick={resetFilters}
            className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-black text-[10px] uppercase tracking-widest transition-colors"
          >
            <RotateCcw size={14} /> ล้างตัวกรองทั้งหมด
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Main Search */}
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-600 transition-colors" size={18} />
            <input
              type="text"
              placeholder="ค้นหาชื่อ, HN..."
              className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-600/10 focus:border-indigo-600 outline-none transition-all font-bold text-slate-600 shadow-inner"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            />
          </div>

          {/* Date Filter */}
          <div className="relative group">
            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-600 transition-colors" size={18} />
            <input
              type="date"
              className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:border-indigo-600 outline-none transition-all font-bold text-slate-600 tabular-nums cursor-pointer"
              value={filterDate}
              onChange={(e) => { setFilterDate(e.target.value); setCurrentPage(1); }}
            />
          </div>

          {/* Payment Filter */}
          <div className="relative">
            <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <select
              className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:border-indigo-600 outline-none transition-all font-bold text-slate-600 appearance-none cursor-pointer"
              value={filterPayment}
              onChange={(e) => { setFilterPayment(e.target.value); setCurrentPage(1); }}
            >
              <option value="all">รูปแบบชำระ: ทั้งหมด</option>
              <option value="ชำระเอง">ชำระเอง</option>
              <option value="AIA">AIA</option>
              <option value="อื่นๆ">อื่นๆ</option>
            </select>
          </div>

          {/* Type Filter */}
          <div className="relative">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <select
              className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:border-indigo-600 outline-none transition-all font-bold text-slate-600 appearance-none cursor-pointer"
              value={filterType}
              onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}
            >
              <option value="all">ประเภท: ทั้งหมด</option>
              <option value="หลังทำหัตถการ">หลังทำหัตถการ</option>
              <option value="แจ้งยอดทุก 3 วัน">แจ้งยอดทุก 3 วัน</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {sortedHNs.length > 0 ? (
          pagedHNs.map((hn) => {
            const patientData = groupedByHN[hn];
            const isExpanded = expandedHN === hn;
            const latestRecord = patientData.records[0];
            const hasDue = patientData.records.some(r => dueRecords?.some(dr => dr.id === r.id));

            return (
              <div key={hn} className={`bg-white border border-slate-200 rounded-[32px] overflow-hidden transition-all duration-300 ${isExpanded ? 'shadow-2xl shadow-indigo-100 ring-1 ring-indigo-600/10' : 'shadow-lg shadow-slate-200/20 hover:border-indigo-600/30'}`}>
                {/* Accordion Header */}
                <div
                  onClick={() => toggleHN(hn)}
                  className="p-6 cursor-pointer flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 hover:bg-slate-50/50 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-[280px]">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${isExpanded ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-slate-100 text-slate-500'}`}>
                      <User size={24} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-black text-slate-800 text-lg leading-tight">{patientData.fullName}</h3>
                        <span className="text-[10px] font-black text-slate-500 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-lg tabular-nums">HN: {patientData.hn}</span>
                        {patientData.an && (
                          <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-lg tabular-nums">AN: {patientData.an}</span>
                        )}
                        {patientData.records[0].isClosed ? (
                          <span className="text-[10px] font-black text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-lg">ปิดเคสแล้ว</span>
                        ) : (
                          <span className="text-[10px] font-black text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-lg">ยังไม่ปิดเคส</span>
                        )}
                        {hasDue && (
                          <Bell size={14} className="text-red-500 animate-bounce" />
                        )}
                      </div>
                      <p className="text-xs font-bold text-slate-500 mt-0.5 uppercase tracking-widest flex flex-wrap gap-x-2 gap-y-1 items-center">
                        <span>อายุ {patientData.age} ปี</span>
                        <span>•</span>
                        {latestRecord?.admitDate && (
                          <>
                            <span>Admit: {formatDateThai(latestRecord.admitDate)}</span>
                            <span className="text-indigo-600 font-extrabold bg-indigo-50 px-1.5 py-0.5 rounded">
                              ({calculateStayDays(latestRecord.admitDate, latestRecord.checkDate)} วัน)
                            </span>
                            <span>•</span>
                          </>
                        )}
                        <span>{patientData.records.length} ประวัติ</span>
                        {latestRecord && (
                          <>
                            <span className="lg:hidden">•</span>
                            <span className="lg:hidden text-indigo-600 font-black">ห้อง {latestRecord.room}</span>
                            <span className="lg:hidden">•</span>
                            <span className={`lg:hidden font-black ${Number(latestRecord.balance) > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                              คงเหลือ: {Number(latestRecord.balance).toLocaleString()}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Latest Record Dashboard Summary (Desktop) */}
                  {latestRecord && (
                    <div className="hidden lg:flex items-center gap-6 text-left flex-1 justify-center px-4">
                      {/* Room */}
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">ห้อง</span>
                        <span className="text-sm font-black text-slate-700 tabular-nums">ห้อง {latestRecord.room || '-'}</span>
                      </div>
                      
                      {/* Divider */}
                      <div className="w-px h-8 bg-slate-100"></div>

                      {/* Payment/Record Types */}
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">การชำระ / ประเภท</span>
                        <div className="flex gap-1.5 mt-0.5">
                          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${latestRecord.paymentType === 'ชำระเอง' ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-stone-50 text-stone-600 border border-stone-100'}`}>
                            {latestRecord.paymentType || '-'}
                          </span>
                          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${latestRecord.recordType === 'หลังทำหัตถการ' ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'}`}>
                            {latestRecord.recordType || '-'}
                          </span>
                        </div>
                      </div>

                      {/* Divider */}
                      <div className="w-px h-8 bg-slate-100"></div>

                      {/* Last Check Date */}
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">เช็คล่าสุด</span>
                        <span className="text-xs font-bold text-slate-600 tabular-nums">{formatDateThai(latestRecord.checkDate)}</span>
                      </div>

                      {/* Divider */}
                      <div className="w-px h-8 bg-slate-100"></div>

                      {/* Balance */}
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">ยอดค้างล่าสุด</span>
                        <span className={`text-base font-black tabular-nums ${Number(latestRecord.balance) > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                          {Number(latestRecord.balance).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-4 md:pt-0 mt-2 md:mt-0">
                    {!patientData.records[0].isClosed ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleAdd && handleAdd(hn); }}
                          className="w-8 h-8 flex items-center justify-center text-slate-500 bg-slate-50 hover:bg-green-500 hover:text-white rounded-lg shadow-sm transition-all active:scale-90"
                          title="เพิ่มประวัติใหม่"
                        >
                          <Plus size={16} />
                        </button>

                        <button
                          onClick={(e) => { e.stopPropagation(); handleCloseHN && handleCloseHN(hn); }}
                          className="w-8 h-8 flex items-center justify-center text-slate-500 bg-slate-50 hover:bg-red-500 hover:text-white rounded-lg shadow-sm transition-all active:scale-90"
                          title="ปิดเคส (HN)"
                        >
                          <CheckCircle size={16} />
                        </button>
                      </div>
                    ) : (
                      (userRole === 'head_finance' || userRole === 'admin') && handleReopenHN && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleReopenHN(hn); }}
                          className="px-3 py-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-500 hover:text-white border border-amber-200 rounded-lg shadow-sm transition-all active:scale-90"
                          title="เปิดเคสกลับมาใหม่ (เฉพาะหัวหน้าแผนก)"
                        >
                          <RotateCcw size={14} /> เปิดเคสอีกครั้ง
                        </button>
                      )
                    )}
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${isExpanded ? 'bg-indigo-50 text-indigo-600 rotate-180' : 'bg-slate-50 text-slate-300'}`}>
                      <ChevronDown size={20} />
                    </div>
                  </div>
                </div>

                {/* Accordion Body */}
                {isExpanded && (
                  <div className="px-6 pb-8 animate-slide-down">
                    <div className="border-t border-slate-100 pt-6">
                      {/* Desktop Table View */}
                      <div className="hidden md:block overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50/50 rounded-xl">
                              <th className="px-4 py-4 text-xs font-black text-slate-500 uppercase tracking-widest text-center">จัดการ</th>
                              <th className="px-4 py-4 text-xs font-black text-slate-500 uppercase tracking-widest">วันที่ Admit</th>
                              <th className="px-4 py-4 text-xs font-black text-slate-500 uppercase tracking-widest">วันที่เช็คยอด</th>
                              <th className="px-4 py-4 text-xs font-black text-slate-500 uppercase tracking-widest text-center">Room</th>
                              <th className="px-4 py-4 text-xs font-black text-slate-500 uppercase tracking-widest">ประเภท/ชำระ</th>
                              <th className="px-4 py-4 text-xs font-black text-slate-500 uppercase tracking-widest text-right">ยอดทั้งหมด</th>
                              <th className="px-4 py-4 text-xs font-black text-slate-500 uppercase tracking-widest text-right">มัดจำ</th>
                              <th className="px-4 py-4 text-xs font-black text-slate-500 uppercase tracking-widest text-center">ครั้งที่</th>
                              <th className="px-4 py-4 text-xs font-black text-slate-500 uppercase tracking-widest">หมายเหตุ</th>
                              <th className="px-4 py-4 text-xs font-black text-slate-500 uppercase tracking-widest">ชื่อผู้ลงข้อมูล</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {patientData.records.map((record) => (
                              <tr key={record.id} className={`hover:bg-indigo-50/30 transition-colors group ${record.isClosed ? 'opacity-70' : ''}`}>
                                <td className="px-4 py-4 text-center">
                                  <div className="flex items-center justify-center gap-2">
                                    {handleEdit && (
                                      <button
                                        onClick={() => handleEdit(record)}
                                        className="w-8 h-8 flex items-center justify-center text-slate-300 hover:text-indigo-600 hover:bg-white rounded-lg shadow-sm hover:shadow-md transition-all active:scale-90"
                                        title="แก้ไข"
                                      >
                                        <Edit2 size={14} />
                                      </button>
                                    )}
                                    {handleDelete && (
                                      <button
                                        onClick={() => handleDelete(record.id)}
                                        className="w-8 h-8 flex items-center justify-center text-slate-300 hover:text-red-600 hover:bg-white rounded-lg shadow-sm hover:shadow-md transition-all active:scale-90"
                                        title="ลบ"
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap font-bold text-slate-600 text-sm tabular-nums">
                                  {record.admitDate ? formatDateThai(record.admitDate) : '-'}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap">
                                  <div className="flex items-center gap-2">
                                    {dueRecords?.some(dr => dr.id === record.id) && (
                                      <Bell
                                        size={16}
                                        className="text-red-500 animate-bounce shrink-0 cursor-pointer"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onOpenDetail(record);
                                        }}
                                      />
                                    )}
                                    <span className="text-sm font-black text-slate-600 tabular-nums">
                                      {formatDateThai(record.checkDate)}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-4 py-4 text-center font-black text-slate-700 tabular-nums text-sm">{record.room}</td>
                                <td className="px-4 py-4">
                                  <div className="flex flex-col gap-1.5">
                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase w-fit ${record.paymentType === 'ชำระเอง' ? 'bg-blue-50 text-blue-600' : 'bg-stone-50 text-stone-600'}`}>
                                      {record.paymentType}
                                    </span>
                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase w-fit ${record.recordType === 'หลังทำหัตถการ' ? 'bg-rose-50 text-rose-600' : 'bg-indigo-50 text-indigo-600'}`}>
                                      {record.recordType}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-4 py-4 text-right font-bold text-slate-500 text-sm tabular-nums">{Number(record.totalAmount).toLocaleString()}</td>
                                <td className="px-4 py-4 text-right font-bold text-slate-500 text-sm tabular-nums">{Number(record.deposit).toLocaleString()}</td>
                                <td className="px-4 py-4 text-center">
                                  <span className="w-6 h-6 flex items-center justify-center bg-slate-100 text-slate-600 rounded-full text-[11px] font-black mx-auto">
                                    {record.notifyCount || 1}
                                  </span>
                                </td>
                                <td className="px-4 py-4">
                                  {record.note ? (
                                    <button
                                      onClick={() => setViewNoteModal({ isOpen: true, note: record.note, recordInfo: `${patientData.fullName} (HN: ${hn})` })}
                                      className="text-xs font-bold text-slate-500 line-clamp-1 italic hover:text-indigo-600 hover:underline text-left"
                                      title="คลิกเพื่ออ่านแบบเต็ม"
                                    >
                                      {record.note}
                                    </button>
                                  ) : (
                                    <span className="text-xs font-bold text-slate-300">-</span>
                                  )}
                                </td>
                                <td className="px-4 py-4 text-center">
                                  <p className="text-xs font-bold text-indigo-600 truncate">{record.recordedBy || '-'}</p>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile List View */}
                      <div className="md:hidden space-y-3">
                        {patientData.records.map((record) => (
                          <div key={record.id} className="bg-slate-50/50 border border-slate-100 p-4 rounded-2xl relative">
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex items-center gap-2">
                                {dueRecords?.some(dr => dr.id === record.id) && (
                                  <Bell
                                    size={16}
                                    className="text-red-500 animate-bounce shrink-0 cursor-pointer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenDetail(record);
                                    }}
                                  />
                                )}
                                <div>
                                  <p className="text-xs font-black text-indigo-600 uppercase tracking-widest">เช็คยอด: {formatDateThai(record.checkDate)}</p>
                                  {record.admitDate && (
                                    <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mt-0.5">Admit: {formatDateThai(record.admitDate)}</p>
                                  )}
                                  <p className="text-sm font-bold text-slate-500 mt-0.5">ห้อง {record.room} | ครั้งที่ {record.notifyCount || 1}</p>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                {handleEdit && (
                                  <button onClick={() => handleEdit(record)} className="text-indigo-600 bg-white p-2 rounded-lg shadow-sm border border-slate-100"><Edit2 size={16} /></button>
                                )}
                                {handleDelete && (
                                  <button onClick={() => handleDelete(record.id)} className="text-red-500 bg-white p-2 rounded-lg shadow-sm border border-slate-100"><Trash2 size={16} /></button>
                                )}
                              </div>
                            </div>
                            <div className="bg-white p-3 rounded-xl border border-slate-100 mb-3">
                              <p className="text-[10px] font-black text-slate-500 uppercase mb-1">ประเภท / รูปแบบชำระ</p>
                              <div className="flex gap-2">
                                <span className="text-xs font-black text-indigo-600">{record.recordType}</span>
                                <span className="text-xs font-black text-slate-500">|</span>
                                <span className="text-xs font-black text-slate-600">{record.paymentType}</span>
                              </div>
                            </div>
                            {record.note && (
                              <div className="flex items-start gap-2 bg-white/50 p-2 rounded-xl border border-slate-100">
                                <MessageSquare size={14} className="text-slate-500 mt-0.5" />
                                <p
                                  className="text-xs italic font-bold text-slate-500 cursor-pointer hover:text-indigo-600 hover:underline line-clamp-2"
                                  onClick={() => setViewNoteModal({ isOpen: true, note: record.note, recordInfo: `${patientData.fullName} (HN: ${hn})` })}
                                >
                                  {record.note}
                                </p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="py-20 text-center bg-white rounded-[40px] border border-dashed border-slate-200 shadow-inner">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
              <Search size={24} className="text-slate-300" />
            </div>
            <p className="text-slate-400 font-bold uppercase tracking-widest italic">ไม่พบข้อมูลที่ตรงกับตัวกรอง</p>
            <button onClick={resetFilters} className="mt-4 text-indigo-600 font-black text-xs uppercase tracking-widest hover:underline transition-all">ล้างตัวกรองเพื่อดูข้อมูลทั้งหมด</button>
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {sortedHNs.length > 0 && (
        <div className="mt-8 bg-white border border-slate-200 rounded-[24px] p-5 flex flex-col sm:flex-row justify-between items-center gap-4 shadow-xl shadow-slate-200/40">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <span>แสดงหน้า</span>
            <span className="text-indigo-600 font-black text-sm">{currentPage}</span>
            <span>จากทั้งหมด</span>
            <span className="font-black text-slate-700">{totalPages}</span>
            <span>หน้า ({totalGroups} กลุ่มคนไข้)</span>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-center">
            <div className="flex items-center gap-2 mr-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">แสดงต่อหน้า:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
                  setItemsPerPage(val);
                  setCurrentPage(1);
                }}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-700 outline-none focus:border-indigo-600 cursor-pointer"
              >
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value="all">ทั้งหมด</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage <= 1 || itemsPerPage === 'all'}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-indigo-600 hover:text-white disabled:opacity-40 disabled:hover:bg-slate-50 disabled:hover:text-slate-600 transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
              >
                <ChevronLeft size={16} /> หน้าก่อนหน้า
              </button>

              <button
                disabled={currentPage >= totalPages || itemsPerPage === 'all'}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-indigo-600 hover:text-white disabled:opacity-40 disabled:hover:bg-slate-50 disabled:hover:text-slate-600 transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
              >
                หน้าถัดไป <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Note Modal */}
      {viewNoteModal.isOpen && (
        <div className="fixed inset-0 z-[4000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-fade-in" onClick={() => setViewNoteModal({ isOpen: false, note: '', recordInfo: null })}></div>
          <div className="relative bg-white w-full max-w-lg rounded-[32px] shadow-2xl p-8 animate-slide-up border border-slate-100 flex flex-col max-h-[80vh]">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shrink-0">
                  <MessageSquare size={20} />
                </div>
                <div>
                  <h3 className="font-black text-slate-800 text-lg">หมายเหตุเพิ่มเติม</h3>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{viewNoteModal.recordInfo}</p>
                </div>
              </div>
              <button onClick={() => setViewNoteModal({ isOpen: false, note: '', recordInfo: null })} className="text-slate-400 hover:text-red-500 hover:bg-red-50 w-8 h-8 rounded-lg flex items-center justify-center transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="bg-slate-50 rounded-2xl p-6 overflow-y-auto custom-scrollbar flex-1 border border-slate-100">
              <p className="text-sm font-bold text-slate-600 leading-relaxed whitespace-pre-wrap">{viewNoteModal.note}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecordList;
