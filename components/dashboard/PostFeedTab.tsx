"use client";
import { useState, useEffect } from "react";
import { axiosInstance } from "@/lib/axios";
import { useAuthStore } from "@/app/store/authStore";
import { toast } from "sonner";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

interface PostItem {
  id: number;
  userId: number;
  content: string;
  imageUrl?: string;
  createdAt: string;
  repostOfPostId?: number;
  likeCount?: number;
  likedByMe?: boolean;
  repostCount?: number;
}

interface CommentItem {
  id: number;
  postId: number;
  userId: number;
  content: string;
  createdAt: string;
}

interface UserProfileCache {
  firstName: string;
  lastName: string;
  photoUrl?: string;
}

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

function extractArray(raw: any): any[] {
  if (!raw) return [];
  let data = raw;
  if (data && typeof data === 'object' && 'data' in data) data = data.data;
  if (data && typeof data === 'object' && '$values' in data) data = data.$values;
  if (Array.isArray(data)) return data;
  return [];
}

export default function PostFeedTab() {
  const { user, isAuthenticated } = useAuthStore();
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [postContent, setPostContent] = useState("");
  const [postImageUrl, setPostImageUrl] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [showImageInput, setShowImageInput] = useState(false);
  const [postError, setPostError] = useState("");
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
  
  // User profile cache: userId -> { firstName, lastName, photoUrl }
  const [userProfiles, setUserProfiles] = useState<Record<number, UserProfileCache>>({});
  
  const [expandedComments, setExpandedComments] = useState<Record<number, boolean>>({});
  const [commentsData, setCommentsData] = useState<Record<number, CommentItem[]>>({});
  const [isLoadingComments, setIsLoadingComments] = useState<Record<number, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<number, string>>({});
  const [isSubmittingComment, setIsSubmittingComment] = useState<Record<number, boolean>>({});

  useEffect(() => {
    fetchFeed();
  }, []);

  const fetchUserProfile = async (userId: number) => {
    if (userProfiles[userId]) return; // already cached
    try {
      const res = await axiosInstance.get(`/api/UserProfile/by-user/${userId}`);
      const profile = res.data?.data || res.data;
      if (profile) {
        setUserProfiles(prev => ({
          ...prev,
          [userId]: {
            firstName: profile.firstName || "",
            lastName: profile.lastName || "",
            photoUrl: profile.photoUrl || "",
          }
        }));
      }
    } catch {
      // If profile fetch fails, store a fallback
      setUserProfiles(prev => ({
        ...prev,
        [userId]: { firstName: `User`, lastName: `#${userId}` }
      }));
    }
  };

  const fetchFeed = async () => {
    setIsLoadingPosts(true);
    try {
      const res = await axiosInstance.get("/api/Post");
      console.log("DEBUG: Posts Raw Response:", res.data);
      
      const postsArray = extractArray(res.data);
      
      // Sort by newest first
      postsArray.sort((a: PostItem, b: PostItem) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      
      setPosts(postsArray);
      
      // Fetch profiles for unique userIds
      const uniqueUserIds = [...new Set(postsArray.map((p: PostItem) => p.userId))];
      uniqueUserIds.forEach(uid => fetchUserProfile(uid as number));
      
    } catch (err: any) {
      console.error("Failed to load feed:", err);
      toast.error("Failed to sync with global feed");
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const handleCreatePost = async () => {
    if (!isAuthenticated()) { toast.error("Please sign in"); return; }
    if (!postContent.trim()) return;
    setIsPosting(true);
    setPostError("");

    try {
      await axiosInstance.post("/api/Post", {
        content: postContent,
        imageUrl: postImageUrl || "",
      });

      setPostContent("");
      setPostImageUrl("");
      setShowImageInput(false);
      await fetchFeed();
      toast.success("Post created successfully!");
    } catch (err: any) {
      setPostError(err.response?.data?.description?.[0] || "Failed to create post");
    } finally {
      setIsPosting(false);
    }
  };

  const handleLike = async (postId: number) => {
    try {
      await axiosInstance.post(`/api/Post/${postId}/like`);
      setPosts(prev => prev.map(p => {
        if (p.id === postId) {
          return {
            ...p,
            likedByMe: !p.likedByMe,
            likeCount: p.likedByMe ? Math.max(0, (p.likeCount || 1) - 1) : (p.likeCount || 0) + 1,
          };
        }
        return p;
      }));
    } catch (err) {
      toast.error("Error liking post");
    }
  };

  const handleDeletePost = async (postId: number) => {
    try {
      await axiosInstance.delete(`/api/Post/${postId}`);
      setPosts(prev => prev.filter(p => p.id !== postId));
      toast.success("Post deleted successfully");
    } catch (err: any) {
      toast.error(err.response?.data?.description?.[0] || "Failed to delete post");
    } finally {
      setActiveDropdown(null);
    }
  };

  const handleToggleComments = async (postId: number) => {
    const isExpanding = !expandedComments[postId];
    setExpandedComments(prev => ({ ...prev, [postId]: isExpanding }));

    if (isExpanding) {
      setIsLoadingComments(prev => ({ ...prev, [postId]: true }));
      try {
        const res = await axiosInstance.get(`/api/Post/${postId}/comments`);
        const comments = extractArray(res.data);
        setCommentsData(prev => ({ ...prev, [postId]: comments }));
        
        // Fetch profiles for comment authors
        const commentUserIds = [...new Set(comments.map((c: CommentItem) => c.userId))];
        commentUserIds.forEach(uid => fetchUserProfile(uid as number));
      } catch (err) {
        console.error("Failed to fetch comments:", err);
      } finally {
        setIsLoadingComments(prev => ({ ...prev, [postId]: false }));
      }
    }
  };

  const handleSubmitComment = async (postId: number) => {
    const content = commentInputs[postId]?.trim();
    if (!content) return;

    setIsSubmittingComment(prev => ({ ...prev, [postId]: true }));
    try {
      const res = await axiosInstance.post(`/api/Post/${postId}/comments`, { content });
      const newComment = res.data?.data || res.data;
      if (newComment) {
        setCommentsData(prev => ({ ...prev, [postId]: [...(prev[postId] || []), newComment] }));
        setCommentInputs(prev => ({ ...prev, [postId]: "" }));
        toast.success("Comment added!");
      }
    } catch (err) {
      toast.error("Failed to add comment");
    } finally {
      setIsSubmittingComment(prev => ({ ...prev, [postId]: false }));
    }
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

  const getAvatarForUser = (userId: number) => gradients[userId % gradients.length];
  const userInitials = (user?.fullName || "G").split(" ").map(n => n[0]).join("").slice(0, 2);

  const getUserDisplayName = (userId: number) => {
    const cached = userProfiles[userId];
    if (cached) {
      const fullName = `${cached.firstName} ${cached.lastName}`.trim();
      return fullName || `User #${userId}`;
    }
    return `User #${userId}`;
  };

  const getUserInitials = (userId: number) => {
    const cached = userProfiles[userId];
    if (cached && cached.firstName) {
      return `${cached.firstName.charAt(0)}${cached.lastName?.charAt(0) || ""}`.toUpperCase();
    }
    return `U${userId}`;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-xl font-bold tracking-tight">Platform Feed</h1>
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] text-emerald-400 font-black tracking-widest uppercase">Live</span>
        </div>
      </div>

      {isAuthenticated() && (
        <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-4 mb-8">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-xs font-bold flex-shrink-0">
              {userInitials}
            </div>
            <div className="flex-1">
              <textarea
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                placeholder="Share industry insights or updates..."
                className="w-full bg-transparent text-sm text-gray-300 placeholder-gray-600 outline-none resize-none min-h-[80px]"
              />
              {showImageInput && (
                <input
                  value={postImageUrl}
                  onChange={(e) => setPostImageUrl(e.target.value)}
                  placeholder="Paste image URL..."
                  className="w-full mt-3 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm outline-none focus:border-blue-500 transition-all font-medium"
                />
              )}
            </div>
          </div>
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/[0.06]">
            <button 
              onClick={() => setShowImageInput(!showImageInput)} 
              className={`p-2.5 rounded-xl transition-all ${showImageInput ? 'bg-blue-500/20 text-blue-400' : 'hover:bg-white/5 text-gray-500'}`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </button>
            <button
              onClick={handleCreatePost}
              disabled={isPosting || !postContent.trim()}
              className="px-6 py-2.5 bg-white text-black hover:bg-gray-200 disabled:opacity-40 rounded-xl text-sm font-black transition-all shadow-lg"
            >
              {isPosting ? "Posting..." : "Post Now"}
            </button>
          </div>
        </div>
      )}

      {isLoadingPosts ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-gray-500 text-xs font-bold tracking-widest uppercase">Syncing Feed...</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-white/10 rounded-[2.5rem] bg-white/[0.01]">
          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" /></svg>
          </div>
          <h3 className="text-lg font-bold text-white mb-2">The feed is quiet...</h3>
          <p className="text-gray-500 text-sm max-w-xs mx-auto">Be the first to share an industry update or start a conversation!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <article key={post.id} className="bg-white/[0.02] border border-white/[0.05] rounded-[2rem] p-6 hover:bg-white/[0.03] transition-all">
              {/* Post Header — clickable profile link */}
              <div className="flex items-center gap-4 mb-4">
                <Link href={`/candidate/profile/${post.userId}`} className="group flex items-center gap-4 flex-1 min-w-0">
                  {userProfiles[post.userId]?.photoUrl ? (
                    <img
                      src={userProfiles[post.userId].photoUrl}
                      alt={getUserDisplayName(post.userId)}
                      className="w-12 h-12 rounded-2xl object-cover shadow-xl ring-2 ring-white/5 group-hover:ring-blue-500/30 transition-all"
                    />
                  ) : (
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${getAvatarForUser(post.userId)} flex items-center justify-center text-xs font-bold shadow-xl ring-2 ring-transparent group-hover:ring-blue-500/30 transition-all`}>
                      {getUserInitials(post.userId)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-black text-white group-hover:text-blue-400 transition-colors truncate">
                      {getUserDisplayName(post.userId)}
                    </p>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">{timeAgo(post.createdAt)}</p>
                  </div>
                </Link>

                {user?.id?.toString() === post.userId?.toString() && (
                  <div className="relative">
                    <button
                      onClick={() => setActiveDropdown(activeDropdown === post.id ? null : post.id)}
                      className="p-2 text-gray-500 hover:text-white transition-colors rounded-xl hover:bg-white/5"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
                    </button>
                    
                    <AnimatePresence>
                      {activeDropdown === post.id && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: -5 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: -5 }}
                          className="absolute right-0 mt-2 w-48 bg-[#0a0e14] border border-white/10 rounded-2xl shadow-xl overflow-hidden z-20"
                        >
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="w-full px-4 py-3 text-left text-sm font-bold text-red-500 hover:bg-red-500/10 transition-colors flex items-center gap-2"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            Delete Post
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>

              <p className="text-gray-300 leading-relaxed mb-6 whitespace-pre-wrap break-words overflow-hidden tracking-tight">{post.content}</p>

              {post.imageUrl && (
                <div className="mb-6 rounded-3xl overflow-hidden border border-white/5 shadow-2xl h-[400px]">
                  <img src={post.imageUrl} alt="" className="w-full h-full object-cover" />
                </div>
              )}

              <div className="flex items-center gap-8 pt-4 border-t border-white/5">
                <button
                  onClick={() => handleLike(post.id)}
                  className={`flex items-center gap-2 transition-all ${post.likedByMe ? 'text-rose-500' : 'text-gray-500 hover:text-rose-500'}`}
                >
                  <svg className="w-5 h-5" fill={post.likedByMe ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                  <span className="text-xs font-black">{post.likeCount || 0}</span>
                </button>
                <button 
                  onClick={() => handleToggleComments(post.id)}
                  className="flex items-center gap-2 text-gray-500 hover:text-blue-400 transition-all"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                  <span className="text-xs font-black">Comments</span>
                </button>
              </div>

              {expandedComments[post.id] && (
                <div className="mt-6 space-y-4 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                  {isLoadingComments[post.id] ? (
                    <div className="flex items-center justify-center py-6">
                      <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : (commentsData[post.id] || []).length === 0 ? (
                    <p className="text-center text-gray-600 text-sm py-4">No comments yet. Be the first!</p>
                  ) : (
                    (commentsData[post.id] || []).map((comment) => (
                      <div key={comment.id} className="flex gap-3 bg-white/5 p-4 rounded-2xl">
                        <Link href={`/candidate/profile/${comment.userId}`} className="flex-shrink-0">
                          {userProfiles[comment.userId]?.photoUrl ? (
                            <img
                              src={userProfiles[comment.userId].photoUrl}
                              alt=""
                              className="w-8 h-8 rounded-xl object-cover hover:ring-2 hover:ring-blue-500/30 transition-all"
                            />
                          ) : (
                            <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${getAvatarForUser(comment.userId)} flex items-center justify-center text-[10px] font-bold hover:ring-2 hover:ring-blue-500/30 transition-all`}>
                              {getUserInitials(comment.userId)}
                            </div>
                          )}
                        </Link>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <Link href={`/candidate/profile/${comment.userId}`} className="text-xs font-black text-white hover:text-blue-400 transition-colors">
                              {getUserDisplayName(comment.userId)}
                            </Link>
                            <span className="text-[9px] text-gray-600 font-bold uppercase">{timeAgo(comment.createdAt)}</span>
                          </div>
                          <p className="text-sm text-gray-400 break-words overflow-hidden">{comment.content}</p>
                        </div>
                      </div>
                    ))
                  )}
                  <div className="mt-4 flex gap-3">
                    <input
                      type="text"
                      value={commentInputs[post.id] || ""}
                      onChange={(e) => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                      onKeyDown={(e) => e.key === 'Enter' && handleSubmitComment(post.id)}
                      placeholder="Share your thoughts..."
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-500 transition-all"
                    />
                    <button
                      onClick={() => handleSubmitComment(post.id)}
                      disabled={isSubmittingComment[post.id]}
                      className="px-4 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-black hover:bg-blue-500 transition-all disabled:opacity-50"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
