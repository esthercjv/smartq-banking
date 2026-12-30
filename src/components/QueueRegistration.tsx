import { supabase } from '../supabaseClient';
import { logoutAndRedirect } from '../logout';
import NotificationBell from './NotificationBell';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Landmark, 
  ChevronRight, 
  ArrowRight, 
  ArrowLeft, 
  User as UserIcon, 
  Phone,
  Menu,
  X
} from 'lucide-react';
import { predictWaitMinutes } from '../ml/waitTimeModel';

export default function QueueRegistration() {
  const navigate = useNavigate();

  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [regStep, setRegStep] = useState<1 | 2>(1);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [additionalNote, setAdditionalNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [serviceOptions, setServiceOptions] = useState<{ id: string; name: string; code: string | null; base_wait_minutes: number | null; description: string | null }[]>([]);
  const [loadingServices, setLoadingServices] = useState<boolean>(true);
  const [activeTicketGuard, setActiveTicketGuard] = useState<{ ticket_number: string; status: string } | null>(null);
  const [activeTicketCheckError, setActiveTicketCheckError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const userEmail = localStorage.getItem('userEmail') || '';
  const namePrefix = userEmail.split('@')[0];

  useEffect(() => {
    const loadServices = async () => {
      const rows: { id: string; name: string; code: string | null; base_wait_minutes: number | null; description: string | null }[] = [];
      try {
        let from = 0;
        for (;;) {
          const { data, error } = await supabase
            .from('services')
            .select('id, name, code, base_wait_minutes, description')
            .eq('status', 'active')
            .order('code')
            .order('name')
            .range(from, from + 999);
          if (error) {
            console.error('Failed to load services:', error.message);
            break;
          }
          const batch = (data ?? []) as typeof rows;
          rows.push(...batch);
          if (batch.length < 1000) break;
          from += 1000;
        }
        setServiceOptions(rows);
      } catch (err) {
        console.error('Failed to load services:', err);
      } finally {
        setLoadingServices(false);
      }
    };
    loadServices();
  }, []);

  useEffect(() => {
    const loadAccount = async () => {
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const session = data.session;
        if (!session) { navigate('/login'); return; }

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', session.user.id)
          .single();
        if (profileError) throw profileError;

        const role = profile?.role;
        if (!role) { navigate('/login'); return; }
        if (role === 'staff') { navigate('/queue-control-center'); return; }
        if (role === 'admin' || role === 'manager') { navigate('/admin-dashboard'); return; }
        if (role !== 'customer') { navigate('/login'); return; }
        setUserRole(role);

        // Auto-load customer profile details
        const { data: profileData, error: profileDataError } = await supabase
          .from('profiles')
          .select('full_name, phone')
          .eq('id', session.user.id)
          .single();
        if (profileDataError) throw profileDataError;

        if (profileData) {
          setFullName(profileData.full_name || '');
          setPhoneNumber(profileData.phone || '');
        }

        // Block if user already has an active ticket
        const { data: activeRows, error: activeError } = await supabase
          .from('queues')
          .select('ticket_number, status')
          .eq('user_id', session.user.id)
          .in('status', ['waiting', 'serving'])
          .order('created_at', { ascending: false })
          .limit(1);
        if (activeError) {
          console.error('QueueRegistration: failed to check active ticket', activeError.message);
          setActiveTicketGuard(null);
          setActiveTicketCheckError("We couldn't check whether you already have an active ticket. Please refresh the page and try again.");
          return;
        }
        setActiveTicketCheckError(null);
        setActiveTicketGuard(activeRows?.[0] ?? null);
      } catch (err) {
        console.error('QueueRegistration: failed to load account', err);
        setLoadError('Something went wrong. Please check your connection and try again.');
      } finally {
        setLoading(false);
      }
    };
    loadAccount();
  }, [navigate]);

  if (loading) return (
    <div className="min-h-dvh bg-[#F2F2F2] flex items-center justify-center">
      <p className="text-sm text-on-surface-variant font-medium animate-pulse">Loading...</p>
    </div>
  );

  if (loadError) return (
    <div className="min-h-dvh bg-[#F2F2F2] flex items-center justify-center px-4">
      <p className="text-sm text-on-surface-variant font-medium text-center">{loadError}</p>
    </div>
  );

  if (userRole !== 'customer') return null;

  const currentSelectedService = serviceOptions.find(s => s.id === selectedServiceId) || serviceOptions[0] || null;

  const handleNextStepFromService = () => setRegStep(2);

  const handleIssueTicket = async () => {
    if (!currentSelectedService) return;
    if (activeTicketCheckError) {
      setSubmitError(activeTicketCheckError);
      return;
    }
    if (activeTicketGuard) {
      setSubmitError(`You already have an active ticket (${activeTicketGuard.ticket_number}).`);
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;

      if (!user) {
        navigate('/login');
        return;
      }

      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const { data: aheadCount, error: aheadError } = await supabase.rpc('queue_waiting_ahead', {
        p_since: startOfToday.toISOString(),
      });
      if (aheadError) {
        console.error('Failed to count waiting tickets:', aheadError.message);
        setSubmitError('Could not determine the current queue length. Please try again.');
        return;
      }
      const peopleAhead = aheadCount ?? 0;

      // Estimate from the offline regression model (queue length + hour); same model as the Wait Time Prediction page.
      const estimate = predictWaitMinutes(peopleAhead, new Date().getHours());
      const estimated = Math.max(1, Math.round(estimate));

      const { data: ticket, error } = await supabase.rpc('issue_ticket', {
        p_service_id: currentSelectedService.id,
        p_note: additionalNote || null,
        p_estimated_wait: estimated,
      });

      if (error) {
        console.error('Failed to issue ticket:', error.message);
        const message = error.message?.trim() ?? '';
        const isReadable = error.code === 'P0001' || /already have an active ticket|complete your profile|name and phone/i.test(message);
        setSubmitError(isReadable && message ? message : 'Something went wrong. Please check your connection and try again.');
        return;
      }

      if (!ticket) {
        console.error('issue_ticket returned no row');
        setSubmitError('Failed to issue ticket. Please try again.');
        return;
      }

      localStorage.setItem('activeTicket', JSON.stringify({
        number: ticket.ticket_number,
        service: ticket.service_name,
        waitingAhead: ticket.waiting_ahead,
        estimatedWait: ticket.estimated_wait,
        status: 'Waiting',
        customerName: ticket.customer_name,
        phone: ticket.phone,
        issuedTime: ticket.issued_time,
      }));

      navigate('/customer-dashboard');
    } catch (err) {
      console.error('QueueRegistration: failed to issue ticket', err);
      setSubmitError('Something went wrong. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logoutAndRedirect(navigate, '/login');
  };

  if (userRole !== 'customer') return null;

  return (
    <div className="flex min-h-dvh bg-[#F2F2F2] w-full text-on-surface select-none font-sans">
      
      {mobileNavOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Side Navigation Shell */}
      <aside className={`fixed left-0 top-0 h-dvh w-[250px] max-w-[85vw] bg-primary-container shadow-lg flex flex-col p-4 z-50 transition-transform lg:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden absolute right-3 top-4 z-10 inline-flex items-center justify-center p-3 text-white/70 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="mb-8 px-2 flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-secondary-container rounded-lg flex items-center justify-center shadow-lg">
              <Landmark className="w-6 h-6 text-[#0A1F44]" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">
              Smart<span className="text-secondary-container">Q</span>
            </span>
          </div>
          <p className="text-on-primary-container text-[10px] font-semibold mt-1 tracking-wider opacity-60 uppercase">
            BANK QUEUE MANAGEMENT
          </p>
        </div>

        <nav className="flex flex-col gap-2 flex-grow overflow-y-auto overscroll-contain min-h-0 pr-1" onClick={() => setMobileNavOpen(false)}>
          <button 
            type="button"
            onClick={() => navigate('/customer-dashboard')}
            className="flex items-center gap-3 p-3 rounded-xl font-semibold text-xs text-left transition-all active:scale-[0.98] cursor-pointer text-on-primary-fixed-variant hover:bg-white/5 text-blue-100/60"
          >
            <span>Dashboard</span>
          </button>

          <button 
            type="button"
            onClick={() => navigate('/queue-registration')}
            className="flex items-center gap-3 p-3 rounded-xl font-semibold text-xs text-left transition-all active:scale-[0.98] cursor-pointer text-on-secondary-container bg-secondary-container shadow-md"
          >
            <span>Queue Registration</span>
          </button>

          <button 
            type="button"
            onClick={() => navigate('/status-monitoring')}
            className="flex items-center gap-3 p-3 text-on-primary-fixed-variant hover:bg-white/5 rounded-xl font-medium text-blue-100/60 text-xs text-left transition-colors cursor-pointer"
          >
            <span>Status Monitoring</span>
          </button>

          <button 
            type="button"
            onClick={() => navigate('/wait-time-prediction')}
            className="flex items-center gap-3 p-3 text-on-primary-fixed-variant hover:bg-white/5 rounded-xl font-medium text-blue-100/60 text-xs text-left transition-colors cursor-pointer"
          >
            <span>Wait Time Prediction</span>
          </button>

          <div className="mt-auto border-t border-on-primary-container/20 pt-4 flex flex-col gap-2">
            <button 
              type="button"
              onClick={() => navigate('/my-profile')}
              className="flex items-center gap-3 p-3 text-on-primary-fixed-variant hover:bg-white/5 rounded-xl font-medium text-blue-100/60 text-xs text-left transition-colors cursor-pointer"
            >
              <span>My Profile</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-error-container hover:bg-error text-on-error-container hover:text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <span>Exit Portal</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Top Navigation Shell */}
      <header className="fixed top-0 right-0 h-[60px] w-full lg:ml-[250px] lg:w-[calc(100%-250px)] bg-surface-container-lowest shadow-sm border-b border-outline-variant/65 flex justify-between items-center px-4 md:px-8 z-40">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden tap-icon inline-flex items-center justify-center p-2.5 -ml-1 text-primary hover:bg-surface-container transition-colors shrink-0 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-semibold text-base sm:text-lg text-primary tracking-tight truncate">
            Register for Queue
          </span>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-4 shrink-0 min-w-0">
          <NotificationBell />

          <div className="hidden sm:block h-8 w-[1px] bg-outline-variant/50" />

          <div className="flex items-center gap-3 min-w-0">
            <div className="text-right hidden sm:block min-w-0 max-w-[140px] md:max-w-[200px]">
              <span className="text-xs font-bold text-primary block capitalize leading-none mb-1 truncate">{namePrefix}</span>
              <span className="text-[10px] text-on-surface-variant font-medium block uppercase tracking-wider">Customer</span>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-container overflow-hidden border-2 border-secondary-container shadow-sm flex items-center justify-center text-white font-bold text-sm shrink-0">
              {namePrefix.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="lg:ml-[250px] pt-[80px] flex-grow min-h-dvh min-w-0 p-4 md:p-8 bg-[#F2F2F2]">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-[800px] mx-auto bg-surface-container-lowest rounded-3xl p-4 sm:p-8 shadow-sm border border-outline-variant/60 relative overflow-hidden min-w-0"
        >
          {/* Wizard Steps */}
          <div className="flex items-center justify-between mb-8 pb-6 border-b border-outline-variant/60">
            {[
              { num: 1, label: 'Select Service' },
              { num: 2, label: 'Verify & Ticket' }
            ].map((step, idx, arr) => (
              <div key={step.num} className="flex items-center gap-2 sm:gap-3 flex-1 last:flex-initial min-w-0">
                <div className={`w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center transition-all ${
                  regStep === step.num
                    ? 'bg-secondary-container border border-secondary text-[#584400] scale-[1.05]'
                    : regStep > step.num
                    ? 'bg-green-100 text-green-700'
                    : 'bg-surface-container-low border border-outline-variant/30 text-outline'
                }`}>
                  {regStep > step.num ? '✓' : step.num}
                </div>
                <span className={`text-[11px] sm:text-xs font-bold leading-tight ${regStep === step.num ? 'text-primary' : 'text-outline'}`}>
                  {step.label}
                </span>
                {idx < arr.length - 1 && (
                  <ChevronRight className="w-4 h-4 text-outline/35 flex-grow" />
                )}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {activeTicketGuard && (
              <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-[11px] text-amber-800 font-semibold">
                  You already have an active ticket ({activeTicketGuard.ticket_number}). Cancel it from your dashboard or wait until it is finished.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/customer-dashboard')}
                  className="px-4 py-2 bg-secondary-container text-[#584400] hover:bg-secondary hover:text-on-secondary font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Go to Dashboard
                </button>
              </div>
            )}
            {activeTicketCheckError && (
              <div className="mb-6 text-[11px] text-red-700 font-semibold bg-red-50 border border-red-200 p-3.5 rounded-xl">
                {activeTicketCheckError}
              </div>
            )}
            {regStep === 1 && (
              <motion.div
                key="step-service"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-xl font-bold text-primary mb-1">What service category do you require?</h3>
                  <p className="text-xs text-on-surface-variant font-medium">Select one from our digital counter catalog below:</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {loadingServices ? (
                    <p className="text-xs font-medium text-on-surface-variant animate-pulse col-span-full py-8 text-center">
                      Loading services...
                    </p>
                  ) : serviceOptions.length === 0 ? (
                    <p className="text-xs font-medium text-on-surface-variant col-span-full py-8 text-center">
                      No services are available right now. Please try again later.
                    </p>
                  ) : serviceOptions.map((item) => {
                    const isSelected = currentSelectedService?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedServiceId(item.id)}
                        className={`text-left p-5 rounded-2xl border transition-all flex flex-col justify-between gap-3 min-h-[140px] cursor-pointer ${
                          isSelected 
                            ? 'bg-secondary-container/20 border-secondary ring-1 ring-secondary' 
                            : 'bg-surface-container-low border-outline-variant/40 hover:bg-surface-container'
                        }`}
                      >
                        {item.code && (
                          <span className="self-end text-lg font-bold text-secondary font-sans">{item.code} Queue</span>
                        )}
                        <div>
                          <h4 className="font-bold text-primary text-sm leading-snug mb-1">{item.name}</h4>
                          {item.description && (
                            <p className="text-[11px] text-on-surface-variant leading-relaxed opacity-85">{item.description}</p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex justify-end pt-4 border-t border-outline-variant/40">
                  <button
                    type="button"
                    onClick={handleNextStepFromService}
                    disabled={!currentSelectedService || !!activeTicketGuard || !!activeTicketCheckError}
                    className="w-full sm:w-auto justify-center min-h-[44px] px-6 py-3 bg-secondary-container hover:bg-secondary text-[#584400] hover:text-on-secondary font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span>Proceed to Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {regStep === 2 && (
              <motion.div
                key="step-complete"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-xl font-bold text-primary mb-1">Verify and Issue Ticket</h3>
                  <p className="text-xs text-on-surface-variant font-medium">Please review details before joining the real-time queue:</p>
                </div>

                {(!fullName || !phoneNumber) && (
                  <div className="flex flex-col gap-3 text-[11px] text-amber-700 font-medium bg-amber-500/10 border border-amber-500/20 p-3.5 rounded-xl mb-4">
                    <div className="flex items-start gap-2.5">
                      <span className="shrink-0 mt-0.5">⚠️</span>
                      <span>
                        Your profile is missing some details. Add them below or{' '}
                        <button
                          type="button"
                          onClick={() => navigate('/my-profile')}
                          className="font-bold underline cursor-pointer"
                        >
                          update your profile
                        </button>
                        .
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {!fullName && (
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Full name"
                          className="px-3 py-2 min-h-[44px] rounded-lg border border-amber-500/30 bg-white text-xs text-primary"
                        />
                      )}
                      {!phoneNumber && (
                        <input
                          type="tel"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="Phone number (9-15 digits, + allowed)"
                          className="px-3 py-2 min-h-[44px] rounded-lg border border-amber-500/30 bg-white text-xs text-primary"
                        />
                      )}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const { data: { user } } = await supabase.auth.getUser();
                            if (!user) return;
                            const cleaned = phoneNumber.replace(/[\s-]/g, '');
                            if (cleaned && !/^\+?\d{9,15}$/.test(cleaned)) {
                              setSubmitError('Invalid phone number. Use 9-15 digits, + allowed.');
                              return;
                            }
                            const { error } = await supabase.from('profiles').update({ full_name: fullName, phone: phoneNumber }).eq('id', user.id);
                            if (error) {
                              console.error('Failed to save profile:', error.message);
                              setSubmitError('Something went wrong. Please check your connection and try again.');
                              return;
                            }
                            setSubmitError(null);
                          } catch (err) {
                            console.error('Failed to save profile:', err);
                            setSubmitError('Something went wrong. Please check your connection and try again.');
                          }
                        }}
                        className="px-4 py-2 min-h-[44px] bg-secondary-container text-[#584400] hover:bg-secondary hover:text-on-secondary font-bold text-xs rounded-lg"
                      >
                        Save details
                      </button>
                    </div>
                  </div>
                )}

                <div className="bg-surface-container border border-outline-variant/60 rounded-2xl p-4 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 pb-3 border-b border-outline-variant/40">
                    <span className="text-xs text-outline font-bold">Selected Banking Service</span>
                    <span className="text-xs font-bold text-primary break-words">{currentSelectedService.name}</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 pb-3 border-b border-outline-variant/40">
                    <span className="text-xs text-outline font-bold">Register Candidate</span>
                    <div className="text-left sm:text-right min-w-0">
                      <span className="text-xs font-bold text-primary block break-words">{fullName || 'Not set'}</span>
                      <span className="text-[10px] text-outline font-medium">From your account profile</span>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 pb-3 border-b border-outline-variant/40">
                    <span className="text-xs text-outline font-bold">Verified Contact</span>
                    <div className="text-left sm:text-right min-w-0">
                      <span className="text-xs font-bold text-primary block break-words">{phoneNumber || 'Not set'}</span>
                      <span className="text-[10px] text-outline font-medium">From your account profile</span>
                    </div>
                  </div>
                  {additionalNote.trim() && (
                    <div className="pb-3 border-b border-outline-variant/40">
                      <span className="text-xs text-outline font-bold block mb-1">Service Comment / Notes</span>
                      <p className="text-xs font-medium text-primary italic bg-white/40 p-3 rounded-lg border border-outline-variant/20 leading-relaxed">
                        "{additionalNote}"
                      </p>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-on-surface-variant" htmlFor="additionalNote">
                      Additional Instruction or Service Request
                      <span className="text-outline font-medium ml-1">(Optional)</span>
                    </label>
                    <textarea
                      id="additionalNote"
                      rows={2}
                      value={additionalNote}
                      onChange={(e) => setAdditionalNote(e.target.value)}
                      placeholder="Any specific request for the counter staff..."
                      className="block w-full p-3 bg-surface-container-low border border-outline-variant/60 rounded-xl font-medium text-on-surface placeholder:text-outline-variant/70 focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm resize-none"
                    />
                  </div>
                  <div className="flex items-start gap-2.5 text-[11px] text-on-surface-variant font-medium bg-amber-500/10 border border-amber-500/20 p-3.5 rounded-xl">
                    <span>
                      Virtual queue ticket allocations are live. After issuing this token, keep this app open to get alerts when your turn is near.
                    </span>
                  </div>

                  {submitError && (
                    <div className="text-[11px] text-red-700 font-semibold bg-red-50 border border-red-200 p-3.5 rounded-xl">
                      {submitError}
                    </div>
                  )}
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 pt-4 border-t border-outline-variant/40">
                  <button
                    type="button"
                    onClick={() => setRegStep(1)}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-3 border border-outline-variant/60 text-outline font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 hover:bg-surface-container transition-all cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Service</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleIssueTicket}
                    disabled={isSubmitting || !fullName || !phoneNumber || !currentSelectedService || !!activeTicketGuard || !!activeTicketCheckError}
                    className="w-full sm:w-auto justify-center min-h-[44px] px-6 py-3 bg-secondary-container hover:bg-secondary text-[#584400] hover:text-on-secondary font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <span>{isSubmitting ? 'Issuing Ticket...' : 'Issue Virtual Ticket'}</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </main>
    </div>
  );
}
