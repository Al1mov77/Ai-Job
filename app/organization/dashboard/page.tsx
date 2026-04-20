"use client";
import { useAuthStore } from "@/app/store/authStore";
import { withProtectedRoute } from "@/lib/protectedRoute";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useEffect } from "react";
import { axiosInstance } from "@/lib/axios";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

import PostFeedTab from "@/components/dashboard/PostFeedTab";
import MessagesTab from "@/components/dashboard/MessagesTab";
import NotificationsTab from "@/components/dashboard/NotificationsTab";

interface Organization {
  id: number;
  name: string;
  description: string;
  type: string;
  location: string;
  logoUrl?: string;
}

function OrganizationDashboardPage() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  
  const [myOrganization, setMyOrganization] = useState<Organization | null>(null);
  const [allOrganizations, setAllOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"Directory" | "Jobs" | "Feed" | "Messages" | "Notifications" | "Applicants">("Feed");
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [isAppsLoading, setIsAppsLoading] = useState(false);

  const fetchApplications = async (jobId: number) => {
    setIsAppsLoading(true);
    try {
      const res = await axiosInstance.get(`/api/JobApplication/by-job/${jobId}`);
      setApplications(res.data?.data || res.data || []);
      setSelectedJobId(jobId);
      setActiveTab("Applicants");
    } catch (err) {
      toast.error("Failed to fetch applicants");
    } finally {
      setIsAppsLoading(false);
    }
  };

  const updateAppStatus = async (appId: number, status: string) => {
    try {
      await axiosInstance.patch(`/api/JobApplication/${appId}/status`, { status });
      setApplications(prev => prev.map(a => a.id === appId ? { ...a, status } : a));
      toast.success(`Application marked as ${status}`);
    } catch (err) {
      toast.error("Failed to update status");
    }
  };
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orgForm, setOrgForm] = useState({
    name: "",
    description: "",
    type: "Startup",
    location: "",
    logoUrl: ""
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (forceRefreshOrg = false) => {
    setLoading(true);
    try {
      let currentOrg = myOrganization;
      if (!currentOrg || forceRefreshOrg) {
        const myRes = await axiosInstance.get("/api/Organization/mine");
        const myData = myRes.data?.data || myRes.data;
        if (Array.isArray(myData)) {
          currentOrg = myData.length > 0 ? myData[0] : null;
        } else if (myData && typeof myData === 'object' && ('id' in myData || 'name' in myData)) {
          currentOrg = myData;
        }
        setMyOrganization(currentOrg ? (currentOrg as Organization) : null);
      }

      const allRes = await axiosInstance.get("/api/Organization");
      const allOrgs = allRes.data?.data || allRes.data || [];
      setAllOrganizations(Array.isArray(allOrgs) ? allOrgs : []);
    } catch (err: any) {
      console.error("Data fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await axiosInstance.post("/api/Organization", orgForm);
      const payload = res.data?.data || res.data;
      if (payload) {
        setMyOrganization(payload);
        toast.success("Organization profile created successfully!");
        fetchData(false);
      }
    } catch (err: any) {
      const msg = err.response?.data?.description?.[0] || err.response?.data?.message || "Failed to create organization profile";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const [myJobs, setMyJobs] = useState<any[]>([]);
  const [isJobsLoading, setIsJobsLoading] = useState(false);

  useEffect(() => {
    if (activeTab === "Jobs" && myOrganization) {
      fetchMyJobs();
    }
  }, [activeTab, myOrganization]);

  const fetchMyJobs = async () => {
    setIsJobsLoading(true);
    try {
      const res = await axiosInstance.get(`/api/Job?organizationId=${myOrganization?.id}`);
      setMyJobs(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Failed to fetch my jobs:", err);
    } finally {
      setIsJobsLoading(false);
    }
  };

  const filteredOrgs = allOrganizations.filter(org => 
    org.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    org.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#05070b] flex flex-col items-center justify-center gap-4">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-blue-500/20 rounded-full" />
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin absolute top-0 left-0" />
        </div>
        <p className="text-gray-400 font-medium tracking-widest uppercase text-xs animate-pulse">Syncing Data...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#05070b] text-white selection:bg-blue-500/30 overflow-x-hidden max-w-[100vw]">
      {/* Premium Header */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-[#05070b]/80 backdrop-blur-xl px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-12">
            <Link href="/" className="text-2xl font-black bg-gradient-to-r from-white to-gray-500 bg-clip-text text-transparent">AIJob</Link>
            <nav className="hidden md:flex gap-8 text-sm font-bold tracking-tight">
              <button 
                onClick={() => setActiveTab("Feed")}
                className={`transition ${activeTab === "Feed" ? "text-blue-400" : "text-gray-500 hover:text-white"}`}
              >
                Feed
              </button>
              <button 
                onClick={() => setActiveTab("Directory")}
                className={`transition ${activeTab === "Directory" ? "text-blue-400" : "text-gray-500 hover:text-white"}`}
              >
                Companies
              </button>
              <button 
                onClick={() => setActiveTab("Jobs")}
                className={`transition ${activeTab === "Jobs" ? "text-blue-400" : "text-gray-500 hover:text-white"}`}
              >
                My Jobs
              </button>
            </nav>
          </div>
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setActiveTab("Notifications")}
              className={`p-2 rounded-full transition ${activeTab === "Notifications" ? "bg-white/10 text-blue-400" : "text-gray-500 hover:text-white"}`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
            </button>
            <button 
              onClick={() => setActiveTab("Messages")}
              className={`p-2 rounded-full transition ${activeTab === "Messages" ? "bg-white/10 text-blue-400" : "text-gray-500 hover:text-white"}`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
            </button>
            <button onClick={handleLogout} className="text-xs font-bold text-gray-500 hover:text-red-400 transition uppercase tracking-widest ml-4">Sign Out</button>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 p-[1px]">
              <div className="w-full h-full rounded-full bg-[#05070b] flex items-center justify-center text-xs font-black">
                {user?.fullName?.charAt(0) || "U"}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="pt-32 pb-20 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Column: Organization Profile / Setup */}
          <aside className="lg:col-span-4 space-y-8">
            {myOrganization ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative group rounded-[2.5rem] bg-gradient-to-b from-white/[0.05] to-transparent border border-white/10 p-8 overflow-hidden shadow-2xl"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-10 -mt-10" />
                <div className="relative z-10 text-center">
                  <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-3xl font-black mb-6 shadow-xl ring-4 ring-white/5 translate-y-0 group-hover:-translate-y-1 transition-transform">
                    {myOrganization?.logoUrl ? (
                      <img src={myOrganization.logoUrl} alt={myOrganization.name} className="w-full h-full object-cover rounded-3xl" />
                    ) : (
                      myOrganization?.name?.charAt(0) || "?"
                    )}
                  </div>
                  <h2 className="text-3xl font-black tracking-tighter mb-1">{myOrganization.name}</h2>
                  <p className="text-blue-400 text-[10px] font-black uppercase tracking-[0.2em] mb-4">{myOrganization.type}</p>
                  <p className="text-gray-400 text-sm leading-relaxed mb-6">{myOrganization.description}</p>
                  <div className="flex items-center justify-center gap-2 text-gray-500 text-xs font-medium bg-white/5 py-3 rounded-2xl border border-white/5">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    {myOrganization.location}
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="p-8 rounded-[2.5rem] bg-indigo-500/5 border border-indigo-500/20 text-center space-y-6">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/20 flex items-center justify-center">
                  <svg className="w-8 h-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                </div>
                <h3 className="text-lg font-black tracking-tight">Complete Profile</h3>
                <p className="text-sm text-gray-500">Create your brand identity to unlock job posting and other features.</p>
                <button 
                  onClick={() => setActiveTab("Jobs")}
                  className="w-full py-3 bg-white text-black rounded-xl font-bold text-sm hover:scale-105 transition shadow-lg"
                >
                  Setup Organization
                </button>
              </div>
            )}

            <div className="p-8 rounded-[2rem] bg-white/[0.02] border border-white/5">
              <h4 className="text-sm font-black uppercase tracking-widest text-gray-500 mb-4">Quick Stats</h4>
              <nav className="space-y-2">
                {[
                  { id: "Feed", label: "Social Feed", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" /></svg> },
                  { id: "Directory", label: "Industry Network", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.193 23.193 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg> },
                  { id: "Jobs", label: "My Jobs", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg> },
                  { id: "Messages", label: "Direct Messages", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg> },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id as any)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition ${activeTab === item.id ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" : "text-gray-500 hover:text-white"}`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </nav>
            </div>
          </aside>

          {/* Right Column: Tab Content */}
          <section className="lg:col-span-8 space-y-8">
            {activeTab === "Feed" && <PostFeedTab />}
            {activeTab === "Messages" && <MessagesTab />}
            {activeTab === "Notifications" && <NotificationsTab />}
            
            {activeTab === "Directory" && (
              <>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                  <div>
                    <h1 className="text-5xl font-black tracking-tighter mb-2">Global Directory</h1>
                    <p className="text-gray-500 text-lg">Connect with established organizations.</p>
                  </div>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none text-gray-500 group-focus-within:text-blue-500 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>
                    <input 
                      type="text"
                      placeholder="Filter..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-14 pr-8 py-4 bg-white/[0.03] border border-white/10 rounded-2xl outline-none focus:border-blue-500/50 w-full md:w-80 transition-all font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-20">
                  <AnimatePresence mode="popLayout">
                    {filteredOrgs.map((org) => (
                      <motion.div
                        layout
                        key={org.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="group p-6 rounded-[2rem] bg-[#0e121a] border border-white/5 hover:bg-white/[0.03] transition-all cursor-pointer"
                      >
                        <div className="flex items-start justify-between mb-6">
                          <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-xl font-black">{org.name.charAt(0)}</div>
                          <div className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-[10px] font-black text-blue-400 tracking-widest uppercase">{org.type}</div>
                        </div>
                        <h3 className="text-xl font-bold mb-1">{org.name}</h3>
                        <p className="text-gray-500 text-sm mb-4 line-clamp-1">{org.description}</p>
                        <div className="text-[10px] font-black text-gray-600 uppercase tracking-widest">{org.location}</div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </>
            )}

            {activeTab === "Jobs" && (
              <div className="space-y-12">
                {!myOrganization ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-[#0e121a] border border-white/10 rounded-[3rem] p-8 md:p-12 shadow-2xl relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-[100px] -mr-32 -mt-32" />
                    <div className="relative z-10">
                      <h2 className="text-4xl font-black tracking-tighter mb-2">Build Your Identity</h2>
                      <p className="text-gray-400 mb-8 font-medium">You need an organization profile to post jobs.</p>
                      
                      <form onSubmit={handleCreateOrg} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-4">Company Name</label>
                            <input 
                              required
                              className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:border-blue-500/50 transition-all"
                              placeholder="Acme Corp"
                              value={orgForm.name}
                              onChange={e => setOrgForm({...orgForm, name: e.target.value})}
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-4">Industry Type</label>
                            <select 
                              className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:border-blue-500/50 transition-all appearance-none"
                              value={orgForm.type}
                              onChange={e => setOrgForm({...orgForm, type: e.target.value})}
                            >
                              <option value="Startup">Startup</option>
                              <option value="Technology">Technology</option>
                              <option value="Enterprise">Enterprise</option>
                            </select>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-4">Location</label>
                          <input 
                            required
                            className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:border-blue-500/50 transition-all"
                            placeholder="London / Remote"
                            value={orgForm.location}
                            onChange={e => setOrgForm({...orgForm, location: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-4">About the Company</label>
                          <textarea 
                            required
                            className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:border-blue-500/50 transition-all h-32 resize-none"
                            placeholder="Tell us about your mission..."
                            value={orgForm.description}
                            onChange={e => setOrgForm({...orgForm, description: e.target.value})}
                          />
                        </div>
                        <button 
                          disabled={isSubmitting}
                          className="w-full py-5 bg-white text-black rounded-2xl font-black text-lg hover:shadow-xl transition-all disabled:opacity-50"
                        >
                          {isSubmitting ? "Creating..." : "Launch Organization Profile"}
                        </button>
                      </form>
                    </div>
                  </motion.div>
                ) : (
                  <div className="space-y-8">
                    <div className="flex items-center justify-between">
                      <h1 className="text-5xl font-black tracking-tighter">My Jobs</h1>
                      <button className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-full font-bold text-sm transition shadow-lg shadow-blue-500/20">Post New Job</button>
                    </div>
                    
                    {isJobsLoading ? (
                      <div className="py-20 text-center">
                        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                        <p className="text-gray-500 text-xs font-black uppercase tracking-widest animate-pulse">Retrieving active roles...</p>
                      </div>
                    ) : myJobs.length === 0 ? (
                      <div className="p-20 border border-dashed border-white/10 rounded-[3rem] text-center bg-white/[0.01]">
                        <div className="w-16 h-16 mx-auto rounded-2xl bg-white/5 flex items-center justify-center mb-6">
                          <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        </div>
                        <p className="text-gray-500 mb-2 font-bold uppercase tracking-widest text-[10px]">No active job listings found</p>
                        <p className="text-sm text-gray-600 font-medium">Start by creating your first opportunity for talent.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-6 pb-20">
                        {myJobs.map((job) => (
                          <div 
                            key={job.id} 
                            className="p-8 rounded-[2.5rem] bg-[#0e121a] border border-white/5 group hover:border-white/10 transition-all flex flex-col md:flex-row items-center justify-between gap-6"
                          >
                            <div className="flex items-center gap-6">
                              <div className="w-16 h-16 rounded-3xl bg-blue-500/10 flex items-center justify-center text-2xl font-black text-blue-400">
                                {job.title.charAt(0)}
                              </div>
                              <div>
                                <h3 className="text-xl font-bold group-hover:text-blue-400 transition">{job.title}</h3>
                                <p className="text-gray-500 text-sm font-medium">{job.location} • {job.jobType}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <button 
                                onClick={() => fetchApplications(job.id)}
                                className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-black uppercase tracking-widest border border-white/5 transition"
                              >
                                View Applicants
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {activeTab === "Applicants" && (
              <div className="space-y-12">
                <div className="flex items-center justify-between">
                  <div>
                    <button 
                      onClick={() => setActiveTab("Jobs")}
                      className="flex items-center gap-2 text-gray-500 hover:text-white transition text-xs font-black uppercase tracking-widest mb-4"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                      Back to Jobs
                    </button>
                    <h1 className="text-5xl font-black tracking-tighter">Applicants</h1>
                    <p className="text-gray-500 mt-2 font-medium">Reviewing candidates for Job #{selectedJobId}</p>
                  </div>
                </div>

                {isAppsLoading ? (
                  <div className="py-20 text-center">
                    <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-500 text-sm animate-pulse">Scanning candidate profiles...</p>
                  </div>
                ) : applications.length === 0 ? (
                  <div className="p-20 border border-dashed border-white/10 rounded-[3rem] text-center bg-white/[0.01]">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-white/5 flex items-center justify-center mb-6">
                      <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                    </div>
                    <p className="text-gray-500 mb-2 font-bold uppercase tracking-widest text-[10px]">No applicants yet</p>
                    <p className="text-sm text-gray-600 font-medium">Your opportunity is awaiting the right talent.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 pb-20">
                    {applications.map((app) => (
                      <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        key={app.id} 
                        className="p-8 rounded-[2.5rem] bg-[#0e121a] border border-white/5 flex flex-col md:flex-row items-center justify-between gap-8 group hover:border-white/10 transition-all"
                      >
                        <div className="flex items-center gap-6">
                          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-xl font-black text-white shadow-lg">
                            {app.user?.fullName?.charAt(0) || "U"}
                          </div>
                          <div>
                            <h3 className="text-xl font-bold group-hover:text-blue-400 transition cursor-pointer">Candidate #{app.userId}</h3>
                            <p className="text-gray-500 text-xs font-medium mb-2">Applied {new Date(app.appliedAt).toLocaleDateString()}</p>
                            <div className={`inline-block px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                              app.status === 'Accepted' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                              app.status === 'Rejected' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                              app.status === 'Interview' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                              'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            }`}>
                              {app.status}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          {app.status === 'Pending' && (
                            <button 
                              onClick={() => updateAppStatus(app.id, 'Interview')}
                              className="px-6 py-3 bg-white/5 hover:bg-white/10 text-xs font-black uppercase tracking-widest rounded-xl transition border border-white/5"
                            >
                              Interview
                            </button>
                          )}
                          <button 
                            onClick={() => updateAppStatus(app.id, 'Accepted')}
                            className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-xs font-black uppercase tracking-widest rounded-xl transition shadow-lg shadow-blue-600/20"
                          >
                            Hire
                          </button>
                          <button 
                            onClick={() => updateAppStatus(app.id, 'Rejected')}
                            className="px-6 py-3 bg-red-600/10 hover:bg-red-600/20 text-red-500 text-xs font-black uppercase tracking-widest rounded-xl transition border border-red-500/10"
                          >
                            Reject
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default withProtectedRoute(OrganizationDashboardPage, "Organization");
