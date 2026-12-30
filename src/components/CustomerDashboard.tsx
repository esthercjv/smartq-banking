import { supabase } from '../supabaseClient';
import { logoutAndRedirect } from '../logout';
import NotificationBell from './NotificationBell';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { 
  Landmark, 
  CheckCircle2,
  Armchair,
  Menu,
  X,
} from 'lucide-react';

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const [verifiedRole, setVerifiedRole] = useState<string | null>(null);
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState('');
  const [activeTicket, setActiveTicket] = useState<any>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [liveNowServing, setLiveNowServing] = useState<{
    number: string;
    counter: string;
    service: string | null;
  } | null>(null);

  useEffect(() => {
    const verifySession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/login');
        return;
      }
      setCurrentUserId(session.user.id);

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, email, full_name')
        .eq('id', session.user.id)
        .single();

      if (!profile) {
        await supabase.auth.signOut();
        navigate('/login');
        return;
      }

      if (profile.role !== 'customer') {
        if (profile.role === 'staff') {
          navigate('/queue-control-center');
        } else {
          navigate('/admin-dashboard');
        }
        return;
      }

      setVerifiedRole(profile.role);
      setFullName(profile.full_name ?? '');
      setVerifiedEmail(profile.email ?? '');
      setLoading(false);
    };

    verifySession();
  }, [navigate]);

  useEffect(() => {
    const loadNowServing = async () => {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      // Customers cannot read other people's rows (RLS); use the limited-column RPC.
      const { data: snap, error } = await supabase.rpc('queue_snapshot', {
        p_since: startOfToday.toISOString(),
      });
      const serving = (snap ?? [])
        .filter((r: any) => r.status === 'serving')
        .sort((a: any, b: any) => (a.created_at < b.created_at ? 1 : -1))[0];
      const data: any = serving;

      if (data && !error) {
        const isOwn = !!data.is_mine;
        setLiveNowServing({
          number: data.ticket_number,
          counter: data.counter_id || 'Counter',
          service: isOwn ? data.service_name || 'Banking Service' : null,
        });
      } else {
        setLiveNowServing(null);
      }
    };

    loadNowServing();
    // RLS hides other customers' changes from realtime, so poll as well.
    const nowServingPoll = setInterval(loadNowServing, 5000);

    // Real-time subscription — updates instantly when queue changes
    const channel = supabase
      .channel('now-serving-live')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'queues'
      }, () => {
        loadNowServing();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      clearInterval(nowServingPoll);
    };
  }, [currentUserId]);

  useEffect(() => {
    const loadTicket = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('queues')
        .select('*')
        .eq('user_id', user.id)
        .in('status', ['waiting', 'serving'])
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) {
        console.error('Error loading ticket:', error.message);
        return;
      }

      if (data && data.length > 0) {
        const row = data[0];
        setActiveTicket({
          number: row.ticket_number,
          service: row.service_name,
          waitingAhead: row.waiting_ahead,
          estimatedWait: row.estimated_wait,
          status: row.status,
          customerName: row.customer_name,
          phone: row.phone,
          issuedTime: row.issued_time,
          id: row.id,
          created_at: row.created_at,
        });
        return;
      }
      setActiveTicket(null);
      localStorage.removeItem('activeTicket');
    };
    loadTicket();
  }, []);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let interval: ReturnType<typeof setInterval> | null = null;

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      channel = supabase
        .channel('customer-dashboard-ticket')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'queues',
          filter: `user_id=eq.${user.id}`,
        }, () => {
          const loadTicket = async () => {
            const { data, error } = await supabase
              .from('queues')
              .select('*')
              .eq('user_id', user.id)
              .in('status', ['waiting', 'serving'])
              .order('created_at', { ascending: false })
              .limit(1);
            if (error) {
              console.error('Error loading ticket:', error.message);
              return;
            }
            if (data && data.length > 0) {
              const row = data[0];
              setActiveTicket({
                number: row.ticket_number,
                service: row.service_name,
                waitingAhead: row.waiting_ahead,
                estimatedWait: row.estimated_wait,
                status: row.status,
                customerName: row.customer_name,
                phone: row.phone,
                issuedTime: row.issued_time,
                id: row.id,
                created_at: row.created_at,
              });
            } else {
              setActiveTicket(null);
              localStorage.removeItem('activeTicket');
            }
          };
          loadTicket();
        })
        .subscribe();
    });

    interval = setInterval(async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase
        .from('queues')
        .select('*')
        .eq('user_id', user.id)
        .in('status', ['waiting', 'serving'])
        .order('created_at', { ascending: false })
        .limit(1);
      if (error) {
        console.error('Error loading ticket:', error.message);
        return;
      }
      if (data && data.length > 0) {
        const row = data[0];
        // live waiting ahead count
        if (row.status === 'waiting') {
          const startOfToday = new Date();
          startOfToday.setHours(0, 0, 0, 0);
          const { data: count } = await supabase.rpc('queue_waiting_ahead', {
            p_since: startOfToday.toISOString(),
            p_before: row.created_at,
          });
          setActiveTicket({
            number: row.ticket_number,
            service: row.service_name,
            waitingAhead: count ?? 0,
            estimatedWait: row.estimated_wait,
            status: row.status,
            customerName: row.customer_name,
            phone: row.phone,
            issuedTime: row.issued_time,
            id: row.id,
            created_at: row.created_at,
          });
        } else {
          setActiveTicket({
            number: row.ticket_number,
            service: row.service_name,
            waitingAhead: row.waiting_ahead,
            estimatedWait: row.estimated_wait,
            status: row.status,
            customerName: row.customer_name,
            phone: row.phone,
            issuedTime: row.issued_time,
            id: row.id,
            created_at: row.created_at,
          });
        }
      } else {
        setActiveTicket(null);
        localStorage.removeItem('activeTicket');
      }
    }, 10000);

    return () => {
      if (channel) supabase.removeChannel(channel);
      if (interval) clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const loadNotifications = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('queues')
        .select('ticket_number, status, service_name, estimated_wait')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (data && data.length > 0) {
        const notifs = data.map(ticket => ({
          id: ticket.ticket_number,
          message: ticket.status === 'serving'
            ? `Your ticket ${ticket.ticket_number} is now being served! Please proceed to the counter.`
            : ticket.status === 'waiting'
            ? `Your ticket ${ticket.ticket_number} for ${ticket.service_name} is in queue. Est. wait: ${ticket.estimated_wait} mins.`
            : ticket.status === 'no_show'
            ? `Your ticket ${ticket.ticket_number} was marked as no-show.`
            : ticket.status === 'cancelled'
            ? `Your ticket ${ticket.ticket_number} was cancelled.`
            : `Your ticket ${ticket.ticket_number} has been completed.`,
          status: ticket.status,
          isNew: ticket.status === 'serving',
        }));
        setNotifications(notifs);
      }
    };

    loadNotifications();

    // Real-time — notify customer when their ticket status changes
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      channel = supabase
        .channel('customer-notifications')
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'queues',
          filter: `user_id=eq.${user.id}`
        }, (payload: any) => {
          loadNotifications();
          if (payload.new.status === 'serving') {
            setShowNotifications(true); // auto-open when called
          }
        })
        .subscribe();
    });

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const unreadCount = notifications.filter(n => n.isNew).length;

  const firstName = (fullName || verifiedEmail.split('@')[0]).split(' ')[0];
  const displayName = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();

  const [cancelError, setCancelError] = useState<string | null>(null);
  const handleCancelTicket = async () => {
    if (!activeTicket?.id) return;
    setCancelError(null);
    const { data: cancelled, error } = await supabase
      .from('queues')
      .update({ status: 'cancelled', completed_at: new Date().toISOString() })
      .eq('id', activeTicket.id)
      .eq('status', 'waiting')
      .select();

    if (error || !cancelled || cancelled.length === 0) {
      setCancelError('Could not cancel. Your ticket may already have been called.');
      setTimeout(() => setCancelError(null), 5000);
      return;
    }

    localStorage.removeItem('activeTicket');
    setActiveTicket(null);
    window.location.reload();
  };

  const handleLogout = async () => {
    await logoutAndRedirect(navigate, '/login');
  };

  if (loading) return (
    <div className="min-h-dvh bg-[#F2F2F2] flex items-center justify-center">
      <p className="text-sm text-on-surface-variant font-medium animate-pulse">Loading...</p>
    </div>
  );

  if (!verifiedRole) {
    return (
      <div className="min-h-dvh bg-[#F2F2F2] flex items-center justify-center">
        <p className="text-sm text-on-surface-variant font-medium animate-pulse">
          Verifying session...
        </p>
      </div>
    );
  }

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
            className="flex items-center gap-3 p-3 rounded-xl font-semibold text-xs text-left transition-all active:scale-[0.98] cursor-pointer text-on-secondary-container bg-secondary-container shadow-md"
          >
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/queue-registration')}
            className="flex items-center gap-3 p-3 rounded-xl font-medium text-xs text-left transition-all active:scale-[0.98] cursor-pointer text-on-primary-fixed-variant hover:bg-white/5 text-blue-100/60"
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
              className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-error-container hover:bg-error text-on-error-container hover:text-white font-bold text-xs transition-all cursor-pointer"
            >
              <span>Exit Portal</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Top Navigation Shell */}
      <header className="fixed top-0 right-0 h-[60px] w-full lg:ml-[250px] lg:w-[calc(100%-250px)] bg-surface-container-lowest shadow-sm border-b border-outline-variant/65 flex justify-between items-center px-4 md:px-8 z-40">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden tap-icon inline-flex items-center justify-center p-2.5 -ml-1 text-primary hover:bg-surface-container transition-colors cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 sm:gap-4 shrink-0 min-w-0">
          <NotificationBell />

          <div className="hidden sm:block h-8 w-[1px] bg-outline-variant/50" />

          <div className="flex items-center gap-3 min-w-0">
            <div className="text-right hidden sm:block min-w-0 max-w-[140px] md:max-w-[200px]">
              <span className="text-xs font-bold text-primary block capitalize leading-none mb-1 truncate">
                {displayName}
              </span>
              <span className="text-[10px] text-on-surface-variant font-medium block uppercase tracking-wider">
                Customer
              </span>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-container overflow-hidden border-2 border-secondary-container shadow-sm flex items-center justify-center text-white font-bold text-sm shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
     <main className="lg:ml-[250px] pt-[80px] flex-grow min-h-dvh min-w-0 p-4 md:p-8 lg:pt-[100px] bg-[#F2F2F2]">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Page Title Row */}
          <div className="mb-6 flex justify-between items-end">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold leading-tight text-primary">My Dashboard</h2>
              <p className="text-on-surface-variant text-sm font-medium mt-1">
                Welcome back! Here is your current queue status.
              </p>
            </div>
          </div>

          {/* Row 1: KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-[0px_4px_12px_rgba(0,0,0,0.03)] border border-outline-variant/60 flex flex-col gap-2">
              <span className="text-[11px] font-semibold text-outline uppercase tracking-wider">
                My Queue Number
              </span>
              <span className="text-3xl font-extrabold text-primary font-sans tracking-wide">
                {activeTicket ? activeTicket.number : 'None'}
              </span>
            </div>

            <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-[0px_4px_12px_rgba(0,0,0,0.03)] border border-outline-variant/60 flex flex-col gap-2">
              <span className="text-[11px] font-semibold text-outline uppercase tracking-wider">
                Queue Status
              </span>
              <div className="flex items-center">
                {activeTicket ? (
                  <span className="px-3 py-1 bg-secondary-container border border-secondary text-[#584400] font-bold text-xs uppercase tracking-wider rounded-none flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-secondary-fixed-dim rounded-full animate-pulse" />
                    {activeTicket.status}
                  </span>
                ) : (
                  <span className="px-3 py-1 bg-surface-container border border-outline-variant/30 rounded-none text-on-surface-variant text-xs font-bold uppercase tracking-wider">
                    None
                  </span>
                )}
              </div>
            </div>

            <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-[0px_4px_12px_rgba(0,0,0,0.03)] border border-outline-variant/60 flex flex-col gap-2">
              <span className="text-[11px] font-semibold text-outline uppercase tracking-wider">
                Estimated Wait
              </span>
              <span className="text-3xl font-extrabold text-[#755b00]">
                {activeTicket ? `${activeTicket.estimatedWait} mins` : '—'}
              </span>
            </div>
          </div>

          {/* Row 2: Live Display and Ticket */}
          <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 mb-8 items-stretch">

            {/* Live Queue Display */}
            <div className="lg:col-span-6 bg-primary-container rounded-3xl p-5 sm:p-8 shadow-xl flex flex-col justify-between relative overflow-hidden group min-h-[220px] sm:min-h-[300px] min-w-0">
              <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/15 rounded-full -mr-24 -mt-24 blur-3xl group-hover:scale-110 transition-transform duration-700" />

              {liveNowServing ? (
                <>
                  <div className="flex justify-between items-start gap-3 relative z-10 w-full">
                    <div className="min-w-0">
                      <span className="text-secondary-fixed text-xs font-bold tracking-[0.2em] uppercase">
                        Now Serving
                      </span>
                      <div className="text-4xl sm:text-6xl md:text-8xl font-black text-surface-container-lowest mt-2 tracking-tighter hover:scale-105 transition-transform origin-left font-sans break-words max-w-full">
                        {liveNowServing.number}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 bg-on-primary-container/20 px-3 py-1.5 rounded-none border border-on-primary-container/30 backdrop-blur-sm shrink-0">
                      <span className="w-2 h-2 bg-green-500 rounded-full shadow-[0_0_8px_#22c55e] animate-ping" />
                      <span className="text-white text-[10px] font-bold uppercase tracking-widest">
                        Live
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-on-primary-container/35 pt-6 relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 mt-8">
                    <div className="flex items-center gap-3 min-w-0">
                      <Armchair className="w-5 h-5 text-secondary-container shrink-0" />
                      <p className="text-surface-container-lowest font-semibold text-base sm:text-lg break-words min-w-0">
                        {liveNowServing.counter}{liveNowServing.service ? ' — ' : ''}{liveNowServing.service ? <span className="text-secondary-fixed">{liveNowServing.service}</span> : null}
                      </p>
                    </div>
                    <p className="text-xs text-blue-100/40 font-medium">
                      Please proceed when called
                    </p>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-full relative z-10 py-8 text-center gap-3">
                  <p className="text-secondary-fixed text-xs font-bold tracking-[0.2em] uppercase">
                    Now Serving
                  </p>
                  <p className="text-2xl font-bold text-surface-container-lowest/60 font-sans">
                    — —
                  </p>
                  <p className="text-xs text-blue-100/40 font-medium max-w-[200px] leading-relaxed">
                    No customers are currently being served.
                  </p>
                </div>
              )}
            </div>

            {/* My Queue Ticket */}
            <div className="lg:col-span-4 bg-surface-container-lowest rounded-3xl p-5 sm:p-8 shadow-[0px_10px_35px_rgba(0,0,0,0.03)] border border-outline-variant/60 flex flex-col items-center justify-center text-center relative overflow-hidden">
              {!activeTicket ? (
                <div className="flex flex-col items-center w-full">
                  <h3 className="text-xl font-bold text-primary mb-2">No Active Queue</h3>
                  <p className="text-on-surface-variant text-sm font-medium mb-6 px-4">
                    You are not currently in line. Register now to receive your virtual ticket.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/queue-registration')}
                    className="w-full py-4 bg-secondary-container hover:bg-secondary transition-all text-[#584400] hover:text-on-secondary font-bold text-sm rounded-2xl shadow-md cursor-pointer hover:shadow-lg active:scale-[0.98]"
                  >
                    Register Now
                  </button>
                </div>
              ) : (
                <div className="w-full flex flex-col items-center">
                  <div className="w-16 h-16 bg-secondary-container/20 border border-secondary/20 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8 text-secondary" />
                  </div>

                  <span className="text-[10px] font-bold text-outline uppercase tracking-wider bg-surface-container border border-outline-variant/30 px-3 py-1 rounded-none mb-1">
                    Active Virtual Ticket
                  </span>
                  <h4 className="text-xs text-on-surface-variant font-bold uppercase mb-4 tracking-wide max-w-[90%] truncate">
                    {activeTicket.service}
                  </h4>

                  <div className="w-full max-w-[240px] bg-secondary-container rounded-2xl p-6 relative flex flex-col items-center gap-1 shadow-md border border-secondary/20">
                    <div className="absolute top-1/2 -left-3 w-6 h-6 bg-white rounded-full translate-y-[-50%]" />
                    <div className="absolute top-1/2 -right-3 w-6 h-6 bg-white rounded-full translate-y-[-50%]" />

                    <span className="text-[10px] text-[#584400] tracking-widest uppercase font-bold">Your Identifier</span>
                    <span className="text-3xl sm:text-4xl font-extrabold text-[#0A1F44] tracking-wider font-sans my-2 break-all">
                      {activeTicket.number}
                    </span>
                    <div className="w-full border-t border-dashed border-[#584400]/25 my-2" />

                    <div className="flex justify-between w-full text-left text-[#584400]/75 font-semibold text-[11px] mt-1">
                      <div>
                        <span className="block text-[9px] uppercase tracking-wide opacity-70">Issued</span>
                        <span>{activeTicket.issuedTime}</span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[9px] uppercase tracking-wide opacity-70">AHEAD</span>
                        <span>{activeTicket.waitingAhead} Clients</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCancelTicket}
                    disabled={activeTicket.status !== 'waiting'}
                    className="mt-6 px-4 py-2.5 text-xs font-bold text-outline hover:text-error transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Cancel Virtual Ticket
                  </button>
                  {cancelError && (
                    <p className="mt-2 text-xs font-semibold text-red-600">{cancelError}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}