import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  Users,
  User,
  Plus,
  LogIn,
  Copy,
  Check,
  ShieldAlert,
  Loader2,
  ArrowRight,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import type { FirebaseUser } from '../src/services/firebaseService';
import { signInAnonymouslyForChallenge, logOut } from '../src/services/firebaseService';
import {
  isSupabaseConfigured,
  ensureSupabaseChallengeSession,
  ChallengeSessionUser,
} from '../src/services/supabaseService';
import { createChallengeServer, joinChallengeServer } from '../src/services/challengeService';
import { ChallengeServerInfo } from '../types';
import { isValidChallengeCode } from '../src/utils/challengeStats';

interface ModeSelectScreenProps {
  user: FirebaseUser | null;
  onBack: () => void;
  onSelectSolo: () => void;
  onChallengeReady: (serverInfo: ChallengeServerInfo) => void;
}

const ModeSelectScreen: React.FC<ModeSelectScreenProps> = ({
  user,
  onBack,
  onSelectSolo,
  onChallengeReady,
}) => {
  const [selectedMode, setSelectedMode] = useState<'solo' | 'challenge' | null>(null);
  const [challengeAction, setChallengeAction] = useState<'create' | 'join'>('create');
  const [serverName, setServerName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [anonUser, setAnonUser] = useState<ChallengeSessionUser | null>(
    isSupabaseConfigured ? null : user
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdServer, setCreatedServer] = useState<ChallengeServerInfo | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAnonUser(user);
    }
  }, [user]);

  const activeUser: ChallengeSessionUser | null = isSupabaseConfigured ? anonUser : user || anonUser;

  const ensureChallengeSession = async () => {
    if (activeUser) return activeUser;
    setErrorMsg(null);
    setIsSigningIn(true);
    try {
      const signedIn = isSupabaseConfigured
        ? await ensureSupabaseChallengeSession()
        : await signInAnonymouslyForChallenge();
      setAnonUser(signedIn);
      return signedIn;
    } catch (err: any) {
      const code = err?.code || '';
      setErrorMsg(
        code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation'
          ? 'Anonymous sign-in is disabled in Firebase Console. Enable Authentication → Sign-in method → Anonymous to use code-only Challenge Mode.'
          : err?.message || 'Unable to connect to Challenge Mode right now.'
      );
      return null;
    } finally {
      setIsSigningIn(false);
    }
  };

  useEffect(() => {
    if (selectedMode === 'challenge' && !activeUser && !isSigningIn && !errorMsg) {
      ensureChallengeSession();
    }
  }, [selectedMode, activeUser]);

  const handleCreateServer = async () => {
    const active = activeUser || (await ensureChallengeSession());
    if (!active) return;
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const info = await createChallengeServer(active, serverName);
      setCreatedServer(info);
    } catch (err: any) {
      setErrorMsg(formatFriendlyError(err, 'Could not create server. Please try again.'));
    } finally {
      setIsBusy(false);
    }
  };

  const handleJoinServer = async () => {
    const active = activeUser || (await ensureChallengeSession());
    if (!active) return;
    const clean = joinCode.replace(/\D/g, '').slice(0, 4);
    if (!isValidChallengeCode(clean)) {
      setErrorMsg('Enter a valid 4-digit server code (1000–9999).');
      return;
    }
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const info = await joinChallengeServer(active, clean);
      onChallengeReady(info);
    } catch (err: any) {
      setErrorMsg(formatFriendlyError(err, 'Could not join that server. Double-check the code.'));
    } finally {
      setIsBusy(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div className="min-h-full w-full max-w-[430px] mx-auto px-4 pt-5 pb-10 flex flex-col text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={() => {
            if (createdServer) {
              setCreatedServer(null);
            } else if (selectedMode === 'challenge') {
              setSelectedMode(null);
              setErrorMsg(null);
            } else {
              onBack();
            }
          }}
          className="min-h-[42px] px-3 -ml-1 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 flex items-center gap-1 text-zinc-200 text-xs font-semibold transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {user && !user.isAnonymous && (
          <button
            type="button"
            onClick={() => logOut().catch(() => {})}
            className="min-h-[36px] px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-white transition cursor-pointer"
            title={user.email || 'Signed in'}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="max-w-[90px] truncate">{user.displayName?.split(' ')[0] || 'Account'}</span>
          </button>
        )}
      </div>

      {/* Heading */}
      <div className="text-center space-y-2 mb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-indigo-400">
          New Career
        </p>
        <h1 className="text-3xl font-black tracking-tight text-white">
          {createdServer
            ? 'Server Ready'
            : selectedMode === 'challenge'
            ? 'Challenge Mode'
            : 'Choose Your Mode'}
        </h1>
        <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">
          {createdServer
            ? 'Share this 4-digit code with friends so they can compete in your server.'
            : selectedMode === 'challenge'
            ? 'Play your normal career while competing live against real players in the same server.'
            : 'Start a private solo career or compete head-to-head with other players in real time.'}
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 px-3.5 py-3 rounded-2xl bg-red-950/70 border border-red-500/40 text-red-100 text-xs flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span className="leading-snug">{errorMsg}</span>
        </div>
      )}

      {/* Created Server Confirmation Screen */}
      {createdServer ? (
        <div className="flex-1 flex flex-col justify-between space-y-5">
          <div className="rounded-3xl bg-zinc-900/80 border border-indigo-500/40 p-6 text-center space-y-4 shadow-2xl">
            <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-300">
              {createdServer.serverName || 'Challenge Server'}
            </p>
            <div className="py-4 px-6 rounded-2xl bg-black/50 border border-white/10 inline-flex items-center justify-center">
              <span className="text-5xl font-black tracking-[0.22em] pl-[0.22em] text-white font-mono tabular-nums">
                {createdServer.code}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleCopyCode(createdServer.code)}
              className="mx-auto min-h-[42px] px-5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-300">Code Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy 4-Digit Code</span>
                </>
              )}
            </button>
            <p className="text-[11px] text-zinc-400 leading-relaxed pt-1">
              You can view this code anytime inside <strong className="text-white">Apps → Other → Stats</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onChallengeReady(createdServer)}
            className="w-full min-h-[54px] rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
          >
            <span>Continue to Create Artist</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : selectedMode === 'challenge' ? (
        /* Challenge Mode Setup */
        <div className="flex-1 flex flex-col space-y-4">
          {!activeUser ? (
            <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-6 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                {isSigningIn ? <Loader2 className="w-7 h-7 animate-spin" /> : <Users className="w-7 h-7" />}
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold text-white">
                  {isSigningIn ? 'Connecting to Challenge Mode...' : 'Connection Required'}
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {isSigningIn
                    ? 'Setting up your code-only server session. No Google Sign-In required.'
                    : 'Tap retry to connect and create or join a server using a 4-digit code.'}
                </p>
              </div>
              {!isSigningIn && (
                <button
                  type="button"
                  onClick={ensureChallengeSession}
                  className="w-full min-h-[50px] rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2.5 transition active:scale-[0.98] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Retry Connection</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Create / Join Switcher */}
              <div className="p-1 rounded-2xl bg-white/[0.06] border border-white/10 grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setChallengeAction('create');
                    setErrorMsg(null);
                  }}
                  className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    challengeAction === 'create'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Server</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChallengeAction('join');
                    setErrorMsg(null);
                  }}
                  className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    challengeAction === 'join'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  <span>Join Server</span>
                </button>
              </div>

              {challengeAction === 'create' ? (
                <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-5 space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="challenge-server-name" className="text-xs font-semibold text-zinc-300 block">
                      Server Name <span className="text-zinc-500">(optional)</span>
                    </label>
                    <input
                      id="challenge-server-name"
                      type="text"
                      maxLength={60}
                      value={serverName}
                      onChange={(e) => setServerName(e.target.value)}
                      placeholder="e.g. Summer Chart Battle"
                      className="w-full min-h-[48px] px-4 rounded-2xl bg-black/50 border border-white/15 focus:border-indigo-400 outline-none text-sm text-white placeholder:text-zinc-500"
                    />
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    A unique 4-digit server code will be generated automatically. Nobody else can get the same active code.
                  </p>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleCreateServer}
                    className="w-full min-h-[52px] rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer disabled:opacity-60"
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Creating Server...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Create Server &amp; Get Code</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-5 space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="challenge-join-code" className="text-xs font-semibold text-zinc-300 block">
                      4-Digit Server Code
                    </label>
                    <input
                      id="challenge-join-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="1234"
                      className="w-full min-h-[60px] px-4 rounded-2xl bg-black/50 border border-white/15 focus:border-indigo-400 outline-none text-center text-3xl font-black font-mono tracking-[0.35em] pl-[0.35em] text-white placeholder:text-zinc-700"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={isBusy || joinCode.length !== 4}
                    onClick={handleJoinServer}
                    className="w-full min-h-[52px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Joining Server...</span>
                      </>
                    ) : (
                      <>
                        <LogIn className="w-4 h-4" />
                        <span>Join Server</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </>
          )}

          {/* Fair-Play Save Rule Notice */}
          <div className="mt-auto rounded-2xl bg-amber-500/10 border border-amber-500/25 p-3.5 text-[11px] text-amber-100/90 leading-relaxed">
            <strong className="text-amber-300 font-bold">Fair play rules:</strong> Importing save files is disabled in Challenge Mode. If you export a Challenge Mode save and import it elsewhere, it will open as a normal Solo save outside the server.
          </div>
        </div>
      ) : (
        /* Initial Mode Cards */
        <div className="flex-1 flex flex-col justify-center space-y-3.5">
          <button
            type="button"
            onClick={onSelectSolo}
            className="w-full text-left rounded-3xl bg-zinc-900/75 hover:bg-zinc-800/80 border border-white/10 hover:border-white/25 p-5 transition-all active:scale-[0.99] cursor-pointer flex items-center gap-4"
          >
            <div className="w-14 h-14 rounded-2xl bg-white/[0.07] border border-white/10 flex items-center justify-center text-zinc-100 shrink-0">
              <User className="w-7 h-7" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-extrabold text-white">Solo Mode</h2>
              <p className="text-xs text-zinc-400 leading-snug mt-0.5">
                Classic career mode. Import or export saves freely anytime.
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-zinc-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedMode('challenge');
              setErrorMsg(null);
            }}
            className="w-full text-left rounded-3xl bg-gradient-to-br from-indigo-950/90 via-zinc-900/90 to-purple-950/70 hover:from-indigo-900/80 border border-indigo-400/35 hover:border-indigo-400/60 p-5 transition-all active:scale-[0.99] cursor-pointer flex items-center gap-4 shadow-xl shadow-indigo-950/40"
          >
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-400/35 flex items-center justify-center text-indigo-300 shrink-0">
              <Users className="w-7 h-7" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-extrabold text-white">Challenge Mode</h2>
              <p className="text-xs text-indigo-200/80 leading-snug mt-0.5">
                Create or join a 4-digit server to compete live with real players.
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-indigo-300 shrink-0" />
          </button>
        </div>
      )}
    </div>
  );
};

function formatFriendlyError(err: any, fallback: string): string {
  const raw = err?.message || String(err || '');
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.error) return String(parsed.error);
    } catch {}
  }
  return raw || fallback;
}

export default ModeSelectScreen;
