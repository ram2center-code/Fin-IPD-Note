import React, { useState, useEffect } from 'react';
import PatientForm from '../components/PatientForm';
import RecordList from '../components/RecordList';
import { supabase } from '../supabaseClient';
import { mapDBToState, mapStateToDB } from '../utils/formatters';
import toast from 'react-hot-toast';
import { CheckCircle, RotateCcw } from 'lucide-react';

const Dashboard = ({ records, setRecords, dueRecords, setSelectedDueRecord, setShowDueDetailModal, session, userRole }) => {
  const [activeTab, setActiveTab] = useState('form');
  const [targetCloseHN, setTargetCloseHN] = useState(null);
  const [targetReopenHN, setTargetReopenHN] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    age: '',
    hn: '',
    room: '',
    stayDays: '',
    checkDate: new Date().toISOString().split('T')[0],
    admitDate: '',
    totalAmount: '',
    deposit: '',
    balance: 0,
    notifyCount: '1',
    paymentType: '',
    recordType: 'หลังทำหัตถการ',
    note: '',
    recordedBy: '',
    isAcknowledged: false
  });

  // Calculate balance automatically
  useEffect(() => {
    const total = parseFloat(formData.totalAmount) || 0;
    const dep = parseFloat(formData.deposit) || 0;
    setFormData(prev => ({ ...prev, balance: total - dep }));
  }, [formData.totalAmount, formData.deposit]);

  // Calculate stayDays automatically based on admitDate and checkDate
  useEffect(() => {
    if (formData.admitDate && formData.checkDate) {
      const admit = new Date(formData.admitDate);
      const check = new Date(formData.checkDate);
      admit.setHours(0, 0, 0, 0);
      check.setHours(0, 0, 0, 0);
      const diffTime = check - admit;
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays >= 0) {
        setFormData(prev => ({ ...prev, stayDays: diffDays.toString() }));
      }
    }
  }, [formData.admitDate, formData.checkDate]);

  const handleResetForm = () => {
    setFormData({
      fullName: '', age: '', hn: '', room: '', stayDays: '',
      totalAmount: '', deposit: '', balance: 0, notifyCount: '1',
      paymentType: '', checkDate: new Date().toISOString().split('T')[0],
      admitDate: '',
      recordType: 'หลังทำหัตถการ', note: '',
      recordedBy: '',
      isAcknowledged: false
    });
    setEditingId(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEdit = (record) => {
    setFormData(record);
    setEditingId(record.id);
    setActiveTab('form');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('ยืนยันการลบข้อมูลใช่หรือไม่?')) return;
    const { error } = await supabase.from('ipd_records').delete().eq('id', id);
    if (error) {
      toast.error('ลบไม่สำเร็จ: ' + error.message);
    } else {
      setRecords(records.filter(r => r.id !== id));
      toast.success('ลบข้อมูลเรียบร้อย');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const submissionData = {
      ...formData,
      isAcknowledged: false // Always reset on save
    };

    const payload = mapStateToDB(submissionData, session);

    try {
      if (editingId) {
        const { data, error } = await supabase.from('ipd_records').update(payload).eq('id', editingId).select();
        if (error) throw error;
        setRecords(records.map(r => r.id === editingId ? mapDBToState(data[0]) : r));
        setEditingId(null);
      } else {
        const { data, error } = await supabase.from('ipd_records').insert([payload]).select();
        if (error) throw error;
        setRecords([mapDBToState(data[0]), ...records]);
      }
      setActiveTab('list');
      toast.success(editingId ? 'แก้ไขข้อมูลเรียบร้อย' : 'บันทึกข้อมูลใหม่เรียบร้อย');
      handleResetForm();
    } catch (err) {
      toast.error('ไม่สามารถบันทึกได้: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseHN = (key) => {
    setTargetCloseHN(key);
  };

  const executeCloseHN = async () => {
    if (!targetCloseHN) return;
    const key = targetCloseHN;
    const targetStayRecords = records.filter(r => {
      const admitKey = r.admitDate || r.checkDate || 'no_date';
      const statusKey = r.isClosed ? '_closed' : '_open';
      return `${r.hn}_${admitKey}${statusKey}` === key;
    });

    const targetIds = targetStayRecords.map(r => r.id);
    if (targetIds.length === 0) return;

    try {
      const { error } = await supabase
        .from('ipd_records')
        .update({ is_closed: true })
        .in('id', targetIds);

      if (error) throw error;

      setRecords(records.map(r => targetIds.includes(r.id) ? { ...r, isClosed: true } : r));
      toast.success('ปิดเคสเรียบร้อย');
      setTargetCloseHN(null);
    } catch (err) {
      toast.error('ปิดเคสไม่สำเร็จ: ' + err.message);
      setTargetCloseHN(null);
    }
  };

  const handleReopenHN = (key) => {
    if (userRole !== 'head_finance' && userRole !== 'admin') {
      toast.error('เฉพาะหัวหน้าแผนกเท่านั้นที่สามารถเปิดเคสกลับมาใหม่ได้');
      return;
    }
    setTargetReopenHN(key);
  };

  const executeReopenHN = async () => {
    if (!targetReopenHN) return;
    const key = targetReopenHN;
    const targetStayRecords = records.filter(r => {
      const admitKey = r.admitDate || r.checkDate || 'no_date';
      const statusKey = r.isClosed ? '_closed' : '_open';
      return `${r.hn}_${admitKey}${statusKey}` === key;
    });

    const targetIds = targetStayRecords.map(r => r.id);
    if (targetIds.length === 0) return;

    try {
      const { error } = await supabase
        .from('ipd_records')
        .update({ is_closed: false })
        .in('id', targetIds);

      if (error) throw error;

      setRecords(records.map(r => targetIds.includes(r.id) ? { ...r, isClosed: false } : r));
      toast.success('เปิดเคสกลับมาใหม่เรียบร้อย');
      setTargetReopenHN(null);
    } catch (err) {
      toast.error('เปิดเคสไม่สำเร็จ: ' + err.message);
      setTargetReopenHN(null);
    }
  };

  const handleAddRecordForHN = (key) => {
    const targetStayRecords = records.filter(r => {
      const admitKey = r.admitDate || r.checkDate || 'no_date';
      const statusKey = r.isClosed ? '_closed' : '_open';
      return `${r.hn}_${admitKey}${statusKey}` === key;
    });

    if (targetStayRecords.length > 0) {
      const existingRecord = targetStayRecords[0];
      handleResetForm();
      setFormData(prev => ({ 
        ...prev, 
        hn: existingRecord.hn, 
        fullName: existingRecord.fullName, 
        age: existingRecord.age,
        room: existingRecord.room || '',
        admitDate: existingRecord.admitDate || '',
        notifyCount: (targetStayRecords.length + 1).toString(),
        recordType: 'แจ้งยอดทุก 3 วัน'
      }));
      setActiveTab('form');
    }
  };

  return (
    <>
      <div className="flex justify-center mb-8">
        <div className="flex gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200/50">
          <button 
            onClick={() => {
              handleResetForm();
              setActiveTab('form');
            }}
            className={`px-8 py-3 rounded-xl font-black text-sm transition-all ${
              activeTab === 'form' 
                ? 'bg-white text-indigo-600 shadow-md' 
                : 'text-slate-500 hover:text-indigo-600'
            }`}
          >
            ฟอร์มบันทึก
          </button>
          <button 
            onClick={() => setActiveTab('list')}
            className={`px-8 py-3 rounded-xl font-black text-sm transition-all ${
              activeTab === 'list' 
                ? 'bg-white text-indigo-600 shadow-md' 
                : 'text-slate-500 hover:text-indigo-600'
            }`}
          >
            รายการคนไข้
          </button>
        </div>
      </div>

      {activeTab === 'form' ? (
        <PatientForm
          user={session?.user}
          formData={formData}
          records={records}
          handleInputChange={handleInputChange}
          handleSubmit={handleSubmit}
          editingId={editingId}
          handleCancelEdit={handleResetForm}
          handleResetForm={handleResetForm}
          isSubmitting={isSubmitting}
        />
      ) : (
        <RecordList 
          records={records} 
          dueRecords={dueRecords}
          userRole={userRole}
          onOpenDetail={(record) => {
            setSelectedDueRecord(record);
            setShowDueDetailModal(true);
          }}
          handleEdit={handleEdit}
          handleDelete={handleDelete}
          handleAdd={handleAddRecordForHN}
          handleCloseHN={handleCloseHN}
          handleReopenHN={handleReopenHN}
        />
      )}

      {targetCloseHN && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-fade-in" onClick={() => setTargetCloseHN(null)}></div>
          <div className="relative bg-white w-full max-w-sm rounded-[40px] shadow-2xl p-10 animate-slide-up border border-slate-100 text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
               <CheckCircle className="text-red-500" size={32} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-2">ยืนยันการปิดเคส?</h3>
            <p className="text-sm font-bold text-slate-500">
              คุณต้องการปิดเคสของ HN: <span className="text-indigo-600">{targetCloseHN}</span> ใช่หรือไม่?<br/>
              <span className="text-xs text-slate-400 font-normal mt-2 block">หากปิดเคสแล้ว รายการนี้จะถูกย้ายไปที่ประวัติ</span>
            </p>
            <div className="flex flex-col gap-3 mt-8">
              <button onClick={executeCloseHN} className="w-full py-4 bg-red-500 text-white font-black rounded-2xl shadow-xl hover:bg-red-600 transition-all uppercase text-sm">ยืนยันการปิดเคส</button>
              <button onClick={() => setTargetCloseHN(null)} className="w-full py-4 text-slate-400 font-black rounded-2xl hover:bg-slate-50 transition-all uppercase text-xs">ยกเลิก</button>
            </div>
          </div>
        </div>
      )}

      {targetReopenHN && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-fade-in" onClick={() => setTargetReopenHN(null)}></div>
          <div className="relative bg-white w-full max-w-sm rounded-[40px] shadow-2xl p-10 animate-slide-up border border-slate-100 text-center">
            <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-6">
               <RotateCcw className="text-amber-600" size={32} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-2">เปิดเคสกลับมาใหม่?</h3>
            <p className="text-sm font-bold text-slate-500">
              คุณต้องการเปิดเคสของ HN: <span className="text-indigo-600">{targetReopenHN}</span> กลับมาใช้งานอีกครั้งใช่หรือไม่?
            </p>
            <div className="flex flex-col gap-3 mt-8">
              <button onClick={executeReopenHN} className="w-full py-4 bg-amber-500 text-white font-black rounded-2xl shadow-xl hover:bg-amber-600 transition-all uppercase text-sm">ยืนยันเปิดเคสอีกครั้ง</button>
              <button onClick={() => setTargetReopenHN(null)} className="w-full py-4 text-slate-400 font-black rounded-2xl hover:bg-slate-50 transition-all uppercase text-xs">ยกเลิก</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Dashboard;
