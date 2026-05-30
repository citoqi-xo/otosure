/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Plus, Calendar, ChevronRight, ChevronLeft, Save, 
  MapPin, Camera, AlertCircle, Info, RefreshCw, X, ShieldAlert,
  SlidersHorizontal, Check, CheckSquare, Sparkles, Star, Smartphone
} from 'lucide-react';
import { 
  User, Inspection, InspectionStatus, Grade, PaintThicknessData,
  ExteriorItem, InteriorItem, MechanicalItem, ChassisItem, TestDriveItem, InspectionPhoto
} from './types';
import { MOCK_INSPECTIONS, MOCK_USERS_STATIC } from './data/mockInspections';
import { 
  EXTERIOR_COMPONENTS_STATIC, 
  INTERIOR_COMPONENTS_STATIC, 
  MECHANICAL_COMPONENTS_STATIC, 
  CHASSIS_COMPONENTS_STATIC, 
  TEST_DRIVE_COMPONENTS_STATIC,
  MEREK_MOBIL_PRESETS,
  MODEL_MOBIL_PRESETS
} from './data/componentsData';
import { 
  formatRupiah, formatKM, formatNoPolisi,
  calculateExteriorGrade, calculateInteriorGrade,
  calculateMechanicalGrade, calculateChassisGrade,
  calculateGrandTotalGrade
} from './utils';

// Imports children components
import Navbar from './components/Navbar';
import LoginScreen from './components/LoginScreen';
import InspectorDashboard from './components/InspectorDashboard';
import SupervisorDashboard from './components/SupervisorDashboard';
import PaintThicknessSection from './components/PaintThicknessSection';
import InspectionListSection from './components/InspectionListSection';
import ReportPDFView from './components/ReportPDFView';

// Preset default values for newly created inspections
const createEmptyInspection = (id: string, user: User): Inspection => {
  const dateStr = new Date().toISOString().split('T')[0];
  
  return {
    id: id,
    inspector_id: user.id,
    inspector_name: user.name,
    status: 'draft',
    tanggal_inspeksi: dateStr,
    lokasi_inspeksi: user.location || 'Jakarta Pusat',
    no_polisi: '',
    merek: '',
    seri: '',
    cc: '',
    tipe: '',
    transmisi: '',
    tahun: new Date().getFullYear(),
    km: 0,
    warna: '',
    model: '',
    bahan_bakar: '',
    nomor_rangka: '',
    masa_berlaku_pajak: dateStr,
    bebas_banjir: true,
    bebas_tabrak: true,
    obd_result_url: '',
    catatan_inspector: '',
    
    // Auto empty states for children
    paintThickness: {
      rata_rata_keseluruhan: 0,
      components: []
    },
    
    // Populate defaults for list item sensors
    exterior: EXTERIOR_COMPONENTS_STATIC.map((comp, idx) => ({
      id: `ext_${idx}`,
      komponen: comp,
      kondisi: 'Normal',
      level_kerusakan: null
    })),
    
    interior: {
      catatan_general: '',
      items: INTERIOR_COMPONENTS_STATIC.map((comp, idx) => ({
        id: `int_${idx}`,
        komponen: comp,
        kondisi: 'Normal',
        level_kerusakan: null,
        catatan: ''
      }))
    },
    
    mechanical: {
      catatan_general: '',
      items: MECHANICAL_COMPONENTS_STATIC.map((comp, idx) => ({
        id: `mech_${idx}`,
        komponen: comp,
        kondisi: 'Normal'
      }))
    },
    
    chassis: {
      catatan_general: '',
      items: CHASSIS_COMPONENTS_STATIC.map((comp, idx) => ({
        id: `chas_${idx}`,
        komponen: comp,
        kondisi: 'Normal'
      }))
    },
    
    testDrive: {
      catatan_general: '',
      items: TEST_DRIVE_COMPONENTS_STATIC.map((comp, idx) => ({
        id: `td_${idx}`,
        komponen: comp,
        status_periksa: 'Normal'
      }))
    },
    
    photos: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
};

export default function App() {
  const [currentUser, setCurrentUser] = React.useState<User | null>(null);
  const [isOffline, setIsOffline] = React.useState(false);
  const [inspections, setInspections] = React.useState<Inspection[]>([]);
  const [currentView, setCurrentView] = React.useState<'login' | 'dashboard' | 'form' | 'report'>('login');
  
  // Stepper & Active sessions states
  const [activeInspectionId, setActiveInspectionId] = React.useState<string | null>(null);
  const [activeStep, setActiveStep] = React.useState<number>(1);
  const [reportViewId, setReportViewId] = React.useState<string | null>(null);

  // Sync queues
  const [syncPendingCount, setSyncPendingCount] = React.useState(0);
  
  // Form submission / Alerts modals
  const [saveToast, setSaveToast] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = React.useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = React.useState(false);

  // Simulated Camera states
  const [activeCameraLabel, setActiveCameraLabel] = React.useState<string | null>(null);
  const [activeCameraCategory, setActiveCameraCategory] = React.useState<string | null>(null);
  const [activeCameraIndex, setActiveCameraIndex] = React.useState<number | null>(null);
  const [cameraStream, setCameraStream] = React.useState<MediaStream | null>(null);
  const [webcamAvailable, setWebcamAvailable] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);

  // Initialize data from mock data & LocalStorage
  React.useEffect(() => {
    const saved = localStorage.getItem('otosure_inspections');
    if (saved) {
      try {
        setInspections(JSON.parse(saved));
      } catch (e) {
        setInspections(MOCK_INSPECTIONS);
      }
    } else {
      localStorage.setItem('otosure_inspections', JSON.stringify(MOCK_INSPECTIONS));
      setInspections(MOCK_INSPECTIONS);
    }
  }, []);

  // Sync to database simulated triggers
  React.useEffect(() => {
    if (isOffline) {
      // Increments pending queues
    } else {
      if (syncPendingCount > 0) {
        handleTriggerSync();
      }
    }
  }, [isOffline]);

  // Persist inspections helper
  const handleSaveInspectionsListList = (updated: Inspection[]) => {
    setInspections(updated);
    localStorage.setItem('otosure_inspections', JSON.stringify(updated));
    if (isOffline) {
      setSyncPendingCount(prev => prev + 1);
    }
  };

  const activeInspection = React.useMemo(() => {
    return inspections.find(i => i.id === activeInspectionId) || null;
  }, [inspections, activeInspectionId]);

  // Trigger notifications
  const triggerToast = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 2500);
  };

  // Login handler
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setCurrentView('dashboard');
    triggerToast(`Selamat datang, ${user.name}!`);
  };

  // Logout handler
  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('login');
    setActiveInspectionId(null);
    setActiveStep(1);
  };

  // Delete draft handler
  const handleDeleteInspection = (id: string) => {
    const confirmed = window.confirm('Apakah Anda yakin ingin menghapus draf pemeriksaan ini?');
    if (confirmed) {
      const updated = inspections.filter(i => i.id !== id);
      handleSaveInspectionsListList(updated);
      triggerToast('Draf inspeksi berhasil dihapus.');
    }
  };

  // Start new empty inspection
  const handleStartNewInspection = () => {
    if (!currentUser) return;
    const newId = `session_${Math.random().toString(36).substr(2, 9)}`;
    const newIns = createEmptyInspection(newId, currentUser);
    const updated = [newIns, ...inspections];
    handleSaveInspectionsListList(updated);

    setActiveInspectionId(newId);
    setActiveStep(1);
    setCurrentView('form');
    triggerToast('Memulai sesi inspeksi baru.');
  };

  // Resume inspect session from list
  const handleEditInspection = (id: string) => {
    setActiveInspectionId(id);
    // Find last filled or default step 1
    setActiveStep(1);
    setCurrentView('form');
  };

  // View final summary certificate
  const handleViewReport = (id: string) => {
    setReportViewId(id);
    setCurrentView('report');
  };

  // Save draft state explicitly
  const handleSaveDraft = () => {
    if (!activeInspection) return;
    const updated = inspections.map(i => {
      if (i.id === activeInspection.id) {
        return {
          ...activeInspection,
          status: 'in_progress' as const,
          updated_at: new Date().toISOString()
        };
      }
      return i;
    });
    handleSaveInspectionsListList(updated);
    triggerToast('Draf berhasil disimpan pukul ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
  };

  // Auto-save simulation (simulated every 30 seconds for rich UX)
  React.useEffect(() => {
    let timer: any;
    if (currentView === 'form' && activeInspection) {
      timer = setInterval(() => {
        handleSaveDraft();
      }, 30000);
    }
    return () => clearInterval(timer);
  }, [currentView, activeInspectionId]);

  // Synchronize simulation offline -> online
  const handleTriggerSync = () => {
    triggerToast('Menyelaraskan data sesi ke server otosure...');
    setTimeout(() => {
      setSyncPendingCount(0);
      triggerToast('Sinkronisasi Berhasil! Semua draf terbaru disinkronkan.');
    }, 1500);
  };

  // Step state change handler
  const handleUpdateStepData = (fields: Partial<Inspection>) => {
    if (!activeInspectionId) return;
    const updated = inspections.map(i => {
      if (i.id === activeInspectionId) {
        const fullUpdate = {
          ...i,
          ...fields,
          updated_at: new Date().toISOString()
        };

        // If grading fields or lists changed, recalculate grades in real-time!
        let extGrade = fullUpdate.grade_eksterior;
        let intGrade = fullUpdate.grade_interior;
        let mechGrade = fullUpdate.grade_mekanikal;
        let chaGrade = fullUpdate.grade_rangka;

        if (fields.exterior) {
          extGrade = calculateExteriorGrade(fields.exterior);
        }
        if (fields.interior?.items) {
          intGrade = calculateInteriorGrade(fields.interior.items);
        }
        if (fields.mechanical?.items) {
          mechGrade = calculateMechanicalGrade(fields.mechanical.items);
        }
        if (fields.chassis?.items || fields.bebas_tabrak !== undefined) {
          chaGrade = calculateChassisGrade(
            fields.chassis?.items || i.chassis?.items || [], 
            fields.bebas_tabrak !== undefined ? fields.bebas_tabrak : i.bebas_tabrak
          );
        }

        fullUpdate.grade_eksterior = extGrade;
        fullUpdate.grade_interior = intGrade;
        fullUpdate.grade_mekanikal = mechGrade;
        fullUpdate.grade_rangka = chaGrade;

        // Auto calculate grand total
        if (extGrade && intGrade && mechGrade && chaGrade) {
          fullUpdate.total_grade = calculateGrandTotalGrade(extGrade, intGrade, mechGrade, chaGrade);
          
          // Auto generate suggested prices if none set
          if (!fullUpdate.harga_min || !fullUpdate.harga_max) {
            let baseMin = 180000000;
            let baseMax = 200000000;
            switch (fullUpdate.total_grade) {
              case 'A': baseMin = 320000000; baseMax = 350000000; break;
              case 'B': baseMin = 220000000; baseMax = 245000000; break;
              case 'C': baseMin = 160000000; baseMax = 185000000; break;
              case 'D': baseMin = 110000000; baseMax = 135000000; break;
              case 'E': baseMin = 60000000; baseMax = 85000000; break;
            }
            fullUpdate.harga_min = baseMin;
            fullUpdate.harga_max = baseMax;
          }
        }

        return fullUpdate;
      }
      return i;
    });
    setInspections(updated);
    localStorage.setItem('otosure_inspections', JSON.stringify(updated));
  };

  // Navigates steps with basic validations
  const handleNextStep = () => {
    if (!activeInspection) return;
    
    // Step 1 check mandatory
    if (activeStep === 1) {
      const { no_polisi, merek, tahun, km, nomor_rangka } = activeInspection;
      if (!no_polisi || !merek || !tahun || !km || !nomor_rangka) {
        setSubmitError('Harap lengkapi semua bidang bertanda bintang (*) sebelum melanjutkan.');
        return;
      }
      setSubmitError(null);
    }

    if (activeStep < 13) {
      setActiveStep(prev => prev + 1);
      window.scrollTo(0, 0);
    }
  };

  const handlePrevStep = () => {
    if (activeStep > 1) {
      setActiveStep(prev => prev - 1);
      window.scrollTo(0, 0);
    }
  };

  // Live native webcam capture handler
  const handleOpenWebcam = async (category: string, label: string, index?: number) => {
    setActiveCameraCategory(category);
    setActiveCameraLabel(label);
    if (index !== undefined) setActiveCameraIndex(index);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setCameraStream(stream);
      setWebcamAvailable(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (e) {
      // Fallback if rejected / sandbox iframe
      setWebcamAvailable(false);
    }
  };

  // Closes stream
  const handleCloseWebcam = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(t => t.stop());
      setCameraStream(null);
    }
    setActiveCameraCategory(null);
    setActiveCameraLabel(null);
    setActiveCameraIndex(null);
  };

  // Capture image handler
  const handleCaptureWebcam = () => {
    if (!activeInspection || !activeCameraCategory || !activeCameraLabel) return;

    let targetUrl = '';
    
    // If real camera available, grab frames
    if (webcamAvailable && videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        targetUrl = canvas.toDataURL('image/jpeg');
      }
    } else {
      // Pre-decided aesthetic placeholders based on item for superb usability
      const placeholders: Record<string, string> = {
        'Kiri Depan': 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&auto=format&fit=crop',
        'Kanan Depan': 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=500&auto=format&fit=crop',
        'Kanan Belakang': 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=500&auto=format&fit=crop',
        'Kiri Belakang': 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=500&auto=format&fit=crop',
        'Interior': 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=500&auto=format&fit=crop',
        'Mesin': 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=500&auto=format&fit=crop',
        'STNK': 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=500&auto=format&fit=crop',
        'BPKB': 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=500&auto=format&fit=crop',
        'Odometer': 'https://images.unsplash.com/photo-1542282088-fe8426682b8f?w=500&auto=format&fit=crop',
        'Head Unit Audio': 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=500&auto=format&fit=crop',
        'Bagasi': 'https://images.unsplash.com/photo-1506015391300-4802dc74de2e?w=500&auto=format&fit=crop',
        'Ban Cadangan': 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=500&auto=format&fit=crop'
      };

      targetUrl = placeholders[activeCameraLabel] || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=500&auto=format&fit=crop';
    }

    const newPhoto: InspectionPhoto = {
      id: `photo_${Math.random().toString(36).substr(2, 9)}`,
      category: activeCameraCategory as any,
      sub_label: activeCameraLabel,
      file_url: targetUrl,
      file_name: `${activeCameraLabel.toLowerCase().replace(/\s/g, '_')}.jpg`,
      uploaded_at: new Date().toISOString()
    };

    const updatedPhotos = [...(activeInspection.photos || [])].filter(p => p.sub_label !== activeCameraLabel);
    updatedPhotos.push(newPhoto);

    handleUpdateStepData({ photos: updatedPhotos });
    handleCloseWebcam();
    triggerToast(`Foto ${activeCameraLabel} berhasil disimpan!`);
  };

  // Submission handler
  const handleSubmitFinalInspection = () => {
    if (!activeInspection) return;

    // Strict validation
    // Minimal 6 vehicles photos
    const vehiclePhotosCount = (activeInspection.photos || []).filter(p => p.category === 'vehicle_exterior').length;
    if (vehiclePhotosCount < 6) {
      setSubmitError(`Harap lampirkan minimal 6 foto standar kendaraan sebelum mengajukan laporan. (Sekarang: ${vehiclePhotosCount}/6)`);
      setShowConfirmModal(false);
      return;
    }

    // Update status to submitted
    const updated = inspections.map(i => {
      if (i.id === activeInspection.id) {
        return {
          ...i,
          status: 'submitted' as const,
          submitted_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
      }
      return i;
    });

    handleSaveInspectionsListList(updated);
    setShowConfirmModal(false);
    setShowSuccessScreen(true);
  };

  // Supervisor approvals
  const handleSupervisorApprove = (id: string) => {
    const updated = inspections.map(i => {
      if (i.id === id) {
        return {
          ...i,
          status: 'reviewed' as const,
          updated_at: new Date().toISOString()
        };
      }
      return i;
    });
    handleSaveInspectionsListList(updated);
    triggerToast('Laporan Sesi Inspeksi ini disetujui (Approved) & dikonfirmasi!');
    setCurrentView('dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 font-sans">
      <Navbar 
        currentUser={currentUser} 
        isOffline={isOffline} 
        setIsOffline={setIsOffline}
        syncPendingCount={syncPendingCount}
        onSync={handleTriggerSync}
        onLogout={handleLogout}
      />

      {/* Global save notifications */}
      {saveToast && (
        <div className="fixed top-20 right-6 z-50 bg-[#1A2B4A] text-white px-5 py-3 rounded-xl border border-slate-700 shadow-xl text-xs font-semibold leading-relaxed animate-bounce">
          {saveToast}
        </div>
      )}

      {/* Main Container */}
      <main className="flex-grow">
        {currentView === 'login' && (
          <LoginScreen onLoginSuccess={handleLoginSuccess} />
        )}

        {currentView === 'dashboard' && currentUser && (
          currentUser.role === 'supervisor' ? (
            <SupervisorDashboard
              inspections={inspections}
              onViewReport={handleViewReport}
            />
          ) : (
            <InspectorDashboard
              inspections={inspections}
              onStartNew={handleStartNewInspection}
              onEditInspection={handleEditInspection}
              onDeleteInspection={handleDeleteInspection}
              onViewReport={handleViewReport}
            />
          )
        )}

        {currentView === 'report' && reportViewId && (
          <ReportPDFView
            inspection={inspections.find(i => i.id === reportViewId)!}
            onBack={() => setCurrentView('dashboard')}
            isSupervisorUser={currentUser?.role === 'supervisor'}
            onApproveBySupervisor={() => handleSupervisorApprove(reportViewId)}
          />
        )}

        {currentView === 'form' && activeInspection && (
          <div className="max-w-4xl mx-auto px-4 py-8">
            {/* Header info */}
            <div className="bg-white rounded-2xl border border-gray-150 p-6 shadow-sm mb-6 flex flex-col md:flex-row md:items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-indigo-600">Sesi Inspeksi Aktif</span>
                <h3 className="text-lg font-bold text-slate-800 mt-1 leading-none font-sans">
                  {activeInspection.no_polisi || 'No Polisi Tambahan'} - {activeInspection.merek || 'Model Baru'}
                </h3>
              </div>
              <div className="mt-3 md:mt-0 flex space-x-2">
                <button
                  id="action-simpan-draft"
                  onClick={handleSaveDraft}
                  className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 border text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-lg active:scale-95 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4 text-slate-500" />
                  <span>Simpan Draf</span>
                </button>
                <button
                  onClick={() => {
                    const confirmClose = window.confirm('Kembali ke Dashboard? Data Anda tidak akan hilang.');
                    if (confirmClose) setCurrentView('dashboard');
                  }}
                  className="text-gray-500 hover:bg-gray-100 text-xs font-semibold px-4 py-2.5 rounded-lg"
                >
                  Dashboard
                </button>
              </div>
            </div>

            {/* Steps horizontal list */}
            <div className="mb-8 overflow-x-auto scrolling-touch pb-2">
              <div className="flex items-center justify-between min-w-[760px] bg-slate-800 text-white rounded-xl p-3 shadow-inner">
                {Array.from({ length: 13 }).map((_, stepIdx) => {
                  const stepNum = stepIdx + 1;
                  const isCompleted = activeStep > stepNum;
                  const isActive = activeStep === stepNum;
                  
                  // Label mapper
                  const stepLabels = [
                    'Detail', 'Cat', 'Eksterior', 'Interior', 'Mekanikal', 
                    'Rangka', 'TestDrive', 'Foto Unit', 'Doc', 'Alat', 
                    'Rusak', 'Grading', 'Review'
                  ];

                  return (
                    <button
                      id={`step-nav-btn-${stepNum}`}
                      key={stepNum}
                      onClick={() => {
                        // Allow skip/navigate back after first generation
                        setActiveStep(stepNum);
                      }}
                      className="flex items-center space-x-1 cursor-pointer hover:text-indigo-200"
                    >
                      <div className={`w-6 h-6 rounded-full font-mono text-xs font-bold flex items-center justify-center border ${
                        isActive 
                          ? 'bg-indigo-600 border-white text-white shadow-md'
                          : isCompleted
                            ? 'bg-emerald-500 border-emerald-300 text-white'
                            : 'bg-slate-700 border-slate-600 text-slate-300'
                      }`}>
                        {isCompleted ? '✓' : stepNum}
                      </div>
                      <span className={`text-[10px] whitespace-nowrap ${isActive ? 'font-black text-indigo-300' : 'text-slate-300'}`}>
                        {stepLabels[stepIdx]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Validation errors */}
            {submitError && (
              <div className="mb-6 p-4 bg-red-50 text-red-700 border border-red-200. rounded-xl font-sans text-xs font-semibold flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 mt-0.5 text-red-500" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Main active steps forms */}
            <div className="bg-white p-6 rounded-3xl border border-gray-150 shadow-sm min-h-[400px]">
              
              {/* STEP 1: Detail Kendaraan */}
              {activeStep === 1 && (
                <div className="space-y-4">
                  <h4 className="text-base font-bold text-gray-800 pb-2 border-b border-gray-100 flex items-center mb-4">
                    <Smartphone className="w-5 h-5 text-indigo-600 mr-2" />
                    <span>Langkah 1: Spesifikasi Detail Kendaraan</span>
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Nomor Polisi (Plat)*
                      </label>
                      <input
                        id="form-no-polisi"
                        type="text"
                        value={activeInspection.no_polisi}
                        onChange={(e) => handleUpdateStepData({ no_polisi: formatNoPolisi(e.target.value) })}
                        placeholder="B 1234 ABC"
                        className="w-full text-sm font-sans font-bold border border-gray-250 rounded-lg px-3 py-2.5 bg-white text-slate-800 uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Merek Kendaraan*
                      </label>
                      <select
                        id="form-merek"
                        value={activeInspection.merek}
                        onChange={(e) => handleUpdateStepData({ merek: e.target.value })}
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5"
                      >
                        <option value="">-- Pilih Merek --</option>
                        {MEREK_MOBIL_PRESETS.map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Seri & Varian Konten*
                      </label>
                      <input
                        id="form-seri"
                        type="text"
                        value={activeInspection.seri}
                        onChange={(e) => handleUpdateStepData({ seri: e.target.value })}
                        placeholder="Avanza Veloz 1.5 GR"
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Tahun Produksi*
                      </label>
                      <select
                        id="form-tahun"
                        value={activeInspection.tahun}
                        onChange={(e) => handleUpdateStepData({ tahun: parseInt(e.target.value) || new Date().getFullYear() })}
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5"
                      >
                        {Array.from({ length: 47 }).map((_, i) => {
                          const yr = new Date().getFullYear() - i;
                          return <option key={yr} value={yr}>{yr}</option>;
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Transmisi*
                      </label>
                      <div className="flex bg-slate-100 p-1 rounded-lg">
                        {(['AT', 'MT', 'CVT'] as const).map(tr => (
                          <button
                            id={`transmisi-btn-${tr}`}
                            key={tr}
                            type="button"
                            onClick={() => handleUpdateStepData({ transmisi: tr })}
                            className={`flex-grow text-center font-bold text-xs py-2 rounded-md ${
                              activeInspection.transmisi === tr
                                ? 'bg-indigo-650 text-white'
                                : 'text-gray-500 hover:text-gray-800'
                            }`}
                          >
                            {tr}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Kilometer (KM)*
                      </label>
                      <input
                        id="form-km"
                        type="number"
                        value={activeInspection.km || ''}
                        onChange={(e) => handleUpdateStepData({ km: parseInt(e.target.value) || 0 })}
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5"
                        placeholder="Cth: 24000"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Nomor Rangka*
                      </label>
                      <input
                        id="form-nomor-rangka"
                        type="text"
                        value={activeInspection.nomor_rangka}
                        onChange={(e) => handleUpdateStepData({ nomor_rangka: e.target.value })}
                        placeholder="MHF11BA33MXXXX..."
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5 font-mono uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Bahan Bakar*
                      </label>
                      <div className="flex bg-slate-100 p-1 rounded-lg">
                        {(['BENSIN', 'SOLAR', 'LISTRIK', 'HYBRID'] as const).map(bb => (
                          <button
                            id={`fuel-btn-${bb}`}
                            key={bb}
                            type="button"
                            onClick={() => handleUpdateStepData({ bahan_bakar: bb })}
                            className={`flex-grow text-center font-bold text-[10px] py-2 rounded-md ${
                              activeInspection.bahan_bakar === bb
                                ? 'bg-indigo-650 text-white'
                                : 'text-gray-500 hover:text-gray-800'
                            }`}
                          >
                            {bb}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        CC Mesin
                      </label>
                      <input
                        id="form-cc"
                        type="text"
                        value={activeInspection.cc}
                        onChange={(e) => handleUpdateStepData({ cc: e.target.value })}
                        placeholder="1500"
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Bebas Banjir? (Ya / Tidak)
                      </label>
                      <div className="flex bg-slate-100 p-1 rounded-lg max-w-[240px]">
                        <button
                          id="btn-bebas-banjir-ya"
                          type="button"
                          onClick={() => handleUpdateStepData({ bebas_banjir: true })}
                          className={`flex-grow text-center font-bold text-xs py-2 rounded-md ${
                            activeInspection.bebas_banjir === true ? 'bg-emerald-600 text-white' : 'text-gray-500'
                          }`}
                        >
                          Ya
                        </button>
                        <button
                          id="btn-bebas-banjir-tidak"
                          type="button"
                          onClick={() => handleUpdateStepData({ bebas_banjir: false })}
                          className={`flex-grow text-center font-bold text-xs py-2 rounded-md ${
                            activeInspection.bebas_banjir === false ? 'bg-yellow-600 text-white' : 'text-gray-500'
                          }`}
                        >
                          Bukan
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Bebas Tabrakan Keras? (Ya / Tidak)
                      </label>
                      <div className="flex bg-slate-100 p-1 rounded-lg max-w-[240px]">
                        <button
                          id="btn-bebas-tabrak-ya"
                          type="button"
                          onClick={() => handleUpdateStepData({ bebas_tabrak: true })}
                          className={`flex-grow text-center font-bold text-xs py-2 rounded-md ${
                            activeInspection.bebas_tabrak === true ? 'bg-emerald-600 text-white' : 'text-gray-500'
                          }`}
                        >
                          Ya
                        </button>
                        <button
                          id="btn-bebas-tabrak-tidak"
                          type="button"
                          onClick={() => handleUpdateStepData({ bebas_tabrak: false })}
                          className={`flex-grow text-center font-bold text-xs py-2 rounded-md ${
                            activeInspection.bebas_tabrak === false ? 'bg-red-650 text-white' : 'text-gray-500'
                          }`}
                        >
                          Bukan
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Paint Thickness */}
              {activeStep === 2 && (
                <PaintThicknessSection
                  data={activeInspection.paintThickness || { rata_rata_keseluruhan: 0, components: [] }}
                  onChange={(paintData) => handleUpdateStepData({ paintThickness: paintData })}
                />
              )}

              {/* STEP 3: Exterior */}
              {activeStep === 3 && (
                <InspectionListSection
                  sectionType="exterior"
                  items={activeInspection.exterior || []}
                  catatanGeneral={activeInspection.catatan_inspector || ''}
                  onChangeItems={(updated) => handleUpdateStepData({ exterior: updated })}
                  onChangeCatatanGeneral={(text) => handleUpdateStepData({ catatan_inspector: text })}
                />
              )}

              {/* STEP 4: Interior */}
              {activeStep === 4 && (
                <InspectionListSection
                  sectionType="interior"
                  items={activeInspection.interior?.items || []}
                  catatanGeneral={activeInspection.interior?.catatan_general || ''}
                  onChangeItems={(updated) => handleUpdateStepData({
                    interior: { ...activeInspection.interior!, items: updated }
                  })}
                  onChangeCatatanGeneral={(text) => handleUpdateStepData({
                    interior: { ...activeInspection.interior!, catatan_general: text }
                  })}
                />
              )}

              {/* STEP 5: Mechanical */}
              {activeStep === 5 && (
                <InspectionListSection
                  sectionType="mechanical"
                  items={activeInspection.mechanical?.items || []}
                  catatanGeneral={activeInspection.mechanical?.catatan_general || ''}
                  onChangeItems={(updated) => handleUpdateStepData({
                    mechanical: { ...activeInspection.mechanical!, items: updated }
                  })}
                  onChangeCatatanGeneral={(text) => handleUpdateStepData({
                    mechanical: { ...activeInspection.mechanical!, catatan_general: text }
                  })}
                />
              )}

              {/* STEP 6: Chassis */}
              {activeStep === 6 && (
                <InspectionListSection
                  sectionType="chassis"
                  items={activeInspection.chassis?.items || []}
                  catatanGeneral={activeInspection.chassis?.catatan_general || ''}
                  onChangeItems={(updated) => handleUpdateStepData({
                    chassis: { ...activeInspection.chassis!, items: updated }
                  })}
                  onChangeCatatanGeneral={(text) => handleUpdateStepData({
                    chassis: { ...activeInspection.chassis!, catatan_general: text }
                  })}
                />
              )}

              {/* STEP 7: Test Drive */}
              {activeStep === 7 && (
                <InspectionListSection
                  sectionType="testDrive"
                  items={activeInspection.testDrive?.items || []}
                  catatanGeneral={activeInspection.testDrive?.catatan_general || ''}
                  onChangeItems={(updated) => handleUpdateStepData({
                    testDrive: { ...activeInspection.testDrive!, items: updated }
                  })}
                  onChangeCatatanGeneral={(text) => handleUpdateStepData({
                    testDrive: { ...activeInspection.testDrive!, catatan_general: text }
                  })}
                />
              )}

              {/* STEP 8: Foto Kendaraan (6 standard photo fields) */}
              {activeStep === 8 && (
                <div className="space-y-6">
                  <div className="border-b pb-3.5 mb-2">
                    <h4 className="text-base font-bold text-slate-800">Langkah 8: Foto Kendaraan Standar</h4>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">Wajib melampirkan minimal 6 foto orisinal berikut sebelum pengajuan.</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                    {['Kiri Depan', 'Kanan Depan', 'Kanan Belakang', 'Kiri Belakang', 'Interior', 'Mesin'].map((label) => {
                      const photo = (activeInspection.photos || []).find(p => p.sub_label === label && p.category === 'vehicle_exterior');
                      
                      return (
                        <div key={label} className="bg-slate-50 border rounded-xl p-4 text-center flex flex-col justify-between aspect-square relative shadow-sm">
                          {photo ? (
                            <div className="relative group w-full h-[60%] border border-gray-100 rounded-lg overflow-hidden flex items-center justify-center bg-white mb-2">
                              <img
                                src={photo.file_url}
                                alt={label}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <button
                                onClick={() => {
                                  const filtered = (activeInspection.photos || []).filter(p => p.id !== photo.id);
                                  handleUpdateStepData({ photos: filtered });
                                }}
                                className="absolute top-1 right-1 bg-red-650 text-white rounded-full p-1 border hover:bg-slate-900 shadow-lg"
                                title="Hapus Foto"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="w-full h-[60%] rounded-lg border-2 border-dashed border-gray-250 flex flex-col items-center justify-center py-4 bg-slate-100/50 mb-2">
                              <Camera className="w-6 h-6 text-slate-350" />
                              <span className="text-[10px] text-gray-400 mt-1">Kosong</span>
                            </div>
                          )}

                          <p className="text-xs font-bold text-gray-700">{label}</p>
                          
                          <button
                            id={`snaphoto-ext-${label.replace(/\s/g, '_')}`}
                            type="button"
                            onClick={() => handleOpenWebcam('vehicle_exterior', label)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] py-1.5 rounded-lg w-full flex items-center justify-center space-x-1 uppercase tracking-wider cursor-pointer mt-2"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Kamera</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 9: Foto Dokumen */}
              {activeStep === 9 && (
                <div className="space-y-6">
                  <div className="border-b pb-3">
                    <h4 className="text-base font-bold text-slate-700">Langkah 9: Foto Dokumen Legalitas</h4>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    {['STNK', 'BPKB'].map((label) => {
                      const photo = (activeInspection.photos || []).find(p => p.sub_label === label && p.category === 'vehicle_document');
                      return (
                        <div key={label} className="bg-slate-50 border rounded-xl p-4 text-center flex flex-col justify-between aspect-square relative shadow-sm">
                          {photo ? (
                            <div className="relative group w-full h-[60%] border border-gray-150 rounded-lg overflow-hidden flex items-center justify-center bg-white mb-2">
                              <img src={photo.file_url} alt={label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                              <button
                                onClick={() => {
                                  const filtered = (activeInspection.photos || []).filter(p => p.id !== photo.id);
                                  handleUpdateStepData({ photos: filtered });
                                }}
                                className="absolute top-1 right-1 bg-red-650 text-white rounded-full p-1 shadow-lg"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="w-full h-[60%] rounded-lg border-2 border-dashed border-gray-250 flex flex-col items-center justify-center py-4 bg-slate-100/50 mb-2">
                              <Camera className="w-6 h-6 text-slate-350" />
                              <span className="text-[10px] text-gray-400 mt-1">Belum diunggah</span>
                            </div>
                          )}
                          <p className="text-xs font-bold text-gray-700">{label}</p>
                          <button
                            id={`snaphoto-doc-${label}`}
                            type="button"
                            onClick={() => handleOpenWebcam('vehicle_document', label)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] py-1.5 rounded-lg w-full flex items-center justify-center space-x-1 cursor-pointer mt-2"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Kamera</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 10: Foto Kelengkapan Unit */}
              {activeStep === 10 && (
                <div className="space-y-6">
                  <div className="border-b pb-3">
                    <h4 className="text-base font-bold text-slate-700">Langkah 10: Foto Aksesoris & Kelengkapan</h4>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {['Odometer', 'Head Unit Audio', 'Bagasi', 'Ban Cadangan'].map((label) => {
                      const photo = (activeInspection.photos || []).find(p => p.sub_label === label && p.category === 'unit_completeness');
                      return (
                        <div key={label} className="bg-slate-50 border rounded-xl p-4 text-center flex flex-col justify-between aspect-square relative shadow-sm">
                          {photo ? (
                            <div className="relative group w-full h-[60%] border border-gray-150 rounded-lg overflow-hidden flex items-center justify-center bg-white mb-2">
                              <img src={photo.file_url} alt={label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                              <button
                                onClick={() => {
                                  const filtered = (activeInspection.photos || []).filter(p => p.id !== photo.id);
                                  handleUpdateStepData({ photos: filtered });
                                }}
                                className="absolute top-1 right-1 bg-red-650 text-white rounded-full p-1 shadow-lg"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="w-full h-[60%] rounded-lg border-2 border-dashed border-gray-250 flex flex-col items-center justify-center py-4 bg-slate-100/50 mb-2">
                              <Camera className="w-6 h-6 text-slate-350" />
                              <span className="text-[10px] text-gray-400 mt-1">Kosong</span>
                            </div>
                          )}
                          <p className="text-xs font-bold text-gray-700">{label}</p>
                          <button
                            id={`snaphoto-unit-${label.replace(/\s/g, '_')}`}
                            type="button"
                            onClick={() => handleOpenWebcam('unit_completeness', label)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] py-1.5 rounded-lg w-full flex items-center justify-center space-x-1 pointer-events-auto cursor-pointer mt-2"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Ambil</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 11: Foto Detail Kerusakan */}
              {activeStep === 11 && (
                <div className="space-y-6">
                  <div className="border-b pb-3.5 mb-2 flex items-center justify-between">
                    <div>
                      <h4 className="text-base font-bold text-slate-800">Langkah 11: Foto Detail Kerusakan</h4>
                      <p className="text-xs text-gray-400 font-mono mt-0.5">Auto-generate dari komponen non-normal yang Anda input sebelumnya.</p>
                    </div>
                  </div>

                  {/* Extract active components that entered abnormal state */}
                  {(() => {
                    const damagedList: { id: string; name: string; sectionName: string; cond: string }[] = [];
                    // Paint thickness
                    if (activeInspection.paintThickness?.components) {
                      activeInspection.paintThickness.components.forEach(c => {
                        if (c.kondisi === 'TidakNormal') {
                          damagedList.push({ id: c.id, name: c.nama_komponen, sectionName: 'Ketebalan Cat', cond: 'Ketebalan Cat Tidak Normal' });
                        }
                      });
                    }
                    // Exterior
                    if (activeInspection.exterior) {
                      activeInspection.exterior.forEach(i => {
                        if (i.kondisi !== 'Normal') {
                          damagedList.push({ id: i.id, name: i.komponen, sectionName: 'Eksterior', cond: i.kondisi });
                        }
                      });
                    }
                    // Interior
                    if (activeInspection.interior?.items) {
                      activeInspection.interior.items.forEach(i => {
                        if (i.kondisi !== 'Normal') {
                          damagedList.push({ id: i.id, name: i.komponen, sectionName: 'Interior', cond: i.kondisi });
                        }
                      });
                    }
                    // Mechanical
                    if (activeInspection.mechanical?.items) {
                      activeInspection.mechanical.items.forEach(i => {
                        if (i.kondisi !== 'Normal') {
                          damagedList.push({ id: i.id, name: i.komponen, sectionName: 'Mekanikal', cond: i.kondisi });
                        }
                      });
                    }

                    if (damagedList.length === 0) {
                      return (
                        <div className="p-8 text-center bg-emerald-50 text-emerald-900 border border-emerald-100 rounded-xl font-semibold text-xs flex items-center justify-center space-x-2">
                          <Check className="w-5 h-5 text-emerald-600" />
                          <span>Tidak ada part rusak terdeteksi! Klik Next untuk melanjutkan.</span>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-4">
                        {damagedList.map((dmg) => {
                          const cameraLabel = `${dmg.name} > ${dmg.cond}`;
                          const photo = (activeInspection.photos || []).find(p => p.sub_label === cameraLabel && p.category === 'damage_detail');
                          
                          return (
                            <div key={dmg.id} className="p-4 bg-slate-50 border rounded-xl flex items-center justify-between shadow-sm">
                              <div>
                                <span className="text-[9px] uppercase font-mono font-bold text-red-500 bg-red-50 border border-red-200. px-2 py-0.5 rounded-full">{dmg.sectionName}</span>
                                <h5 className="font-bold text-sm text-gray-800 mt-1.5">{dmg.name}</h5>
                                <p className="text-xs text-gray-400 font-mono mt-0.5">Kondisi: {dmg.cond}</p>
                              </div>

                              <div className="flex items-center space-x-3">
                                {photo && (
                                  <div className="w-12 h-12 border rounded-lg overflow-hidden flex items-center justify-center bg-white relative">
                                    <img src={photo.file_url} alt="Damage" referrerPolicy="no-referrer" className="w-[100%] h-[100%] object-cover" />
                                  </div>
                                )}
                                <button
                                  id={`snaphoto-dmg-${dmg.id}`}
                                  type="button"
                                  onClick={() => handleOpenWebcam('damage_detail', cameraLabel)}
                                  className="bg-red-600 hover:bg-slate-900 text-white font-semibold text-xs px-3.5 py-2 rounded-lg py-2.5 flex items-center space-x-1 cursor-pointer transition-colors"
                                >
                                  <Camera className="w-4 h-4" />
                                  <span>{photo ? 'Ulang' : 'Foto'}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* STEP 12: Grading & Harga */}
              {activeStep === 12 && (
                <div className="space-y-6">
                  <div className="border-b pb-3">
                    <h4 className="text-base font-bold text-slate-700">Langkah 12: Grading Final & Estimasi Harga</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-5 rounded-2xl border border-gray-150">
                    {/* Realtime Grade indicator */}
                    <div className="flex flex-col items-center justify-center text-center p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
                      <h4 className="text-xs font-mono font-bold uppercase text-gray-400">Total Grade Terkalkulasi</h4>
                      <span className="w-16 h-16 bg-indigo-650 border border-indigo-400 text-white flex items-center justify-center text-3xl font-extrabold rounded-2xl font-mono mt-3.5">
                        {activeInspection.total_grade || '-'}
                      </span>
                      <p className="text-xs text-gray-400 mt-2 font-mono">Formula: Rata-rata 4 Kategori</p>
                    </div>

                    {/* Manual overrides */}
                    <div>
                      <label className="flex items-center space-x-2 text-xs font-semibold text-gray-700 cursor-pointer">
                        <input
                          id="manual-override-checkbox"
                          type="checkbox"
                          checked={activeInspection.grade_overridden || false}
                          onChange={(e) => handleUpdateStepData({ grade_overridden: e.target.checked })}
                          className="rounded border-gray-305 text-indigo-600 focus:ring-indigo-300 w-4 h-4"
                        />
                        <span>Lakukan Koreksi Grade (Override) Manusia</span>
                      </label>

                      {activeInspection.grade_overridden && (
                        <div className="mt-3.5 space-y-3.5 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
                          <div>
                            <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase">Pilih Grade Baru*</label>
                            <select
                              id="override-grade-select"
                              value={activeInspection.total_grade}
                              onChange={(e) => handleUpdateStepData({ total_grade: e.target.value as Grade })}
                              className="w-full text-xs border border-gray-300 bg-white rounded-lg p-2 font-bold mt-1"
                            >
                              <option value="A">Grade A (Sangat Baik)</option>
                              <option value="B">Grade B (Baik)</option>
                              <option value="C">Grade C (Cukup)</option>
                              <option value="D">Grade D (Kurang Baik)</option>
                              <option value="E">Grade E (Buruk)</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase">Alasan Otoritatif Override*</label>
                            <input
                              id="override-reason-input"
                              type="text"
                              value={activeInspection.grade_override_reason || ''}
                              onChange={(e) => handleUpdateStepData({ grade_override_reason: e.target.value })}
                              placeholder="Masukkan alasan koreksi terperinci..."
                              className="w-full text-xs font-sans border border-gray-300 bg-white rounded-lg px-2.5 py-1.5 mt-1 text-slate-800"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Pricing Inputs */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-150">
                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                        Harga Penawaran Minimum (Rp)*
                      </label>
                      <input
                        id="form-harga-min"
                        type="number"
                        value={activeInspection.harga_min || ''}
                        onChange={(e) => handleUpdateStepData({ harga_min: parseInt(e.target.value) || 0 })}
                        className="w-full text-sm font-semibold text-[#1A2B4A] font-mono border border-gray-250 bg-white rounded-lg px-3.5 py-2.5"
                        placeholder="Cth: 195000000"
                      />
                      <span className="text-[10px] font-mono text-gray-400 mt-1 block">Formatted: {formatRupiah(activeInspection.harga_min)}</span>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                        Harga Penawaran Maksimum (Rp)*
                      </label>
                      <input
                        id="form-harga-max"
                        type="number"
                        value={activeInspection.harga_max || ''}
                        onChange={(e) => handleUpdateStepData({ harga_max: parseInt(e.target.value) || 0 })}
                        className="w-full text-sm font-semibold text-[#1A2B4A] font-mono border border-gray-250 bg-white rounded-lg px-3.5 py-2.5"
                        placeholder="Cth: 215000000"
                      />
                      <span className="text-[10px] font-mono text-gray-400 mt-1 block">Formatted: {formatRupiah(activeInspection.harga_max)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 13: Review & Submit */}
              {activeStep === 13 && (
                <div className="space-y-6">
                  <div className="border-b pb-3.5 mb-2">
                    <h4 className="text-base font-bold text-slate-800">Langkah 13: Konfirmasi Peninjauan Sesi</h4>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">Harap tinjau kembali ringkasan pemeriksaan teknis sebelum dikirimkan ke supervisor.</p>
                  </div>

                  <div className="bg-slate-50 p-5 rounded-2xl border border-gray-150 space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                      <div>
                        <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Nomor Polisi</p>
                        <p className="font-bold text-slate-800 mt-0.5">{activeInspection.no_polisi}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Inspektor Penanggung Jawab</p>
                        <p className="font-bold text-slate-800 mt-0.5">{activeInspection.inspector_name}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Cabang Sesi</p>
                        <p className="font-bold text-slate-800 mt-0.5">{activeInspection.lokasi_inspeksi}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Grade Final Otomatis</p>
                        <p className="font-extrabold text-indigo-700 font-mono mt-0.5">{activeInspection.total_grade || '-'}</p>
                      </div>
                    </div>

                    <div className="bg-white border rounded-xl p-3.5 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2 text-slate-700">
                        <CheckSquare className="w-5 h-5 text-emerald-500" />
                        <span>Foto Dokumentasi Terlampir</span>
                      </div>
                      <span className="font-mono font-black text-slate-800">{(activeInspection.photos || []).length} Foto</span>
                    </div>
                  </div>

                  <div className="flex justify-end mt-4">
                    <button
                      id="submit-session-final-btn"
                      type="button"
                      onClick={() => setShowConfirmModal(true)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-8 py-4 rounded-xl cursor-pointer shadow-md tracking-wide"
                    >
                      Ajukan Laporan Akhir (Submit)
                    </button>
                  </div>
                </div>
              )}

            </div>

            {/* Pagination Back/Next controls */}
            <div className="mt-8 flex justify-between">
              <button
                id="pagination-prev"
                onClick={handlePrevStep}
                disabled={activeStep === 1}
                className={`flex items-center space-x-1 text-slate-600 hover:text-slate-900 border rounded-xl py-3 px-5 transition-all text-sm font-semibold bg-white cursor-pointer ${
                  activeStep === 1 ? 'opacity-40 cursor-not-allowed' : 'active:scale-95'
                }`}
              >
                <ChevronLeft className="w-4.5 h-4.5" />
                <span>Sebelumnya</span>
              </button>

              <button
                id="pagination-next"
                onClick={handleNextStep}
                disabled={activeStep === 13}
                className={`flex items-center space-x-1 text-white bg-[#1A2B4A] hover:bg-slate-950 rounded-xl py-3 px-5 transition-all text-sm font-semibold cursor-pointer ${
                  activeStep === 13 ? 'opacity-40 cursor-not-allowed' : 'active:scale-95'
                }`}
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Submission confirmation modal dialog */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 border border-gray-100 shadow-2xl space-y-4">
            <h4 className="text-base font-bold text-slate-800">Kirimkan Sesi Sekarang?</h4>
            <p className="text-xs text-gray-400 font-sans leading-relaxed">
              Anda mengajukan hasil pemeriksaan kendaraan ini secara resmi ke supervisor. Setelah diajukan, status berubah ke 'Waiting Review' dan draf tidak dapat diubah lagi.
            </p>
            <div className="flex space-x-2.5 pt-2">
              <button
                id="confirm-submit-ok"
                onClick={handleSubmitFinalInspection}
                className="flex-grow bg-[#1A2B4A] hover:bg-slate-950 text-white font-bold text-xs py-3 rounded-xl transition-all shadow cursor-pointer uppercase"
              >
                Ya, Kirim Sekarang
              </button>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="bg-gray-150 hover:bg-gray-200 text-gray-800 font-semibold text-xs py-3 px-5 rounded-xl cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submission success screen overlay */}
      {showSuccessScreen && (
        <div className="fixed inset-0 z-50 bg-[#1A2B4A] flex flex-col items-center justify-center text-white p-4">
          <div className="w-[84px] h-[84px] bg-emerald-500 rounded-3xl flex items-center justify-center shadow-lg text-white mb-6">
            <Sparkles className="w-10 h-10 animate-bounce" />
          </div>
          <h3 className="text-2xl font-black tracking-tight mb-2 text-center">Inspeksi Selesai Diajukan!</h3>
          <p className="text-xs text-slate-350 max-w-sm text-center font-sans leading-normal mb-8">
            Laporan sesi teknis berhasil diunggah ke database awan otosure ACV. Antrean validasi Anda terdaftar untuk direview oleh Supervisor.
          </p>
          <div className="flex flex-col space-y-3.5 w-full max-w-[280px]">
            <button
              id="success-back-btn"
              onClick={() => {
                setShowSuccessScreen(false);
                setCurrentView('dashboard');
              }}
              className="bg-white hover:bg-slate-50 text-[#1A2B4A] font-bold text-xs py-3.5 rounded-xl cursor-pointer text-center tracking-wider block"
            >
              KEMBALI KE BERANDA
            </button>
          </div>
        </div>
      )}

      {/* Simulated camera active overlay modal */}
      {activeCameraLabel !== null && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between items-center p-6 text-white text-sans">
          <div className="w-full flex justify-between items-center bg-slate-900/60 p-4 rounded-xl border border-slate-800">
            <div>
              <p className="text-[10px] font-mono tracking-wider font-bold text-slate-400">Kamera Sesi otosure ACV</p>
              <p className="text-xs font-semibold">{activeCameraLabel}</p>
            </div>
            <button
              onClick={handleCloseWebcam}
              className="p-1.5 bg-slate-800 rounded-full border border-slate-700 hover:bg-red-650"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Viewfinder frame */}
          <div className="relative w-full max-w-md aspect-video border-2 border-dashed border-slate-600 rounded-2xl overflow-hidden bg-slate-900/90 flex items-center justify-center">
            {webcamAvailable ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="p-8 text-center bg-slate-950/50 rounded-xl space-y-2.5">
                <ShieldAlert className="w-8 h-8 text-indigo-400 mx-auto" />
                <h5 className="text-xs font-bold font-sans">Simulasi Pengambilan Gambar Aktif</h5>
                <p className="text-[10px] text-gray-500 max-w-[240px]">
                  Webcam dinonaktifkan / tidak terdeteksi dalam iframe AI Studio. Klik 'Capture' untuk menghasilkan foto simulasi otosure ACV yang estetis secara instan.
                </p>
              </div>
            )}
            
            {/* Overlay grid lines */}
            <div className="absolute inset-0 pointer-events-none border border-slate-700/20 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="border border-slate-600/10"></div>
              ))}
            </div>
          </div>

          {/* Shutter controls */}
          <div className="w-full max-w-sm flex flex-col items-center space-y-4">
            <button
              id="capture-shutter-btn"
              onClick={handleCaptureWebcam}
              className="w-16 h-16 bg-white hover:bg-slate-100 rounded-full border-4 border-slate-400 shadow-inner cursor-pointer"
              title="Ambil Foto"
            ></button>
            <p className="text-[10px] text-gray-500 font-mono tracking-widest uppercase">Klik untuk menangkap gambar</p>
          </div>
        </div>
      )}

      {/* Indonesian simple visual footer */}
      <footer className="bg-white border-t border-gray-150 py-5 mt-12 print:hidden">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center text-[10px] text-gray-400 font-mono space-y-2 md:space-y-0">
          <p>© 2026 otosure ACV Inspeksi. Hak Cipta Dilindungi Undang-Undang.</p>
          <div className="flex space-x-4">
            <span>Server Container Cloud Run</span>
            <span>Local DB Storage</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
