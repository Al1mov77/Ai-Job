"use client";
import { useAuthStore } from "@/app/store/authStore";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useState, useEffect, Suspense } from "react";
import { axiosInstance, publicAxiosInstance } from "@/lib/axios";
import { toast } from "sonner";
import PostFeedTab from "@/components/dashboard/PostFeedTab";
import MessagesTab from "@/components/dashboard/MessagesTab";
import AiToolsTab from "@/components/dashboard/AiToolsTab";
import NotificationsTab from "@/components/dashboard/NotificationsTab";

const recommendedPeople = [
  { name: "Marcus Thorne", role: "Cloud Architect", avatar: "MT", gradient: "from-blue-500 to-cyan-400" },
  { name: "Elena Vance", role: "Product Designer", avatar: "EV", gradient: "from-purple-500 to-pink-400" },
  { name: "David Kovic", role: "Backend Engineer", avatar: "DK", gradient: "from-emerald-500 to-teal-400" },
  { name: "Aria Kim", role: "Data Scientist", avatar: "AK", gradient: "from-orange-500 to-amber-400" },
  { name: "Leo Torres", role: "DevOps Engineer", avatar: "LT", gradient: "from-rose-500 to-red-400" },
];

const marketBriefing = [
  { category: "SEMICONDUCTORS", title: "Nvidia reports record growth as AI infrastructure demand peaks.", time: "12 min ago", reads: "142 reads" },
  { category: "REMOTE WORK", title: "New policy shifts in Silicon Valley: The hybrid model evolution.", time: "1 hour ago", reads: "89 reads" },
  { category: "FUNDING", title: "OpenAI competitors secure $2B in Series C rounds this week.", time: "3 hours ago", reads: "256 reads" },
];

const gradients = [
  "from-blue-500 to-cyan-400",
  "from-purple-500 to-pink-400",
  "from-emerald-500 to-teal-400",
  "from-orange-500 to-amber-400",
  "from-rose-500 to-red-400",
  "from-indigo-500 to-violet-400",
  "from-sky-500 to-blue-400",
  "from-fuchsia-500 to-purple-400",
];

function DashboardContent() {
  const { user, logout, loadFromStorage, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState("feed");

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    loadFromStorage();
    setMounted(true);
  }, []);

  const isLoggedIn = mounted && isAuthenticated();

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const [userApplications, setUserApplications] = useState<any[]>([]);
  const [isAppsLoading, setIsAppsLoading] = useState(false);

  useEffect(() => {
    if (activeTab === "applications" && user?.id) {
      const fetchApps = async () => {
        setIsAppsLoading(true);
        try {
          const res = await axiosInstance.get(`/api/JobApplication/by-user/${user.id}`);
          setUserApplications(res.data?.data || res.data || []);
        } catch (err) {
          console.error("Failed to fetch applications:", err);
        } finally {
          setIsAppsLoading(false);
        }
      };
      fetchApps();
    }
  }, [activeTab, user?.id]);

  const formatNumber = (num?: number) => {
    if (num == null) return "0";
    if (num >= 1000) return (num / 1000).toFixed(1) + "k";
    return num.toString();
  };

  const timeAgo = (dateStr: string) => {
    const now = new Date();
    const date = new Date(dateStr);
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diff < 60) return "just now";
    if (diff < 3600) return Math.floor(diff / 60) + "m ago";
    if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
    return Math.floor(diff / 86400) + "d ago";
  };

  const getAvatarForUser = (userId: number) => {
    return gradients[userId % gradients.length];
  };

  const userInitials = (user?.fullName || "G").split(" ").map(n => n[0]).join("").slice(0, 2);

  const sidebarItems = [
    { id: "feed", label: "Feed", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" /></svg> },
    { id: "jobs", label: "Jobs", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.193 23.193 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg> },
    { id: "applications", label: "Applications", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg> },
    { id: "messages", label: "Messages", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg> },
    { id: "notifications", label: "Notifications", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg> },
    { id: "ai", label: "Ai Tools", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg> },
    { id: "profile", label: "Profile", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg> },
  ];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white overflow-x-hidden max-w-[100vw]">
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-[#0a0e1a]/95 backdrop-blur-md px-8 py-3">
        <div className="w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="text-xl font-bold text-white">AIJob</Link>
            <nav className="hidden md:flex gap-6 text-sm">
              <Link href="/candidate/dashboard" className="text-blue-400 border-b-2 border-blue-400 pb-1">Dashboard</Link>
              <Link href="/candidate/jobs" className="text-gray-400 hover:text-white transition">Talent</Link>
              <a href="#" className="text-gray-400 hover:text-white transition">Enterprise</a>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:block relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              <input className="bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm outline-none focus:border-blue-500 w-64" placeholder="Search talent..." />
            </div>
            <button className="p-2 rounded-lg hover:bg-white/5">
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </button>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-xs font-bold cursor-pointer">
              {userInitials}
            </div>
          </div>
        </div>
      </header>

      <div className="pt-16 flex min-h-screen">
        <aside className="hidden lg:flex flex-col w-64 fixed top-16 left-0 bottom-0 border-r border-white/10 p-5 bg-[#0a0e1a]">
          <div className="mb-6">
            <h2 className="text-sm font-semibold text-white tracking-tight">AIJob Platform</h2>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Network Node</p>
          </div>

          <nav className="flex-1 space-y-1">
            {sidebarItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === "profile") {
                    router.push("/candidate/profile");
                  } else if (item.id === "jobs") {
                    router.push("/candidate/jobs");
                  } else {
                    setActiveTab(item.id);
                  }
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                  activeTab === item.id
                    ? "bg-blue-500/10 text-blue-400 border border-blue-500/10"
                    : "text-gray-500 hover:text-white hover:bg-white/5"
                }`}
              >
                {item.icon}
                <span className="font-semibold">{item.label}</span>
              </button>
            ))}
          </nav>

          {isLoggedIn ? (
            <button
              onClick={handleLogout}
              className="mt-2 w-full px-4 py-2.5 text-red-500/60 text-xs font-bold uppercase tracking-widest hover:bg-red-500/10 rounded-xl transition"
            >
              Sign Out
            </button>
          ) : (
            <Link
              href="/auth/login"
              className="mt-2 w-full block text-center px-4 py-2.5 text-blue-400 text-xs font-bold uppercase tracking-widest hover:bg-blue-500/10 rounded-xl transition"
            >
              Sign In
            </Link>
          )}
        </aside>

        <main className="flex-1 lg:pl-64 min-h-screen">
          <div className="flex gap-10 p-6 lg:p-10 min-w-0">
            <div className="flex-1 min-w-0">
              {activeTab === 'feed' && <PostFeedTab />}
              {activeTab === 'notifications' && <NotificationsTab />}
              {activeTab === 'messages' && <MessagesTab />}
              {activeTab === 'ai' && <AiToolsTab />}
              
              {activeTab === 'applications' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between mb-8">
                    <h1 className="text-2xl font-bold tracking-tight">Your Career Journey</h1>
                    <p className="text-gray-500 text-sm font-medium">{userApplications.length} active applications</p>
                  </div>

                  {isAppsLoading ? (
                    <div className="py-20 text-center">
                      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                      <p className="text-gray-500 text-sm">Synchronizing applications...</p>
                    </div>
                  ) : userApplications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                      <div className="w-16 h-16 rounded-3xl bg-white/5 flex items-center justify-center mb-6">
                        <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      </div>
                      <h2 className="text-xl font-bold mb-2">No Active Applications</h2>
                      <p className="text-gray-500 text-sm max-w-xs mx-auto mb-8">You haven't applied to any jobs yet. Browse the talent market to find your next role.</p>
                      <Link href="/candidate/jobs" className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl text-sm font-bold transition shadow-lg shadow-blue-600/20">Browse Jobs</Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 pb-20">
                      {userApplications.map((app) => (
                        <div 
                          key={app.id} 
                          className="bg-white/[0.02] border border-white/[0.05] rounded-[2rem] p-6 flex flex-col md:flex-row items-center justify-between gap-6 hover:bg-white/[0.04] transition-all group"
                        >
                          <div className="flex items-center gap-5">
                            <div className="w-14 h-14 rounded-2xl bg-blue-600/10 flex items-center justify-center text-xl font-black text-blue-400">
                              {app.jobId % 10}
                            </div>
                            <div>
                              <h3 className="text-lg font-bold group-hover:text-blue-400 transition">Job Opportunity #{app.jobId}</h3>
                              <p className="text-gray-500 text-xs font-medium mt-1 uppercase tracking-widest">Applied on {new Date(app.appliedAt).toLocaleDateString()}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-6">
                            <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                              app.status === 'Accepted' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                              app.status === 'Rejected' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                              app.status === 'Interview' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                              'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            }`}>
                              {app.status}
                            </div>
                            <Link 
                                href={`/candidate/jobs/${app.jobId}`}
                                className="px-5 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold transition border border-white/5"
                            >
                                View Job
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <aside className="hidden xl:block w-80 flex-shrink-0 space-y-6">
              <div className="bg-white/[0.02] border border-white/[0.05] rounded-3xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-500">Connections</h3>
                  <button className="text-[10px] text-blue-400 font-bold hover:underline">View all</button>
                </div>
                <div className="space-y-4">
                  {[
                    { name: "Marcus Thorne", role: "Cloud Architect", color: "from-blue-500 to-cyan-400" },
                    { name: "Elena Vance", role: "Product Designer", color: "from-purple-500 to-pink-400" },
                  ].map((person, i) => (
                    <div key={i} className="flex items-center justify-between group cursor-pointer">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${person.color} flex items-center justify-center text-[10px] font-black shadow-lg`}>
                          {person.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white group-hover:text-blue-400 transition">{person.name}</p>
                          <p className="text-[9px] text-gray-600 font-bold uppercase tracking-tight">{person.role}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white/[0.02] border border-white/[0.05] rounded-3xl p-6">
                <div className="flex items-center gap-2 mb-6">
                  <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20"><path d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" /></svg>
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-500">Briefing</h3>
                </div>
                <div className="space-y-4">
                  <div className="group cursor-pointer">
                    <p className="text-[9px] font-black text-blue-400 tracking-[0.2em] uppercase mb-1">Semiconductors</p>
                    <p className="text-xs text-gray-300 group-hover:text-white transition-colors leading-tight font-medium">Nvidia reports record growth as AI demand peaks.</p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>

      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-[#0a0e1a]/95 backdrop-blur-md px-4 py-2">
        <div className="flex justify-around">
          {sidebarItems.slice(0, 5).map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (item.id === "profile") {
                  router.push("/candidate/profile");
                } else {
                  setActiveTab(item.id);
                }
              }}
              className={`flex flex-col items-center gap-1 p-2 ${activeTab === item.id ? 'text-blue-400' : 'text-gray-500'}`}
            >
              {item.icon}
              <span className="text-[10px]">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
